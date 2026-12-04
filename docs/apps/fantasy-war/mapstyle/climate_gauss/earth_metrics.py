"""地球の標高で回した結果(tw=気温・lw=雨)の指標。使い方: python3 -I earth_metrics.py <run dir> ... (各dirに tw/world_temp.npz と lw/world_rain.npz)
事前に決めた『悪くなったか』の基準(12-04): ①ケッペン主分類の一致 ②主分類の面積割合の観測との差の合計 ③暖かい半年の雨の割合の観測との差(緯度帯の平均) ④日々の雨の統計(雨の日%・上位37日の割合・前日相関)が±10%超動かない ⑤年降水の分位が動かない。①〜③はベースラインの乱数3通りの幅を超えて悪化したら『悪くなった』。"""
import sys, os, numpy as np, xarray as xr
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import koppen as K
mo = lambda D: np.minimum((np.arange(D) / 30.42).astype(int), 11)
d = np.load('/home/claude/earthdata/earth05.npz'); Pd = d['P']; valid = ~np.isnan(Pd[0, 0])
Pm = np.zeros((12, 72, 144))
for y in range(2):
    P = np.nan_to_num(Pd[y][:365]); mm = mo(365)
    for m in range(12): Pm[m] += P[mm == m].sum(0).reshape(72, 5, 144, 5).mean((1, 3)) / 2
eland = valid.reshape(72, 5, 144, 5).mean((1, 3)) > 0.5
ds = xr.open_dataset('/home/claude/earthdata/air.mon.mean.nc'); A = ds.air.values; yr = ds.time.values.astype('datetime64[Y]').astype(int) + 1970; mon = ds.time.values.astype('datetime64[M]').astype(int) % 12
Tc = np.stack([A[(yr >= 1991) & (yr <= 2020) & (mon == m)].mean(0) for m in range(12)]); Te = 0.5 * (Tc[:, :72] + Tc[:, 1:73])
lat = 90 - 2.5 * (np.arange(72) + 0.5); w = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, 144)) * eland
obs = np.where(eland, K.classify(Te, Pm, lat), -1); mainc = lambda c: np.where(c >= 0, np.array([ord(n[0]) for n in K.NAMES])[np.maximum(c, 0)], 0)
sh_obs = np.array(list(K.shares(obs, w).values()))
lat5 = 90 - 180 * (np.arange(360) + .5) / 360; L = lat5[:, None] * np.ones((1, 720)); m05 = valid
def summer(Pyr):   # 暖かい半年の雨の割合(その半球の夏)
    mmx = np.stack([Pyr[mo(365) == i].sum(0) for i in range(12)]); n = mmx[3:9].sum(0) / np.maximum(mmx.sum(0), 1e-6); s = (mmx[9:].sum(0) + mmx[:3].sum(0)) / np.maximum(mmx.sum(0), 1e-6); return np.where(L >= 0, n, s)
bands = ((0, 15), (15, 30), (30, 45), (45, 60))
so = summer(np.nan_to_num(Pd[0][:365])); sob = [so[(np.abs(L) >= lo) & (np.abs(L) < hi) & m05].mean() for lo, hi in bands]
print('観測の暖かい半年の雨の割合(0〜15/15〜30/30〜45/45〜60度): ' + ' '.join('%.2f' % v for v in sob))
for S in sys.argv[1:]:
    t = np.load(S + '/tw/world_temp.npz'); r = np.load(S + '/lw/world_rain.npz'); land = t['land']; Tt = t['T'].astype(np.float32); Rr = r['rain'].astype(np.float32)
    lw_ = land.astype(float).reshape(72, 5, 144, 5).sum((1, 3))
    Tm = np.stack([Tt[mo(365) == i].mean(0) for i in range(12)]); Pg = np.stack([Rr[mo(365) == i].sum(0) for i in range(12)])
    agg = lambda X: np.where(land, X, 0).reshape(12, 72, 5, 144, 5).sum((2, 4)) / np.maximum(lw_, 1)
    sim = np.where(eland, K.classify(agg(Tm), agg(Pg), lat), -1); ok = eland & (sim >= 0)
    sh = np.array(list(K.shares(sim, w).values()))
    mm = m05 & land; sm = summer(Rr); sb = [sm[(np.abs(L) >= lo) & (np.abs(L) < hi) & mm].mean() for lo, hi in bands]
    ann = Rr.sum(0)
    print('== %s' % S)
    print('①主分類の一致 %.1f%%・30クラス %.1f%%' % ((w * (mainc(sim) == mainc(obs)) * ok).sum() / (w * ok).sum() * 100, (w * (sim == obs) * ok).sum() / (w * ok).sum() * 100))
    print('②主分類の面積割合 A/B/C/D/E ' + ' / '.join('%.1f' % v for v in sh) + '  観測との差の合計 %.1f' % np.abs(sh - sh_obs).sum())
    print('③暖かい半年の雨の割合 ' + ' '.join('%.2f' % v for v in sb) + '  観測との差の平均 %.3f' % np.mean(np.abs(np.array(sb) - np.array(sob))))
    out4 = []
    for lo, hi in bands:
        k = (np.abs(L) >= lo) & (np.abs(L) < hi) & mm; X = Rr[:, k]; X = X[:, :: max(1, X.shape[1] // 3000)]
        rd = (X >= 1).mean() * 100; srt = np.sort(X, axis=0)[::-1]; top = srt[:37].sum() / np.maximum(X.sum(), 1e-6) * 100
        a, b = X[:-1].ravel(), X[1:].ravel(); lag = np.corrcoef(a, b)[0, 1]; out4.append('%d〜%d度 雨の日%.1f 上位37日%.1f 前日相関%.2f' % (lo, hi, rd, top, lag))
    print('④' + ' | '.join(out4))
    q = [np.percentile(ann[(np.abs(L) >= lo) & (np.abs(L) < hi) & mm], [25, 50, 75]).round() for lo, hi in bands[:3]]
    print('⑤年降水の25/50/75%%点 0〜15度 %s・15〜30度 %s・30〜45度 %s' % tuple(q))
