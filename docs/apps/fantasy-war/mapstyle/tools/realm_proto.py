# 国の興亡の試作 第3版=根本から組み直し(項目 n-nation・12-18)。
# ユーザー(12-18 07:55):「少しずつの変更をしようとしているよ。もっとドラスチックに根本から最適になるように変えよう」。
#  前の版の誤り=単位が区画(約1万)で、背いた4区画がすぐ国になり世界が細切れになった。
# 組み直し(私の案・数字はすべて仮):
#  ・単位=領邦(公国・伯領)。地図から一度だけ約360作り、形は変えない。山(起伏の大きい所)が境になりやすい。
#  ・国=領邦の束。領邦は「主君から見た向き」を1つ持つ(0=忠実・裏返し=背く)。結束=国の領邦の向きの足し算の長さ(人口で重み)。
#  ・毎年の向き: ①王に引かれる(カリスマ×賢さ・都から領邦いくつ離れているかで弱まる・ついて来る領邦が多いほど王も強い)
#    ②同じ国の隣の領邦に引かれる ③揺れ(平時は小さく、時代の波の時に大きい・古い王朝ほど大きい)。
#  ・背いた領邦は、隣の国の王に強く引かれていればそちらへ寝返る(戦わずに国が育つ=英雄王の雪だるま)。
#    そうでなければ、つながった背いた領邦がまとまって独立する。国の大半が背けば王朝が倒れる。
#  ・戦は領邦ごと取る。強さ=人口×結束。馬鹿ほど見込み違い。
#  ・時代の波(12-18 06:59 ユーザー): 波の間は、王のカリスマと賢さの広がりが大きい=極端なカリスマと極端な馬鹿が生まれる。
#  ・初期(12-18 06:32〜06:42 ユーザー): 巨大帝国3+大国8+地図から出す結束の強い小国(1〜3領邦)。巨大な国ほど結束がゆるい(古い王朝)。
# 使い方: python3 -I realm_proto.py <世界フォルダ> [回数=5] [年=300]
# 出力: <世界>/realm/realm.json・realm_<回>.png(上から0・100・200・最後の年)・realm_coh_<回>.png・realm_cnt_<回>.png
import sys, os, json, time, math, heapq, numpy as np
from PIL import Image, ImageDraw
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import shortest_path, connected_components
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from story_proto import load, B
from rise_proto import terrain, dist

N_DUCHY = 360
N_EMP, N_POW = 3, 8
EMP_D, POW_D = 30, 10            # 帝国・大国の始めの領邦の数
K_NB = 0.35                       # ②隣に引かれる強さ
H_CAP = 5.0                       # ①王の力が届く広さ(領邦いくつ分で約4割)
WAR_P = 0.15
WAVE_P, WAVE_LEN = 1 / 90, 25
REASON = {'山': 0.95, '亜人': 0.95, '港': 0.8, '平野': 0.85}

def duchies(D, rug, coast, rng):
    n = len(D['r'])
    w = D['pop'] / D['pop'].sum(); seeds = []
    cand = rng.choice(n, 4000, replace=False, p=w)                                   # 人の多い所ほど領邦の中心になりやすい
    for c in cand:
        if len(seeds) >= N_DUCHY: break
        if not seeds or dist(D, np.array(seeds), c).min() > 3.0: seeds.append(int(c))
    lab = -np.ones(n, np.int32); best = np.full(n, np.inf); hq = []
    for k, s in enumerate(seeds): best[s] = 0; heapq.heappush(hq, (0.0, s, k))
    while True:
      if not hq:
        free = np.nonzero(lab < 0)[0]                                                # 島など届かない所は、その中に領邦を足す
        if not len(free): break
        s = int(free[np.argmax(D['pop'][free])]); seeds.append(s); best[s] = 0; heapq.heappush(hq, (0.0, s, len(seeds) - 1))
      while hq:                                                                        # 山を越えるほど遠い=山が境
          d0, u, k = heapq.heappop(hq)
          if lab[u] >= 0: continue
          lab[u] = k
          for v in D['nb'][u]:
              nd = d0 + 1 + rug[v] / 700
              if lab[v] < 0 and nd < best[v]: best[v] = nd; heapq.heappush(hq, (nd, v, k))
    m = len(seeds); pop = np.bincount(lab, D['pop'], m); aj = np.bincount(lab, D['pop'] * D['ajin'], m) / np.maximum(pop, 1)
    rg = np.bincount(lab, rug, m) / np.maximum(np.bincount(lab, minlength=m), 1); co = np.bincount(lab, coast, m) > 0
    reason = ['亜人' if aj[k] > 0.5 else '山' if rg[k] > 1200 else '港' if co[k] else '平野' for k in range(m)]
    A = set()
    for u in range(n):
        for v in D['nb'][u]:
            if lab[u] != lab[v]: A.add((min(lab[u], lab[v]), max(lab[u], lab[v])))
    A = np.array(sorted(A), np.int64)
    G = coo_matrix((np.ones(len(A)), (A[:, 0], A[:, 1])), shape=(m, m))
    hop = shortest_path(G, directed=False, unweighted=True); hop[np.isinf(hop)] = 99
    nbl = [[] for _ in range(m)]
    for a, b in A: nbl[a].append(int(b)); nbl[b].append(int(a))
    R = dict(lab=lab, pop=pop, reason=reason, A=A, hop=hop, nb=nbl, seed=np.array(seeds), m=m)
    if 'mana' in D:                                                                  # 領邦の魔力(地図の魔力の層の平均・0〜1)
        cnt_ = np.maximum(np.bincount(lab, minlength=m), 1); mn = np.bincount(lab, D['mana'], m) / cnt_
        R['mana'] = (mn - mn.min()) / max(mn.max() - mn.min(), 1e-6)
        R['pool'] = np.bincount(lab, D['pool'], m) > 0; R['vein'] = np.bincount(lab, D['vein'], m) / cnt_ > 0.3
        R['place'] = R['pool'].astype(float) + R['vein'] + R['mana']                     # 場所の魔力(0〜3): だまり・地脈・魔力の濃さ
    return R

def prep(world):
    D = load(world); rug, coast = terrain(world, D)
    mp = os.path.join(world, 'magic.npz')
    if os.path.exists(mp):
        mg = np.load(mp)['mana'].astype(np.float32); H, Wd = mg.shape; h, w = H // B, Wd // B
        D['mana'] = mg[:h * B, :w * B].reshape(h, B, w, B).mean((1, 3))[D['r'], D['c']]
        z = np.load(mp); pl = z['pools'] > 0; vn = z['veins'].any(0)
        D['pool'] = pl[:h * B, :w * B].reshape(h, B, w, B).any((1, 3))[D['r'], D['c']].astype(float)
        D['vein'] = vn[:h * B, :w * B].reshape(h, B, w, B).any((1, 3))[D['r'], D['c']].astype(float)
    return D, duchies(D, rug, coast, np.random.default_rng(1))

def ruler(x, rng, y, W, founder=False):
    sp = 1 + 1.5 * W; x['hero'] = False
    x['ch'] = float(np.clip(rng.normal(0.8 if founder else 0.6, (0.15 if founder else 0.2) * sp), 0.05, 2.0))
    x['wis'] = float(np.clip(rng.normal(0.5, 0.2 * sp), -0.5, 1.5)); x['age'] = int(rng.integers(18, 50))
    return '英雄王' if x['ch'] > 1.3 else '大暗君' if x['wis'] < 0 else ''

