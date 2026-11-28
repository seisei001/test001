# 毎日の雨(簡易)。月降水(いまの形)に、別の簡易計算=波形(空間になめらかな正規乱数を、緯度ごとの周期の力で時間方向に色付け)→雨の有無(降る確率=月降水の関数)→量(指数分布)を当てはめる。
# ユーザー指示 11-29 03:21「いまの形で毎日の雨量は別の簡易計算を当てはめ、簡単にできる?」
# 使い方: python3 -I daily_gen.py prep <earth05.npz> <daily_coef.json>   # 地球から「月降水→雨の日割合」の曲線と緯度ごとの周期の力を作る
#         python3 -I daily_gen.py run <daily_coef.json> <climate_formula2.npz> <world-data.png> [seed]   # 世界地図の毎日の雨を作り、緯度帯別に地球と比べる
import sys, json, numpy as np
from scipy import ndimage as ndi
from scipy.optimize import curve_fit
from scipy.special import ndtr
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import climate_base as cb
EDGES = [0, 15, 30, 45, 60, 70]; CENTS = np.array([7.5, 22.5, 37.5, 52.5, 65.0])
MO = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365])
def pcurve(P, a, b): return 1 - np.exp(-(P / a) ** b)
if sys.argv[1] == 'prep':
    d = np.load(sys.argv[2]); z = d['z']; P2 = d['P'].astype(np.float32)
    lat = 90 - 0.5 * (np.arange(360) + 0.5); LAT = lat[:, None] * np.ones((1, 720)); valid = ~np.isnan(P2[0, 0]) & (z > 0) & (np.abs(LAT) < 70)
    iy, ix = np.nonzero(valid); Pe = np.nan_to_num(P2[:, :, iy, ix]); del P2                       # 2,365,N
    # (1) 月降水 → 雨の日(1mm以上)の割合
    pm = np.array([Pe[:, MO[m]:MO[m + 1]].sum(1).mean(0) for m in range(12)]); wm = np.array([(Pe[:, MO[m]:MO[m + 1]] >= 1).mean((0, 1)) for m in range(12)])
    x = pm.ravel(); y = wm.ravel(); bins = np.array([0, 3, 8, 15, 30, 60, 100, 150, 220, 320, 450, 700, 1500]); xb, yb = [], []
    for i in range(len(bins) - 1):
        m = (x >= bins[i]) & (x < bins[i + 1])
        if m.sum() > 50: xb.append(x[m].mean()); yb.append(y[m].mean())
    (a, b), _ = curve_fit(pcurve, np.array(xb), np.array(yb), p0=[100, 0.8], maxfev=20000)
    # (2) 緯度ごとの周期の力(平方根雨量の平年からのずれ)
    S = np.sqrt(np.clip(Pe, 0, None)); clim = ndi.uniform_filter1d(S.mean(0), 31, axis=0, mode='wrap'); An = S - clim[None]
    pw = (np.abs(np.fft.rfft(An, axis=1)) ** 2).mean(0); la = np.abs(LAT[iy, ix])
    spec = np.array([pw[:, (la >= EDGES[i]) & (la < EDGES[i + 1])].mean(1) for i in range(5)]); spec = spec / spec[:, 1:].sum(1, keepdims=True)
    json.dump({'p_a': float(a), 'p_b': float(b), 'p_curve_points': [list(map(float, xb)), list(map(float, yb))], 'spec': spec.tolist(), 'cents': CENTS.tolist()}, open(sys.argv[3], 'w'), ensure_ascii=False)
    print('雨の日割合=1-exp(-(月降水/a)^b): a=%.1f b=%.2f' % (a, b)); print('点(月降水mm→雨の日割合):', [(round(p), round(q, 2)) for p, q in zip(xb, yb)])
