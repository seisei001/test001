# 海の毎日の雨(簡易)=daily_gen.py と同じ作り(波形→雨の有無→量)を、海の月降水(ocean_precip.npz の P_ocean)に当てはめる。連動の式・波形の作りは daily_gen.py の前半(関数)をそのまま使う。係数は【仮】=採用中の案(確定ではない)。
# 11-29 ユーザー指示「三つの結果がでたら統合して」。海の曲線・緯度帯別の曲線・周期の力は ocean_daily.py(GPCP 1DD 1度 2014-15)で当てはめ、ocean_daily_coef.json に入っている。
# 使い方: python3 -I ocean_daily_gen.py <ocean_daily_coef.json> <ocean_precip.npz> <world-data.png> [seed]    環境変数: OCEAN_STRIDE(既定2=縦横2マスに1つだけ計算) OCEAN_G(緯度帯ごとの持続の強さ。既定 1.2,0.8,0.8,0.3,1.0) COUPLING=iso で等方ガウス
# 限界: 連動の式は陸(CPC)で測った値のまま使っている(海の0.5度の連動は測れていない)。前日相関と雨の連続日数は1つの値では同時に合わない(陸と同じ)。上位10日の割合は地球の海より低い。
import sys, os, json, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
src = open(os.path.join(HERE, 'daily_gen.py'), encoding='utf-8').read().split("if sys.argv[1] == 'prep':")[0]
a0 = sys.argv[:]; sys.argv = [a0[0], 'x'] + a0[1:]; ns = {'__file__': os.path.join(HERE, 'daily_gen.py')}; exec(compile(src, 'dg', 'exec'), ns); sys.argv = a0
import ocean_common as oc, climate_base as cb
from scipy import ndimage as ndi
from scipy.special import ndtr
MO = ns['MO']; CENTS = ns['CENTS']; pcurve = ns['pcurve']; coupled_field = ns['coupled_field']; target_L_occ = ns['target_L_occ']; summerness = ns['summerness']; L_AMT_X = ns['L_AMT_X']; L_AMT_Y = ns['L_AMT_Y']
cf = json.load(open(sys.argv[1])); spec = np.array(cf['spec']); BA = np.array(cf['band_ab']); seed = int(sys.argv[4]) if len(sys.argv) > 4 else 1; stride = int(os.environ.get('OCEAN_STRIDE', 2))
GB = np.array([float(x) for x in os.environ.get('OCEAN_G', '1.2,0.8,0.8,0.3,1.0').split(',')])
land, _ = cb.load(sys.argv[3]); h, w = land.shape; lat = cb.lat_rows(h); LAT = lat[:, None] * np.ones((1, w)); ocean = oc.ocean_of(land); Pm = np.load(sys.argv[2])['P_ocean'].astype(np.float32)
sub = np.zeros((h, w), bool); sub[::stride, ::stride] = True; iy, ix = np.nonzero(ocean & (np.abs(LAT) < 70) & sub); N = len(iy); la = np.abs(LAT[iy, ix]); lat_signed = LAT[iy, ix]; Pv = Pm[:, iy, ix]
if os.environ.get('ANOM_YEAR'):                                                              # 異常係数(11-29): 海の月降水にも年・月の係数をかける(anomaly_gen.py)。【仮】
    import anomaly_gen as ag; ky = int(os.environ['ANOM_YEAR']); Cy = ag.anomaly_coef(json.load(open(os.path.join(HERE, 'anomaly_coef.json'))), Pm, land, lat, ky + 1, seed)[ky]; Pv = Pv * Cy[:, iy, ix]
