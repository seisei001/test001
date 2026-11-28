# 亜熱帯(15〜35度)の砂漠の乾きを説明する特徴を探す。年降水のlog(土台で割った比)を、この帯だけで回帰し、経度のかたまり(30度ごと)で分けて検証する。
# 使い方: python3 -I desert_eval.py <earth05.npz> <formula2_coef.json>
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import climate_base as cb
from climate_formula import features, rh_design
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'climate_formula2.py'), encoding='utf-8').read().split("if sys.argv[1] == 'fit':")[0]
ns = {'__file__': os.path.join(os.path.dirname(os.path.abspath(__file__)), 'climate_formula2.py')}; a0 = sys.argv[:]; sys.argv = [a0[0], 'x'] + a0[1:]; exec(compile(src, 'cf2', 'exec'), ns); base = ns['base']
d = np.load(a0[1]); z = d['z']; P2 = d['P'].astype(np.float32); cf = json.load(open(a0[2])); pb = np.array(cf['base_params']); cr = np.array(cf['rh_coef'])
land = z > 0; elev = np.clip(z / 1000.0, 0, None); feats, (iy0, ix0, h, w, LAT) = features(land, elev)
mo = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365]); Pm = np.stack([np.nansum(np.nanmean(P2, axis=0)[mo[m]:mo[m + 1]], axis=0) for m in range(12)]); ok = ~np.isnan(P2[0, 0])[iy0, ix0]; del P2
T = np.stack([Pm[m][iy0, ix0][ok] for m in range(12)]); la = feats[0]['la'][ok]; lon = (ix0[ok] + 0.5) * 360.0 / w - 180.0
B = np.stack([base((f['la'], np.full(len(f['la']), f['s'])), *pb).clip(0)[ok] for f in feats])
RH = np.stack([np.clip(rh_design(f) @ cr, 0.05, 0.99)[ok] for f in feats]); F = lambda k: np.stack([f[k][ok] for f in feats])
dist, fetch, up, wind = F('dist'), F('fetch'), F('up'), F('wind'); el = feats[0]['elev'][ok]
good = np.isfinite(T).all(0) & (np.abs(la) >= 15) & (np.abs(la) < 35)
y = np.log1p(T.sum(0)) - np.log1p(B.sum(0)); print('15〜35度の画素 %d / 年降水のlog比の標準偏差 %.2f / 10・25・50・75・90パーセンタイル: ' % (good.sum(), y[good].std()) + ' '.join('%.2f' % v for v in np.percentile(y[good], [10, 25, 50, 75, 90])))
D = dist.mean(0); Fe = fetch.mean(0); U = up.mean(0); Wd = wind.mean(0); R = RH.mean(0); aL = np.abs(la)
sets = {'いまの倍率の項(海距離・風上距離・登り・標高・湿度・風)': [np.exp(-D / 300), np.exp(-D / 1500), np.exp(-Fe / 300), np.exp(-Fe / 1500), U / 1000, el, R, np.log1p(Wd)],
        '+ 対数の距離・緯度との組み合わせ': [np.exp(-D / 300), np.exp(-D / 1500), np.exp(-Fe / 300), np.exp(-Fe / 1500), U / 1000, el, R, np.log1p(Wd), np.log1p(D), np.log1p(Fe), np.log1p(D) * aL / 30, np.log1p(Fe) * aL / 30, aL / 30, (aL / 30) ** 2],
        '+ 経度の向き(陸の西側か東側か)': [np.exp(-D / 300), np.exp(-D / 1500), np.exp(-Fe / 300), np.exp(-Fe / 1500), U / 1000, el, R, np.log1p(Wd), np.log1p(D), np.log1p(Fe), np.log1p(D) * aL / 30, np.log1p(Fe) * aL / 30, aL / 30, (aL / 30) ** 2]}
