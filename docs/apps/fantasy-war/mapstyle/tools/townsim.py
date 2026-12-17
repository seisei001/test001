# 街の形成シミュレーター 第1歩(m-townsim・詳細設計 townsim_design.html 3章)
# 決定: 仕様書 townsim_spec.html(承認 12-16 04:49)・詳細設計8章の答え(12-16 22:22「それで」)。
# 世界を作る時に一度だけ動く部分(文化圏・立地・街を置く・地図への書き込み)。ターン(4章)はまだ作らない。
# 地図データ(make_world.py)には入れない(文化圏と街はシミュレーターが持つ 12-15)。世界フォルダを読み、town/ に書き出す。
# 考え方(数式なし):
#  1 文化圏: 養える人の数を約300kmでならした山の頂を、互いに約1500km離して約20か所選び、国の原型と同じ「歩きにくさを足しながら広げる」で塗る。
#    種の場所の気候(ケッペンの区分)で、作業台の22文化から手本を選ぶ(同じ手本は3つまで)。魔力の帯「豊か」の種には異世界の3文化。
#  2 立地の点数: マスごとに理由を数えるだけ(水運が近い・要所の候補・丘か岬・食べ物が多い・地脈・人が集まる力)。魔物の巣の近くは0。
#    人が集まる力(12-16 22:22 決定・経済と街で共有する値): 経済の素の魔力の帯「大都会」(征服済みのだまり)と水運の近さから作る1枚(gather)。経済の素は変えない。
#  3 街を置く: 文化圏ごとに、町に住む人=約1割(決定)。一番大きな街の大きさを決め、順位が下がるほど小さくなる並び(中世の地球の都市の並び方)で、
#    500人以上の街の数と大きさを決める。大きい順に、立地の点数×まわりの人の多いマスへ置く(置いたマスは魅力を下げて散らす)。
#    市場町より上は交通の要(要所の候補か水運)が条件。都市より上は互いに約50km離す。マスの中の位置は種で決める。
#  4 村と集落: 残りの人(約9割)をマスごとに数える。魔物の危険が高いマスほど集落を減らして村へ寄せ、柵を付ける(決定)。
#  5 地図への書き込み: マスごとの畑の割合と街の割合(土地の種類だけ。高さは見える所だけ・ここでは書かない)。
# 人口: 人口動態がまだ無いので、経済の素の「養える人の数」を仮の人口にする(窓口 pop_now() を1か所だけにして、あとで差し替える)。
# 使い方: python3 -I townsim.py <世界フォルダ> [--culture <文化圏の番号>](--culture は3D表示に出す1つの文化圏。既定=人口の一番多い文化圏)
import sys, os, json, time, heapq, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy import ndimage as ndi
from PIL import Image
from nations_proto import reach
H, W = 700, 1400
URBAN = 0.10                                    # 町以上に住む人の割合(決定 12-15)
STAGES = [('集落', 0), ('村', 50), ('市場町', 500), ('都市', 5000), ('大都市', 20000), ('首都', 100000)]   # 決定 12-15
N_CULT, CULT_SEP_KM = 20, 1500
KOPPEN = ['Af','Am','Aw','BWh','BWk','BSh','BSk','Csa','Csb','Csc','Cwa','Cwb','Cwc','Cfa','Cfb','Cfc','Dsa','Dsb','Dsc','Dsd','Dwa','Dwb','Dwc','Dwd','Dfa','Dfb','Dfc','Dfd','ET','EF']
# 気候 → 手本にする文化の候補(parts_common.js CULTURES のキー)。決定(12-15)の例: 寒い=北欧・ロシア・アルプス/乾いた=中東・砂漠/暑く湿った=インドネシア・インド
CLIMATE_CULT = {
    'Af': ['id', 'oc', 'in'], 'Am': ['id', 'in', 'oc'], 'Aw': ['in', 'af', 'an'],
    'BWh': ['mea', 'me', 'af'], 'BWk': ['mea', 'me', 'tb'], 'BSh': ['me', 'af', 'mea'], 'BSk': ['me', 'tb', 'ru'],
    'Cs': ['gr', 'rm', 'me'], 'Cw': ['cn', 'in', 'bt'], 'Cfa': ['cn', 'jp', 'kr'], 'Cfb': ['eu', 'eub', 'alp'], 'Cfc': ['ne', 'eu', 'alp'],
    'D': ['ru', 'ne', 'kr'], 'E': ['ne', 'tb', 'ru']}
