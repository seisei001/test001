# 世界の筋の試作(項目 n-story・12-17)。決定(b-run 12-17 22:14〜22:31 ユーザー):
#  人は因子ごとにベクトルを持つ・長さ=カリスマ・同じ向きが集まり集団はベクトルの足し算・違う向きの集団と戦う・ベクトルは影響で変わる(心変わり)・
#  ふつうの人はガウスでよく作り込みは特別な人だけ・シミュレーターは先に回して出てきた英雄を今に戻してデータ化する・
#  何本も回した未来のいちばん濃い所が答え、そこへ至る滲みが意味(22:31)。
# 試作の作り(私の案・数字はすべて仮):
#  ・区画=地図の4×4マス(約115km 経済の帳簿と同じ)。人口と国は nations_proto.py の時間ゼロの国から読む。
#  ・因子は4つ(土地・信仰・忠誠・民族)。向きは円の上の角度。区画のふつうの人は、因子ごとに「平均の向き+ガウスの広がり」だけを持つ。
#  ・特別な人(英雄の候補)は、カリスマの分布の端だけを区画に4人ずつ持つ(カリスマ・向き・年齢)。
#  ・1年ごと: 人口が増える→養える量を越えると不満が溜まる→候補は不満を持つ人のうち向きのそろった人を集める(集団=足し算)→
#    向きが違う集団どうし、国に背く集団と国がぶつかる(勝ち負けは強さ+ガウスのくじ)→勝った頭のまわりの心が曲がる(心変わり)。
#  ・未来を何本も回し、面白さの点数で1本を選ぶ。全部を重ねて、国の行き先の「濃さ」と「滲み(分かれ道)」を出す。
# 使い方: python3 -I story_proto.py <世界フォルダ> [本数=20] [年=30]
# 出力: <世界>/story/story.json・story_map.png
import sys, os, json, time, math, numpy as np
from PIL import Image, ImageDraw

B = 4                       # 区画=4×4マス
K = 4                       # 区画ごとの英雄の候補
F = ['土地', '信仰', '忠誠', '民族']
SIG = 0.7                   # ふつうの人の向きの広がり(ガウス・ラジアン)
GROW = 0.008                # 平和な時の人口の伸び(年)
LEADER = 3000               # 頭とみなす集団の人数

def load(world):
    n = np.load(os.path.join(world, 'nations.npz')); js = json.load(open(os.path.join(world, 'nations.json'), encoding='utf-8'))
    pop = (n['human'].astype(np.float64) + n['ajin'].astype(np.float64)); own = n['owner'].astype(np.int32); aj = n['ajin_share'].astype(np.float32)
    H, W = pop.shape; h, w = H // B, W // B
    P = pop[:h * B, :w * B].reshape(h, B, w, B).sum((1, 3))
    A = aj[:h * B, :w * B].reshape(h, B, w, B).mean((1, 3))
    O = np.full((h, w), -1, np.int32); o4 = own[:h * B, :w * B].reshape(h, B, w, B).transpose(0, 2, 1, 3).reshape(h, w, B * B)
    for i in range(h):
        for j in range(w):
            v = o4[i, j][o4[i, j] >= 0]
            if len(v): O[i, j] = np.bincount(v).argmax()
    keep = P > 2000
    rr, cc = np.nonzero(keep); idx = -np.ones((h, w), np.int64); idx[rr, cc] = np.arange(len(rr))
    nb = []
    for k in range(len(rr)):
        s = []
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                if di == dj == 0: continue
                i2, j2 = rr[k] + di, (cc[k] + dj) % w
                if 0 <= i2 < h and idx[i2, j2] >= 0: s.append(int(idx[i2, j2]))
        nb.append(s)
    names = [x.get('名前', x.get('name', str(i))) for i, x in enumerate(js['国'])] if isinstance(js.get('国'), list) else []
    return dict(r=rr, c=cc, pop=P[rr, cc], ajin=A[rr, cc], own=O[rr, cc], nb=nb, h=h, w=w, names=names, nn=int(own.max()) + 1)

