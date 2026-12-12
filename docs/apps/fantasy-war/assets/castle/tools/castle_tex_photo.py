# 城の素材絵を、Poly Haven の実写テクスチャ(CC0)から作る。
# 入手元: Hugging Face のデータセット hanshuo123i/polyhaven-textures-1k(Poly Haven の 1K 版の写し。CC0)。
# 使い方: python3 -I castle_tex_photo.py 元画像のフォルダ 出力フォルダ [作る素材名,…]
# 3つ目を付けると、その素材だけを作る(例: tile_dark)。
# 元画像は <フォルダ>/<Poly Havenの名前>.jpg(色の絵 diff_1k)。512四方に縮めて保存する。
# 色を変えるのは3枚だけ(灰色の煉瓦・瓦・葉): 地域の色に合う実写が無かったため、明るさはそのままで色味だけ寄せる。
import sys, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]
MAP = {  # 城の素材名: (Poly Haven の名前, 色の寄せ方)
 'brick_red': ('castle_brick_02_red', None),
 'brick_grey': ('stacked_brick_wall', ('tint', (122, 122, 118), .92)),
 'plaster': ('white_stucco', None),
 'ishigaki': ('japanese_stone_wall', None),
 'kawara': ('clay_roof_tiles', ('tint', (92, 96, 104), .95)),
 'tile_red': ('clay_roof_tiles_02', None),
 'granite': ('granite_wall', None),
 'tapial': ('clay_block_wall', None),
 'mud': ('slumped_mortar_brick', None),
 'sandstone': ('red_sandstone_wall', None),
 'marble': ('white_sandstone_blocks_02', None),
 'slate_blue': ('grey_roof_tiles_02', None),
 'obsidian': ('dark_rock', None),
 'roof_dark': ('grey_roof_01', None),
 'metal_green': ('green_metal_rust', None),
 'leaf': ('leafy_grass', ('tint', (70, 118, 46), .75)),
 'bark': ('bark_brown_02', None),
 'rock': ('rock_face', None),
 'earth': ('dirt', None),
 'tile_dark': ('roof_tiles_14', None),  # 12-13 インドネシアの暗い瓦屋根
}
def tint(a, base, k):
    # 明るさ(輝度)を残し、色味を base に寄せる。k=寄せる割合
    lum = (a @ np.array([.299, .587, .114]))[..., None]
    m = lum.mean()
    t = np.array(base) / 255 * (lum / m)
    return np.clip(a * (1 - k) + t * k, 0, 1)
ONLY = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else None
for name, (src, fx) in MAP.items():
    if ONLY and name not in ONLY: continue
    im = Image.open(f'{SRC}/{src}.jpg').convert('RGB').resize((512, 512), Image.LANCZOS)
    a = np.asarray(im) / 255.
    if fx and fx[0] == 'tint': a = tint(a, fx[1], fx[2])
    Image.fromarray((a * 255 + .5).astype(np.uint8)).save(f'{OUT}/castle_{name}.jpg', quality=84, optimize=True)
print('ok', len(ONLY) if ONLY else len(MAP))
