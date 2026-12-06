# 高原(12-07): 一番強い押し合いの山脈の「内側」(海から遠い側)に、広くて上が平らな高い土地を作る
# 地球の手本: チベット(ヒマラヤの裏・約4500〜5000m)・アルティプラノ(約3800m)・イラン/アナトリア(1000〜2000m)・コロラド(約2000m)
# 作り方(簡易):
#  1. 圧力がいっぱいの山脈の帯(押し合いの帯)を探し、大陸どうしが重なった強さと大きさで順位をつける
#  2. 帯のすぐ外側で、海から遠く、帯に近い所ほど点が高い(+ガウスの揺らぎ)。点の高い順に、狙いの広さまで取る
#  3. 形をぼかして丸め、帯に接する塊だけ残す
#  4. 中は「狙いの高さ+ゆるい揺らぎ+浅い窪み(塩湖のもと)」にそろえ、元の細かい凸凹は少しだけ残す。元が高い所(中の山脈)は削らない
#  5. 帯の側は、山脈の凸凹を保ったまま底上げして、高原より高い縁にする。外へ向かう縁は1〜3画素で急に落とす
# 陸だけを書き換えるので、海岸線は変わらない
import numpy as np
from scipy import ndimage as ndi
from . import common

PAD = 250                                            # 左右がつながるので、距離を測る時は両端を足して測る


def _edt(mask_out, kmpx):                            # mask_out=True の所から「最も近い False」までの距離(km)。左右をつなぐ。緯度による横の縮みは無視(概算)
    a = np.concatenate([mask_out[:, -PAD:], mask_out, mask_out[:, :PAD]], 1)
    d = ndi.distance_transform_edt(a)
    return d[:, PAD:-PAD] * kmpx


def _smoothstep(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


def apply(ctx):
    r = common.rng(ctx, 'plateau')
    e = ctx['e']; land = ctx['land']; pres = ctx['pres']; coll = ctx['coll']; kmpx = ctx['kmpx']
    H, W = e.shape
    pxa = kmpx * kmpx * np.cos(ctx['LA'])            # 画素の面積 km2
    dcoast = _edt(land, kmpx)                        # 海からの距離(陸の中)
    belt = land & (pres >= 0.95)                     # 押し合いの帯(山脈の芯)
    lab, n = ndi.label(belt)
    if n == 0: return {'高原の数': 0}
    idx = np.arange(1, n + 1)
    area = ndi.sum(pxa, lab, idx); cfr = ndi.mean((coll & land).astype(float), lab, idx)
    score = area * (0.3 + cfr) * r.uniform(0.7, 1.3, n)        # 大陸どうしが重なった帯ほど強い。少し揺らす
    order = [int(i) for i in np.argsort(-score) if area[i] > 2.0e5]   # 小さすぎる帯(約20万km2未満)は高原を背負えない
    nwant = int(r.choice([0, 1, 1, 2, 2, 2, 3, 3]))           # 世界ごとの高原の数(0もあり得る)
    order = order[:nwant]
    nz = common.noise(ctx, r, 0.05, 2)                         # 形の揺らぎ
    used = np.zeros((H, W), bool); out = []
    big_done = False
    for rank, k in enumerate(order):
        B = lab == (k + 1)
        strong = (not big_done) and cfr[k] > 0.2               # 一番強い衝突帯だけが大きな高原(チベット役)
        if strong:
            level = r.uniform(2000, 5000); target = r.uniform(0.8e6, 2.5e6); reach = 1100.0
        else:
            level = r.uniform(800, 2000); target = r.uniform(0.25e6, 0.9e6); reach = 700.0
        dB = _edt(~B, kmpx)                                    # 帯からの距離
        cand = land & ~belt & ~used & (dB > 0) & (dB < reach) & (dcoast > 120 + 0.03 * level)
        if cand.sum() < 50: continue
        # 点: 帯に近いほど・海から遠いほど高い(=山脈の内側)+揺らぎ
        sc = -dB / reach + 0.9 * np.clip(dcoast / 600, 0, 1) + 0.35 * nz
        v = sc[cand]; a = pxa[cand]; o = np.argsort(-v); cum = np.cumsum(a[o])
        thr = v[o][min(np.searchsorted(cum, target), len(o) - 1)]
        m = cand & (sc >= thr)
        m = (common.blur(m.astype(float), 1.5) > 0.5) & cand   # 丸める
        lb, nn = ndi.label(m | B)                              # 帯につながる塊だけ残す
        keep = np.unique(lb[B]); keep = keep[keep > 0]
        m &= np.isin(lb, keep)
        ar = float(pxa[m].sum())
        if ar < 0.3 * target: continue
        used |= m | B
        # 縁の重み: 中=1、外へ1〜3画素で0(急な崖)
        w = _smoothstep((common.blur(m.astype(float), 1.0) - 0.15) / 0.6) * land
        # 中の高さ: 狙いの高さ+ゆるい起伏+浅い窪み(内陸の盆地・塩湖)
        gentle = common.noise(ctx, r, 0.03, 2)
        basin = np.clip(-common.noise(ctx, r, 0.04, 1) - 0.6, 0, None)
        relief = r.uniform(0.04, 0.07) * level                 # 起伏は高さの4〜7%(チベットで約250m)
        tgt = level + relief * gentle - r.uniform(0.08, 0.15) * level * np.clip(basin, 0, 1.2)
        detail = e - common.blur(e, 3.0)                       # 元の細かい凸凹(川の谷など)は少しだけ残す
        flat = tgt + 0.25 * detail
        new = np.maximum(flat, e)                              # 元から高い所(中の山脈)は削らない
        e[:] = np.where(w > 0, e * (1 - w) + new * w, e)
        # 山脈の縁: 高原に近い帯を、凸凹を保ったまま底上げ(高原より 400〜1200m 高い)
        dP = _edt(~m, kmpx)
        wr = np.clip(1 - dP / 350.0, 0, 1) * B                 # 高原から約350km以内の帯
        wr = common.blur(wr, 1.0) * land
        rim = level + r.uniform(400, 1200)
        lift = np.clip(rim - common.blur(e, 2.0), 0, None)
        e += wr * lift
        out.append(dict(強い=bool(strong), 狙いm=int(level), 広さ万km2=round(ar / 1e4, 1),
                        平均m=int((e[m] * pxa[m]).sum() / pxa[m].sum()), 縁の山の平均m=int(e[B & (dP < 350)].mean()) if (B & (dP < 350)).any() else 0))
        if strong: big_done = True
    e[land] = np.maximum(e[land], 2)
    ctx['e'] = e
    return {'高原の数': len(out), '帯の候補': len(order), '高原': out}
