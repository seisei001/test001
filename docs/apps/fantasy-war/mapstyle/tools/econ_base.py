# 段6 経済の素(12-07 ユーザー「進めて」。設計=sekai-hex/design/world_pipeline_plan.md §10)
# 決まり(12-07 17:36 ユーザー確定): 精緻にしない。食べ物=中世の作物の採れる量 × 地の魔力の押し上げ(1.0〜1.2倍・上限+20%)。
# 作るもの(マスごと・生成で1回):
#  1 食べ物の量(月ごと12枚と年): 暖かさ(月平均5℃を超える分)×水(地面に届く水+川や湖の近くの水引き÷潜在蒸発)×平らさ×群系の土と耕しやすさ×地の魔力の押し上げ
#    中世の麦の目安=よく育つ所で1ヘクタールに約0.6トン(一般知識の概数)。暖かく湿った所は二度作り(最大1.6倍)。
#  2 自然の恵み(植物の伸び): 群系ごとの純一次生産(Whittaker と Likens の表・熱帯雨林=1)。魔物の餌と狩りのもと(気候は掛けない=二重にしない)
#  3 狩りの恵み: 魔力の薄い地 × 自然の恵み(弱い生き物と下級の魔物=狩人の稼ぎ)
#  4 水運への近さ: 船の通れる川(深さ1.5m以上)・海岸・湖までの距離。約100kmで弱まる。船の通れる月の数も持つ(渇水期)
#  5 要所の候補(nodes.json): 河口・大河の合流・渡り場・良い港・峠(峠は候補だけ。段8で道が通った所だけ残す)
#  6 魔力の恵み: 魔力量(magic.npz の mana)・魔導石の出所(だまりからの距離)
# 使い方: python3 -I econ_base.py <世界フォルダ>   (climate/・magic.npz・terrain.npz を読む → econ.npz・nodes.json・econ.png)
import sys, os, json, time, numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'climate_gauss'))
from world_water import river_state
H, W = 700, 1400
# 群系(Azgaar番号) 0海 1暑い砂漠 2寒い砂漠 3サバンナ 4草原 5熱帯季節林 6温帯落葉樹林 7熱帯雨林 8温帯雨林 9タイガ 10ツンドラ 11氷河 12湿地
SOIL = np.array([0, .7, .5, .6, 1.0, .7, .9, .35, .6, .4, .05, 0, .5])            # 土と耕しやすさ(簡易の目安・§10-1②)
NPP = np.array([0, .04, .04, .41, .27, .73, .55, 1.0, .59, .36, .06, 0, .91])      # 自然の恵み(§10-1①)
T_HA = 0.6                                                                           # 中世の麦: よく育つ所の1ヘクタールあたりトン(概数)
SEASON_MIN, SEASON_CAP, TROP_A, TROP_T = 1.0, 1.4, 0.8, 14.0                     # 地球に合わせた値(12-08)
BOOST = 0.2                                                                          # 地の魔力の押し上げの上限(+20%)

def up2(a): return np.repeat(np.repeat(a, 2, -2), 2, -1)                             # 気候(半分の細かさ)→地図の細かさ
def unitvec():
    la = np.deg2rad(90 - (np.arange(H) + .5) * 180 / H); lo = np.deg2rad((np.arange(W) + .5) * 360 / W)
    LA, LO = np.meshgrid(la, lo, indexing='ij'); return LA, np.stack([np.cos(LA) * np.cos(LO), np.cos(LA) * np.sin(LO), np.sin(LA)], -1)
def roll_or(m, r=1):
    o = m.copy()
    for di in range(-r, r + 1):
        for dj in range(-r, r + 1):
            if di or dj: o |= np.roll(np.roll(m, di, 0), dj, 1) & (np.abs(np.arange(H) - 0)[:, None] >= 0)
    return o

