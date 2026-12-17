# 国の興亡の試作(項目 n-nation・12-18)。決定(n-nation 12-18 ユーザー):
#  06:32 巨大帝国3つ+大国8つぐらいから始める。06:35 ほかの小さな勢力は地図から適当に出す。
#  06:37 地図から出した勢力には「意味」(成り立ちの理由)が要り、それが始まりの結束になる。
#  06:42 初期は結束の強い小さな国をばらけて置く・巨大な国ほど結束がゆるい・結束はカリスマのような1つの数・馬鹿と賢いを入れる。
# 試作の作り(私の案・数字はすべて仮):
#  ・区画=地図の4×4マス(約115km)。人口と亜人の割合は nations_proto.py の時間ゼロの値から読む(story_proto.load と同じ)。
#  ・国が持つ数は3つだけ: 結束(王のカリスマ×まとまりやすさ)・賢さ(王の)・広さ(区画の数)。
#  ・まとまりやすさ = 広いほど下がる × 中の民(札)がばらばらなほど下がる。札=始めの小国の民(成り立ちの理由つき)。
#  ・1年ごと: 人口が少し増える → 王が死ねばくじを引き直す(賢さ・カリスマはガウス)→
#    国は隣を見て、強さの比を「見込み」で測る(馬鹿ほど見込み違いが大きい)→ 勝てると思えば攻める →
#    勝ち負けは強さ+くじ。勝てば境の区画を取る。→ 結束が弱いと、いちばん大きな別の民が独立する(結束の強い小国が生まれる)。
# 使い方: python3 -I rise_proto.py <世界フォルダ> [回数=5] [年=200]
# 出力: <世界>/rise/rise.json・rise_<回>_<年>.png・rise_count.png
import sys, os, json, time, math, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from story_proto import load, B

N_EMP, N_POW = 3, 8
EMP_SIZE, POW_SIZE, SMALL_SIZE = 0.07, 0.025, 25      # 帝国・大国は全区画に対する割合、小国は区画の数
S0 = 1500                                             # 広さで結束が半分になる区画の数
REASON = {'山': 0.95, '亜人': 0.95, '港': 0.75, '平野': 0.8, '征服': 0.55, '王国': 0.75, '独立': 1.0}

def terrain(world, D):
    t = np.load(os.path.join(world, 'terrain.npz')); e = t['elev_m'].astype(np.float32); sea = t['sea']
    H, W = e.shape; h, w = H // B, W // B
    e4 = e[:h * B, :w * B].reshape(h, B, w, B); s4 = sea[:h * B, :w * B].reshape(h, B, w, B)
    rug = (e4.max((1, 3)) - e4.min((1, 3)))[D['r'], D['c']]; coast = s4.any((1, 3))[D['r'], D['c']]
    return rug, coast

def dist(D, a, b):
    dr = D['r'][a] - D['r'][b]; dc = np.abs(D['c'][a] - D['c'][b]); dc = np.minimum(dc, D['w'] - dc)
    return np.sqrt(dr * dr + (dc * np.cos(np.radians(90 - (D['r'][a] + 0.5) * 180 / D['h']))) ** 2)

def far_seeds(D, rng, n, cand, taken):
    out = []
    for _ in range(n):
        c = cand[~np.isin(cand, taken + out)]
        if not out and not taken: out.append(int(rng.choice(c))); continue
        d = np.min([dist(D, c, s) for s in taken + out], axis=0)
        out.append(int(c[np.argmax(d * (0.7 + 0.3 * rng.random(len(c))))]))
    return out

