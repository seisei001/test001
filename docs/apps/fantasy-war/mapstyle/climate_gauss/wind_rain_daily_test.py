"""項目9(日々の風の揺らぎと雨の揺らぎ)の測定。地球2015/2016の毎日(NCEP地表付近の風 sig995・CPC降水=陸のみ・2.5度)。
風の日々の揺らぎ=その日の風−その月の平均。雨の日々の揺らぎ=その日の雨の順位(正規の点数)−その月の平均。
帯(15度)×季節(夏/冬)ごとに: 風の揺らぎの標準偏差・1日後の相関・東西の広がり(1/eの距離)・雨との相関(同じ日)。陸のみ(雨は陸しかない)。"""
import numpy as np, xarray as xr
from scipy.stats import rankdata
def lv(nm, y):
    a = xr.open_dataset('/home/claude/earthdata/%s.sig995.%d.nc' % (nm, y))[nm].values[:365]; a = 0.5 * (a[:, :72] + a[:, 1:73]); return np.roll(a, -72, axis=2)
U = np.concatenate([lv('uwnd', y) for y in (2015, 2016)]); V = np.concatenate([lv('vwnd', y) for y in (2015, 2016)])
P = np.load('/home/claude/earthdata/earth05.npz')['P'].astype(np.float32)
Pg = np.concatenate([np.nanmean(P[y, :365].reshape(365, 72, 5, 144, 5), axis=(2, 4)) for y in range(2)])
land = np.isfinite(Pg[0]) & (np.load('cache/obs.npz')['eland']); Pg = np.nan_to_num(Pg)
lat = 88.75 - 2.5 * np.arange(72); D = U.shape[0]; mo = np.concatenate([np.minimum((np.arange(365) / 30.42).astype(int), 11)] * 2) + np.repeat([0, 12], 365)
def danom(X):
    Y = X.copy()
    for m in range(24): k = mo == m; Y[k] -= X[k].mean(0)
    return Y
dU, dV = danom(U), danom(V)
# 雨: 各マスで日の順位→正規の点数(雨0の日は同順位)
from scipy.special import ndtri
Z = np.zeros_like(Pg)
for i, j in zip(*np.where(land)):
    r = rankdata(Pg[:, i, j]) / (D + 1); Z[:, i, j] = ndtri(r)
dZ = danom(Z)
N = lat > 0; summ = lambda m: np.where(N, np.isin(m % 12, [5, 6, 7]), np.isin(m % 12, [11, 0, 1])); wint = lambda m: np.where(N, np.isin(m % 12, [11, 0, 1]), np.isin(m % 12, [5, 6, 7]))
dx = 111.32 * 2.5 * np.cos(np.deg2rad(lat))
print('帯  季節 | 風の揺らぎの標準偏差 u/v m/s | 1日後の相関 u/v | 東西の1/e距離 u/v km | 雨の揺らぎとの相関 u/v (陸)')
tab = {}
for b in range(5):
    for sn, sel in (('夏', summ), ('冬', wint)):
        rowk = (np.abs(lat) >= 15 * b) & (np.abs(lat) < 15 * b + 15)
        dm = np.stack([sel(m) for m in mo])                      # (D,72)
        km = dm[:, :, None] & rowk[None, :, None] & land[None]
        if km.sum() < 500: continue
        su, sv = dU[km].std(), dV[km].std()
        k1 = km[1:] & km[:-1]; ru = np.corrcoef(dU[1:][k1], dU[:-1][k1])[0, 1]; rv = np.corrcoef(dV[1:][k1], dV[:-1][k1])[0, 1]
        # 東西の広がり: 1マス〜6マス離れた相関から1/eの距離
        Ls = []
        for X in (dU, dV):
            cs = []
            for s in range(1, 7):
                Xs = np.roll(X, -s, axis=2); kk = km & np.roll(km, -s, axis=2); cs.append(np.corrcoef(X[kk], Xs[kk])[0, 1])
            cs = np.array(cs); d = np.arange(1, 7) * dx[rowk].mean(); ok = cs > 0.05
            Ls.append(float(-1 / np.polyfit(d[ok], np.log(cs[ok]), 1)[0]) if ok.sum() >= 2 else np.nan)
        cu = np.corrcoef(dU[km], dZ[km])[0, 1]; cv = np.corrcoef(dV[km], dZ[km])[0, 1]
        cvh = cv if b >= 0 else cv
        tab[(b, sn)] = (su, sv, ru, rv, Ls[0], Ls[1], cu, cv)
        print('%2d-%2d度 %s | %.1f / %.1f | %.2f / %.2f | %4.0f / %4.0f | %+.2f / %+.2f' % (15 * b, 15 * b + 15, sn, su, sv, ru, rv, Ls[0], Ls[1], cu, cv))
# 南北で向きが逆になる v は半球別にも
for hn, hm in (('北', N), ('南', ~N)):
    k = land[None] & hm[None, :, None] & ((np.abs(lat) >= 30) & (np.abs(lat) < 60))[None, :, None] & np.ones((D, 1, 1), bool)
    print('%s半球30〜60度の陸 雨と v(北向き)の相関 %+.2f・u(東向き)の相関 %+.2f' % (hn, np.corrcoef(dV[k], dZ[k])[0, 1], np.corrcoef(dU[k], dZ[k])[0, 1]))
np.save('cache/wind_daily_tab.npy', np.array([[*tab.get((b, s), [np.nan] * 8)] for b in range(5) for s in ('夏', '冬')]))