else:
    cf = json.load(open(sys.argv[2])); spec = np.array(cf['spec']); a, b = cf['p_a'], cf['p_b']
    Z = np.load(sys.argv[3]); Pmon = Z['P'].astype(np.float32); land = Z['land']; seed = int(sys.argv[5]) if len(sys.argv) > 5 else 1
    _, h, w = Pmon.shape; lat = cb.lat_rows(h); LAT = lat[:, None] * np.ones((1, w)); iy, ix = np.nonzero(land & (np.abs(LAT) < 70)); N = len(iy); la = np.abs(LAT[iy, ix])
    Pv = Pmon[:, iy, ix]                                                                           # 12,N 月降水mm
    day = np.arange(365) + 0.5; mid = (MO[:-1] + MO[1:]) / 2.0                                      # 月の真ん中の日
    # 日ごとの月降水相当(周期的に線形補間)
    idx = np.searchsorted(mid, day) % 12; i0 = (idx - 1) % 12; d0 = (mid[i0] - day) % 365; d1 = (mid[idx % 12] - day) % 365
    wgt = d1 / np.maximum(d0 + d1, 1e-9)
    Pday = (Pv[i0] * wgt[:, None] + Pv[idx % 12] * (1 - wgt)[:, None]).astype(np.float32)             # 365,N
    if os.environ.get('BAND_P', '1') == '1' and os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pband_coef.json')):   # 緯度帯ごとの曲線(11-29)
        pb = np.array(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pband_coef.json')))); a = np.interp(la, CENTS, pb[:, 0])[None]; b = np.interp(la, CENTS, pb[:, 1])[None]
    p = pcurve(Pday, a, b).clip(0.01, 0.95); mean_day = Pday / 30.4                                    # 雨の日割合・日平均雨量
    # 波形: 空間になめらかな正規乱数 → 緯度ごとの周期の力で時間方向に色付け
    f = np.fft.rfftfreq(365, 1.0); amp = np.sqrt(np.stack([np.interp(la, np.array(cf['cents']), spec[:, k]) for k in range(len(f))], 0)); amp[0] = 0
    G = float(os.environ.get('RAIN_CONT', 1.0)); from scipy import ndimage as _ndi
    dsea = _ndi.distance_transform_edt(land) * 57.0; ds = dsea[iy, ix]; w_lat = np.clip((45 - la) / 15, 0, 1); DK = float(os.environ.get('DIST_CUT', 0.3))   # 低〜亜熱帯は海から離れるほど持続が弱い(地球: 前日相関0.33→0.22)
    Gp = G * (1 - DK * w_lat * (1 - np.exp(-ds / 500.0))); amp = amp * (1 + Gp[None] * np.exp(-f / 0.15)[:, None])   # 雨の連続の項(試作): 低い周波数(数日の持続)を強める。既定1.0(0で従来)。前日相関と雨の連続長は1つの値で同時に合わない: 1.0→0.376/1.84日、2.0→0.488/2.10日(地球0.347/2.05日)
    rs = np.random.RandomState(seed); Wn = ndi.gaussian_filter(rs.randn(365, h, w).astype(np.float32), (0, 1.5, 1.5), mode=('nearest', 'nearest', 'wrap'))[:, iy, ix]
    Wt = np.fft.irfft(np.fft.rfft(Wn, axis=0) * amp, n=365, axis=0); Wt = Wt / Wt.std(0, keepdims=True)
    u = ndtr(Wt); wet = u > (1 - p)
    # 仮説(11-29): 雨の有無(数日続く大気の動き)と雨の量(短い対流)は別の波形。量の波形=有無の波形と混ぜ合い(AMT_MIX)+独立の波形(持続の強さAMT_CONT)
    am = float(os.environ.get('AMT_MIX', 0.0))
    if am < 1.0:
        ga = float(os.environ.get('AMT_CONT', 0.0)); amp2 = np.sqrt(np.stack([np.interp(la, np.array(cf['cents']), spec[:, k]) for k in range(len(f))], 0)); amp2[0] = 0; amp2 = amp2 * (1 + ga * np.exp(-f / 0.15))[:, None]
        W2 = ndi.gaussian_filter(np.random.RandomState(seed + 99).randn(365, h, w).astype(np.float32), (0, 1.5, 1.5), mode=('nearest', 'nearest', 'wrap'))[:, iy, ix]
        W2 = np.fft.irfft(np.fft.rfft(W2, axis=0) * amp2, n=365, axis=0); W2 = W2 / W2.std(0, keepdims=True)
        v = ndtr(am * Wt + np.sqrt(1 - am * am) * W2); ex2 = -np.log(np.clip(1 - v, 1e-9, 1)); R = (np.where(wet, 1.0 + np.maximum(mean_day / p - 1.0, 0.1) * ex2, 0.0) if os.environ.get('FLOOR1', '1') == '1' else np.where(wet, mean_day / p * ex2, 0.0)).astype(np.float32)   # 雨の日=1mm以上(地球の数え方)
    else:
        ex = -np.log(np.clip((1 - u) / p, 1e-9, 1))                      # 雨の日の中での順位から作る指数分布(平均1)
        if os.environ.get('FLOOR1', '1') == '1':                         # 雨の日=1mm以上(地球の数え方)。量=1mm+指数分布(平均 = 日平均雨量/雨の日割合 − 1mm)
            R = np.where(wet, 1.0 + np.maximum(mean_day / p - 1.0, 0.1) * ex, 0.0).astype(np.float32)
        else: R = np.where(wet, mean_day / p * ex, 0.0).astype(np.float32)
    np.savez_compressed(os.path.splitext(sys.argv[3])[0] + '_daily_sample.npz', R=R[:, ::7].astype(np.float16), iy=iy, ix=ix)       # 7画素に1つだけ保存(軽量見本)
    if os.environ.get('SAVE_FULL'): np.savez(os.environ['SAVE_FULL'], R=R, iy=iy, ix=ix, land=land)   # 検証用: 全画素の毎日の雨
    wgtc = np.cos(np.deg2rad(la)); print('世界地図の毎日の雨(式で作成)。緯度帯別: 雨の日% / 上位10日の割合% / 年降水mm   (地球の陸: 雨の日%・上位10日%)')
    earth = {(0, 15): (31.7, 35.8), (15, 30): (16.2, 57.1), (30, 45): (19.1, 45.7), (45, 60): (27.3, 32.2), (60, 70): (24.5, 32.4)}
    ann = R.sum(0); wetf = (R >= 1).mean(0); top10 = np.sort(R, axis=0)[::-1][:10].sum(0) / np.maximum(ann, 1e-6)
    for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 70)):
        m = (la >= lo) & (la < hi); ww = wgtc[m]; fm = lambda x: float((x[m] * ww).sum() / ww.sum())
        print(f'  {lo}-{hi}度: 雨の日{100 * fm(wetf):5.1f}% / 上位10日{100 * fm(top10):5.1f}% / 年{fm(ann):6.0f}mm   (地球 {earth[(lo, hi)][0]}% / {earth[(lo, hi)][1]}%)')
    x = np.sqrt(R); x = x - x.mean(0); print('前日との相関(平方根雨量): %.3f (地球0.347)' % ((x[1:] * x[:-1]).sum() / (x * x).sum()))
    wd = (R >= 1); print('雨の日の連続の平均の長さ: %.2f日 (地球2.05)' % (wd.sum() / np.maximum(((wd[1:] == 1) & (wd[:-1] == 0)).sum() + wd[0].sum(), 1)))
