"""検証②(12-05): 雨の分布(マスごとの月の雨の日の確率・雨の日の平均量・量の形・2つのつながり)を、地形から決められるか。
地形=緯度・海までの距離・東西南北の海までの距離・陸の東西の幅・標高(+比べる版: 気温の季節)。地球2.5度の陸・経度の4ブロック交差(測定に使っていない経度で試験)。
地形から決めた分布でガウス(確率)で引き、①雨の日・集中・続き方 ②年降水 ③ケッペン(観測の気温+分布の期待値の月降水)を観測と比べる。"""
import sys, os, numpy as np
from scipy.stats import norm, rankdata
from sklearn.ensemble import RandomForestRegressor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from season_from_terrain import features
import koppen as K
P = np.load('/home/claude/earthdata/earth05.npz')
O = np.stack([np.nanmean(P['P'][y, :365].astype(np.float32).reshape(365, 72, 5, 144, 5), axis=(2, 4)) for y in range(2)])
z = P['z'].astype(float).reshape(72, 5, 144, 5).mean((1, 3)); del P
ob = np.load('cache/obs.npz'); Te = ob['Te'].astype(float); eland = ob['eland']; code = ob['code']
land = np.isfinite(O[0, 0]) & eland; O = np.nan_to_num(O); lat = 88.75 - 2.5 * np.arange(72)
mo = np.minimum((np.arange(365) / 30.42).astype(int), 11); dm = np.bincount(mo, minlength=12)
cells = np.where(land); n = len(cells[0]); X = O[:, :, cells[0], cells[1]]; wet = X >= 1.0
pm = np.stack([wet[:, mo == m].mean((0, 1)) for m in range(12)])
mw = np.nan_to_num(np.stack([np.nanmean(np.where(wet[:, mo == m], X[:, mo == m], np.nan).reshape(-1, n), 0) for m in range(12)]), nan=1.0)
na = np.where(wet, X / np.maximum(mw[mo][None], 1e-3), np.nan).reshape(-1, n)
qk = np.array([0.1, 0.25, 0.5, 0.75, 0.9, 0.97, 0.99]); Qk = np.nan_to_num(np.nanquantile(na, qk, axis=0), nan=1.0)
occ = wet.astype(np.float32); a, b = occ[:, 1:], occ[:, :-1]
oc = ((a - a.mean(1, keepdims=True)) * (b - b.mean(1, keepdims=True))).mean((0, 1)) / np.maximum(a.std(1).mean(0) * b.std(1).mean(0), 1e-6)
rng = np.random.default_rng(0); pg = np.linspace(0.02, 0.9, 23); rg = np.linspace(0, 0.97, 30); E = rng.standard_normal((2, 100000)); tab = np.zeros((23, 30))
for i, p in enumerate(pg):
    t = norm.ppf(1 - p)
    for j, r in enumerate(rg): tab[i, j] = np.corrcoef(E[0] > t, (r * E[0] + np.sqrt(1 - r * r) * E[1]) > t)[0, 1]
ii = np.clip(np.searchsorted(pg, pm.mean(0)), 0, 22); rho = np.array([np.interp(oc[k], tab[ii[k]], rg) for k in range(n)])
NS = np.where(wet, na.reshape(2, 365, n), np.nan); ra = np.zeros(n)
for k in range(n):
    v = NS[:, :, k]; ok = np.isfinite(v)
    if ok.sum() < 20: continue
    sc = np.full(v.shape, np.nan); sc[ok] = norm.ppf(rankdata(v[ok]) / (ok.sum() + 1)); a1, b1 = sc[:, 1:].ravel(), sc[:, :-1].ravel(); m2 = np.isfinite(a1) & np.isfinite(b1)
    if m2.sum() > 10: ra[k] = np.corrcoef(a1[m2], b1[m2])[0, 1]
