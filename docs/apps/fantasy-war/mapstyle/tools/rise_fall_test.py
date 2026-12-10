# 国の興亡の試し(簡易計算・12-09 04:24 ユーザー「中世の国の典型的な型を作り、その行動パターンと今のデータで国の興亡を計算してみて」)
# 前提(確定 12-09 04:19): 簡易計算でやる。考えるAIは見える所だけ=ここでは使わない。数字はすべて仮。
# 考え方(数式なし):
#  ・国の型(中世の典型 8つ): 帝国/封建/遊牧/商業/辺境の軍事/宗教/部族/亜人。国の土地のデータ(食べ物・草原・水運・魔物の巣・魔力だまり・人の密度)で型を決める。
#  ・型ごとの癖(表 TYPES): 好戦さ・兵の集まり・治まる距離・攻め込む速さ・まとまりの下がり方・分裂しやすさ。
#  ・まとまり(結束 0〜1): 兵の集まり方と分裂に効く。代替わりのたびに型ごとの分だけ下がり、勝つと少し上がる。暗君で大きく下がる。
#    (イブン・ハルドゥーンの周期の考え方: 結束の強い辺境の民が豊かな国を倒し、豊かさの中で数代かけて結束を失う)
#  ・君主と将軍: 能力はガウスのくじ(平均1)。名将は戦術のカタログ(1.1/1.3/1.6倍)、暗君(戦略0.8未満)はまとまりを毎年削り、無謀に攻める。
#  ・型の移り変わり: 遊牧・辺境・部族が豊かな土地(人口)を3割以上取ると帝国に/帝国のまとまりが0.25未満なら代替わりで封建へ/分裂でできた国は土地で型を決め直す。
#  ・ほかは war_test と同じ(収穫・倉・飢え・凶作・スタンピード・戦の勝敗のくじ・首都陥落で滅亡)。
# 使い方: python3 -I rise_fall_test.py <世界フォルダ> [年数=300] [くじ=7] [絵.png]
import sys, os, json, time, collections, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import magic_dyn as MD
import food_table as FT                                  # 採れる量の窓口(12-10 案A・e-foodtable)
from pop_test import coarse, B, H, W, BIRTH, DEATH, PER_HEAD, SPOIL, WEATHER_SD, WEATHER_RHO
from PIL import Image
#        好戦さ 兵の集まり 治まる距離 速さ まとまり(始め) 代替わりで下がる 分裂しやすさ
TYPES = {'帝国': (1.0, 1.0, 1.5, 1.0, 0.6, 0.10, 1.0),
         '封建': (1.1, 0.7, 0.8, 1.0, 0.5, 0.05, 1.5),
         '遊牧': (1.8, 1.6, 0.9, 2.5, 0.9, 0.12, 2.0),
         '商業': (0.4, 0.8, 0.7, 1.0, 0.6, 0.03, 0.5),
         '辺境': (1.5, 1.3, 1.0, 1.3, 0.85, 0.08, 0.8),
         '宗教': (1.2, 1.2, 1.0, 1.0, 0.8, 0.10, 1.0),
         '部族': (1.0, 1.1, 0.6, 1.2, 0.7, 0.05, 2.5),
         '亜人': (1.3, 3.0, 0.8, 1.0, 0.8, 0.05, 1.0)}   # 亜人の兵の集まり3.0=兵が強い(確定)
