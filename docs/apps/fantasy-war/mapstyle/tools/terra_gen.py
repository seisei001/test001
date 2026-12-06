# 地形をゼロから軽く作る(12-07 05:49 ユーザー「最初から作ってみよう」。PWGをやめ、パンゲアの分裂を真似てガウスで散らす)
# 考え方(数式なし):
#  ①超大陸(パンゲア)を1つ置く。形は球の上のガウスの揺らぎで崩す。中には古い山(低い尾根)を揺らぎで置く。
#  ②板(プレート)で割る。割れ目はガウスで揺らした境目。板の多くはパンゲアの中に種を置く(大陸が割れるように)。
#  ③板ごとに、パンゲアの中心から離れる向き+少しの乱れで、球の上を回して動かす。一つは大きくあまり動かない(ユーラシア役)。
#  ④山: 進む側の縁(アンデス役)・ぶつかった所(ヒマラヤ役)・古い尾根(ウラル役)。割れた後ろ側は平らな海岸。
#     海: 大陸のそばは浅い棚・離れると深い。割れ目の跡は海底の山脈、ぶつかる板の境は海溝と島の列(日本役)。
#  ⑤海岸を細かいガウスで崩し、陸の割合を合わせる。⑥簡単な浸食(水が集まる所ほど深く削る)をくり返し、高さの分布は元に戻す。
# 出力: PWGと同じ形の生データ <接頭辞>_elev.bin(m, float32 700x1400, 海<=0)・_water.bin(0)・_biome.bin(陸=8の仮の印)。
#   群系と川・湖は気候と水の層が作るので、ここでは持たない。
# 使い方: python3 -I terra_gen.py <seed> <接頭辞> [--land 0.29] [--planet-km 40075] [--png 確認の絵]
import sys, os, time, json, numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
H, W = 700, 1400

def grid():
    lat = np.deg2rad(90 - (np.arange(H) + .5) * 180 / H); lon = np.deg2rad((np.arange(W) + .5) * 360 / W)
    LA, LO = np.meshgrid(lat, lon, indexing='ij')
    return LA, np.stack([np.cos(LA) * np.cos(LO), np.cos(LA) * np.sin(LO), np.sin(LA)], -1)

def noise3(P, rng, feat, octs=1, gain=.5):        # 球の上のガウスの揺らぎ(立体の乱数をぼかして球面で読む=継ぎ目も極の歪みもない)。feat=揺らぎの大きさ(角度ラジアン)
    out = 0; amp = 1; tot = 0
    for o in range(octs):
        s = feat / 2 ** o; G = int(2.2 / s) + 3
        g = ndi.gaussian_filter(rng.standard_normal((G, G, G)).astype(np.float32), 1.0, mode='wrap')
        v = ndi.map_coordinates(g, ((P.reshape(-1, 3) + 1.1) / s).T, order=1, mode='nearest').reshape(P.shape[:-1])
        out = out + amp * (v - v.mean()) / v.std(); tot += amp * amp; amp *= gain
    return out / np.sqrt(tot)

def idx(Q):                                        # 球の上の点 → 地図の画素
    lat = np.arcsin(np.clip(Q[..., 2], -1, 1)); lon = np.arctan2(Q[..., 1], Q[..., 0]) % (2 * np.pi)
    return np.clip(((np.pi / 2 - lat) / np.pi * H).astype(int), 0, H - 1), (lon / (2 * np.pi) * W).astype(int) % W