import xarray as xr
from scipy import ndimage as ndi
v = xr.open_dataset('/home/claude/earthdata/rhum.nc', decode_times=False)['rhum'].values.astype(np.float32); lat_all = cb.lat_rows(h)
ly = np.interp(lat_all, np.linspace(90, -90, 73)[::-1], np.arange(73)[::-1]); lx = (((np.arange(w) * 0.5 + 0.25) + 180.0) % 360.0) / 2.5
yy, xx = np.meshgrid(ly, lx, indexing='ij'); RHr = np.stack([ndi.map_coordinates(v[m], [yy, xx], order=1, mode='grid-wrap') for m in range(12)]).mean(0)[iy0[ok], ix0[ok]] / 100.0
sets['地球の実際の相対湿度(年平均)だけ'] = [RHr]; sets['実際の湿度+海距離+風上距離'] = [RHr, np.exp(-D / 300), np.exp(-D / 1500), np.exp(-Fe / 300), np.exp(-Fe / 1500)]
print('実際の湿度と年降水log比の相関(15〜35度): %.2f / 想定した湿度との相関: %.2f' % (np.corrcoef(RHr[good], y[good])[0, 1], np.corrcoef(R[good], y[good])[0, 1]))

blk = np.floor((lon + 180) / 30).astype(int); Tm = np.stack([f['T'][ok] for f in feats]).mean(0); Tmin = np.stack([f['T'][ok] for f in feats]).min(0); Tmax = np.stack([f['T'][ok] for f in feats]).max(0)
def cv(cols, target, msk):
    X = np.column_stack([np.ones(len(D))] + cols); pr = np.zeros(len(D))
    for b in range(12):
        te = msk & (blk == b); tr = msk & (blk != b)
        if te.sum() < 5: continue
        c = np.linalg.lstsq(X[tr], target[tr], rcond=None)[0]; pr[te] = X[te] @ c
    return 1 - ((target[msk] - pr[msk]) ** 2).sum() / ((target[msk] - target[msk].mean()) ** 2).sum()
g2 = good
print('実際の相対湿度(年平均)の15〜35度の標準偏差 %.3f' % RHr[g2].std())
cands = {'距離のみ': [np.exp(-D / 300), np.exp(-D / 1500), np.exp(-Fe / 300), np.exp(-Fe / 1500)],
         '+気温': [np.exp(-D / 300), np.exp(-D / 1500), np.exp(-Fe / 300), np.exp(-Fe / 1500), Tm, Tm ** 2],
         '+気温+標高+緯度': [np.exp(-D / 300), np.exp(-D / 1500), np.exp(-Fe / 300), np.exp(-Fe / 1500), Tm, Tm ** 2, el, aL / 30],
         '+気温の年較差': [np.exp(-D / 300), np.exp(-D / 1500), np.exp(-Fe / 300), np.exp(-Fe / 1500), Tm, Tm ** 2, el, aL / 30, Tmax - Tmin],
         '+遠い距離(3000km)': [np.exp(-D / 300), np.exp(-D / 1500), np.exp(-D / 3000), np.exp(-Fe / 300), np.exp(-Fe / 1500), np.exp(-Fe / 3000), Tm, Tm ** 2, el, aL / 30, Tmax - Tmin]}
for nm, cols in cands.items(): print('実際の湿度を予測 %s: 経度かたまり検証R2 = %.3f' % (nm, cv(cols, RHr, g2)))
print('降水log比を予測する場合(予測した湿度を使う): ', end='')
c_best = cands['+遠い距離(3000km)']; X = np.column_stack([np.ones(len(D))] + c_best); pr = np.zeros(len(D))
for b in range(12):
    te = g2 & (blk == b); tr = g2 & (blk != b)
    if te.sum() < 5: continue
    pr[te] = X[te] @ np.linalg.lstsq(X[tr], RHr[tr], rcond=None)[0]
print('予測湿度→降水log比 R2 = %.3f (実際の湿度なら0.496)' % cv([pr], y, g2))
