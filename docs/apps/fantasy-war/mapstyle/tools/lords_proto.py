# 国の興亡の試作 第2版(項目 n-nation・12-18)。
# ユーザー(12-18 06:48〜06:53): 第1版(結束=広さで決まる)の想定は誤り。「結束は恐らく急激に変化する変数」
#  「小さなベクトルの集合体で簡単に変わり劇的に変化する」→ 下の案を「まあ動かしてみよう」(試すことの了承。仕組みは未確定)。
# 試作の作り(私の案・数字はすべて仮):
#  ・諸侯=区画(約115km)1つに1人。諸侯は「主君から見た向き」を1つ持つ(0=王と同じ向き・裏返し=背いている)。
#  ・結束=その国の諸侯の向きの足し算の長さ(人口で重み)。1=全員そろう・0=ばらばら。
#  ・毎年、諸侯の向きを動かす力は3つ: ①王に引かれる(カリスマ×賢さ。都から遠いほど弱い)
#    ②同じ国の隣の諸侯に引かれる(皆が離れると自分も離れる)③野心の揺れ(王朝が古いほど・征服が止まるほど大きい)。
#  ・背いた諸侯がつながって一塊(4区画以上)になると、新しい国として独立する(王朝の年は0から・建国者はカリスマが高い)。
#  ・代替わりでは、新しい王が弱いほど、諸侯の向きが揺さぶられる。
#  ・戦は第1版と同じ(強さ=人口×結束・馬鹿ほど見込み違い)。奪った区画の諸侯は向きが乱れている。
# 使い方: python3 -I lords_proto.py <世界フォルダ> [回数=5] [年=300]
# 出力: <世界>/lords/lords.json・lords_<回>.png(上から0・100・200・最後の年)・lords_coh.png(帝国3つの結束の推移)
import sys, os, json, time, math, numpy as np
from PIL import Image, ImageDraw
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from story_proto import load
from rise_proto import terrain, init, new_ruler, draw, dist, N_EMP, N_POW

K_NB = 0.35          # ②隣に引かれる強さ
L_CAP = 12.0         # ①王の力が都から届く距離(区画の数・約1400km で約4割)
WAR_P = 0.10         # 隣どうしで1年に攻めを考える割合
WAVE_P, WAVE_LEN = 1 / 90, 25   # 時代の波(12-18 06:59 ユーザー): 1年に始まる割合・続く年

def ruler(x, rng, y, W, founder=False):
    # 時代の波の間は、王のカリスマと賢さの広がりが大きくなる=極端なカリスマと極端な馬鹿が生まれる
    sp = 1 + 1.5 * W
    x['ch'] = float(np.clip(rng.normal(0.8 if founder else 0.6, (0.15 if founder else 0.2) * sp), 0.05, 2.0))
    x['wis'] = float(np.clip(rng.normal(0.5, 0.2 * sp), -0.5, 1.5)); x['age'] = int(rng.integers(18, 50)); x['since'] = y
    return '英雄王' if x['ch'] > 1.3 else '大暗君' if x['wis'] < 0 else ''

