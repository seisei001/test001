# 隕石の衝突跡(クレーター)の部品(12-07)。数式なし・簡易で「それらしさ」を入れる
# やること: 世界ごとに 1〜5 個の衝突跡を、球の上のでたらめな場所に置き、今の地形に「足し算」で重ねる(置き換えない)。
#   大きさ: 直径 60〜350km(小さいものほど多い)。地図で見えるよう、半径は最低でも 2〜3 画素。
#   年代: 若い / 中くらい / 古い の三段。古いほど多い(地球でも古い跡は浸食と板の動きでほとんど消える)。
#     若い   = 周りより数百m 低いお椀 + 盛り上がった縁 + 大きい物は中央の峰(さらに大きい物は峰の輪) + 外へ薄れる噴出物の毛布
#     中くらい = 縁が揺らぎで途切れ、浅く、ぼやけている
#     古い   = マニクアガン型: 中央の台地を囲む輪状の溝(のちに水の層が輪の湖にする)と、かすかな低い丘の輪。周りの地形にほぼ溶け込む
#   氷河が強い所・寒い所の跡は、削られて古い姿に寄せる。
#   海に落ちた跡: 海底をほんの少し動かすだけ(地図ではほぼ見えない)。
#   陸と海は入れ替えない(陸は 2m 以上、海は -20m 以下のまま)。陸のくぼみは閉じた窪地として残し、湖は後の水の層に任せる。
# 計算は各クレーターのまわりの四角い範囲だけ。揺らぎは球の上の数本の波を重ねる安い方法(継ぎ目・極の歪みなし)。
import numpy as np
from . import common

def _waves(r, Q, feat, n=6):
    # 球の上の点の並び Q に、向きも位相もでたらめな波を数本重ねた揺らぎ(平均0・ばらつき1くらい)。feat=揺らぎの大きさ(角度)
    out = 0.0
    for _ in range(n):
        d = r.standard_normal(3); d /= np.linalg.norm(d)
        k = (1.0 / feat) * r.uniform(0.6, 1.6)
        out = out + np.cos(k * (Q @ d) + r.uniform(0, 2 * np.pi))
    return out * np.sqrt(2.0 / n)