def rot(a, t):                                     # 軸aのまわりに角度tだけ回す
    a = a / np.linalg.norm(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K

def wquant(v, w, q):                               # 面積の重みつきの分位
    o = np.argsort(v.ravel()); c = np.cumsum(w.ravel()[o]); return v.ravel()[o][np.searchsorted(c, q * c[-1])]

HYPSO = [(0, 2), (.15, 100), (.30, 200), (.50, 500), (.72, 1000), (.89, 2000), (.95, 3000), (.975, 4000), (.992, 5000), (.9995, 6500), (1, 8500)]   # 陸の高さの割合の目安(地球の概数・一般知識。実測表で未確認)
def blur(a, s): return ndi.gaussian_filter(a, s, mode=['nearest', 'wrap'])

def erode(h, land, kmpx, LA, iters=24):            # 簡単な浸食(水が集まる所ほど深く削る)。高さの分布は最後に元へ戻す
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    try:
        from erode_nb import flow_erode
    except ImportError as ex:
        print('浸食なし(numba が無い):', ex); return h, 0
    tgt = h.copy(); cur = h * 0.3
    dy = kmpx; dx = np.maximum(kmpx * np.cos(LA[:, 0]), kmpx * 0.05).astype(np.float64); area = (dx * dy)[:, None] * np.ones((1, W))
    for it in range(iters):
        cur = np.where(land, cur + tgt * 0.08, cur)
        cur = flow_erode(cur.astype(np.float64), land, dx, dy, area.astype(np.float64), 0.12, 0.5)
        if it % 6 == 5:                            # 斜面のなじみ(陸の中だけ軽くぼかす)
            m = land.astype(float); cur = np.where(land, blur(cur * m, 0.6) / np.maximum(blur(m, 0.6), 1e-6), cur)
    lv = cur[land]; o = np.argsort(lv); out = h.copy(); s = np.sort(tgt[land]); r = np.empty_like(o); r[o] = np.arange(len(o))
    out[land] = s[r]                               # 削った形(谷筋)の順位で、元の高さの分布を割り当てる
    return out, iters

def make(seed, land_frac=0.29, kmpx=40075 / W):
    t0 = time.time(); rng = np.random.default_rng(seed); LA, P = grid(); wA = np.cos(LA)
    def unit(n): v = rng.standard_normal((n, 3)); return v / np.linalg.norm(v, axis=1, keepdims=True)
    # ① パンゲア
    la0, lo0 = np.deg2rad(rng.uniform(-25, 25)), rng.uniform(0, 2 * np.pi)
    c0 = np.array([np.cos(la0) * np.cos(lo0), np.cos(la0) * np.sin(lo0), np.sin(la0)])
    shape = np.arccos(np.clip(P @ c0, -1, 1)) + 0.30 * noise3(P, rng, 0.35, 3)
    L0 = shape < wquant(shape, wA, land_frac * 1.15)
    old = (1 - np.abs(noise3(P, rng, 0.12, 2))) ** 4                    # 古い尾根(ウラル役)
    # ② 板
    kin, kout = int(rng.integers(5, 8)), 3; r0 = np.arccos(np.clip(P @ c0, -1, 1))[L0].max() * 0.8
    seeds = []
    while len(seeds) < kin:
        s = unit(1)[0]
        if np.arccos(s @ c0) < r0: seeds.append(s)
    seeds = np.array(seeds + list(unit(kout))); K = len(seeds)
    NZ = [noise3(P, rng, 0.25, 2) for _ in range(K)]
    D0 = np.stack([np.arccos(np.clip(P @ seeds[k], -1, 1)) + 0.22 * NZ[k] for k in range(K)], -1)
    plate0 = D0.argmin(-1)
    # ③ 動かす(パンゲアの中心から離れる向き+乱れ)。最大の陸の板はあまり動かない
    areaL = np.array([(wA * (L0 & (plate0 == k))).sum() for k in range(K)]); big = int(areaL.argmax())
    axes, ths = [], []
    for k in range(K):
        m = seeds[k] if areaL[k] == 0 else (P[L0 & (plate0 == k)] * wA[L0 & (plate0 == k)][:, None]).sum(0)
        m = m / np.linalg.norm(m); a = np.cross(c0, m)
        a = (a / np.linalg.norm(a) if np.linalg.norm(a) > 1e-6 else unit(1)[0]) + 0.6 * unit(1)[0]
        axes.append(a / np.linalg.norm(a)); ths.append(np.deg2rad(rng.uniform(0, 8) if k == big else rng.uniform(12, 45)))
    cnt = np.zeros((H, W), np.int16); front = np.zeros((H, W)); oldm = np.zeros((H, W)); fid = np.full((H, W), -1)
    dlt = np.deg2rad(3.0)                                               # 進む側の縁の幅(約330km)
    for k in range(K):
        r, c = idx(P @ rot(axes[k], ths[k])); own = (plate0[r, c] == k) & L0[r, c]
        cnt += own; fid[own] = k; oldm = np.where(own, np.maximum(oldm, old[r, c]), oldm)
        r2, c2 = idx(P @ rot(axes[k], ths[k] - dlt)); ahead = (plate0[r2, c2] == k) & L0[r2, c2]
        front += (own & ~ahead) * (ths[k] / max(ths))
    coll = cnt >= 2
    # 動いた後の板の境(海の上): 種も動かす。揺らぎは板と一緒に動く
    Df = np.empty((H, W, K))
    for k in range(K):
        sk = rot(axes[k], ths[k]) @ seeds[k]; r, c = idx(P @ rot(axes[k], ths[k])); Df[..., k] = np.arccos(np.clip(P @ sk, -1, 1)) + 0.22 * NZ[k][r, c]
    pid = np.where(fid >= 0, fid, Df.argmin(-1))
    V = np.stack([ths[k] * np.cross(axes[k], P) for k in range(K)], 0)  # 各板の動き(球面の接線方向)
    conv = np.zeros((H, W)); div = np.zeros((H, W))
    for sh_ in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        q = np.roll(pid, sh_, (0, 1)); Pn = np.roll(P, sh_, (0, 1)); b = q != pid
        if sh_[0] == 1: b[0] = False
        if sh_[0] == -1: b[-1] = False
        n = P - Pn; n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)   # 隣からこちらへの向き
        vi = np.take_along_axis(V, pid[None, ..., None].repeat(3, -1), 0)[0]; vj = np.take_along_axis(V, q[None, ..., None].repeat(3, -1), 0)[0]
        rel = ((vj - vi) * n).sum(-1)                                   # 正=隣がこちらへ押してくる(ぶつかる)
        conv += b * np.clip(rel, 0, None); div += b * np.clip(-rel, 0, None)
    conv = conv > np.deg2rad(4) * 0.05; div = div > np.deg2rad(4) * 0.05
    # ⑤ 陸の形: 動いた大陸+島の列(海のぶつかる境)+海岸の細かい揺らぎ → 陸の割合に合わせる
    landf = blur((cnt > 0).astype(float), 1.0)
    arc = blur((conv & (cnt == 0)).astype(float), 1.2) * 4 * np.clip(noise3(P, rng, 0.03, 2), 0, None)
    landf = landf + 0.6 * np.clip(arc, 0, 1) + 0.16 * noise3(P, rng, 0.04, 3)
    land = landf > wquant(landf, wA, 1 - land_frac)
    lab, n = ndi.label(land); sz = ndi.sum(np.ones_like(lab), lab, np.arange(1, n + 1)); land &= np.isin(lab, 1 + np.nonzero(sz >= 2)[0])   # 1画素の点は消す
    hole = ndi.binary_fill_holes(land) & ~land; lab, n = ndi.label(hole); sz = ndi.sum(np.ones_like(lab), lab, np.arange(1, n + 1))
    land |= np.isin(lab, 1 + np.nonzero(sz < 600)[0])                                      # 陸の中の小さな海(約50万km2未満)は陸にする(湖は水の層が窪みから作る)
    # ④ 高さ
    coast_l = land & ~ndi.binary_erosion(land, iterations=1, border_value=1); coast_s = ~land & ndi.binary_dilation(land)
    tl = cKDTree(P[coast_s]); dl = tl.query(P[land])[0] * 6371 * kmpx / (40075 / W)      # 陸: 海からの距離(km)
    ts = cKDTree(P[coast_l]); ds = ts.query(P[~land])[0] * 6371 * kmpx / (40075 / W)     # 海: 陸からの距離(km)
    e = np.zeros((H, W))
    base = 150 + 250 * np.clip(noise3(P, rng, 0.15, 2) + 0.3, 0, None)                    # 低地・台地
    mtn = 1.0 * blur(front, 1.3) + 1.6 * blur(coll.astype(float), 1.6) + 0.35 * oldm + 0.5 * blur((conv & (cnt > 0)).astype(float), 1.2)
    mtn = mtn * (0.55 + 0.45 * (1 - np.abs(noise3(P, rng, 0.02, 2))))
    mtn = mtn / max(np.quantile(mtn[land], 0.999), 1e-6)
    el_land = base[land] + np.minimum(dl, 600) * 0.4 + 6500 * np.clip(mtn[land], 0, 1.3) ** 1.6
    e[land] = np.maximum(el_land, 5)
    ridge = blur(div.astype(float), 2.5); trench = blur(conv.astype(float), 1.0)
    dep = -(120 + 3900 * np.clip((ds - 120) / 600, 0, 1) ** 0.8)                          # 棚(約120kmまで浅い)→深い海
    dep = dep + 1800 * np.clip(ridge[~land] * 3, 0, 1) * np.clip((ds - 300) / 400, 0, 1) - 3000 * np.clip(trench[~land] * 2, 0, 1)
    e[~land] = np.minimum(dep + 150 * noise3(P, rng, 0.05, 2)[~land], -20)
    t1 = time.time(); e, it = erode(e, land, kmpx, LA); t2 = time.time()
    o = np.argsort(e[land]); r = np.empty(len(o)); r[o] = (np.arange(len(o)) + .5) / len(o)
    e[land] = np.interp(r, *np.array(HYPSO).T)                                            # 高さの分布=地球の陸の分布(概数)。どこが高いかは板の動きと浸食で決まる
    e[land] += 25 * noise3(P, rng, 0.01, 1)[land] * (e[land] < 800)                      # 低地の小さな窪み(池・湖のもと)
    e[land] = np.maximum(e[land], 2)
    info = {'陸の割合': round(float((wA * land).sum() / wA.sum()), 3), '板': K, '動かさない板': big, '浸食の回数': it,
            '最高m': int(e.max()), '最深m': int(e.min()), '形を作る秒': round(t1 - t0, 1), '浸食の秒': round(t2 - t1, 1)}
    return e.astype(np.float32), land, info, dict(front=front, coll=coll, conv=conv, div=div, cnt=cnt, pid=pid)

