# 釣り合いの試験台 第2歩: 人口+戦争(12-08 22:23 ユーザー「ここに戦争が入る。シミュレートしてみて」)
# pop_test.py(収穫・倉・飢え・凶作・スタンピード)に、簡易な国と戦争を足す。絵は確認用の国の地図だけ。
# 考え方(数式なし・数字はすべて仮):
#  ・国: 確定「人間12国+湖の連邦+商業都市国家」=14国。人の多い区画から、互いに約1500km以上離して首都を置き、陸を歩いて近い首都の国にする(海は渡らない=離れた島は無主)。
#  ・軍: 兵の数=人口の約1%×軍に回す割合(国ごとの性格0.6〜1.4倍)×練度。大国(1000万人)で野戦軍5万〜10万(確定)と同じ桁。
#    練度は戦の経験で上がり(年+0.1・上限1.5)、平和が続くと下がる(年−0.02・下限0.6)。首都から遠いほど統制力が弱い(約2000kmで1/e)。
#  ・戦: 隣り合う国どうしで、自分の軍が相手の1.3倍以上なら、性格(好戦さ)に応じて年に数%の見込みで攻める。
#    毎年、軍の強さの比で勝ち負けをくじで決め、勝った側が国境の区画(幅約2区画=約230km)を取る。負けた側の兵の2割・勝った側の1割が死ぬ(人口から引く)。
#    戦場(国境の区画)は人が5%減り、畑の使える割合が3割下がる(2〜3年で戻る)=飢えにつながる。毎年3割の見込みで講和。
#    首都を取られた国は滅ぶ(降伏=併合)。
#  ・ブレーキ(雪だるま止め): 首都から遠い区画に人口の4割以上が住む大きな国は、年5%の見込みで遠い所が独立する(分裂)。
# 使い方: python3 -I war_test.py <世界フォルダ> [年数=300] [絵の出力先.png]
import sys, os, json, time, collections, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import magic_dyn as MD
import food_table as FT                                  # 採れる量の窓口(12-10 案A・e-foodtable)
from pop_test import coarse, B, H, W, BIRTH, DEATH, PER_HEAD, SPOIL, WEATHER_SD, WEATHER_RHO
NNAT, CAP_SEP_KM = 14, 1500
ARMY_SHARE, ATTACK_RATIO, ATTACK_P, PEACE_P = 0.01, 1.3, 0.06, 0.3
CTRL_KM, SPLIT_P = 2000, 0.05
# 第3歩(12-09 04:02 ユーザー「そうして」=人物の戦術と戦略・魔法・亜人を簡単な形で足す。FM_WAR_FULL=0 で前の形)
FULL = os.environ.get('FM_WAR_FULL', '1') == '1'
NAJIN = 3                                                   # 亜人の国の数(辺境に置く)
TACTICS = [(0.95, 1.1), (1.08, 1.3), (1.18, 1.6)]          # 戦術のカタログ(確定=能力が閾値を超えると使え、高いほど成功しやすい): (使える能力, 成功した時の強さ)
MIRACLE, MIRACLE_UP = 0.02, 0.2                            # 奇跡特性(確定=世界の2%・絶体絶命でパラメータ+20%)
AJIN_STR, AJIN_WIT, AJIN_DENS = 3.0, 0.85, 0.5             # 亜人: 兵が強い(3倍)・頭が弱い(戦術と戦略の能力が低い)・経済と密度が弱い(確定 12-06)
MAGIC_UP = 0.2 * 2 / 13                                    # 魔法: 場所の魔力による能力の底上げ(確定の比 才能8:種族3:場所2・上限+20%の場所の分)

