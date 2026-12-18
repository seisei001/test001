# 城の素材絵の出典

元の写真はここに置いていない。置いてあるのは、切り出して手を加えた素材絵だけ。

## 公開者が撮ったパブリックドメインの写真から作った3枚(2026-12-13・項目 m-collect)

ユーザー指示「全部使って」(12-13 20:30)で、赤煉瓦・板壁・城門の3枚をこの写真から作った絵に替えた。
元の写真: GitHub の ItsAlf/cc0-textures(https://github.com/ItsAlf/cc0-textures)。公開者が自分で撮った写真で、説明文に「public domain textures I have photosourced. Use as you wish.」とある(ライセンスのファイルは無い)。表示の義務なし・改変と商用可として扱う。
作り方: assets/castle/tools/castle_tex_cc0photo.py(煉瓦)、castle_tex_cc0planks.py(板と城門。写真の板を細い帯に切って並べ直した)。共通の部品は hf_tex_lib.py。

| 素材 | 元の写真 | 手を加えた所 | 替える前 |
|---|---|---|---|
| castle_brick_red.jpg | source/20230916_122556.jpg(赤煉瓦の壁) | 一部を切り出し、日なたと日かげのむらを弱め、つなぎ目が出ないように整えた | Poly Haven の castle_brick_02_red |
| castle_plank.jpg | source/20230910_172510.jpg と 172512.jpg(茶色の板) | 板を幅64画素の帯に切り、ずらして16段に並べ、板のすき間と継ぎ目を描いた | Unsplash の Michael Oeser の写真 |
| castle_gate.jpg | 同じ2枚 | 板の帯を並べて濃くし、鉄の帯と鋲を描き足した | Unsplash の Joshua Bartell の写真 |

## Unsplash の写真から作った5枚(2026-12-12)

Unsplash License: 無料。表示の義務なし。改変してよく、ゲームにも使える。写真をそのまま売ること、写真素材として配り直すことは不可。
写真はユーザーが Unsplash から保存して渡したもの。作り方: assets/castle/tools/castle_tex_unsplash.py
(一部を切り出し、大きな明暗のむらと際立って明るい点を弱め、半分ずらした絵と端で混ぜて、繰り返し貼ってもつなぎ目が目立たないようにした)

| 素材 | 撮影者 | Unsplash のページ | 使う所 |
|---|---|---|---|
| castle_wall.jpg(12-13 に下の WRAD の絵へ差し替え済み) | Philippa Lowe | https://unsplash.com/photos/a-brick-wall-with-a-hole-in-it-yzzGrk9Wjfc | 城壁・塔の切石(欧州の石、木と石) |
| castle_rubble.jpg(12-13 に下の WRAD の絵へ差し替え済み) | James Park | https://unsplash.com/photos/a-stone-wall-made-up-of-rocks-and-gravel-byusInyc910 | 城壁の根元の台・胸壁の上・塀 |
| castle_cobble.jpg(12-13 に下の WRAD の絵へ差し替え済み) | Etienne Girardet | https://unsplash.com/photos/brown-and-black-brick-wall-tanX_eNYfI4 | 中庭・通路・城下町の道と広場の石畳 |
| castle_gate.jpg(12-13 に上の写真の絵へ差し替え済み) | Joshua Bartell | https://unsplash.com/photos/brown-wooden-board-6vvIBTvL90A | 城門の扉・木の部分(板を縦にし、鉄の帯と鋲を描き足した) |
| castle_plank.jpg(12-13 に上の写真の絵へ差し替え済み) | Michael Oeser | https://unsplash.com/photos/a-close-up-of-a-wooden-surface-with-knots-V5nGhxuovig | 城下町の「板張り」の家の壁(house_lib.js の plank。板の幅を実物に近づけるため絵の中で2×2に並べた) |

## ほかの素材
- 19枚: Poly Haven の実写(CC0。brick_red は 12-13 に上の写真の絵へ差し替え済み)。brick_grey・rock・earth も 12-13 に下の WRAD の絵へ差し替え済み。一覧と元の名前は castle_gen2.html の表と tools/castle_tex_photo.py。
- 色だけ借りた物(絵は置いていない): インドネシアの城の屋根の色(castle_style.js の id の tint)は、Poly Haven「Roof Tiles 14」(roof_tiles_14、作者 Rob Tuytel、CC0、https://polyhaven.com/a/roof_tiles_14)の平均の色に合わせた(12-13)。絵は共通の表の瓦 kawara。
- castle_lava.jpg: Pexels の写真 ID 27245757(Pexels License)。tools/castle_tex_lava.py。
- castle_roof.jpg・castle_grass.jpg(grass は 12-13 に下の WRAD の絵へ差し替え済み): 画像AI(Z-Image Turbo)で作った絵(元: ../raw/)。

## 足りない材料キーを埋めた13枚(2026-12-13・項目 m-collect)

どれも CC0(パブリックドメイン相当。表示の義務なし・改変と商用可)。色の絵(1K)を 512四方に縮めただけで、色は変えていない。
作り方: assets/castle/tools/castle_tex_cc0.py(落とすところから作り直せる)。

| 素材 | 配布元 | 元の名前 | 元のページ | 埋めた所 |
|---|---|---|---|---|
| castle_slate.jpg | Poly Haven | roof_slates_03 | https://polyhaven.com/a/roof_slates_03 | オセアニアの城の屋根(castle_style.js が参照していて 404 だった) |
| castle_stone_honey.jpg | Poly Haven | sandstone_blocks_05 | https://polyhaven.com/a/sandstone_blocks_05 | 材料キー stone_honey(蜂蜜色の石。実物より色が淡い) |
| castle_timber.jpg | Poly Haven | rough_wood | https://polyhaven.com/a/rough_wood | 材料キー timber(柱・梁) |
| castle_thatch.jpg | Poly Haven | reed_roof_04 | https://polyhaven.com/a/reed_roof_04 | 材料キー thatch(茅) |
| castle_snow.jpg | ambientCG | Snow014 | https://ambientcg.com/view?id=Snow014 | snow(イグルー) |
| castle_ice.jpg | ambientCG | Ice004 | https://ambientcg.com/view?id=Ice004 | ice(氷の窓) |
| castle_felt.jpg | ambientCG | Fabric034 | https://ambientcg.com/view?id=Fabric034 | felt(ユルトの覆い) |
| castle_rope.jpg | ambientCG | Rope001 | https://ambientcg.com/view?id=Rope001 | rope(ユルトの帯) |
| castle_weave.jpg | ambientCG | Wicker010A | https://ambientcg.com/view?id=Wicker010A | weave(マレーの家の竹の網代) |
| castle_paint_red.jpg | ambientCG | PaintedWood003 | https://ambientcg.com/view?id=PaintedWood003 | paint_red |
| castle_paint_white.jpg | ambientCG | PaintedPlaster017 | https://ambientcg.com/view?id=PaintedPlaster017 | paint_white |
| castle_paint_orange.jpg | ambientCG | PaintedWood006A | https://ambientcg.com/view?id=PaintedWood006A | paint_orange |
| castle_brass.jpg | ambientCG | Metal048C | https://ambientcg.com/view?id=Metal048C | brass(金色の金属で代用) |

glass(窓のガラス)は絵を作っていない(透ける物は色と透明度で表すのが普通のため)。

- 2026-12-13 差し替え14枚と新規2枚(kemaru, shutter): Muse の画像生成で作成した絵(1枚の大きな絵から切り分け)。

## WRAD TEXTURES の写真から作った9枚(2026-12-13・項目 m-collect)

出典: WRAD TEXTURES(https://github.com/wwwriks/wrad-textures)。作者 wriks が撮った写真で、ライセンスは CC0 1.0(商用利用・改変可、表示の義務なし)。
元の絵(seamless/ の中)は初めからつなぎ目なし。手を加えたのは大きさ合わせだけ(3×3に並べてから縮め、真ん中を切り出すので、つなぎ目は途切れない)。
作り方: assets/castle/tools/castle_tex_wrad.py。ユーザー指示「全部使う」(12-13)。

| 素材 | 元の絵 | 大きさ | 使う所 |
|---|---|---|---|
| castle_wall.jpg | seamless/bricks2.png | 1024 | 切石(差し替え) |
| castle_rubble.jpg | seamless/rocks4.png | 1024 | 荒石(差し替え) |
| castle_cobble.jpg | seamless/bricks4.png | 1024 | 石畳(差し替え) |
| castle_cobble_square.jpg | seamless/street1.png(512から拡大) | 1024 | 石畳の別の案(新しい材料キー cobble_square) |
| castle_grass.jpg | seamless/grass1.png | 512 | 草地(差し替え) |
| castle_grass_lawn.jpg | seamless/grass3.png | 512 | 草地の別の案(新しい材料キー grass_lawn) |
| castle_brick_grey.jpg | seamless/bricks3.png | 512 | 灰色の煉瓦(差し替え) |
| castle_earth.jpg | seamless/dirt2.png | 512 | 土(差し替え) |
| castle_rock.jpg | seamless/stone2.png | 512 | 岩(差し替え) |


## 12-14 Claude が描いた絵(写真を使わない自作)
ユーザーの依頼「色だけの部品を探して君が描いた絵を使って部品にして」(項目 m-unity)。写真も他の作品も使わず、揺らぎ(フーリエの雑音)と波だけで描いた。上下左右がつながる。権利=自作(このハブの物)。
作り方: assets/castle/tools/claude_tex.py(種 20261214 で毎回同じ絵)。

| 素材 | 大きさ | 使う所(材料キー) |
|---|---|---|
| castle_plaster_ochre.jpg | 512 | 黄土色の塗り壁 plaster_ochre(格子の家のサフォーク) |
| castle_timber_red.jpg | 512 | 赤茶に塗った木骨 timber_red(格子の家のドイツ中部) |
| castle_paint_blue.jpg | 512 | 青く塗った板 paint_blue(丸ごとの建物の青い板・戸) |
| castle_paint_purple.jpg | 512 | 紫に塗った板 paint_purple(魔法の店など) |
- castle_tuff.jpg(凝灰岩・12-14): Claude が claude_tex.py で描いた(CC0)。

## 写真集の写真から作った8枚(2026-12-16・項目 m-collect)

出典: ヨーロッパの村の写真集のページを、ユーザーが撮った写真(Googleドライブ「写真」IMG_9264・9269・9271)。写真集の出版社の許可があると、ユーザーが 2026-12-13 に申告(「出版社の許可があるので使っていいんだよ」)。元の写真はリポジトリに入れない。
人や指が写る範囲は使っていない。印刷の網点をならし、明るさのむらを弱め、上下左右がつながるように整えた。
作り方: assets/castle/tools/castle_tex_book.py。ユーザー指示「8枚すべて」(12-16)。今の既定の絵は変えず、新しい材料キーとして足した。

| 素材 | 元の写真 | 大きさ | 使う所(材料キー) |
|---|---|---|---|
| castle_thatch_bk_brown.jpg | IMG_9271 | 512 | 茅(茶) thatch_bk_brown |
| castle_thatch_bk_grey.jpg | IMG_9271 | 512 | 茅(灰茶) thatch_bk_grey |
| castle_slate_bk_nail.jpg | IMG_9271 | 512 | スレート(釘の頭あり) slate_bk_nail |
| castle_slate_bk_flat.jpg | IMG_9271 | 512 | スレート(平ら) slate_bk_flat |
| castle_tile_bk_lichen.jpg | IMG_9264 | 512 | 平瓦(苔と地衣) tile_bk_lichen |
| castle_tile_bk_red.jpg | IMG_9269 | 512 | 平瓦(赤茶・ぼやけ気味) tile_bk_red |
| castle_timber_bk_brick.jpg | IMG_9264 | 512 | 木骨と斜めの煉瓦 timber_bk_brick |
| castle_timber_bk_studs.jpg | IMG_9264 | 512 | 細い柱と煉瓦の木骨 timber_bk_studs |

## Poly Haven の素材の絵13枚(2026-12-17・項目 m-townparts・街の地面と石)
ユーザーの指示「君が得意な物…テクスチャや写真がある物…どんどんして」「手元に限られないよ。ちゃんと検索してよ」(12-17 06:52・06:53)。
出典: Poly Haven(https://polyhaven.com)。権利: **CC0 1.0**(パブリックドメイン。クレジット不要・商用可・改変可。https://polyhaven.com/license)。
取り寄せた所: Poly Haven の写しを GitHub に置いている zuujis-cc0 の倉庫(polyhaven-textures-stone / stone-2 / stone-3 / ground-and-terrain-2 / -4 / -5。各倉庫の LICENSE は CC0 1.0 Universal、MANIFEST.tsv に元の住所 dl.polyhaven.org の 1k の diff を記載)。Poly Haven とは無関係の写しである。
作り方: assets/castle/tools/castle_tex_polyhaven.py(1k の色の絵 diff_1k を 1024 か 512 に縮めただけ。元から上下左右がつながる)。

| 素材 | Poly Haven の名前 | 作者 | 大きさ | 使う所(材料キー) |
|---|---|---|---|---|
| castle_road_cobble.jpg | Cobblestone Floor 08 | Rob Tuytel | 1024 | 丸石の道 road_cobble |
| castle_pave_fan.jpg | Patterned Cobblestone | Rob Tuytel | 1024 | 扇形の石畳 pave_fan(広場) |
| castle_flag_grey.jpg | Large Grey Tiles | Rob Tuytel | 512 | 灰色の大きな敷石 flag_grey |
| castle_ashlar_cream.jpg | Marble 01 | Rob Tuytel | 512 | クリーム色の切石 ashlar_cream |
| castle_flag_rough.jpg | Monastery Stone Floor | Amal Kumar | 512 | 粗い敷石 flag_rough |
| castle_pave_rect.jpg | Rectangular Paving | Dimitrios Savva | 512 | 長方形の敷石 pave_rect |
| castle_road_dirt.jpg | Stony Dirt Path | eye-candy.xyz | 512 | 石まじりの土の道 road_dirt |
| castle_path_grass.jpg | Grass Path 2 | Rob Tuytel | 512 | 草の中の小道 path_grass |
| castle_gravel.jpg | Gravel Floor | Jenelle van Heerden, Matterfield | 512 | 砂利 gravel |
| castle_lot_grass.jpg | Sparse Grass | Amal Kumar | 512 | まばらな草地 lot_grass(空き地) |
| castle_lot_dirt.jpg | Raked Dirt | Dario Barresi, Dimitrios Savva | 512 | ならした土 lot_dirt(空き地) |
| castle_lot_dry.jpg | Withered Grass | Charlotte Baglioni | 512 | 枯れ草 lot_dry(空き地) |
| castle_stone_rough.jpg | Medieval Blocks 05 | Rob Tuytel | 512 | 粗い石積み stone_rough(橋・岸) |

探した所(12-17): Hugging Face のデータセット(nyuuzyou/cc0-textures・nyuuzyou/ambientcg・hanshuo123i/polyhaven-textures-1k。この作業場からは取り寄せが拒まれた)、GitHub(zuujis-cc0 の Poly Haven の写しを使った。wwwriks/wrad-textures は既に使用中)。

## Poly Haven の素材の絵18枚(2026-12-17・項目 m-townparts 第2回・塀・岸・倉・畑)
ユーザーの指示「どんどん進めて」(12-17 08:10)。出典・権利・取り寄せた所は上の13枚と同じ(Poly Haven、**CC0 1.0**、zuujis-cc0 の写しの倉庫。今回は polyhaven-textures-wood / wood-2〜4 / concrete / stone-2〜5 / ground-and-terrain-2〜5 も見た)。
作り方: assets/castle/tools/castle_tex_polyhaven.py 2(1k の diff を 512 に縮めただけ)。

| 素材 | Poly Haven の名前 | 作者 | 大きさ | 使う所(材料キー) |
|---|---|---|---|---|
| castle_wall_dry.jpg | Old Stone Wall | Charlotte Baglioni | 512 | 乾いた石積みの塀 wall_dry |
| castle_wall_mossy.jpg | Mossy Stone Wall | Amal Kumar | 512 | 苔むした石の塀 wall_mossy |
| castle_quay_block.jpg | Rustic Stone Wall | Dimitrios Savva | 512 | 岸壁の大きな切石 quay_block |
| castle_plaster_worn.jpg | Worn Mossy Plasterwall | Amal Kumar | 512 | 古びた漆喰の塀 plaster_worn |
| castle_plank_fence.jpg | Weathered Planks | Dario Barresi, Dimitrios Savva | 512 | 板の柵 plank_fence |
| castle_plank_siding.jpg | Weathered Plank Siding | Dimitrios Savva | 512 | 倉の板壁 plank_siding |
| castle_gate_plank.jpg | Wooden Gate | Amal Kumar | 512 | 門と倉の板戸 gate_plank |
| castle_roof_slate_grey.jpg | Grey Roof Tiles 02 | Rob Tuytel | 512 | 灰色の石の屋根板 roof_slate_grey |
| castle_barrel.jpg | Wooden Barrel | Dimitrios Savva | 512 | 樽 barrel |
| castle_farm_furrow.jpg | Farm Furrows | Amal Kumar | 512 | 畝のある畑 farm_furrow |
| castle_farm_soil.jpg | Farm Soil | Amal Kumar | 512 | 耕した土 farm_soil |
| castle_road_mossy.jpg | Mossy Cobblestone | Sơn Nguyễn | 512 | 苔の石畳の道 road_mossy |
| castle_road_grassy.jpg | Grassy Cobblestone | Charlotte Baglioni, Dario Barresi | 512 | 草の平石の道 road_grassy |
| castle_shore_pebble.jpg | Dry River Pebbles | Amal Kumar | 512 | 川原の小石 shore_pebble |
| castle_riverbed.jpg | River Small Rocks | Rico Cilliers, Rob Tuytel | 512 | 川底の小石 riverbed |
| castle_sand_damp.jpg | Damp Sand | eye-candy.xyz | 512 | 湿った砂 sand_damp |
| castle_yard_chips.jpg | Wood Chips | eye-candy.xyz | 512 | 作業場の木くず yard_chips |
| castle_palisade.jpg | Medieval Wood | Rob Tuytel | 512 | 丸太の柵 palisade |

## 水面の絵 castle_water.jpg(2026-12-17・項目 m-townparts 第2回)
作り方: 画像を作るAI **Z-Image-Turbo**(Tongyi-MAI/Z-Image-Turbo。モデルの権利は **Apache License 2.0**。Hugging Face の Space の道具から呼んだ)で1枚作り、assets/castle/tools/castle_tex_seam.py で上下左右がつながる 512×512 の絵にした(2×2 に並べて継ぎ目が見えないことを目で確かめた)。材料キー water_tex(川と池)。城の堀の water(色だけ)は変えない。
依頼文(英語): "Seamless tileable texture of a calm river water surface seen from directly above, top-down orthographic view, gentle small ripples and soft reflections, muted blue-green color, natural daylight, no shoreline, no objects, no boats, no people, no text, uniform even lighting across the whole image, photorealistic, square texture for a 3D game"。種(seed)962592。
権利の注意: 作った絵の使い方は、モデルの Apache-2.0 の権利と Space の使い方の決まりに拠る。写真の素材ではない。

## 城の材料に合わせて Claude が作り直した3枚(2026-12-19・項目 c-castle)
ユーザーの言葉「絵が足りなくない？」(12-19)を受けて、第5・6便の城の材料を点検した。足りない絵は無く(dark と water は色だけのまま)、合わない絵が4つあったので、新しい材料キーを足した(今のキーは変えない)。作り方: assets/castle/tools/castle_tex_c7.py(種で毎回同じ絵・1024×1024・上下左右がつながる)。

| 素材 | 元 | 使う所(材料キー) |
|---|---|---|
| castle_brick_kremlin.jpg | castle_brick_red.jpg(上の「公開者が撮ったパブリックドメインの写真」の赤煉瓦)を深い赤に、目地を暗く塗り直した | brick_small(小さい赤煉瓦・クレムリンの城壁とイスラームの飾り帯) |
| castle_tapial_layers.jpg | castle_tapial.jpg(Poly Haven の clay_block_wall・CC0)を地に、型枠の段の筋と横木の穴を描き足した | tapial_layers(版築・イスラームの城塞) |
| castle_gold_leaf.jpg | 写真を使わず手続きで描いた(自作) | gold_leaf(金箔の丸屋根・ねぎ坊主と頂の飾り) |

- brick_grey_wall は絵を作らず、castle_brick_grey.jpg(上の WRAD の絵)を小さく貼るキー(中国の城壁の煉瓦の大きさ)。
- 権利: 元の絵の権利(パブリックドメイン・CC0)に従う。描き足した所は自作(このハブの物)。

## 青緑の釉の瓦 castle_tile_turq.jpg(2026-12-19・項目 m-townparts 街の大きな建物 第3回)
作り方: 画像を作るAI **Z-Image-Turbo**(Tongyi-MAI/Z-Image-Turbo。モデルの権利は **Apache License 2.0**。Hugging Face の Space の道具から呼んだ)で1枚作り、縁の模様を外して真ん中の400×400を切り出し、上下左右に鏡写しで並べて 512×512 のつながる絵にした(2×2 に並べて継ぎ目が見えないことを目で確かめた)。材料キー tile_turq(ペルシャのモスクの丸屋根と門の縁)。
依頼文(英語): "flat orthographic seamless texture of persian turquoise and cobalt blue glazed ceramic tile mosaic covering a mosque dome, small repeating geometric pattern, even lighting, no perspective, no shadows, photographic"
権利の注意: 作った絵の使い方は、モデルの Apache-2.0 の権利と Space の使い方の決まりに拠る。写真の素材ではない。