def init(R, rng):
    m = R['m']; own = -np.ones(m, np.int32); nat = []
    order = np.argsort(-R['pop'])
    def far(n, taken):
        out = []
        for _ in range(n):
            c = order[:m // 2]; c = c[~np.isin(c, taken + out)]
            if not taken and not out: out.append(int(c[0])); continue
            d = R['hop'][np.ix_(c, taken + out)].min(1); out.append(int(c[np.argmax(d + rng.random(len(c)))]))
        return out
    emp = far(N_EMP, []); pw = far(N_POW, emp)
    def nation(kind, cap, dyn, reason):
        x = dict(kind=kind, cap=cap, dyn=dyn, reason=reason, alive=True, born=0, won=-99, peak=0, peak_y=0)
        ruler(x, rng, 0, 0); nat.append(x); return len(nat) - 1
    tg = []
    for s in emp: tg.append((nation('帝国', s, int(rng.integers(80, 120)), '征服'), s, EMP_D))
    for s in pw: tg.append((nation('大国', s, int(rng.integers(30, 70)), '王国'), s, POW_D))
    for k, s, _ in tg: own[s] = k
    fr = {k: [s] for k, s, _ in tg}; cap = {k: c for k, _, c in tg}; cnt = {k: 1 for k, _, _ in tg}
    while any(fr.values()):
        for k in fr:
            nf = []
            for u in fr[k]:
                for v in R['nb'][u]:
                    if own[v] < 0 and cnt[k] < cap[k]: own[v] = k; cnt[k] += 1; nf.append(v)
            fr[k] = nf
    for u in rng.permutation(m):                                                     # 残りは地図から出す小国(1〜3領邦・結束が強い)
        if own[u] >= 0: continue
        k = nation('小国', int(u), int(rng.integers(0, 30)), R['reason'][u]); own[u] = k
        for v in R['nb'][u][:int(rng.integers(0, 3))]:
            if own[v] < 0: own[v] = k
    for k, x in enumerate(nat):
        x['name'] = '%s%d' % (x['kind'], k + 1) if x['kind'] != '小国' else '%sの国%d' % (x['reason'], k + 1)
    return own, nat

FLAVOR = ['武', '知', '魔', '商', '義']                                                # 人材の得意(12-18 21:32 ユーザー「人材のフレバー」)
BACKS = {'亡国の王子': ('再興', ['義', '武']), '辺境の亜人の傑物': ('生き残り', ['武']), '大魔導士の弟子': ('真理', ['魔', '知']),
         '商人の娘': ('富', ['商', '知']), '傭兵隊長': ('覇権', ['武']), '異端の僧': ('信仰', ['義', '知']), '没落貴族の庶子': ('復讐', ['知', '武'])}
def name_(rng):
    a = ['ア', 'ル', 'カ', 'セ', 'リ', 'オ', 'ヴァ', 'ディ', 'ミ', 'ラ', 'ゼ', 'ノ', 'エル', 'ガ', 'シ', 'ト', 'フェ', 'ユ']
    return ''.join(a[int(i)] for i in rng.integers(0, len(a), int(rng.integers(2, 4)))) + rng.choice(['ン', 'ス', 'ア', 'ド', 'ル', ''])
TERR = {'港': '港', '平野': '平原', '山': '峠', '亜人': 'の森'}
TACTICS = [('火計', '知', ('平野', '亜人')), ('水計', '知', ('港',)), ('伏兵', '武', ('山', '亜人')), ('夜襲', '武', None),
           ('騎馬の突撃', '武', ('平野',)), ('大魔法', '魔', None), ('離間の計', '知', None), ('籠城', '義', 'def')]
DISASTER = [('飢饉', 2, 0.85), ('疫病', 3, 0.8), ('大地震', 1, 0.85), ('大洪水', 1, 0.88), ('蝗害', 2, 0.9), ('火山の噴火', 1, 0.7)]
LOVE = ['主君の娘', '敵国の姫', '流浪の歌姫', '女剣士', '森の魔女']
TIES = ['同じ村で育った幼なじみ', '同じ百人隊で競い合った同僚', '同じ師に学んだ兄弟弟子', '主人公に父を討たれた男']
GOALS = ['再興', '生き残り', '真理', '富', '覇権', '信仰', '復讐', '天下泰平']                 # 人の向き(12-19 04:48 ユーザー「ベクトルが同じ人は集まる」)
GANG = {g: 2 * np.pi * i / len(GOALS) for i, g in enumerate(GOALS)}
TRAIT = ['冷静', '豪胆', '皮肉屋', '情に厚い', '野心家', '寡黙', '陽気', '頑固', '奇人', '慎重', '短気', '高潔']

def run(R, seed, Y, snaps=(), hero=None, pc=False):
    rng = np.random.default_rng(seed); own, nat = init(R, rng); m = R['m']; A = R['A']; hop = R['hop']
    pop = R['pop'].astype(float).copy(); th = rng.normal(0, 0.25, m)
    loyal = rng.random(m) < 0.5                                                      # 忠義は両極端(12-18 21:30 ユーザー): 孔明型(離れない)か呂布型(強い方へ移る)
    tau = rng.lognormal(0, 0.6, m)                                                   # 領邦の長の才(人材)。ほとんどは1前後、まれに大きい
    for x in nat: x['pool'] = 0.0                                                    # 王のもとに集まった人材(将軍・参謀)の才の合計
    moved = 0; ents = []
    PLACE = R.get('place', np.zeros(m)); MAGIC = 1 + 0.15 * PLACE                     # 魔法の強さ=才能8:種族3:場所2 → 場所の魔力で人材の力が最大約1.45倍
    ev, cnt, pics, coh = [], [], {}, []
    W, wave_end = 1.0, WAVE_LEN                                                     # 始まりには時代の波がすでに起きている(12-18 08:22 ユーザー)
    ev.append([0, '時代の波', '始まり'])
    # 始まりの姿(12-18 08:24 ユーザー): 2番目の帝国は実質崩壊している・戦争がすでに起きている
    i2 = own == 1; th[i2] = rng.uniform(-np.pi, np.pi, i2.sum()); nat[1]['ch'], nat[1]['wis'] = 0.3, -0.2
    ev.append([0, '実質崩壊', nat[1]['name']])
    bm0 = own[A[:, 0]] != own[A[:, 1]]; nbn = {}
    for u, v in A[bm0]: nbn.setdefault(int(own[u]), set()).add(int(own[v])); nbn.setdefault(int(own[v]), set()).add(int(own[u]))
    wars = {}                                                                         # 続いている戦: (攻め, 守り) → 終わる年
    for k in [0, 2] + list(range(N_EMP, N_EMP + N_POW)):
        nb_ = nbn.get(k, set())
        if not nb_: continue
        tgt = 1 if 1 in nb_ else min(nb_, key=lambda j: R['pop'][own == j].sum())   # 崩れた帝国が隣なら、そこを攻める
        wars[(k, tgt)] = int(rng.integers(8, 20)); ev.append([0, '戦争中', nat[k]['name'], nat[tgt]['name']])
    hk = -1
    CHARS = []
    if pc:                                                                            # 主人公(百人隊長)と名前持ちの準主人公(12-18 21:36 ユーザー)
        small_big = np.nonzero(np.isin(own, [k for k, x in enumerate(nat) if x['kind'] in ('小国', '大国')]))[0]
        def place(bg):
            if bg == '亡国の王子': c_ = np.nonzero(own == 1)[0]
            elif bg == '辺境の亜人の傑物': c_ = np.array([u for u in range(m) if R['reason'][u] == '亜人'])
            elif bg == '大魔導士の弟子': c_ = np.argsort(-PLACE)[:20]
            elif bg == '商人の娘': c_ = np.array([u for u in range(m) if R['reason'][u] == '港'])
            else: c_ = np.arange(m)
            return int(rng.choice(c_ if len(c_) else np.arange(m)))
        nn2 = (hop[small_big] <= 2).sum(1)                                            # 主人公は良い所に生まれる: まわり2領邦の数が上位2割
        good = small_big[nn2 >= np.percentile(nn2, 80)]
        CHARS.append(dict(name='主人公', bg='百人隊長', goal='天下泰平', trait='?', fav=None, rate=0.12, loc=int(rng.choice(good))))
        hl_ = CHARS[0]['loc']; cr = small_big[(hop[hl_, small_big] >= 3) & (hop[hl_, small_big] <= 6)]   # 宿命のライバル(12-19 05:25 ユーザー「ライバルがいない」)
        CHARS.append(dict(name=name_(rng), bg='宿命のライバル', goal='覇権', trait=TRAIT[int(rng.integers(len(TRAIT)))], fav=['武', '知'], rate=0.10,
                          loc=int(rng.choice(cr if len(cr) else small_big)), tie=TIES[int(rng.integers(len(TIES)))]))
        CHARS[0]['love'] = dict(kind=LOVE[int(rng.integers(len(LOVE)))], name=name_(rng), met=None, bond=0.0, wed=None, lost=None, home=None)   # 恋(12-19 05:25「恋愛要素がない」)
        for bg in rng.permutation(list(BACKS))[:5]:
            goal, fav = BACKS[bg]
            CHARS.append(dict(name=name_(rng), bg=str(bg), goal=goal, trait=TRAIT[int(rng.integers(len(TRAIT)))], fav=fav, rate=0.05, loc=place(bg)))
        for c in CHARS: c.update(band=[], king=-1, ch=0.9, born_y=None, peak=0, peak_y=0, joined=0, left=0, ang=GANG[c['goal']], eye=(0.9 if c['bg'] == '百人隊長' else 0.8 if c['bg'] == '宿命のライバル' else float(rng.uniform(0.3, 0.9))), how=dict(趙雲型=0, 孔明型=0), visits={})
    FREE = []; cnt_out = [0]                                                                         # 在野の人材(まだ主のいない人)
    PC = CHARS[0] if CHARS else None
    rel = {}                                                                          # 名前持ちどうしの関係: 宿敵か盟友
    peace, coal, coal_cd = {}, {}, [-99]                                              # 婚姻の和議・包囲網
    placenm = [name_(rng) + TERR[R['reason'][u]] for u in range(m)]                    # 戦場の地名
    if hero:                                                                          # 試し: カリスマのとても強い王を1人置く
        cand = [k for k, x in enumerate(nat) if (x['kind'] == '小国') == (hero == '小国') and x['kind'] != '帝国' and (own == k).any()]
        hk = int(rng.choice(cand)); nat[hk].update(ch=2.0, wis=1.0, age=20, hero=True); ev.append([0, '英雄を置く', nat[hk]['name']])
    hsz, hruled = [], True
    if 0 in snaps: pics[0] = own.copy()
    def cohesion():
        k_ = len(nat); C = np.hypot(np.bincount(own, pop * np.cos(th), k_), np.bincount(own, pop * np.sin(th), k_))
        P = np.bincount(own, pop, k_); return C / np.maximum(P, 1), P
    def streak(bt):
        if PC is None: return
        PC['streak'] = PC.get('streak', 0) + 1 if bt['勝ち'] else 0
    def love_risk(bt, y):                                                             # 窮地で敗れると、恋人を失うことがある
        lv = PC.get('love') if PC else None
        if lv and lv['met'] is not None and not lv['lost'] and bt['窮地'] and not bt['勝ち'] and rng.random() < 0.25:
            lv['lost'] = y; ev.append([y, '恋', '悲恋', lv['name'], '窮地で主人公をかばって倒れる'])
    def nbn_now(k_):
        b_ = (own[A[:, 0]] == k_) & (own[A[:, 1]] != k_); return set(int(v) for v in own[A[b_, 1]]) - {k_}
    def new_nation(members, y, kind, parent):
        k = len(nat); capd = int(members[np.argmax(pop[members])])
        x = dict(kind=kind, cap=capd, dyn=0, reason=R['reason'][capd], alive=True, born=y, won=-99, parent=parent, peak=0, peak_y=y,
                 name='%s%d' % ('新王国' if kind == '独立' else kind, k + 1))
        x['pool'] = 0.0; tg = ruler(x, rng, y, W, True); nat.append(x); own[members] = k; th[members] = rng.normal(0, 0.2, len(members))
        if tg: ev.append([y, tg, x['name'], round(x['ch'], 2), round(x['wis'], 2)])
        return k
    for y in range(1, Y + 1):
        pop *= 1.004
        for _ in range(rng.poisson(0.6)):                                             # 天災のサイコロ(12-19 05:25 ユーザー「天災などのサイコロ要素がない」)
            kd, rad, f = DISASTER[int(rng.integers(len(DISASTER)))]; u0 = int(rng.choice(m, p=pop / pop.sum()))
            hit = np.nonzero(hop[u0] <= rad)[0]; pop[hit] *= f; th[hit] += rng.normal(0, 0.6, len(hit))
            ks_ = sorted(set(int(k) for k in own[hit])); ev.append([y, '天災', kd, placenm[u0], [nat[k]['name'] for k in ks_], len(hit)])
        rr_ = rng.random(m) < 1 / 30; tau[rr_] = rng.lognormal(0, 0.6 * (1 + 0.8 * (y <= wave_end)), rr_.sum())   # 長の代替わりで才が変わる。波の時は孔明のような桁外れの才も出る; loyal[rr_] = rng.random(rr_.sum()) < 0.5
        # 人材の登用とカリスマの集合(12-18 08:31 ユーザー): 才のある長は、仕える王より強く引く隣の王のもとへ移る。賢い王は自国の人材を登用する
        att_k = np.array([max(x['ch'], 0) * max(0.5 + x['wis'], 0.05) for x in nat])
        alive_k = np.array([k for k, x in enumerate(nat) if x['alive']]); caps_ = np.array([nat[k]['cap'] for k in alive_k])
        if CHARS:
            # 人材は求め合う(12-19 04:48・04:49 ユーザー): 向きの同じ人は集まる。
            # 趙雲型=うろうろして主君を探す。孔明型=動かず噂になり、主君の側が求めに行く(3度訪ねられたら仕える=三顧の礼)
            pw = pop / pop.sum()
            def born(n_, ang0=None, sd=0.4):
                for _ in range(n_):
                    g = GOALS[int(rng.integers(len(GOALS)))] if ang0 is None else None
                    a_ = GANG[g] + rng.normal(0, 0.4) if ang0 is None else ang0 + rng.normal(0, sd)
                    lc = int(rng.choice(m, p=pw)); r_ = rng.random()
                    for c in CHARS:                                                   # チートは配置だけ(12-19 04:59 ユーザー): 人材の生まれる場所が名前持ちのそばに寄る
                        r_ -= c['rate'] * 1.5
                        if r_ < 0:
                            nb = np.nonzero(hop[c['loc']] <= 3)[0]; lc = int(rng.choice(nb)); break
                    FREE.append(dict(才=round(float(np.clip(rng.lognormal(0.5, 0.9), 0.5, 40)), 1), ang=float(a_), loc=lc,
                                     型='孔明型' if rng.random() < 0.5 else '趙雲型', 得意=FLAVOR[int(rng.integers(5))],
                                     性格=TRAIT[int(rng.integers(len(TRAIT)))], 年=y, 忠義=None))
            born(rng.poisson(1.5 * (1 + (y <= wave_end))))                               # 世界のあちこちに人材が生まれる(波の時は倍)
            # 小役人的な無能は優秀な人材を敵対視する(12-19 04:59 ユーザー): 賢くない王の国では、才のある長が疎まれて在野に出る
            wk = np.array([nat[k]['wis'] for k in own]); out_ = (tau > 3) & (wk < 0.3) & (rng.random(m) < 0.15)
            for u in np.nonzero(out_)[0]:
                g = GOALS[int(rng.integers(len(GOALS)))]
                FREE.append(dict(才=round(float(min(tau[u], 40)), 1), ang=float(GANG[g] + rng.normal(0, 0.4)), loc=int(u), 型='孔明型' if loyal[u] else '趙雲型',
                                 得意=FLAVOR[int(rng.integers(5))], 性格=TRAIT[int(rng.integers(len(TRAIT)))], 年=y, 忠義=None, 疎まれ=True))
                tau[u] = 1.0
            nout = int(out_.sum()); cnt_out[0] = cnt_out[0] + nout
            live = [c for c in CHARS if not c.get('dead') and (c['king'] < 0 or nat[c['king']]['alive'])]
            for c in live:                                                            # 名声: 有名な主君には人材の方から飛び込む(12-19 04:50 ユーザー)
                c['iq'] = float(np.mean([t_['才'] for t_ in c['band']])) if c['band'] else 4 * c['eye']   # 仲間の才の平均(群れの知性)
                c['fame'] = 1 + 0.03 * len(c['band']) + (0.02 * int((own == c['king']).sum()) if c['king'] >= 0 else 0)
                c['rumor'] = 0.05 * sum(t_['才'] for t_ in c['band'] if t_['得意'] == '知')   # 噂は作れる(12-19 05:01 ユーザー): 知の策士が多いほど、名声の噂を広める
                c['fame'] *= 1 + c['rumor']
            keepF = []
            for t_ in FREE:
                if y - t_['年'] > 40: continue                                        # 主に出会えず世を去る
                best, bs_, bh = None, 0.0, 99
                for c in live:
                    al = np.cos(t_['ang'] - c['ang'])
                    if al <= 0.3: continue
                    h_ = hop[t_['loc'], c['loc']]
                    al *= np.exp(-0.7 * abs(np.log(t_['才'] / c['iq'])))                  # 人材の側も人を見る: 才の近い群れに惹かれる(12-19 04:53 ユーザー)
                    if t_['型'] == '趙雲型':
                        sc = al * c['ch'] * c['fame'] / (1 + 0.15 * h_ / c['fame'])
                    else:                                                             # 孔明型: 噂の届く所(才が高いほど遠く)の主君が訪ねて来る
                        if h_ > (2 + t_['才'] * c['fame']) * c['eye']: continue                 # 人を見る目のある主君ほど、遠くの噂も聞き分ける(12-19 04:52)
                        sc = al * c['ch']
                    if sc > bs_: best, bs_, bh = c, sc, h_
                if best is None:
                    if t_['型'] == '趙雲型':
                        nb = np.nonzero(hop[t_['loc']] == 1)[0]
                        if len(nb): t_['loc'] = int(rng.choice(nb))                       # うろうろする
                    keepF.append(t_); continue
                if t_['型'] == '趙雲型':
                    if bh <= 1:
                        join = rng.random() < best['eye']                                # 人を見る目が無いと、来た人材を見抜けず帰してしまう
                    else:                                                             # 求める主君の方へ1歩進む
                        nb = np.nonzero(hop[t_['loc']] == 1)[0]; nb = nb[hop[nb, best['loc']] < bh]
                        if len(nb): t_['loc'] = int(rng.choice(nb))
                        join = False
                else:
                    key = id(t_); best['visits'][key] = best['visits'].get(key, 0) + (rng.random() < best['eye'] * (0.5 + 0.3 * bs_))
                    join = best['visits'][key] >= 3
                if join:
                    al = np.cos(t_['ang'] - best['ang'])
                    best['band'].append(dict(名=name_(rng), 才=t_['才'], 得意=t_['得意'], 性格=t_['性格'], 忠義='孔明型' if (t_['型'] == '孔明型' or rng.random() < 0.5) else '呂布型',
                                             年=y, 来方=t_['型'], 向き=round(float(al), 2)))
                    best['joined'] += 1; best['how'][t_['型']] += 1
                    if t_['才'] >= 5:                                                  # 名のある人材の加入(年代記のため)
                        ev.append([y, '仲間になる', best['name'], best['band'][-1]['名'], t_['得意'], t_['性格'], t_['型'], t_['才'], bool(t_.get('疎まれ')), best['visits'].get(id(t_), 0)])
                else: keepF.append(t_)
            FREE[:] = keepF
        for ci, c in enumerate(CHARS):
            if c.get('dead'): continue
            if c['king'] >= 0 and not nat[c['king']]['alive']:
                if ci > 1: continue
                # 国を失っても主人公とライバルは死なない: 仲間と落ちのびて、再起を図る(窮地からの再起)
                nb = np.nonzero(hop[c['loc']] <= 3)[0]; c['loc'] = int(rng.choice(nb)); c['king'] = -1
                n0 = len(c['band']); c['band'] = [t_ for t_ in c['band'] if t_['忠義'] == '孔明型' or rng.random() < 0.3]
                ev.append([y, '敗走', c['name'], nat[int(own[c['loc']])]['name'], n0, len(c['band'])]); c['fallen'] = c.get('fallen', 0) + 1
            if c['king'] < 0 and ci <= 1 and 15 + y >= 65 and rng.random() < 0.1:       # 在野のまま老いて世を去る
                c['dead'] = y; ev.append([y, '名前持ちが死ぬ', c['name'], '在野', 0, 15 + y]); continue
            if c['king'] >= 0: c.setdefault('size', []).append([y, int((own == c['king']).sum())])
            keep = []
            for t_ in c['band']:                                                      # 呂布型は、主が弱いと去る
                if t_['忠義'] == '呂布型' and rng.random() < (0.02 if c['king'] >= 0 else 0.06): c['left'] += 1; continue
                if t_.get('向き', 1) < 0.5 and rng.random() < 0.05: c['left'] += 1; continue   # 向きのずれた仲間は離れる
                keep.append(t_)
            c['band'] = keep; c['ch'] = min(1.8, 0.9 + 0.02 * len(c['band']))
            bs = sum(t_['才'] for t_ in c['band'])
            lv = c.get('love')
            if lv and not lv['wed'] and not lv['lost']:
                if lv['met'] is None and len(c['band']) >= 2:
                    lv['met'] = y; k_ = int(own[c['loc']]) if c['king'] < 0 else c['king']
                    if lv['kind'] == '主君の娘': lv['home'] = k_
                    elif lv['kind'] == '敵国の姫':
                        nbk = sorted(nbn_now(k_)); lv['home'] = int(rng.choice(nbk)) if nbk else None
                    ev.append([y, '恋', '出会う', lv['name'], lv['kind'], nat[lv['home']]['name'] if lv['home'] is not None else ''])
                elif lv['met'] is not None:
                    lv['bond'] += rng.uniform(0, 0.12)
                    h_ = lv['home']
                    if h_ is not None and lv['kind'] in ('主君の娘', '敵国の姫') and not nat[h_]['alive']:
                        lv['lost'] = y; ev.append([y, '恋', '悲恋', lv['name'], '国が滅び、行方知れずになる'])
                    elif lv['bond'] >= 1 and c['king'] >= 0 and (lv.get('sep') is None or (h_ is not None and own[nat[h_]['cap']] == c['king'])):
                        lv['wed'] = y; ev.append([y, '恋', '結ばれる', lv['name']])
                        if lv['kind'] == '敵国の姫' and h_ is not None and nat[h_]['alive']:
                            peace[(c['king'], h_)] = y + 20; ev.append([y, '婚姻の和議', nat[c['king']]['name'], nat[h_]['name']])
            if c['king'] < 0:                                                         # 旗揚げ
                k0 = int(own[c['loc']]); C0, _ = cohesion()
                if ci <= 1:
                    # 主人公の立場の結束力はバグっている(12-19 04:33 ユーザー)。仲間はそのまま仕える国の力になる。
                    # 固定の筋(12-19 04:35 ユーザー): 主人公の結束力(カリスマ×仲間)が国の結束力(主君の引く力×結束)と拮抗したら、
                    # 主君が汚名を着せて消しに来る→跳ね除ける→旗揚げ。条件はこれだけ
                    nat[k0]['pool'] = max(nat[k0]['pool'], bs)
                    ready = len(c['band']) >= 5 and c['ch'] * (0.5 + 0.02 * len(c['band'])) >= att_k[k0] * C0[k0]
                    if ready:
                        ev.append([y, '汚名を着せられる', nat[k0]['name'], c['name']]); ev.append([y, '跳ね除ける', nat[k0]['name'], c['name']])
                        lv = c.get('love')
                        if lv and lv['met'] and lv['kind'] == '主君の娘' and not lv['wed'] and not lv['lost']:
                            if rng.random() < 0.5: lv['bond'] += 0.6; ev.append([y, '恋', '父を捨ててついて来る', lv['name']])
                            else: lv['sep'] = k0; ev.append([y, '恋', '引き裂かれる', lv['name'], nat[k0]['name']])
                else:
                    ready = bs > 15 and (W or C0[k0] < 0.6)
                c.setdefault('why', {}); w_ = 'まだ' if not ready else '旗揚げ'
                c['why'][w_] = c['why'].get(w_, 0) + 1
                if ready:
                    r = np.array([u for u in np.nonzero(hop[c['loc']] <= 1)[0] if own[u] == k0 and u != nat[k0]['cap']])
                    small = (own == k0).sum() <= 3 or c['loc'] == nat[k0]['cap'] or not len(r)
                    if small:                                                         # 小さな国・都にいる時は、国ごと譲られる(乗っ取る)
                        k = k0; x = nat[k]; old = x['name']; x['name'] = '%sの国' % c['name']; x['dyn'] = 0; x['born'] = y
                        th[own == k] = rng.normal(0, 0.2, int((own == k).sum())); how = '国を譲られる'
                    elif (own == k0).sum() > len(r):
                        old = nat[k0]['name']; k = new_nation(r, y, '独立', old); x = nat[k]; x['name'] = '%sの国' % c['name']; how = '独立'
                    else: k = -1
                    if k >= 0:
                        x.update(ch=c['ch'], wis=min(1.2, 0.6 + 0.05 * sum(1 for t_ in c['band'] if t_['得意'] == '知')), age=25, pc=True, char=ci)
                        c['king'] = k; again = c['born_y'] is not None; c['born_y'] = c['born_y'] if again else y
                        x['age'] = 15 + y                                               # 主人公とライバルは0年に15歳
                        ev.append([y, '再起' if again else '旗揚げ', x['name'], old, int((own == k).sum()), len(c['band']), c['bg'], how])
                        if ci == 0 and not again:                                                   # チート級の味方(12-18 21:49 ユーザー): 旗揚げ直後に付き、主人公が強くなったら去る
                            c['mentor'] = dict(name=name_(rng), kind=str(rng.choice(['流浪の剣聖', '隠者の賢者', '竜騎士', '亡国の将軍', '謎の魔女'])), y=y)
                            ev.append([y, '味方が付く', x['name'], c['mentor']['kind'] + c['mentor']['name']])
            else:
                x = nat[c['king']]; x['ch'] = max(x['ch'], c['ch']); x['pool'] = max(x['pool'], bs); c['loc'] = x['cap']
        if CHARS:
            ks = [(ci, c['king']) for ci, c in enumerate(CHARS) if c['king'] >= 0 and nat[c['king']]['alive']]
            for a_i in range(len(ks)):                                                # 隣り合った名前持ちの国は、宿敵か盟友になる
                for b_i in range(a_i + 1, len(ks)):
                    (ci, ka), (cj, kb) = ks[a_i], ks[b_i]
                    if (ci, cj) in rel: continue
                    if (ci, cj) == (0, 1):                                              # 宿命のライバルとは、隣り合わなくても宿敵
                        rel[(0, 1)] = '宿敵'; ev.append([y, '宿敵', nat[ka]['name'], nat[kb]['name']]); continue
                    adj = ((own[A[:, 0]] == ka) & (own[A[:, 1]] == kb)) | ((own[A[:, 0]] == kb) & (own[A[:, 1]] == ka))
                    if adj.any():
                        rel[(ci, cj)] = '宿敵' if (ci, cj) == (0, 1) else '盟友' if CHARS[ci]['goal'] == CHARS[cj]['goal'] or rng.random() < 0.35 else '宿敵'
                        ev.append([y, rel[(ci, cj)], nat[ka]['name'], nat[kb]['name']])
                        if rel[(ci, cj)] == '宿敵': wars[(ka, kb)] = y + 30; wars[(kb, ka)] = y + 30
            att_k = np.array([max(x['ch'], 0) * max(0.5 + x['wis'], 0.05) for x in nat])
            alive_k = np.array([k for k, x in enumerate(nat) if x['alive']]); caps_ = np.array([nat[k]['cap'] for k in alive_k])
        for u in np.nonzero((tau > 2.0) & ~loyal)[0]:                                   # 移るのは呂布型だけ                                            # 名声は国境を越えて届く(都から8領邦まで)
            k0 = own[u]; near = alive_k[hop[u, caps_] <= 8]
            if not len(near): continue
            bk = near[np.argmax(att_k[near])]
            if bk != k0 and att_k[bk] > att_k[k0] + 0.2: nat[bk]['pool'] += tau[u]; tau[u] = 1.0; moved += 1
        for k, x in enumerate(nat):
            if x['alive']: x['pool'] = x['pool'] * 0.97 + 0.03 * max(x['wis'], 0) * tau[(own == k) & (tau > 1.5)].sum()
        if y > wave_end and rng.random() < WAVE_P: wave_end = y + WAVE_LEN; ev.append([y, '時代の波', '始まり'])
        W = 1.0 if y <= wave_end else 0.0
        # 大魔導士・巨大龍・魔導兵器(12-18 21:13 ユーザー): 時代の波(魔力の満ちる時)に、魔力の濃い領邦から生まれる
        if W:
            for kd, pr in (('大魔導士', 0.06), ('巨大龍', 0.03), ('魔導兵器', 0.03), ('浮遊島', 0.02)):
                if rng.random() < pr:
                    mw = PLACE ** 3 + 1e-3
                    if kd == '浮遊島':                                                   # だまりと地脈が重なる所だけ
                        mw = mw * (R.get('pool', np.ones(m)) & (R.get('vein', np.ones(m)) > 0))
                        if mw.sum() == 0: continue
                    loc = int(rng.choice(m, p=mw / mw.sum())); o = int(own[loc])
                    e = dict(kind=kd, loc=loc, born=y, loyal=bool(rng.random() < 0.5), owner=(None if kd == '巨大龍' else o), log=[],
                             power=float(rng.uniform(1.5, 3.0)) if kd == '大魔導士' else 2.5 if kd == '巨大龍' else 1.8 if kd == '魔導兵器' else 1.5,
                             end=y + int(rng.integers(60, 120) if kd == '大魔導士' else rng.integers(150, 300) if kd == '巨大龍' else 10 ** 6),
                             name='%s%d' % (kd, len(ents) + 1))
                    ents.append(e); ev.append([y, kd + 'が生まれる', e['name'], nat[o]['name']])
                    e['log'].append([y, '生まれる', nat[o]['name'], int((own == o).sum())])
        K = len(nat); ch = np.array([x['ch'] for x in nat]); wis = np.array([x['wis'] for x in nat])
        dyn = np.array([x['dyn'] for x in nat], float); won = np.array([x['won'] for x in nat], float)
        capv = np.array([x['cap'] for x in nat]); C, P = cohesion()
        pullK = 0.6 * np.maximum(ch, 0) * np.maximum(0.5 + wis, 0.05) * (0.2 + 0.8 * C ** 2)   # 王の引く力(ついて来る領邦が多いほど強い)
        # 人材を地方の長官(将軍)に置く: 才の合計4ごとに1人。王の力は、都か最も近い長官から届く
        dmin = np.full(m, 99.0)
        for k, x in enumerate(nat):
            if not x['alive']: continue
            idx = np.nonzero(own == k)[0]
            if not len(idx): continue
            g = [v for v in x.get('gov', []) if own[v] == k][:int(x['pool'] / 4)]
            seats = [x['cap']] + g
            while len(g) < int(x['pool'] / 4) and len(idx) > len(seats):
                dd = hop[np.ix_(idx, seats)].min(1); v = int(idx[np.argmax(dd)])
                if dd.max() < 3: break
                g.append(v); seats.append(v)
            x['gov'] = g; dmin[idx] = hop[np.ix_(idx, seats)].min(1)
        kk = pullK[own] * np.exp(-dmin / H_CAP)
        same = own[A[:, 0]] == own[A[:, 1]]; a, b = A[same, 0], A[same, 1]
        s = np.bincount(a, np.sin(th[b] - th[a]), m) + np.bincount(b, np.sin(th[a] - th[b]), m)
        c = np.bincount(a, minlength=m) + np.bincount(b, minlength=m)
        ag = np.minimum(dyn / 120, 1)
        sig = 0.06 + 0.10 * ag + 0.9 * W * (0.5 + 0.5 * ag) - 0.05 * ((y - won) < 10)
        th = th - kk * np.sin(th) + K_NB * s / np.maximum(c, 1) + rng.normal(0, 1, m) * sig[own]
        th = (th + np.pi) % (2 * np.pi) - np.pi
        for k, x in enumerate(nat):                                                  # 代替わり
            if not x['alive']: continue
            x['age'] += 1; x['dyn'] += 1
            if x.get('pc') and x['age'] < 65: continue                              # 主人公は65歳までは死なない(試作の仮)
            if rng.random() < 0.01 + max(0, x['age'] - 40) * 0.004:
                heir = False
                if x.get('pc'):                                                      # 名前持ちの王が死ぬ(年代記のため記録)
                    CHARS[x['char']]['dead'] = y; ev.append([y, '名前持ちが死ぬ', CHARS[x['char']]['name'], x['name'], int((own == k).sum()), x['age']]); x.pop('pc')
                    lv = CHARS[x['char']].get('love'); heir = bool(lv and lv['wed'])
                x['pool'] *= 0.6 if x['ch'] < 0.8 else 0.9; tg = ruler(x, rng, y, W)
                if heir: x['ch'] = max(x['ch'], 1.0); ev.append([y, '世継ぎが立つ', x['name'], round(x['ch'], 2)])
                if x['ch'] < 0.8 and x.get('gov'):                                   # 弱い後継ぎ: 長官(将軍)が自分の持ち場ごと独立する
                    idx = np.nonzero(own == k)[0]; seats = [x['cap']] + x['gov']; near = np.array(seats)[hop[np.ix_(idx, seats)].argmin(1)]
                    for g_ in x['gov']:
                        if rng.random() < 0.5:
                            r = idx[near == g_]
                            if len(r): k2 = new_nation(r, y, '独立', x['name']); ev.append([y, '将軍の独立', nat[k2]['name'], x['name'], int(len(r))])
                    x['gov'] = []
                idx = own == k; th[idx] += rng.normal(0, 0.6 * max(0, 1 - x['ch']), idx.sum())
                if tg: ev.append([y, tg, x['name'], round(x['ch'], 2), round(x['wis'], 2)])
        if PC is not None and PC['king'] >= 0 and nat[PC['king']]['alive'] and not PC.get('dead') \
                and PC.get('streak', 0) >= 6 and y - PC.get('ev_y', -99) >= 15 and rng.random() < 0.3:   # 大事件: 勝ち続ける主人公に、たまの大事件(12-19 年代記の限界)
            hk_ = PC['king']; ii = np.nonzero(own == hk_)[0]; kd = ['謀反', '暗殺未遂', '大天災', '宿敵の再起'][int(rng.integers(4))]
            if kd == '宿敵の再起' and (len(CHARS) < 2 or CHARS[1].get('dead')): kd = '謀反'
            if kd == '謀反':
                cand = [t_ for t_ in PC['band'] if t_['忠義'] == '呂布型'] or PC['band']
                if cand and len(ii) >= 6:
                    t_ = max(cand, key=lambda z: z['才']); PC['band'].remove(t_)
                    u0 = int(rng.choice([u for u in ii if u != nat[hk_]['cap']])); r = ii[np.argsort(hop[u0, ii])][:max(2, len(ii) // 3)]
                    r = np.array([u for u in r if u != nat[hk_]['cap']])
                    k2 = new_nation(r, y, '独立', nat[hk_]['name']); nat[k2]['name'] = '%sの国' % t_.get('名', '謀反人')
                    nat[k2]['ch'] = max(nat[k2]['ch'], 1.0); wars[(k2, hk_)] = y + 10
                    ev.append([y, '大事件', '謀反', t_.get('名', '?'), t_['得意'], int(len(r)), nat[k2]['name']])
            elif kd == '暗殺未遂':
                nat[hk_]['ch'] *= 0.6; th[ii] += rng.normal(0, 0.4, len(ii)); ev.append([y, '大事件', '暗殺未遂', nat[hk_]['name']])
            elif kd == '大天災':
                cp = nat[hk_]['cap']; hit = np.nonzero(hop[cp] <= 2)[0]; pop[hit] *= 0.65; th[hit] += rng.normal(0, 0.8, len(hit))
                ev.append([y, '大事件', '大天災', DISASTER[int(rng.integers(len(DISASTER)))][0], placenm[cp]])
            else:
                rv_ = CHARS[1]
                if rv_['king'] >= 0 and nat[rv_['king']]['alive']:
                    nat[rv_['king']]['ch'] = max(nat[rv_['king']]['ch'], 1.4); wars[(rv_['king'], hk_)] = y + 10; coal[rv_['king']] = y + 10
                else:
                    nb = [u for u in np.nonzero((hop[nat[hk_]['cap']] >= 2) & (hop[nat[hk_]['cap']] <= 5))[0] if own[u] != hk_]
                    if nb:
                        u0 = int(rng.choice(nb)); caps_ = set(x_['cap'] for x_ in nat if x_['alive']); cc = np.array([u for u in np.nonzero(own != hk_)[0] if u not in caps_])               # 再起は大きく: 主人公の国の3分の1ほどを、まわりの国々から切り取る
                        r = cc[np.argsort(hop[u0, cc])][:max(4, len(ii) // 3)]
                        k2 = new_nation(r, y, '独立', nat[int(own[u0])]['name']); nat[k2].update(name='%sの国' % rv_['name'], ch=1.4, pc=True, char=1, age=15 + y)
                        rv_['king'] = k2; wars[(k2, hk_)] = y + 10; coal[k2] = y + 10
                ev.append([y, '大事件', '宿敵の再起', rv_['name']])
            PC['ev_y'] = y; PC['streak'] = 0
        C, P = cohesion()
        T = np.array([x['pool'] for x in nat]) + np.bincount(own, tau * MAGIC * np.maximum(np.cos(th), 0), len(nat)) * np.array([0.3 + 0.7 * max(x['wis'], 0) for x in nat])
        att_k = np.array([max(x['ch'], 0) * max(0.5 + x['wis'], 0.05) for x in nat]); mult = np.ones(len(nat)); mmag = np.ones(len(nat))   # mmag=魔導士の分
        alive_k = np.array([k for k, x in enumerate(nat) if x['alive']]); caps_ = np.array([nat[k]['cap'] for k in alive_k])
        for e in ents:
            if y > e['end'] or e.get('gone'):
                if not e.get('gone'): e['gone'] = True; ev.append([y, e['kind'] + 'が去る', e['name']]); e['log'].append([y, '去る'])
                continue
            o = e['owner']
            if e['kind'] == '大魔導士':                                              # いちばん人を引きつける王に仕える
                here = nat[o]['cap'] if o is not None and nat[o]['alive'] else e['loc']
                near = alive_k[hop[here, caps_] <= 8]
                if len(near):
                    bk = int(near[np.argmax(att_k[near])])
                    if e['loyal'] and e.get('served') and (o is None or not nat[o]['alive']):   # 孔明型: 主の国が滅べば殉じる
                        e['gone'] = True; ev.append([y, '大魔導士が殉じる', e['name']]); e['log'].append([y, '殉じる']); continue
                    if e['loyal'] and e.get('served'): bk = o                                # 孔明型: 一度仕えたら離れない
                    if e['loyal'] and o is not None and nat[o]['alive']: e['served'] = True
                    if o is None or not nat[o]['alive'] or (bk != o and att_k[bk] > att_k[o] + 0.1):
                        if o is not None and nat[o]['alive'] and e.get('served'):           # 呂布型の離反: 残された国の諸侯が動揺する
                            ii = own == o; th[ii] += rng.normal(0, 0.4, ii.sum()); ev.append([y, '大魔導士が去る(離反)', e['name'], nat[o]['name']])
                        e['served'] = True
                        e['owner'] = o = bk; ev.append([y, '大魔導士が仕える', e['name'], nat[bk]['name']]); e['log'].append([y, '仕える', nat[bk]['name'], int((own == bk).sum())])
            elif e['kind'] == '巨大龍':
                if o is not None and (not nat[o]['alive'] or nat[o]['ch'] < 1.0):
                    e['owner'] = o = None; ev.append([y, '龍が離れる', e['name']]); e['log'].append([y, '離れる'])
                if o is None:                                                        # 巣のまわりを焼く・極端なカリスマの王だけが従えられる
                    hit = np.nonzero(hop[e['loc']] <= 2)[0]; pop[hit] *= 0.98; th[hit] += rng.normal(0, 0.3, len(hit))
                    near = [k for k in set(own[np.nonzero(hop[e['loc']] <= 3)[0]].tolist()) if nat[k]['ch'] > 1.3]
                    if near and rng.random() < 0.15:
                        e['owner'] = o = int(max(near, key=lambda k: nat[k]['ch'])); ev.append([y, '龍を従える', e['name'], nat[o]['name']])
                        e['log'].append([y, '従える', nat[o]['name'], int((own == o).sum())])
            elif e['kind'] == '魔導兵器':                                            # 魔導兵器: 置き場(都)を落とされると奪われる
                if own[e['loc']] != o:
                    o2 = int(own[e['loc']]); ev.append([y, '魔導兵器を奪う', e['name'], nat[o2]['name'], nat[o]['name']])
                    e['owner'] = o = o2; e['log'].append([y, '奪う', nat[o2]['name'], int((own == o2).sum())])
                if nat[o]['alive']: e['loc'] = nat[o]['cap']
            elif e['kind'] == '浮遊島':                                              # 陸からは落とせない。持ち主が滅べば、真下の国のものになる
                if o is None or not nat[o]['alive']:
                    o2 = int(own[e['loc']]); e['owner'] = o = o2; ev.append([y, '浮遊島を得る', e['name'], nat[o2]['name']]); e['log'].append([y, '得る', nat[o2]['name'], int((own == o2).sum())])
            if o is not None and nat[o]['alive']:
                pw = e['power'] * (MAGIC[nat[o]['cap']] if e['kind'] == '大魔導士' else 1)
                mult[o] *= pw
                if e['kind'] == '大魔導士': mmag[o] *= pw
        for c in CHARS:                                                              # 名前持ちの国: 武の人材は戦に、魔の人材は魔法に、義の人材は結束に効く
            if c['king'] < 0 or not nat[c['king']]['alive']: continue
            b_ = c['band']; kq = c['king']
            mg_ = 1 + 0.05 * sum(t_['才'] for t_ in b_ if t_['得意'] == '魔') * MAGIC[nat[kq]['cap']]
            mult[kq] *= (1 + 0.05 * sum(t_['才'] for t_ in b_ if t_['得意'] == '武')) * mg_; mmag[kq] *= mg_
            ii = own == kq; th[ii] *= max(0.5, 1 - 0.03 * sum(1 for t_ in b_ if t_['得意'] == '義'))
        if PC is not None and PC.get('mentor') and not PC['mentor'].get('gone') and PC['king'] >= 0 and nat[PC['king']]['alive']:
            sk_ = int((own == PC['king']).sum())
            if sk_ >= 40:                                                            # 主人公が強くなった(40領邦)ので去る(12-18 21:55「もう少しだけ強く」で30→40)
                PC['mentor']['gone'] = y; ev.append([y, '味方が去る', nat[PC['king']]['name'], PC['mentor']['kind'] + PC['mentor']['name'], sk_])
            else:
                mult[PC['king']] *= 2.5; th[own == PC['king']] *= 0.7                  # 戦では一騎当千・諸侯も心服する
        if PC is not None and PC['king'] >= 0 and nat[PC['king']]['alive'] and not PC.get('dead'):   # 包囲網: 急に伸びた主人公の国に、隣国が手を結ぶ(窮地)
            sz_ = dict((a_, b_) for a_, b_ in PC.get('size', [])); s0, s10 = sz_.get(y - 1, 0), sz_.get(y - 11, 0)
            if s0 >= 12 and s10 and s0 >= 1.5 * s10 and y - coal_cd[0] >= 30:
                hk_ = PC['king']; nb_ = sorted(nbn_now(hk_), key=lambda k: -P[k] * C[k])[:3]
                if len(nb_) >= 2:
                    coal_cd[0] = y
                    for k in nb_: coal[k] = y + 10; wars[(k, hk_)] = y + 10
                    ev.append([y, '包囲網', nat[hk_]['name'], [nat[k]['name'] for k in nb_]])
        strength = P * C * (1 + T / 20) * mult                                          # 強さ=人口×結束×(1+人材)×(魔導士・龍・兵器)                                                # 強さ=人口×結束×(1+人材)
        gen = {k: 1 + int(x['pool'] / 5) for k, x in enumerate(nat)}                    # 人材が多いほど、同じ年に多くの戦を起こせる(将軍)
        bm = own[A[:, 0]] != own[A[:, 1]]; pairs = {}
        for u, v in A[bm]: pairs.setdefault((min(own[u], own[v]), max(own[u], own[v])), []).append((u, v))
        order = list(pairs); rng.shuffle(order); fought = set()
        ongoing = {pq for pq, until in wars.items() if y <= until and nat[pq[0]]['alive'] and nat[pq[1]]['alive']}
        order = [pq for pq in order if (pq[0], pq[1]) in ongoing or (pq[1], pq[0]) in ongoing] + order
        for (p_, q_) in order:                                                       # 戦: 領邦ごと取る
            for att, dfn in ((p_, q_), (q_, p_)):
                if gen.get(att, 1) <= 0 or dfn in fought: continue
                ca, cb = nat[att].get('char'), nat[dfn].get('char')
                if ca is not None and cb is not None and rel.get((min(ca, cb), max(ca, cb))) == '盟友': continue
                if peace.get((att, dfn), peace.get((dfn, att), -1)) >= y: continue          # 婚姻の和議
                on = (att, dfn) in ongoing
                if not on and rng.random() > WAR_P: continue
                sa, sd = strength[att], strength[dfn]                                # 主人公のスキル(12-18 21:45 ユーザー): 相手の魔導士を無力化する
                if PC is not None and PC['king'] == att: sd = sd / mmag[dfn]
                if PC is not None and PC['king'] == dfn: sa = sa / mmag[att]
                hk_ = PC['king'] if PC is not None and not PC.get('dead') else -2
                if hk_ in (att, dfn):
                    if coal.get(att, -1) >= y and dfn == hk_: sa *= 1.6
                    if coal.get(dfn, -1) >= y and att == hk_: sd *= 1.6
                true = sa / max(sd, 1)
                if not on and true * math.exp(rng.normal(0, 1.2 * max(0.05, 1 - nat[att]['wis']))) < 1.5: continue
                gen[att] = gen.get(att, 1) - 1; fought.add(dfn)
                isl = any(e['kind'] == '浮遊島' and e['owner'] == dfn and not e.get('gone') for e in ents)
                bt = None
                if hk_ in (att, dfn):                                                 # 主人公の合戦: 地形と仲間で作戦を選ぶ(12-19 05:25「様々な作戦で相手をやっつける」)
                    me_att = att == hk_; foe = dfn if me_att else att
                    fld = pairs[(p_, q_)][0]; fld = fld[1] if own[fld[0]] == att else fld[0]; terr = R['reason'][fld]
                    s_me, s_fo = (sa, sd) if me_att else (sd, sa); odds = s_me ** 2 / (s_me ** 2 + s_fo ** 2)
                    def pick(c_, defend):                                             # 地形に合う作戦の中から、得意な仲間の才に比例して選ぶ
                        opts = []
                        for nm_, sk, need in TACTICS:
                            if need == 'def' and not defend: continue
                            if isinstance(need, tuple) and terr not in need: continue
                            for t_ in c_['band']:
                                if t_['得意'] == sk: opts.append((nm_, t_))
                        if not opts: return None
                        w_ = np.array([o_[1]['才'] for o_ in opts]); return opts[int(rng.choice(len(opts), p=w_ / w_.sum()))]
                    tc = pick(PC, not me_att); bt = dict(地=placenm[fld], 地形=terr, 相手=nat[foe]['name'], 攻め=bool(me_att), 兵力比=round(float(P[hk_] / max(P[foe], 1)), 2), 勢い比=round(float(s_me / max(s_fo, 1)), 2),
                                                          窮地=bool(odds < 0.25), 包囲網=bool(coal.get(foe, -1) >= y), 宿敵=bool(nat[foe].get('char') == 1))
                    if tc:
                        ok_ = rng.random() < min(0.85, 0.25 + 0.04 * tc[1]['才'])
                        bt.update(作戦=tc[0], 将=tc[1]['名'], 将の才=tc[1]['才'], 成否=bool(ok_))
                        if ok_:
                            fct = 3.0 if bt['窮地'] else 2.2
                            if me_att: sa *= fct
                            else: sd *= fct
                            if tc[0] == '離間の計': ii_ = own == foe; th[ii_] += rng.normal(0, 0.5, ii_.sum())
                    if bt['宿敵'] and len(CHARS) > 1:                                    # ライバルも作戦を使う
                        tr = pick(CHARS[1], me_att)
                        if tr and rng.random() < min(0.85, 0.25 + 0.04 * tr[1]['才']):
                            bt.update(敵の作戦=tr[0], 敵の将=tr[1]['名'])
                            if me_att: sd *= 2.2
                            else: sa *= 2.2
                pw_ = 1 if bt is not None else 2                                     # 主人公の合戦は勝ち目の差を緩める(12-19 年代記で勝ちすぎ)
                if rng.random() < sa ** pw_ / (sa ** pw_ + sd ** pw_) * (0.5 if isl else 1):
                    bord = list(dict.fromkeys([r for uv in pairs[(p_, q_)] for r in uv if own[r] == dfn]))
                    take = bord[:1 + int(min(true, 3)) + int(max(nat[att]['ch'], 0))]; own[take] = att; th[take] = rng.normal(0, 0.5, len(take)); pop[take] *= 0.95
                    nat[att]['won'] = y
                    ev.append([y, '戦', nat[att]['name'], nat[dfn]['name'], '勝ち', len(take), '見込み違い' if true < 1 else ''])
                    if bt is not None: bt.update(勝ち=bool(bt['攻め']), 取った=len(take) if bt['攻め'] else -len(take), 都=bool(nat[dfn]['cap'] in take)); ev.append([y, '合戦', bt]); love_risk(bt, y); streak(bt)
                    if not (own == dfn).any(): nat[dfn]['alive'] = False; ev.append([y, '滅亡', nat[dfn]['name'], nat[att]['name']])
                    elif nat[dfn]['cap'] in take:
                        ii = np.nonzero(own == dfn)[0]; nat[dfn]['cap'] = int(ii[np.argmax(pop[ii])])
                else:
                    nat[att]['ch'] *= 0.9; idx = own == att; th[idx] += rng.normal(0, 0.3, idx.sum())
                    ev.append([y, '戦', nat[att]['name'], nat[dfn]['name'], '負け', 0, '見込み違い' if true < 1 else ''])
                    if bt is not None: bt.update(勝ち=bool(not bt['攻め']), 取った=0, 都=False); ev.append([y, '合戦', bt]); love_risk(bt, y); streak(bt)
        for e in ents:                                                               # 浮遊島から、地脈に沿って離れた国も攻める
            o = e['owner']
            if e['kind'] != '浮遊島' or e.get('gone') or o is None or not nat[o]['alive'] or rng.random() > 0.3: continue
            tg_ = [k for k in set(own[np.nonzero(hop[e['loc']] <= 6)[0]].tolist()) if k != o and nat[k]['alive']]
            if not tg_: continue
            dfn = int(rng.choice(tg_)); true = strength[o] / max(strength[dfn], 1)
            if rng.random() < strength[o] ** 2 / (strength[o] ** 2 + strength[dfn] ** 2):
                ii = np.nonzero(own == dfn)[0]; take = ii[np.argsort(hop[e['loc'], ii])][:1 + int(min(true, 3))]
                own[take] = o; th[take] = rng.normal(0, 0.5, len(take)); ev.append([y, '浮遊島から攻める', nat[o]['name'], nat[dfn]['name'], len(take)])
                if not (own == dfn).any(): nat[dfn]['alive'] = False; ev.append([y, '滅亡', nat[dfn]['name'], nat[o]['name']])
                elif nat[dfn]['cap'] in take:
                    jj = np.nonzero(own == dfn)[0]; nat[dfn]['cap'] = int(jj[np.argmax(pop[jj])])
        C, P = cohesion(); K = len(nat)
        ch = np.array([x['ch'] for x in nat]); wis = np.array([x['wis'] for x in nat]); capv = np.array([x['cap'] for x in nat])
        pullK = 0.6 * np.maximum(ch, 0) * np.maximum(0.5 + wis, 0.05) * (0.2 + 0.8 * C ** 2)
        reb = np.cos(th) < 0
        for u in np.nonzero(reb)[0]:                                                 # 寝返り: 隣の国の王に強く引かれていれば
            if u == nat[own[u]]['cap']: continue
            best, bk = 0.25, -1
            for v in R['nb'][u]:
                k2 = own[v]
                if k2 == own[u] or not nat[k2]['alive']: continue
                f = pullK[k2] * math.exp(-min(hop[u, [nat[k2]['cap']] + nat[k2].get('gov', [])]) / H_CAP)
                if f > best: best, bk = f, k2
            if bk >= 0:
                old = own[u]; own[u] = bk; th[u] = rng.normal(0, 0.3); reb[u] = False
                ev.append([y, '寝返り', nat[old]['name'], nat[bk]['name']])
                if not (own == old).any(): nat[old]['alive'] = False; ev.append([y, '滅亡', nat[old]['name'], nat[bk]['name']])
        e2 = A[reb[A[:, 0]] & reb[A[:, 1]] & (own[A[:, 0]] == own[A[:, 1]])]           # 独立: つながった背いた領邦がまとまる
        G = coo_matrix((np.ones(len(e2)), (e2[:, 0], e2[:, 1])), shape=(m, m)) if len(e2) else coo_matrix((m, m))
        _, lab = connected_components(G, directed=False)
        for g in np.unique(lab[reb]):
            r = np.nonzero((lab == g) & reb)[0]; old = own[r[0]]
            if not nat[old]['alive'] or nat[old]['cap'] in r: continue
            if (own == old).sum() <= len(r) + 0: continue
            k = new_nation(r, y, '独立', nat[old]['name']); ev.append([y, '独立', nat[k]['name'], nat[old]['name'], int(len(r))])
        for k, x in enumerate(nat):                                                  # 王朝が倒れる
            if not x['alive']: continue
            idx = own == k
            if not idx.any(): x['alive'] = False; continue
            if reb[idx].mean() > 0.6 and idx.sum() > 1:
                ev.append([y, '王朝交代', x['name'], int(x['dyn'])]); x['dyn'] = 0
                tg = ruler(x, rng, y, W, True); th[idx] = rng.normal(0, 0.3, idx.sum())
                if tg: ev.append([y, tg, x['name'], round(x['ch'], 2), round(x['wis'], 2)])
            if own[x['cap']] != k:
                ii = np.nonzero(idx)[0]; x['cap'] = int(ii[np.argmax(pop[ii])])
        sz = np.bincount(own, minlength=len(nat))
        for k, x in enumerate(nat):
            if sz[k] > x['peak']: x['peak'], x['peak_y'] = int(sz[k]), y
        C, P = cohesion()
        coh.append([round(float(C[k]), 3) if nat[k]['alive'] else 0 for k in range(N_EMP)])
        cnt.append([y, int((sz > 0).sum()), int(sz.max()), W])
        if y in snaps: pics[y] = own.copy()
        for c in CHARS:
            if c['king'] >= 0:
                sk = int((own == c['king']).sum())
                if sk > c['peak']: c['peak'], c['peak_y'] = sk, y
        if hk >= 0:
            if hruled and not nat[hk].get('hero'): hruled = False; ev.append([y, '英雄が死ぬ', nat[hk]['name'], int(sz[hk])])
            hsz.append([int(sz[hk]) if nat[hk]['alive'] else 0, hruled])
    return dict(nat=nat, own=own, ev=ev, cnt=cnt, pics=pics, coh=coh, hsz=hsz, hk=hk, moved=moved, ents=ents, PC=PC, CHARS=CHARS, rel=rel, out=cnt_out[0])

def draw(D, R, own, nat, path):
    q = 3; im = Image.new('RGB', (D['w'] * q, D['h'] * q), (30, 60, 110)); dr = ImageDraw.Draw(im)
    rng = np.random.default_rng(7); col = rng.integers(70, 230, (len(nat) + 1, 3))
    for k in range(N_EMP): col[k] = [(230, 70, 60), (60, 160, 230), (240, 200, 50)][k]
    o = own[R['lab']]
    for k in range(len(D['r'])):
        y, x = D['r'][k] * q, D['c'][k] * q; cc = tuple(int(v) for v in col[o[k]])
        edge = any(R['lab'][v] != R['lab'][k] and o[v] != o[k] for v in D['nb'][k])
        dr.rectangle([x, y, x + q - 1, y + q - 1], fill=tuple(int(v * 0.55) for v in cc) if edge else cc)
    im.save(path)

def line_chart(series, cols, path, Y, top=1.0, band=None):
    Wd, Hd = 600, 200; im = Image.new('RGB', (Wd, Hd), (250, 248, 240)); dr = ImageDraw.Draw(im)
    if band:
        for i, w in enumerate(band):
            if w: dr.line([(int(i * Wd / Y), 0), (int(i * Wd / Y), Hd)], fill=(225, 225, 245))
    for s, col in zip(series, cols):
        dr.line([(int(i * Wd / Y), int(Hd - 10 - v / top * (Hd - 20))) for i, v in enumerate(s)], fill=col, width=2)
    im.save(path)

def main():
    world = sys.argv[1]; NR = int(sys.argv[2]) if len(sys.argv) > 2 else 5; Y = int(sys.argv[3]) if len(sys.argv) > 3 else 300
    t0 = time.time(); D, R = prep(world)
    tprep = round(time.time() - t0, 1); od = os.path.join(world, 'realm'); os.makedirs(od, exist_ok=True); out = []
    for s in range(NR):
        t = time.time(); S = run(R, 900 + s, Y, (0, 100, 200, Y)); sec = round(time.time() - t, 2); nat = S['nat']; ev = S['ev']
        def n_(t_): return sum(1 for e in ev if e[1] == t_)
        heroes = sorted([x for x in nat if x['peak'] >= 15], key=lambda x: -x['peak'])[:10]
        m = dict(回=s, 秒=sec, 領邦=R['m'], 始めの国=sum(1 for x in nat if x['born'] == 0), 終わりの国=S['cnt'][-1][1],
                 戦=n_('戦'), 寝返り=n_('寝返り'), 独立=n_('独立'), 滅亡=n_('滅亡'), 王朝交代=n_('王朝交代'), 英雄王=n_('英雄王'), 大暗君=n_('大暗君'),
                 時代の波=[e[0] for e in ev if e[1] == '時代の波'], 国の数の推移=[c[:3] for c in S['cnt'] if c[0] % 25 == 0],
                 大きくなった国=[dict(名前=x['name'], 生まれ=x['born'], 頂点の領邦=x['peak'], 頂点の年=x['peak_y'], 残る=x['alive']) for x in heroes],
                 年表=[e for e in ev if e[1] in ('滅亡', '王朝交代', '英雄王', '大暗君', '時代の波') or (e[1] == '独立' and e[4] >= 5)][:120])
        print(json.dumps({k: m[k] for k in ('回', '秒', '領邦', '始めの国', '終わりの国', '戦', '寝返り', '独立', '滅亡', '王朝交代', '英雄王', '大暗君', '時代の波')}, ensure_ascii=False), flush=True)
        out.append(m)
        if s < 3:
            ims = []
            for yy in sorted(S['pics']):
                draw(D, R, S['pics'][yy], nat, '/tmp/_r.png'); ims.append(Image.open('/tmp/_r.png').copy())
            w, h = ims[0].size; o = Image.new('RGB', (w, h * len(ims)))
            for i, im in enumerate(ims): o.paste(im, (0, h * i))
            o.save(os.path.join(od, 'realm_%d.png' % s))
            band = [c[3] for c in S['cnt']]
            line_chart([[v[k] for v in S['coh']] for k in range(N_EMP)], [(230, 70, 60), (60, 140, 230), (220, 170, 30)], os.path.join(od, 'realm_coh_%d.png' % s), Y, 1.0, band)
            line_chart([[c[1] for c in S['cnt']]], [(40, 40, 40)], os.path.join(od, 'realm_cnt_%d.png' % s), Y, max(c[1] for c in S['cnt']), band)
    json.dump(dict(注='試作 第3版(12-18)。数字はすべて仮。', 年=Y, 準備の秒=tprep, 回=out), open(os.path.join(od, 'realm.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