def smooth_field(rng, h, w, rr, cc, scale):
    g = rng.normal(size=(h // scale + 2, w // scale + 2))
    from scipy import ndimage as ndi
    g = ndi.zoom(g, scale, order=3)[:h, :w]; g = ndi.gaussian_filter(g, scale / 2, mode='wrap')
    return g[rr, cc] / (g.std() + 1e-9)

def voronoi_angles(rng, D, n):
    """信仰: 世界に n の宗教の中心を置き、いちばん近い中心の宗教にする(境目がはっきりする)"""
    R = len(D['r']); pick = rng.choice(R, n, replace=False, p=D['pop'] / D['pop'].sum())
    y = D['r'][:, None].astype(float); x = D['c'][:, None].astype(float); cy = D['r'][pick][None].astype(float); cx = D['c'][pick][None].astype(float)
    dx = np.abs(x - cx); dx = np.minimum(dx, D['w'] - dx); d = (y - cy) ** 2 + dx ** 2 + rng.normal(0, 3, (R, n)) ** 2
    rel = d.argmin(1); ang = rng.uniform(-math.pi, math.pi, n); return ang[rel], rel

def init(D, seed):
    rng = np.random.default_rng(seed); R = len(D['r'])
    th = np.zeros((R, 4))
    th[:, 0] = smooth_field(rng, D['h'], D['w'], D['r'], D['c'], 6) * 1.6               # 土地: 地方ごとに求める物がゆるく違う
    th[:, 1], rel = voronoi_angles(rng, D, 24)                                           # 信仰: 24の宗教(境目がはっきり)
    nang = rng.uniform(-math.pi, math.pi, D['nn'] + 1)                                   # 忠誠: 国ごとの向き(無主は最後)
    th[:, 2] = nang[np.where(D['own'] >= 0, D['own'], D['nn'])]
    th[:, 3] = D['ajin'] * math.pi                                                       # 民族: 人=0・亜人=π
    RK = R * K
    S = dict(seed=seed, rng=rng, th=th, nang=list(nang), pop=D['pop'].copy(), cap=D['pop'] * 1.12, own=D['own'].copy(), nn=D['nn'],
             loss=np.zeros(R), events=[], nid=RK, reg=np.repeat(np.arange(R), K),
             id=np.arange(RK), ch=2.0 + rng.exponential(0.6, RK), cth=th.repeat(K, 0) + rng.normal(0, SIG, (RK, 4)),
             age=rng.integers(15, 45, RK).astype(float), men=np.zeros(RK), wins=np.zeros(RK, int), foes={}, info={}, hist=[], ids=[])
    S['t0'] = np.zeros(RK, int); S['age0'] = S['age'].copy(); S['fame'] = np.zeros(RK)        # 名声(勝つほど上がり、遠くの人も集まる)
    return S

def wdiff(a, b, w):
    """向きの違い(0=同じ〜1=正反対)。因子ごとの違いの、重みつきのいちばん大きい物(どれか1つでも強く違えばぶつかる)"""
    return np.max(w * (1 - np.cos(a - b)) / 2, -1)

def step(S, D, year):
    rng = S['rng']; R = len(D['r']); pop, cap = S['pop'], S['cap']; reg = S['reg']
    # 1) 人口: 平和なら増える。養える量を大きく越えると飢饉のくじ
    pop *= 1 + GROW * (1.0 - S['loss'])
    over = pop / cap; fam = rng.random(R) < np.clip((over - 1.1) * 0.5, 0, 0.3)
    pop[fam] *= 0.85
    for k in np.nonzero(fam)[0]: S['events'].append((year, '飢饉', int(k), None, None, None))
    S['loss'] *= 0.5
    # 2) 不満: 養える量に近いほど溜まる(+ガウスの揺らぎ)
    dis = np.clip(over - 0.85 + rng.normal(0, 0.05, R), 0.02, 0.8)
    wf = np.stack([dis * 2, np.full(R, 0.8), np.full(R, 0.6), np.full(R, 0.5)], 1)        # 不満が強いほど土地(食べ物)の因子が効く
    wn = wf / wf.sum(1, keepdims=True)
    # 3) 候補が自分の区画の人を集める(同じ向きの人ほど・カリスマで取り合う)。ふつうの人の向きの広がり(ガウス)込みの見込み
    al = np.sum(wn[reg] * np.cos(S['cth'] - S['th'][reg]), 1) * math.exp(-SIG * SIG / 2)
    sc = (S['ch'] * np.clip(al, 0, None)) ** 2
    tot = np.bincount(reg, sc, R)
    S['men'] = pop[reg] * dis[reg] * np.clip(al, 0, None) * np.where(tot[reg] > 0, sc / np.maximum(tot[reg], 1e-12), 0) * 0.3
    # 名のある頭(去年 LEADER を越えた者)は、隣の区画からも集める
    fam_ = np.nonzero(S['men'] > LEADER)[0]
    for i in fam_:
        for kk in D['nb'][reg[i]]:
            a2 = float(np.sum(wn[kk] * np.cos(S['cth'][i] - S['th'][kk]))) * math.exp(-SIG * SIG / 2)
            if a2 > 0.2: S['men'][i] += pop[kk] * dis[kk] * a2 * 0.3 * 0.15 * (1 + S['fame'][i])
    # 4) ぶつかる: 近くの頭どうしで、どれかの因子が強く違うもの
    heads = np.nonzero(S['men'] > LEADER)[0]
    hreg = {}
    for i in heads: hreg.setdefault(int(reg[i]), []).append(int(i))
    dead = set()
    for i in heads:
        if i in dead: continue
        for kk in [int(reg[i])] + D['nb'][reg[i]]:
            for j in hreg.get(kk, []):
                if j <= i or j in dead: continue
                if wdiff(S['cth'][i], S['cth'][j], wn[reg[i]] * 4) < 0.5: continue          # 向きが近い=ぶつからない(同盟)
                l = battle(S, D, year, i, j)
                if l is not None: dead.add(l)
        # 国への反乱: 不満が強く、忠誠の向きが国からずれている頭
        o = S['own'][reg[i]]
        if i in dead or o < 0: continue
        off = (1 - math.cos(S['cth'][i][2] - S['nang'][o])) / 2
        if rng.random() < dis[reg[i]] * off * 0.6:
            st = pop[S['own'] == o].sum() * 0.01                                          # 国の抑える力(人口の1%の兵)
            win = S['men'][i] * S['ch'][i] * math.exp(rng.normal(0, 0.4)) > st * math.exp(rng.normal(0, 0.4)) * 0.5
            S['events'].append((year, '反乱', int(reg[i]), int(S['id'][i]), None, '勝' if win else '負')); note(S, i)
            if win:
                S['wins'][i] += 1; S['fame'][i] += 2.0; S['nang'].append(float(S['cth'][i][2])); nid = len(S['nang']) - 1   # 新しい国(頭の忠誠の向き)
                for kk in [int(reg[i])] + D['nb'][reg[i]]:
                    if S['own'][kk] == o and math.cos(S['th'][kk, 2] - S['cth'][i][2]) > -0.2: S['own'][kk] = nid
                S['own'][reg[i]] = nid; S['th'][reg[i], 2] = S['cth'][i][2]
            elif rng.random() < 0.6: dead.add(int(i))
    # 5) 心変わり: 頭のまわりの人の向きが、頭の向きへ少し曲がる。候補の向きもゆっくり揺らぐ
    for i in heads:
        if i in dead: continue
        k = reg[i]; f = min(0.15, S['men'][i] / max(pop[k], 1) * 0.5)
        S['th'][k] += f * ((S['cth'][i] - S['th'][k] + math.pi) % (2 * math.pi) - math.pi)
    S['cth'] += rng.normal(0, 0.05, S['cth'].shape); S['fame'] *= 0.9
    # 記録(年ごとの人数・その枠の人)
    S['hist'].append(S['men'].astype(np.float32).copy()); S['ids'].append(S['id'].copy())
    # 6) 年を取る・死ぬ・新しい候補(死んだ枠に16歳を入れる)
    S['age'] += 1
    pdie = np.where(S['age'] < 45, 0.01, 0.02 + (S['age'] - 45) * 0.006)
    die = rng.random(len(reg)) < pdie
    for i in dead: die[i] = True
    for i in np.nonzero(die)[0]:
        if int(S['id'][i]) in S['info']: S['info'][int(S['id'][i])]['died'] = year
        S['id'][i] = S['nid']; S['nid'] += 1; S['ch'][i] = 2.0 + rng.exponential(0.6); S['cth'][i] = S['th'][reg[i]] + rng.normal(0, SIG, 4)
        S['age'][i] = 16; S['age0'][i] = 16; S['t0'][i] = year + 1; S['men'][i] = 0; S['wins'][i] = 0; S['fame'][i] = 0
    S['cap'] *= 1.002                                                                     # 開墾でゆっくり養える量が増える

def note(S, i):
    """英雄の候補の記録(名が出た者だけ持つ)"""
    k = int(S['id'][i])
    if k not in S['info']: S['info'][k] = dict(reg=int(S['reg'][i]), t0=int(S['t0'][i]), age0=int(S['age0'][i]))
    S['info'][k].update(ch=round(float(S['ch'][i]), 2), th=[round(float(v), 2) for v in S['cth'][i]], wins=int(S['wins'][i]))

def battle(S, D, year, a, b):
    rng = S['rng']; reg = S['reg']
    pa, pb = S['men'][a] * S['ch'][a], S['men'][b] * S['ch'][b]
    sa = pa * math.exp(rng.normal(0, 0.4)); sb = pb * math.exp(rng.normal(0, 0.4))
    w, l = (a, b) if sa >= sb else (b, a); under = (pa if w == a else pb) < (pb if w == a else pa)
    S['wins'][w] += 1; S['ch'][w] += 0.05; S['fame'][w] += 1.0; S['fame'][l] *= 0.5
    iw, il = int(S['id'][w]), int(S['id'][l]); key = (min(iw, il), max(iw, il)); S['foes'][key] = S['foes'].get(key, 0) + 1
    S['men'][l] *= 0.6; S['pop'][reg[l]] *= 0.97; S['loss'][reg[l]] = 1.0
    note(S, w); note(S, l)
    S['events'].append((year, '戦', int(reg[l]), iw, il, '番狂わせ' if under else ''))
    ow = S['own'][reg[w]]
    if ow >= 0 and S['own'][reg[l]] != ow and math.cos(S['cth'][w][2] - S['nang'][ow]) > 0.3:
        S['own'][reg[l]] = ow                                                             # 勝った頭が国に忠実なら、その国が区画を取る
    return l if rng.random() < 0.35 else None

def run(D, seed, years):
    S = init(D, seed)
    for y in range(years): step(S, D, y)
    return S

def peaks(S):
    H = np.stack(S['hist']); I = np.stack(S['ids']); pk = {}
    for y in range(H.shape[0]):
        for i in np.nonzero(H[y] > LEADER)[0]:
            k = int(I[y, i]); v = float(H[y, i])
            if v > pk.get(k, (0, 0))[0]: pk[k] = (v, y)
    return pk

HERO = 20000
def score(S, years):
    pk = peaks(S); heroes = [k for k, (v, y) in pk.items() if v > HERO]
    arcs = [k for k in heroes if 'died' in S['info'].get(k, {})]
    riv = [k for k, n in S['foes'].items() if n >= 2]
    ups = sum(1 for e in S['events'] if e[5] == '番狂わせ')
    wars = sum(1 for e in S['events'] if e[1] in ('戦', '反乱')) / years
    sc = 2.0 * len(riv) + 1.0 * len(arcs) + 0.5 * ups + 0.3 * len(heroes) - 0.5 * abs(wars - 40)
    return sc, dict(英雄=len(heroes), 終わった弧=len(arcs), 宿敵=len(riv), 番狂わせ=ups, 年あたりの争い=round(wars, 1))

def main():
    world = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 20; Y = int(sys.argv[3]) if len(sys.argv) > 3 else 30
    t0 = time.time(); D = load(world); tl = time.time() - t0
    runs = []
    for s in range(N):
        t = time.time(); S = run(D, 1000 + s, Y); sc, m = score(S, Y); m['秒'] = round(time.time() - t, 2)
        runs.append((sc, s, S, m)); print('未来', s, round(sc, 1), m, flush=True)
    owns = np.stack([r[2]['own'] for r in runs])                                         # 30年後の国(未来ごと)
    changed = (owns != D['own'][None]).mean(0)                                           # 国が変わった未来の割合
    dens = np.maximum(changed, 1 - changed)                                              # 濃さ: 未来がそろう度合い(1=全部同じ)
    blur = (changed > 0.25) & (changed < 0.75)                                           # 滲み: 未来ごとにばらける所=分かれ道
    best = max(runs, key=lambda r: r[0]); S = best[2]; pk = peaks(S)
    top = sorted([k for k, (v, y) in pk.items() if v > HERO and k in S['info']], key=lambda k: -pk[k][0])[:12]
    def who(k):
        f = S['info'][k]; rg = f['reg']
        return dict(番号=k, 区画=[int(D['r'][rg] * B), int(D['c'][rg] * B)], 始めの年=f['t0'], 始めの年齢=f['age0'], カリスマ=f['ch'],
                    いちばん強い因子=F[int(np.argmax(np.abs(np.cos(np.array(f['th']) - S['th'][rg]))))], 頂点の年=pk[k][1], 頂点の人数=int(pk[k][0]),
                    勝ち=f['wins'], 最期=('%d年目に死ぬ' % f['died'] if 'died' in f else '生きている'),
                    宿敵=[b if a == k else a for (a, b), n in S['foes'].items() if n >= 2 and k in (a, b)])
    heroes = [who(k) for k in top]
    hs = set(top)
    ev = [dict(年=e[0], 種類=e[1], 区画=[int(D['r'][e[2]] * B), int(D['c'][e[2]] * B)], 勝=e[3], 負=e[4], 印=e[5]) for e in S['events'] if e[1] != '飢饉' and (e[3] in hs or e[4] in hs)]
    out = dict(注='試作(12-17)。数字はすべて仮。', 本数=N, 年=Y, 読む秒=round(tl, 1), 全体の秒=round(time.time() - t0, 1),
               未来=[dict(番=r[1], 点=round(r[0], 1), **r[3]) for r in sorted(runs, key=lambda r: -r[0])], 選んだ未来=best[1],
               英雄=heroes, 年表=ev[:80], 滲みの区画の数=int(blur.sum()), 区画の数=len(D['r']))
    od = os.path.join(world, 'story'); os.makedirs(od, exist_ok=True)
    json.dump(out, open(os.path.join(od, 'story.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    # 絵: 濃さ(灰)・滲み(赤)・選んだ未来の英雄(金の丸=大きさは頂点の人数)・争い(黒い点)
    sc_ = 2; im = Image.new('RGB', (D['w'] * sc_ * 2, D['h'] * sc_ * 2), (30, 60, 110)); dr = ImageDraw.Draw(im); q = sc_ * 2
    for k in range(len(D['r'])):
        y, x = D['r'][k] * q, D['c'][k] * q; v = int(120 + 100 * dens[k])
        dr.rectangle([x, y, x + q - 1, y + q - 1], fill=(220, 60, 50) if blur[k] else (v, v, v - 20))
    for e in S['events']:
        if e[1] in ('戦', '反乱'): y, x = D['r'][e[2]] * q + q // 2, D['c'][e[2]] * q + q // 2; dr.point((x, y), fill=(0, 0, 0))
    for h_ in heroes:
        y, x = h_['区画'][0] // B * q + q // 2, h_['区画'][1] // B * q + q // 2; r = 3 + int(math.sqrt(h_['頂点の人数']) / 30)
        dr.ellipse([x - r, y - r, x + r, y + r], outline=(255, 200, 0), width=2)
    im.save(os.path.join(od, 'story_map.png'))
    print(json.dumps({k: out[k] for k in ('全体の秒', '選んだ未来', '滲みの区画の数', '区画の数')}, ensure_ascii=False))

if __name__ == '__main__':
    main()
