# 海の降水の当てはめと地球との照合。係数は仮。使い方:
#   python3 -I ocean_fit.py <earth05.npz> <gpcp月降水 precip.mon.mean.nc> <出力coef.json>
# 地球の基準=GPCP v2.3 月降水(2.5度, 1991〜2020の月平年)。海マスだけ(海の割合80%以上)で、緯度のガウスの土台→倍率の順に当てはめる。世界平均には合わせない。
import sys, os, json, numpy as np, xarray as xr
from scipy.optimize import curve_fit
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ocean_common as oc
d = np.load(sys.argv[1]); z = d['z']; land = z > 0; H, W = land.shape
lat = 90 - 0.5 * (np.arange(H) + 0.5)
ocean = oc.ocean_of(land); F = oc.feats_of(ocean, lat)
ds = xr.open_dataset(sys.argv[2], decode_times=False); t = ds['time'].values
yr = 1800 + t / 365.25; sel = (yr >= 1991) & (yr < 2021)
pr = ds['precip'].values[sel].astype(np.float64); nmon = pr.shape[0] // 12; pr = pr[:nmon * 12].reshape(nmon, 12, 72, 144)   # 1991-01から
dim = np.array([31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]); clim = np.nanmean(pr, 0) * dim[:, None, None]       # mm/月
clim = clim[:, ::-1, :]; clim = np.roll(clim, -72, axis=2)                                                                 # 北が先頭・経度-180〜180
def blk(a): return a.reshape(72, 5, 144, 5)
of = blk(ocean.astype(float)).mean((1, 3)); lf = blk(land.astype(float)).mean((1, 3))
okc = of >= 0.8                                                                                                              # 2.5度マスのうち海が8割以上
def bmean(a): return (blk(np.where(ocean, a, 0.0)).sum((1, 3)) / np.maximum(blk(ocean.astype(float)).sum((1, 3)), 1))
FB = {k: bmean(v) for k, v in F.items()}; LA = lat.reshape(72, 5).mean(1)[:, None] * np.ones((1, 144)); LO = (-180 + 2.5 * np.arange(144) + 1.25)[None, :] * np.ones((72, 1))
use = okc & (np.abs(LA) < 70); iy, ix = np.nonzero(use); la = LA[iy, ix]; lo = LO[iy, ix]; fv = {k: v[iy, ix] for k, v in FB.items()}
Pm = clim[:, iy, ix]                                                                                                         # 12,N
wt = np.cos(np.deg2rad(la)); print('2.5度の海マス数', len(iy), '月降水の平均(面積加重) 年', round(float((Pm.sum(0) * wt).sum() / wt.sum())), 'mm')
# (1) 土台: 緯度5度×月の海の平均へ当てはめ(範囲つき・複数の出発点)
xs, ys = [], []
for m in range(12):
    for a in range(-70, 70, 5):
        mm = (la >= a) & (la < a + 5)
        if mm.sum() >= 5: xs.append((a + 2.5, oc.sval(m))); ys.append(Pm[m][mm].mean())
xs = np.array(xs); ys = np.array(ys)
rng = np.random.RandomState(0); best = None
for t_ in range(200):
    p0 = oc.P0 if t_ == 0 else [rng.uniform(l, h) for l, h in zip(oc.LO, oc.HI)]
    try: p, _ = curve_fit(oc.base, (xs[:, 0], xs[:, 1]), ys, p0=p0, bounds=(oc.LO, oc.HI), maxfev=20000)
    except Exception: continue
    r = ((ys - oc.base((xs[:, 0], xs[:, 1]), *p)) ** 2).sum()
    if best is None or r < best[0]: best = (r, p)
pb = best[1]
r2b = 1 - ((ys - oc.base((xs[:, 0], xs[:, 1]), *pb)) ** 2).sum() / ((ys - ys.mean()) ** 2).sum()
B = np.stack([oc.base((la, np.full(len(la), oc.sval(m))), *pb).clip(0) for m in range(12)])
print('土台の当てはまりR2(緯度5度×月の平均)', round(r2b, 3), ' 土台だけの月降水の相関', round(float(np.corrcoef(B.ravel(), Pm.ravel())[0, 1]), 3))
# (2) 倍率: log((P+1)/(B+1)) を項で回帰(重み=面積)。経度6ブロックの「1ブロック抜き」で検証
X = oc.design(fv, la); Y = np.log1p(Pm) - np.log1p(B); sw = np.sqrt(wt)[:, None]
def fitc(mask):
    Xa = X[mask]; Ya = Y[:, mask]; w_ = sw[mask]; A = np.concatenate([Xa * w_] * 12); b = np.concatenate([Ya[m] * w_[:, 0] for m in range(12)])
    return np.linalg.lstsq(A, b, rcond=None)[0]
