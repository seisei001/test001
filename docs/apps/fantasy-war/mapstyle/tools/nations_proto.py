# シミュレーターの部品: 人口と国の原型(時間ゼロの国)(12-09 04:5x ユーザー回答「11-25を優先=国はシミュレーターだけ」→ 一本のアプリ(地図データ)には入れない。世界フォルダを読んで国を作り、3D表示の「国」の層にも出せる)
# 元の指示(12-09 04:44 ユーザー「土台が作ったデータを元に人口を出して国の原型をつくり、初期世界地図をつくる作業に戻ろう。最初に精緻過ぎるデータは設計の進化を阻害する」)
# 精緻にしない。国の人気・人の移動・財力・治安は今後の課題(先送り 12-09 04:44)。
# 考え方(数式なし):
#  ・人の人口: 経済の素の「養える人の数」(総人口の目標 3.7億に合わせたもの)をそのまま使う。
#  ・国の数(確定 11-14): 人間12国+湖の連邦+商業都市国家+亜人の国。
#    人間12国: 人の多い所(約100kmでならした人口の山)に、互いに約1500km以上離して首都を置く。
#    (国の届く遠さは歩きにくさで約5000km分。山・荒れ地は重いので実際は短い)
#    湖の連邦: 一番大きな湖の岸で人の多い所を首都に、岸から約400kmまで。商業都市国家: 良い港の要所のうち人の多い所に、約150kmだけ。
#  ・国の土地: 首都から「歩きにくさ」を足しながら広げ、一番近い首都の国にする(山・急な坂・大河を越えるのは遠い=自然な国境)。遠すぎる所(歩きにくさで約5000km分を超える所)は無主の地(辺境)。
#  ・亜人(確定: 辺境ほど割合が増える・7割を超えた地域は亜人の国・強いが数が少ない): 首都から遠い所(届く遠さの7割より先)ほど亜人の割合を増やし(最大9割)、密度は人の半分。
#    亜人が7割を超えるまとまった地域のうち人口の多い3つまでを亜人の国にする。総人口には亜人を足す(人の人口/亜人を含む総人口の2つを持つ・確定 12-06)。
#  ・国の型(試験台 rise_fall_test と同じ判定): 帝国/封建/遊牧/商業/辺境/宗教/部族/亜人。
# 出力: nations.npz(owner=国の番号 -1無主・human・ajin)・nations.json(国の一覧)・nations_overlay.png(3D表示に重ねる国境と首都)・nations.png(確認の絵)
# 使い方: python3 -I nations_proto.py <世界フォルダ>
import sys, os, json, time, heapq, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import food_table as FT                                  # 採れる量の窓口(12-10 案A・e-foodtable)
from scipy import ndimage as ndi
from PIL import Image, ImageDraw
from numba import njit
H, W = 700, 1400
N_HUMAN, CAP_SEP_KM, REACH_KM, LAKE_KM, CITY_KM, AJIN_N, AJIN_DENS = 12, 1500, 5000, 400, 150, 3, 0.5   # REACH=歩きにくさで数えた国の届く遠さ(平地なら約5000km。山や荒れ地は数倍の重み)

@njit(cache=True)
def reach(cost, seeds_r, seeds_c, seeds_id, limit_km, dx, dy):
    """首都から歩きにくさを足しながら広げる(8方向)。返す: 一番近い首都の番号・そこまでの歩きにくさ(km相当)"""
    H, W = cost.shape; D = np.full((H, W), 1e18); O = np.full((H, W), -1, np.int32)
    hp = [(0.0, np.int64(0), np.int64(0))]; hp.pop()
    for k in range(len(seeds_r)):
        r = seeds_r[k]; c = seeds_c[k]; D[r, c] = 0.0; O[r, c] = seeds_id[k]; heapq.heappush(hp, (0.0, np.int64(r), np.int64(c)))
    while len(hp) > 0:
        d, r, c = heapq.heappop(hp)
        if d > D[r, c]: continue
        lim = limit_km[O[r, c]]
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                if di == 0 and dj == 0: continue
                rr = r + di
                if rr < 0 or rr >= H: continue
                cc = (c + dj) % W
                if cost[rr, cc] <= 0: continue
                step = np.sqrt((di * dy) ** 2 + (dj * 0.5 * (dx[r] + dx[rr])) ** 2) * 0.5 * (cost[r, c] + cost[rr, cc])
                nd = d + step
                if nd < D[rr, cc] and nd <= lim:
                    D[rr, cc] = nd; O[rr, cc] = O[r, c]; heapq.heappush(hp, (nd, np.int64(rr), np.int64(cc)))
    return O, D

