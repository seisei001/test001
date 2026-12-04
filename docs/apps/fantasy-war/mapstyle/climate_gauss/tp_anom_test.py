"""項目8(気温の月の異常と雨の月の異常)の測定。地球 1979〜2024 の月ごと(NCEP気温・GPCP降水・2.5度)。
異常=その月の平年(と直線の傾き)を引いた残り。雨は割合の対数(雨の少ない所は除く)。
帯(15度)×陸海×季節(その半球の夏3か月・冬3か月)ごとの相関。経度の半分ずつで値が安定か(東半分/西半分)。"""
import numpy as np, xarray as xr
g = xr.open_dataset('/home/claude/earthdata/gpcp.mon.nc', decode_times=False); P = g.precip.values.astype(np.float64)   # mm/日 (574,72,144) 1979-01〜
P = np.roll(P[:, ::-1], -72, axis=2)   # GPCPは南から北の順=北から南へ反転・経度0起点→−180起点
a = xr.open_dataset('/home/claude/earthdata/air.mon.mean.nc'); yr = a.time.values.astype('datetime64[Y]').astype(int) + 1970
A = a.air.values; A = A[(yr >= 1979)]; A = 0.5 * (A[:, :72] + A[:, 1:73]); A = np.roll(A, -72, axis=2)
n = min(len(A), len(P)) // 12 * 12; n = min(n, 46 * 12); T = A[:n]; P = P[:n]; Y = n // 12
lat = 88.75 - 2.5 * np.arange(72)
el = np.load('cache/obs.npz')['eland']
def anom(X, logp=False):
    X = X.reshape(Y, 12, 72, 144)
    if logp: X = np.log(np.maximum(X, 0.05))
    X = X - X.mean(0, keepdims=True); t = np.arange(Y)[:, None, None, None] - (Y - 1) / 2; X = X - t * (X * t).sum(0, keepdims=True) / (t * t).sum()
    return X
dT = anom(T); dP = anom(P, True); clim = P.reshape(Y, 12, 72, 144).mean(0)
N = lat > 0
summ = lambda m: np.where(N, np.isin(m, [5, 6, 7]), np.isin(m, [11, 0, 1])); wint = lambda m: np.where(N, np.isin(m, [11, 0, 1]), np.isin(m, [5, 6, 7]))
print('帯     陸/海  夏の相関(東半分/西半分/全体)   冬の相関(東/西/全体)')
half = np.arange(144) < 72
for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 75)):
    for nm, lm in (('陸', el), ('海', ~el)):
        row = []
        for sel in (summ, wint):
            rs = []
            for hm in (half, ~half, np.ones(144, bool)):
                xs, ys = [], []
                for m in range(12):
                    k = lm & ((np.abs(lat) >= lo) & (np.abs(lat) < hi) & sel(m))[:, None] & hm[None, :] & (clim[m] > 0.3)
                    if k.any():
                        x = dT[:, m][:, k]; y = dP[:, m][:, k]; xs.append(((x - x.mean(0)) / (x.std(0) + 1e-9)).ravel()); ys.append(((y - y.mean(0)) / (y.std(0) + 1e-9)).ravel())
                rs.append(np.corrcoef(np.concatenate(xs), np.concatenate(ys))[0, 1] if xs else np.nan)
            row.append('%5.2f/%5.2f/%5.2f' % tuple(rs))
        print('%2d-%2d度 %s   %s        %s' % (lo, hi, nm, row[0], row[1]))
np.savez_compressed('cache/tp_anom.npz', dT=dT.astype(np.float32), dP=dP.astype(np.float32), clim=clim.astype(np.float32))
# ── 表: 帯(15度・0〜90)×陸海×季節(夏/冬/中間)ごとの 相関ρ と 雨の対数の標準偏差σ、月→翌月の持続(雨の残り)・場の広がり
seasof = lambda m: np.where(summ(m), 0, np.where(wint(m), 1, 2))
tab = {'rho': np.zeros((6, 2, 3)), 'sig': np.zeros((6, 2, 3)), 'pers': np.zeros((6, 2))}
for b in range(6):
    for li, lm in ((0, el), (1, ~el)):
        for s in range(3):
            xs, ys, ss = [], [], []
            for m in range(12):
                k = lm & ((np.abs(lat) >= 15 * b) & (np.abs(lat) < 15 * b + 15) & (seasof(m) == s))[:, None] & (clim[m] > 0.3)
                if k.any():
                    x = dT[:, m][:, k]; y = dP[:, m][:, k]; xs.append(((x - x.mean(0)) / (x.std(0) + 1e-9)).ravel()); ys.append(((y - y.mean(0)) / (y.std(0) + 1e-9)).ravel()); ss.append(y.std(0))
            if xs: tab['rho'][b, li, s] = np.corrcoef(np.concatenate(xs), np.concatenate(ys))[0, 1]; tab['sig'][b, li, s] = np.concatenate(ss).mean()
        k = lm & ((np.abs(lat) >= 15 * b) & (np.abs(lat) < 15 * b + 15))[:, None]
        if k.any():
            # 雨の異常のうち気温で説明できない残りの、月→翌月の相関
            y = dP[:, :, k]; y = (y - y.mean(0)) / (y.std(0) + 1e-9); yy = y.reshape(-1, k.sum()); tab['pers'][b, li] = np.mean(np.sum(yy[1:] * yy[:-1], 0) / np.sum(yy * yy, 0))
np.savez('cache/tp_anom_tab.npz', **tab)
print('ρ(帯×陸海×夏/冬/中間)'); print(np.round(tab['rho'], 2)); print('σ(雨の対数)'); print(np.round(tab['sig'], 2)); print('持続'); print(np.round(tab['pers'], 2))
