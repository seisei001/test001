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


print('15〜35度: 実際の相対湿度/年降水log比 と各特徴の相関(経度かたまり別に符号がそろうか)')
Tm = np.stack([f['T'][ok] for f in feats]).mean(0)
names = {'log(1+海距離)': np.log1p(D), 'log(1+風上距離)': np.log1p(Fe), '気温': Tm, '標高': el, '緯度': aL, '風上で登った高さ': U}
blk = np.floor((lon + 180) / 60).astype(int)
for nm, x in names.items():
    row = []
    for b in range(6):
        m = good & (blk == b)
        row.append('%5.2f' % np.corrcoef(x[m], RHr[m])[0, 1] if m.sum() > 100 else '  -  ')
    print('%-14s 全体 湿度%5.2f 降水%5.2f | 経度60度ごとの湿度との相関: ' % (nm, np.corrcoef(x[good], RHr[good])[0, 1], np.corrcoef(x[good], y[good])[0, 1]) + ' '.join(row))
# 向き別の距離: その地点から東(西)へ進んで最初に海に出るまでの距離(行方向、km、周期境界)
def run_dist(landm, direction):
    hh, ww = landm.shape; out = np.zeros((hh, ww), np.float32); cur = np.zeros(hh, np.float32)
    cols = range(ww - 1, -1, -1) if direction == 'E' else range(ww)
    for rep in range(2):                                                 # 周期境界のため2周
        cur = np.where(landm[:, cols[0]], 0, 0).astype(np.float32); 
        for c in cols:
            cur = np.where(landm[:, c], cur + 1, 0).astype(np.float32); out[:, c] = cur
    return out * 55.6 * np.cos(np.deg2rad(np.clip(np.abs(cb.lat_rows(hh)), 0, 80)))[:, None]
dE = run_dist(land, 'E')[iy0[ok], ix0[ok]]; dW = run_dist(land, 'W')[iy0[ok], ix0[ok]]
# 注: Eは「東側の海まで」=この地点の風上が東(貿易風)なら風上までの距離ではなく風下側。風上=東向き風なら東の海が水蒸気の源。
for nm, x in {'log(1+東の海まで)': np.log1p(dE), 'log(1+西の海まで)': np.log1p(dW), '東-西の差': np.log1p(dE) - np.log1p(dW)}.items():
    print('%-16s 全体 湿度%5.2f 降水%5.2f' % (nm, np.corrcoef(x[good], RHr[good])[0, 1], np.corrcoef(x[good], y[good])[0, 1]))
Xe = np.column_stack([np.ones(len(D)), np.log1p(dE), np.log1p(dW), np.log1p(D), np.log1p(Fe)]); blk2 = np.floor((lon + 180) / 30).astype(int); pr = np.zeros(len(D))
for b in range(12):
    te = good & (blk2 == b); tr = good & (blk2 != b)
    if te.sum() < 5: continue
    pr[te] = Xe[te] @ np.linalg.lstsq(Xe[tr], y[tr], rcond=None)[0]
print('降水log比を 東西の海距離+海距離+風上距離で予測(経度かたまり検証) R2 = %.3f' % (1 - ((y[good] - pr[good]) ** 2).sum() / ((y[good] - y[good].mean()) ** 2).sum()))