def _smooth(a, b, x):                     # a から b にかけて 0→1 になめらかに変わる
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def apply(ctx):
    r = common.rng(ctx, 'impact')
    e = ctx['e']; land = ctx['land']; P = ctx['P']; LA = ctx['LA']; H, W = e.shape
    kpr = common.km_per_rad(ctx); kmpx = ctx['kmpx']
    glac = ctx.get('glac'); T = ctx.get('T')
    lat_rows = LA[:, 0]
    n = int(r.integers(1, 6))
    out = []
    for i in range(n):
        # 大きさ: 小さい物ほど多くなるよう偏らせる。半径は最低 2.5 画素
        # (60km では地図で 2 画素しかなく見えないので、下限は半径 2 画素=約115km にそろえる)
        dmin = max(60.0, 4.0 * kmpx)
        D = dmin * (350.0 / dmin) ** (r.random() ** 1.7)
        R = (D / 2.0) / kpr                    # 半径(角度)
        # 場所: 球の上で一様(面積どおり)
        z = r.uniform(-1, 1); lon = r.uniform(-np.pi, np.pi); lat = np.arcsin(z)
        c = np.array([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), z])
        # 年代: 古いほど多い。大きい跡ほど古い傾向(若い巨大な跡はまれ)
        pr = np.array([0.22, 0.33, 0.45]); big = (D - 60) / 290
        pr = pr * np.array([1 - 0.6 * big, 1.0, 1 + 0.5 * big]); pr /= pr.sum()
        age = int(r.choice(3, p=pr))
        # 調べる範囲: 噴出物の毛布まで(半径の 2.2 倍)。行は緯度で、列は緯度の縮みに合わせて切る
        a = 2.2 * R
        rows = np.nonzero(np.abs(lat_rows - lat) <= a + 0.01)[0]
        mlat = min(np.pi / 2, abs(lat) + a)
        if mlat > 1.45: cols = np.arange(W)
        else:
            cx = int((lon % (2 * np.pi)) / (2 * np.pi) * W)      # 列0=経度0、東へ増える
            hw = int(a / np.cos(mlat) / (2 * np.pi) * W) + 3
            cols = np.arange(cx - hw, cx + hw + 1) % W
        Q = P[np.ix_(rows, cols)]
        ang = np.arccos(np.clip(Q @ c, -1, 1)); x = ang / R          # x=中心からの距離(半径で割った値)
        # その場所の削られ具合: 氷河が強い・寒いほど古い姿へ寄せる
        sub = (x < 1.0)
        g = float(glac[np.ix_(rows, cols)][sub].mean()) if (glac is not None and sub.any()) else 0.0
        tm = float(T[np.ix_(rows, cols)][sub].mean()) if (T is not None and sub.any()) else 10.0
        if age < 2 and (g > 0.35 or tm < -8) and r.random() < 0.7: age += 1
        lnd = land[np.ix_(rows, cols)]; onland = float(lnd[sub].mean()) if sub.any() else 0.0
        # 揺らぎ: 縁の途切れ・ゆがみ(大きさは半径の3割程度)
        wob = _waves(r, Q, max(R * 0.35, 0.004))
        wob2 = _waves(r, Q, max(R * 0.15, 0.003))
        xd = x * (1 + 0.06 * wob)                                    # 輪を少しゆがめる(真円にしない)
        depth = r.uniform(350, 800) * (0.8 + 0.4 * (D / 350))
        rim = r.uniform(250, 700)
        if age == 0:                                                 # 若い: くっきり
            bowl = -depth * (1 - _smooth(0.55, 1.0, xd))             # 平らな底のお椀
            ring = rim * np.exp(-((xd - 1.0) / 0.13) ** 2)            # 盛り上がった縁
            ejec = np.where(xd > 1, rim * 0.45 * np.clip(xd, 1, None) ** -3 * (1 - _smooth(1.6, 2.2, xd)), 0)
            ejec = ejec * (1 + 0.35 * wob2)                          # 噴出物は筋状にむらがある
            cen = 0.0
            if D > 200: cen = 0.45 * rim * np.exp(-((xd - 0.45) / 0.09) ** 2)   # 峰の輪
            elif D > 90: cen = 0.8 * rim * np.exp(-(xd / 0.16) ** 2)            # 中央の峰
            d = bowl + ring + ejec + cen
            inner_flat = 0.45 * (1 - _smooth(0.7, 1.0, xd))          # 底は元の起伏を半分ならす
            f = 1.0
        elif age == 1:                                               # 中くらい: 縁が途切れ、浅い
            bowl = -0.5 * depth * (1 - _smooth(0.5, 1.05, xd))
            brk = np.clip(0.55 + 0.6 * wob, 0, 1)                     # 縁の残り具合(途切れ)
            ring = 0.6 * rim * brk * np.exp(-((xd - 1.0) / 0.18) ** 2)
            cen = 0.35 * rim * np.exp(-(xd / 0.22) ** 2) if D > 90 else 0.0
            d = bowl + ring + cen
            inner_flat = 0.25 * (1 - _smooth(0.7, 1.0, xd)); f = 0.85
        else:                                                        # 古い: 輪の溝と中央の台地(マニクアガン型)、かすかな丘の輪
            moat = -r.uniform(150, 320) * np.exp(-((xd - 0.62) / 0.11) ** 2)
            plat = r.uniform(60, 180) * (1 - _smooth(0.3, 0.5, xd))
            brk = np.clip(0.45 + 0.7 * wob, 0, 1)
            hill = r.uniform(80, 200) * brk * np.exp(-((xd - 1.05) / 0.12) ** 2)
            d = moat + plat + hill
            inner_flat = 0.0; f = 0.7
        d = d * f * (1 - _smooth(1.9, 2.2, x))                        # 範囲の端で 0 に
        eb = e[np.ix_(rows, cols)]
        if np.any(inner_flat):                                       # 衝突で底の起伏がならされる(置き換えではなく近づけるだけ)
            m = float(np.median(eb[sub])) if sub.any() else 0.0
            d = d + inner_flat * (m - eb)
        # 海の画素: ほとんど変えない(海底のかすかな跡)。陸と海は入れ替えない
        en = np.where(lnd, np.maximum(eb + d, 2.0), np.minimum(eb + 0.12 * d, -20.0))
        e[np.ix_(rows, cols)] = en
        out.append({'緯度': round(float(np.degrees(lat)), 1), '経度': round(float(np.degrees(lon)), 1),
                    '直径km': int(round(D)), '年代': ['若い', '中くらい', '古い'][age],
                    '場所': '陸' if onland > 0.6 else ('海' if onland < 0.1 else '海岸'), '陸の割合': round(onland, 2)})
    ctx['e'] = e
    return {'数': n, 'クレーター': out}