def run(D, seed, Y, rug, coast, snaps=()):
    rng = np.random.default_rng(seed); own, folk, nat = init(D, rng, rug, coast)
    n = len(D['r']); pop = D['pop'].astype(np.float64).copy(); nb = D['nb']
    E = np.array([(u, v) for u in range(n) for v in nb[u] if u < v], np.int64)
    th = rng.normal(0, 0.3, n)
    for k, x in enumerate(nat):                                                   # 王朝の古さ(中世の直前の大帝国は古い)
        x['dyn'] = int(rng.integers(60, 110)) if x['kind'] == '帝国' else int(rng.integers(20, 60)) if x['kind'] == '大国' else int(rng.integers(0, 30))
        idx = np.nonzero(own == k)[0]
        x['cap_r'] = int(idx[np.argmax(pop[idx])]) if len(idx) else -1; x['won'] = -99
    ev, count, pics, coh_hist = [], [], {}, []
    if 0 in snaps: pics[0] = own.copy()
    def cohesion():
        m = len(nat); w = pop
        cs = np.bincount(own, w * np.cos(th), m); sn = np.bincount(own, w * np.sin(th), m); P = np.bincount(own, w, m)
        return np.hypot(cs, sn) / np.maximum(P, 1), P
    W, wave_end = 0.0, -1
    for y in range(1, Y + 1):
        pop *= 1.004
        if y > wave_end and rng.random() < WAVE_P: wave_end = y + WAVE_LEN; ev.append([y, '時代の波', '始まり'])
        W = 1.0 if y <= wave_end else 0.0
        m = len(nat); ch = np.array([x['ch'] for x in nat]); wis = np.array([x['wis'] for x in nat])
        dyn = np.array([x['dyn'] for x in nat], float); won = np.array([x['won'] for x in nat], float)
        # ①王に引かれる
        capr = np.array([x['cap_r'] for x in nat]); cr = capr[own]
        d = np.where(cr >= 0, dist(D, np.arange(n), np.maximum(cr, 0)), 99)
        Cp, _ = cohesion()                                                         # 王の力は、ついて来る諸侯の力でもある(背く者が増えると王も弱る=一気に崩れる)
        kk = 0.30 * ch[own] * (0.5 + wis[own]) * np.exp(-d / L_CAP) * (0.2 + 0.8 * Cp[own] ** 2) * 2
        # ②隣に引かれる(同じ国の隣だけ)
        same = own[E[:, 0]] == own[E[:, 1]]; a, b = E[same, 0], E[same, 1]
        s = np.bincount(a, np.sin(th[b] - th[a]), n) + np.bincount(b, np.sin(th[a] - th[b]), n)
        c = np.bincount(a, minlength=n) + np.bincount(b, minlength=n)
        # ③野心の揺れ(王朝が古いほど大きい・征服の後10年は配る物があって小さい)
        a_ = np.minimum(dyn / 120, 1)                                              # 王朝の古さ(0〜1)
        sig = 0.08 + 0.15 * a_ + 0.9 * W * (0.5 + 0.5 * a_) - 0.05 * ((y - won) < 10)   # 揺れは平時は小さく、時代の波の時に大きい(古い王朝ほど)
        th = th - kk * np.sin(th) + K_NB * s / np.maximum(c, 1) + rng.normal(0, 1, n) * sig[own]
        th = (th + np.pi) % (2 * np.pi) - np.pi
        for k, x in enumerate(nat):                                                # 代替わり
            if not x['alive']: continue
            x['age'] += 1; x['dyn'] += 1
            if rng.random() < 0.01 + max(0, x['age'] - 40) * 0.004:
                tag = ruler(x, rng, y, W); idx = own == k
                th[idx] += rng.normal(0, 0.6 * max(0, 1 - x['ch']), idx.sum())
                if tag: ev.append([y, tag, x['name'], round(x['ch'], 2), round(x['wis'], 2)])
        C, P = cohesion(); strength = P * C
        bmask = own[E[:, 0]] != own[E[:, 1]]; pairs = {}
        for u, v in E[bmask]:
            a_, d_ = own[u], own[v]; pairs.setdefault((min(a_, d_), max(a_, d_)), []).append((u, v))
        order = list(pairs); rng.shuffle(order); fought = set()
        for (a_, d_) in order:                                                     # 戦
            for att, dfn in ((a_, d_), (d_, a_)):
                if att in fought or dfn in fought or not nat[att]['alive'] or not nat[dfn]['alive'] or rng.random() > WAR_P: continue
                true = strength[att] / max(strength[dfn], 1)
                if true * math.exp(rng.normal(0, 1.2 * max(0.05, 1 - nat[att]['wis']))) < 1.5: continue
                fought.update((att, dfn))
                win = rng.random() < strength[att] ** 2 / (strength[att] ** 2 + strength[dfn] ** 2)
                if win:
                    bord = list(dict.fromkeys([r for uv in pairs[(a_, d_)] for r in uv if own[r] == dfn]))
                    take = bord[:int(2 + 6 * min(true, 4))]; own[take] = att; pop[take] *= 0.9
                    th[take] = rng.normal(0, 0.6, len(take)); nat[att]['won'] = y
                    if not (own == dfn).any(): nat[dfn]['alive'] = False; ev.append([y, '滅亡', nat[dfn]['name'], nat[att]['name']])
                    elif nat[dfn]['cap_r'] in take:
                        idx = np.nonzero(own == dfn)[0]; nat[dfn]['cap_r'] = int(idx[np.argmax(pop[idx])])
                else:
                    nat[att]['ch'] *= 0.9
                    idx = own == att; th[idx] += rng.normal(0, 0.3, idx.sum())          # 負け戦は諸侯を揺さぶる
        reb = np.cos(th) < 0                                                       # 背いた諸侯の塊が独立
        e2 = E[reb[E[:, 0]] & reb[E[:, 1]] & (own[E[:, 0]] == own[E[:, 1]])]
        if len(e2):
            G = coo_matrix((np.ones(len(e2)), (e2[:, 0], e2[:, 1])), shape=(n, n))
            nc, lab = connected_components(G, directed=False)
            sz = np.bincount(lab[reb], minlength=nc)
            for g in np.nonzero(sz >= 4)[0]:
                r = np.nonzero((lab == g) & reb)[0]; old = own[r[0]]
                if (own == old).sum() <= len(r): continue                        # 国の全部が背いた=王の交代とみなす(下)
                nk = len(nat); own[r] = nk; th[r] = rng.normal(0, 0.2, len(r))
                nx = dict(kind='小国', reason='独立', cap=0, alive=True, name='独立国%d' % (nk + 1), born=y, parent=nat[old]['name'], dyn=0, won=-99,
                          cap_r=int(r[np.argmax(pop[r])]))
                tg = ruler(nx, rng, y, W, True); nat.append(nx)
                if tg: ev.append([y, tg, nx['name'], round(nx['ch'], 2), round(nx['wis'], 2)])
                ev.append([y, '独立', nx['name'], nat[old]['name'], int(len(r))])
        for k, x in enumerate(nat):                                                # 全体が背いた国=王朝が倒れ、新しい王朝
            if not x['alive']: continue
            idx = own == k
            if not idx.any(): x['alive'] = False; continue
            if reb[idx].mean() > 0.6:
                ev.append([y, '王朝交代', x['name'], int(x['dyn'])]); tg = ruler(x, rng, y, W, True)
                if tg: ev.append([y, tg, x['name'], round(x['ch'], 2), round(x['wis'], 2)])
                x['dyn'] = 0; th[idx] = rng.normal(0, 0.3, idx.sum())
            if x['cap_r'] < 0 or own[x['cap_r']] != k:
                ii = np.nonzero(idx)[0]; x['cap_r'] = int(ii[np.argmax(pop[ii])])
        C, P = cohesion()
        coh_hist.append([round(float(C[k]), 3) if nat[k]['alive'] else 0 for k in range(N_EMP)])
        alive = [k for k, x in enumerate(nat) if x['alive']]
        sz = np.bincount(own, minlength=len(nat))
        count.append([y, len(alive), int(sz.max()), int(sum(sz[k] for k in range(N_EMP)))])
        if y in snaps: pics[y] = own.copy()
    return dict(nat=nat, own=own, ev=ev, count=count, pics=pics, coh=coh_hist)