def main(d, yrs=300, png=None, seed=int(os.environ.get('FM_WAR_SEED', '7'))):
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
    landc = coarse((us > 0).astype(float), 'mean') > 0.2                                       # 区画の陸(人が使える土地が2割以上)
    md = MD.MagicDyn(d, seed); farm = np.ones((H, W))
    blob = coarse(md.blob.transpose(2, 0, 1), 'mean'); wx = np.zeros(blob.shape[0])
    lac = np.deg2rad(90 - (np.arange(H) + .5) * 180 / H); loc = np.deg2rad((np.arange(W) + .5) * 360 / W)
    LA, LO = np.meshgrid(lac, loc, indexing='ij'); XYZ = np.stack([np.cos(LA) * np.cos(LO), np.cos(LA) * np.sin(LO), np.sin(LA)], -1)
    def dist_km(a, b): return np.arccos(np.clip((XYZ * XYZ[b]).sum(-1) if a is None else XYZ[a] @ XYZ[b], -1, 1)) * 6371
    # 首都を置く
    order = np.argsort(P.ravel())[::-1]; caps = []
    for f in order:
        rc = divmod(int(f), W)
        if not landc[rc]: continue
        if all(dist_km(None, c)[rc] > CAP_SEP_KM for c in caps): caps.append(rc)
        if len(caps) >= NNAT: break
    # 陸を歩いて近い首都へ(多点の幅優先)
    O = np.full((H, W), -1, int); q = collections.deque()
    for k, c in enumerate(caps): O[c] = k; q.append(c)
    while q:
        i, j = q.popleft()
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            a, b = i + di, (j + dj) % W
            if 0 <= a < H and landc[a, b] and O[a, b] < 0: O[a, b] = O[i, j]; q.append((a, b))
    def leader(race):                                                           # 領主(戦略)と将軍(戦術)。能力は素質のくじ(平均1)。在位は10〜40年
        w = AJIN_WIT if race == '亜人' else 1.0
        return dict(strat=float(np.clip(rng.normal(w, 0.1), 0.6, 1.3)), tact=float(np.clip(rng.normal(w, 0.08), 0.6, 1.25)),
                    miracle=bool(rng.random() < MIRACLE), reign=int(rng.integers(10, 41)))
    nat = [dict(cap=c, mil=rng.uniform(0.6, 1.4), agg=rng.uniform(0.3, 1.7), train=1.0, alive=True, race='人', **leader('人')) for c in caps]
    if FULL:                                                                     # 亜人の国: 人の首都から一番遠い陸に置き、その近くを亜人の国にする
        dmin = np.min([dist_km(None, c) for c in caps], 0)
        for _ in range(NAJIN):
            f = np.argmax(np.where(landc & (O >= 0), dmin, -1)); rc = divmod(int(f), W); k = len(nat)
            nat.append(dict(cap=rc, mil=rng.uniform(0.6, 1.4), agg=rng.uniform(0.8, 1.9), train=1.0, alive=True, race='亜人', **leader('亜人')))
            near = (dist_km(None, rc) < 900) & landc; O[near] = k; P[near] *= AJIN_DENS; dmin = np.minimum(dmin, dist_km(None, rc))
    manac = coarse(np.load(os.path.join(d, 'magic.npz'))['mana'].astype(np.float64)[None], 'mean')[0]
    series = []; wars = set(); war_deaths = 0.0; famine_deaths = 0.0; stamp_deaths = 0.0; nst = 0; log = []; snaps = {}
    def army(k):
        m = O == k; dcap = dist_km(None, nat[k]['cap']); ctrl = np.exp(-dcap / (CTRL_KM * (nat[k]['strat'] if FULL else 1)))   # 戦略(登用力)が高いほど遠くまで治まる
        a = (P[m] * ctrl[m]).sum() * ARMY_SHARE * nat[k]['mil'] * nat[k]['train']
        if FULL:
            a *= (AJIN_STR if nat[k]['race'] == '亜人' else 1.0) * (1 + MAGIC_UP * np.clip(manac[m].mean() / 1.5, 0, 1) if m.any() else 1)
        return a
    def tactic(k, desperate):                                                   # 戦術: 使える一番上の戦術を試し、成功すれば強くなる
        if not FULL: return 1.0
        sk = nat[k]['tact'] * (1 + MIRACLE_UP if nat[k]['miracle'] and desperate else 1); best = None
        for thr, mul in TACTICS:
            if sk >= thr: best = (thr, mul)
        if best is None: return 1.0
        return best[1] if rng.random() < np.clip(0.4 + (sk - best[0]) * 4, 0.1, 0.9) else 0.9
    for t in range(yrs * 12):
        m = t % 12
        if m == 0:
            wx = WEATHER_RHO * wx + np.sqrt(1 - WEATHER_RHO ** 2) * rng.standard_normal(len(wx)) * WEATHER_SD
            weather = np.clip(1 + (blob * wx[:, None, None]).sum(0) / np.maximum(blob.sum(0), 1e-6), 0.4, 1.6)
            fine = np.zeros((700, 1400)); fine[:H * B, :W * B] = np.repeat(np.repeat(P / (B * B), B, 0), B, 1)
            md.adv = np.array([fine.ravel()[md._ball[i]].sum() for i in range(len(md.pools))]) * MD.ADV_SHARE
            # ---- 戦争(年に1回) ----
            alive = [k for k in range(len(nat)) if nat[k]['alive']]; A = {k: army(k) for k in alive}
            nb = set()
            for sh in ((1, 0), (0, 1)):
                o2 = np.roll(O, sh, (0, 1)); msk = (O >= 0) & (o2 >= 0) & (O != o2)
                if sh[0] == 1: msk[0] = False
                for a, b in set(zip(O[msk].tolist(), o2[msk].tolist())): nb.add((min(a, b), max(a, b)))
            for a, b in nb:                                                          # 宣戦
                if (a, b) in wars: continue
                for x, y in ((a, b), (b, a)):
                    gx, gy = (nat[x]['tact'] ** 2, nat[y]['tact'] ** 2) if FULL else (1, 1)   # 将の腕を見込んで攻める
                    if A[x] * gx > ATTACK_RATIO * A[y] * gy and rng.random() < ATTACK_P * nat[x]['agg']: wars.add((a, b)); log.append((t // 12, '宣戦', x, y)); break
            for (a, b) in list(wars):
                if not (nat[a]['alive'] and nat[b]['alive']) or (a, b) not in nb: wars.discard((a, b)); continue
                Ea = A[a] * tactic(a, A[a] < 0.7 * A[b]); Eb = A[b] * tactic(b, A[b] < 0.7 * A[a])
                pa = Ea ** 2 / (Ea ** 2 + Eb ** 2 + 1e-9); win, lose = (a, b) if rng.random() < pa else (b, a)
                Ew, El = (Ea, Eb) if win == a else (Eb, Ea)
                steps = 1 + int(np.clip((Ew / max(El, 1e-9) - 1) * 2, 0, 4)) if FULL else 1   # 大勝ほど深く攻め込む(1〜5回ぶん)
                # 国境の区画(負けた側で勝った側に接する所)を2区画ぶん取る
                front = np.zeros((H, W), bool)
                for sh in ((1, 0), (-1, 0), (0, 1), (0, -1)): front |= (O == lose) & (np.roll(O, sh, (0, 1)) == win)
                band = front.copy()
                for _s in range(steps):
                    nb_ = band.copy()
                    for sh in ((1, 0), (-1, 0), (0, 1), (0, -1)): nb_ |= (np.roll(band, sh, (0, 1)) & (O == lose))
                    band = nb_
                zone = band | (front & False)
                for sh in ((1, 0), (-1, 0), (0, 1), (0, -1)): zone |= np.roll(band, sh, (0, 1)) & (O == win)
                dl = 0.2 * A[lose] + 0.1 * A[win]
                for k_, frac in ((lose, 0.2), (win, 0.1)):                           # 兵の死者を人口から引く(国の人口に比例して配る)
                    mk = O == k_; tot = P[mk].sum()
                    if tot > 0: P[mk] -= P[mk] / tot * frac * A[k_]
                loss = P * 0.05 * zone; P -= loss; war_deaths += dl + loss.sum()
                farm = np.where(zone, farm * 0.7, farm)
                O[band] = win; nat[win]['train'] = min(1.5, nat[win]['train'] + 0.1); nat[lose]['train'] = min(1.5, nat[lose]['train'] + 0.1)
                if O[nat[lose]['cap']] == win:                                           # 首都が落ちた=滅ぶ(併合)
                    O[O == lose] = win; nat[lose]['alive'] = False; wars.discard((a, b)); log.append((t // 12, '滅亡', lose, win)); continue
                if rng.random() < PEACE_P: wars.discard((a, b)); log.append((t // 12, '講和', a, b))
            for k in alive:                                                           # 平和なら練度が下がる
                if nat[k]['alive'] and not any(k in w for w in wars): nat[k]['train'] = max(0.6, nat[k]['train'] - 0.02)
            if FULL:                                                                  # 代替わり: 在位が尽きたら新しい領主と将軍。大きな国は跡継ぎ争いで分裂しやすい(戦略が低い跡継ぎほど)
                for k in alive:
                    if not nat[k]['alive']: continue
                    nat[k]['reign'] -= 1
                    if nat[k]['reign'] > 0: continue
                    nat[k].update(leader(nat[k]['race'])); log.append((t // 12, '代替わり', k, round(nat[k]['tact'], 2)))
                    mk = O == k; dcap = dist_km(None, nat[k]['cap']); far = mk & (dcap > CTRL_KM)
                    if P[mk].sum() > 0 and P[far].sum() / P[mk].sum() > 0.3 and rng.random() < np.clip(0.6 * (1.15 - nat[k]['strat']), 0, 0.6):
                        f = np.argmax(np.where(far, P, -1)); nc = divmod(int(f), W); dn = dist_km(None, nc)
                        newm = mk & (dn < dcap); nat.append(dict(cap=nc, mil=rng.uniform(0.6, 1.4), agg=rng.uniform(0.3, 1.7), train=nat[k]['train'], alive=True, race=nat[k]['race'], **leader(nat[k]['race'])))
                        O[newm] = len(nat) - 1; log.append((t // 12, '跡継ぎ争いで分裂', k, len(nat) - 1))
            for k in alive:                                                           # 分裂(遠い所に人口の4割以上)
                if not nat[k]['alive']: continue
                mk = O == k; dcap = dist_km(None, nat[k]['cap']); far = mk & (dcap > CTRL_KM)
                if P[mk].sum() > 0 and P[far].sum() / P[mk].sum() > 0.4 and rng.random() < (0.02 if FULL else SPLIT_P):   # 代替わりの分裂を入れたので、ふだんの分裂は年2%に
                    f = np.argmax(np.where(far, P, -1)); nc = divmod(int(f), W); dn = dist_km(None, nc)
                    newm = mk & (dn < dcap); nat.append(dict(cap=nc, mil=rng.uniform(0.6, 1.4), agg=rng.uniform(0.3, 1.7), train=nat[k]['train'], alive=True, race=nat[k]['race'], **leader(nat[k]['race'])))
                    O[newm] = len(nat) - 1; log.append((t // 12, '分裂', k, len(nat) - 1))
            if t // 12 in (0, yrs // 3, 2 * yrs // 3) or t // 12 == yrs - 1: snaps[t // 12] = O.copy()
            alive2 = [k for k in range(len(nat)) if nat[k]['alive']]
            popn = np.array([P[O == k].sum() for k in alive2]);
            log.append((t // 12, '集計', len(alive2), round(float(popn.max() / max(P.sum(), 1)), 3), len(wars), round(float(P.sum()) / 1e8, 3)))
            series.append([t // 12] + [round(float(P[O == k].sum() / max(P.sum(), 1)), 4) for k in range(len(nat))])
        stock = stock * (1 - SPOIL) + crop_m[m] * farm * weather + other_m
        need = P * PER_HEAD / 12; eat = np.minimum(stock, need); stock -= eat
        short = np.where(need > 0, 1 - eat / np.maximum(need, 1e-9), 0); surplus = np.clip(stock / np.maximum(P * PER_HEAD, 1e-9) - 1, 0, 1)
        births = P * BIRTH / 12 * (1 + 0.5 * surplus); deaths = P * DEATH / 12 + P * short * 0.5
        famine_deaths += (P * short * 0.5).sum(); P = np.maximum(P + births - deaths, 0)
        _, hit, press = md.step(m)
        for i in hit:
            ev = md.event(i, press[i]); dm = coarse(md.damage(ev)[None], 'mean')[0]
            loss = P * MD.LOSS_MAX * dm; P -= loss; stamp_deaths += loss.sum(); nst += 1; farm = np.minimum(farm, 1 - MD.FARM_CUT * dm)
        if m == 11: farm = np.minimum(1, farm + 0.15)
    summ = [x for x in log if x[1] == '集計']
    ev_cnt = collections.Counter(x[1] for x in log if x[1] != '集計')
    out = {'世界': os.path.basename(d), '年数': yrs, '50年ごと[年,国の数,最大の国の人口の割合,戦争中の数,人口億]': [list(x[:1]) + list(x[2:]) for x in summ[::50]] + [list(summ[-1][:1]) + list(summ[-1][2:])],
           '出来事の数': dict(ev_cnt), '戦争で死んだ(億人・累計)': round(war_deaths / 1e8, 2), '飢えで死んだ(億人・累計)': round(famine_deaths / 1e8, 2),
           'スタンピード': [nst, round(stamp_deaths / 1e4, 1)], '人口 最小(億人)': round(min(x[5] for x in summ), 2), '秒': round(time.time() - t0, 1)}
    print(json.dumps(out, ensure_ascii=False))
    if os.environ.get('FM_WAR_SERIES'): json.dump(dict(series=series, log=[list(x) for x in log if x[1] != '集計'], nat=[{k_: (list(v) if isinstance(v, tuple) else v) for k_, v in n_.items()} for n_ in nat]), open(os.environ['FM_WAR_SERIES'], 'w'))   # 国ごとの人口の割合(毎年)と出来事
    if png:
        from PIL import Image
        pal = (np.random.default_rng(3).uniform(60, 240, (len(nat) + 1, 3))).astype(np.uint8)
        ims = []
        for y in sorted(snaps):
            o = snaps[y]; im = np.where((o >= 0)[..., None], pal[np.maximum(o, 0)], np.where(landc[..., None], 40, 15)).astype(np.uint8)
            for k, n_ in enumerate(nat):
                if (o == k).any() and o[n_['cap']] == k: im[max(n_['cap'][0] - 1, 0):n_['cap'][0] + 2, max(n_['cap'][1] - 1, 0):n_['cap'][1] + 2] = 255
            ims.append(Image.fromarray(im).resize((700, 350), Image.NEAREST))
        c = Image.new('RGB', (1404, 704), 'white')
        for k, im in enumerate(ims[:4]): c.paste(im, ((k % 2) * 704, (k // 2) * 354))
        c.save(png)

if __name__ == '__main__':
    main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 300, sys.argv[3] if len(sys.argv) > 3 else None)
