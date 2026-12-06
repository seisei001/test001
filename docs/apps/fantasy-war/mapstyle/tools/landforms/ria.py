# リアス式海岸・溺れ谷(12-07)。氷河の無い、丘や山の海岸で、川の谷の下の方が海に沈んだ形を簡易に入れる。
# 考え方(数式なし):
#  1. 寒くなく氷河の無い海岸で、近くの陸が丘〜山になっている河口を探す(フィヨルドの部品と重ならないように、氷河の強さと気温で分ける)。
#  2. 球の上のゆるい揺らぎで「沈んだ海岸の区間」を世界ごとにランダムに選ぶ(どの海岸か・どのくらい強いかは毎回変わる)。
#  3. 選んだ区間の河口から、川を上流へたどり、短い距離(30〜150km)だけ海にする。河口で広く奥で細いくさび形。
#     支流が大きければ短い枝の入り江も作る。谷の底だけを沈め、谷の間の尾根は岬として残す。深さは浅い(-20〜-80m)。
#  4. 押し合いで山並みが平行に走る海岸(ダルマチア型)では、海岸近くの低い谷筋を海にし、海岸に平行な細長い島と水路を作る。
#  5. 陸の減り方は、世界ごとの上限を超えないように、選んだ順に打ち切る。
import numpy as np
from scipy import ndimage as ndi
from . import common

def _nbr_any(m):                                 # 上下左右のどれかが当てはまる(左右はつながる)
    return np.roll(m, 1, 1) | np.roll(m, -1, 1) | np.roll(m, 1, 0) | np.roll(m, -1, 0)

def _maxf(a, r):                                 # まわり r 画素の最大(左右はつながる・上下は端で止める)
    return ndi.maximum_filter(a, size=2 * r + 1, mode=('nearest', 'wrap'))

def _sea_connected(sea_new, sea_old, pad=60):   # 新しい海のうち、元の海とつながる所だけ残す(左右のつなぎ目を考える)
    m = np.concatenate([sea_new[:, -pad:], sea_new, sea_new[:, :pad]], 1)
    s = np.concatenate([sea_old[:, -pad:], sea_old, sea_old[:, :pad]], 1)
    k = ndi.binary_propagation(s & m, mask=m)
    return k[:, pad:-pad]

