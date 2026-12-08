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
from pop_test import coarse, B, H, W, BIRTH, DEATH, PER_HEAD, SPOIL, WEATHER_SD, WEATHER_RHO
NNAT, CAP_SEP_KM = 14, 1500
ARMY_SHARE, ATTACK_RATIO, ATTACK_P, PEACE_P = 0.01, 1.3, 0.06, 0.3
CTRL_KM, SPLIT_P = 2000, 0.05

def main(d, yrs=300, png=None, seed=7):
    t0 = time.time(); rng = np.random.default_rng(seed)
    ec = np.load(os.path.join(d, 'econ.npz')); kmpx = 40075 / 1400
    la = np.deg2rad(90 - (np.arange(700) + .5) * 180 / 700); area = (kmpx ** 2 * np.cos(la))[:, None] * np.ones((1, 1400))
    us = ec['usable'].astype(np.float64); people0 = ec['people'].astype(np.float64)
    feed_year = (ec['food_year'].astype(np.float64) + ec['pasture'] + ec['fish']) * us * area
    cult = people0.sum() * PER_HEAD / max(feed_year.sum(), 1)
    fm = ec['food_month'].astype(np.float64); share = fm / np.maximum(fm.sum(0), 1e-9)
    crop_m = coarse((ec['food_year'].astype(np.float64) * us * area * cult)[None] * share)
    other_m = coarse((ec['pasture'] + ec['fish']).astype(np.float64) * us * area * cult) / 12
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
    nat = [dict(cap=c, mil=rng.uniform(0.6, 1.4), agg=rng.uniform(0.3, 1.7), train=1.0, alive=True) for c in caps]
    series = []; wars = set(); war_deaths = 0.0; famine_deaths = 0.0; stamp_deaths = 0.0; nst = 0; log = []; snaps = {}
    def army(k):
        m = O == k; dcap = dist_km(None, nat[k]['cap']); ctrl = np.exp(-dcap / CTRL_KM)
        return (P[m] * ctrl[m]).sum() * ARMY_SHARE * nat[k]['mil'] * nat[k]['train']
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
                    if A[x] > ATTACK_RATIO * A[y] and rng.random() < ATTACK_P * nat[x]['agg']: wars.add((a, b)); log.append((t // 12, '宣戦', x, y)); break
            for (a, b) in list(wars):
                if not (nat[a]['alive'] and nat[b]['alive']) or (a, b) not in nb: wars.discard((a, b)); continue
                pa = A[a] ** 2 / (A[a] ** 2 + A[b] ** 2 + 1e-9); win, lose = (a, b) if rng.random() < pa else (b, a)
                # 国境の区画(負けた側で勝った側に接する所)を2区画ぶん取る
                front = np.zeros((H, W), bool)
                for sh in ((1, 0), (-1, 0), (0, 1), (0, -1)): front |= (O == lose) & (np.roll(O, sh, (0, 1)) == win)
                band = front.copy()
                for sh in ((1, 0), (-1, 0), (0, 1), (0, -1)): band |= (np.roll(front, sh, (0, 1)) & (O == lose))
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
            for k in alive:                                                           # 分裂(遠い所に人口の4割以上)
                if not nat[k]['alive']: continue
                mk = O == k; dcap = dist_km(None, nat[k]['cap']); far = mk & (dcap > CTRL_KM)
                if P[mk].sum() > 0 and P[far].sum() / P[mk].sum() > 0.4 and rng.random() < SPLIT_P:
                    f = np.argmax(np.where(far, P, -1)); nc = divmod(int(f), W); dn = dist_km(None, nc)
                    newm = mk & (dn < dcap); nat.append(dict(cap=nc, mil=rng.uniform(0.6, 1.4), agg=rng.uniform(0.3, 1.7), train=nat[k]['train'], alive=True))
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
    if os.environ.get('FM_WAR_SERIES'): json.dump(dict(series=series, log=[list(x) for x in log if x[1] != '集計']), open(os.environ['FM_WAR_SERIES'], 'w'))   # 国ごとの人口の割合(毎年)と出来事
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