def init(D, rng, rug, coast):
    n = len(D['r']); own = -np.ones(n, np.int32); nat = []
    big = np.argsort(-D['pop'])[:n // 5]
    emp = far_seeds(D, rng, N_EMP, big, []); pw = far_seeds(D, rng, N_POW, big, emp)
    def add(kind, reason, size):
        nat.append(dict(kind=kind, reason=reason, cap=size, alive=True)); return len(nat) - 1
    seeds = [(s, add('帝国', '征服', int(EMP_SIZE * n))) for s in emp] + [(s, add('大国', '王国', int(POW_SIZE * n))) for s in pw]
    def grow(seeds):
        fr = {k: [s] for s, k in seeds}
        for s, k in seeds: own[s] = k
        cnt = {k: 1 for _, k in seeds}
        while any(fr.values()):
            for k in list(fr):
                nf = []
                for u in fr[k]:
                    for v in D['nb'][u]:
                        if own[v] < 0 and cnt[k] < nat[k]['cap']: own[v] = k; cnt[k] += 1; nf.append(v)
                fr[k] = nf
    grow(seeds)
    while (own < 0).any():                                                       # 残りに小国を地図から出す(理由つき)
        free = np.nonzero(own < 0)[0]; m = max(1, min(40, len(free) // SMALL_SIZE))
        ss = [int(x) for x in rng.choice(free, m, replace=False)]; sd = []
        for s in ss:
            if own[s] >= 0: continue
            rs = '亜人' if D['ajin'][s] > 0.5 else '山' if rug[s] > 1500 else '港' if coast[s] else '平野'
            k = add('小国', rs, SMALL_SIZE); sd.append((s, k))
        grow(sd)
    for k in range(N_EMP + N_POW, len(nat)):                                     # 小さすぎるかけらは隣へ
        idx = np.nonzero(own == k)[0]
        if 0 < len(idx) < 6:
            for u in idx:
                o = [own[v] for v in D['nb'][u] if own[v] != k]
                if o: own[u] = max(set(o), key=o.count)
    folk = own.copy()                                                             # 札=始めの国の民(帝国・大国の中は小さく分ける)
    nf = len(nat)
    for k in range(N_EMP + N_POW):
        idx = np.nonzero(own == k)[0]; m = max(2, len(idx) // 60)
        cs = idx[rng.choice(len(idx), m, replace=False)]
        d = np.stack([dist(D, idx, c) for c in cs]); folk[idx] = nf + d.argmin(0); nf += m
    for k, x in enumerate(nat):
        x.update(name=('%s%d' % (x['kind'], k + 1)) if x['kind'] != '小国' else '%sの国%d' % (x['reason'], k + 1), born=0)
        new_ruler(x, rng, 0)
    return own, folk, nat

def new_ruler(x, rng, year):
    x['ch'] = float(np.clip(rng.normal(0.6, 0.2), 0.05, 1.0)); x['wis'] = float(np.clip(rng.normal(0.5, 0.2), 0.0, 1.0))
    x['age'] = int(rng.integers(18, 50)); x['since'] = year

def cohesion(nat, own, folk, pop):
    n = len(nat); size = np.bincount(own, minlength=n).astype(float); P = np.bincount(own, pop, minlength=n)
    c = np.zeros(n); main = np.zeros(n)
    key = own.astype(np.int64) * 10000000 + folk
    u, inv = np.unique(key, return_inverse=True); fp = np.bincount(inv, pop)
    on = u // 10000000; np.maximum.at(main, on, fp)
    for k, x in enumerate(nat):
        if not x['alive'] or size[k] == 0: continue
        homo = main[k] / P[k]
        c[k] = x['ch'] * REASON[x['reason']] * (1 / (1 + size[k] / S0)) ** 0.5 * (0.7 + 0.3 * homo)
    return c, size, P

def run(D, seed, Y, rug, coast, snaps=()):
    rng = np.random.default_rng(seed); own, folk, nat = init(D, rng, rug, coast)
    pop = D['pop'].astype(np.float64).copy(); nb = D['nb']
    E = np.array([(u, v) for u in range(len(nb)) for v in nb[u] if u < v], np.int64)
    ev, count, pics = [], [], {}
    if 0 in snaps: pics[0] = own.copy()
    for y in range(1, Y + 1):
        pop *= 1.008
        for k, x in enumerate(nat):                                                # 王の死と代替わり
            if not x['alive']: continue
            x['age'] += 1
            if rng.random() < 0.01 + max(0, x['age'] - 40) * 0.004:
                old = (x['ch'], x['wis']); new_ruler(x, rng, y)
                tag = '賢王' if x['wis'] > 0.75 else '暗君' if x['wis'] < 0.25 else ''
                if tag: ev.append([y, '代替わり', x['name'], tag, round(x['ch'], 2), round(x['wis'], 2)])
        c, size, P = cohesion(nat, own, folk, pop); strength = P * c
        b = own[E[:, 0]] != own[E[:, 1]]; pairs = {}
        for u, v in E[b]:
            a, d = own[u], own[v]; pairs.setdefault((min(a, d), max(a, d)), []).append((u, v))
        order = list(pairs); rng.shuffle(order); fought = set()
        for (a, d) in order:                                                       # 戦: 見込みで攻める
            for att, dfn in ((a, d), (d, a)):
                if att in fought or dfn in fought or not nat[att]['alive'] or not nat[dfn]['alive']: continue
                if rng.random() > 0.12: continue
                true = strength[att] / max(strength[dfn], 1)
                seen = true * math.exp(rng.normal(0, 1.2 * (1 - nat[att]['wis'])))
                if seen < 1.5: continue
                fought.update((att, dfn))
                pw = strength[att] ** 2 / (strength[att] ** 2 + strength[dfn] ** 2); win = rng.random() < pw
                bord = [v if own[v] == dfn else u for u, v in pairs[(a, d)]]
                bord = list(dict.fromkeys([r for r in bord if own[r] == dfn]))
                if win:
                    take = bord[:int(2 + 6 * min(true, 4))]; own[take] = att; pop[take] *= 0.9
                    ev.append([y, '戦', nat[att]['name'], nat[dfn]['name'], '勝ち', len(take), '見込み違い' if true < 1 else ''])
                    if not (own == dfn).any(): nat[dfn]['alive'] = False; ev.append([y, '滅亡', nat[dfn]['name'], nat[att]['name']])
                else:
                    att_b = list(dict.fromkeys([u if own[u] == att else v for u, v in pairs[(a, d)] if att in (own[u], own[v])]))
                    take = att_b[:2]; own[take] = dfn; pop[take] *= 0.9
                    ev.append([y, '戦', nat[att]['name'], nat[dfn]['name'], '負け', len(take), '見込み違い' if true < 1 else ''])
                    nat[att]['ch'] *= 0.9
        c, size, P = cohesion(nat, own, folk, pop)
        for k, x in enumerate(list(nat)):                                          # 割れ: 結束が弱いと別の民が独立
            if not x['alive'] or size[k] < 8 or c[k] > 0.15 or rng.random() > 0.3: continue
            idx = np.nonzero(own == k)[0]; f, fp = np.unique(folk[idx], return_inverse=True); fpop = np.bincount(fp, pop[idx])
            if len(f) < 2: continue
            capf = f[np.argmax(fpop)]; fpop[f == capf] = 0; g = f[np.argmax(fpop)]
            nk = len(nat); r = idx[folk[idx] == g]; own[r] = nk
            nx = dict(kind='小国', reason='独立', cap=0, alive=True, name='独立国%d' % (nk + 1), born=y, parent=x['name'])
            new_ruler(nx, rng, y); nx['ch'] = float(np.clip(rng.normal(0.8, 0.15), 0.3, 1.0)); nat.append(nx)
            folk[r] = 1000000 + nk
            ev.append([y, '独立', nx['name'], x['name'], len(r), round(float(c[k]), 2)])
        alive = [k for k, x in enumerate(nat) if x['alive'] and (own == k).any()]
        for k, x in enumerate(nat):
            if x['alive'] and not (own == k).any(): x['alive'] = False
        sz = np.bincount(own, minlength=len(nat))
        count.append([y, len(alive), int(sz.max()), sum(1 for k in range(N_EMP) if nat[k]['alive'])])
        if y in snaps: pics[y] = own.copy()
    return dict(nat=nat, own=own, ev=ev, count=count, pics=pics)

def draw(D, own, nat, path):
    q = 3; im = Image.new('RGB', (D['w'] * q, D['h'] * q), (30, 60, 110)); dr = ImageDraw.Draw(im)
    rng = np.random.default_rng(7); col = rng.integers(60, 230, (len(nat) + 1, 3))
    for k in range(N_EMP): col[k] = [(230, 70, 60), (60, 160, 230), (240, 200, 50)][k]
    for k in range(len(D['r'])):
        y, x = D['r'][k] * q, D['c'][k] * q; dr.rectangle([x, y, x + q - 1, y + q - 1], fill=tuple(int(v) for v in col[own[k]]))
    im.save(path)

def main():
    world = sys.argv[1]; R = int(sys.argv[2]) if len(sys.argv) > 2 else 5; Y = int(sys.argv[3]) if len(sys.argv) > 3 else 200
    D = load(world); rug, coast = terrain(world, D); od = os.path.join(world, 'rise'); os.makedirs(od, exist_ok=True)
    out = []
    for s in range(R):
        t = time.time(); snaps = (0, 50, 100, Y)
        S = run(D, 500 + s, Y, rug, coast, snaps); sec = round(time.time() - t, 2)
        nat = S['nat']; kinds = {}
        for x in nat[:N_EMP + N_POW]: kinds[x['name']] = '残る' if x['alive'] else '滅ぶ'
        nwar = sum(1 for e in S['ev'] if e[1] == '戦'); nind = sum(1 for e in S['ev'] if e[1] == '独立'); nfall = sum(1 for e in S['ev'] if e[1] == '滅亡')
        m = dict(回=s, 秒=sec, 始めの国=len([x for x in nat if x['born'] == 0]), 終わりの国=S['count'][-1][1], 戦=nwar, 独立=nind, 滅亡=nfall,
                 暗君の戦=sum(1 for e in S['ev'] if e[1] == '戦' and e[6]), 帝国と大国のその後=kinds,
                 国の数の推移=[c for c in S['count'] if c[0] % 10 == 0], 大事件=[e for e in S['ev'] if e[1] in ('滅亡', '独立') or (e[1] == '代替わり')][:60])
        print(json.dumps({k: m[k] for k in ('回', '秒', '始めの国', '終わりの国', '戦', '独立', '滅亡', '暗君の戦')}, ensure_ascii=False), flush=True)
        out.append(m)
        if s < 2:
            for yy, o in S['pics'].items(): draw(D, o, nat, os.path.join(od, 'rise_%d_%03d.png' % (s, yy)))
    json.dump(dict(注='試作(12-18)。数字はすべて仮。', 年=Y, 区画の数=len(D['r']), 回=out), open(os.path.join(od, 'rise.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
