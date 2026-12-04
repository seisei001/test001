"""雨の月ごとの季節の形を、地形の特徴から地球の答えに似せて決める(統計の模倣。物理は使わない)。12-04 ユーザー「地球の地形データと答えの気候があるのに、似せる要素を探して別の地形に合わせて簡易にやるだけ」。
手順: ①各マスの雨の月配分(平均1)を、その半球の夏を揃えた暦で、年周期と半年周期の波(a1,b1,a2,b2)で表す ②地形の特徴(緯度・陸海・海までの距離と東西南北の距離・陸の東西の幅・標高)と、気温の季節の波(別の分布の影響)から、この4つを回帰で予測 ③経度ブロック交差で試験(測定に使っていない経度で当たるか)。
使い方: python3 -I season_from_terrain.py   (地球2.5度・観測=cache/obs.npz)"""
import sys, os, numpy as np
from scipy.ndimage import distance_transform_edt
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import koppen as K
def local_summer(F, lat):
    """月の軸(0)を、その半球の夏が7月の位置に来るように回す。F=(12,H,W)"""
    out = F.copy(); sh = lat < 0; out[:, sh] = np.roll(F[:, sh], -6, axis=0); return out
def unlocal(F, lat):
    out = F.copy(); sh = lat < 0; out[:, sh] = np.roll(F[:, sh], 6, axis=0); return out
def harmonics(G):
    """G=(12,H,W)平均1の月配分 → (a1,b1,a2,b2)"""
    m = (np.arange(12) + .5)[:, None, None] / 12 * 2 * np.pi; return np.stack([(2 / 12) * (G * np.cos(k * m)).sum(0) if f == 'c' else (2 / 12) * (G * np.sin(k * m)).sum(0) for k in (1, 2) for f in 'cs'])
def recon(h):
    m = (np.arange(12) + .5)[:, None, None] / 12 * 2 * np.pi; G = 1 + h[0] * np.cos(m) + h[1] * np.sin(m) + h[2] * np.cos(2 * m) + h[3] * np.sin(2 * m)
    G = np.maximum(G, 0.02); return G / G.mean(0, keepdims=True)
def run_len(land, ax_wrap=True):
    """各マスを含む陸の東西の連続の長さ(セル数・経度は周期)"""
    H, W = land.shape; out = np.zeros((H, W))
    for i in range(H):
        r = land[i]
        if r.all(): out[i] = W; continue
        s = np.argmin(r); rr = np.roll(r, -s); j = 0
        while j < W:
            if rr[j]:
                k = j
                while k < W and rr[k]: k += 1
                out[i, (np.arange(j, k) + s) % W] = k - j; j = k
            else: j += 1
    return out
def dir_dist(land, dx, dy, cap=20):
    """各マスから、(dx,dy)の向きに進んで最初に海に当たるまでのセル数(上限cap)。経度は周期・緯度は端で止まる"""
    H, W = land.shape; d = np.full((H, W), cap, float); cur = np.ones((H, W), bool) & land; ii, jj = np.mgrid[0:H, 0:W]
    for k in range(1, cap + 1):
        i2 = ii + dy * k; j2 = (jj + dx * k) % W; inside = (i2 >= 0) & (i2 < H); sea = np.zeros((H, W), bool); sea[inside] = ~land[i2[inside], j2[inside]]
        hit = cur & (sea | ~inside); d[hit] = k; cur &= ~hit
    return np.where(land, d, 0)
def features(land, elev, lat, T, cell_km):
    """land=(H,W)bool・elev=(H,W)m・lat=(H,)度・T=(12,H,W)月ごとの気温(別の分布の影響)。戻り=(特徴名リスト, (N特徴,H,W))"""
    H, W = land.shape; L = lat[:, None] * np.ones((1, W)); cs = np.maximum(np.cos(np.deg2rad(L)), 0.2)
    sea = distance_transform_edt(land) * cell_km * cs
    Tl = local_summer(T, lat); mT = (np.arange(12) + .5)[:, None, None] / 12 * 2 * np.pi
    a = (2 / 12) * (Tl * np.cos(mT)).sum(0); b = (2 / 12) * (Tl * np.sin(mT)).sum(0)
    names = ['緯度', '緯度の絶対値', '海までの距離', '西の海まで', '東の海まで', '北の海まで', '南の海まで', '陸の東西の幅', '標高', '気温の年周期cos', '気温の年周期sin', '気温の振幅']
    F = [L, np.abs(L), sea, dir_dist(land, -1, 0) * cell_km * cs, dir_dist(land, 1, 0) * cell_km * cs, dir_dist(land, 0, -1) * cell_km, dir_dist(land, 0, 1) * cell_km, run_len(land) * cell_km * cs, elev, a, b, np.hypot(a, b)]
    return names, np.stack(F)
