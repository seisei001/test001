"""雨の月ごとの水準(季節の形)を、地形と気温の季節から統計で決める(season_from_terrain.py の特徴と学習を雨の本線へつなぐ部品)。
学習=地球の観測(年降水の月配分の年周期・半年周期)。適用=世界の陸・標高・月ごとの気温を2.5度に粗くして特徴を作り、ランダムフォレストで予測→月配分(平均1)→日へ補間。
環境変数 TERRAIN_OOF=1: 地球の世界を試験するとき、その経度ブロックを学習から外したモデルで予測(見ていない経度での確認)。"""
import os, sys, numpy as np, joblib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from season_from_terrain import features, local_summer, unlocal, harmonics, recon
from planet import KM_PER_DEG   # 星の大きさ(地表の距離)
PKL = os.path.join(HERE, 'cache', 'season_rf.pkl'); CELL = 2.5 * KM_PER_DEG
MD = np.array([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31])
def train():
    from sklearn.ensemble import RandomForestRegressor
    o = np.load(os.path.join(HERE, 'cache', 'obs.npz')); P = o['Pm'].astype(float); Te = o['Te'].astype(float); eland = o['eland']; H, W = eland.shape; lat = 90 - 2.5 * (np.arange(H) + .5)
    z = np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float).reshape(72, 5, 144, 5).mean((1, 3))
    Y = harmonics(local_summer(12 * P / np.maximum(P.sum(0, keepdims=True), 1e-6), lat)); _, X = features(eland, z, lat, Te, CELL); ok = eland & (P.sum(0) > 20)
    Xs = X[:, ok].T; Ys = Y[:, ok].T; blk = np.where(ok)[1] // 36; models = []
    for b in range(4): models.append(RandomForestRegressor(100, min_samples_leaf=4, random_state=0, n_jobs=2).fit(Xs[blk != b], Ys[blk != b]))
    allm = RandomForestRegressor(100, min_samples_leaf=4, random_state=0, n_jobs=2).fit(Xs, Ys)
    joblib.dump(dict(models=models, all=allm), PKL, compress=3)
def daily_season(land, hm, lat, Tg):
    """land(h,w)bool・hm(h,w)標高m・lat(h)・Tg(365,h,w)日の気温 → (365,h,w)の水準(日ごとの倍率・各マスの年平均1)"""
    ALL = os.path.join(HERE, 'cache', 'season_rf_all.joblib')   # 全体のモデルだけ(4MB・gitに入れる)。経度ブロックを外すモデル(地球の検証用)は season_rf.pkl
    if os.environ.get('TERRAIN_OOF') != '1' and not os.path.exists(PKL) and os.path.exists(ALL): M = joblib.load(ALL)
    else:
        if not os.path.exists(PKL): train()
        M = joblib.load(PKL)
    h, w = land.shape; ci = np.arange(h) * 72 // h; cj = np.arange(w) * 144 // w; idx = (ci[:, None] * 144 + cj[None, :]).ravel(); n = np.bincount(idx, minlength=72 * 144)
    cm = lambda a: (np.bincount(idx, weights=a.ravel().astype(float), minlength=72 * 144) / np.maximum(n, 1)).reshape(72, 144)
    landc = cm(land.astype(float)) >= 0.5; zc = cm(hm); latc = 90 - 2.5 * (np.arange(72) + .5); d0 = np.concatenate([[0], np.cumsum(MD)])
    Tc = np.stack([cm(Tg[d0[m]:d0[m + 1]].mean(0)) for m in range(12)])
    _, X = features(landc, zc, latc, Tc, CELL); ok = landc; Xs = X[:, ok].T; col = np.where(ok)[1]
    if os.environ.get('TERRAIN_OOF'):
        pr = np.zeros((Xs.shape[0], 4))
        for b in range(4):
            s = (col // 36) == b
            if s.any(): pr[s] = M['models'][b].predict(Xs[s])
    else: pr = M['all'].predict(Xs)
    hh = np.zeros((4, 72, 144)); hh[:, ok] = pr.T; G = unlocal(recon(hh), latc); G[:, ~ok] = 1
    Gf = G[:, ci][:, :, cj]; Gf = Gf / Gf.mean(0, keepdims=True); p = (np.arange(365) + .5) / 365 * 12 - .5; m0 = np.floor(p).astype(int) % 12; m1 = (m0 + 1) % 12; f = (p - np.floor(p)).astype(np.float32)
    out = np.empty((365, h, w), np.float32)
    for d in range(365): out[d] = (1 - f[d]) * Gf[m0[d]] + f[d] * Gf[m1[d]]
    return out / out.mean(0, keepdims=True)
if __name__ == '__main__': train(); print('学習済み(4ブロック外し+全体) →', PKL, os.path.getsize(PKL) // 1024, 'KB')
