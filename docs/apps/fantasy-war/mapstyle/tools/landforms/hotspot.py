# ホットスポットの島の列・海山列(12-07)。数式なし・言葉で:
# マントルの決まった場所に熱い湧き口(ホットスポット)があり、その上を板が動いていくので、
# 火山は「板の動く向き」に一列に並ぶ。湧き口の真上が一番若く高い火山島(ハワイ島)、
# 板に運ばれて離れたものほど古く、低く、削られ、最後は海の下の海山になる(天皇海山列)。
# 途中で板の向きが変わった世界では、列が「く」の字に折れる。
# 種類: 海の上(島の列)/海嶺の上(アイスランドのような大きめの島+両側の列)/大陸の下(イエローストーンのような高地のこぶの列)
# 簡易: 円すい(山の形のこぶ)を列に置くだけ。乱数は common.rng(ctx,'hotspot') だけを使う。
import numpy as np
from . import common
from .common import H, W, tg


def _cone(e, P, LA, c, rad, top, kind, add=None):
    """球の点 c を中心に、半径 rad(ラジアン)の山のこぶを置く。
    海・海嶺: 中心の高さを top にそろえる形(元が高ければそのまま)。大陸: 元の高さに add だけ足す。"""
    r, cx = tg.idx(c)
    k = int(rad * 3 / np.pi * H) + 2                       # 調べる窓の大きさ(縦の画素)
    kc = int(min(W // 2 - 1, k / max(np.cos(LA[r, 0]), 0.05)))  # 横は緯度で伸ばす
    rs = np.arange(max(0, r - k), min(H, r + k + 1)); cs = np.arange(cx - kc, cx + kc + 1) % W
    win = P[rs][:, cs]
    d = np.arccos(np.clip(win @ c, -1, 1)) / rad           # 中心からの距離(半径を1として)
    f = np.exp(-d * d * 2.2) * (d < 1.6)                   # 山の形: 中心が高く、すそへなだらかに
    sub = e[np.ix_(rs, cs)]
    if kind == 'land':
        new = sub + add * f
    else:
        new = np.where(top > sub, sub + (top - sub) * f, sub)
    e[np.ix_(rs, cs)] = new
    return rs, cs


def _step(p, d, ang):
    """点 p から向き d へ、大円に沿って角度 ang だけ進む。進んだ先の点と、その点での向きを返す"""
    ax = np.cross(p, d); ax /= np.linalg.norm(ax)
    R = tg.rot(ax, ang); q = R @ p; d2 = R @ d
    return q / np.linalg.norm(q), d2 / np.linalg.norm(d2)


def apply(ctx):
    rng = common.rng(ctx, 'hotspot')
    e = ctx['e']; land0 = ctx['land'].copy(); P = ctx['P']; LA = ctx['LA']
    kr = common.km_per_rad(ctx)
    vel = common.plate_vel(ctx)
    div = ctx['div']; conv = ctx['conv']
    # 海岸からの距離(画素)。海の湧き口は海岸から離して置く
    from scipy import ndimage as ndi
    dcoast = ndi.distance_transform_edt(~land0)
    n = int(rng.integers(2, 9))                            # この世界の湧き口の数
    rep = {'湧き口': n, '海': 0, '海嶺': 0, '大陸': 0, '火山の数': 0, '折れた列': 0, '島になった火山': 0}
    touched = np.zeros_like(land0)
    for h in range(n):
        u = rng.random()
        want = 'land' if u < 0.15 else ('ridge' if u < 0.30 else 'sea')
        hp = None
        for _ in range(200):                                # 条件に合う場所を探す(見つからなければ海の湧き口にする)
            v = rng.standard_normal(3); v /= np.linalg.norm(v)
            if abs(v[2]) > 0.85: continue                   # 極の近くは避ける(地図の歪みが大きい)
            r, c = tg.idx(v)
            if want == 'land':
                ok = land0[r, c] and dcoast[r, c] == 0 and e[r, c] < 2500
            elif want == 'ridge':
                rr = slice(max(0, r - 2), r + 3); cc = np.arange(c - 2, c + 3) % W
                ok = (not land0[r, c]) and div[rr][:, cc].any() and e[r, c] < -1500
            else:
                rr = slice(max(0, r - 3), r + 4); cc = np.arange(c - 3, c + 4) % W
                ok = (not land0[r, c]) and e[r, c] < -2500 and not land0[rr][:, cc].any()
            if ok: hp = v; break
        if hp is None: continue
        kind = want; rep['海' if kind == 'sea' else ('海嶺' if kind == 'ridge' else '大陸')] += 1
        r, c = tg.idx(hp)
        # 板の動く向き(古い火山はこちらへ運ばれている)。海嶺では両側の板それぞれに列ができる
        dirs = []
        vv = vel[r, c]
        if kind == 'ridge':
            rr = slice(max(0, r - 3), r + 4); cc = np.arange(c - 3, c + 4) % W
            for q in np.unique(ctx['pid'][rr][:, cc]):
                m = ctx['pid'][rr][:, cc] == q
                dirs.append(vel[rr][:, cc][m].mean(0))
        else:
            dirs.append(vv)
        top0 = {'sea': rng.uniform(600, 3800), 'ridge': rng.uniform(800, 2000), 'land': 0}[kind]
        for di, dv in enumerate(dirs):
            dv = dv - hp * (dv @ hp)                         # 球の面に沿う向きにする
            if np.linalg.norm(dv) < 1e-6:
                dv = np.cross(hp, rng.standard_normal(3))
            d = dv / np.linalg.norm(dv)
            nv = int(rng.integers(5, 21))                     # 火山の数
            sp = rng.uniform(60, 150) / kr                    # 火山の間隔(角度)
            bend_at = int(rng.integers(3, nv)) if rng.random() < 0.35 and nv > 6 else -1
            bend = rng.choice([-1, 1]) * rng.uniform(np.deg2rad(20), np.deg2rad(60))
            if bend_at > 0: rep['折れた列'] += 1
            if kind == 'land':
                lift = rng.uniform(400, 1300)                 # 大陸: 若い所の盛り上がり(m)
                rad0 = rng.uniform(2.5, 4.5) * np.pi / H     # 画素→角度(半径は 2.5〜4.5 画素)
            p = hp.copy()
            for i in range(nv):
                if i > 0:
                    # 板の動きの揺らぎで少しずつ曲がる+折れ目で大きく曲がる
                    tw = rng.normal(0, np.deg2rad(6)) + (bend if i == bend_at else 0)
                    d = tg.rot(p, tw) @ d
                    p, d = _step(p, d, sp * rng.uniform(0.7, 1.3))
                pr, pc = tg.idx(p)
                if abs(p[2]) > 0.9: break
                age = i / max(nv - 1, 1)                      # 0=若い(湧き口の上)〜1=一番古い
                if kind == 'land':
                    if not land0[pr, pc]: break               # 大陸の外へ出たら終わり
                    rad = rad0 * (1 - 0.3 * age)
                    _cone(e, P, LA, p, rad, 0, 'land', add=lift * (1 - 0.75 * age) * rng.uniform(0.7, 1.1))
                else:
                    # 陸や沈み込み(ぶつかる境界)に届いたら、列はそこで終わる(古い海山は沈み込んで消えた)
                    rr = slice(max(0, pr - 2), pr + 3); cc = np.arange(pc - 2, pc + 3) % W
                    if land0[rr][:, cc].any() or (i > 0 and conv[pr, pc]): break
                    if di > 0 and i == 0: continue           # 海嶺の二本目の列は、湧き口の島を重ねて置かない
                    # 高さ: 若い所は top0、古いほど沈んで低くなる(最後は海面下2〜3km)
                    t = top0 - (top0 + rng.uniform(1800, 3000)) * age ** 0.8 + rng.normal(0, 250)
                    if kind == 'ridge' and i == 0:
                        rad = rng.uniform(3.5, 5.5) * np.pi / H  # アイスランド型: 大きめの島
                    else:
                        rad = rng.uniform(1.0, 2.6) * np.pi / H * (1 - 0.3 * age)
                    rs, cs = _cone(e, P, LA, p, rad, t, kind)
                    touched[np.ix_(rs, cs)] = True
                    if i == 0:                                 # 湧き口のまわりの広いふくらみ(深い海だけ少し浅くなる)
                        rs2 = np.arange(max(0, pr - 14), min(H, pr + 15)); cs2 = np.arange(pc - 20, pc + 21) % W
                        dd = np.arccos(np.clip(P[rs2][:, cs2] @ p, -1, 1)) * kr / 300.0
                        sub = e[np.ix_(rs2, cs2)]
                        deep = np.clip((-sub - 1500) / 1500, 0, 1) * (~land0[np.ix_(rs2, cs2)])
                        e[np.ix_(rs2, cs2)] = sub + rng.uniform(400, 900) * np.exp(-dd * dd) * deep
                        touched[np.ix_(rs2, cs2)] = True
                rep['火山の数'] += 1
    # 決まりに合わせる: 海だった所で海面より上に出たら島(2m以上)、出なければ海(-20m以下)
    sea0 = ~land0
    newland = sea0 & touched & (e > 0)
    e[newland] = np.maximum(e[newland], 2.0)
    stay = sea0 & touched & ~newland
    e[stay] = np.minimum(e[stay], -20.0)
    ctx['land'] = land0 | newland
    ctx['e'] = e
    rep['島になった火山'] = int(newland.sum())
    rep['新しい陸の画素'] = int(newland.sum())
    return rep