if __name__ == '__main__':
    from sklearn.ensemble import RandomForestRegressor
    o = np.load(os.path.join(HERE, 'cache', 'obs.npz')); P = o['Pm'].astype(float); Te = o['Te'].astype(float); eland = o['eland']; H, W = eland.shape; lat = 90 - 2.5 * (np.arange(H) + .5)
    z = np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float).reshape(72, 5, 144, 5).mean((1, 3))
    G = 12 * P / np.maximum(P.sum(0, keepdims=True), 1e-6); Gl = local_summer(G, lat); Y = harmonics(Gl)
    names, X = features(eland, z, lat, Te, 2.5 * 111.0); ok = eland & (P.sum(0) > 20)
    Xs = X[:, ok].T; Ys = Y[:, ok].T; col = np.where(ok)[1]; blocks = col // 36; pred = np.zeros_like(Ys); base = np.zeros_like(Ys)
    for b in range(4):
        tr = blocks != b; te = blocks == b
        rf = RandomForestRegressor(120, min_samples_leaf=4, random_state=0, n_jobs=2).fit(Xs[tr], Ys[tr]); pred[te] = rf.predict(Xs[te])
        rb = RandomForestRegressor(120, min_samples_leaf=4, random_state=0, n_jobs=2).fit(Xs[tr][:, [0, 1]], Ys[tr]); base[te] = rb.predict(Xs[te][:, [0, 1]])
    r2 = lambda p: 1 - ((Ys - p) ** 2).sum(0) / ((Ys - Ys.mean(0)) ** 2).sum(0)
    print('試験(経度ブロック交差・測定に使っていない経度)の説明率 R²  [a1(cos) b1(sin) a2 b2]'); print('  緯度だけ: ' + ' '.join('%.2f' % v for v in r2(base))); print('  地形+気温の季節: ' + ' '.join('%.2f' % v for v in r2(pred)))
    imp = RandomForestRegressor(120, min_samples_leaf=4, random_state=0, n_jobs=2).fit(Xs, Ys).feature_importances_; print('特徴の効き(大きい順): ' + ' '.join('%s %.2f' % (names[i], imp[i]) for i in np.argsort(-imp)[:6]))
    # 端から端: 予測した月配分×観測の年降水 + 観測の気温 → ケッペン
    def to_P(h_flat):
        h = np.zeros((4, H, W)); h[:, ok] = h_flat.T; Gp = unlocal(recon(h), lat); Gp[:, ~ok] = 1; return Gp * P.sum(0, keepdims=True) / 12
    cls = lambda Pm: np.where(eland, K.classify(Te, Pm, lat), -1); w = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, W)) * eland; obs_c = o['code']
    mainc = lambda c: np.where(c >= 0, np.array([ord(n[0]) for n in K.NAMES])[np.maximum(c, 0)], 0)
    sho = np.array(list(K.shares(obs_c, w).values()))
    print('端から端の確認: 年降水は観測のまま・月の配分だけを入れ替えて、観測の気温でケッペン → 観測のケッペンと比べる')
    for nm, Pm in (('月配分=平ら(今の年一定)', np.broadcast_to(P.sum(0) / 12, P.shape)), ('月配分=緯度だけから予測', to_P(base)), ('月配分=地形+気温から予測', to_P(pred)), ('月配分=観測(上限)', P)):
        c = cls(Pm); ok2 = eland & (c >= 0); sh = np.array(list(K.shares(c, w).values()))
        print('  %-22s 主分類一致 %.1f%%・30クラス %.1f%%・面積割合の差 %.1f' % (nm, (w * (mainc(c) == mainc(obs_c)) * ok2).sum() / (w * ok2).sum() * 100, (w * (c == obs_c) * ok2).sum() / (w * ok2).sum() * 100, np.abs(sh - sho).sum()))
