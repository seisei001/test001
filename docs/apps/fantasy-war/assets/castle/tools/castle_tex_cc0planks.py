# 板の写真(木目を横にしたもの)から細い帯を切り出して並べ、板張りの素材絵を作る。
# 使い方: python3 -I castle_tex_cc0planks.py <写真の置き場> <出力の置き場>
# boards_a_h.png / boards_b_h.png = ItsAlf/cc0-textures の source/20230910_172510.jpg / 172512.jpg を長辺1000に縮め、木目が横になるよう90度回した物。
import sys, os, numpy as np, importlib.util
from PIL import Image, ImageDraw
src, out = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('h', os.path.join(here, 'hf_tex_lib.py')); h = importlib.util.module_from_spec(spec); spec.loader.exec_module(h)
rng = np.random.default_rng(7)

def strips(photos, sh, n):
    # 板の境目をよけて、高さ sh の帯を n 本切り出す(左右の端はつながるようにする)
    res = []
    for k in range(n):
        a = photos[k % len(photos)]
        H = a.shape[0]
        y = int(rng.integers(20, H - sh - 20))
        s = h.cut_wrap_x(a[y:y + sh], 60)
        s = np.roll(s, int(rng.integers(0, s.shape[1])), 1)
        s = s * rng.uniform(.88, 1.1)
        res.append(np.asarray(Image.fromarray(np.clip(s, 0, 255).astype(np.uint8)).resize((1024, sh), Image.LANCZOS)).astype(np.float32))
    return res

def build(photos, sh, size, dark=1.0):
    n = size // sh
    rows = strips(photos, sh, n)
    for r in rows:
        r[:2] *= .45; r[-2:] *= .6           # 板と板のすき間
        # 板の継ぎ目(縦のすき間)を一つ入れる
        x = int(rng.integers(100, 900)); r[:, x:x + 2] *= .5
    a = np.concatenate(rows, 0) * dark
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

ph = []
for f in ('boards_a_h.png', 'boards_b_h.png'):
    a = np.asarray(Image.open(os.path.join(src, f)).convert('RGB')).astype(np.float32)
    a = h.flatten(a, 60, .8)
    # 写真の中の二枚の板を別々に使う(境目の帯は捨てる)
    H = a.shape[0]
    ph += [a[:H // 2 - 15], a[H // 2 + 15:]]
p = build(ph, 64, 1024)
p.save(os.path.join(out, '02_plank.jpg'), quality=82, optimize=True)
g = build(ph, 128, 512 * 2, dark=.6).resize((512, 512), Image.LANCZOS)
g = h.iron(g)
g.save(os.path.join(out, '03_gate.jpg'), quality=82, optimize=True)
print('ok')