def chart(coh, path, Y):
    W, H = 600, 200; im = Image.new('RGB', (W, H), (250, 248, 240)); dr = ImageDraw.Draw(im)
    for k, col in enumerate([(230, 70, 60), (60, 140, 230), (220, 170, 30)]):
        pts = [(int(i * W / Y), int(H - 10 - v[k] * (H - 20))) for i, v in enumerate(coh)]
        dr.line(pts, fill=col, width=2)
    im.save(path)

def main():
    world = sys.argv[1]; R = int(sys.argv[2]) if len(sys.argv) > 2 else 5; Y = int(sys.argv[3]) if len(sys.argv) > 3 else 300
    D = load(world); rug, coast = terrain(world, D); od = os.path.join(world, 'lords'); os.makedirs(od, exist_ok=True)
    out = []
    for s in range(R):
        t = time.time(); snaps = (0, 100, 200, Y)
        S = run(D, 700 + s, Y, rug, coast, snaps); sec = round(time.time() - t, 2); nat = S['nat']
        ev = S['ev']; big = {x['name'] for x in nat[:N_EMP + N_POW]}
        def cnt(t): return sum(1 for e in ev if e[1] == t)
        m = dict(回=s, 秒=sec, 始めの国=sum(1 for x in nat if x['born'] == 0), 終わりの国=S['count'][-1][1], 戦=None, 独立=cnt('独立'), 滅亡=cnt('滅亡'),
                 王朝交代=cnt('王朝交代'), 帝国と大国の大事件=[e for e in ev if e[1] != '代替わり' and e[2] in big and (e[1] != '独立' or True)][:5] +
                 [e for e in ev if e[1] == '独立' and e[3] in big and e[4] >= 30][:40],
                 国の数の推移=[c for c in S['count'] if c[0] % 25 == 0], 帝国の結束=[c for i, c in enumerate(S['coh']) if i % 10 == 9])
        m.update(時代の波=[e[0] for e in ev if e[1] == '時代の波'], 英雄王=cnt('英雄王'), 大暗君=cnt('大暗君'),
                 英雄王と大暗君=[e for e in ev if e[1] in ('英雄王', '大暗君')][:60])
        print(json.dumps({k: m[k] for k in ('回', '秒', '始めの国', '終わりの国', '独立', '滅亡', '王朝交代', '時代の波', '英雄王', '大暗君')}, ensure_ascii=False), flush=True)
        out.append(m)
        if s < 3:
            ims = []
            for yy in sorted(S['pics']):
                draw(D, S['pics'][yy], nat, '/tmp/_l.png'); ims.append(Image.open('/tmp/_l.png').copy())
            w, h = ims[0].size; o = Image.new('RGB', (w, h * len(ims)))
            for i, im in enumerate(ims): o.paste(im, (0, h * i))
            o.save(os.path.join(od, 'lords_%d.png' % s)); chart(S['coh'], os.path.join(od, 'lords_coh_%d.png' % s), Y)
    json.dump(dict(注='試作 第2版(12-18)。数字はすべて仮。', 年=Y, 区画の数=len(D['r']), 回=out), open(os.path.join(od, 'lords.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    main()
