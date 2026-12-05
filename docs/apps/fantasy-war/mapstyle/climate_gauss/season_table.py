"""雨の季節の形を、学習済みの森(4MB)でなく簡易な表で出す(12-05 確定: アプリは簡易な表だけ持つ)。
表=「緯度帯(10度)×西の海までの遠さ(3段)×東の海までの遠さ(3段)×気温の振幅(3段)」ごとの、季節の形(年周期・半年周期の4つの係数)の中心と標準偏差。
地球の観測(obs.npz: 月降水・気温)で1回測る。使い方: python3 -I season_table.py(表を作り、地球で森と比べる)"""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from season_from_terrain import features, local_summer, unlocal, harmonics, recon
TAB = os.path.join(HERE, 'cache', 'season_tab.npz')
LATE = np.arange(0, 91, 10); WE = np.array([0, 600, 1800, 1e9]); AE = np.array([0, 6, 12, 1e9])   # 区切り(度・km・℃)
def bins(X):
    """features() の特徴から表の番地(緯度帯・西の海・東の海・気温の振幅)を出す"""
    a = np.clip(np.digitize(X[1], LATE) - 1, 0, len(LATE) - 2); wv = np.clip(np.digitize(X[3], WE) - 1, 0, 2); ev = np.clip(np.digitize(X[4], WE) - 1, 0, 2); am = np.clip(np.digitize(X[11], AE) - 1, 0, 2)
    return ((a * 3 + wv) * 3 + ev) * 3 + am
def fit(Xs, Ys):
    nb = (len(LATE) - 1) * 27; b = bins(Xs.T); mu = np.zeros((nb, 4)); sd = np.zeros((nb, 4)); n = np.bincount(b, minlength=nb)
    al = np.clip(np.digitize(Xs.T[1], LATE) - 1, 0, len(LATE) - 2)
    for k in range(nb):
        s = b == k
        if n[k] >= 3: mu[k] = Ys[s].mean(0); sd[k] = Ys[s].std(0)
        else:                                                        # 少ない番地は同じ緯度帯の平均で埋める
            s = al == k // 27; mu[k] = Ys[s].mean(0) if s.any() else 0; sd[k] = Ys[s].std(0) if s.any() else 0
    return mu.astype(np.float32), sd.astype(np.float32), n
def predict(tab_mu, Xs): return tab_mu[bins(Xs.T)]
def monthly_season(land, hm, lat, Tm):
    """月ごとの雨の季節の倍率(12,h,w)・年平均1。Tm=(12,h,w) 月平均気温(毎日を作らない 12-06)"""
    from planet import KM_PER_DEG; CELL = 2.5 * KM_PER_DEG
    mu = np.load(TAB)['mu']; h, w = land.shape; ci = np.arange(h) * 72 // h; cj = np.arange(w) * 144 // w; idx = (ci[:, None] * 144 + cj[None, :]).ravel(); n = np.bincount(idx, minlength=72 * 144)
    cm = lambda a: (np.bincount(idx, weights=a.ravel().astype(float), minlength=72 * 144) / np.maximum(n, 1)).reshape(72, 144)
    landc = cm(land.astype(float)) >= 0.5; zc = cm(hm); latc = 90 - 2.5 * (np.arange(72) + .5); Tc = np.stack([cm(Tm[m]) for m in range(12)])
    _, X = features(landc, zc, latc, Tc, CELL); ok = landc; pr = predict(mu, X[:, ok].T)
    hh = np.zeros((4, 72, 144)); hh[:, ok] = pr.T; G = unlocal(recon(hh), latc); G[:, ~ok] = 1
    Gf = np.maximum(G[:, ci][:, :, cj], 0.02); return (Gf / Gf.mean(0, keepdims=True)).astype(np.float32)
