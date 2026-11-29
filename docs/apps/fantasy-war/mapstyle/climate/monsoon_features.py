# 季節風(モンスーン)の項つきの特徴量。climate_formula.py の features() のコピー(本体は編集しない)。
# 違いはただ1つ: 風(U,V)を「緯度だけの帯の風」+「陸と海の温度差の季節風の項」にできる(mon を渡したとき)。mon=None なら元の features() と同じ値を返す(monsoon_check.py で確認)。
# 季節風の項の考え方(概念): 夏は陸が海より暖かく、風は海から陸へ。冬は逆。式の形は「(陸と海の温度のずれ)を距離でぼかした場の傾き」=海岸に直角で、海岸からの距離でガウスのように弱まる風。
#   ぼかしはガウスのたたみこみ(1回の計算。差分法の反復・連立方程式は使わない)。コリオリで曲がる分は、傾きを90度回した成分(半球で向きが逆)として足す。
# 単位: 風は m/s(元の features は「マス/ステップ」で ×5 が m/s 相当。同じ尺度)。係数 mon['Kpar'], mon['Kperp'], mon['sig'] は【仮】(地球の NCEP の風に当てはめた値。monsoon_fit.py)。
# mon の項: mode('T'=海面換算の気温のずれ / 'heat'=陸の割合×季節の加熱), sig/Kpar/Kperp=傾きの項, kf=陸の摩擦(帯の風の陸での倍率), dphi/sig_t/cturn=収束帯のずれ(試したが不採用)
import sys, os, numpy as np
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import climate_base as cb
KM = 55.6; WS = 5.0
def band_wind(lat, phi0, w):
    u1, v1 = cb.wind_field(lat, phi0); return u1[:, None] * np.ones((1, w)) * WS, v1[:, None] * np.ones((1, w)) * WS
def sea_level_T(LAT, cont, s):
    amp = np.abs(LAT) * (0.10 + 0.17 * cont); return cb.sea_level_mean_T(LAT) + np.sign(LAT) * amp * s
def monsoon_term(land, cont, LAT, s, mon):
    """陸海の温度差の季節風(m/s)。A=温度(または加熱)の、同じ緯度の東西平均からのずれ。Φ=Aをσマスのガウスでぼかした場。風=Φの傾き(暖かい側へ吹く向き)×Kpar + その向きを90度回したもの×Kperp×半球の符号"""
    h, w = land.shape; lat = LAT[:, 0]; cosl = np.cos(np.deg2rad(lat)).clip(0.25, None)[:, None]
    if mon.get('mode', 'T') == 'T':
        Tsl = sea_level_T(LAT, cont, s); A = Tsl - Tsl.mean(1, keepdims=True)
    else:
        Lm = land.astype(float); lat1 = LAT[:, :1]; ss = np.sin(2 * np.pi * (np.arange(12) - 3) / 12.0)
        Hg = lambda sv: np.exp(-0.5 * ((lat1 - mon['hc'] * sv) / mon['hw']) ** 2)
        Hm = Hg(s) - np.mean([Hg(sv) for sv in ss], axis=0); A = (Lm - Lm.mean(1, keepdims=True)) * Hm * 10.0
    Um = np.zeros((h, w)); Vm = np.zeros((h, w)); hem = np.sign(LAT)
    taper = np.clip((mon.get('lat_end', 60.0) - np.abs(LAT)) / mon.get('lat_ramp', 20.0), 0, 1)
    for sg, kp, kq in zip(mon['sig'], mon['Kpar'], mon['Kperp']):
        gx = ndi.gaussian_filter(A, sg, order=(0, 1), mode=('nearest', 'wrap')) / (KM * cosl) * 100.0
        gy = -ndi.gaussian_filter(A, sg, order=(1, 0), mode=('nearest', 'wrap')) / KM * 100.0
        Um += kp * gx + kq * hem * (-gy); Vm += kp * gy + kq * hem * gx
    return Um * taper, Vm * taper
