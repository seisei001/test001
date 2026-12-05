"""魔力の層(地図データ・12-06 ユーザー「魔力の地図は地図でいい」)。mana_vein2 の出力を世界の細かい格子にそろえ、決まった形で magic.npz に置く。
中身: elem(4,H,W)=四元素(地・水・火・風)の濃さ(平均0・標準偏差1・大きいほど濃い)/mana(H,W)=魔力量(4枚の和を標準化)/thin(H,W)=魔力の薄い地(魔力量 −1.5 未満)/
veins(4,H,W)=元素ごとの地脈/pools.json=だまり(強12・中80・弱100・元素の配合)に「水辺か」(海・湖・川から約3マス以内=大都会の候補 11-21確定)を足したもの。
使い方: python3 -I magic_layer.py <manaの前置き> <map.npz> <出力dir>"""
import sys, os, json, numpy as np
from scipy import ndimage as ndi
def main(pre, mapnpz, out):
    z = np.load(pre + '_mana2_fields.npz'); kind = np.load(mapnpz)['kind']; H, W = kind.shape
    f = z['fields'].astype(np.float32); h, w = f.shape[1:]
    up = lambda a, o: ndi.zoom(a, (H / a.shape[0], W / a.shape[1]), order=o)
    elem = np.stack([up(f[k], 1) for k in range(4)]); mana = elem.sum(0) / 2.0          # 独立な4枚の和は標準偏差2 → 標準化
    # 地脈(12-06 ユーザー「地形とある程度合わせたらいい」「地脈は通り道に近いはず」・簡単なやり方): 魔力の濃さから地形の高さを引いた場(低い土地ほど通り道=地脈が寄る)を
    # 大きくならし、上の側の背骨(中心線)を地脈にする。短い切れ端を捨て、魔力の濃い所ほど太くする。元素=その場所で一番濃い元素。
    from skimage.morphology import skeletonize
    tz = os.path.join(os.path.dirname(os.path.dirname(pre)), 'terrain.npz'); lnd = kind != 1
    ev = np.load(tz)['elev_m'].astype(np.float32); ez = (ev - ev[lnd].mean()) / max(ev[lnd].std(), 1.0)
    mzs = elem.sum(0) / 2.0
    # ガウス揺らぎも使う(12-06 05:51 ユーザー「なんで地形だけに頼るのか。ガウス揺らぎも使いなよ」): 場=魔力の濃さ+大きなガウス揺らぎ−地形の高さ×0.5
    rng = np.random.default_rng(int(json.load(open(pre + '_mana2.json'))['seed']) * 7 + 3)
    g = ndi.gaussian_filter(rng.standard_normal((H, W)), 12.0, mode=['nearest', 'wrap']); g = g / max(g.std(), 1e-9)
    F = ndi.gaussian_filter(mzs, 3.0, mode=['nearest', 'wrap']) + float(os.environ.get('VEIN_GAUSS', '1.0')) * g - float(os.environ.get('VEIN_ELEV', '0.5')) * ndi.gaussian_filter(ez, 3.0, mode=['nearest', 'wrap'])
    rid = skeletonize((F > np.quantile(F[lnd], 0.6)) & lnd) & lnd
    lab, n = ndi.label(rid, structure=np.ones((3, 3))); sz = ndi.sum(rid, lab, range(1, n + 1))
    keep = np.isin(lab, 1 + np.nonzero(sz >= int(os.environ.get('VEIN_MINLEN', '25')))[0])   # 25マス(約150km)より短い切れ端は捨てる
    mz = mzs
    v = ndi.binary_dilation(keep, iterations=1) | ndi.binary_dilation(keep & (mz >= 1.0), iterations=2)   # 太さ: 基本3マス・魔力の濃い所は5マス
    v &= lnd; dom = np.argmax(elem, 0)
    veins = np.stack([v & (dom == k) for k in range(4)])
    land = (kind != 1); thin = (mana < -1.5) & land
    water = (kind == 1) | (kind == 2) | (kind == 4); near = ndi.binary_dilation(water, iterations=3)
    j = json.load(open(pre + '_mana2.json')); sx, sy = W / j['size'][0], H / j['size'][1]
    for p in j['pools']:
        y, x = int(p['peak'][1] * sy), int(p['peak'][0] * sx); p['water_side'] = bool(near[min(y, H - 1), min(x, W - 1)])
    os.makedirs(out, exist_ok=True)
    from PIL import Image                                                              # 確認用の絵(陸=薄い茶・海=薄い青・地脈=元素の色)
    img = np.where(land[..., None], np.array([222, 214, 192], np.uint8), np.array([196, 214, 232], np.uint8)).astype(np.uint8)
    for k, col in enumerate([(150, 100, 40), (40, 90, 200), (210, 50, 40), (60, 160, 90)]): img[veins[k] & land] = col
    Image.fromarray(img).save(os.path.join(out, 'magic_veins.png'))
    np.savez_compressed(os.path.join(out, 'magic.npz'), elem=elem.astype(np.float16), mana=mana.astype(np.float16), thin=thin, veins=veins, order=np.array(['地', '水', '火', '風']),
                        note='魔力の層(地図データ)。elem=四元素の濃さ(平均0・標準偏差1)・mana=魔力量(標準化)・thin=魔力の薄い地(−1.5未満)・veins=元素ごとの地脈・だまりは pools.json')
    json.dump(dict(pools=j['pools'], elem_veins=j.get('elem_veins'), note='だまり: tier=強/中/弱・elem=元素ごとの濃さ・water_side=水辺(大都会の候補)'), open(os.path.join(out, 'pools.json'), 'w'), ensure_ascii=False, indent=1)
    t = [p['tier'] for p in j['pools']]; ws = sum(p['water_side'] for p in j['pools'])
    print('魔力の層: だまり 強%d 中%d 弱%d・水辺のだまり%d(強%d)・薄い地 陸の%.1f%%・地脈のマス %d' % (t.count('強'), t.count('中'), t.count('弱'), ws,
          sum(p['water_side'] for p in j['pools'] if p['tier'] == '強'), 100 * thin.sum() / land.sum(), int(veins.any(0).sum())))
if __name__ == '__main__':
    main(*sys.argv[1:4])
