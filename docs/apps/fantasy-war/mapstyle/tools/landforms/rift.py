# 地溝(裂け目の谷)の部品(12-07)。数式なし・言葉で説明
# 地球の手本: 東アフリカ大地溝帯(細長く深い湖の列・両脇の盛り上がった肩・火山)、バイカル湖、ライン地溝、紅海(裂けて細い海になった地溝)
# 考え方(それらしさを簡易で):
#  1. 大陸が引き裂かれている所(板が離れていく境 div が陸にかかる所)を優先して、地溝の出発点を選ぶ。無ければ大陸の内側の適当な所。
#  2. そこから境の向きに沿って、球の上をまっすぐ(大円)歩き、揺らぎで少しずつ曲げながら両側へ線を伸ばす。海岸の手前で止める。
#  3. 線をいくつかの区間(一つ=一つの湖の盆地)に分け、区間ごとに少し横へずらす(雁行=がんこう)。区間の端は浅くして敷居にする
#     → 区間ごとに閉じた窪みができ、あとで水の層が細長い湖の列にする。
#  4. 線のすぐ上は細く深く下げ(谷)、両脇は盛り上げて肩にし、肩は外へ向かってなだらかに消える。肩のそばに火山を少し置く。
#  5. 世界によっては、一本が「成熟」して海までつながり、細い海の入り江(紅海のような)になる。
# 乱数は common.rng(ctx,'rift') だけ。本数・長さ・幅・深さ・曲がり・枝・火山・海になるかは世界ごとに変わる。
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from . import common
import terra_gen as tg

H, W = common.H, common.W


def _smooth01(x):                                   # 0→1 へなめらかにつなぐ(端を急に切らない)
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


def _frame(P):                                      # その点での東向き・北向きの向き
    z = np.array([0.0, 0.0, 1.0]); east = np.cross(z, P); n = np.linalg.norm(east)
    east = east / n if n > 1e-9 else np.array([0.0, 1.0, 0.0]); north = np.cross(P, east)
    return east, north


def _coast_dist(land):                              # 陸の画素ごとの海までの距離(画素)。左右のつながりも見る。最寄りの海の画素も返す
    pad = 120
    big = np.concatenate([land[:, -pad:], land, land[:, :pad]], 1)
    d, ind = ndi.distance_transform_edt(big, return_indices=True)
    d = d[:, pad:pad + W]; iy = ind[0][:, pad:pad + W]; ix = (ind[1][:, pad:pad + W] - pad) % W
    return d, iy, ix


def _trace(P0, t0, steps, step, bend, kmrad, cd, land, stop_px, to_sea):
    # 球の上を一歩ずつ歩く。向きは揺らぎ(bend)で少しずつ曲がる。海岸に近づいたら止める(海へ抜ける地溝は海に入ったら止める)
    pts = []; P = P0.copy(); t = t0.copy(); hit_sea = False
    for _ in range(steps):
        iy, ix = tg.idx(P)
        if not land[iy, ix]:
            hit_sea = True; break
        if (not to_sea) and cd[iy, ix] < stop_px: break
        pts.append(P.copy())
        a = bend[iy, ix] * step                       # この一歩で曲がる角度
        nrm = np.cross(P, t); t = t * np.cos(a) + nrm * np.sin(a)
        P2 = P * np.cos(step) + t * np.sin(step); t = -P * np.sin(step) + t * np.cos(step)
        P = P2 / np.linalg.norm(P2); t = t - P * (t @ P); t /= np.linalg.norm(t)
    return np.array(pts).reshape(-1, 3), hit_sea


