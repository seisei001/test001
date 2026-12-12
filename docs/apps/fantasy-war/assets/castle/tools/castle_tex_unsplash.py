# 石と木の素材絵: ユーザーが Unsplash から保存した写真5枚を切り出し、繰り返し貼っても
# つなぎ目が目立たないように整える。元の写真はリポジトリに入れない。
# 使い方: python3 -I castle_tex_unsplash.py <写真の置き場> <出力の置き場>
import sys, glob, os, numpy as np
from PIL import Image, ImageFilter, ImageDraw
src, out = sys.argv[1], sys.argv[2]
# 出力名: (写真の名前の一部, 切り出す範囲, 回す角度, 仕上げの明るさの平均, 仕上げの大きさ)
MAP = {
 'wall':   ('philippa-lowe-yzzGrk9Wjfc',      (56, 400, 1456, 1800), 0, 112, 1024),
 'rubble': ('james-park-byusInyc910',         (430, 0, 2147, 1717),   0, 72, 1024),
 'cobble': ('etienne-girardet-tanX_eNYfI4',   (300, 100, 1712, 1512), 0, 104, 1024),
 'gate':   ('joshua-bartell-6vvIBTvL90A',     (430, 0, 2147, 1717),  90, 52, 512),
 'plank':  ('michael-oeser-V5nGhxuovig',      (430, 0, 2147, 1717),   0, 92, 1024),
}
def seamless(a, k=2.6):
    n = a.shape[0]
    t = np.linspace(0, 1, n, endpoint=False) + 0.5 / n
    w = np.clip(np.sin(np.pi * t) * k, 0, 1)   # 端の近くだけ、半分ずらした絵と混ぜる
    c = a * w[None, :, None] + np.roll(a, n // 2, 1) * (1 - w[None, :, None])
    return c * w[:, None, None] + np.roll(c, n // 2, 0) * (1 - w[:, None, None])
def flatten(a, r=200, p=.6):
    lum = a.mean(2)
    bl = np.asarray(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) + 1
    return np.clip(a * ((bl.mean() / bl) ** p)[..., None], 0, 255)
def tame(a, z=2.0):
    # 地衣の白い点のような、際立って明るい所を周りの色へ寄せる(繰り返したときに目立つため)
    lum = a.mean(2); th = lum.mean() + z * lum.std()
    bl = np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.uint8)).filter(ImageFilter.GaussianBlur(12))) for i in range(3)], 2).astype(np.float32)
    w = np.clip((lum - th) / 40, 0, 1)[..., None]
    return a * (1 - w) + np.minimum(a, bl) * w
def gate_iron(im):
    # 門の扉らしく、黒い鉄の帯と鋲を等間隔に描き足す(繰り返しても途切れない間隔)
    d = ImageDraw.Draw(im); n = im.width
    for k in range(4):
        y = int((k + .5) * n / 4)
        d.rectangle((0, y - 10, n, y + 10), fill=(26, 24, 23))
        d.line((0, y - 10, n, y - 10), fill=(60, 56, 52), width=2)
        for x in range(16, n, 32):
            d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=(70, 66, 60))
    return im
for name, (key, box, rot, mean, size) in MAP.items():
    f = glob.glob(os.path.join(src, '*' + key + '*'))[0]
    im = Image.open(f).convert('RGB').crop(box)
    if rot: im = im.rotate(rot, expand=True)
    im = im.resize((1024, 1024), Image.LANCZOS)
    a = tame(flatten(np.asarray(im).astype(np.float32)))
    a = np.clip(a * (mean / a.mean()), 0, 255)
    o = Image.fromarray(seamless(a).astype(np.uint8)).resize((size, size), Image.LANCZOS)
    if name == 'gate': o = gate_iron(o)
    if name == 'plank':
        # 家の壁は 1枚=3m で貼るので、板の幅が実物(30cm 前後)に近づくよう、半分の大きさで2×2に並べる
        q = o.resize((size // 2, size // 2), Image.LANCZOS); o = Image.new('RGB', (size, size))
        for x in (0, size // 2):
            for y in (0, size // 2): o.paste(q, (x, y))
    o.save(os.path.join(out, 'castle_' + name + '.jpg'), quality=78, optimize=True)
    print('ok', name)
