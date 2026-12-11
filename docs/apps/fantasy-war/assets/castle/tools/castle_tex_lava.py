# 溶岩の素材絵: ユーザーが用意した Pexels の写真(ID 27245757)の、固まりかけた溶岩の面を切り出し、
# 繰り返し貼ってもつなぎ目が出ないように整えて 512 四方にする。使い方: python3 -I castle_tex_lava.py <元の写真> <出力jpg>
import sys, numpy as np
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
BOX = (860, 30, 1490, 660)          # 元の写真(1500x2000)の右上、割れ目のある溶岩の面
im = Image.open(src).convert('RGB').crop(BOX).resize((1024, 1024), Image.LANCZOS)
a = np.asarray(im).astype(np.float32)
# 大きな明るさのむらを弱める(ぼかした明るさで割り、半分だけ効かせる)
lum = a.mean(2)
bl = np.asarray(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.GaussianBlur(160))).astype(np.float32) + 1
g = (bl.mean() / bl) ** 0.5
a = np.clip(a * g[..., None], 0, 255)
# 横と縦を順に、半分ずらした絵と混ぜてつなぐ(ずらした絵の継ぎ目=中央では元の絵、元の絵の継ぎ目=端ではずらした絵を使う)
n = a.shape[0]
t = np.linspace(0, 1, n, endpoint=False) + 0.5 / n
w1 = np.clip(np.sin(np.pi * t) * 1.6, 0, 1)
c = a * w1[None, :, None] + np.roll(a, n // 2, 1) * (1 - w1[None, :, None])
c = c * w1[:, None, None] + np.roll(c, n // 2, 0) * (1 - w1[:, None, None])
Image.fromarray(c.astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(out, quality=84)
print('ok', out)