def apply(ctx):
    r = common.rng(ctx, 'ria')
    e = ctx['e']; land = ctx['land']; H, W = e.shape
    glac = ctx['glac']; T = ctx['T']; LA = ctx['LA']; pres = ctx['pres']; kmpx = ctx['kmpx']
    A, rec, order = common.flow(ctx)
    sea = ~land; w = common.wA(ctx); wsum = w.sum()
    lab0, n0 = ndi.label(sea)                    # 大きな海(外洋)だけを海とみなす。湖や内海の岸は溺れ谷にしない
    big = np.zeros(n0 + 1, bool); big[1:] = ndi.sum(np.ones_like(e), lab0, np.arange(1, n0 + 1)) > 3000
    ocean = big[lab0]

    # 世界ごとの調子(すべて乱数で毎回変わる)
    t_min = r.uniform(0.0, 3.0)                  # これより寒い海岸はフィヨルドの持ち分
    hill_min = r.uniform(250, 500)               # 近くの陸の高さ(丘〜山)の下限 m
    a_min = r.uniform(1200, 3000)                # 溺れ谷にする川の集水面積の下限 km2
    share = r.uniform(0.35, 0.65)                # 条件に合う海岸のうち沈める区間の割合
    budget = r.uniform(0.0015, 0.0032)           # 陸の割合の減り方の上限
    feat = r.uniform(0.05, 0.09)                 # 沈んだ区間の大きさ(ラジアン。約300〜600km)
    dal_on = r.uniform() < 0.7                   # ダルマチア型を入れる世界か

    # 1. 候補の河口: 陸で、流れ先が海。暖かく氷河が無く、近くが丘〜山
    recf = rec.copy(); valid = recf >= 0
    to_sea = np.zeros(H * W, bool); to_sea[valid] = ocean.ravel()[recf[valid]]
    mouth = (to_sea.reshape(H, W) & land)
    hill = _maxf(np.where(land, e, 0.0), 3)
    gmax = _maxf(glac, 3)
    ok = (T > t_min) & (gmax < 0.08) & (np.abs(LA) < np.radians(68)) & (hill > hill_min)
    # 2. 沈んだ区間: ゆるい揺らぎの上位を選ぶ
    nz = common.noise(ctx, r, feat, 2)
    coast_ok = ok & land & _nbr_any(ocean)
    thr = np.quantile(nz[coast_ok], 1 - share) if coast_ok.any() else np.inf
    zone = nz > thr
    strong = np.clip((nz - thr) / 1.0 + 0.5, 0.5, 1.5)   # 区間の中心ほど深く長く沈む

    cand = np.flatnonzero((mouth & ok & zone).ravel() & (A.ravel() >= a_min))
    r.shuffle(cand)

    # 上流の本流(一番大きい支流)と、2番目の支流の表を作る
    lidx = np.flatnonzero(valid & land.ravel())
    srt = lidx[np.argsort(A.ravel()[lidx], kind='stable')]
    main_d = np.full(H * W, -1, np.int64); main_d[recf[srt]] = srt       # 大きい順に後から書くので最後=最大
    second = np.full(H * W, -1, np.int64)
    srt2 = srt[srt != main_d[recf[srt]]]
    second[recf[srt2]] = srt2

    Af = A.ravel(); ef = e.ravel(); landf = land.ravel()
    flood = np.zeros(H * W, bool); depth = np.zeros(H * W)
    lost = 0.0; nvalley = 0; nbranch = 0
    wf = w.ravel(); lim = budget * wsum

    def carve(p0, L, rad0, d0, newf, branch):
        nonlocal nbranch
        p = p0; path = []
        for k in range(L):
            if p < 0: break
            path.append(p); p = main_d[p]
        n = len(path)
        for k, p in enumerate(path):
            f = 1.0 - k / max(n, 1)                      # 河口で1、奥で0に近い
            rad = rad0 * f
            i, j = divmod(p, W); ec = ef[p]
            ri = int(np.ceil(rad))
            for di in range(-ri, ri + 1):
                for dj in range(-ri, ri + 1):
                    if di * di + dj * dj > rad * rad + 1e-6 and not (di == 0 and dj == 0): continue
                    ii = i + di
                    if ii < 0 or ii >= H: continue
                    q = ii * W + (j + dj) % W
                    if not landf[q]: continue
                    if q != p and ef[q] > ec + 120 + 80 * f: continue   # 谷の底だけ沈め、尾根は岬に残す
                    newf.append((q, -(20 + d0 * f * r.uniform(0.7, 1.1))))
            if branch and k < n - 2 and second[p] >= 0 and Af[second[p]] > 0.25 * Af[p]:
                bl = max(1, (n - k) // 2)                  # 大きな支流には短い枝の入り江
                carve(second[p], bl, rad * 0.6, d0 * 0.6, newf, False); nbranch += 1

    # 3. ダルマチア型(先に行う。陸の減りの上限のうち一部をこちらに取っておく):
    #    押し合いの強い(山並みが海岸に沿って走る)沈んだ区間を、世界ごとに数か所えらぶ。
    #    海岸から約2〜4画素内側(位置はゆるく揺らす)に、海岸に平行な細い水路を通し、
    #    外側の細い陸を所々で切って、海岸に平行な細長い島の列にする。
    ndal = 0; ndal_px = 0
    if dal_on:
        pb = common.blur(pres, 2.0)
        dist = ndi.distance_transform_edt(~ocean)            # 海からの距離(画素)
        nd = common.noise(ctx, r, 0.04, 1)                   # ダルマチア型の区間の選び(約250kmの揺らぎ)
        area_ok = ok & (pb > r.uniform(0.25, 0.4)) & land
        sel = area_ok & (dist <= 6)
        if sel.any():
            q = np.quantile(nd[sel], r.uniform(0.4, 0.7))    # 条件に合う海岸の上位だけ
            dzone = area_ok & (nd > q)
            k = r.uniform(2.6, 3.4)                          # 水路の海岸からの距離(画素)
            n2 = common.noise(ctx, r, 0.03, 1)               # 水路の位置の揺らぎ(約200km)
            kv = k + 0.8 * np.clip(n2, -1.5, 1.5)            # 水路の位置を揺らし、海岸をなぞるだけの線にしない
            ring = dzone & (dist > kv - 0.6) & (dist <= kv + 0.7)
            chan = ring                                      # 海岸に平行な細い水路
            outer = dzone & (dist <= kv - 0.6)
            n3 = common.noise(ctx, r, 0.012, 1)              # 島の切れ目の揺らぎ(約80km)
            gq = np.quantile(n3[outer], r.uniform(0.85, 0.93)) if outer.any() else np.inf
            gaps = outer & (n3 > gq)                         # 外側の細い陸を所々で切って島に分ける
            trough = _sea_connected(ocean | chan | gaps, ocean) & (chan | gaps)
            lim_d = lim * r.uniform(0.2, 0.4)
            lab, nl = ndi.label(trough, structure=np.ones((3, 3)))
            ids = np.arange(1, nl + 1); r.shuffle(ids)
            sz = ndi.sum(w, lab, ids)
            keep = np.zeros(nl + 1, bool)
            objs = ndi.find_objects(lab)
            for kk, s_ in zip(ids, sz):
                if lost + s_ > lim_d: continue
                sl = objs[kk - 1]; sl = (slice(max(sl[0].start - 2, 0), sl[0].stop + 2), slice(max(sl[1].start - 2, 0), sl[1].stop + 2))
                cm = lab[sl] == kk; near = ndi.binary_dilation(cm, iterations=2) & outer[sl]
                if near.sum() == 0 or (cm & outer[sl]).sum() > 0.4 * near.sum(): continue   # 外側の陸が島として残らないなら入れない
                keep[kk] = True; lost += s_; ndal += 1
            tm = keep[lab]
            dd = -(20 + r.uniform(10, 50, size=tm.sum()))
            tf = np.flatnonzero(tm.ravel()); ndal_px = len(tf)
            np.minimum.at(depth, tf, dd); flood[tf] = True


    # 4. 溺れ谷(上の残りの上限まで)
    for p0 in cand:
        if lost > lim: break
        if flood[p0]: continue
        i0, j0 = divmod(p0, W); s = strong[i0, j0]
        Lkm = r.uniform(30, 150) * s
        L = int(max(1, round(Lkm / kmpx)))
        rad0 = r.uniform(0.5, 1.4) * s                    # 河口の幅 1〜3画素ほど
        d0 = r.uniform(25, 60)                            # 河口の深さの上乗せ(-45〜-80m)
        newf = []
        carve(p0, L, rad0, d0, newf, True)
        if not newf: continue
        qs = np.array([q for q, _ in newf]); ds = np.array([d for _, d in newf])
        add = ~flood[qs]
        lost += wf[np.unique(qs[add])].sum()
        np.minimum.at(depth, qs, ds); flood[qs] = True; nvalley += 1

    # 外洋とつながる所だけを海にする(つながらない所は陸のまま)
    fl = flood.reshape(H, W)
    con = _sea_connected(ocean | fl, ocean) & fl & land
    e_new = e.copy(); e_new[con] = np.minimum(depth.reshape(H, W)[con], -20.0)
    land_new = land & ~con
    # 小さな島のかけら(1画素の陸が海に囲まれた所)はそのまま残す=岬や島の名残り
    ctx['e'][...] = e_new; ctx['land'][...] = land_new
    return {'溺れ谷': nvalley, '枝の入り江': nbranch, 'ダルマチア型の水路': ndal, 'ダルマチア型の画素': int(ndal_px),
            '陸→海の画素': int(con.sum()), '候補の河口': int(len(cand)), '上限(陸の割合)': round(budget, 4)}
