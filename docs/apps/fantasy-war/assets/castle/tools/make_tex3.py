# AIの絵を、つなぎ目の目立たない素材に整える(石積み・瓦のように「段」がある絵用)
# 1) 大きな明暗のむらをならす
# 2) 上下: 横の目地(段の境)で切る → 上下につなぐと目地どうしが接する
# 3) 左右: 段ごとに、左寄りの縦目地から右寄りの縦目地までを切り出し、横幅をそろえる
#    → その段は目地で始まり目地で終わるので、左右につないでも石が割れない
# 4) 段ごとに横へずらす(切れ目の縦目地が一列に並ばないように)
import sys, random
import numpy as np
from PIL import Image, ImageFilter
src, dst, size, sat = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
PMAX = int(sys.argv[5]) if len(sys.argv) > 5 else 140
random.seed(7)
a = np.asarray(Image.open(src).convert('RGB'), float)
lum = a.mean(axis=2)
blur = np.asarray(Image.fromarray(lum.astype('uint8')).filter(ImageFilter.GaussianBlur(160)), float) + 1
a = a * (lum.mean() / blur)[..., None] ** 0.85
g = a.mean(axis=2, keepdims=True); a = (g + (a - g) * sat).clip(0, 255)
H, W = a.shape[:2]
L = a.mean(axis=2)
sm = lambda v, k: np.convolve(v, np.ones(k) / k, 'same')
prof = sm(L.mean(axis=1), 5)
d = prof - prof.mean()
ac = np.array([(d[:-k] * d[k:]).mean() for k in range(1, PMAX + 1)])
per = int(np.argmax(ac[29:]) + 30)
cand = sorted([y for y in range(12, H - 12) if prof[y] == prof[y - 6:y + 7].min()], key=lambda y: prof[y])
rows = []
for y in cand:
    if all(abs(y - r) > per * 0.7 for r in rows): rows.append(y)
rows.sort()
courses = []
for y0, y1 in zip(rows[:-1], rows[1:]):
    band = sm(L[y0 + 4:y1 - 3].mean(axis=0), 5)
    loc = [x for x in range(6, W - 6) if band[x] == band[x - 6:x + 7].min() and band[x] < np.percentile(band, 35)]
    courses.append((y0, y1, loc))
T = 0.9 * W
out_rows = []
for y0, y1, loc in courses:
    best = None
    for p in loc:
        if p > 0.22 * W: continue
        for q in loc:
            if q < 0.68 * W: continue
            sc = abs((q - p) - T)
            if best is None or sc < best[0]: best = (sc, p, q)
    strip = a[y0:y1]
    if best is None:
        seg = strip
    else:
        seg = strip[:, best[1]:best[2]]
    seg = np.asarray(Image.fromarray(seg.astype('uint8')).resize((W, y1 - y0), Image.LANCZOS), float)
    seg = np.roll(seg, random.randrange(W), axis=1)
    out_rows.append(seg)
out = np.concatenate(out_rows, axis=0)
im = Image.fromarray(out.clip(0, 255).astype('uint8')).resize((size, size), Image.LANCZOS)
im.save(dst, quality=86)
print(dst, 'per', per, 'courses', len(courses), 'nojoint', sum(1 for c in courses if len(c[2]) < 2))
