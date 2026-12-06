# フィヨルド(12-07)。寒い山がちな海岸で、氷河が海まで谷を削り、氷が去った後に海が入り込んだ細長い深い入江。
# 考え方(数式なし):
#  1. 河口(海へ流れ出る陸の画素)のうち、氷河が強い・寒い・近くに高い山がある所を「候補」にする。
#  2. 候補を乱数の順に見て、すでに選んだ河口から離れているものだけ採る(入江が重ならないように)。数は世界ごとに変える。
#  3. 河口から川を上流へたどる(いつも一番大きい支流=本流を選ぶ)。長さは乱数(およそ60〜300km)。
#     途中で大きな支流があれば、ときどき短い枝の入江も伸ばす(枝分かれ)。
#  4. たどった谷の画素を海にする。深さは入口が浅め(敷居)で、奥ほど深い(氷河が奥で一番削るため)。
#  5. 入江の口の沖の浅い海に、小さな島(岩礁・スケリー)をまばらに置く。陸の減り分を少し埋め合わせる。
import numpy as np
from scipy import ndimage as ndi
from . import common

def apply(ctx):
    r = common.rng(ctx, 'fjord')
    e = ctx['e']; land = ctx['land']; H, W = e.shape
    kmpx = ctx['kmpx']; lat = np.abs(np.degrees(ctx['LA']))
    A, rec, order = common.flow(ctx)

    # 世界ごとの性格(乱数): 入江の多さ・長さ・山の条件・島の多さ
    dens = r.uniform(0.25, 0.7)            # 候補のうち実際に入江にする割合
    min_relief = r.uniform(400, 900)       # 海岸の近くにこれ以上の山があること(m)
    len_lo, len_hi = r.uniform(80, 140), r.uniform(260, 450)   # 本流の入江の長さ(km)
    branch_p = r.uniform(0.25, 0.6)        # 枝分かれのしやすさ
    isle_p = r.uniform(0.15, 0.4)          # 口の沖に島を置く確からしさ
    gap_km = r.uniform(110, 220)           # 河口どうしの最小の間隔(km)。高緯度は東西の画素が細いので km で測る

    # 候補の河口: 陸で、流れ先が海の画素
    lf = land.ravel(); idx = np.nonzero(lf & (rec >= 0))[0]
    idx = idx[~lf[rec[idx]]]
    # 流れ先が「外の海」であること(内陸の湖は除く)。大きくつながった海だけを外の海とみなす
    lab, nl = ndi.label(~land); sz = np.bincount(lab.ravel()); ocean = sz > 20000; ocean[0] = False
    idx = idx[ocean[lab.ravel()[rec[idx]]]]
    # 小さな島には作らない(島を切り刻まないため)。左右のつながりは無視する簡易版
    labl, _ = ndi.label(land); szl = np.bincount(labl.ravel())
    idx = idx[szl[labl.ravel()[idx]] > 300]
    ys, xs = idx // W, idx % W
    # 近く(約4画素)の一番高い所。左右はつながっているので wrap で取る
    hi = ndi.maximum_filter(np.where(land, e, 0.0), size=9, mode=('nearest', 'wrap'))
    g = ctx['glac']; T = ctx['T']
    ok = ((g[ys, xs] > 0.35) | (T[ys, xs] < 0.0)) & (lat[ys, xs] > 38) & (lat[ys, xs] < 74) \
        & (hi[ys, xs] > min_relief) & (A.ravel()[idx] > 4000)
    idx = idx[ok]
    if idx.size == 0:
        return {'入江': 0, '枝': 0, '海にした画素': 0, '島': 0}

    # 元の海(この画素の8近傍に海があるか)。奥で別の海・湖に突き抜けないための目印
    sea0 = ~land
    nsea = ndi.binary_dilation(sea0, np.ones((3, 3), bool)).ravel()
    # 上流の画素の一覧(流れ先から逆に引けるように)
    don = np.nonzero(lf & (rec >= 0))[0]; dr = rec[don]
    srt = np.argsort(dr, kind='stable'); don = don[srt]; dr = dr[srt]
    start = np.searchsorted(dr, np.arange(H * W)); stop = np.searchsorted(dr, np.arange(H * W), 'right')
    Af = A.ravel()
    def ups(i):                            # i に流れ込む陸の画素(集水面積の大きい順)
        u = don[start[i]:stop[i]]
        return u[np.argsort(-Af[u])] if u.size else u

    taken = np.zeros((H, W), bool)         # 選んだ河口の近く(間隔を空けるため)
    cut = np.zeros(H * W, np.float64)      # 海にする画素と、その深さの目安(0..1=口→奥)
    # 大きい谷(集水面積が大きい河口)ほど先に選ばれやすくする(乱数のくじ)
    key = np.log(Af[idx]) + r.gumbel(size=idx.size) * 1.5
    sel = idx[np.argsort(-key)]
    n_f = n_b = 0; mouths = []; lens = []; stops = [0, 0, 0]; cutm = np.zeros(H * W, bool)
    def touches_far_sea(i, i0):            # i の隣の海が、入江の口から離れた別の海か
        y, x = i // W, i % W; y0, x0 = i0 // W, i0 % W
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                yy = y + dy; xx = (x + dx) % W
                if 0 <= yy < H and sea0[yy, xx] and not cutm[yy * W + xx]:
                    ddx = min(abs(xx - x0), W - abs(xx - x0))
                    if abs(yy - y0) > 1 or ddx > 1: return True
        return False
    def carve(i, steps, d0):               # i から上流へ steps 画素たどって海にする
        nonlocal n_b
        path = []
        for k in range(steps):
            if k >= 1 and nsea[i] and touches_far_sea(i, path[0]): stops[1] += 1; break   # 奥で別の海・湖に触れたら止める(島を切り離さない)
            path.append(i)
            u = ups(i)
            if u.size == 0: stops[2] += 1; break
            # 枝: 2番目の支流が十分大きければ、ときどき短い枝を伸ばす
            if u.size > 1 and k > 0 and Af[u[1]] > 0.12 * Af[u[0]] and r.random() < branch_p:
                carve(u[1], int(max(1, (steps - k) * r.uniform(0.3, 0.7))), d0 + k / max(steps, 1))
                n_b += 1
            i = u[0]
        else: stops[0] += 1
        for k, p in enumerate(path):
            cut[p] = max(cut[p], min(1.0, d0 + (k + 1) / (len(path) + 1))); cutm[p] = True
        lens.append(len(path))
    for i in sel:
        y, x = i // W, i % W
        if taken[y, x] or r.random() > dens: continue
        # 画素の東西の幅は高緯度で狭いので、長さは「画素数」に直すとき南北の幅で数える(だいたいの見た目)
        L = r.uniform(len_lo, len_hi); steps = max(2, int(round(L / kmpx)))
        carve(i, steps, 0.0); n_f += 1; mouths.append(i)
        gy = max(2, int(gap_km / kmpx)); gx = min(W // 4, max(2, int(gap_km / (kmpx * max(np.cos(np.radians(lat[y, x])), 0.1)))))
        y0, y1 = max(0, y - gy), min(H, y + gy + 1); xr = np.arange(x - gx, x + gx + 1) % W
        taken[y0:y1][:, xr] = True

    cm = cut.reshape(H, W) > 0
    # 深さ: 口は浅め(敷居)、奥ほど深い。入江ごと・画素ごとに少し揺らす
    deep = r.uniform(500, 1100)
    dep = -(150 + deep * cut.reshape(H, W) ** 0.7 * r.uniform(0.7, 1.2, (H, W)))
    e[cm] = np.minimum(dep[cm], -20.0); land[cm] = False

    # 岩礁の島: 入江の口のまわり(約2画素)の浅い海に、まばらに小さな島
    n_i = 0
    if mouths:
        mm = np.zeros((H, W), bool); mi = np.array(mouths); mm[mi // W, mi % W] = True
        near = ndi.binary_dilation(mm, np.ones((5, 5), bool)) & ~land & ~cm & (e > -400)
        # 陸に接しすぎない所(入江をふさがないように、入江の画素の隣は避ける)
        near &= ~ndi.binary_dilation(cm, np.ones((3, 3), bool))
        pick = near & (r.random((H, W)) < isle_p)
        n_i = int(pick.sum())
        e[pick] = r.uniform(5, 80, n_i); land[pick] = True

    ctx['e'] = e; ctx['land'] = land
    return {'入江': n_f, '枝': n_b, '海にした画素': int(cm.sum()), '島': n_i,
            '候補の河口': int(idx.size), '長さ画素(中央,最大)': [int(np.median(lens)) if lens else 0, max(lens, default=0)], '山の条件m': round(min_relief), '止まった理由(長さ,別の海,源流)': stops}