FANT = ['fant', 'dark', 'wood']
def kgroup(name):
    if name in CLIMATE_CULT: return name
    if name[:2] in ('Cs', 'Cw'): return name[:2]
    return name[0] if name[0] in 'DE' else 'Cfb'

def pop_now(ec):
    """人口の窓口(1か所だけ)。人口動態ができたら中身だけ差し替える。いまは経済の素の『養える人の数』"""
    return ec['people'].astype(np.float64)

def main(d, show=None, seed=36):
    t0 = time.time(); rng = np.random.default_rng(seed * 7919 + 11)
    ec = np.load(os.path.join(d, 'econ.npz')); tz = np.load(os.path.join(d, 'terrain.npz')); kind = np.load(os.path.join(d, 'climate', 'map.npz'))['kind']
    kop = np.load(os.path.join(d, 'climate', 'koppen.npz'))['code']; kop = np.repeat(np.repeat(kop, 2, 0), 2, 1)
    mg = np.load(os.path.join(d, 'magic.npz')); nodes = json.load(open(os.path.join(d, 'nodes.json')))['nodes']
    kmpx = float(tz['km_per_px']); el = tz['elev_m'].astype(np.float32)
    la = np.deg2rad(90 - (np.arange(H) + .5) * 180 / H); LA = la[:, None] * np.ones((1, W))
    area = (kmpx ** 2) * np.cos(LA)
    ppl = pop_now(ec); band = ec['band']; wa = ec['water_access'].astype(np.float32)
    land = (kind == 0) | (kind == 4); habit = land & (ppl > 1)
    # ---- 1 文化圏 ----
    sm = ndi.gaussian_filter(ppl, 300 / kmpx / 2, mode=['nearest', 'wrap'])
    XYZ = np.stack([np.cos(LA) * np.cos(np.deg2rad((np.arange(W) + .5) * 360 / W))[None], np.cos(LA) * np.sin(np.deg2rad((np.arange(W) + .5) * 360 / W))[None], np.sin(LA)], -1)
    seeds = []
    for f in np.argsort(sm.ravel())[::-1]:
        r, c = divmod(int(f), W)
        if not habit[r, c]: continue
        if all(np.arccos(np.clip(XYZ[s] @ XYZ[r, c], -1, 1)) * 6371 > CULT_SEP_KM for s in seeds): seeds.append((r, c))   # 2点の間だけ測る
        if len(seeds) >= N_CULT: break
    slope = np.maximum(np.abs(np.roll(el, 1, 0) - el), np.abs(np.roll(el, 1, 1) - el) / np.maximum(np.cos(LA), 0.05)) / kmpx
    bio = np.array(Image.open(os.path.join(d, 'climate', 'world-data.png')))[..., 1]
    desert = np.isin(bio, (1, 2)); ice = kind == 5
    cost = 1 + np.clip(slope / 15, 0, 6) + 4 * (el > 2500) + 2 * (kind == 4) + 3 * desert + 6 * ice   # 山脈・大河・砂漠・氷で止まる。海は越えない
    cost = np.where(land, cost, 0).astype(np.float64)
    dxkm = np.maximum(kmpx * np.cos(la), kmpx * 0.05)
    O, _ = reach(cost, np.array([s[0] for s in seeds]), np.array([s[1] for s in seeds]), np.arange(len(seeds), dtype=np.int32), np.full(len(seeds), 1e9), dxkm, kmpx)
    # 島など届かなかった陸: 一番近い文化圏
    miss = land & (O < 0)
    if miss.any():
        _, (ir, ic) = ndi.distance_transform_edt(O < 0, return_indices=True); O = np.where(miss, O[ir, ic], O)
    O[~land] = -1
    used = {}; cults = []
    for k, (r, c) in enumerate(seeds):
        g = kgroup(KOPPEN[kop[r, c]]) if kop[r, c] >= 0 else 'E'
        cand = FANT if band[r, c] == 2 else CLIMATE_CULT[g]
        key = next((x for x in cand if used.get(x, 0) < 3), cand[0]); used[key] = used.get(key, 0) + 1
        m = O == k
        cults.append(dict(id=k, 名前='文化圏%d' % (k + 1), 手本=key, 気候=KOPPEN[kop[r, c]] if kop[r, c] >= 0 else '?', 種=dict(row=int(r), col=int(c)),
                          人口=int(ppl[m].sum()), 面積km2=int(area[m].sum())))
    # 混ざる帯: 境目から約100km
    edge = np.zeros((H, W), bool)
    for a in (0, 1):
        for s in (1, -1):
            nb = np.roll(O, s, a); edge |= (O >= 0) & (nb >= 0) & (nb != O)
    mix = np.clip(1 - ndi.distance_transform_edt(~edge) * kmpx / 100, 0, 1) * 0.5
    # ---- 2 立地の点数 ----
    near = lambda m, km: ndi.distance_transform_edt(~m) * kmpx <= km
    hub = np.zeros((H, W), bool)
    for n_ in nodes:
        if n_['kind'] in ('河口', '合流', '渡り場', '港'): hub[n_['row'], n_['col']] = True
    hubn = near(hub, kmpx * 0.8)
    hill = (el > ndi.uniform_filter(el, 5) + 60) & land
    cape = land & (ndi.uniform_filter((kind == 1).astype(np.float32), 5) > 0.55)
    food = ec['food_year'].astype(np.float32); rich = food > np.percentile(food[habit], 60)
    vein = mg['veins'].any(0); nest = band == 3
    near_v = near(vein, kmpx * 0.8)
    gather = np.clip(0.6 * wa + 1.0 * near(band == 4, kmpx), 0, 1.6).astype(np.float32)   # 人が集まる力(経済と街で共有する値・12-16 22:22)
    score = (wa >= 0.5).astype(np.float32) + hubn + hill + cape + rich + near_v + (band == 4)
    score = np.where(habit & ~near(nest, 60), score, 0).astype(np.float32)
    # ---- 3 街を置く ----
    attract = ndi.uniform_filter(ppl, 3) * (1 + 0.6 * score) * (1 + gather)
    attract = np.where(habit & (score > 0), attract, 0)
    towns = []; town_pop = np.zeros((H, W)); city_cells = np.zeros((H, W), bool)
    cap_mt = np.maximum(1, np.floor(area / 150)).astype(int); n_in = np.zeros((H, W), int)
    for k, cu in enumerate(cults):
        m = (O == k) & (attract > 0)
        if not m.any(): continue
        P = ppl[O == k].sum(); U = URBAN * P
        s1 = float(np.clip(P * 0.004, 8000, 150000)) * float(rng.uniform(0.8, 1.2))    # 一番大きな街
        lo_, hi_ = 0.3, 1.5                                                              # 並びの傾きを、町の人口の合計が約1割になるよう合わせる
        for _ in range(40):
            q = (lo_ + hi_) / 2; n = int(min((s1 / 500) ** (1 / q), 200000)); tot = (s1 * np.arange(1, n + 1) ** -q).sum()
            lo_, hi_ = (q, hi_) if tot > U else (lo_, q)
        sizes = s1 * np.arange(1, n + 1) ** -q
        sizes = sizes * np.exp(rng.normal(0, 0.12, n)); sizes = np.sort(sizes[sizes >= 500])[::-1]
        A = np.where(m, attract, 0); ok_hub = m & ((wa >= 0.3) | hubn)
        idx = np.flatnonzero(ok_hub.ravel()); Av = A.ravel()
        # 一番よい場所から順に置く。置いた場所の魅力は下げて列に戻す(全部を毎回比べない・軽い)
        noise = 1 + 0.15 * rng.gumbel(size=len(idx))
        heap = [(-float(Av[f] * nz), int(f), float(nz)) for f, nz in zip(idx, noise) if Av[f] > 0]; heapq.heapify(heap)
        for s in sizes:
            big = s >= 5000; skipped = []; got = None
            while heap:
                it = heapq.heappop(heap); f = it[1]; r, c = divmod(f, W)
                if n_in[r, c] >= cap_mt[r, c]: continue                      # 満杯のマスは二度と使わない
                if big and city_cells[r, c]: skipped.append(it); continue     # 都市以上は50km空ける(小さな街には使える)
                got = it; break
            for it in skipped: heapq.heappush(heap, it)
            if got is None: break
            _, f, nz = got; r, c = divmod(f, W)
            st = max(i for i, (_, lim) in enumerate(STAGES) if s >= lim)
            castle = (st >= 4) or (hill[r, c] and rng.random() < 0.5) or (st == 3 and rng.random() < 0.4)
            # 歴史の筋書き(詳細設計 5-1・案): 立地の型から選ぶ
            story = 'river' if (hubn[r, c] or wa[r, c] >= 0.6) else 'hill' if hill[r, c] else 'castle' if castle and st >= 3 else ('planned' if rng.random() < 0.08 else 'cross')
            towns.append(dict(id=len(towns), 文化圏=k, 段階=st, 人口=int(s), row=r, col=c,
                              x=round(c + rng.random(), 3), y=round(r + rng.random(), 3), 城=bool(castle), 城壁=bool(st >= 3), 筋書き=story, 種=int(rng.integers(1, 2 ** 31))))
            town_pop[r, c] += s; n_in[r, c] += 1; Av[f] *= 0.45 if not big else 0.25
            heapq.heappush(heap, (-float(Av[f] * nz), f, nz))
            if big:
                rr = int(np.ceil(50 / kmpx)); city_cells[max(r - rr, 0):r + rr + 1, max(c - rr, 0):c + rr + 1] = True
    # ---- 4 村と集落 ----
    rural = np.clip(ppl - town_pop, 0.3 * ppl, None) * habit
    danger = np.clip(1 - ndi.distance_transform_edt(~nest) * kmpx / 400, 0, 1) + np.clip((ec['mana'].astype(np.float32) - 0.6) * 2, 0, 1) * 0.5
    danger = np.clip(danger, 0, 1)
    hamlet_share = 0.25 * (1 - danger)                                                   # 危険なほど集落が減り村へ寄る(決定 12-15)
    villages = np.round(rural * (1 - hamlet_share) / 220).astype(np.int32)
    hamlets = np.round(rural * hamlet_share / 25).astype(np.int32)
    fence = danger > 0.4
    # ---- 街の必須メンバー: 経済と軍(詳細設計 0-1・12-17 ユーザー決定「街の大きさ・人口・経済・軍など最も基礎的な必須情報」) 案・数値は試験で直す ----
    for t in towns:
        r, c = t['row'], t['col']; dg = float(danger[r, c]); st = t['段階']
        t['富'] = round(float(np.clip(0.3 + 0.35 * gather[r, c] / 1.6 + 0.2 * rich[r, c] + 0.15 * hubn[r, c] + 0.1 * near_v[r, c], 0, 1)), 2)
        t['産業'] = 'trade' if (hubn[r, c] or wa[r, c] >= 0.6) else 'mining' if near_v[r, c] else 'magic' if band[r, c] == 4 else 'farming' if rich[r, c] else 'craft'
        t['守備兵'] = int(t['人口'] * (0.01 + 0.03 * dg) * (1.5 if t['城'] else 1))
        t['守りの段'] = int(min(3, (st >= 3) + (st >= 4) + (dg > 0.4 or t['城'])))   # 0=無し 1=土塁と柵 2=城壁 3=城壁と堀と石垣
        t['危険'] = round(dg, 2)
        t['創建の年'] = -int((100 + 140 * st) * rng.uniform(0.6, 1.4))                # いまから何年前か(大きな街ほど古い)
    # ---- 街のクラス(段階×文化の手本×付属) ----
    classes = {};
    def cls(st, key, castle, wall, fen):
        k_ = (st, key, castle, wall, fen)
        if k_ not in classes: classes[k_] = dict(id=len(classes), 段階=STAGES[st][0], 手本=key, 城=castle, 城壁=wall, 柵=fen,
                                                 寿命年=[60, 80, 120, 200, 300, 500][st])   # 親の寿命の目安(案・試験で直す)
        return classes[k_]['id']
    for t in towns: t['クラス'] = cls(t['段階'], cults[t['文化圏']]['手本'], t['城'], t['城壁'], False)
    # ---- 5 地図への書き込み(土地の種類の割合だけ) ----
    feedkm = np.maximum(food * ec['usable'].astype(np.float32), 0.5)
    farm = np.clip(ppl * 0.25 / feedkm / np.maximum(area, 1), 0, 0.9) * habit
    townf = np.clip(town_pop / 12000 / np.maximum(area, 1), 0, 0.5)
    os.makedirs(os.path.join(d, 'town'), exist_ok=True); od = os.path.join(d, 'town')
    np.savez_compressed(os.path.join(od, 'cultures.npz'), owner=O.astype(np.int8), mix=mix.astype(np.float16))
    np.savez_compressed(os.path.join(od, 'settle.npz'), villages=villages, hamlets=hamlets, rural=rural.astype(np.float32), fence=fence, danger=danger.astype(np.float16), score=score.astype(np.int8))
    np.savez_compressed(os.path.join(od, 'landuse.npz'), farm=farm.astype(np.float16), town=townf.astype(np.float16), gather=gather.astype(np.float16),
                        note='街の形成(m-townsim 第1歩)が書く土地の種類の割合(畑・街)と、人が集まる力 gather(経済と共有する値 12-16)。高さは書かない(見える所だけ)')
    json.dump(dict(文化圏=cults, クラス=list(classes.values())), open(os.path.join(od, 'cultures.json'), 'w'), ensure_ascii=False, indent=0)
    json.dump(dict(note='市場町より上の街(場所・クラス・人口・種)。x,y=地図の画素(小数)', 街=towns), open(os.path.join(od, 'towns.json'), 'w'), ensure_ascii=False)
    # ---- 要約(実測) ----
    totp = ppl[habit].sum(); urb = sum(t['人口'] for t in towns)
    cnt = {STAGES[i][0]: sum(1 for t in towns if t['段階'] == i) for i in range(2, 6)}
    mk = np.array([[t['y'], t['x']] for t in towns if t['段階'] == 2])
    gap = None
    if len(mk) > 50:
        from scipy.spatial import cKDTree
        def to3(a):
            lat = np.deg2rad(90 - a[:, 0] * 180 / H); lon = np.deg2rad(a[:, 1] * 360 / W)
            return np.stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)], -1) * 6371
        tr = cKDTree(to3(mk)); dd, _ = tr.query(to3(mk), 2); gap = [round(float(np.percentile(dd[:, 1], p)), 1) for p in (25, 50, 75)]
    summ = {'総人口(億)': round(totp / 1e8, 2), '町以上に住む割合': round(urb / totp, 3), '段階ごとの街の数': cnt, '村の数': int(villages.sum()), '集落の数': int(hamlets.sum()),
            '市場町の隣の市場町までkm(25/50/75%)': gap, '文化圏の数': len(cults), '街のクラスの数': len(classes), '秒': round(time.time() - t0, 1)}
    if show is None: show = int(np.argmax([c['人口'] for c in cults]))
    summ['見せる文化圏'] = dict(番号=show, 手本=cults[show]['手本'], 気候=cults[show]['気候'], 人口=cults[show]['人口'], 街=sum(1 for t in towns if t['文化圏'] == show))
    json.dump(summ, open(os.path.join(od, 'summary.json'), 'w'), ensure_ascii=False, indent=1)
    near = [dict(id=t['id'], 段階=t['段階'], 人口=t['人口'], x=t['x'], y=t['y'], 城=t['城'], 筋書き=t['筋書き'], 種=t['種'], 富=t['富'], 産業=t['産業'], 守備兵=t['守備兵'], 守りの段=t['守りの段'], 危険=t['危険'], 創建の年=t['創建の年']) for t in towns if t['文化圏'] == show and t['段階'] >= 3]
    near.sort(key=lambda t: -t['人口'])
    # ---- 範囲(詳細設計 0-5・12-17 08:06 ユーザー決定「作る単位を範囲に」): 見せる街を真ん中にした1マス四方の中の街・村・集落 ----
    # 街の位置は真ん中の街からの m。村・集落の数と人口・柵・危険は真ん中の街のマス(settle)。範囲の中の置き方は見る側(town_classes.js の Range)が決める。
    def rng_of(t):
        x0, y0 = t['x'], t['y']; lat = np.deg2rad(90 - y0 * 180 / H); kx = kmpx * max(np.cos(lat), 0.05); half = kmpx / 2
        r, c = int(y0), int(x0); ts = []
        for u in towns:
            dx, dz = (u['x'] - x0) * kx, (u['y'] - y0) * kmpx
            if abs(dx) < half and abs(dz) < half:
                ts.append(dict(id=u['id'], dx=round(dx * 1000), dz=round(dz * 1000), 段階=u['段階'], 人口=u['人口'], 城=u['城'], 筋書き=u['筋書き'], 種=u['種'], 富=u['富'], 産業=u['産業'], 守備兵=u['守備兵'], 守りの段=u['守りの段'], 危険=u['危険']))
        nv, nh = int(villages[r, c]), int(hamlets[r, c]); rp = float(rural[r, c]); hs = float(hamlet_share[r, c])
        return dict(辺m=round(kmpx * 1000), 街=ts, 村=nv, 集落=nh, 村の人口=round(rp * (1 - hs)), 集落の人口=round(rp * hs), 柵=bool(fence[r, c]), 危険=round(float(danger[r, c]), 2))
    for t in near[:40]: t['範囲'] = rng_of(t)
    # ---- 地面のマス(項目 n-ground・12-17 17:52 ユーザー「まず親の動的メンバクラスを作ろう」): 見せる街のマスと、そのまわり(5×5マス)の世界のデータ ----
    # 3D表示の ground.js の World が読む。行の順=北から、列の順=西から。経度は東西でつながる。
    wt = np.load(os.path.join(d, 'climate', 'water.npz')); ft = wt['flow_to']; qy = np.zeros(H * W, np.float32); qy[wt['river_idx']] = wt['river_q_year']
    def ground_of(t, n=5):
        r0, c0 = int(t['y']) - n // 2, int(t['x']) - n // 2
        rr = np.clip(np.arange(r0, r0 + n), 0, H - 1)[:, None]; cc = (np.arange(c0, c0 + n) % W)[None, :]
        down = []
        for r, c in zip(np.broadcast_to(rr, (n, n)).ravel(), np.broadcast_to(cc, (n, n)).ravel()):
            f = int(ft[r, c])
            if f < 0: down.append(-1); continue
            dr, dc = f // W - r, (f % W - c + W // 2) % W - W // 2
            down.append(int((dr + 1) * 3 + (dc + 1)) if abs(dr) <= 1 and abs(dc) <= 1 else -1)   # 0..8(4=自分)。下流の隣のマス
        g = lambda a, k=1: [round(float(v) * k, 3) for v in a[rr, cc].ravel()]
        return dict(行=int(r0), 列=int(c0), n=n, 辺km=round(kmpx, 3),
                    高さ=[int(v) for v in el[rr, cc].ravel()], 種類=[int(v) for v in kind[rr, cc].ravel()], 下流=down,
                    流量=[round(float(qy[r * W + c]), 2) for r, c in zip(np.broadcast_to(rr, (n, n)).ravel(), np.broadcast_to(cc, (n, n)).ravel())],
                    気候=[int(v) for v in kop[rr, cc].ravel()], 畑=g(farm), 街=g(townf), 文化圏=[int(v) for v in O[rr, cc].ravel()],
                    村=[int(v) for v in villages[rr, cc].ravel()], 集落=[int(v) for v in hamlets[rr, cc].ravel()], 農村人口=g(rural),
                    柵=[int(v) for v in fence[rr, cc].ravel()], 危険=g(danger), 魔力=g(ec['mana'].astype(np.float32)))
    for t in near[:40]: t['地面'] = ground_of(t)
    json.dump(dict(文化圏=show, 手本=cults[show]['手本'], 気候=cults[show]['気候'], 街=near[:40]), open(os.path.join(od, 'near_towns.json'), 'w'), ensure_ascii=False)
    return summ, O, towns, cults, farm, townf, show

if __name__ == '__main__':
    a = sys.argv[1:]; show = int(a[a.index('--culture') + 1]) if '--culture' in a else None
    s = main(a[0], show)[0]; print(json.dumps(s, ensure_ascii=False))
