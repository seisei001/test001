"""街の層の絵(3D表示 world3d.html の「街」で重ねる)。

townsim.py の結果(town/)を読み、2800x1400 の透明な絵にする。
- 文化圏: 薄い色と境目の線。混ざる帯は少し濃く。
- 街: 段階で大きさを変えた点(市場町=小・都市=中・大都市=大・首都=二重丸)。城のある街は四角の印。
- 見せる文化圏(summary の番号)は、ほかより濃く塗る。

使い方: python3 -I town_overlay.py <世界のフォルダ> <出力の png>
"""
import sys, os, json, numpy as np
from PIL import Image, ImageDraw

PAL = [(230, 90, 70), (70, 150, 220), (240, 190, 60), (120, 190, 90), (180, 110, 210), (60, 190, 180), (230, 140, 180), (150, 120, 70),
       (100, 110, 220), (210, 210, 90), (220, 120, 40), (90, 200, 140), (200, 80, 140), (140, 170, 230), (180, 180, 180), (110, 160, 60),
       (240, 150, 110), (80, 120, 150), (190, 150, 230), (160, 60, 60)]


def main(d, out, scale=2):
    td = os.path.join(d, 'town')
    O = np.load(os.path.join(td, 'cultures.npz'))['owner'].astype(int)
    mix = np.load(os.path.join(td, 'cultures.npz'))['mix'].astype(np.float32)
    summ = json.load(open(os.path.join(td, 'summary.json'), encoding='utf-8'))
    towns = json.load(open(os.path.join(td, 'towns.json'), encoding='utf-8'))['街']
    show = summ['見せる文化圏']['番号']
    H, W = O.shape
    rgba = np.zeros((H, W, 4), np.uint8)
    pal = np.array(PAL, np.uint8)
    land = O >= 0
    rgba[land, :3] = pal[O[land] % len(PAL)]
    a = np.where(O == show, 70, 38) + (mix * 80).astype(int)
    rgba[..., 3] = np.where(land, a, 0).astype(np.uint8)
    edge = np.zeros((H, W), bool)
    for ax in (0, 1):
        nb = np.roll(O, 1, ax); edge |= land & (nb >= 0) & (nb != O)
    rgba[edge] = (40, 30, 30, 200)
    im = Image.fromarray(rgba, 'RGBA').resize((W * scale, H * scale), Image.NEAREST)
    dr = ImageDraw.Draw(im)
    R = {2: 0.9, 3: 2.0, 4: 3.2, 5: 4.2}
    for t in sorted(towns, key=lambda t: t['段階']):
        x, y = t['x'] * scale, t['y'] * scale; r = R[t['段階']] * scale / 2
        col = (255, 250, 235, 255) if t['文化圏'] == show else (245, 240, 225, 200)
        if t['段階'] == 2:
            dr.point((x, y), fill=col); continue
        dr.ellipse((x - r, y - r, x + r, y + r), fill=col, outline=(30, 20, 20, 255))
        if t['段階'] == 5: dr.ellipse((x - r * 1.8, y - r * 1.8, x + r * 1.8, y + r * 1.8), outline=(30, 20, 20, 255), width=2)
        if t['城'] and t['段階'] >= 3: dr.rectangle((x + r, y - r * 1.6, x + r * 1.8, y - r * 0.8), fill=(90, 40, 30, 255))
    im.save(out)
    print(out, im.size)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
