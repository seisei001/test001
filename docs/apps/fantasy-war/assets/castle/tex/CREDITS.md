# 城の素材絵の出典

元の写真はここに置いていない。置いてあるのは、切り出して手を加えた素材絵だけ。

## Unsplash の写真から作った5枚(2026-12-12)

Unsplash License: 無料。表示の義務なし。改変してよく、ゲームにも使える。写真をそのまま売ること、写真素材として配り直すことは不可。
写真はユーザーが Unsplash から保存して渡したもの。作り方: assets/castle/tools/castle_tex_unsplash.py
(一部を切り出し、大きな明暗のむらと際立って明るい点を弱め、半分ずらした絵と端で混ぜて、繰り返し貼ってもつなぎ目が目立たないようにした)

| 素材 | 撮影者 | Unsplash のページ | 使う所 |
|---|---|---|---|
| castle_wall.jpg | Philippa Lowe | https://unsplash.com/photos/a-brick-wall-with-a-hole-in-it-yzzGrk9Wjfc | 城壁・塔の切石(欧州の石、木と石) |
| castle_rubble.jpg | James Park | https://unsplash.com/photos/a-stone-wall-made-up-of-rocks-and-gravel-byusInyc910 | 城壁の根元の台・胸壁の上・塀 |
| castle_cobble.jpg | Etienne Girardet | https://unsplash.com/photos/brown-and-black-brick-wall-tanX_eNYfI4 | 中庭・通路・城下町の道と広場の石畳 |
| castle_gate.jpg | Joshua Bartell | https://unsplash.com/photos/brown-wooden-board-6vvIBTvL90A | 城門の扉・木の部分(板を縦にし、鉄の帯と鋲を描き足した) |
| castle_plank.jpg | Michael Oeser | https://unsplash.com/photos/a-close-up-of-a-wooden-surface-with-knots-V5nGhxuovig | 城下町の「板張り」の家の壁(house_lib.js の plank。板の幅を実物に近づけるため絵の中で2×2に並べた) |

## ほかの素材
- 20枚: Poly Haven の実写(CC0)。一覧と元の名前は castle_gen2.html の表と tools/castle_tex_photo.py。
  - castle_tile_dark.jpg(12-13 追加): Poly Haven「Roof Tiles 14」(roof_tiles_14、作者 Rob Tuytel、CC0、https://polyhaven.com/a/roof_tiles_14)。入手元は Hugging Face のデータセット hanshuo123i/polyhaven-textures-1k の写し。512四方に縮めただけで色は変えていない。インドネシアの城の屋根。
- castle_lava.jpg: Pexels の写真 ID 27245757(Pexels License)。tools/castle_tex_lava.py。
- castle_roof.jpg・castle_grass.jpg: 画像AI(Z-Image Turbo)で作った絵(元: ../raw/)。
