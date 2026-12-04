"""地球の標高でアプリ一式(気温生成+雨生成→ケッペン)を回し、観測(NCEP気温+CPC降水・2015-16)から作った地球のケッペンと同じ2.5度・同じ陸で比べる。
使い方: python3 -I koppen_earth_run.py <earthrunのdir>(tw/world_temp.npz と lw/world_rain.npz がある所)"""
import sys, os, numpy as np, xarray as xr
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import koppen as K
S = sys.argv[1]; mo = lambda D: np.minimum((np.arange(D) / 30.42).astype(int), 11)
d = np.load('/home/claude/earthdata/earth05.npz'); Pd = d['P']; valid = ~np.isnan(Pd[0, 0])
Pm = np.zeros((12, 72, 144))
for y in range(2):
    P = np.nan_to_num(Pd[y][:365]); mm = mo(365)
    for m in range(12): Pm[m] += P[mm == m].sum(0).reshape(72, 5, 144, 5).mean((1, 3)) / 2
eland = valid.reshape(72, 5, 144, 5).mean((1, 3)) > 0.5
ds = xr.open_dataset('/home/claude/earthdata/air.mon.mean.nc'); A = ds.air.values; yr = ds.time.values.astype('datetime64[Y]').astype(int) + 1970; mon = ds.time.values.astype('datetime64[M]').astype(int) % 12
Tc = np.stack([A[(yr >= 1991) & (yr <= 2020) & (mon == m)].mean(0) for m in range(12)]); Te = np.roll(0.5 * (Tc[:, :72] + Tc[:, 1:73]), -72, axis=2)   # 【訂正 12-04 18:5x】NCEP(経度0起点)を降水・陸(−180起点)へ揃える
lat = 90 - 2.5 * (np.arange(72) + 0.5); w = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, 144)) * eland
# 生成(0.5度)→2.5度(陸の小マスだけの平均)
t = np.load(S + '/tw/world_temp.npz'); r = np.load(S + '/lw/world_rain.npz'); land = t['land']; Tt = t['T'].astype(np.float32); Rr = r['rain'].astype(np.float32)
Tm = np.stack([Tt[mo(365) == m].mean(0) for m in range(12)]); Pg = np.stack([Rr[mo(365) == m].sum(0) for m in range(12)])
lw = land.astype(float).reshape(72, 5, 144, 5).sum((1, 3))
agg = lambda X: (np.where(land, X, 0).reshape(12, 72, 5, 144, 5).sum((2, 4)) / np.maximum(lw, 1))
Ts, Ps = agg(Tm), agg(Pg)
cls = lambda T, P: np.where(eland, K.classify(T, P, lat), -1)
obs = cls(Te, Pm); sim = cls(Ts, Ps); sT = cls(Ts, Pm); sP = cls(Te, Ps)
main = lambda c: np.where(c >= 0, np.array([ord(n[0]) for n in K.NAMES])[np.maximum(c, 0)], 0)
print('陸(観測で雨のある陸・南極なし)に対する、生成された陸の被り: %.0f%%' % ((land.reshape(72, 5, 144, 5).mean((1, 3)) > 0.5)[eland].mean() * 100))
print('主分類の面積割合% A/B/C/D/E')
for nm, c in (('観測から作った地球', obs), ('生成(気温+雨とも)', sim), ('生成の気温+観測の雨', sT), ('観測の気温+生成の雨', sP)):
    print('  %-18s' % nm + ' / '.join('%s %.1f' % kv for kv in K.shares(c, w).items()))
print('(参考: Peelら2007 B30.2・D24.6・A19.0・C13.4・E12.8)')
print('同じマスで 観測と一致する割合%(面積重み) 主分類/30クラス')
for nm, c in (('生成(気温+雨)', sim), ('生成の気温+観測の雨', sT), ('観測の気温+生成の雨', sP)):
    ok = eland & (c >= 0); print('  %-18s %.1f / %.1f' % (nm, (w * (main(c) == main(obs)) * ok).sum() / (w * ok).sum() * 100, (w * (c == obs) * ok).sum() / (w * ok).sum() * 100))
print('緯度帯(絶対値)ごとの主分類の割合% [A/B/C/D/E]')
for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 75)):
    k = ((np.abs(lat) >= lo) & (np.abs(lat) < hi))[:, None] * np.ones((1, 144), bool)
    for nm, c in (('観測', obs), ('生成', sim)):
        g = K.shares(c, w, k & (c >= 0)); print('  %d〜%d度 %s: ' % (lo, hi, nm) + ' '.join('%s%3.0f' % kv for kv in g.items()))
np.savez_compressed(S + '/koppen_earth.npz', obs=obs, sim=sim, eland=eland)
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.colors import ListedColormap
plt.rcParams['font.family'] = ['Noto Sans CJK JP', 'IPAGothic', 'sans-serif']
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'koppen_run.py'), encoding='utf-8').read(); i = src.index('col = {'); j = src.index('}', i) + 1; ns = {}; exec(src[i:j], ns); col = ns['col']
cm = ListedColormap(['#ffffff'] + [col[n] for n in K.NAMES])
fig, ax = plt.subplots(2, 1, figsize=(12, 9))
for a, c, t in ((ax[0], obs, '観測から作った地球のケッペン(NCEP気温+CPC降水)'), (ax[1], sim, '地球の標高でアプリ一式を回した結果(生成した気温+雨)')):
    a.imshow(c + 1, cmap=cm, vmin=0, vmax=len(K.NAMES), interpolation='nearest'); a.set_title(t); a.axis('off')
import matplotlib.patches as mp; used = sorted((set(np.unique(sim)) | set(np.unique(obs))) - {-1})
fig.legend(handles=[mp.Patch(color=col[K.NAMES[i]], label='%s %s' % (K.NAMES[i], K.JA[K.NAMES[i]])) for i in used], loc='lower center', ncol=8, fontsize=7)
plt.tight_layout(rect=(0, 0.07, 1, 1)); plt.savefig(S + '/koppen_earth.png', dpi=70)