def pred_from(c, lam):
    Em = np.exp(lam * (X @ c)); sm = np.ones(len(la)); out = np.zeros((12, len(la)))
    for a in range(-70, 70, 5):                       # 帯の規格化は全マスのEmで行う
        mb = (la >= a) & (la < a + 5)
        if mb.sum() > 5: sm[mb] = Em[mb].mean()
    for m in range(12): out[m] = (B[m] + 1) * Em / sm - 1
    return out.clip(0)
blocks = np.floor((lo + 180) / 60).astype(int); res = {}
for lam in (0.0, 0.5, 0.75, 1.0):
    pr_cv = np.zeros_like(Pm)
    for b in range(6):
        tr = blocks != b; c = fitc(tr); Pp = pred_from(c, lam); pr_cv[:, blocks == b] = Pp[:, blocks == b]
    r = float(np.corrcoef(pr_cv.ravel(), Pm.ravel())[0, 1]); rl = float(np.corrcoef(np.log1p(pr_cv).ravel(), np.log1p(Pm).ravel())[0, 1]); res[lam] = (r, rl)
    print(f'倍率の強さλ={lam}: 経度ブロック抜き検証の月降水の相関 {r:.3f} (log {rl:.3f})')
lam = max((0.5, 0.75, 1.0), key=lambda k: res[k][0]); cm = fitc(np.ones(len(la), bool))
coef = {'note': '係数は仮。確定ではない。GPCP v2.3 1991-2020月平年・海マス(海8割以上)・|緯度|<70で当てはめ', 'base_params': pb.tolist(), 'mult_coef': cm.tolist(), 'mult_names': oc.NAMES, 'lam': lam, 'R2_土台': float(r2b), 'cv_corr': {str(k): v[0] for k, v in res.items()}, 'LSCALE': oc.LSCALE, 'LCOAST': oc.LCOAST}
json.dump(coef, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
print('選んだλ(検証が最大)=', lam); print('倍率の係数:', {n: round(float(v), 2) for n, v in zip(oc.NAMES, cm)})
# (3) 地球と照合(全マスに当てはめた結果)
Pf = pred_from(cm, lam); Pa_e = Pm.sum(0); Pa_f = Pf.sum(0); Pa_b = B.sum(0)
print('\n緯度帯別の年降水 mm (海, 面積加重)  GPCP / 式 / 土台のみ')
for a in range(-60, 70, 15):
    mm = (la >= a) & (la < a + 15); w_ = wt[mm]; f = lambda v: float((v[mm] * wt[mm]).sum() / w_.sum())
    print(f'  {a:>4}〜{a + 15:>3}度: {f(Pa_e):6.0f} / {f(Pa_f):6.0f} / {f(Pa_b):6.0f}')
print('\n東西差 (東側の海=東の陸のほうが近い / 西側の海) の年降水比 GPCP 対 式')
east = fv['dE'] < fv['dW']
for a, b in ((-35, -12), (-12, 0), (0, 12), (12, 35), (35, 70), (-70, -35)):
    mm = (la >= a) & (la < b); e = mm & east; w2 = mm & ~east
    r_e = Pa_e[e].mean() / Pa_e[w2].mean(); r_f = Pa_f[e].mean() / Pa_f[w2].mean(); print(f'  {a:>4}〜{b:>3}度: 地球 {r_e:.2f} / 式 {r_f:.2f}   (地球 東{Pa_e[e].mean():.0f} 西{Pa_e[w2].mean():.0f})')
print('\n収束帯(熱帯の降水ピーク)の緯度 度 (|緯度|<20の海の経度平均)  地球 / 式')
for m, nm in ((0, '1月'), (3, '4月'), (6, '7月'), (9, '10月')):
    mm = np.abs(la) < 20; las = np.unique(la[mm]); ze = np.array([Pm[m][mm & (la == v)].mean() for v in las]); zf = np.array([Pf[m][mm & (la == v)].mean() for v in las])
    print(f'  {nm}: {las[ze.argmax()]:.2f} / {las[zf.argmax()]:.2f}   (ピーク値 {ze.max():.0f} / {zf.max():.0f} mm/月)')
mmc = np.corrcoef(Pf.ravel(), Pm.ravel())[0, 1]; print('\n全体: 月降水の相関(式と地球, 当てはめ内)', round(float(mmc), 3), ' 年降水の相関', round(float(np.corrcoef(Pa_f, Pa_e)[0, 1]), 3))
# (4) 陸海比(同じ資料GPCPで。陸=陸が8割以上の2.5度マス)
okl = (lf >= 0.8) & (np.abs(LA) < 70); wl = np.cos(np.deg2rad(LA))
for nm, hi_ in (('|緯度|<70', 70), ('|緯度|<60', 60)):
    ml = okl & (np.abs(LA) < hi_); mo_ = use & (np.abs(LA) < hi_)
    El = (clim.sum(0)[ml] * wl[ml]).sum() / wl[ml].sum(); Eo = (clim.sum(0)[mo_] * wl[mo_]).sum() / wl[mo_].sum(); print(f'陸海比 GPCP同士({nm}): 陸 {El:.0f} / 海 {Eo:.0f} = {El / Eo:.2f}')
