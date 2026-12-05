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
    # 地脈の太さ(12-06 ユーザー「地脈は少し太く」): 中心線を1マス太らせ、濃い所(その元素の濃さ1以上)はさらに1マス太らせる(半分の解像度で)
    vz = []
    for k in range(4):
        v = z['veins'][k] if 'veins' in z.files else np.zeros((h, w), bool)
        TH = int(os.environ.get('VEIN_THICK', '0'))   # 太らせる量(半分の解像度のマス)。12-06: 1にすると網が細かすぎて陸がほぼ埋まった(陸の約9割)ので、網を粗くするまで0
        v1 = ndi.binary_dilation(v, iterations=TH) if TH else v; v2 = (ndi.binary_dilation(v, iterations=TH + 1) & (f[k] >= 1.0)) if TH else v
        vz.append(up((v1 | v2).astype(np.uint8), 0) > 0)
    veins = np.stack(vz)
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
