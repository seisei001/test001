#!/usr/bin/env python3
"""城の第7便(c-castle・12-19)の素材絵。12-19 ユーザー「絵が足りなくない？」。
第5・6便の城の材料を点検して、合わなかった2つを足す(どちらも上下左右がつながる・1024×1024)。
 - castle_tapial_layers.jpg: 版築の壁。今の tapial(乾いた泥のひび割れの写真の絵・CC0)を地にして、
   型枠を上げた継ぎ目の横の筋(1枚の高さの中に4段)と、型枠の横木の穴(継ぎ目の上に並ぶ小さな暗い四角)を描き足した。
 - castle_brick_kremlin.jpg: クレムリンの赤煉瓦。今の brick_red(ユーザーの写真から作った絵)は目地が白く煉瓦が薄桃色で、
   小さく貼ると桃色の灰に見えた。同じ絵の煉瓦を深い赤に、目地を暗い赤茶に塗り直し、2×2 に並べて1枚に9段ほど入れた。
 - castle_gold_leaf.jpg: 金箔を貼った丸屋根。手続きで描いた(写真なし)。細い縦の継ぎ目と、箔の四角いむらと、弱い光の揺らぎ。
使い方: python3 -I assets/castle/tools/castle_tex_c7.py  (fantasy-war の下で)
"""
import numpy as np, pathlib
from PIL import Image
TEX = pathlib.Path(__file__).resolve().parents[1] / 'tex'
N = 1024
rng = np.random.default_rng(20261219)

def noise(beta=2.0, n=N, aniso=(1.0, 1.0)):
    w = rng.normal(size=(n, n)); F = np.fft.fft2(w)
    fy = np.fft.fftfreq(n)[:, None] * aniso[0]; fx = np.fft.fftfreq(n)[None, :] * aniso[1]
    f = np.sqrt(fx ** 2 + fy ** 2); f[0, 0] = 1
    a = np.real(np.fft.ifft2(F / f ** (beta / 2)))
    return (a - a.min()) / (a.max() - a.min())

def tapial_layers():
    base = np.asarray(Image.open(TEX / 'castle_tapial.jpg').convert('RGB'), float)
    base = np.tile(base, (2, 2, 1))[:N, :N]  # 512 の絵を2×2(つながる絵なのでそのまま並ぶ)
    y = np.arange(N)[:, None] / N
    lifts = 4  # 1枚(3m)の中に型枠4段(1段0.75m)
    ph = (y * lifts) % 1.0
    # 段ごとに色を少し変える(土の入れ方のむら)+段の中の細い縞(突き固めた層)
    lvl = np.floor(y * lifts).astype(int) % lifts
    shade = np.array([1.0, .97, 1.015, .985])[lvl]
    strata = 1 + .035 * np.sin(2 * np.pi * y * lifts * 7) * (noise(2.2, aniso=(1, 6)) - .2)
    img = base * shade[..., None] * strata[..., None]
    # 継ぎ目の筋(段の下の端・暗い2〜3px、上に少し明るい縁)
    seam = np.exp(-((ph) / .006) ** 2) + np.exp(-((1 - ph) / .006) ** 2)
    edge = np.exp(-((ph - .012) / .006) ** 2)
    wob = noise(2.5) * .6 + .7
    img = img * (1 - .38 * seam * wob)[..., None] + 18 * edge[..., None]
    # 型枠の横木の穴: 各継ぎ目の少し上に、間隔をそろえて暗い四角
    for l in range(lifts):
        yc = int((l / lifts) * N) + 10
        off = (l % 2) * 64
        if l % 2: continue
        for xc in range(off * 2 + 64, N, 256):
            x0, y0 = xc + rng.integers(-6, 7), yc
            img[y0:y0 + 14, x0:x0 + 16] *= .35
            img[y0 + 14:y0 + 17, x0:x0 + 16] *= .8
    return np.clip(img, 0, 255).astype(np.uint8)

def gold_leaf():
    c0 = np.array([214, 168, 62], float); c1 = np.array([246, 214, 120], float); c2 = np.array([160, 112, 38], float)
    n = noise(2.4)
    img = c0 + (c1 - c0) * n[..., None] ** 1.5
    # 箔の四角いむら(64px の升ごとに明るさを少し変える)
    cells = rng.uniform(.975, 1.025, size=(N // 64, N // 64))
    img *= np.kron(cells, np.ones((64, 64)))[..., None]
    # 細い継ぎ目(升の縁)と縦の葺き目(丸屋根の板金の継ぎ目・128px ごと)
    x = np.arange(N)[None, :]; y = np.arange(N)[:, None]
    g = ((x % 64 == 0) | (y % 64 == 0)).astype(float) * .25
    v = (x % 128 < 3).astype(float) * np.ones((N, 1))
    img = img * (1 - .12 * g)[..., None]
    img = img * (1 - v[..., None]) + c2 * v[..., None]
    # 弱い光の揺らぎ(縦長)
    img *= (0.9 + .16 * noise(2.0, aniso=(1, 4)))[..., None]
    return np.clip(img, 0, 255).astype(np.uint8)

def brick_kremlin():
    a = np.asarray(Image.open(TEX / 'castle_brick_red.jpg').convert('RGB'), float)
    lum = a.mean(axis=2); sat = a[..., 0] - a[..., 2]
    mort = np.clip((lum - 150) / 40, 0, 1) * np.clip((40 - sat) / 30, 0, 1)  # 明るく色の薄い所=目地
    r = (lum - lum.min()) / (lum.max() - lum.min())
    brick = np.stack([118 + 50 * r, 48 + 24 * r, 38 + 20 * r], -1)
    mor = np.stack([132 + 30 * r, 108 + 26 * r, 92 + 22 * r], -1)
    img = brick * (1 - mort[..., None]) + mor * mort[..., None]
    img = np.tile(img, (2, 2, 1))
    img *= (0.9 + .18 * noise(2.6))[..., None]
    return np.clip(img, 0, 255).astype(np.uint8)

for name, f in [('brick_kremlin', brick_kremlin), ('tapial_layers', tapial_layers), ('gold_leaf', gold_leaf)]:
    Image.fromarray(f()).save(TEX / f'castle_{name}.jpg', quality=88)
    print('wrote', name)
