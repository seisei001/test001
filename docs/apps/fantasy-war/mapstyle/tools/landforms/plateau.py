# 高原(12-07): 一番強い押し合いの山脈(大陸どうしがぶつかって大地が厚くなった所)とその内陸側に、広くて上が平らな高い土地を作る
# 地球の手本: チベット(ヒマラヤの裏・約4500〜5000m)・アルティプラノ(約3800m)・イラン/アナトリア(1000〜2000m)・コロラド(約2000m)
# 作り方(簡易):
#  1. 圧力がいっぱいの帯(押し合いの帯)を探し、大陸どうしが重なった割合と大きさで順位をつける。世界ごとに0〜3個
#  2. 強い高原(チベット役)は帯の上、弱い高原(イラン・アナトリア・コロラド役)は帯のすぐ裏に、中心を置く(海から遠い所からランダム)
#     中心から近い所・帯に近い所ほど点が高い(+ガウスの揺らぎで形を崩す)。点の高い順に狙いの広さまで取り、丸めて一番大きな塊を残す
#  3. 高さはその山脈の高い所に合わせる(強い=山脈の7〜9割・弱い=2〜5割)。山脈が高原より高い壁になるように
#  4. 中は「狙いの高さ+ゆるい起伏+浅い窪み(内陸の盆地・塩湖のもと)」にそろえる。元の細かい凸凹(川の谷)は3割だけ残し、
#     狙いより高かった元の山は、出っ張りを3〜4割に縮めて「高原の上の山並み」として残す
#  5. 縁: 山脈側(押し合いの強い側)の内側に山の壁を足し(所々途切れる)、反対側はほぼ縁なし。元の高い峰は削らない
#     高原に接する帯の山脈は、尾根と谷の凸凹を保ったまま底上げして、高原より高くする
#  6. 外へは約2〜5画素(60〜140km)で急に落とす
# 陸だけを書き換えるので、海岸線は変わらない(陸の割合も変わらない)
import numpy as np
from scipy import ndimage as ndi
from . import common

PAD = 250                                            # 左右がつながるので、距離を測る時は両端を足して測る


def _edt(mask_out, kmpx):                            # True の所から「最も近い False」までの距離(km)。左右をつなぐ。緯度による横の縮みは無視(概算)
    a = np.concatenate([mask_out[:, -PAD:], mask_out, mask_out[:, :PAD]], 1)
    return ndi.distance_transform_edt(a)[:, PAD:-PAD] * kmpx


def _ss(x):                                          # なめらかな0→1
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


