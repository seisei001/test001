# 沖積平野と三角州(12-07)。数式なし・それらしさを簡易で入れる部品
# 地球の例: ガンジス・ミシシッピ・ナイル・メコン・長江(三角州あり)、アマゾン(潮と海流が強くて大きな三角州なし)、ポー平野・華北平原・メソポタミア(下流の広く平らな低地)
# 考え方:
#  ・大きな川は土砂を運び、下流に「とても平らで低い平野」を作り、河口では海へ陸を押し出す(三角州)。その前の海は浅い
#  ・この段ではまだ雨が無い(気候は地形の後で作る)。そこで「集水面積」を川の大きさの代わりに使う。
#    寒い河口(凍る川)は土砂が少ないとみなして、大きさを割り引く(簡略化)
#  ・大きな河口の全部に三角州を作らない(アマゾンのような例外)。選ぶのは乱数で、世界ごとに変わる
# 手順:
#  1. 川の道(集水面積・流れ先)を作り、海へ注ぐ陸の画素(河口)のうち大きい川を選ぶ
#  2. 河口から上流へ「一番大きな支流」をたどって本流を決める(大きい川ほど長く=300〜1000km程度)
#  3. 本流のまわりを、河口で数m・上流の端で数十〜二百m程度のゆるい坂へ寄せて低く平らにする(高い山は残す)
#  4. 河口の海側に、扇形・指状(鳥趾状)・尖った形のどれかで小さな新しい陸(高さ2〜10m)を足し、その前の海を浅くする
import numpy as np
from scipy import ndimage as ndi
from . import common

H, W = common.H, common.W
NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def _upstream_best(A, rec, land):
    # 各画素について「ここへ流れ込む隣のうち、一番集水面積の大きいもの」を求める(本流をたどるため)
    N = H * W; Af = A.ravel(); best = np.full(N, -1, np.int64)
    don = np.nonzero(land.ravel() & (rec >= 0))[0]
    r = rec[don]; o = np.lexsort((Af[don], r))          # 流れ先ごとに、面積の小さい順に並べる
    r = r[o]; d = don[o]
    last = np.r_[r[1:] != r[:-1], True]                 # 各流れ先の最後(=一番大きい支流)
    best[r[last]] = d[last]
    return best


