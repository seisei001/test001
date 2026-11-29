# 毎日の雨(簡易)。月降水(いまの形)に、別の簡易計算=波形→雨の有無(降る確率=月降水の関数)→量(1mm+指数分布)を当てはめる。
# 連動の式を統合済み(11-29 ユーザー指示「三つの結果がでたら統合して」)。連動係数はすべて【仮】=採用中の案(確定ではない)。COUPLING=iso で元の等方ガウス(広がり1.5マス)に戻せる。
# 連動の式の出どころ: coupling_fit.py(地球CPC日降水2015-16・陸のみ・0.5度の同時相関)。試験版 coupling_daily.py と同じ内容。
# 使い方: python3 -I daily_gen.py prep <earth05.npz> <daily_coef.json>   # 地球から「月降水→雨の日割合」の曲線と緯度ごとの周期の力を作る
#         python3 -I daily_gen.py run <daily_coef.json> <climate_formula2.npz> <world-data.png> [seed]   # 世界地図の毎日の雨を作り、緯度帯別に地球と比べる
import sys, json, numpy as np
from scipy import ndimage as ndi
from scipy.optimize import curve_fit
from scipy.special import ndtr
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import climate_base as cb
EDGES = [0, 15, 30, 45, 60, 70]; CENTS = np.array([7.5, 22.5, 37.5, 52.5, 65.0])
MO = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365])

# ===== 連動の式(11-29 試作。係数はすべて【仮】=地球CPC日降水2015-16・陸のみ・0.5度の同時相関から。世界平均への当てはめはしていない) =====
KMC = 55.6
A_OCC = float(os.environ.get('A_OCC', 1.4)); L0_OCC = float(os.environ.get('L0_OCC', 650.0))      # 雨の有無の連動 = exp(-(距離/L)^1.4)。基準の長さ650km(冬・熱帯・雨の少ない月)
G_LAT_X = np.array([5, 15, 25, 35, 45, 55, 65.]); G_LAT_Y = np.array([0, .14, .17, .18, .05, .06, 0.])           # 緯度帯ごとの長さの対数の足し(10-40度で長い)
AMP_SEASON = 0.23; AMP_P = 0.22; AMP_SEA = 0.05                                                                     # 夏で短い・雨の確率が高いほど短い・海から遠いと長い
L_AMT_X = G_LAT_X; L_AMT_Y = np.array([234, 233, 227, 248, 270, 291, 300.])                                         # 雨量の連動 = c0*exp(-距離/L)
def summerness(day, la_signed):                                                                                       # その半球の夏度(0=冬の盛り 1=夏の盛り)
    d = np.where(la_signed[None] >= 0, day[:, None], (day[:, None] + 182.5) % 365); return 0.5 * (1 - np.cos(2 * np.pi * (d - 15) / 365))
def target_L_occ(day, la_signed, p, ds):
    lat = np.abs(la_signed)[None]; return (L0_OCC * np.exp(np.interp(lat, G_LAT_X, G_LAT_Y) - AMP_SEASON * summerness(day, la_signed) - AMP_P * np.log10(np.clip(p, 0.06, 0.6) / 0.06) + AMP_SEA * (1 - np.exp(-ds[None] / 600.0)))).astype(np.float32)
def kernel_amp(Hc, w, cosphi, L, a):
    dy = np.minimum(np.arange(Hc), Hc - np.arange(Hc))[:, None]; dx = np.minimum(np.arange(w), w - np.arange(w))[None]
    d = np.hypot(dy * KMC, dx * KMC * cosphi); Sp = np.fft.rfft2(np.exp(-(d / L) ** a)).real; return np.sqrt(np.clip(Sp, 0, None)).astype(np.float32)
