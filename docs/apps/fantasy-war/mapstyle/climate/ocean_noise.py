# 海の地域の揺らぎ(11-29 統合作業)。陸の noise と同じ考え: 土台×倍率で説明できない地球(GPCP月降水 2.5度, 1991-2020月平年)の残りの大きさ・広がり・月ごとの持続を測り、ocean_coef.json の noise に書く。係数は【仮】。
# 使い方: python3 -I ocean_noise.py <earth05.npz> <gpcp月降水 precip.mon.mean.nc> <ocean_coef.json>
import sys, os, json, numpy as np, xarray as xr
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import ocean_common as oc
d = np.load(sys.argv[1]); land = d['z'] > 0; H, W = land.shape; lat = 90 - 0.5 * (np.arange(H) + 0.5); cf = json.load(open(sys.argv[3]))
ocean = oc.ocean_of(land); F = oc.feats_of(ocean, lat); Pm = oc.predict(cf, ocean, F, lat)                          # 12,H,W 土台×倍率(揺らぎなし)
ds = xr.open_dataset(sys.argv[2], decode_times=False); yr = 1800 + ds['time'].values / 365.25; sel = (yr >= 1991) & (yr < 2021); pr = ds['precip'].values[sel].astype(np.float64); n = pr.shape[0] // 12; pr = pr[:n * 12].reshape(n, 12, 72, 144)
dim = np.array([31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]); obs = (np.nanmean(pr, 0) * dim[:, None, None])[:, ::-1, :]; obs = np.roll(obs, -72, axis=2)
blk = lambda a: a.reshape(72, 5, 144, 5); of = blk(ocean.astype(float)).mean((1, 3)); okc = of >= 0.8
mod = np.stack([blk(np.where(ocean, Pm[m], 0.0)).sum((1, 3)) / np.maximum(blk(ocean.astype(float)).sum((1, 3)), 1) for m in range(12)])
LA = lat.reshape(72, 5).mean(1)[:, None] * np.ones((1, 144)); use = okc & (np.abs(LA) < 70)
ya = np.log1p(obs.sum(0)) - np.log1p(mod.sum(0)); ym = np.log1p(obs) - np.log1p(mod) - ya[None]                    # 年の部分 / 月ごとの部分(年の部分を引く)
pc = np.array([1, 3, 5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 85, 90, 95, 97, 99]) / 100.0; cents = [5, 15, 25, 35, 45, 55, 65]; Q = []
for c in cents:
    m = use & (np.abs(LA) >= c - 5) & (np.abs(LA) < c + 5); Q.append(np.quantile(ya[m], pc).tolist()); print('|緯度| %d〜%d度 海マス%d 年の揺らぎ(対数) 中央値 %.2f 標準偏差 %.2f' % (c - 5, c + 5, m.sum(), np.median(ya[m]), ya[m].std()))
sdm = float(ym[:, use].std()); print('月ごとの揺らぎの標準偏差(対数)', round(sdm, 2))
# 広がり: 年の揺らぎの東西の自己相関(2.5度刻み)→ガウスの σ(0.5度マス)を探す
def autocorr(A, lag):
    a = A.copy(); a[~use] = np.nan; a = a - np.nanmean(a); b = np.roll(a, -lag, 1); ok = np.isfinite(a) & np.isfinite(b); return float((a * b)[ok].sum() / np.sqrt((a[ok] ** 2).sum() * (b[ok] ** 2).sum()))
ac = [autocorr(ya, k) for k in (1, 2, 3, 4)]; print('年の揺らぎの東西自己相関 (2.5,5,7.5,10度):', np.round(ac, 2))
rng = np.random.RandomState(0); best = None
from scipy import ndimage as ndi
for sg in (4, 6, 8, 10, 12, 15, 20, 25, 30):
    g = ndi.gaussian_filter(rng.randn(360, 720), sg, mode=('nearest', 'wrap')); g = g / g.std(); gg = blk(g).mean((1, 3)); gg = (gg - gg.mean()) / gg.std(); a = np.array([float(np.mean(gg * np.roll(gg, -k, 1))) for k in (1, 2, 3, 4)])
    e = ((a - np.array(ac)) ** 2).sum()
    if best is None or e < best[0]: best = (e, sg)
print('ガウスの広がり(0.5度マス)', best[1])
acm = [autocorr(ym[m], 0 + 1) for m in range(12)]; rho = float(np.mean([np.corrcoef(ym[m][use], ym[(m + 1) % 12][use])[0, 1] for m in range(12)])); print('月ごとの揺らぎの月→翌月の相関', round(rho, 2))
cf['noise'] = {'sig_year': best[1], 'std_month': sdm, 'rho': rho, 'sig_month': best[1], 'year_q': {'cents': cents, 'p': pc.tolist(), 'q': Q}, 'メモ': '仮。GPCP 2.5度の残りから(11-29)。広がりは0.5度マス換算'}
json.dump(cf, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