def apply(ctx):
    r = common.rng(ctx, 'plateau')
    e = ctx['e']; land = ctx['land']; pres = ctx['pres']; coll = ctx['coll']; kmpx = ctx['kmpx']
    H, W = e.shape
    pxa = kmpx * kmpx * np.cos(ctx['LA'])            # 画素の面積 km2
    belt = land & (pres >= 0.95)                     # 押し合いの帯(山脈の芯)
    lab, n = ndi.label(belt)
    if n == 0: return {'高原の数': 0, '帯の候補': 0}
    idx = np.arange(1, n + 1)
    area = ndi.sum(pxa, lab, idx); cfr = ndi.mean((coll & land).astype(float), lab, idx)
    score = area * (0.3 + cfr) * r.uniform(0.7, 1.3, n)        # 大陸どうしが重なった帯ほど強い。少し揺らす
    cands = [int(i) for i in np.argsort(-score) if area[i] > 2.0e5]   # 小さすぎる帯(約20万km2未満)は高原を背負えない
    nwant = int(r.choice([0, 1, 1, 2, 2, 2, 3, 3]))           # 世界ごとの高原の数(0もあり得る)
    order = cands[:nwant]
    if not order: return {'高原の数': 0, '帯の候補': len(cands)}
    dcoast = _edt(land, kmpx)                                  # 海からの距離(陸の中)
    nz = common.noise(ctx, r, 0.05, 1)                         # 形の揺らぎ
    gn = common.noise(ctx, r, 0.03, 1)                         # 高原の上のゆるい起伏と窪み(負の深い所=盆地)
    rn = common.noise(ctx, r, 0.02, 1)                         # 縁の山の途切れ・崖の出入り
    # 帯からの距離と「一番近い帯の番号」を一度に測る(左右をつなぐ)
    a = np.concatenate([~belt[:, -PAD:], ~belt, ~belt[:, :PAD]], 1)
    dd, (iy, ix) = ndi.distance_transform_edt(a, return_indices=True)
    dall = dd[:, PAD:-PAD] * kmpx; near_lab = lab[iy[:, PAD:-PAD], (ix[:, PAD:-PAD] - PAD) % W]
    kmr = common.km_per_rad(ctx)
    used = np.zeros((H, W), bool); out = []; big_done = False
    for k in order:
        strong = (not big_done) and cfr[k] > 0.2               # 一番強い衝突帯だけが大きく高い高原(チベット役)
        Bf = lab == (k + 1)
        crest = float(np.quantile(e[Bf], 0.9))                 # その山脈の高い所の高さ(高原は山脈より低く、山脈が壁になる)
        if strong:
            level = float(np.clip(r.uniform(0.7, 0.92) * crest, 2000, 5000)); target = r.uniform(1.0e6, 2.5e6); reach = 900.0
        else:
            level = float(np.clip(r.uniform(0.22, 0.48) * crest, 800, 2000)); target = r.uniform(0.25e6, 0.9e6); reach = 600.0
        # ここから先は、この帯のまわりの行だけで計算する(速さのため。左右はつながったまま)
        rows = np.nonzero(((near_lab == k + 1) & (dall < reach)).any(1))[0]
        y0 = max(int(rows.min()) - 20, 0); y1 = min(int(rows.max()) + 21, H); S = slice(y0, y1)
        E = e[S]; L = land[S]; B = Bf[S]; PA = pxa[S]; DC = dcoast[S]; RN = np.clip(rn[S], -1, 1)
        dB = np.where(near_lab[S] == k + 1, dall[S], 1e9)     # この帯からの距離(帯の上は0。他の帯の方が近い所は外す)
        cand = L & ~used[S] & (dB < reach) & (DC > 80 + 0.02 * level)
        if cand.sum() < 50: continue
        cc = cand & B if strong else cand & ~B & (dB < 0.4 * reach)
        if not cc.any(): cc = cand & (dB < 0.3 * reach)
        if not cc.any(): continue
        ys, xs = np.nonzero(cc); dv = DC[ys, xs]; top = np.nonzero(dv >= np.quantile(dv, 0.9))[0]
        j = top[r.integers(len(top))]; pc = ctx['P'][y0 + ys[j], xs[j]]
        dc = np.arccos(np.clip(ctx['P'][S] @ pc, -1, 1)) * kmr  # 中心からの距離km
        sc = -dc / np.sqrt(target / np.pi) + 0.6 * nz[S] - 0.8 * dB / reach   # 中心に近いほど・帯に近いほど。揺らぎで形を崩す
        v = sc[cand]; o = np.argsort(-v); cum = np.cumsum(PA[cand][o])
        thr = v[o][min(np.searchsorted(cum, target), len(o) - 1)]
        m = (common.blur((cand & (sc >= thr)).astype(float), 1.5) > 0.5) & cand   # 丸める
        lb, nn = ndi.label(m)
        if nn == 0: continue
        sz = ndi.sum(PA, lb, np.arange(1, nn + 1)); m = lb == (1 + int(np.argmax(sz)))   # 一番大きな塊だけ
        ar = float(PA[m].sum())
        if ar < 0.3 * target: continue
        mf = m.astype(float)
        used[S] |= common.blur(mf, 2.0) > 0.05
        mb = common.blur(mf, 1.8)
        w = _ss((mb + 0.12 * RN * np.clip(mb * 4, 0, 1) - 0.05) / 0.6) * L   # 縁の重み: 中=1、外へ約2〜5画素で0(急な崖。所々で出入り)
        # 中の高さ
        relief = r.uniform(0.04, 0.07) * level                 # ゆるい起伏=高さの4〜7%(チベットで約250m)
        bdep = r.uniform(0.06, 0.12) * level                   # 盆地の深さ
        G = gn[S]
        tgt = level + relief * np.clip(G, -1.5, 1.5) - bdep * _ss(-G - 0.7)
        keep = r.uniform(0.3, 0.4)
        det = E - common.blur(E, 2.5)                          # 元の細かい凸凹(川の谷など)
        flat = tgt + 0.3 * det + keep * np.clip(E - tgt, 0, None)   # 元の高い山は出っ張りを縮めて残す
        # 縁の山の壁: 縁の内側の細い帯。山脈側(押し合い強)ほど高い。所々途切れる。反対側はほぼ縁なし(火口のような輪にしない)
        ring = _ss((1.0 - common.blur(mf, 2.5)) / 0.25) * m
        side = np.clip((common.blur(pres[S], 2.0) - 0.3) / 0.6, 0, 1)
        rim0 = r.uniform(500, 1500)
        rimh = rim0 * (0.08 + 0.92 * side) * np.clip(0.35 + 0.8 * RN, 0, 1.3)
        flat = flat + ring * rimh
        rimz = ring > 0.3
        flat = np.where(rimz, np.maximum(flat, E), flat)       # 縁の元の高い峰は削らない
        E[:] = np.where(w > 0, E * (1 - w) + flat * w, E)
        # 高原に接する山脈(押し合いの帯)は、尾根と谷の凸凹を保ったまま底上げし、高原より高い壁にする(約300km以内)
        near = np.clip(common.blur(mf, 5.0) * 3, 0, 1)
        wr = common.blur(near * B, 1.0) * L * (1 - w)
        E += wr * np.clip(level + 0.5 * rim0 + 300 - common.blur(E, 2.0), 0, None)
        inner = m & ~rimz; bb = (rimz & (side > 0.5)) | (wr > 0.5)
        out.append({'強い': bool(strong), '狙いm': int(level), '広さ万km2': round(ar / 1e4, 1),
                    '平均m': int((E[inner] * PA[inner]).sum() / max(PA[inner].sum(), 1)),
                    '中の高さのばらつきm': int(np.std(E[inner])) if inner.any() else 0,
                    '山脈側の縁の平均m': int(E[bb].mean()) if bb.any() else 0})
        if strong: big_done = True
    e[land] = np.maximum(e[land], 2)
    ctx['e'] = e
    return {'高原の数': len(out), '帯の候補': len(cands), '高原': out}
