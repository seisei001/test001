"""検証①(12-05・ユーザー「ガウスは確率」): 各マスの雨の分布が分かっていれば、ガウス(確率)で引くだけで地球の雨の統計が出るか。
地球の観測(CPC 2015/16・陸・2.5度に平均)から、マスごとに: 月ごとの雨の日(1mm以上)の確率・雨の日の量の分布(その月の平均で割った形)・前日とのつながり。
引き方: マスごとに1つの正規分布の値(前日とのつながりを持つ)を毎日引き、その位置が『雨の日の確率』の線を超えたら雨。量は同じ値の位置を、そのマスの量の分布へ写す(降るかと量を同じ1つの値から)。
比べる: 緯度帯ごとの 雨の日% ・上位37日の割合 ・前日相関(earth_lib と同じ数え方)。"""
import numpy as np
from scipy.stats import norm
P = np.load('/home/claude/earthdata/earth05.npz')['P'].astype(np.float32)
O = np.stack([np.nanmean(P[y, :365].reshape(365, 72, 5, 144, 5), axis=(2, 4)) for y in range(2)])   # (2,365,72,144)
land = np.isfinite(O[0, 0]); O = np.nan_to_num(O); lat = 88.75 - 2.5 * np.arange(72)
mo = np.minimum((np.arange(365) / 30.42).astype(int), 11)
cells = np.where(land); n = len(cells[0]); X = O[:, :, cells[0], cells[1]]            # (2,365,n)
wet = X >= 1.0
pm = np.stack([wet[:, mo == m].mean((0, 1)) for m in range(12)])                       # (12,n) 月ごとの雨の日の確率
mw = np.stack([np.nanmean(np.where(wet[:, mo == m], X[:, mo == m], np.nan).reshape(-1, n), 0) for m in range(12)])   # (12,n) 月ごとの雨の日の平均量
mw = np.nan_to_num(mw, nan=1.0)
norm_amt = np.where(wet, X / np.maximum(mw[mo][None], 1e-3), np.nan).reshape(-1, n)     # 量の形(月の平均で割る)
qs = np.linspace(0.005, 0.995, 100); Q = np.nanquantile(norm_amt, qs, axis=0); Q = np.nan_to_num(Q, nan=1.0)   # (100,n)
# 前日とのつながり: 雨の有無の前日相関(観測)→ 正規分布の値の前日相関へ換算(表で逆引き)
occ = wet.astype(np.float32); a, b = occ[:, 1:], occ[:, :-1]
oc = ((a - a.mean(1, keepdims=True)) * (b - b.mean(1, keepdims=True))).mean((0, 1)) / np.maximum(a.std(1).mean(0) * b.std(1).mean(0), 1e-6)
rng = np.random.default_rng(0); pg = np.linspace(0.02, 0.9, 23); rg = np.linspace(0, 0.97, 30); E = rng.standard_normal((2, 200000))
tab = np.zeros((len(pg), len(rg)))
for i, p in enumerate(pg):
    t = norm.ppf(1 - p)
    for j, r in enumerate(rg):
        z1 = E[0]; z2 = r * E[0] + np.sqrt(1 - r * r) * E[1]; o1, o2 = z1 > t, z2 > t; tab[i, j] = np.corrcoef(o1, o2)[0, 1]
pbar = pm.mean(0); ii = np.clip(np.searchsorted(pg, pbar), 0, len(pg) - 1)
rho = np.array([np.interp(oc[k], tab[ii[k]], rg) for k in range(n)])                 # マスごとの正規分布の値の前日相関
# 量のつながり: 続けて雨の日のとき、量の順位(正規の点数)の前日相関(観測)=量の正規分布の値の前日相関
from scipy.stats import rankdata
NS = np.where(wet, norm_amt.reshape(2, 365, n), np.nan); ra = np.zeros(n)
for k in range(n):
    v = NS[:, :, k]; ok = np.isfinite(v)
    if ok.sum() < 20: continue
    sc = np.full(v.shape, np.nan); sc[ok] = norm.ppf(rankdata(v[ok]) / (ok.sum() + 1))
    a1, b1 = sc[:, 1:].ravel(), sc[:, :-1].ravel(); m2 = np.isfinite(a1) & np.isfinite(b1)
    if m2.sum() > 10: ra[k] = np.corrcoef(a1[m2], b1[m2])[0, 1]
ra = np.clip(ra, 0, 0.95)
TWO = True
def sample(seed, D=365):
    g = np.random.default_rng(seed); z = g.standard_normal(n); za = g.standard_normal(n); out = np.zeros((D, n), np.float32)
    for d in range(D):
        z = rho * z + np.sqrt(1 - rho ** 2) * g.standard_normal(n); u = norm.cdf(z); p = pm[mo[d]]
        w = u > 1 - p
        if TWO:   # 量は別の正規分布の値(量自身の前日とのつながり)=降るかどうかと量は別の確率
            za = ra * za + np.sqrt(1 - ra ** 2) * g.standard_normal(n); pos = np.clip(norm.cdf(za), 0, 0.9999)
        else: pos = np.clip((u - (1 - p)) / np.maximum(p, 1e-6), 0, 0.9999)   # 雨の日の中での位置
        amt = np.array([np.interp(pos[k], qs, Q[:, k]) for k in range(n)]) if False else Q[np.clip((pos * 100).astype(int), 0, 99), np.arange(n)]
        out[d] = np.where(w, np.maximum(amt * mw[mo[d]], 1.0), 0.0)
    return out
def stats(Y):    # Y (365,n)
    r = []
    for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60)):
        k = (np.abs(lat[cells[0]]) >= lo) & (np.abs(lat[cells[0]]) < hi); Z = Y[:, k]
        r.append('%4.1f/%4.1f/%.2f' % ((Z >= 1).mean() * 100, np.sort(Z, 0)[::-1][:37].sum() / max(Z.sum(), 1e-6) * 100, np.corrcoef(Z[:-1].ravel(), Z[1:].ravel())[0, 1]))
    return r
print('帯(0-15,15-30,30-45,45-60) 雨の日% / 上位37日% / 前日相関(2.5度に平均した雨)')
for y in range(2): print('観測%d   ' % (2015 + y), stats(X[y]))
print('量のつながり(マスの中央値) %.2f・雨の有無の正規の値のつながり(中央値) %.2f' % (np.median(ra), np.median(rho)))
TWO = False
print('1つの値から(降るかと量)', stats(sample(0)))
TWO = True
for s in range(3): print('2つの値(降るか/量)%d' % (s + 1), stats(sample(s)))
