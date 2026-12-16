# 写真集の写真から、継ぎ目のない素材絵を作る(項目 m-collect。2026-12-16 ユーザーが8枚すべて採用)。
# 元の写真: ユーザーのGoogleドライブ「写真」にある、ヨーロッパの村の写真集のページを撮った写真(IMG_9264・9269・9271)。
#   写真集の出版社の許可があると、ユーザーが 2026-12-13 に申告(「出版社の許可があるので使っていいんだよ」)。元の写真はリポジトリに入れない。
# 人や指が写る範囲は使わない。印刷の網点をならし、明るさのむらを弱め、上下左右がつながるように整える。
# 使い方: python3 -I castle_tex_book.py <HEICの置き場> <出力の置き場(assets/castle/tex)>
import sys, os, numpy as np
from pillow_heif import register_heif_opener
from PIL import Image, ImageOps, ImageFilter
register_heif_opener()
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
# 名前: (写真番号, 写真全体に対する切り出し範囲 x0,y0,x1,y1, 明るさの平均, 縦に何回並べるか)
SPEC = {
 'thatch_a':     ('9271', (.4956, .5270, .6096, .5760), 92),
 'thatch_b':     ('9271', (.4804, .5410, .5640, .5865), 104),
 'slate_a':      ('9271', (.1780, .1296, .3340, .1960), 86),
 'slate_b':      ('9271', (.3340, .1296, .4744, .1960), 90),
 'tile_lichen':  ('9264', (.0960, .0906, .2076, .2215), 104),
 'tile_red':     ('9269', (.4200, .0600, .5000, .1050), 118),   # 写真の屋根が小さく、ぼやけは直せない(12-16)。換気口は横の瓦で埋める
 'timber_diag':  ('9264', (.5000, .7540, .8200, .9700), 128),
 'timber_studs': ('9264', (.8360, .5785, .9670, .7180), 140),  # 12-16 改: 柱の傾きを測って縦にそろえてから切る
}
# 候補の名前 → 材料キー(=絵の名前 castle_<キー>.jpg)
KEY = {'thatch_a':'thatch_bk_brown','thatch_b':'thatch_bk_grey','slate_a':'slate_bk_nail','slate_b':'slate_bk_flat',
       'tile_lichen':'tile_bk_lichen','tile_red':'tile_bk_red','timber_diag':'timber_bk_brick','timber_studs':'timber_bk_studs'}
def flatten(a, r, p=.75):
    lum = a.mean(2)
    bl = np.asarray(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) + 1
    return np.clip(a * ((bl.mean() / bl) ** p)[..., None], 0, 255)
def tame(a, z=2.2):
    lum = a.mean(2); th = lum.mean() + z * lum.std()
    bl = np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))) for i in range(3)], 2).astype(np.float32)
    w = np.clip((lum - th) / 30, 0, 1)[..., None]
    return a * (1 - w) + np.minimum(a, bl) * w
def tame_dark(a, z=2.4):
    # 換気口や窓の角のような、際立って暗い点を周りの色へ寄せる(繰り返すと目立つため)
    lum = a.mean(2)
    bl = np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))) for i in range(3)], 2).astype(np.float32)
    d = bl.mean(2) - lum; th = z * d.std()
    w = np.clip((d - th) / 25, 0, 1)[..., None]
    return a * (1 - w) + bl * w
def seamless(a, k=2.4):
    n = a.shape[0]
    t = np.linspace(0, 1, n, endpoint=False) + .5 / n
    w = np.clip(np.sin(np.pi * t) * k, 0, 1)
    c = a * w[None, :, None] + np.roll(a, n // 2, 1) * (1 - w[None, :, None])
    return c * w[:, None, None] + np.roll(c, n // 2, 0) * (1 - w[:, None, None])
def patch_vent(a, r=34):
    # 屋根の換気口(際立って暗い小さな点)を、同じ段の横の瓦で埋める。段が少し斜めなので、
    # 縁がいちばん合うずらし方(横80〜180・縦±24)を探して写す
    lum = np.asarray(Image.fromarray(a.mean(2).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32)
    n = a.shape[0]
    yy, xx = np.meshgrid(np.linspace(-1, 1, 2 * r), np.linspace(-1, 1, 2 * r), indexing='ij')
    d = np.hypot(yy, xx); w = np.clip((1 - d) * 2.5, 0, 1)[..., None]; ring = (d > .75) & (d < 1)
    for _ in range(3):
        y, x = np.unravel_index(lum.argmin(), lum.shape)
        if lum[y, x] > lum.mean() - 1.8 * lum.std(): break
        ys = np.arange(y - r, y + r) % n; xs = np.arange(x - r, x + r) % n
        here = a[np.ix_(ys, xs)]; best = None
        for dx in list(range(80, 181, 4)) + list(range(-180, -79, 4)):
            for dy in range(-24, 25, 2):
                src = a[np.ix_((ys + dy) % n, (xs + dx) % n)]
                e = ((src - here)[ring] ** 2).mean()
                if best is None or e < best[0]: best = (e, src)
        a[np.ix_(ys, xs)] = here * (1 - w) + best[1] * w
        lum[np.ix_(ys, xs)] = lum.mean()
    return a
def shear_upright(c):
    # 柱の傾きを測り、縦にそろえる(列ごとの明るさのばらつきが最大になる傾きを選ぶ)
    best = (0, 0)
    g = c.convert('L'); w, h = g.size
    for k in np.linspace(-.15, .15, 61):
        t = g.transform((w, h), Image.AFFINE, (1, k, -k * h / 2, 0, 1, 0), Image.BILINEAR)
        v = np.asarray(t).astype(np.float32)[h//5:-h//5, w//5:-w//5].mean(0).var()
        if v > best[0]: best = (v, k)
    k = best[1]; print('  傾き', round(k, 3))
    return c.transform((w, h), Image.AFFINE, (1, k, -k * h / 2, 0, 1, 0), Image.BICUBIC)
cache = {}
for name, (n, box, mean) in SPEC.items():
    if n not in cache: cache[n] = ImageOps.exif_transpose(Image.open(f'{src}/IMG_{n}.heic')).convert('RGB')
    im = cache[n]; W, H = im.size
    c = im.crop((int(box[0]*W), int(box[1]*H), int(box[2]*W), int(box[3]*H)))
    c = c.filter(ImageFilter.GaussianBlur(.8))            # 印刷の網点をならす
    if True:
        if name == 'timber_studs':
            c = shear_upright(c); m = c.width // 10
            c = c.crop((m, m, c.width - m - c.width // 10, c.height - m))   # 斜めにした縁と右の窓の角を外す
        s = min(c.size); c = c.crop(((c.width-s)//2, (c.height-s)//2, (c.width-s)//2+s, (c.height-s)//2+s))
        a = np.asarray(c.resize((512, 512), Image.LANCZOS)).astype(np.float32)
    if name == 'tile_red': a = patch_vent(a)
    a = flatten(a, 60, .85); a = tame(a); a = tame_dark(a); a = seamless(a)
    a = a * (mean / a.mean())
    o = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
    fn = f'{out}/castle_{KEY[name]}.jpg'
    o.save(fn, quality=82, optimize=True)
    print(KEY[name], s, os.path.getsize(fn)//1024, 'KB')
