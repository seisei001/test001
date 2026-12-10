# AIの絵を、つなぎ目の目立たない素材に整える
# 1) 大きな明暗のむら(光のかたより)をならす 2) 彩度を調整 3) 半分ずらした絵と縁でなじませて、上下左右がつながるようにする
import sys
import numpy as np
from PIL import Image, ImageFilter
src, dst, size, sat = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
im = Image.open(src).convert('RGB')
a = np.asarray(im, float)
# 大きなむらをならす(明るさの低い周波数だけ平らに)
lum = a.mean(axis=2)
blur = np.asarray(Image.fromarray(lum.astype('uint8')).filter(ImageFilter.GaussianBlur(160)), float) + 1
a = a * (lum.mean() / blur)[..., None] ** 0.85
# 彩度
g = a.mean(axis=2, keepdims=True)
a = g + (a - g) * sat
a = a.clip(0, 255)
H, W = a.shape[:2]
r = np.roll(np.roll(a, H // 2, 0), W // 2, 1)
def ramp(n, f=0.22):
    x = np.arange(n) / (n - 1)
    d = np.minimum(x, 1 - x) / f
    d = d.clip(0, 1)
    return d * d * (3 - 2 * d)
w = np.minimum.outer(ramp(H), ramp(W))[..., None]
out = a * w + r * (1 - w)
out = Image.fromarray(out.clip(0, 255).astype('uint8')).resize((size, size), Image.LANCZOS)
out.save(dst, quality=86)
o = np.asarray(out, float)
print(dst, 'LR', round(np.abs(o[:, 0] - o[:, -1]).mean(), 1), 'TB', round(np.abs(o[0] - o[-1]).mean(), 1))
