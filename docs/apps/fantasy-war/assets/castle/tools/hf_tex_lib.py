# 継ぎ目のない素材絵を作る共通の部品(光のむらを弱める・端をつなぐ・鉄の帯・2×2)。
# 使い方: python3 -I hf_tex.py <写真の置き場> <出力の置き場> <いまの絵の置き場>
import sys, os, numpy as np
from PIL import Image, ImageFilter, ImageDraw

def flatten(a, r=90, p=.7):
    # 大きな明暗のむら(光の当たり方)を弱める
    lum = a.mean(2)
    bl = np.asarray(Image.fromarray(lum.astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) + 1
    return np.clip(a * ((bl.mean() / bl) ** p)[..., None], 0, 255)

def tame(a, z=2.2):
    lum = a.mean(2); th = lum.mean() + z * lum.std()
    bl = np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))) for i in range(3)], 2).astype(np.float32)
    w = np.clip((lum - th) / 30, 0, 1)[..., None]
    return a * (1 - w) + np.minimum(a, bl) * w

def cut_wrap_x(a, ov):
    # 右端の帯と左端の帯を重ね、色の差が一番小さい縦の道で切り替える(端どうしがつながる)
    h, w, _ = a.shape
    L, R = a[:, :ov], a[:, w - ov:]
    e = ((L - R) ** 2).sum(2)
    c = e.copy(); back = np.zeros_like(e, dtype=int)
    for y in range(1, h):
        for x in range(ov):
            lo, hi = max(0, x - 1), min(ov, x + 2)
            k = lo + int(np.argmin(c[y - 1, lo:hi])); back[y, x] = k; c[y, x] += c[y - 1, k]
    path = np.zeros(h, int); path[-1] = int(np.argmin(c[-1]))
    for y in range(h - 1, 0, -1): path[y - 1] = back[y, path[y]]
    xs = np.arange(ov)[None, :]
    m = np.clip((xs - path[:, None] + 3) / 6.0, 0, 1)[..., None]   # 道の左は右端の帯、右は左端の帯(6画素でぼかす)
    merged = R * (1 - m) + L * m
    return np.concatenate([merged, a[:, ov:w - ov]], 1)

def seamless(a, ov):
    a = cut_wrap_x(a, ov)
    return cut_wrap_x(a.transpose(1, 0, 2), ov).transpose(1, 0, 2)

def iron(im):
    d = ImageDraw.Draw(im); n = im.width
    for k in range(4):
        y = int((k + .5) * n / 4)
        d.rectangle((0, y - 10, n, y + 10), fill=(26, 24, 23)); d.line((0, y - 10, n, y - 10), fill=(60, 56, 52), width=2)
        for x in range(16, n, 32): d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=(70, 66, 60))
    return im

def tile2(o, size):
    q = o.resize((size // 2, size // 2), Image.LANCZOS); t = Image.new('RGB', (size, size))
    for x in (0, size // 2):
        for y in (0, size // 2): t.paste(q, (x, y))
    return t

