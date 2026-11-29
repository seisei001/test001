# 砂漠は地形で決まる、の検証(ユーザー 11-29 13:19)。地球の実際の地形(ETOPO 0.5度)と実際の月別の風(NCEP)で、風上の山の高さ・盆地・海までの道のりを特徴にし、
# 年降水(同じ緯度帯の平均との比のlog)を、経度30度ごとのかたまりで分けて検証する。
# 使い方: python3 -I terrain_desert.py <earth05.npz> <uwnd.nc> <vwnd.nc>
import sys, numpy as np, xarray as xr
from scipy import ndimage as ndi
e = np.load(sys.argv[1]); z = e['z'].astype(np.float32); P = e['P'].astype(np.float32); h, w = z.shape
lat = 90 - 0.5 * (np.arange(h) + 0.5); lon = -180 + 0.5 * (np.arange(w) + 0.5)
ly = np.interp(lat, np.linspace(90, -90, 73)[::-1], np.arange(73)[::-1]); lx = (((np.arange(w) * 0.5 + 0.25) + 180.0) % 360.0) / 2.5
yy, xx = np.meshgrid(ly, lx, indexing='ij')
def wind(f, v): a = xr.open_dataset(f, decode_times=False)[v].values.astype(np.float32); return np.stack([ndi.map_coordinates(a[m], [yy, xx], order=1, mode='grid-wrap') for m in range(12)])
U = wind(sys.argv[2], 'uwnd'); V = wind(sys.argv[3], 'vwnd')
land = z > 0; have = ~np.isnan(P[0, 0]); band = (np.abs(lat)[:, None] >= 15) & (np.abs(lat)[:, None] < 35)
sel = land & have & band; iy, ix = np.nonzero(sel); N = len(iy); print('15〜35度の陸の画素', N)
ann = np.nan_to_num(P[0]).sum(0) + np.nan_to_num(P[1]).sum(0); ann = ann / 2
y = np.log1p(ann[iy, ix]); alat = np.abs(lat[iy])
for a in range(15, 35, 5):
    m = (alat >= a) & (alat < a + 5); y[m] -= y[m].mean()
zk = np.clip(z, 0, None) / 1000.0
F = {k: np.zeros(N, np.float32) for k in ('風上の最高(km)', '風上の最高−ここ(km、正のみ)', '海までの歩数(最大30)', '海までの間の最高(km)', '風上の平均高さ(km)')}
steps = 30
for m in range(12):
    u = U[m][iy, ix]; v = V[m][iy, ix]; sp = np.maximum(np.hypot(u, v), 1e-3); dy = (v / sp) * 1.0; dx = (u / sp) / np.cos(np.deg2rad(lat[iy])).clip(0.2) * 1.0       # 風が来る向きへ戻る=風と逆。dy>0は北風→北から来る=北へ戻る(行は北が小さいので −)
    py = iy.astype(float); px = ix.astype(float); mx = np.zeros(N, np.float32); sea = np.full(N, steps, np.float32); mxb = np.zeros(N, np.float32); sm = np.zeros(N, np.float32); alive = np.ones(N, bool); here = zk[iy, ix]
    for k in range(1, steps + 1):
        py = py + dy; px = px - dx                                                                           # 行方向: 北(小さい行)へ進む=+dy(北風)で行を減らす → py + dy? 下で補正
    # (上のループは何もしない)
    py = iy.astype(float); px = ix.astype(float)
    for k in range(1, steps + 1):
        py = py - dy * -1 * -1                                                                               # 風が北から来る(v<0:南向き)なら北へ=行を減らす: v<0 → dy<0 → py + dy → 減る
        py = iy.astype(float) + dy * k * -1 * -1                                                             # 上と同じ(明示): 行 = iy + dy*k
        px = ix.astype(float) - dx * k                                                                       # 経度: 風が西から来る(u>0)なら西=列を減らす
        cy = np.clip(np.rint(py).astype(int), 0, h - 1); cx = np.rint(px).astype(int) % w; zz = zk[cy, cx]; isl = land[cy, cx]
        mx = np.maximum(mx, zz); sm += zz
        newsea = alive & ~isl; sea[newsea] = k; alive &= isl; mxb = np.where(alive, np.maximum(mxb, zz), mxb)
    F['風上の最高(km)'] += mx / 12; F['風上の最高−ここ(km、正のみ)'] += np.clip(mx - here, 0, None) / 12; F['海までの歩数(最大30)'] += sea / 12; F['海までの間の最高(km)'] += mxb / 12; F['風上の平均高さ(km)'] += sm / steps / 12
# 盆地度: ここの標高 − 周囲(半径約500km)の平均標高
for rad in (5, 10):
    ker = np.ones((2 * rad + 1, 2 * rad + 1), np.float32); ker /= ker.sum(); F['盆地度(半径%dkm)' % (rad * 55)] = (zk - ndi.convolve(zk, ker, mode='nearest'))[iy, ix]
F['標高(km)'] = zk[iy, ix]; F['緯度(15〜35)'] = alat
blk = np.floor((lon[ix] + 180) / 30).astype(int)
def cv(cols):
    X = np.column_stack([np.ones(N)] + cols); pr = np.zeros(N)
    for b in range(12):
        te = blk == b; tr = ~te
        if te.sum() < 20: continue
        pr[te] = X[te] @ np.linalg.lstsq(X[tr], y[tr], rcond=None)[0]
    return 1 - ((y - pr) ** 2).sum() / ((y - y.mean()) ** 2).sum()
print('年降水(log、同じ緯度帯の平均を引いた値)の標準偏差 %.2f' % y.std())
for k, x in F.items(): print('%-26s 相関 %5.2f  単独でのR2(経度かたまり検証) %6.3f' % (k, np.corrcoef(x, y)[0, 1], cv([x])))
allc = [F[k] for k in F]; print('全部を使ったR2 %.3f' % cv(allc)); print('地形だけ(標高・風上の山・盆地・海までの道のり): %.3f' % cv([F[k] for k in F if k != '緯度(15〜35)']))
np.savez('/tmp/terrain_feat.npz', y=y, **{k: v for k, v in F.items()})
