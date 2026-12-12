// 城を自動で組む: 文化ごとの見た目(形は変えず、部品の作り方と材料だけを変える)。3Dの道具を使わない。
// tex: 材料ごとの絵(assets/castle/tex/castle_<名>.jpg)。merlon: 胸壁の形。roof: 塔の屋根。body: 建物の屋根。
// batter: 壁の根元の張り出し(高さに対する割合)。fore: 門の前の囲い。gateTop: 門の上の建物。
// tint: 絵に掛ける色(省くと今までどおり)。{roof:[赤,緑,青]} の倍率で、絵は共通の表のまま色だけ写真に合わせる(12-13)。
export const CULTURES={
 eu:{name:'欧州の石',tex:{wall:'wall',rubble:'rubble',roof:'roof'},merlon:'square',roof:'cone',body:'gable',batter:0,fore:'barbican',lib:true},
 eub:{name:'欧州の煉瓦',tex:{wall:'brick_red',rubble:'brick_red',roof:'roof'},merlon:'square',roof:'tent',body:'gable',batter:0,fore:'barbican'},
 ru:{name:'ロシアの煉瓦',tex:{wall:'brick_red',rubble:'brick_red',roof:'metal_green'},merlon:'swallow',roof:'tentTall',body:'gable',batter:0,fore:'barbican'},
 jp:{name:'日本',tex:{wall:'plaster',rubble:'ishigaki',roof:'kawara'},merlon:'none',wallKind:'dobei',roof:'hip',body:'hip',batter:.32,fore:'masu',towerAs:'yagura'},
 cn:{name:'中国',tex:{wall:'brick_grey',rubble:'brick_grey',roof:'kawara'},merlon:'square',roof:'hip2',body:'hip',batter:.08,fore:'wengcheng',gateTop:'pavilion2'},
 kr:{name:'朝鮮半島',tex:{wall:'granite',rubble:'granite',roof:'kawara'},merlon:'yeo',roof:'hip',body:'hip',batter:.05,fore:'ongseong',gateTop:'pavilion'},
 me:{name:'イスラームの城塞',tex:{wall:'tapial',rubble:'tapial',roof:'tile_red'},merlon:'pointed',roof:'flat',body:'flat',batter:0,fore:'bent',dome:true},
 mea:{name:'日干し煉瓦',tex:{wall:'mud',rubble:'mud',roof:'mud'},merlon:'round',roof:'flat',body:'flat',batter:.12,fore:'bent',taper:.18},
 oc:{name:'オセアニア(砂岩の植民地ゴシック)',tex:{wall:'sandstone',rubble:'sandstone',roof:'slate'},merlon:'square',roof:'tent',body:'gable',batter:0,fore:'barbican'},
 id:{name:'インドネシア(石の塔と段屋根)',tex:{wall:'rubble',rubble:'rubble',roof:'kawara'},tint:{roof:[1.05,.74,.37]},merlon:'none',roof:'tent',body:'hip2',batter:.1,fore:'bent'},
 alp:{name:'アルプス(シオン城)',tex:{wall:'wall',rubble:'rubble',roof:'tile_red'},merlon:'square',roof:'cone',body:'gable',batter:0,fore:'barbican'},
 af:{name:'アフリカ(ゴンダールの石の城)',tex:{wall:'rubble',rubble:'rubble',roof:'mud'},merlon:'round',roof:'dome',body:'gable',batter:.06,fore:'bent'},
 an:{name:'アンデス(インカの石積み)',tex:{wall:'granite',rubble:'granite',roof:'mud'},merlon:'none',roof:'cone',body:'gableSteep',batter:.15,fore:'bent'},
 rm:{name:'ローマ(サンタンジェロ城)',tex:{wall:'sandstone',rubble:'brick_red',roof:'tile_red'},merlon:'swallow',roof:'flat',body:'gable',batter:.05,fore:'barbican'},
 ne:{name:'北欧(赤煉瓦と緑の銅屋根)',tex:{wall:'brick_red',rubble:'brick_red',roof:'metal_green'},merlon:'square',roof:'tent',body:'gable',batter:0,fore:'barbican'},
 tb:{name:'チベット(ポタラ宮)',tex:{wall:'plaster',rubble:'plaster',roof:'tile_red'},merlon:'none',roof:'flat',body:'flat',batter:.22,fore:'bent'},
 gr:{name:'ギリシャ(ロードス)',tex:{wall:'sandstone',rubble:'sandstone',roof:'tile_red'},merlon:'square',roof:'flat',body:'gable',batter:.08,fore:'barbican'},
 bt:{name:'ブータン(ゾン)',tex:{wall:'plaster',rubble:'rubble',roof:'tile_red'},merlon:'none',roof:'hip2',body:'hip',batter:.18,fore:'bent'},
 in:{name:'インドの砂岩',tex:{wall:'sandstone',rubble:'sandstone',roof:'sandstone'},merlon:'round',roof:'chhatri',body:'flat',batter:.05,fore:'bent'},
 fant:{name:'白亜(異世界)',tex:{wall:'marble',rubble:'marble',roof:'slate_blue'},merlon:'square',roof:'spire',body:'gableSteep',batter:0,fore:'barbican'},
 dark:{name:'黒い石(異世界)',tex:{wall:'obsidian',rubble:'obsidian',roof:'roof_dark'},merlon:'spike',roof:'spike',body:'gableSteep',batter:.06,fore:'barbican'},
 wood:{name:'木と石(異世界)',tex:{wall:'wall',rubble:'rubble',roof:'leaf'},merlon:'round',roof:'cone',body:'gableSteep',batter:0,fore:'barbican'}};
export const CULTURE_KEYS=Object.keys(CULTURES);
// 絵の名前(tex)と共通の表(parts_common.js MATERIALS)の材料キーの対応(12-12 統合仕様)。
// 見た目は変えない。これから新しく貼る物は材料キーで呼ぶ。
export const TEX_TO_MATERIAL={wall:'stone_cut',rubble:'rubble',roof:'slate',brick_red:'brick_red',
 metal_green:'metal_green',plaster:'plaster',ishigaki:'ishigaki',kawara:'kawara',brick_grey:'brick_grey',
 tapial:'tapial',tile_red:'tile_red',mud:'mud',sandstone:'sandstone',granite:'granite',marble:'marble',
 slate_blue:'slate_blue',obsidian:'obsidian',roof_dark:'roof_dark',leaf:'leaf',cobble:'cobble',
 grass:'grass',earth:'earth',rock:'rock',lava:'lava',bark:'bark',plank:'plank',gate:'door_wood'};
// 異世界の4つの柱(どの型にも足せる)
export const MODS={tree:'巨木を使う',float:'浮島に載せる',creature:'異生物の彫刻',deform:'形を異形にする'};