NNAT, NAJIN, CAP_SEP_KM, CTRL_KM = 14, 3, 1500, 2000
ARMY_SHARE, ATTACK_RATIO, ATTACK_P, PEACE_P = 0.01, 1.3, 0.06, 0.3
TACTICS = [(0.95, 1.1), (1.08, 1.3), (1.18, 1.6)]
MAGIC_UP = 0.2 * 2 / 13
# 知能の低い統治のテンプレート(12-09 04:32 ユーザー「なによりもまとまりが悪いはず。知能の低い人の特徴をテンプレートで入れられていない」)
#  低さ(0〜1)=領主の知性が平均(1)からどれだけ低いか(0.7で最大)。亜人は知性のくじの平均が低い(確定「頭が弱い」)ので、自然にこの低さが大きくなる。人の暗君にも同じテンプレートが効く。
#  効き: ①まとまりが低く始まり、代替わりで大きく下がり、負けると大きく崩れる ②跡継ぎは力ずく=分裂しやすい ③役人で治められない=治まる距離が短い
#        ④衝動で攻める(相手の読み違いが大きく、自分の方が弱くても攻める) ⑤奪っても治められず略奪で終わる(深く攻め込めない) ⑥だまされやすい(相手の戦術が決まりやすい)
#        ⑦戦から学ばない(練度が上がりにくい) ⑧講和が下手(戦が長引く)
AJIN_STRAT, AJIN_TACT = 0.8, 0.85                       # 亜人の知性のくじの平均(人は1)
AJIN_R_KM = 700                                          # 亜人の国の始めの広さ(首都から)
AJIN_SD = 1.5                                            # 亜人の知性のくじの広さ(人の1.5倍・12-09 04:36 ユーザー「亜人にも標準偏差の頂点のような存在は出現する。亜人の国が弱いわけではない」=平均は低いが、まれに人の天才並みが出る)
def lowwit(strat): return float(np.clip((1.0 - strat) / 0.3, 0, 1))

