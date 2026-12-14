#!/usr/bin/env python3
"""Claude が手続きで描いた素材絵(写真を使わない・自作)。12-14 ユーザー「色だけの部品を探して君が描いた絵を使って部品にして」(項目 m-unity)。
色で直に塗っていた前の作り方の家(格子の家・丸ごとの建物)を材料キーで塗るときに、共通の表に無かった材料の絵を描く。
どの絵も上下左右がつながる(フーリエの揺らぎと、整数回の波だけで描く)。512×512。
使い方: python3 -I assets/castle/tools/claude_tex.py  (fantasy-war の下で)
"""
import numpy as np, pathlib
from PIL import Image
OUT = pathlib.Path(__file__).resolve().parents[1] / 'tex'
N = 512
rng = np.random.default_rng(20261214)

def noise(beta=2.0, n=N, aniso=(1.0, 1.0)):
    """つながる揺らぎ(白い雑音の周波数を 1/f^beta で弱める)。0〜1。aniso で縦横の細かさを変える"""
    w = rng.normal(size=(n, n))
    F = np.fft.fft2(w)
    fy = np.fft.fftfreq(n)[:, None] * aniso[0]
    fx = np.fft.fftfreq(n)[None, :] * aniso[1]
    f = np.sqrt(fx ** 2 + fy ** 2); f[0, 0] = 1
    a = np.real(np.fft.ifft2(F / f ** (beta / 2)))
    return (a - a.min()) / (a.max() - a.min())

def hexc(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

def save(name, img):
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(OUT / f'castle_{name}.jpg', quality=88)
    print('描いた', name)

yy, xx = np.mgrid[0:N, 0:N] / N

# ---- 黄土色の塗り壁(漆喰に黄土を混ぜた壁。サフォークの家) ----
def plaster(base):
    big, mid, fine = noise(3.2), noise(2.2), noise(0.6)
    sh = 0.9 + 0.12 * (big - .5) * 2 + 0.06 * (mid - .5) * 2 + 0.05 * (fine - .5) * 2
    trow = noise(2.6, aniso=(0.35, 1.0))            # こてで横に撫でた跡
    sh += 0.035 * np.sin((trow * 9 + yy * 3) * 2 * np.pi)
    crack = noise(1.8)                                  # 細いひび(揺らぎの等高線の一部)
    c = np.abs(crack - 0.5) < 0.004
    c &= noise(3.0) > 0.62
    sh[c] *= 0.82
    return base[None, None, :] * sh[..., None]
save('plaster_ochre', plaster(hexc('#e2c48f')))

# ---- 赤茶に塗った木骨(ドイツ中部の木骨。木目の上に赤茶の塗り) ----
def wood(base, along_x=True, paint=0.0):
    t = xx if along_x else yy; s = yy if along_x else xx
    warp = noise(3.0, aniso=(1.0, 0.2) if along_x else (0.2, 1.0))
    grain = np.sin((s * 38 + warp * 3.5) * 2 * np.pi)          # 年輪の筋(横に流れる)
    grain2 = np.sin((s * 140 + warp * 9) * 2 * np.pi)
    sh = 0.86 + 0.07 * grain + 0.03 * grain2 + 0.08 * (noise(1.2) - .5)
    knots = noise(4.0) > 0.93
    sh[knots] *= 0.78
    img = base[None, None, :] * sh[..., None]
    return img
save('timber_red', wood(hexc('#7a3522')))

# ---- 塗った板(青・紫)。縦の板4枚、刷毛の跡、ところどころ塗りがはげて木が見える ----
def painted(paint):
    planks = 4
    u = (xx * planks) % 1.0
    gap = (u < 0.018) | (u > 0.982)
    pid = np.floor(xx * planks).astype(int)
    brush = noise(2.4, aniso=(0.12, 1.0))                     # 縦に流れる刷毛の跡
    shade = 0.92 + 0.08 * (brush - .5) * 2 + 0.03 * (pid % 2) - 0.02 * (pid % 3)
    img = paint[None, None, :] * shade[..., None]
    woodc = wood(hexc('#8a6a48'), along_x=False)
    wear = (noise(1.6) * 0.7 + noise(3.0) * 0.3)
    worn = wear > 0.74                                         # はげた所
    img[worn] = img[worn] * 0.35 + woodc[worn] * 0.65
    img[gap] = img[gap] * 0.35
    return img
save('paint_blue', painted(hexc('#3f6ea3')))
save('paint_purple', painted(hexc('#6a4a86')))

# ---- 凝灰岩(カッパドキアの妖精の煙突。白っぽく柔らかい岩。ゆるい地層の縞・小さな穴・掘った鑿の跡) 12-14 ----
def tuff(base):
    big, mid, fine = noise(3.0), noise(2.0), noise(0.8)
    strata = noise(2.8, aniso=(1.0, 0.15))              # 横に長い地層の縞
    sh = 0.9 + 0.10 * (big - .5) * 2 + 0.08 * (strata - .5) * 2 + 0.05 * (mid - .5) * 2 + 0.04 * (fine - .5) * 2
    pores = noise(0.3) > 0.83                           # 小さな穴
    sh[pores] *= 0.86
    chisel = noise(2.4, aniso=(0.5, 1.0))               # 斜めに削った鑿の跡
    sh += 0.025 * np.sin((chisel * 6 + (xx + yy) * 14) * 2 * np.pi)
    return base[None, None, :] * sh[..., None]
save('tuff', tuff(hexc('#e3d2bb')))
