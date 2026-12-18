// 家・城・街の共通の表(統合仕様 parts_spec.html・項目 m-partspec。12-12 22:10 作成)。3Dの道具を使わない。
// 決まったこと(items.json m-partspec の decided): 共通の格子=1マス幅2m・階高2.6m(21:52)/家も城と同じ素材絵にそろえ、
// 材料キーで塗る(21:53)/城と家の文化を1つの表にしてつなぐ(21:54)。表の中身(キーの名前・色・つなぎ方)は私の案(仮)。
// 持ち主=統合の担当(m-partspec)。ほかの担当は読むだけ。足したい行は統合の担当へ依頼する。

// ---- 共通の格子(決定 21:52) ----
export const GRID={cell:2.0,floor:2.6,plinth:0.4};

// ---- 材料キー(決定 21:53) ----
// tex: assets/castle/tex/castle_<tex>.jpg の名前(城と同じ絵)。null=絵が無い(入手が要る)。
// col: 絵が読めない時の色。tile: 絵1枚が覆う大きさ(m)。いまの値は城の TILE と家の色からの案。
export const MATERIALS={
 stone_cut:{n:'切石',tex:'wall',col:0x9d978c,tile:3.0},
 rubble:{n:'荒石',tex:'rubble',col:0x8d8d86,tile:3.0},
 cobble:{n:'石畳',tex:'cobble',col:0x8f897d,tile:3.2},
 cobble_square:{n:'石畳(四角い敷石)',tex:'cobble_square',col:0x94938e,tile:3.2,note:'12-13 WRAD TEXTURES(CC0)の写真。cobble の別の案'},
 stone_honey:{n:'蜂蜜色の石',tex:'stone_honey',col:0xcdac70,tile:3.0,note:'12-13 絵をつないだ(CC0・実物より色が淡い)。家の英国の絵 mapstyle/gv/deco/tex/cotswolds_wall.jpg は別に残る'},
 slate:{n:'石のスレート',tex:'roof',col:0x7a7368,tile:2.6},
 slate_blue:{n:'青いスレート',tex:'slate_blue',col:0x5a6470,tile:2.6},
 roof_dark:{n:'黒い屋根',tex:'roof_dark',col:0x3a3838,tile:2.6},
 plaster:{n:'漆喰',tex:'plaster',col:0xebe3d0,tile:3.0},
 timber:{n:'木骨(柱・梁)',tex:'timber',col:0x4a3524,tile:1.0},
 plank:{n:'板',tex:'plank',col:0x8a5a3c,tile:2.0},
 door_wood:{n:'戸・門の板',tex:'gate',col:0x5b3b22,tile:1.0},
 thatch:{n:'茅',tex:'thatch',col:0xb0925a,tile:2.0},
 tile_red:{n:'赤い瓦',tex:'tile_red',col:0xa5563c,tile:2.6},
 kawara:{n:'瓦(東アジア)',tex:'kawara',col:0x4b4f55,tile:2.6},
 brick_red:{n:'赤煉瓦',tex:'brick_red',col:0x9b4a36,tile:3.0},
 brick_grey:{n:'灰色の煉瓦',tex:'brick_grey',col:0x9a9a96,tile:3.0},
 mud:{n:'日干し煉瓦・土壁',tex:'mud',col:0xb48a5c,tile:3.0},
 tapial:{n:'版築',tex:'tapial',col:0xd9c7a2,tile:3.0},
 sandstone:{n:'砂岩',tex:'sandstone',col:0xd8a86a,tile:3.0},
 granite:{n:'花崗岩',tex:'granite',col:0xa8a093,tile:3.0},
 ishigaki:{n:'石垣',tex:'ishigaki',col:0x8a857c,tile:3.0},
 marble:{n:'大理石',tex:'marble',col:0xe9e2d2,tile:3.0},
 obsidian:{n:'黒曜石',tex:'obsidian',col:0x2b2b30,tile:3.0},
 metal_green:{n:'緑青の金属屋根',tex:'metal_green',col:0x4f7a68,tile:2.6},
 bark:{n:'木の皮',tex:'bark',col:0x5a4330,tile:2.0},
 leaf:{n:'葉',tex:'leaf',col:0x4f8a3c,tile:2.0},
 grass:{n:'草地',tex:'grass',col:0x6c8f4a,tile:9.0},
 grass_lawn:{n:'草地(芝)',tex:'grass_lawn',col:0x6f8a59,tile:9.0,note:'12-13 WRAD TEXTURES(CC0)の写真。grass の別の案'},
 earth:{n:'土',tex:'earth',col:0x7a5a3a,tile:4.0},
 rock:{n:'岩',tex:'rock',col:0x8a847b,tile:4.0},
 water:{n:'水(堀・池)',col:0x4a86b0,tile:6.0,note:'12-17 城の水の堀(castle_parts3.js)のために足した。絵は無く色だけ(城の画面の水と同じ色)'},
 // 12-19 城の側(c-castle)が足した。ユーザー「絵が足りなくない？」を受けて第5・6便の城の材料を点検し、合わない所を直す新しいキー(今のキーは変えない)
 brick_small:{n:'小さい赤煉瓦(城壁の煉瓦の大きさ)',tex:'brick_kremlin',col:0x8f3e2c,tile:.85,note:'12-19 brick_red の絵の煉瓦を深い赤に・目地を暗く塗り直して小さく貼る(1段約10cm・castle_tex_c7.py)。brick_red は1段が約70cmに見え、目地が白くクレムリンには合わなかった'},
 brick_grey_wall:{n:'灰色の城壁の煉瓦',tex:'brick_grey',col:0x9a9a96,tile:1.2,note:'12-19 brick_grey と同じ絵を小さく貼る(1段約13cm)。中国の城壁の煉瓦の大きさ'},
 tapial_layers:{n:'版築(型枠の段と横木の穴)',tex:'tapial_layers',col:0xb08a5c,tile:3.0,note:'12-19 tapial の絵を地に、型枠の継ぎ目の筋と横木の穴を Claude が描き足した(assets/castle/tools/castle_tex_c7.py)'},
 gold_leaf:{n:'金箔の丸屋根',tex:'gold_leaf',col:0xd6a83e,tile:2.0,note:'12-19 Claude が手続きで描いた絵(写真なし・castle_tex_c7.py)。brass は傷と緑青のある真鍮で、金の丸屋根には暗すぎた'},
 lava:{n:'溶岩',tex:'lava',col:0xc0461c,tile:4.0},
 // 12-13 ユーザー「部品作りに活かそう」: m-collect が集めた CC0 の絵(CREDITS.md)で、足りなかったキーを足した(家の部品 fantasy_kit1.js が使う)
 snow:{n:'雪の塊',tex:'snow',col:0xf2f6f8,tile:2.0},
 ice:{n:'氷',tex:'ice',col:0xbfe3f2,tile:1.0},
 felt:{n:'フェルト・布の覆い',tex:'felt',col:0xeee8da,tile:1.5},
 rope:{n:'綱・紐',tex:'rope',col:0x7a5a3a,tile:.5},
 weave:{n:'竹・籐の網代',tex:'weave',col:0xc9ad72,tile:1.0},
 paint_red:{n:'赤く塗った板',tex:'paint_red',col:0x8c2f24,tile:2.0},
 paint_white:{n:'白く塗った面',tex:'paint_white',col:0xf0ece2,tile:2.0},
 paint_orange:{n:'橙に塗った板',tex:'paint_orange',col:0xd2691e,tile:1.0},
 // 12-14 Claude が手続きで描いた絵(写真なし・assets/castle/tools/claude_tex.py)。色で直に塗っていた前の作り方の家を材料キーで塗るため(ユーザー「色だけの部品を探して君が描いた絵を使って部品にして」)
 plaster_ochre:{n:'黄土色の塗り壁',tex:'plaster_ochre',col:0xe2c48f,tile:3.0,note:'12-14 Claude が描いた絵'},
 timber_red:{n:'赤茶に塗った木骨',tex:'timber_red',col:0x7a3522,tile:1.0,note:'12-14 Claude が描いた絵(ドイツ中部の木骨)'},
 paint_blue:{n:'青く塗った板',tex:'paint_blue',col:0x3f6ea3,tile:2.0,note:'12-14 Claude が描いた絵'},
 paint_purple:{n:'紫に塗った板',tex:'paint_purple',col:0x6a4a86,tile:2.0,note:'12-14 Claude が描いた絵'},
 tuff:{n:'凝灰岩',tex:'tuff',col:0xe3d2bb,tile:3,note:'12-14 Claude が描いた絵(カッパドキアの岩。砂岩の絵は切石の積みで、煉瓦に見えた)'},
 brass:{n:'真鍮・金色の金属',tex:'brass',col:0xc9a23a,tile:.5},
 // 12-16 ユーザー「8枚すべて」: 写真集の写真から作った絵(項目 m-collect。出版社の許可ありとユーザー申告 12-13)。今の既定の絵は変えず、別の案として足す
 thatch_bk_brown:{n:'茅(茶・写真集)',tex:'thatch_bk_brown',col:0x685b4e,tile:2.0,note:'12-16 写真集の写真。thatch の別の案'},
 thatch_bk_grey:{n:'茅(灰茶・写真集)',tex:'thatch_bk_grey',col:0x746858,tile:2.0,note:'12-16 写真集の写真。thatch の別の案'},
 slate_bk_nail:{n:'スレート(釘の頭あり・写真集)',tex:'slate_bk_nail',col:0x565257,tile:2.6,note:'12-16 写真集の写真。slate の別の案'},
 slate_bk_flat:{n:'スレート(平ら・写真集)',tex:'slate_bk_flat',col:0x59575b,tile:2.6,note:'12-16 写真集の写真。slate の別の案'},
 tile_bk_lichen:{n:'平瓦(苔と地衣・写真集)',tex:'tile_bk_lichen',col:0x7a6656,tile:2.6,note:'12-16 写真集の写真。tile_red の別の案'},
 tile_bk_red:{n:'平瓦(赤茶・写真集)',tex:'tile_bk_red',col:0x857169,tile:2.6,note:'12-16 写真集の写真(元の屋根が小さくぼやけ気味)。tile_red の別の案'},
 timber_bk_brick:{n:'木骨と斜めの煉瓦(写真集)',tex:'timber_bk_brick',col:0x907e6f,tile:1.6,note:'12-16 写真集の写真。柱と煉瓦の詰め物が一枚の壁の絵'},
 timber_bk_studs:{n:'細い柱と煉瓦の木骨(写真集)',tex:'timber_bk_studs',col:0xa48a73,tile:1.0,note:'12-16 写真集の写真。柱の傾きを縦にそろえた。柱と煉瓦が一枚の壁の絵'},
 // 12-17 街の物(項目 m-townparts・仕様 parts_spec.html 0-12)。ユーザー「街の道は全て部品」「広場も空き地もテクスチャなどの部品で埋めよう」「ちゃんと検索してよ」。
 // Poly Haven(CC0)の写真の絵。取り出し元と作者は assets/castle/tex/CREDITS.md。今ある絵は変えず、新しいキーとして足した。tile は Poly Haven の絵の実寸の目安(私の見立て)
 road_cobble:{n:'灰色の石畳(道)',tex:'road_cobble',col:0x918b7f,tile:2.5,note:'12-17 Poly Haven cobblestone_floor_08(CC0)'},
 pave_fan:{n:'扇形の石畳(広場)',tex:'pave_fan',col:0x514b43,tile:3.0,note:'12-17 Poly Haven patterned_cobblestone(CC0)'},
 flag_grey:{n:'灰色の大きな敷石',tex:'flag_grey',col:0x837e72,tile:3.0,note:'12-17 Poly Haven large_grey_tiles(CC0)'},
 ashlar_cream:{n:'白亜の切石(淡いクリーム)',tex:'ashlar_cream',col:0xb19c79,tile:2.5,note:'12-17 Poly Haven marble_01(CC0)。白亜(fant)の壁と床'},
 flag_rough:{n:'不揃いの平石の敷石',tex:'flag_rough',col:0x655547,tile:2.5,note:'12-17 Poly Haven monastery_stone_floor(CC0)'},
 pave_rect:{n:'長方形の敷石',tex:'pave_rect',col:0x7f6c55,tile:2.5,note:'12-17 Poly Haven rectangular_paving(CC0)'},
 road_dirt:{n:'小石まじりの土の道',tex:'road_dirt',col:0x463423,tile:3.0,note:'12-17 Poly Haven stony_dirt_path(CC0)'},
 path_grass:{n:'草の生えた踏み分け道',tex:'path_grass',col:0x8d8062,tile:3.0,note:'12-17 Poly Haven grass_path_2(CC0)'},
 gravel:{n:'砂利',tex:'gravel',col:0xa28564,tile:2.0,note:'12-17 Poly Haven gravel_floor(CC0)'},
 lot_grass:{n:'まばらな草地(空き地)',tex:'lot_grass',col:0x4f3d15,tile:3.0,note:'12-17 Poly Haven sparse_grass(CC0)'},
 lot_dirt:{n:'ならした土(空き地)',tex:'lot_dirt',col:0x6f6250,tile:3.0,note:'12-17 Poly Haven raked_dirt(CC0)'},
 lot_dry:{n:'枯れ草の地面(空き地)',tex:'lot_dry',col:0xac9379,tile:3.0,note:'12-17 Poly Haven withered_grass(CC0)'},
 stone_rough:{n:'不揃いの石積み',tex:'stone_rough',col:0xa18261,tile:2.5,note:'12-17 Poly Haven medieval_blocks_05(CC0)。橋・岸壁'},
 wall_dry:{n:'空積みの石垣(区画の塀)',tex:'wall_dry',col:0x877763,tile:2.5,note:'12-17 Poly Haven old_stone_wall(CC0)'},
 wall_mossy:{n:'苔むした石の塀',tex:'wall_mossy',col:0x4e4430,tile:2.5,note:'12-17 Poly Haven mossy_stone_wall(CC0)'},
 quay_block:{n:'大きな切石の積み(岸壁)',tex:'quay_block',col:0x77664c,tile:3,note:'12-17 Poly Haven rustic_stone_wall(CC0)'},
 plaster_worn:{n:'古びた白い塗り壁',tex:'plaster_worn',col:0x857f73,tile:3,note:'12-17 Poly Haven worn_mossy_plasterwall(CC0)'},
 plank_fence:{n:'風雨にさらされた縦板(板塀)',tex:'plank_fence',col:0x50433a,tile:2,note:'12-17 Poly Haven weathered_planks(CC0)'},
 plank_siding:{n:'横板の下見張り(倉・納屋)',tex:'plank_siding',col:0x4c3d32,tile:2,note:'12-17 Poly Haven weathered_plank_siding(CC0)'},
 gate_plank:{n:'鋲を打った板戸',tex:'gate_plank',col:0x41291a,tile:2,note:'12-17 Poly Haven wooden_gate(CC0)'},
 roof_slate_grey:{n:'灰色の石の屋根板',tex:'roof_slate_grey',col:0x787a78,tile:2.5,note:'12-17 Poly Haven grey_roof_tiles_02(CC0)'},
 barrel:{n:'樽の板と箍',tex:'barrel',col:0x40332b,tile:1,note:'12-17 Poly Haven wooden_barrel(CC0)'},
 farm_furrow:{n:'畝のある畑',tex:'farm_furrow',col:0x5b4b31,tile:4,note:'12-17 Poly Haven farm_furrows(CC0)'},
 farm_soil:{n:'耕した畑の土',tex:'farm_soil',col:0x583f28,tile:3,note:'12-17 Poly Haven farm_soil(CC0)'},
 road_mossy:{n:'苔の生えた石畳(古い道)',tex:'road_mossy',col:0x776c4c,tile:2.5,note:'12-17 Poly Haven mossy_cobblestone(CC0)'},
 road_grassy:{n:'草の生えた平石の道',tex:'road_grassy',col:0x786651,tile:2.5,note:'12-17 Poly Haven grassy_cobblestone(CC0)'},
 shore_pebble:{n:'川原の小石',tex:'shore_pebble',col:0x7b6851,tile:2,note:'12-17 Poly Haven dry_river_pebbles(CC0)'},
 riverbed:{n:'川底の小石と砂',tex:'riverbed',col:0x796c5b,tile:3,note:'12-17 Poly Haven river_small_rocks(CC0)'},
 sand_damp:{n:'湿った砂(水際)',tex:'sand_damp',col:0x7d5e38,tile:3,note:'12-17 Poly Haven damp_sand(CC0)'},
 yard_chips:{n:'木屑の地面(作業場)',tex:'yard_chips',col:0x50381b,tile:2,note:'12-17 Poly Haven wood_chips(CC0)'},
 palisade:{n:'丸太を並べた柵',tex:'palisade',col:0x73675c,tile:2,note:'12-17 Poly Haven medieval_wood(CC0)'},
 fruit_red:{n:'赤い果物(色だけ)',tex:null,col:0xb8322a,tile:1.0,note:'12-18 絵の上手なAIの屋台の品物。絵は貼らない'},
 fruit_yellow:{n:'黄色い果物(色だけ)',tex:null,col:0xd9b22e,tile:1.0,note:'12-18 屋台の品物。絵は貼らない'},
 terracotta:{n:'素焼きの壺(色だけ)',tex:null,col:0xb5653a,tile:1.0,note:'12-18 屋台の壺。屋根瓦の絵にしないため色だけ'},
 iron:{n:'鉄の金具(色だけ)',tex:null,col:0x3c3f44,tile:1.0,note:'12-18 クレーンの金具・計量所の秤。黒い屋根の絵にしないため色だけ'},
 ash:{n:'灰(色だけ)',tex:null,col:0x9a948a,tile:1.0,note:'12-18 壊れた家の焼け跡。切石の絵にしないため色だけ'},
 water_tex:{n:'水面(絵あり・川と池)',tex:'water',col:0x597372,tile:8,note:'12-17 画像を作るAI Z-Image-Turbo(Apache-2.0)で作り、上下左右つながるように直した。城の堀の water(色だけ)は変えない'},
 glass:{n:'窓のガラス',tex:null,col:0x9ad0e8,tile:1.0,note:'絵は貼らない(透ける物は色で表す)'},
 dark:{n:'開口の暗がり(窓・戸の奥)',tex:null,col:0x23211f,tile:1.0,note:'絵は貼らない'}
};

