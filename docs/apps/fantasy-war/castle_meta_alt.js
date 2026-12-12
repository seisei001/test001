// 城の台帳(別案。統合仕様 parts_spec.html・項目 c-castle。12-12 作成、ユーザー指示 12-13「両方を残す」で併記)。
// 本流は castle_meta.js(文化12・部品77種、実測)。こちらは文化12・部品17の簡易版で、未確認を明記した記録として残す。3Dの道具を使わない。
// 項目: id・名前・役割・文化キー・手本(実在の城)・出典・大きさ・材料キー・三角形・権利・状態。
// 分からない物は推測で埋めず「未確認」と書く。材料キーは共通の表(parts_common.js MATERIALS)のキー。
// 三角形は部品の寸法で変わるため、部品ごとの数は未確認(城全体は上限10万以内で試験している)。
const U='未確認';
const RIGHTS='形は自作(他の作品の形・名前・デザインは写していない)。素材絵の出典と権利は assets/castle/tex/CREDITS.md(CC0・Unsplash・Pexels・画像AI)';

// 城の文化12(castle_style.js CULTURES)。手本は型の手本(castle_test2.js REF2)から分かる物だけ。
export const CASTLE_CULTURES=[
 {id:'eu',name:'欧州の石',role:'城の見た目(文化)',culture:'eu',ref:'コンウィ城・ボーマリス城など',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['stone_cut','rubble','slate'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'eub',name:'欧州の煉瓦',role:'城の見た目(文化)',culture:'eub',ref:'マルボルク城',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['brick_red','slate'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'ru',name:'ロシアの煉瓦',role:'城の見た目(文化)',culture:'ru',ref:U,src:U,size:U,materials:['brick_red','metal_green'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'jp',name:'日本',role:'城の見た目(文化)',culture:'jp',ref:'姫路城',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['plaster','ishigaki','kawara'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'cn',name:'中国',role:'城の見た目(文化)',culture:'cn',ref:'西安の城壁',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['brick_grey','kawara'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'kr',name:'朝鮮半島',role:'城の見た目(文化)',culture:'kr',ref:'南漢山城・水原華城',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['granite','kawara'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'me',name:'イスラームの城塞',role:'城の見た目(文化)',culture:'me',ref:'アルハンブラ・アレッポ城',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['tapial','tile_red'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'mea',name:'日干し煉瓦',role:'城の見た目(文化)',culture:'mea',ref:'アルゲ・バム',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['mud'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'in',name:'インドの砂岩',role:'城の見た目(文化)',culture:'in',ref:'ジャイサルメール城',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['sandstone'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'fant',name:'白亜(異世界)',role:'城の見た目(文化)',culture:'fant',ref:'なし(異世界)',src:'—',size:U,materials:['marble','slate_blue'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'dark',name:'黒い石(異世界)',role:'城の見た目(文化)',culture:'dark',ref:'なし(異世界)',src:'—',size:U,materials:['obsidian','roof_dark'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'wood',name:'木と石(異世界)',role:'城の見た目(文化)',culture:'wood',ref:'なし(異世界)',src:'—',size:U,materials:['stone_cut','rubble','leaf'],tri:U,rights:RIGHTS,state:'使用中'},
];

// 城の部品(castle_lib.js・castle_build.js の組み立て関数)。文化キー null=全文化共通(見た目は文化で変わる)。
export const CASTLE_PARTS=[
 {id:'wall',name:'城壁の一間',role:'囲いの壁(wallRun)',culture:null,ref:U,src:U,size:'長さ・厚み・高さは型ごとに決まる(未確認)',materials:['stone_cut','rubble'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'merlon',name:'胸壁',role:'壁・塔の上の防御(形は文化で変わる)',culture:null,ref:U,src:U,size:U,materials:['stone_cut'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'drum',name:'円塔',role:'囲いの塔(drumTower)',culture:null,ref:'コンウィ城の円塔',src:'castle_test2.js REF2(資料 12-12)',size:'半径・高さは型ごとに決まる(未確認)',materials:['stone_cut','slate'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'drumS',name:'小さい円塔',role:'囲いの小塔(drumTower small)',culture:null,ref:U,src:U,size:U,materials:['stone_cut','slate'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'sq',name:'角塔',role:'囲いの塔(sqTower)',culture:null,ref:U,src:U,size:U,materials:['stone_cut','slate'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'gate',name:'門',role:'出入り口(gateBlock)。門前の囲いは文化で変わる',culture:null,ref:U,src:U,size:U,materials:['stone_cut','door_wood'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'keep',name:'天守(方形)',role:'最後の砦・住まい(keep)',culture:null,ref:'ロンドン塔の白い塔',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['stone_cut','slate'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'hall',name:'大広間',role:'集会・食事の建物(hall)',culture:null,ref:'マルボルク城の大食堂',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['stone_cut','slate'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'tenshu',name:'天守(日本)',role:'日本の城の中心(mainTower)',culture:'jp',ref:'姫路城の大天守(外観5重)',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['plaster','ishigaki','kawara'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'residence',name:'館',role:'領主の住まい(residence)',culture:null,ref:U,src:U,size:U,materials:['stone_cut','slate'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'chapel',name:'礼拝堂',role:'祈りの建物(chapel)',culture:null,ref:U,src:U,size:U,materials:['stone_cut','slate'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'well',name:'井戸',role:'水の確保(well)',culture:null,ref:U,src:U,size:U,materials:['rubble'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'stairs',name:'階段',role:'段の移動(stairs)',culture:null,ref:U,src:U,size:U,materials:['cobble'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'ramp',name:'斜路',role:'坂の移動(ramp)',culture:null,ref:U,src:U,size:U,materials:['cobble'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'bridge',name:'橋',role:'堀・川を渡る(bridge)',culture:null,ref:'トラカイ島城の木の橋',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['plank','stone_cut'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'covered',name:'渡り廊下',role:'建物をつなぐ通路(covered)',culture:null,ref:'姫路城の渡櫓',src:'castle_test2.js REF2(資料 12-12)',size:U,materials:['plaster','kawara'],tri:U,rights:RIGHTS,state:'使用中'},
 {id:'house',name:'郭の中の家',role:'住まい・倉庫(house)',culture:null,ref:U,src:U,size:U,materials:['plaster','slate'],tri:U,rights:RIGHTS,state:'使用中'},
];

export const CASTLE_META={cultures:CASTLE_CULTURES,parts:CASTLE_PARTS};

// 共通の表(CULTURES)で城の見た目が無い10文化。作るか近い文化で代用するかはユーザーへの質問(12-12 報告)。
export const CASTLE_MISSING_CULTURES=['gr','tb','ne','rm','an','af','id','alp','bt','oc'];