day = np.arange(365) + 0.5; mid = (MO[:-1] + MO[1:]) / 2.0; idx = np.searchsorted(mid, day) % 12; i0 = (idx - 1) % 12; d0 = (mid[i0] - day) % 365; d1 = (mid[idx % 12] - day) % 365; wg = d1 / np.maximum(d0 + d1, 1e-9)
Pday = (Pv[i0] * wg[:, None] + Pv[idx % 12] * (1 - wg)[:, None]).astype(np.float32); a_ = np.interp(la, CENTS, BA[:, 0])[None]; b_ = np.interp(la, CENTS, BA[:, 1])[None]; p = pcurve(Pday, a_, b_).clip(0.01, 0.95); mean_day = Pday / 30.4
f = np.fft.rfftfreq(365, 1.0); amp0 = np.sqrt(np.stack([np.interp(la, np.array(cf['cents']), spec[:, k]) for k in range(len(f))], 0)); amp0[0] = 0; G = np.interp(la, CENTS, GB); amp = amp0 * (1 + G[None] * np.exp(-f / 0.15)[:, None])
CPL = os.environ.get('COUPLING', 'new'); rs = np.random.RandomState(seed); ds0 = np.zeros(N)
if CPL == 'iso': Wn = ndi.gaussian_filter(rs.randn(365, h, w).astype(np.float32), (0, 1.5, 1.5), mode=('nearest', 'nearest', 'wrap'))[:, iy, ix]
else: Wn = coupled_field(rs.randn(365, h, w).astype(np.float32), iy, ix, lat_signed, target_L_occ(day, lat_signed, p, ds0), ns['A_OCC'], np.array([380., 500., 650., 850.]))
Wt = np.fft.irfft(np.fft.rfft(Wn, axis=0) * amp, n=365, axis=0); Wt = Wt / Wt.std(0, keepdims=True); wet = ndtr(Wt) > (1 - p)
r2 = np.random.RandomState(seed + 99)
if CPL == 'iso': W2 = ndi.gaussian_filter(r2.randn(365, h, w).astype(np.float32), (0, 1.5, 1.5), mode=('nearest', 'nearest', 'wrap'))[:, iy, ix]
else:
    LA = np.interp(la, L_AMT_X, L_AMT_Y)[None] * np.ones((365, 1)); Fa = coupled_field(r2.randn(365, h, w).astype(np.float32), iy, ix, lat_signed, LA.astype(np.float32), 1.0, np.array([220., 260., 300.])); Fa /= Fa.std(0, keepdims=True)
    c0 = np.clip(0.74 + 0.22 * summerness(day, lat_signed) + 0.11 * np.log10(np.clip(p, 0.06, 0.6) / 0.06) - 0.06 * la[None] / 60, 0.5, 1.0); W2 = np.sqrt(c0) * Fa + np.sqrt(1 - c0) * r2.randn(365, N).astype(np.float32)
W2 = np.fft.irfft(np.fft.rfft(W2, axis=0) * amp0, n=365, axis=0); W2 = W2 / W2.std(0, keepdims=True); ex = -np.log(np.clip(1 - ndtr(W2), 1e-9, 1))
R = np.where(wet, 1.0 + np.maximum(mean_day / p - 1.0, 0.1) * ex, 0.0).astype(np.float32)
if os.environ.get('SAVE_FULL'): np.savez(os.environ['SAVE_FULL'], R=R, iy=iy, ix=ix)
earth = {(0, 15): (41.0, 29.0, .581, 3.86), (15, 30): (22.6, 42.4, .576, 2.45), (30, 45): (35.9, 27.3, .300, 2.18), (45, 60): (49.5, 16.3, .124, 2.22), (60, 70): (44.8, 17.6, .238, 2.31)}
wt = np.cos(np.deg2rad(la)); ann = R.sum(0); wetf = (R >= 1).mean(0); top = np.sort(R, 0)[::-1][:10].sum(0) / np.maximum(ann, 1e-6)
print(f'海の毎日の雨(式で作成, {N}マス, {stride}マスに1つ)。緯度帯別: 雨の日% / 上位10日% / 前日相関 / 雨の連続日 / 年降水mm   (地球=GPCP 1DD 海)')
for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 70)):
    m = (la >= lo) & (la < hi); fm = lambda x: float((x[m] * wt[m]).sum() / wt[m].sum()); x = np.sqrt(R[:, m]); x = x - x.mean(0); r1 = float((x[1:] * x[:-1]).sum() / (x * x).sum()); wd = R[:, m] >= 1; sp = wd.sum() / np.maximum(((wd[1:] == 1) & (wd[:-1] == 0)).sum() + wd[0].sum(), 1); e = earth[(lo, hi)]
    print(f'  {lo}-{hi}度: {100 * fm(wetf):5.1f} / {100 * fm(top):5.1f} / {r1:.3f} / {sp:.2f} / {fm(ann):5.0f}   (地球 {e[0]} / {e[1]} / {e[2]} / {e[3]})')
