// 絵で増やす装飾部品・第3弾(12-16 ユーザー指示「進めて」。town_kit3.js・town_kit4.js の続き)。
// 大きな絵1枚(4x4区画)に16種の装飾を描いて切り分けた素材絵を使う。形は既存の同種部品と共通で、絵の違いで部品が増える:
// 店の看板4(魚/鍵/本/魔法薬)・旗3(星/山/炎)・壁掛け1(森)・色ガラス2(十字/百合)・日よけ2(緑縞/黄縞)・彩色の戸2(赤/紫)・盾の紋章2(熊/船)。
// 素材絵は assets/castle/tex/castle_<キー>.jpg。材料キーはここで MATERIALS に足す(共通の表 parts_common.js は
// 統合の担当の持ち分なので、正式にはそちらへ移す依頼。ここで足すと作業台で絵が貼れる)。
// 原点=取り付け位置の左下・表=+Z・単位m。絵は1枚が部品の表いっぱいに貼られる(作業台のUVは位置/タイル寸法のため、
// 表の面は x:0..幅, y:0..高さ に置き、タイル寸法=幅にそろえた)。
import {box,rod,part} from './fantasy_kit1.js';
import {MATERIALS} from './parts_common.js';

const DECO3=[
 ['sign_fish','魚屋の看板',0x1f6a7a],['sign_key','鍵屋の看板',0x5a3a22],
 ['sign_book','本屋の看板',0x4a2a6a],['sign_potion','魔法薬屋の看板',0x2a5a34],
 ['banner_star','星の旗',0x22447a],['banner_mountain','山の旗',0x5a6470],
 ['banner_flame','炎の旗',0xa02020],['tapestry_forest','森の壁掛け',0x3a5a3a],
 ['glass_cross','十字の色ガラス',0x2a4a8a],['glass_lily','百合の色ガラス',0x2a6a4a],
 ['awning_green','緑縞の日よけ',0x3a7a4a],['awning_yellow','黄縞の日よけ',0xc9a23a],
 ['door_red','赤の彩色の戸',0xa02a22],['door_purple','紫の彩色の戸',0x5a3a7a],
 ['shield_bear','熊の盾',0xe8dcc0],['shield_ship','船の盾',0x22447a]];
const TILE3={awning_green:1.1,awning_yellow:1.1,tapestry_forest:1.6,banner_star:1.6,banner_mountain:1.6,banner_flame:1.6,glass_cross:1.6,glass_lily:1.6,door_red:2,door_purple:2,shield_bear:.9,shield_ship:.9};
for(const [k,n,col] of DECO3) if(!MATERIALS[k]) MATERIALS[k]={n,tex:k,col,tile:TILE3[k]||1};

// 表の板(絵が貼られる面)。w×h、左下が原点、厚みは裏へ
const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};

// 店の看板: 壁から出す腕木と、吊るした板(絵は両面に同じ物が出る)
for(const [k,n] of DECO3.slice(0,4)) part('dc_'+k,n,'店先の吊り看板(腕木つき・壁に直角)','中世の店の看板',B=>{
 rod(B,'timber',[0,1.35,-.7],[0,1.35,1.05],.09,.09);rod(B,'timber',[0,.75,-.7],[0,1.3,.85],.06,.06);
 [.2,.8].forEach(z=>rod(B,'rope',[0,1.32,z],[0,1.05,z],.03,.03));
 box(B,k,.05,1,1,0,0,.5,0,'');box(B,'timber',.07,.07,1.06,0,1.0,.5,0,'')});
// 旗: 横棒から垂らす布(上端に棒)
for(const [k,n] of DECO3.slice(4,7)) part('dc_'+k,n,'壁や門に垂らす旗','紋章の旗',B=>{
 rod(B,'timber',[-.1,1.62,0],[1.7,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
// 壁掛け: 棒に掛けた織物
part('dc_tapestry_forest','森の壁掛け','館や宿の壁に掛ける織物','壁掛けの織物',B=>{
 rod(B,'timber',[-.15,1.62,0],[1.75,1.62,0],.06,.06);panel(B,'tapestry_forest',1.6,1.6,0)});
// 色ガラス: アーチの窓枠にはめる板
for(const [k,n] of DECO3.slice(8,10)) part('dc_'+k,n,'教会や館の窓にはめる色ガラス','色ガラスの窓',B=>{
 panel(B,k,1.6,1.6,0);box(B,'stone_cut',.12,1.6,.14,-.06,0,-.04,0,'');box(B,'stone_cut',.12,1.6,.14,1.66,0,-.04,0,'');
 box(B,'stone_cut',1.84,.14,.14,.8,1.6,-.04,0,'')});
// 日よけ: 窓や店先の上に斜めに出す布と腕木。幅2.2m=タイル1.1mの2回分・奥行き1.1m=1回分で、
// 絵が横にちょうど2回・縦に1回貼れる(12-18 繰り返しの修正。以前は幅2mで約1.8回・右端で切れた)
for(const [k,n] of DECO3.slice(10,12)) part('dc_'+k,n,'店先の日よけ(斜めの布)','市場の日よけ',B=>{
 const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
 q([0,1,0],[2.2,1,0],[2.2,.35,1.1],[0,.35,1.1]);
 [-.05,2.25].forEach(x=>rod(B,'timber',[x,.1,0],[x,.38,1.08],.06,.06))});
// 彩色の戸: 戸口にはめる板(取っ手つき)
for(const [k,n] of DECO3.slice(12,14)) part('dc_'+k,n,'彩色した戸の板','彩色の戸',B=>{
 panel(B,k,2,2,0);box(B,'brass',.07,.07,.07,1.7,.95,.05,0,'')});
// 盾の紋章: 壁や門に掛ける盾の板
for(const [k,n] of DECO3.slice(14,16)) part('dc_'+k,n,'壁や門に掛ける紋章の盾','紋章の盾',B=>{
 panel(B,k,.9,.9,0);box(B,'timber',.98,.07,.07,.45,.9,-.02,0,'')});
export const DECO3_KEYS=DECO3.map(d=>d[0]);