def apply(ctx):
    r = common.rng(ctx, 'rift')
    e = ctx['e']; land = ctx['land']; P = ctx['P']; LA = ctx['LA']; kmrad = common.km_per_rad(ctx); kmpx = ctx['kmpx']
    step = 15.0 / kmrad                               # 一歩=約15km(1画素より細かく)
    n_rift = int(r.choice([0, 1, 2, 3], p=[0.1, 0.35, 0.35, 0.2]))
    mature = r.random() < 0.35                         # この世界で一本が海までつながるか
    bend = 2.5 * common.noise(ctx, r, 0.08, 2)          # 曲がりの揺らぎ(約500kmの大きさ)。1000km歩いて数十度曲がる程度
    snoise = common.noise(ctx, r, 0.03, 2)              # 肩の高さのむら
    cd, ciy, cix = _coast_dist(land)
    near_div = ndi.binary_dilation(ctx['div'] & land, iterations=4)
    lat_ok = np.abs(LA) < np.radians(60)                 # 極に近い所は避ける(地図の歪みと氷床のため)
    rep = {'地溝の数': 0, '総延長km': 0, '枝': 0, '盆地の区間': 0, '火山': 0, '海になった地溝': 0, '海になった画素': 0, '引き裂きの境から': 0}
    if n_rift == 0: return rep

    rec = []                                          # 線の点ごとの性質: 位置・谷の半幅km・深さm・肩の高さm・肩の消える距離km・海になるか
    volc = []                                         # 火山: 位置・半径km・高さm
    used = []                                         # すでに置いた地溝の出発点(近すぎないように)

    def build(path, sea_end, kind):
        # 線を区間に分け、区間ごとに横へずらし、深さを決めて rec に足す
        nonlocal rep
        n = len(path)
        if n < 6: return False
        Lkm = n * step * kmrad
        w = r.uniform(15, 40)                         # 谷の半幅(全幅30〜80km)
        S = r.uniform(300, 1200)                      # 肩の高さ(谷の縁の盛り上がり)
        Ls = r.uniform(70, 140)                       # 肩が外へ消える距離
        U = r.uniform(400, 1200)                      # 地溝のまわり一帯の膨らみ(東アフリカ高原のような広いドーム)
        Ld = r.uniform(200, 350)                      # 膨らみの広がり(km)
        # 区間(盆地)の切れ目
        cuts = [0]
        while True:
            nxt = cuts[-1] + int(r.uniform(250, 700) / (step * kmrad))
            if nxt >= n - 3: break
            cuts.append(nxt)
        cuts.append(n)
        rep['盆地の区間'] += len(cuts) - 1
        s_along = np.arange(n) * step * kmrad
        # 線の向き(となりの点への向き)
        tan = np.gradient(path, axis=0); tan -= path * (tan * path).sum(1, keepdims=True); tan /= np.linalg.norm(tan, axis=1, keepdims=True) + 1e-12
        nrm = np.cross(path, tan)
        # 両端は浅く・低く(海に抜ける端は細らせない)
        endL = max(150.0, 0.15 * Lkm)
        a = _smooth01(s_along / endL) * _smooth01((Lkm - s_along) / endL)
        if sea_end == 'start': a = _smooth01((Lkm - s_along) / endL)
        if sea_end == 'end': a = _smooth01(s_along / endL)
        sea = np.zeros(n, bool)
        if sea_end:
            f = r.uniform(0.4, 0.9) * Lkm                # 海側から何kmまで海にするか
            sea = (s_along < f) if sea_end == 'start' else (s_along > Lkm - f)
        side = r.choice([-1, 1])
        for k in range(len(cuts) - 1):
            i0, i1 = cuts[k], cuts[k + 1]
            off = side * r.uniform(0, 1.6) * w if k > 0 else 0.0   # 雁行: 区間ごとに横へずらす
            side = -side if r.random() < 0.7 else side
            D = U * r.uniform(1.4, 2.0)               # この盆地の深さ(膨らみより深く掘る=まわりより確実に低い閉じた窪み)
            u = (np.arange(i0, i1) - i0 + 0.5) / max(i1 - i0, 1)
            dep = D * (0.3 + 0.7 * np.sqrt(np.sin(np.pi * u)))   # 区間の端は浅い=敷居
            o = off / kmrad
            q = path[i0:i1] * np.cos(o) + nrm[i0:i1] * np.sin(o)
            for j in range(i1 - i0):
                ii = i0 + j
                rec.append((q[j, 0], q[j, 1], q[j, 2], w * (1.6 if sea[ii] else 1.0), dep[j] * a[ii], S * a[ii], Ls, sea[ii], U * a[ii], Ld))
        # 火山: 肩のそば(谷の外)に少し
        for _ in range(int(r.integers(0, 5))):
            j = int(r.integers(0, n)); o = r.choice([-1, 1]) * r.uniform(1.5, 4.0) * w / kmrad
            q = path[j] * np.cos(o) + nrm[j] * np.sin(o)
            volc.append((q, r.uniform(40, 90), r.uniform(800, 3000) * max(a[j], 0.3)))
            rep['火山'] += 1
        rep['総延長km'] += int(Lkm)
        return True

    # 出発点の候補: 大陸の内側(海岸から6画素以上)。引き裂きの境の近くは選ばれやすい
    for k in range(n_rift):
        want_sea = mature and k == 0
        if want_sea: cand = land & lat_ok & (cd >= 8) & (cd <= 30)
        else: cand = land & lat_ok & (cd >= 6)
        wgt = cand * (1.0 + 30.0 * near_div) * np.cos(LA) * np.exp(-3.0 * ctx['pres'])   # 押し合いの高い山脈の芯は避けがち(地溝は引っ張られる所)
        for q in used:                                # ほかの地溝から1500km以内は避ける
            wgt = wgt * ((P @ q) < np.cos(1500.0 / kmrad))
        if wgt.sum() <= 0: continue
        flat = wgt.ravel() / wgt.sum(); pick = int(r.choice(flat.size, p=flat)); y0, x0 = divmod(pick, W)
        P0 = P[y0, x0]; east, north = _frame(P0)
        # 向き: 近くの引き裂きの境の並ぶ向き(主成分)。無ければ適当
        ys = np.arange(max(y0 - 8, 0), min(y0 + 9, H)); xs = np.arange(x0 - 8, x0 + 9) % W
        sub = ctx['div'][np.ix_(ys, xs)]
        if near_div[y0, x0] and sub.sum() >= 4:
            yy, xx = np.nonzero(sub)
            dn = -(ys[yy] - y0).astype(float); de = (xx - 8) * np.cos(LA[y0, x0])
            C = np.cov(np.stack([de, dn])); ev, evec = np.linalg.eigh(C); v = evec[:, 1]
            ang = np.arctan2(v[0], v[1]) + r.normal(0, 0.15); rep['引き裂きの境から'] += 1
        else:
            ang = r.uniform(0, np.pi)
        if want_sea:                                 # 海へ抜ける地溝は、最寄りの海の方へ(少しずらして)向ける
            Qs = P[ciy[y0, x0], cix[y0, x0]]; d = Qs - P0
            ang = np.arctan2(d @ east, d @ north) + r.normal(0, 0.35)
        t0 = np.cos(ang) * north + np.sin(ang) * east
        Lkm = r.uniform(800, 3500); half = int(Lkm / 2 / (step * kmrad))
        if want_sea:
            fw, hit = _trace(P0, t0, 2 * half, step, bend, kmrad, cd, land, 3, True)
            bw, _ = _trace(P0, -t0, half, step, bend, kmrad, cd, land, 3, False)
            path = np.concatenate([bw[::-1], fw[1:]]) if len(fw) > 1 else bw[::-1]
            ok = build(path, 'end' if hit else None, 'main')
            if ok and hit: rep['海になった地溝'] += 1
        else:
            fw, _ = _trace(P0, t0, half, step, bend, kmrad, cd, land, 3, False)
            bw, _ = _trace(P0, -t0, half, step, bend, kmrad, cd, land, 3, False)
            path = np.concatenate([bw[::-1], fw[1:]]) if len(fw) > 1 else bw[::-1]
            ok = build(path, None, 'main')
        if not ok: continue
        used.append(P0); rep['地溝の数'] += 1
        # 枝分かれ(東アフリカの東と西の枝のように): 長い地溝の途中から斜めに
        if len(path) * step * kmrad > 1200 and r.random() < 0.4:
            j = int(len(path) * r.uniform(0.2, 0.6)); Pb = path[j]
            tb = path[min(j + 1, len(path) - 1)] - path[max(j - 1, 0)]; tb -= Pb * (tb @ Pb); tb /= np.linalg.norm(tb)
            if r.random() < 0.5: tb = -tb
            b = r.choice([-1, 1]) * np.radians(r.uniform(20, 40)); nb = np.cross(Pb, tb)
            tb = tb * np.cos(b) + nb * np.sin(b)
            br, _ = _trace(Pb, tb, int(len(path) * r.uniform(0.3, 0.6)), step, bend, kmrad, cd, land, 3, False)
            if build(br[2:], None, 'branch'): rep['枝'] += 1

    if not rec: return rep
    R = np.array(rec, dtype=np.float64)
    # 陸の画素ごとに、一番近い線の点を探し、その点の性質で谷と肩を作る
    reach = max(R[:, 3].max() + 4 * R[:, 6].max(), 2 * R[:, 9].max()) / kmrad
    tree = cKDTree(R[:, :3]); PL = P[land]
    dd, ii = tree.query(PL, distance_upper_bound=reach, workers=-1)
    hitm = np.isfinite(dd); ii = ii[hitm]; dkm = dd[hitm] * kmrad
    w = R[ii, 3]; D = R[ii, 4]; S = R[ii, 5]; Ls = R[ii, 6]; sea = R[ii, 7] > 0.5
    x = dkm / w
    trough = -D * np.exp(-x ** 4)                     # 底の平らな細い谷・急な崖
    sv = 1 + 0.35 * snoise[land][hitm]
    shoulder = S * sv * (1 - np.exp(-(x / 1.3) ** 2)) * np.exp(-np.maximum(dkm - w, 0) / Ls)   # 谷の縁から盛り上がり、外へ消える肩
    dome = R[ii, 8] * np.exp(-(dkm / R[ii, 9]) ** 2)  # 一帯の膨らみ(谷の底もいっしょに持ち上がるが、谷はそれより深く掘る)
    de = np.zeros(PL.shape[0]); de[hitm] = trough + shoulder + dome
    # 火山(円錐)
    for q, rad, h in volc:
        dv = np.arccos(np.clip(PL @ q, -1, 1)) * kmrad
        m = dv < rad
        de[m] += h * (1 - dv[m] / rad) ** 1.5
    el = e[land] + de
    # 海になる所: 成熟した地溝の谷の芯
    newsea = np.zeros(PL.shape[0], bool)
    if sea.any():
        core = np.zeros(hitm.sum(), bool); core[:] = sea & (x < 1.0)
        newsea[np.nonzero(hitm)[0][core]] = True
    e_new = e.copy(); e_new[land] = np.maximum(el, 2)
    land_new = land.copy()
    if newsea.any():
        cand = np.zeros_like(land); cand[land] = newsea
        # 外の海とつながる所だけを海にする(閉じた所は窪みのまま=湖になる)
        lab, nl = ndi.label(cand | ~land)
        seal = np.unique(lab[~land]); conn = np.isin(lab, seal[seal > 0]) & cand
        if conn.any():
            yy, xx = np.nonzero(conn)
            dpt = -r.uniform(600, 2200)                # 細い海の一番深い所(紅海は約2000m)
            # 深さ: 中心ほど深い(芯の性質から)
            sea_d = np.zeros_like(e); tmp = np.zeros(PL.shape[0]); tmp[np.nonzero(hitm)[0][core]] = np.exp(-x[core] ** 2)
            sea_d[land] = tmp
            e_new[conn] = np.minimum(-20, dpt * (0.4 + 0.6 * sea_d[conn]))
            land_new[conn] = False
            rep['海になった画素'] = int(conn.sum())
        else:
            rep['海になった地溝'] = 0
    ctx['e'] = e_new; ctx['land'] = land_new
    return rep
