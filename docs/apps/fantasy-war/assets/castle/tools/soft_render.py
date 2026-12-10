# 城の形を確かめるための簡易ソフトウェア描画(WebGL が使えない環境用)。
# 使い方: python3 soft_render.py geo.json view out.png [W H]
import sys, json, math
import numpy as np
from PIL import Image

geo = json.load(open(sys.argv[1])); view = sys.argv[2]; out = sys.argv[3]
W = int(sys.argv[4]) if len(sys.argv) > 4 else 960; H = int(sys.argv[5]) if len(sys.argv) > 5 else 560
TEX = '/home/claude/test001/docs/apps/fantasy-war/assets/castle/tex/castle_'
def load(n, mul=(1, 1, 1)):
    a = np.asarray(Image.open(TEX + n + '.jpg').convert('RGB'), dtype=np.float32) / 255
    a = a ** 2.2 * np.array(mul, dtype=np.float32)
    return a
T = {'wall': load('wall'), 'rubble': load('rubble', (1.45, 1.42, 1.36)), 'roof': load('roof', (1.42, 1.25, .98)),
     'cobble': load('cobble'), 'wood': load('gate', (1.2,) * 3), 'grass': load('grass', (.82, .84, .7))}
FLAT = {'dark': np.array([0x1e, 0x1a, 0x17]) / 255, 'iron': np.array([0x2f, 0x2f, 0x33]) / 255}
FLAT = {k: v ** 2.2 for k, v in FLAT.items()}

az, el, dist, tgt = geo['views'][view]; tgt = np.array(tgt, float)
cam = tgt + dist * np.array([math.cos(el) * math.sin(az), math.sin(el), math.cos(el) * math.cos(az)])
f = tgt - cam; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
fov = math.radians(40); fy = (H / 2) / math.tan(fov / 2)
sun = np.array([-70, 110, 55], float); sun /= np.linalg.norm(sun)

img = np.zeros((H, W, 3), np.float32); img[:] = (np.array([0xc9, 0xd6, 0xe2]) / 255) ** 2.2
zb = np.full((H, W), np.inf, np.float32)

def draw(m, P, U):
    P = np.asarray(P, float).reshape(-1, 3, 3); U = np.asarray(U, float).reshape(-1, 3, 2)
    rel = P - cam; x = rel @ r; y = rel @ u; z = rel @ f
    for i in range(len(P)):
        zz = z[i]
        if (zz < 0.5).any(): continue
        sx = W / 2 + fy * x[i] / zz; sy = H / 2 - fy * y[i] / zz
        x0 = max(0, int(math.floor(sx.min()))); x1 = min(W - 1, int(math.ceil(sx.max())))
        y0 = max(0, int(math.floor(sy.min()))); y1 = min(H - 1, int(math.ceil(sy.max())))
        if x0 > x1 or y0 > y1: continue
        a, b, c = P[i]; n = np.cross(b - a, c - a); ln = np.linalg.norm(n)
        if ln < 1e-9: continue
        n /= ln
        if np.dot(n, cam - a) < 0: n = -n
        light = (0.95 * (np.array([1, .98, .94]) * (0.5 + 0.5 * n[1]) + np.array([.43, .45, .35]) * (0.5 - 0.5 * n[1]))
                 + 1.25 * np.array([1, .96, .88]) * max(0, np.dot(n, sun))) / math.pi * 2.0
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        d = (sy[1] - sy[2]) * (sx[0] - sx[2]) + (sx[2] - sx[1]) * (sy[0] - sy[2])
        if abs(d) < 1e-9: continue
        w0 = ((sy[1] - sy[2]) * (gx - sx[2]) + (sx[2] - sx[1]) * (gy - sy[2])) / d
        w1 = ((sy[2] - sy[0]) * (gx - sx[2]) + (sx[0] - sx[2]) * (gy - sy[2])) / d
        w2 = 1 - w0 - w1
        ins = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not ins.any(): continue
        iz = w0 / zz[0] + w1 / zz[1] + w2 / zz[2]; depth = 1 / iz
        sub = zb[y0:y1 + 1, x0:x1 + 1]; ok = ins & (depth < sub)
        if not ok.any(): continue
        sub[ok] = depth[ok]
        if m in FLAT: col = np.broadcast_to(FLAT[m], ok.shape + (3,))[ok]
        else:
            uu = (w0 * U[i, 0, 0] / zz[0] + w1 * U[i, 1, 0] / zz[1] + w2 * U[i, 2, 0] / zz[2]) / iz
            vv = (w0 * U[i, 0, 1] / zz[0] + w1 * U[i, 1, 1] / zz[1] + w2 * U[i, 2, 1] / zz[2]) / iz
            t = T[m]; th, tw = t.shape[:2]
            if m == 'wood': tx = np.clip(uu * tw, 0, tw - 1).astype(int); ty = np.clip((1 - vv) * th, 0, th - 1).astype(int)
            else: tx = (np.floor(uu * tw).astype(int)) % tw; ty = (np.floor((1 - vv) * th).astype(int)) % th
            col = t[ty[ok], tx[ok]]
        img[y0:y1 + 1, x0:x1 + 1][ok] = col * light

# 地面(草地)
g = 300; gp = [[-g, 0, -g], [g, 0, -g], [g, 0, g], [-g, 0, -g], [g, 0, g], [-g, 0, g]]
gu = [[p[0] / 9, -p[2] / 9] for p in gp]
# 地面は細かく分けて描く(大きな三角形の遠近を避ける)
GP, GU = [], []
st = 20
for xx in range(-g, g, st):
    for zz in range(-g, g, st):
        q = [[xx, -.02, zz], [xx + st, -.02, zz], [xx + st, -.02, zz + st], [xx, -.02, zz + st]]
        for tri in ((0, 1, 2), (0, 2, 3)):
            for k in tri: GP.append(q[k]); GU.append([q[k][0] / 9, -q[k][2] / 9])
draw('grass', GP, GU)
for m, d in geo['mats'].items():
    if d['p']: draw(m, d['p'], d['u'])
out_img = np.clip(img, 0, 1) ** (1 / 2.2)
Image.fromarray((out_img * 255).astype(np.uint8)).save(out)
print('saved', out)