def apply(ctx):
    rg = common.rng(ctx, 'delta')
    e = ctx['e']; land = ctx['land']; T = ctx['T']; kmpx = ctx['kmpx']; LA = ctx['LA']
    A, rec, order = common.flow(ctx)
    Af = A.ravel(); lf = land.ravel()

    # 1. 河口: 陸の画素で、流れ先が海(または流れ先なし)のもの
    mouth = np.nonzero(lf & ((rec < 0) | ~lf[np.maximum(rec, 0)]))[0]
    Tm = T.ravel()[mouth]
    cold = np.clip((Tm + 12.0) / 17.0, 0.3, 1.0)        # 年平均がとても寒い河口は凍って土砂が少ない(簡略化: 大きさを割り引く)
    Aeff = Af[mouth] * cold
    amin = rg.uniform(3.5e5, 6.0e5)                     # 三角州の候補になる川の大きさの下限(世界ごとに揺らす)
    cand = mouth[Aeff >= amin]; Ac = Aeff[Aeff >= amin]
    o = np.argsort(-Ac); cand = cand[o]; Ac = Ac[o]
    p_make = rg.uniform(0.45, 0.7)                      # 大きな川のうち三角州を作る割合(潮や海流が強い所は作らない、の代わり)

    best = _upstream_best(A, rec, land)
    nz = common.noise(ctx, rg, 0.03, 1)                 # 平野の縁と三角州の形を揺らす

    taken = np.zeros((H, W), bool)                      # すでに手を入れた所(近い河口の重複を避ける)
    e_new = e.copy(); land_new = land.copy()
    n_delta = 0; n_plain_only = 0; plain_km2 = 0.0; plain_px = 0; new_land = 0; shallow_px = 0
    cosl = np.cos(LA[:, 0])

    for p, a in zip(cand, Ac):
        mi, mj = divmod(int(p), W)
        if taken[mi, mj]: continue
        if rg.random() > p_make: continue
        s = np.clip(np.sqrt(a / 1.0e6), 0.6, 3.0) * rg.lognormal(0.0, 0.25)   # 川の強さ(大きいほど長く広い平野・大きい三角州)

        # 2. 本流をたどる
        L_km = np.clip(450.0 * s, 300.0, 1400.0) * rg.uniform(0.75, 1.25)
        stem = [int(p)]; dist = [0.0]; q = int(p); dkm = 0.0
        while dkm < L_km:
            u = best[q]
            if u < 0 or Af[u] < 0.08 * Af[p]: break      # 本流が細くなったら終わり
            qi, qj = divmod(q, W); ui, uj = divmod(int(u), W)
            dx = ((uj - qj + W // 2) % W - W // 2) * kmpx * cosl[qi]; dy = (ui - qi) * kmpx
            dkm += float(np.hypot(dx, dy)); q = int(u); stem.append(q); dist.append(dkm)
        stem = np.array(stem); dist = np.array(dist)
        if len(stem) < 4: continue

        # 3. 沖積平野: 本流のまわりの窓を切り出し、本流からの距離で寄せる
        si, sj = stem // W, stem % W
        w0_km = np.clip(150.0 * s, 80.0, 420.0) * rg.uniform(0.7, 1.3)          # 河口付近の平野の半幅
        h_top = rg.uniform(40.0, 180.0)                                        # 平野の上流の端の高さ
        mg = int(w0_km / kmpx / max(cosl[mi], 0.3)) + 4
        rows = np.arange(max(si.min() - mg, 0), min(si.max() + mg + 1, H))
        jc = mj; off = (sj - jc + W // 2) % W - W // 2                          # 左右のつながりを考えて河口からの列のずれ
        cols = (np.arange(off.min() - mg, off.max() + mg + 1) + jc) % W
        R, C = np.ix_(rows, cols)
        mask = np.ones((len(rows), len(cols)), bool)
        li = si - rows[0]; lj = off - (off.min() - mg)
        mask[li, lj] = False
        dkm_w, ind = ndi.distance_transform_edt(mask, sampling=(kmpx, kmpx * max(cosl[mi], 0.2)), return_indices=True)
        # 窓の各画素の「一番近い本流の点」の、河口からの距離
        sid = np.full((len(rows), len(cols)), 0.0); sid[li, lj] = dist
        dn = sid[ind[0], ind[1]]
        frac = dn / max(dist[-1], 1.0)                                         # 0=河口, 1=上流の端
        half = w0_km * (1.0 - 0.45 * frac) * (1.0 + 0.35 * nz[R, C])           # 上流ほど細く、縁は揺らす
        wt = np.clip((1.0 - dkm_w / np.maximum(half, 1.0)) * 1.8, 0.0, 1.0)     # 真ん中はしっかり平ら、縁だけなだらか
        wt = wt * wt * (3 - 2 * wt)                                            # なめらかに縁へ消える
        wt *= np.clip(1.2 - frac, 0.0, 1.0) / 1.0                              # 上流の端の先でも途切れ目が出ないよう弱める
        ec = e_new[R, C]; lc = land_new[R, C]
        wt *= np.clip((1800.0 - ec) / 1000.0, 0.0, 1.0)                        # 高い山は残す(平野は山のふもとで終わる)
        wt *= lc
        target = 2.0 + rg.uniform(0.5, 3.0) + (h_top - 2.0) * frac ** rg.uniform(1.2, 2.0) + dkm_w * 0.08   # 河口で数m・上流でゆるく上がる・川から離れるとわずかに高い
        newv = np.where(lc, np.maximum(ec * (1 - wt) + target * wt, 2.0), ec)
        newv = np.where(lc, np.minimum(newv, ec), ec)                          # 低くするだけ(盛り上げない)
        e_new[R, C] = newv
        plain_px += int((wt > 0.3).sum()); plain_km2 += float(((wt > 0.3) * cosl[rows][:, None]).sum()) * kmpx * kmpx
        tk = np.zeros_like(wt, bool); tk[wt > 0.05] = True
        tkr, tkc = np.nonzero(tk); taken[rows[tkr], cols[tkc]] = True

        # 4. 三角州: 河口の海側の向きに、形を選んで新しい陸を足す
        if rg.random() < 0.15:                       # 潮や海流が強く三角州を作らない川(アマゾンのような例)
            n_plain_only += 1; continue
        Rd = np.clip(1.2 + 1.2 * s, 1.8, 5.5) * rg.uniform(0.8, 1.25)               # 半径(画素)
        k = int(np.ceil(Rd * 2.2)) + 2
        ii = np.arange(mi - k, mi + k + 1); jj = np.arange(mj - k, mj + k + 1) % W
        ok = (ii >= 0) & (ii < H); ii = ii[ok]
        RI, CJ = np.ix_(ii, jj)
        DY = np.repeat((ii - mi).astype(float)[:, None], len(jj), 1)
        DX = np.repeat(np.arange(-k, k + 1, dtype=float)[None, :], len(ii), 0) * max(cosl[mi], 0.2)
        sea = ~land_new[RI, CJ]
        if not sea.any(): continue
        vy, vx = DY[sea].mean(), DX[sea].mean()                                 # 海の方向 = まわりの海の重心の向き
        if np.hypot(vy, vx) < 1e-6: continue
        ang0 = np.arctan2(vy, vx); uy, ux = np.sin(ang0), np.cos(ang0)
        cf = max(cosl[mi], 0.2); ay = ax = 0.0                                 # 扇の要を、河口から海の向きに進んで最初に海になる所(海岸線)へ置く
        for t in np.arange(0.5, 4.01, 0.5):
            yi = int(round(k + (mi - ii[0] - k) + t * uy)); xj = int(round(k + t * ux / cf))
            if 0 <= yi < len(ii) and 0 <= xj < len(jj) and sea[yi, xj]:
                ay, ax = (t - 0.7) * uy, (t - 0.7) * ux; break
        r = np.hypot(DY - ay, DX - ax); th = np.arctan2(DY - ay, DX - ax) - ang0
        th = (th + np.pi) % (2 * np.pi) - np.pi
        # 形: 沖へ向かう向き(縦)と海岸に沿う向き(横)で測る。q が1より小さい所が三角州の陸(1=縁)
        along = r * np.cos(th); across = r * np.sin(th)
        kind = rg.choice(3, p=[0.5, 0.3, 0.2])                                  # 0=扇形(ナイル), 1=指状(ミシシッピ), 2=尖った形(テヴェレ)
        if kind == 0:                                                          # 扇形: 海岸に沿って広く、沖へは短い
            q = np.hypot(along / (Rd * rg.uniform(0.6, 0.85)), across / (Rd * rg.uniform(1.1, 1.5)))
        elif kind == 1:                                                        # 指状: 小さな土台から、細い砂州の指が数本沖へ伸びる
            q = np.hypot(along / (Rd * 0.45), across / (Rd * 0.9))
            nf = int(rg.integers(2, 5))
            for ph in np.linspace(-0.65, 0.65, nf) + rg.uniform(-0.15, 0.15, nf):
                ln = Rd * rg.uniform(1.0, 1.5); fa = r * np.cos(th - ph); fc = np.abs(r * np.sin(th - ph))
                q = np.minimum(q, np.where((fa > 0) & (fa < ln), fc / 0.65 + 0.3 * fa / ln, 9.0))
        else:                                                                  # 尖った形: 波で両脇が削られた三角
            q = along / (Rd * rg.uniform(0.8, 1.1)) + np.abs(across) / (Rd * rg.uniform(0.7, 1.0))
        q = q * (1.0 - 0.2 * nz[RI, CJ])
        nl = sea & (q <= 1.0) & (along > -0.6)
        # 新しい陸が河口の陸とつながっている所だけ残す(飛び地を作らない)
        lab, _ = ndi.label(nl | land_new[RI, CJ], structure=np.ones((3, 3)))
        ci, cj = mi - ii[0], k
        nl &= lab == lab[ci, cj]
        e_new[RI, CJ] = np.where(nl, 2.0 + 8.0 * np.clip(1 - q, 0, 1) * rg.uniform(0.5, 1.0), e_new[RI, CJ])
        land_new[RI, CJ] |= nl
        new_land += int(nl.sum())
        # 前の海を浅く(-20〜-60m)。三角州の先から外へ、半径の約2倍まで
        shz = sea & ~nl & (q <= 2.2) & (along > -1.0)
        depth = -20.0 - 40.0 * np.clip((q - 1.0) / 1.2, 0, 1)
        cur = e_new[RI, CJ]
        e_new[RI, CJ] = np.where(shz, np.minimum(np.maximum(cur, depth), -20.0), e_new[RI, CJ])
        shallow_px += int(shz.sum())
        n_delta += 1

    ctx['e'][...] = e_new; ctx['land'][...] = land_new
    return {'候補の川': int(len(cand)), '三角州': n_delta, '平野だけ(三角州なし)': n_plain_only,
            '平野の画素': plain_px, '平野の面積km2': int(plain_km2),
            '新しい陸の画素': new_land, '浅くした海の画素': shallow_px}