def main(d):
    t0 = time.time(); cd = os.path.join(d, 'climate')
    cb = np.load(os.path.join(cd, 'climate_base.npz')); wz = np.load(os.path.join(cd, 'water.npz')); kind = np.load(os.path.join(cd, 'map.npz'))['kind']
    tz = np.load(os.path.join(d, 'terrain.npz')); el = tz['elev_m'].astype(np.float32); kmpx = float(tz['km_per_px'])
    mg = np.load(os.path.join(d, 'magic.npz')); pools = json.load(open(os.path.join(d, 'pools.json')))['pools']
    bio = np.array(Image.open(os.path.join(cd, 'world-data.png')))[..., 1].astype(int); bio = np.clip(bio, 0, 12)
    LA, P = unitvec(); km_rad = 6371.0 * kmpx / (40075.0 / W)
    sea = kind == 1; lake = kind == 2; river = kind == 4; land = (kind == 0) | river | (kind == 5)
    # 1 食べ物の量
    T = up2(cb['T_mean'].astype(np.float32)); liq = up2(cb['liquid'].astype(np.float32)); pet = up2(cb['PET'].astype(np.float32))
    warm = np.clip((T - 5) / 15, 0, 1)                                              # 5℃で0・20℃以上で満
    irr = ndi.binary_dilation(river | lake, iterations=1)                           # 川・湖のすぐそば=水引き
    wat = np.clip(liq / np.maximum(pet, 1), 0, 1); wat = np.where(irr[None], np.maximum(wat, 0.8), wat)
    grow = warm * wat                                                               # 月ごとの育ち(0〜1)
    # 地球に合わせた式(12-08 ユーザー「地球に合わせた式を考案して」): 地球の観測の気候に当て、1500年の人口の緯度帯の割合に合うように決めた
    season = np.clip((grow.sum(0) - SEASON_MIN) / (6 - SEASON_MIN), 0, SEASON_CAP)   # よい月が1つ分より短いと実らない・よい月6つで一度の収穫・それ以上は二度作り(最大1.4)
    tcold = T.min(0); trop = 1 - TROP_A * np.clip((tcold - TROP_T) / 8, 0, 1)      # 冬の無い所の弱さ(やせた土・病気・害虫をまとめて): 一番寒い月14℃から弱まり、22℃以上で0.2倍
    dy = np.abs(np.roll(el, 1, 0) - el); dx = np.abs(np.roll(el, 1, 1) - el) / np.maximum(np.cos(LA), 0.05)
    slope = np.maximum(dy, dx) / kmpx                                               # m/km
    flat = 1 / (1 + (slope / 25) ** 2)
    earth = mg['elem'][0].astype(np.float32)                                         # 地の元素の濃さ(平均0・標準偏差1)
    boost = 1 + BOOST * np.clip(earth / 2, 0, 1)                                     # 濃さ+2で上限1.2倍。薄くても下げない(1.0〜1.2)
    k = SOIL[bio] * flat * boost * trop * land * (kind != 5)
    share = grow / np.maximum(grow.sum(0), 1e-6)                                    # 年の収穫を月に配る割合(育った月に採れる)
    food_year = T_HA * 100 * season * k                                             # トン/km2/年(耕せる土地を全部耕した時の上限の目安)
    food_month = (food_year[None] * share).astype(np.float16)
    # 2・3 自然の恵みと狩り
    npp = (NPP[bio] * land).astype(np.float32)
    hunt = (npp * mg['thin']).astype(np.float32)
    # 4 水運への近さ
    ws = river_state(wz); depth_m = np.stack([river_state(wz, m)[1] for m in range(12)], 1)
    ri = wz['river_idx']; navi = ws[1] >= 1.5; nav_months = (depth_m >= 1.5).sum(1)
    nm = np.zeros(H * W, np.int8); nm[ri] = nav_months; nav_mon = nm.reshape(H, W)
    navmask = np.zeros(H * W, bool); navmask[ri[navi]] = True; navmask = navmask.reshape(H, W)
    coast = sea & ndi.binary_dilation(land)
    water_route = navmask | coast | (lake & ndi.binary_dilation(land))
    dist = np.full((H, W), 9999.0, np.float32)
    if water_route.any():
        tr = cKDTree(P[water_route]); dd = tr.query(P[land])[0] * km_rad; dist[land] = dd
    access = np.where(land, np.exp(-dist / 100), 0).astype(np.float32)
    # 6 魔力の恵み
    mana = mg['mana'].astype(np.float32)
    pm = mg['pools'] > 0; pdist = np.full((H, W), 9999.0, np.float32)
    if pm.any(): pdist[land] = cKDTree(P[pm]).query(P[land])[0] * km_rad
    # 5 要所の候補
    nodes = []
    q = wz['river_q_year']; rr, rc = np.divmod(ri, W)
    tyear = T.mean(0); ok = (kind.ravel()[ri] != 5) & (tyear.ravel()[ri] > -3)          # 氷河の上・凍った土地の川は除く
    pos = np.full(H * W, -1, np.int64); pos[ri] = np.arange(len(ri)); dn = pos[wz['river_down']]   # 流れ先の川の番号(川でない所=海や湖へ出る=-1)
    def add(kind_, i, j, s, **kw): nodes.append(dict(kind=kind_, row=int(i), col=int(j), lat=round(90 - (i + .5) * 180 / H, 2), lon=round((j + .5) * 360 / W, 2), strength=round(float(s), 3), **kw))
    mouth = np.nonzero((dn < 0) & (q >= 500) & ok)[0]                                    # 河口(海や湖へ出る所・流量500m3/秒以上)
    for i in mouth: add('河口', rr[i], rc[i], np.log10(q[i]) / 5, q=int(q[i]))
    big = q >= 300; cnt = np.bincount(dn[big & (dn >= 0)], minlength=len(q))         # 大河の合流(流量300以上が2本以上流れ込む点)
    for i in np.nonzero((cnt >= 2) & ok)[0]: add('合流', rr[i], rc[i], np.log10(q[i]) / 5, q=int(q[i]))
    shallow = (depth_m.min(1) < 1.0) & (q >= 50)                                     # 渡り場: 水の少ない月に浅く(1m未満)なる、そこそこ大きな川(年の流量50m3/秒以上)。多すぎるので流量の大きい順に間引く
    fi = np.nonzero(shallow & ok)[0]; fi = fi[np.argsort(-q[fi])]; taken = np.zeros((H, W), bool)
    for i in fi:
        a, b = rr[i], rc[i]
        if taken[max(a - 7, 0):a + 8, max(b - 7, 0):b + 8].any(): continue                # 約200km おきに1つ
        taken[a, b] = True; add('渡り場', a, b, 0.3 + 0.2 * np.log10(q[i]) / 3, q=int(q[i]))
    seafrac = ndi.uniform_filter(sea.astype(np.float32), 9, mode=['nearest', 'wrap'])
    deep = ndi.binary_dilation(sea & (el < -200), iterations=1)
    port = land & ndi.binary_dilation(sea) & deep & (seafrac > 0.3) & (seafrac < 0.6) & (kind != 5)   # 良い港: 深い海に近く・入り江(まわりの海が3〜6割)
    pi = np.nonzero(port.ravel())[0]; ps = (access * (1 - np.abs(seafrac - 0.45) * 2)).ravel()[pi]; pi = pi[np.argsort(-ps)]; taken[:] = False
    for p_ in pi:
        a, b = divmod(int(p_), W)
        if taken[max(a - 6, 0):a + 7, max(b - 6, 0):b + 7].any(): continue
        taken[a, b] = True; add('港', a, b, float(1 - abs(seafrac[a, b] - 0.45) * 2))
    e2 = ndi.gaussian_filter(el, 1.0, mode=['nearest', 'wrap']); sad = np.zeros((H, W), bool)   # 峠の候補: 山の中の鞍部(ある向きで谷・直角の向きで尾根)
    for (a1, b1), (a2, b2) in (((1, 0), (0, 1)), ((0, 1), (1, 0)), ((1, 1), (1, -1)), ((1, -1), (1, 1))):
        lo_ = (e2 < np.roll(e2, (a1, b1), (0, 1))) & (e2 < np.roll(e2, (-a1, -b1), (0, 1)))
        hi_ = (e2 > np.roll(e2, (a2, b2), (0, 1))) & (e2 > np.roll(e2, (-a2, -b2), (0, 1)))
        sad |= lo_ & hi_
    sad &= land & (el > 1000) & (kind != 5)
    si = np.nonzero(sad.ravel())[0]; taken[:] = False
    for p_ in si[np.argsort(el.ravel()[si])]:
        a, b = divmod(int(p_), W)
        if taken[max(a - 3, 0):a + 4, max(b - 3, 0):b + 4].any(): continue
        taken[a, b] = True; add('峠の候補', a, b, 0.5, elev_m=int(el[a, b]))
    np.savez_compressed(os.path.join(d, 'econ.npz'), food_month=food_month, food_year=food_year.astype(np.float16), npp=npp.astype(np.float16), hunt=hunt.astype(np.float16),
                        water_dist_km=dist.astype(np.float16), water_access=access.astype(np.float16), nav_months=nav_mon, mana=mana.astype(np.float16), pool_dist_km=pdist.astype(np.float16),
                        earth_boost=boost.astype(np.float16),
                        note='経済の素(段6・12-07)。food=トン/km2/年(耕せる土地を全部耕した上限の目安・中世の麦約0.6t/ha×暖かさ×水×平らさ×土×地の魔力1.0〜1.2倍)・food_month=育った月に採れる分・npp=自然の恵み(熱帯雨林=1)・hunt=狩りの恵み(薄い地×npp)・water_*=水運(船の通れる川1.5m以上・海岸・湖まで・100kmで弱まる)・nav_months=川の船の通れる月数・mana=魔力量・pool_dist_km=だまりまで(魔導石の出所)')
    json.dump(dict(nodes=nodes, note='要所の候補(段6)。峠は候補だけ(段8で道が通った所だけ残す)'), open(os.path.join(d, 'nodes.json'), 'w'), ensure_ascii=False, indent=0)
    # 確認の絵: 食べ物(緑の濃さ)・水運の近さ(青み)・要所(点)
    f = np.clip(food_year / 60, 0, 1); img = np.zeros((H, W, 3), np.uint8)
    img[land] = np.stack([60 + 120 * (1 - f), 80 + 170 * f, 60 + 80 * access], -1)[land].astype(np.uint8); img[~land] = (25, 50, 90)
    col = {'河口': (255, 255, 0), '合流': (255, 140, 0), '渡り場': (255, 255, 255), '港': (0, 255, 255), '峠の候補': (255, 0, 255)}
    for n in nodes: img[max(n['row'] - 1, 0):n['row'] + 2, max(n['col'] - 1, 0):n['col'] + 2] = col[n['kind']]
    Image.fromarray(img).save(os.path.join(d, 'econ.png'))
    w = np.cos(LA) * land; tot = (food_year * w).sum() / w.sum()
    cnts = {k_: sum(1 for n in nodes if n['kind'] == k_) for k_ in col}
    top = np.sort((food_year * np.cos(LA))[land])[::-1]; c = np.cumsum(top) / top.sum()
    print(json.dumps({'食べ物 陸の平均 t/km2/年': round(float(tot), 1), '食べ物の半分が採れる陸の割合': round(float((np.searchsorted(c, .5) + 1) / land.sum()), 3),
                      '地の魔力の押し上げ 平均倍': round(float((boost * w).sum() / w.sum()), 3), '水運100km以内の陸': round(float(((dist <= 100) * w).sum() / w.sum()), 3),
                      '船の通れる川のマス': int(navmask.sum()), '要所の候補': cnts, '秒': round(time.time() - t0, 1)}, ensure_ascii=False))
if __name__ == '__main__':
    main(sys.argv[1])