def main(a):
    seed, pre = int(a[0]), a[1]
    lf = float(a[a.index('--land') + 1]) if '--land' in a else 0.29
    pkm = float(a[a.index('--planet-km') + 1]) if '--planet-km' in a else 40075.0
    e, land, info, dbg = make(seed, lf, pkm / W)
    os.makedirs(os.path.dirname(os.path.abspath(pre)), exist_ok=True)
    e.tofile(pre + '_elev.bin'); np.zeros((H, W), np.uint8).tofile(pre + '_water.bin'); np.where(land, 8, 0).astype(np.uint8).tofile(pre + '_biome.bin')   # 群系は仮の印(陸=草原)だけ。地図データの約束「陸=群系>0」のため。本当の群系は気候が決め直す
    if '--png' in a:                                   # 確認の絵(陰影つきの高さ・板の境)
        from PIL import Image
        sh = np.clip(0.75 + (np.roll(e, 1, 1) - e) / 600, 0.4, 1.2)
        rgb = np.where(land[..., None], np.stack([110 + e / 40, 140 + e / 60, 80 + e / 45], -1) * sh[..., None], np.stack([20 + 0 * e, 60 + e / 120 + 40, 120 + e / 60 + 50], -1))
        Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(a[a.index('--png') + 1])
    print(json.dumps(info, ensure_ascii=False))
if __name__ == '__main__':
    main(sys.argv[1:])