ra = np.clip(ra, 0, 0.95)
# 目的(マスごと): 月の雨の日の確率(ロジット)12・月の雨の日の平均量(対数)12・量の形(対数の分位)7・2つのつながり
lg = lambda p: np.log(np.clip(p, 0.005, 0.995) / (1 - np.clip(p, 0.005, 0.995)))
Y = np.concatenate([lg(pm), np.log(np.maximum(mw, 1.0)), np.log(np.maximum(Qk, 1e-3)), rho[None], ra[None]]).T
names, F = features(land, z, lat, Te, 2.5 * 111.0); Xf = F[:, cells[0], cells[1]].T
TERR = [i for i, nm in enumerate(names) if '気温' not in nm]; print('地形の特徴:', [names[i] for i in TERR])
# 地形から計算で出す合成の特徴: 湿気の幕(海から全方向へ・山の登りで削る=地形だけで決まる)の年降水(地球の分布へ寄せる前の並び)
_ac = np.load('/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/earthrun/sea1/lw/annual_curtain.npy').astype(float)
_l5 = np.isfinite(_ac) & (_ac > 0); _ag = np.where(_l5, np.log1p(_ac), 0).reshape(72, 5, 144, 5).sum((1, 3)) / np.maximum(_l5.reshape(72, 5, 144, 5).sum((1, 3)), 1)
Xf = np.concatenate([Xf, _ag[cells][:, None]], 1); names = list(names) + ['湿気の幕の年降水']; CURT = len(names) - 1
blocks = cells[1] // 36
def unpack(Yp):
    sg = lambda x: 1 / (1 + np.exp(-x)); p_ = sg(Yp[:, :12]).T; w_ = np.exp(Yp[:, 12:24]).T; q_ = np.exp(Yp[:, 24:31]).T; return p_, w_, q_, np.clip(Yp[:, 31], 0, .95), np.clip(Yp[:, 32], 0, .95)
qs = np.linspace(0.005, 0.995, 100)
def fullQ(q7):   # 7つの分位から100分位へ(対数で直線)
    lq = np.log(np.maximum(q7, 1e-4)); return np.exp(np.array([np.interp(qs, qk, lq[:, k], left=None, right=None) for k in range(lq.shape[1])]).T)
def sample(p_, w_, q7, r1, r2, seed):
    Q = fullQ(q7); g = np.random.default_rng(seed); z1 = g.standard_normal(n); z2 = g.standard_normal(n); out = np.zeros((365, n), np.float32)
    for d in range(365):
        z1 = r1 * z1 + np.sqrt(1 - r1 ** 2) * g.standard_normal(n); z2 = r2 * z2 + np.sqrt(1 - r2 ** 2) * g.standard_normal(n)
        w = norm.cdf(z1) > 1 - p_[mo[d]]; amt = Q[np.clip((norm.cdf(z2) * 100).astype(int), 0, 99), np.arange(n)]
        out[d] = np.where(w, np.maximum(amt * w_[mo[d]], 1.0), 0.0)
    return out
BANDS = ((0, 15), (15, 30), (30, 45), (45, 60))
def stats(Yd):
    r = []
    for lo, hi in BANDS:
        k = (np.abs(lat[cells[0]]) >= lo) & (np.abs(lat[cells[0]]) < hi); Zb = Yd[:, k]
        r.append('%4.1f/%4.1f/%.2f' % ((Zb >= 1).mean() * 100, np.sort(Zb, 0)[::-1][:37].sum() / max(Zb.sum(), 1e-6) * 100, np.corrcoef(Zb[:-1].ravel(), Zb[1:].ravel())[0, 1]))
    return r
w2 = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, 144)) * eland
mainc = lambda c: np.where(c >= 0, np.array([ord(nm[0]) for nm in K.NAMES])[np.maximum(c, 0)], 0)
def kop(Pm12):   # (12,n) 月降水 → ケッペン(観測の気温)
    Pg = np.zeros((12, 72, 144)); Pg[:, cells[0], cells[1]] = Pm12; sim = np.where(land, K.classify(Te, Pg, lat), -1); ok = land & (sim >= 0)
    sh = np.array(list(K.shares(np.where(land, sim, -1), w2 * land).values())); sho = np.array(list(K.shares(np.where(land, code, -1), w2 * land).values()))
    return (w2 * (mainc(sim) == mainc(code)) * ok).sum() / (w2 * ok).sum() * 100, (w2 * (sim == code) * ok).sum() / (w2 * ok).sum() * 100, np.abs(sh - sho).sum()