def main(d, yrs=300, seed=7, png=None):
    t0 = time.time(); rng = np.random.default_rng(seed)
    ec = np.load(os.path.join(d, 'econ.npz')); ft = FT.load(d); kmpx = 40075 / 1400
    la = np.deg2rad(90 - (np.arange(700) + .5) * 180 / 700); area = (kmpx ** 2 * np.cos(la))[:, None] * np.ones((1, 1400))
    us = ec['usable'].astype(np.float64); people0 = ec['people'].astype(np.float64)
    feed_year = (ft.base_crop_year() + ft.pasture() + ft.fish()) * us * area   # 耕す割合は時間ゼロの基本の値で合わせる(倍率で打ち消さない)
    cult = people0.sum() * PER_HEAD / max(feed_year.sum(), 1)
    share = ft.harvest_share()
    crop_m = coarse((ft.crop_year() * us * area * cult)[None] * share)
    other_m = coarse((ft.pasture() + ft.fish()).astype(np.float64) * us * area * cult) / 12
    P = coarse(people0); stock = P * PER_HEAD * 0.5
    landc = coarse((ft.crop_year() * us > 0.5).astype(float), 'mean') > 0.2   # 人が暮らせる区画(畑の採れる所が2割以上=極の氷は外す)
    # 土地のデータ(型の判定に使う)
    bio = np.array(Image.open(os.path.join(d, 'climate', 'world-data.png')))[..., 1]
    steppe = coarse(np.isin(bio, (2, 3, 4)).astype(float), 'mean')                          # 草原・サバンナ・寒い砂漠
    forest = coarse(np.isin(bio, (5, 6, 7, 8, 9)).astype(float), 'mean')
    water = coarse(ec['water_access'].astype(np.float64), 'mean')
    band = ec['band']; nest = coarse((band == 3).astype(float), 'mean') > 0; city = coarse((band == 4).astype(float), 'mean') > 0
    manac = coarse(ec['mana'].astype(np.float64)[None], 'mean')[0]
    md = MD.MagicDyn(d, seed); farm = np.ones((H, W))
    blob = coarse(md.blob.transpose(2, 0, 1), 'mean'); wx = np.zeros(blob.shape[0])
    lac = np.deg2rad(90 - (np.arange(H) + .5) * 180 / H); loc = np.deg2rad((np.arange(W) + .5) * 360 / W)
    LA, LO = np.meshgrid(lac, loc, indexing='ij'); XYZ = np.stack([np.cos(LA) * np.cos(LO), np.cos(LA) * np.sin(LO), np.sin(LA)], -1)
    def dkm(rc): return np.arccos(np.clip((XYZ * XYZ[rc]).sum(-1), -1, 1)) * 6371
    from scipy import ndimage as ndi
    near_nest = ndi.distance_transform_edt(~nest) * (kmpx * B) < 500                       # 魔物の巣から約500km以内
    city_near = ndi.distance_transform_edt(~city) * (kmpx * B) < 120                       # 大都会のだまりから約120km以内
    # 首都と国土
    order = np.argsort(P.ravel())[::-1]; caps = []
    for f in order:
        rc = divmod(int(f), W)
        if landc[rc] and all(dkm(c)[rc] > CAP_SEP_KM for c in caps): caps.append(rc)
        if len(caps) >= NNAT: break
    # 亜人の国: 人の首都から遠く、人が暮らせて、魔力が中くらいの所(確定「亜人は中間」「辺境ほど割合が増える」)
    dmin = np.min([dkm(c) for c in caps], 0); mid = coarse((band == 1).astype(float), 'mean') > 0.5
    ajin_caps = []
    for _ in range(NAJIN):
        cand = landc & mid & (P > np.percentile(P[landc], 40)) & (dmin > 1200)
        if not cand.any(): break
        f = np.argmax(np.where(cand, dmin, -1)); rc = divmod(int(f), W); ajin_caps.append(rc); dmin = np.minimum(dmin, dkm(rc))
    allcaps = caps + ajin_caps
    O = np.full((H, W), -1, int); q = collections.deque()
    for k in range(len(caps), len(allcaps)): O[landc & (dkm(allcaps[k]) < AJIN_R_KM) & (O < 0)] = k   # 亜人の国は首都から約700kmまで(確定「数が少ない」)
    for k, c in enumerate(caps): O[c] = k; q.append(c)                                   # 残りの陸は人の首都から広げる
    while q:
        i, j = q.popleft()
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, (j + dj) % W
            if 0 <= a < H and landc[a, b] and O[a, b] < 0: O[a, b] = O[i, j]; q.append((a, b))
    ajin_land = np.zeros((H, W), bool)
    for k in range(len(caps), len(allcaps)): ajin_land |= O == k
    for k in range(len(caps), len(allcaps)): P[O == k] *= 0.5                                # 亜人の国は密度が半分(確定: 経済と密度が弱い)
    def classify(k):                                                                   # 土地のデータで型を決める
        m = O == k; n = m.sum()
        if n == 0: return '封建'
        pd = P[m].sum() / n; tot = P[m].sum(); allp = P[landc].sum()
        if (steppe[m].mean() > 0.25) and pd < np.median(P[landc]): return '遊牧'
        if n < 60 and water[m].mean() > 0.6: return '商業'
        cp = allcaps[k] if k < len(allcaps) else nat[k]['cap']
        if city_near[cp] and rng.random() < 0.3: return '宗教'                       # 首都が魔力だまり(駆逐済みの大都会)のすぐそば=権威の中心(半分の見込み)
        if tot / allp > 0.08 and water[m].mean() > 0.4: return '帝国'
        if near_nest[m].mean() > 0.35: return '辺境'
        if pd < np.percentile(P[landc], 30) and forest[m].mean() > 0.4: return '部族'
        return '封建'
    def leader(race='人'):
        ms, mt, sd = (AJIN_STRAT, AJIN_TACT, AJIN_SD) if race == '亜人' else (1.0, 1.0, 1.0)
        d_ = dict(strat=float(rng.normal(ms, 0.12 * sd)), tact=float(np.clip(rng.normal(mt, 0.08 * sd), 0.5, 1.3)), reign=int(rng.integers(10, 36)))
        if race == '亜人' and (d_['strat'] >= 1.1 or d_['tact'] >= 1.15): geniuses.append((d_['strat'], d_['tact']))   # 亜人の傑物(数える)
        return d_
    nat = []; geniuses = []
    for k, c in enumerate(allcaps):
        ty = '亜人' if k >= len(caps) else None
        nat.append(dict(cap=c, alive=True, train=1.0, **leader(ty or '人'))); nat[k]['type'] = ty or classify(k)
        nat[k]['coh'] = TYPES[nat[k]['type']][4] * (1 - 0.4 * lowwit(nat[k]['strat'])) + rng.normal(0, 0.05)   # ①
    def p(k, i): return TYPES[nat[k]['type']][i]
    def wit(k): return 1.0                                                       # 亜人の頭の弱さは、知性のくじの平均と低さのテンプレートで入れる(旧 0.85倍)
    def L(k): return lowwit(nat[k]['strat'])
    def army(k):
        m = O == k; ctrl = np.exp(-dkm(nat[k]['cap']) / (CTRL_KM * p(k, 2) * max(nat[k]['strat'], 0.5) * (1 - 0.4 * L(k))))   # ③
        mul = np.where(ajin_land[m], p(k, 1), TYPES['封建'][1]) if nat[k]['type'] == '亜人' else p(k, 1)   # 亜人の兵が強いのは亜人の住む土地の分だけ(征服した人の土地は人の兵)
        a = (P[m] * ctrl[m] * mul).sum() * ARMY_SHARE * nat[k]['train'] * (0.5 + nat[k]['coh'])
        if nat[k]['type'] == '商業': a *= 1 + 2 * water[m].mean()                     # 金で傭兵を雇う
        return a * (1 + MAGIC_UP * np.clip(manac[m].mean() / 1.5, 0, 1) if m.any() else 1)
    def tactic(k):
        sk = nat[k]['tact'] * wit(k); best = None
        for thr, mul in TACTICS:
            if sk >= thr: best = (thr, mul)
        return 1.0 if best is None else (best[1] if rng.random() < np.clip(0.4 + (sk - best[0]) * 4, 0.1, 0.9) else 0.9)
    def split(k, why):
        mk = O == k; dcap = dkm(nat[k]['cap']); far = mk & (dcap > CTRL_KM * 0.6)
        if not far.any(): return
        f = np.argmax(np.where(far, P, -1)); nc = divmod(int(f), W); newm = mk & (dkm(nc) < dcap)
        r_ = '亜人' if nat[k]['type'] == '亜人' else '人'
        nat.append(dict(cap=nc, alive=True, train=nat[k]['train'], **leader(r_))); j = len(nat) - 1; O[newm] = j
        nat[j]['type'] = '亜人' if r_ == '亜人' else classify(j); nat[j]['coh'] = TYPES[nat[j]['type']][4] * (1 - 0.4 * lowwit(nat[j]['strat']))
        log.append((yr, why, k, j))
    log = []; series = []; wars = set(); deaths = collections.Counter(); snaps = {}; types_hist = []
    for t in range(yrs * 12):
        m = t % 12; yr = t // 12
        if m == 0:
            wx = WEATHER_RHO * wx + np.sqrt(1 - WEATHER_RHO ** 2) * rng.standard_normal(len(wx)) * WEATHER_SD
            weather = np.clip(1 + (blob * wx[:, None, None]).sum(0) / np.maximum(blob.sum(0), 1e-6), 0.4, 1.6)
            fine = np.zeros((700, 1400)); fine[:H * B, :W * B] = np.repeat(np.repeat(P / (B * B), B, 0), B, 1)
            md.adv = np.array([fine.ravel()[md._ball[i]].sum() for i in range(len(md.pools))]) * MD.ADV_SHARE
            alive = [k for k in range(len(nat)) if nat[k]['alive']]; A = {k: army(k) for k in alive}
            nb = set()
            for sh in ((1, 0), (0, 1)):
                o2 = np.roll(O, sh, (0, 1)); msk = (O >= 0) & (o2 >= 0) & (O != o2)
                if sh[0] == 1: msk[0] = False
                for a, b in set(zip(O[msk].tolist(), o2[msk].tolist())): nb.add((min(a, b), max(a, b)))
            for a, b in nb:                                                                # 宣戦(暗君は相手を読み違えて無謀に攻める)
                if (a, b) in wars: continue
                for x, y in ((a, b), (b, a)):
                    lw = L(x)                                                            # ④ 低いほど読み違いが大きく、弱くても衝動で攻める
                    see = A[y] * max(rng.normal(1, 0.35 * lw), 0.2) * (0.5 + nat[y]['coh'])
                    if A[x] * nat[x]['tact'] ** 2 > (ATTACK_RATIO - 0.4 * lw) * see * nat[y]['tact'] ** 2 and rng.random() < ATTACK_P * p(x, 0) * (1 + lw):
                        wars.add((a, b)); log.append((yr, '宣戦', x, y)); break
            for (a, b) in list(wars):
                if not (nat[a]['alive'] and nat[b]['alive']) or (a, b) not in nb: wars.discard((a, b)); continue
                Ea, Eb = A[a] * tactic(a), A[b] * tactic(b)
                Ea *= 1 + 0.15 * L(b) * (Ea > A[a]); Eb *= 1 + 0.15 * L(a) * (Eb > A[b])   # ⑥ 低い相手には戦術が決まりやすい
                win, lose = (a, b) if rng.random() < Ea ** 2 / (Ea ** 2 + Eb ** 2 + 1e-9) else (b, a)
                Ew, El = (Ea, Eb) if win == a else (Eb, Ea)
                steps = int(np.clip((1 + (Ew / max(El, 1e-9) - 1) * 2) * p(win, 3), 1, 8))     # 大勝・速い型ほど深く
                if rng.random() < 0.6 * L(win): steps = 0                                       # ⑤ 治められず略奪で終わる(国境の1区画だけ)
                front = np.zeros((H, W), bool)
                for sh in ((1, 0), (-1, 0), (0, 1), (0, -1)): front |= (O == lose) & (np.roll(O, sh, (0, 1)) == win)
                band_ = front.copy()
                for _s in range(steps):
                    nb_ = band_.copy()
                    for sh in ((1, 0), (-1, 0), (0, 1), (0, -1)): nb_ |= np.roll(band_, sh, (0, 1)) & (O == lose)
                    band_ = nb_
                zone = band_.copy()
                for sh in ((1, 0), (-1, 0), (0, 1), (0, -1)): zone |= np.roll(band_, sh, (0, 1)) & (O == win)
                for k_, frac in ((lose, 0.2), (win, 0.1)):
                    mk = O == k_; tot = P[mk].sum()
                    if tot > 0: P[mk] -= P[mk] / tot * frac * A[k_]; deaths['戦'] += frac * A[k_]
                loss = P * 0.05 * zone; P -= loss; deaths['戦'] += loss.sum(); farm = np.where(zone, farm * 0.7, farm)
                O[band_] = win; nat[win]['train'] = min(1.5, nat[win]['train'] + 0.1 * (1 - 0.6 * L(win))); nat[lose]['train'] = min(1.5, nat[lose]['train'] + 0.1 * (1 - 0.6 * L(lose)))   # ⑦
                nat[win]['coh'] = min(1, nat[win]['coh'] + 0.02); nat[lose]['coh'] = max(0, nat[lose]['coh'] - 0.03 * (1 + 2 * L(lose)))   # ① 負けると大きく崩れる
                if O[nat[lose]['cap']] == win:
                    O[O == lose] = win; nat[lose]['alive'] = False; wars.discard((a, b)); log.append((yr, '滅亡', lose, win)); continue
                if rng.random() < PEACE_P * (1 - 0.5 * max(L(a), L(b))): wars.discard((a, b))   # ⑧
            for k in alive:
                if not nat[k]['alive']: continue
                if not any(k in w for w in wars): nat[k]['train'] = max(0.6, nat[k]['train'] - 0.02)
                nat[k]['coh'] = max(0, nat[k]['coh'] - 0.015 * L(k))                                 # ① 知性の低い統治は毎年まとまりを削る(暗君も同じ)
                # 型の移り変わり: 遊牧・辺境・部族が豊かな土地を大きく取ったら帝国に
                if nat[k]['type'] in ('遊牧', '辺境', '部族') and P[O == k].sum() / max(P.sum(), 1) > 0.12 and (steppe[O == k].mean() < 0.5):
                    log.append((yr, '帝国になる', k, nat[k]['type'])); nat[k]['type'] = '帝国'
                nat[k]['reign'] -= 1
                if nat[k]['reign'] <= 0:                                                    # 代替わり: まとまりが型ごとに下がる・跡継ぎ争いで分裂
                    nat[k].update(leader('亜人' if nat[k]['type'] == '亜人' else '人')); nat[k]['coh'] = max(0, nat[k]['coh'] - p(k, 5) * (1 + L(k)) + rng.normal(0, 0.03)); log.append((yr, '代替わり', k, nat[k]['type']))
                    mk = O == k; size = P[mk].sum() / max(P.sum(), 1)
                    if rng.random() < np.clip((1 - nat[k]['coh']) * p(k, 6) * (1 + 2 * L(k)) * (0.3 + 3 * size), 0, 0.9): split(k, '跡継ぎ争いで分裂')   # ② 力ずくの跡継ぎ
                    if nat[k]['type'] == '帝国' and nat[k]['coh'] < 0.25: log.append((yr, '封建に崩れる', k, '')); nat[k]['type'] = '封建'
                    if nat[k]['type'] == '遊牧' and nat[k]['coh'] < 0.5 and rng.random() < 0.5: split(k, '遊牧の分裂')
            if yr in (0, yrs // 3, 2 * yrs // 3, yrs - 1): snaps[yr] = (O.copy(), [n_['type'] for n_ in nat])
            alive2 = [k for k in range(len(nat)) if nat[k]['alive']]
            series.append([yr] + [round(float(P[O == k].sum() / max(P.sum(), 1)), 4) if nat[k]['alive'] else 0 for k in range(len(nat))])
            types_hist.append(collections.Counter(nat[k]['type'] for k in alive2))
        stock = stock * (1 - SPOIL) + crop_m[m] * farm * weather + other_m
        need = P * PER_HEAD / 12; eat = np.minimum(stock, need); stock -= eat
        short = np.where(need > 0, 1 - eat / np.maximum(need, 1e-9), 0); surplus = np.clip(stock / np.maximum(P * PER_HEAD, 1e-9) - 1, 0, 1)
        deaths['飢え'] += (P * short * 0.5).sum(); P = np.maximum(P + P * BIRTH / 12 * (1 + 0.5 * surplus) - P * DEATH / 12 - P * short * 0.5, 0)
        _, hit, press = md.step(m)
        for i in hit:
            ev = md.event(i, press[i]); dm = coarse(md.damage(ev)[None], 'mean')[0]; loss = P * MD.LOSS_MAX * dm; P -= loss; deaths['スタンピード'] += loss.sum()
            farm = np.minimum(farm, 1 - MD.FARM_CUT * dm)
        if m == 11: farm = np.minimum(1, farm + 0.15)
    # まとめ
    n = max(len(r) for r in series) - 1; S = np.zeros((len(series), n))
    for i, r in enumerate(series): S[i, :len(r) - 1] = r[1:]
    big = []
    for k in range(n):
        s = S[:, k]
        if s.max() < 0.12: continue
        life = np.nonzero(s > 0)[0]; g30 = max(s[j] - s[i] for i in range(len(s)) for j in range(i + 1, min(i + 31, len(s))))
        rise = int(np.argmax(s >= 0.5 * s.max()) - life[0])
        big.append(dict(国=k, 型=nat[k]['type'], 最大=round(float(s.max()) * 100), 最大の年=int(np.argmax(s)), 始め=int(life[0]), 終わり=int(life[-1]), 半分まで伸びた年数=rise, 三十年の伸び=round(g30 * 100)))
    ev = collections.Counter(x[1] for x in log)
    ajin_peak = max([b['最大'] for b in big if b['型'] == '亜人'] or [0])
    out = {'世界': os.path.basename(d), 'くじ': seed, '年数': yrs, '最初の型': dict(types_hist[0]), '最後の型': dict(types_hist[-1]),
           '国の数(50年ごと)': [sum(types_hist[i].values()) for i in range(0, yrs, 50)] + [sum(types_hist[-1].values())],
           '大国(世界の人口の12%以上になった国)': big, '亜人の大国の最大%': ajin_peak, '亜人の傑物(戦略1.1以上か戦術1.15以上)の数': len(geniuses), '亜人の急な伸び(30年で+15%以上)': sum(1 for b in big if b['型'] == '亜人' and b['三十年の伸び'] >= 15), '最後の亜人の国の数': dict(types_hist[-1]).get('亜人', 0), '亜人の国の始めの人口の割合%': round(100 * sum(series[0][1 + k] for k in range(len(caps), len(allcaps))), 1), '出来事': dict(ev), '死者(億人)': {k_: round(v / 1e8, 2) for k_, v in deaths.items()},
           '人口 最後(億人)': round(float(P.sum()) / 1e8, 2), '秒': round(time.time() - t0, 1)}
    print(json.dumps(out, ensure_ascii=False))
    if png:
        pal = (np.random.default_rng(3).uniform(60, 240, (len(nat) + 1, 3))).astype(np.uint8); ims = []
        for y in sorted(snaps):
            o, ty = snaps[y]; im = np.where((o >= 0)[..., None], pal[np.maximum(o, 0)], np.where(landc[..., None], 40, 15)).astype(np.uint8)
            ims.append(Image.fromarray(im).resize((700, 350), Image.NEAREST))
        c = Image.new('RGB', (1404, 704), 'white')
        for k, im in enumerate(ims[:4]): c.paste(im, ((k % 2) * 704, (k // 2) * 354))
        c.save(png)

if __name__ == '__main__':
    a = sys.argv[1:]; main(a[0], int(a[1]) if len(a) > 1 else 300, int(a[2]) if len(a) > 2 else 7, a[3] if len(a) > 3 else None)