def model_wind(land, cont, LAT, h, w, m, s, phi0, mon=None):
    U, V = band_wind(LAT[:, 0], phi0, w)
    if mon is not None and mon.get('dphi'):                    # 収束帯のずれ(不採用の試み。全体で悪化)
        Ls = ndi.gaussian_filter(land.astype(float), mon['sig_t'], mode=('nearest', 'wrap')); sh = mon['dphi'] * s * (Ls - Ls.mean(1, keepdims=True))
        u1, v1 = cb.wind_field(LAT, phi0 + sh); U = u1 * WS; V = v1 * WS
        if mon.get('cturn'): U = U + mon['cturn'] * np.sign(LAT) * V * np.clip(np.abs(LAT) / 10.0, 0, 1)
    if mon is not None and mon.get('kf', 1.0) != 1.0:          # 陸の摩擦(元の式には無い)
        fr = 1.0 - (1.0 - mon['kf']) * ndi.gaussian_filter(land.astype(float), 1.0, mode=('nearest', 'wrap')); U = U * fr; V = V * fr
    if mon is not None and mon.get('sig'):
        a, b = monsoon_term(land, cont, LAT, s, mon); U = U + a; V = V + b
    return U, V
def features(land, elev, mon=None):
    """元の climate_formula.features と同じ。mon を渡すと風に季節風の項が加わる。戻り値の形も同じ(+ 'U','V' 全格子 m/s)"""
    h, w = land.shape; lat = cb.lat_rows(h); LAT = lat[:, None] * np.ones((1, w))
    dist = ndi.distance_transform_edt(land, sampling=(KM, KM * np.cos(np.deg2rad(40))))
    cosl = np.cos(np.deg2rad(lat)).clip(0.1, None); iy0, ix0 = np.nonzero(land & (np.abs(LAT) < 70)); n = len(iy0)
    Tm = cb.sea_level_mean_T(LAT); cont = np.where(land, 1 - np.exp(-dist / 600.0), 0.0); out = []
    for m in range(12):
        s = np.sin(2 * np.pi * (m - 3) / 12.0)
        phi0 = 6.0 + 6.0 * s; amp = np.abs(LAT) * (0.10 + 0.17 * cont)
        T = Tm + np.sign(LAT) * amp * s - cb.LAPSE * elev * land
        Uf, Vf = model_wind(land, cont, LAT, h, w, m, s, phi0, mon); U = Uf / WS; V = Vf / WS
        py = iy0.astype(float); px = ix0.astype(float); alive = np.ones(n, bool); fetch = np.zeros(n); up = np.zeros(n); zc = elev[iy0, ix0].copy()
        for k in range(200):
            yi = np.clip(np.round(py).astype(int), 0, h - 1); xi = np.round(px).astype(int) % w
            uu = U[yi, xi]; vv = V[yi, xi]; sp = np.maximum(np.hypot(uu, vv), 0.3)
            ny = np.clip(py + vv / sp, 0, h - 1); nx = (px - uu / sp / cosl[yi]) % w
            nyi = np.round(ny).astype(int); nxi = np.round(nx).astype(int) % w
            sea = ~land[nyi, nxi]; zn = elev[nyi, nxi]; step = alive & ~sea
            fetch[step] += KM; up[step] += np.maximum(zc[step] - zn[step], 0)
            zc = np.where(step, zn, zc); py = np.where(step, ny, py); px = np.where(step, nx, px); alive = alive & ~sea
            if not alive.any(): break
        la = LAT[iy0, ix0]; sh = np.sign(la) * s
        out.append({'la': la, 's': s, 'sh': sh, 'phi0': phi0, 'T': T[iy0, ix0], 'fetch': fetch, 'up': up, 'dist': dist[iy0, ix0], 'wind': np.hypot(U, V)[iy0, ix0] * 5.0, 'elev': elev[iy0, ix0], 'U': Uf, 'V': Vf})
    return out, (iy0, ix0, h, w, LAT)
def wind_all(land, mon=None):
    """12か月の風(m/s)だけを返す(軌跡の計算なし・速い)。形(12,h,w)×2"""
    h, w = land.shape; lat = cb.lat_rows(h); LAT = lat[:, None] * np.ones((1, w))
    dist = ndi.distance_transform_edt(land, sampling=(KM, KM * np.cos(np.deg2rad(40)))); cont = np.where(land, 1 - np.exp(-dist / 600.0), 0.0)
    Us, Vs = [], []
    for m in range(12):
        s = np.sin(2 * np.pi * (m - 3) / 12.0); U, V = model_wind(land, cont, LAT, h, w, m, s, 6.0 + 6.0 * s, mon); Us.append(U); Vs.append(V)
    return np.stack(Us), np.stack(Vs)