def main(d):
    t0 = time.time(); rng = np.random.default_rng(12345)
    ec = np.load(os.path.join(d, 'econ.npz')); tz = np.load(os.path.join(d, 'terrain.npz')); kind = np.load(os.path.join(d, 'climate', 'map.npz'))['kind']
    kmpx = float(tz['km_per_px']); el = tz['elev_m'].astype(np.float32)
    bio = np.array(Image.open(os.path.join(d, 'climate', 'world-data.png')))[..., 1]
    nodes = json.load(open(os.path.join(d, 'nodes.json')))['nodes']
    la = np.deg2rad(90 - (np.arange(H) + .5) * 180 / H); lo = np.deg2rad((np.arange(W) + .5) * 360 / W)
    LA, LO = np.meshgrid(la, lo, indexing='ij'); XYZ = np.stack([np.cos(LA) * np.cos(LO), np.cos(LA) * np.sin(LO), np.sin(LA)], -1)
    def dkm(r, c): return np.arccos(np.clip(XYZ @ XYZ[r, c], -1, 1)) * 6371 * kmpx / (40075 / W)
    area = (kmpx ** 2) * np.cos(LA)
    ppl = ec['people'].astype(np.float64); band = ec['band']
    land = (kind == 0) | (kind == 4); habit = land & (ec['usable'] > 0) & (FT.load(d).crop_year() > 0.5)
    # 歩きにくさ(1=平地): 坂・高い山・大河・人の住めない土地
    slope = np.maximum(np.abs(np.roll(el, 1, 0) - el), np.abs(np.roll(el, 1, 1) - el) / np.maximum(np.cos(LA), 0.05)) / kmpx
    cost = 1 + np.clip(slope / 15, 0, 6) + 4 * (el > 2500) + 2 * (kind == 4) + 1.5 * (~habit)
    cost = np.where(land, cost, 0).astype(np.float64)                                # 海と湖は渡らない
    # 首都: 人間12国
    sm = ndi.gaussian_filter(ppl, 3.5, mode=['nearest', 'wrap']); caps = []
    for f in np.argsort(sm.ravel())[::-1]:
        r, c = divmod(int(f), W)
        if not habit[r, c]: continue
        if all(dkm(*cp)[r, c] > CAP_SEP_KM for cp, _ in caps): caps.append(((r, c), '人'))
        if len(caps) >= N_HUMAN: break
    # 湖の連邦: 一番大きな湖の岸
    lab, n = ndi.label(kind == 2); extra = []
    if n:
        sz = ndi.sum(np.ones_like(lab), lab, np.arange(1, n + 1)); big = 1 + int(np.argmax(sz))
        shore = habit & ndi.binary_dilation(lab == big, iterations=2)
        if shore.any():
            f = np.argmax(np.where(shore, sm, -1)); extra.append((divmod(int(f), W), '湖の連邦'))
    # 商業都市国家: 港の要所で人の多い所(ほかの首都から600km以上)
    ports = sorted([n_ for n_ in nodes if n_['kind'] == '港'], key=lambda n_: -sm[n_['row'], n_['col']])
    for n_ in ports:
        r, c = n_['row'], n_['col']
        if habit[r, c] and all(dkm(*cp)[r, c] > 600 for cp, _ in caps + extra): extra.append(((r, c), '商業都市国家')); break
    allc = caps + extra
    lim = np.array([REACH_KM if t == '人' else (LAKE_KM * 1.5 if t == '湖の連邦' else CITY_KM) for _, t in allc], np.float64)
    dxkm = np.maximum(kmpx * np.cos(la), kmpx * 0.05)
    O, D = reach(cost, np.array([p[0] for p, _ in allc]), np.array([p[1] for p, _ in allc]), np.arange(len(allc), dtype=np.int32), lim, dxkm, kmpx)
    O[~habit] = -1
    # 亜人: 首都から遠い所ほど割合が増える(歩きにくさで REACH の7割から増え、届かない所は9割)=辺境だけ
    far = np.where(O >= 0, np.clip((D / REACH_KM - 0.7) / 0.3, 0, 1), 1.0)
    ajin_share = np.where(habit & (band == 1), 0.9 * far, 0.0)                      # 魔力が中くらいの土地に住む(確定「亜人は中間」)
    human = ppl * (1 - ajin_share); ajin = ppl * ajin_share * AJIN_DENS
    k_ = ppl.sum() / max(human.sum() + ajin.sum(), 1); human *= k_; ajin *= k_          # 人と亜人の合計を世界人口の目標(地球と同等 約4.4億)にそろえる(12-09 05:05 ユーザー)
    # 亜人が7割を超えるまとまった地域 → 亜人の国(人口の多い3つまで)
    al, an = ndi.label(ajin_share > 0.7)
    if an:
        ps = ndi.sum(ajin, al, np.arange(1, an + 1)); top = np.argsort(ps)[::-1][:AJIN_N]
        for t in top:
            if ps[t] < 2e5: continue                                                 # 20万人に満たない所は国にしない(部族のまま)
            m = al == t + 1; f = np.argmax(np.where(m, ajin, -1)); k = len(allc); allc.append((divmod(int(f), W), '亜人')); O[m] = k
    # 国の型(試験台と同じ考え)
    steppe = np.isin(bio, (2, 3, 4)); forest = np.isin(bio, (5, 6, 7, 8, 9)); wa = ec['water_access'].astype(np.float32)
    nest = band == 3; city = band == 4
    near_nest = ndi.distance_transform_edt(~nest) * kmpx < 500; city_near = ndi.distance_transform_edt(~city) * kmpx < 120
    med = np.median(ppl[habit] / area[habit])
    def classify(k):
        tag = allc[k][1]
        if tag in ('湖の連邦', '商業都市国家', '亜人'): return {'湖の連邦': '商業', '商業都市国家': '商業', '亜人': '亜人'}[tag]
        m = O == k; pd = ppl[m].sum() / max(area[m].sum(), 1); r, c = allc[k][0]
        if steppe[m].mean() > 0.25 and pd < med: return '遊牧'
        if city_near[r, c] and rng.random() < 0.3: return '宗教'
        if human[m].sum() / human[habit].sum() > 0.08 and wa[m].mean() > 0.4: return '帝国'
        if near_nest[m].mean() > 0.35: return '辺境'
        if pd < med * 0.6 and forest[m].mean() > 0.4: return '部族'
        return '封建'
    nat = []
    for k, ((r, c), tag) in enumerate(allc):
        m = O == k
        nat.append(dict(id=k, 名前='国%d' % (k + 1), 区分=tag, 型=classify(k), 首都=dict(row=int(r), col=int(c), lat=round(float(np.rad2deg(la[r])), 2), lon=round(float(np.rad2deg(lo[c])), 2)),
                        人の人口=int(human[m].sum()), 亜人の人口=int(ajin[m].sum()), 面積km2=int(area[m].sum()), 魔力だまり=int(ndi.label(m & (band >= 3))[1])))
    wild = habit & (O < 0)
    summ = {'人の人口(億)': round(float(human.sum()) / 1e8, 2), '亜人の人口(億)': round(float(ajin.sum()) / 1e8, 2), '総人口(億・亜人を含む)': round(float(human.sum() + ajin.sum()) / 1e8, 2),
            '国の数': len(nat), '国の型': dict(sorted({t: sum(1 for x in nat if x['型'] == t) for t in {x['型'] for x in nat}}.items())),
            '無主の地(人の住める陸のうち)': round(float(area[wild].sum() / area[habit].sum()), 3), '国に住む人の割合': round(float(human[O >= 0].sum() / human.sum()), 3),
            '一番大きな国の人口の割合': round(max(x['人の人口'] + x['亜人の人口'] for x in nat) / float(human.sum() + ajin.sum()), 3)}
    np.savez_compressed(os.path.join(d, 'nations.npz'), owner=O.astype(np.int16), human=human.astype(np.float32), ajin=ajin.astype(np.float32), ajin_share=ajin_share.astype(np.float16),
                        note='段7 国の原型(12-09)。owner=国の番号(-1=無主の地)・human=人の人口・ajin=亜人の人口(マスごと)・ajin_share=亜人の割合。国の人気・移動・財力・治安は先送り')
    json.dump(dict(要約=summ, 国=nat), open(os.path.join(d, 'nations.json'), 'w'), ensure_ascii=False, indent=1)
    # 3D表示に重ねる絵: 国境の線(濃い赤茶)・首都(白に黒の縁)・国ごとの薄い色・無主の地は塗らない
    pal = np.random.default_rng(7).uniform(80, 230, (len(nat), 3))
    ov = np.zeros((H, W, 4), np.uint8)
    own = O >= 0; ov[own, :3] = pal[O[own]].astype(np.uint8); ov[own, 3] = 55
    edge = np.zeros((H, W), bool)
    for sh in ((1, 0), (0, 1)):
        o2 = np.roll(O, sh, (0, 1)); e_ = (O != o2) & ((O >= 0) | (o2 >= 0)) & (habit | np.roll(habit, sh, (0, 1)))
        if sh[0] == 1: e_[0] = False
        edge |= e_
    ov[edge] = (110, 30, 20, 230)
    big_ov = Image.fromarray(ov).resize((2800, 1400), Image.NEAREST); dr = ImageDraw.Draw(big_ov)
    for x in nat:
        y_, x_ = x['首都']['row'] * 2, x['首都']['col'] * 2
        dr.ellipse((x_ - 6, y_ - 6, x_ + 6, y_ + 6), fill=(255, 255, 255, 255), outline=(20, 20, 20, 255), width=2)
    big_ov.save(os.path.join(d, 'nations_overlay.png'))
    pic = os.path.join(d, 'draw', 'world-picture.png')
    if os.path.exists(pic):
        base = Image.open(pic).convert('RGBA').resize((2800, 1400)); Image.alpha_composite(base, big_ov).convert('RGB').save(os.path.join(d, 'nations.png'))
    summ['秒'] = round(time.time() - t0, 1); print(json.dumps(summ, ensure_ascii=False))

if __name__ == '__main__':
    main(sys.argv[1])