def coupled_field(noise, iy, ix, la_signed, Lt, a, bank, bandrows=10, margin=40):
    """noise: (365,h,w)の白色正規乱数。Lt: (365,N)の目標の連動の長さkm。長さの棚(bank)ごとに(緯度帯ごとに東西の幅=cos緯度で)フィルターをかけた場を作り、目標の長さに合わせて隣り合う2つを混ぜる"""
    T, h, w = noise.shape; N = len(iy); out = np.zeros((T, N), np.float32); lnb = np.log(bank); lt = np.log(np.clip(Lt, bank[0], bank[-1])).astype(np.float32); kk = np.clip(np.searchsorted(lnb, lt, side='right') - 1, 0, len(bank) - 2).astype(np.int8)
    fr = np.clip((lt - lnb[kk].astype(np.float32)) / (lnb[kk + 1] - lnb[kk]).astype(np.float32), 0, 1).astype(np.float32); del lt; lat_row = 90 - 180 * (np.arange(h) + 0.5) / h
    for r0 in range(0, h, bandrows):
        cells = np.nonzero((iy >= r0) & (iy < r0 + bandrows))[0]
        if len(cells) == 0: continue
        c0r = max(0, r0 - margin); c1r = min(h, r0 + bandrows + margin); sub = np.fft.rfft2(noise[:, c0r:c1r], axes=(1, 2)); cosphi = np.cos(np.deg2rad(lat_row[min(h - 1, r0 + bandrows // 2)]))
        for k in range(len(bank)):
            m = (kk[:, cells] == k) | (kk[:, cells] + 1 == k)
            if not m.any(): continue
            F = np.fft.irfft2(sub * kernel_amp(c1r - c0r, w, cosphi, bank[k], a)[None], s=(c1r - c0r, w), axes=(1, 2))[:, iy[cells] - c0r, ix[cells]]
            wk = np.where(kk[:, cells] == k, 1 - fr[:, cells], np.float32(0)) + np.where(kk[:, cells] + 1 == k, fr[:, cells], np.float32(0)); out[:, cells] += wk * F
        del sub
    return out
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
    if os.environ.get('ANOM_YEAR') is not None and os.environ.get('ANOM_YEAR') != '':          # 異常係数(11-29): その年の月降水に「年・月の係数」をかける(干ばつ年・多雨年)。anomaly_gen.py。係数は【仮】。ANOM_YEAR=0,1,2…(年の番号。乱数は seed)
        import anomaly_gen as ag; ky = int(os.environ['ANOM_YEAR']); Cy = ag.anomaly_coef(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'anomaly_coef.json'))), Pmon, land, lat, ky + 1, seed)[ky]; Pv = Pv * Cy[:, iy, ix]
        print('異常係数: %d年目 年降水の係数(平年比) 緯度帯別 %s' % (ky, ' / '.join('%d〜%d度 %.2f' % (lo, hi, float(Pv[:, (la >= lo) & (la < hi)].sum() / np.maximum(Pmon[:, iy, ix][:, (la >= lo) & (la < hi)].sum(), 1e-9))) for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 70)))))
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
    G = float(os.environ.get('RAIN_CONT', 0.8)); from scipy import ndimage as _ndi
    dsea = _ndi.distance_transform_edt(land) * 57.0; ds = dsea[iy, ix]; w_lat = np.clip((45 - la) / 15, 0, 1); DK = float(os.environ.get('DIST_CUT', 0.3))   # 低〜亜熱帯は海から離れるほど持続が弱い(地球: 前日相関0.33→0.22)
    Gp = G * (1 - DK * w_lat * (1 - np.exp(-ds / 500.0))); amp = amp * (1 + Gp[None] * np.exp(-f / 0.15)[:, None])   # 雨の連続の項(試作): 低い周波数(数日の持続)を強める。既定1.0(0で従来)。前日相関と雨の連続長は1つの値で同時に合わない: 1.0→0.376/1.84日、2.0→0.488/2.10日(地球0.347/2.05日)
    CPL = os.environ.get('COUPLING', 'new'); rs = np.random.RandomState(seed); lat_signed = LAT[iy, ix]
    if CPL == 'iso': Wn = ndi.gaussian_filter(rs.randn(365, h, w).astype(np.float32), (0, 1.5, 1.5), mode=('nearest', 'nearest', 'wrap'))[:, iy, ix]
    else:
        Lt = target_L_occ(day, lat_signed, p, ds); print('有無の連動の長さL(km): 5/50/95%%点 %.0f / %.0f / %.0f' % tuple(np.percentile(Lt, [5, 50, 95])))
        nz = rs.randn(365, h, w).astype(np.float32); Wn = coupled_field(nz, iy, ix, lat_signed, Lt, A_OCC, np.array([380., 500., 650., 850.])); del Lt, nz
    Wt = np.fft.irfft(np.fft.rfft(Wn, axis=0) * amp, n=365, axis=0); Wt = Wt / Wt.std(0, keepdims=True)
    u = ndtr(Wt); wet = u > (1 - p)
    # 仮説(11-29): 雨の有無(数日続く大気の動き)と雨の量(短い対流)は別の波形。量の波形=有無の波形と混ぜ合い(AMT_MIX)+独立の波形(持続の強さAMT_CONT)
    am = float(os.environ.get('AMT_MIX', 0.0))
    if am < 1.0:
        ga = float(os.environ.get('AMT_CONT', 0.0)); amp2 = np.sqrt(np.stack([np.interp(la, np.array(cf['cents']), spec[:, k]) for k in range(len(f))], 0)); amp2[0] = 0; amp2 = amp2 * (1 + ga * np.exp(-f / 0.15))[:, None]
        if CPL == 'iso': W2 = ndi.gaussian_filter(np.random.RandomState(seed + 99).randn(365, h, w).astype(np.float32), (0, 1.5, 1.5), mode=('nearest', 'nearest', 'wrap'))[:, iy, ix]
        else:
            LA = np.interp(np.abs(lat_signed), L_AMT_X, L_AMT_Y)[None] * np.ones((365, 1)); r2 = np.random.RandomState(seed + 99)
            nz = r2.randn(365, h, w).astype(np.float32); Fa = coupled_field(nz, iy, ix, lat_signed, LA.astype(np.float32), 1.0, np.array([220., 260., 300.])); del nz; Fa /= Fa.std(0, keepdims=True)
            c0 = np.clip(0.74 + 0.22 * summerness(day, lat_signed) + 0.11 * np.log10(np.clip(p, 0.06, 0.6) / 0.06) - 0.06 * np.abs(lat_signed)[None] / 60, 0.5, 1.0)
            W2 = np.sqrt(c0) * Fa + np.sqrt(1 - c0) * r2.randn(365, N).astype(np.float32)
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