def daily_season(land, hm, lat, Tg):
    """season_terrain.daily_season と同じ入出力(365日×マスの雨の倍率・年平均1)。森の代わりに表を引く"""
    from planet import KM_PER_DEG; CELL = 2.5 * KM_PER_DEG; MD = np.array([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])
    mu = np.load(TAB)['mu']; h, w = land.shape; ci = np.arange(h) * 72 // h; cj = np.arange(w) * 144 // w; idx = (ci[:, None] * 144 + cj[None, :]).ravel(); n = np.bincount(idx, minlength=72 * 144)
    cm = lambda a: (np.bincount(idx, weights=a.ravel().astype(float), minlength=72 * 144) / np.maximum(n, 1)).reshape(72, 144)
    landc = cm(land.astype(float)) >= 0.5; zc = cm(hm); latc = 90 - 2.5 * (np.arange(72) + .5); d0 = np.concatenate([[0], np.cumsum(MD)])
    Tc = np.stack([cm(Tg[d0[m]:d0[m + 1]].mean(0)) for m in range(12)])
    _, X = features(landc, zc, latc, Tc, CELL); ok = landc; pr = predict(mu, X[:, ok].T)
    hh = np.zeros((4, 72, 144)); hh[:, ok] = pr.T; G = unlocal(recon(hh), latc); G[:, ~ok] = 1
    Gf = G[:, ci][:, :, cj]; Gf = np.maximum(Gf, 0.02); Gf = Gf / Gf.mean(0, keepdims=True); p = (np.arange(365) + .5) / 365 * 12 - .5; m0 = np.floor(p).astype(int) % 12; m1 = (m0 + 1) % 12; f = (p - np.floor(p)).astype(np.float32)
    out = np.empty((365, h, w), np.float32)
    for d in range(365): out[d] = (1 - f[d]) * Gf[m0[d]] + f[d] * Gf[m1[d]]
    return out / out.mean(0, keepdims=True)
if __name__ == '__main__':
    import koppen as K
    from sklearn.ensemble import RandomForestRegressor
    o = np.load(os.path.join(HERE, 'cache', 'obs.npz')); P = o['Pm'].astype(float); Te = o['Te'].astype(float); eland = o['eland']; H, W = eland.shape; lat = 90 - 2.5 * (np.arange(H) + .5)
    z = np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float).reshape(72, 5, 144, 5).mean((1, 3))
    Y = harmonics(local_summer(12 * P / np.maximum(P.sum(0, keepdims=True), 1e-6), lat)); _, X = features(eland, z, lat, Te, 2.5 * 111.0); ok = eland & (P.sum(0) > 20)
    Xs = X[:, ok].T; Ys = Y[:, ok].T; blk = np.where(ok)[1] // 36; prf = np.zeros_like(Ys); ptb = np.zeros_like(Ys)
    for b in range(4):                                               # 経度を4つに分け、見ていない経度で比べる
        tr, te = blk != b, blk == b
        prf[te] = RandomForestRegressor(100, min_samples_leaf=4, random_state=0, n_jobs=2).fit(Xs[tr], Ys[tr]).predict(Xs[te])
        ptb[te] = predict(fit(Xs[tr], Ys[tr])[0], Xs[te])
    r2 = lambda p: 1 - ((Ys - p) ** 2).sum(0) / ((Ys - Ys.mean(0)) ** 2).sum(0)
    def to_P(hf):
        h = np.zeros((4, H, W)); h[:, ok] = hf.T; Gp = np.maximum(unlocal(recon(h), lat), 0.02); Gp[:, ~ok] = 1; Gp = Gp / Gp.mean(0, keepdims=True); return Gp * P.sum(0, keepdims=True) / 12
    w = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, W)) * eland; obs_c = o['code']; mainc = lambda c: np.where(c >= 0, np.array([ord(n[0]) for n in K.NAMES])[np.maximum(c, 0)], 0)
    res = {}
    for nm, hp in (('森(4MB)', prf), ('簡易な表', ptb)):
        c = np.where(eland, K.classify(Te, to_P(hp), lat), -1); ok2 = eland & (c >= 0)
        res[nm] = dict(R2=[round(float(v), 2) for v in r2(hp)], 主分類一致=round(float((w * (mainc(c) == mainc(obs_c)) * ok2).sum() / (w * ok2).sum() * 100), 1), 三十分類一致=round(float((w * (c == obs_c) * ok2).sum() / (w * ok2).sum() * 100), 1))
    print(res)
    mu, sd, n = fit(Xs, Ys); np.savez_compressed(TAB, mu=mu, sd=sd, n=n, late=LATE, we=WE, ae=AE, note='雨の季節の形の表(中心mu・標準偏差sd・4係数)。番地=((緯度帯×3+西の海)×3+東の海)×3+気温の振幅')
    print('表', TAB, os.path.getsize(TAB), 'バイト・番地', len(n), '・空でない番地', int((n >= 3).sum()))