// ---- 文化の表(決定 21:54: 1つの表にしてつなぐ) ----
// castle: castle_style.js の CULTURES のキー(null=城の見た目がまだ無い)。
// regions: house_lib.js の REG(格子の家の地域)。houses: town_parts.js の CULT_HOUSES のキー。fantasy: 異世界の家(fantasy_*.js)。
// つなぎ方(欧州の城→家の地域、異世界の城→異世界の家)は私の案。
export const CULTURES={
 eu:{n:'欧州の石',castle:'eu',regions:['plaster','cotswold','suffolk','plank'],houses:null,fantasy:[]},
 eub:{n:'欧州の煉瓦',castle:'eub',regions:['brick','fachwerk'],houses:null,fantasy:[]},
 ru:{n:'ロシア',castle:'ru',regions:[],houses:'ru',fantasy:[]},
 jp:{n:'日本',castle:'jp',regions:[],houses:'jp',fantasy:[]},
 cn:{n:'中国',castle:'cn',regions:[],houses:'cn',fantasy:[]},
 kr:{n:'朝鮮',castle:'kr',regions:[],houses:'kr',fantasy:[]},
 me:{n:'中東・イスラーム',castle:'me',regions:[],houses:'me',fantasy:[]},
 mea:{n:'砂漠(日干し煉瓦)',castle:'mea',regions:[],houses:'mea',fantasy:[]},
 in:{n:'インド',castle:'in',regions:[],houses:'in',fantasy:[]},
 fant:{n:'白亜(異世界)',castle:'fant',regions:[],houses:null,fantasy:['f_crystal','f_floating','f_shell','f_treehouse','f_crooked']},
 dark:{n:'黒い石(異世界)',castle:'dark',regions:[],houses:null,fantasy:['f_bone','f_rockcut','f_burrow','f_crooked']},
 wood:{n:'木と石(異世界)',castle:'wood',regions:[],houses:null,fantasy:['f_mushroom','f_treehouse','f_stump','f_stilt','f_boat']},
 gr:{n:'ギリシャ',castle:null,regions:[],houses:'gr',fantasy:[]},
 tb:{n:'チベット',castle:null,regions:[],houses:'tb',fantasy:[]},
 ne:{n:'北欧',castle:null,regions:[],houses:'ne',fantasy:[]},
 rm:{n:'ローマ',castle:null,regions:[],houses:'rm',fantasy:[]},
 an:{n:'アンデス',castle:null,regions:[],houses:'an',fantasy:[]},
 af:{n:'アフリカ',castle:null,regions:[],houses:'af',fantasy:[]},
 id:{n:'インドネシア',castle:null,regions:[],houses:'id',fantasy:[]},
 alp:{n:'アルプス',castle:null,regions:[],houses:'alp',fantasy:[]},
 bt:{n:'ブータン',castle:null,regions:[],houses:'bt',fantasy:[]},
 oc:{n:'オセアニア',castle:null,regions:[],houses:'oc',fantasy:[]}
};
// 文化に属さない異世界の家(どの異世界の城でも使える): f_ice・f_yurt・f_pumpkin
export const FANTASY_FREE=['f_ice','f_yurt','f_pumpkin'];
