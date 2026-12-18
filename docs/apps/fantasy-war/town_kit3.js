// 絵で増やす装飾部品(12-14 ユーザー指示: 絵を描ける利点を活かし、絵の足りない所を補う)。
// 大きな絵1枚(4x4区画)に16種の装飾を描いて切り分けた素材絵を使う。形は共通で、絵の違いで部品が増える:
// 店の看板4(パン/酒/武器/薬草)・旗4(太陽/月/木/竜)・色ガラス2・日よけ2・彩色の戸2・壁掛け1・掲示板1。
// 素材絵は assets/castle/tex/castle_<キー>.jpg。材料キーはここで MATERIALS に足す(共通の表 parts_common.js は
// 統合の担当の持ち分なので、正式にはそちらへ移す依頼。ここで足すと作業台で絵が貼れる)。
// 原点=取り付け位置の左下・表=+Z・単位m(看板だけ壁に直角で、板は YZ 面・腕木が -Z へ壁に届く)。
// 作業台のUVは世界座標/タイル寸法(house_build.js)なので、絵が1枚きれいに貼れる条件は:
// 板が正方形でタイル寸法=辺の長さ、かつ置く座標がタイル寸法の倍数(12-16 実測で確認。長方形の板は絵が繰り返した)。
import {box,rod,plate,X,Y,part} from './fantasy_kit1.js';
import {MATERIALS} from './parts_common.js';

const DECO=[
 ['sign_bread','パン屋の看板',0x2e4a34],['sign_mug','酒場の看板',0x5a3a22],
 ['sign_sword','武器屋の看板',0x8a2a22],['sign_herb','薬草屋の看板',0xe8dcc0],
 ['banner_sun','太陽の旗',0xa02020],['banner_moon','月の旗',0x22447a],
 ['banner_tree','木の旗',0x2a5a34],['banner_dragon','竜の旗',0x1c1c1c],
 ['glass_rose','薔薇の色ガラス',0x2a4a8a],['glass_diamond','菱形の色ガラス',0x7a2a2a],
 ['awning_red','赤縞の日よけ',0xb03a30],['awning_blue','青縞の日よけ',0x3a5a8a],
 ['door_teal','青緑の彩色の戸',0x1f6a7a],['door_sun','太陽の彩色の戸',0xb04a20],
 ['tapestry','壁掛けの織物',0x8a7a5a],['notice','掲示板',0x7a5a3a]];
const TILE={awning_red:1.1,awning_blue:1.1,tapestry:1.6,notice:1.2,banner_sun:1.6,banner_moon:1.6,banner_tree:1.6,banner_dragon:1.6,glass_rose:1.6,glass_diamond:1.6,door_teal:2,door_sun:2};
for(const [k,n,col] of DECO) if(!MATERIALS[k]) MATERIALS[k]={n,tex:k,col,tile:TILE[k]||1};

// 表の板(絵が貼られる面)。w×h、左下が原点、厚みは裏へ
const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};

// 店の看板: 壁から出す腕木と、吊るした板(絵は両面に同じ物が出る)
for(const [k,n] of DECO.slice(0,4)) part('dc_'+k,n,'店先の吊り看板(腕木つき・壁に直角)','中世の店の看板',B=>{
 rod(B,'timber',[0,1.35,-.7],[0,1.35,1.05],.09,.09);rod(B,'timber',[0,.75,-.7],[0,1.3,.85],.06,.06);
 [.2,.8].forEach(z=>rod(B,'rope',[0,1.32,z],[0,1.05,z],.03,.03));
 box(B,k,.05,1,1,0,0,.5,0,'');box(B,'timber',.07,.07,1.06,0,1.0,.5,0,'')});
// 旗: 横棒から垂らす布(上端に棒)
for(const [k,n] of DECO.slice(4,8)) part('dc_'+k,n,'壁や門に垂らす旗','紋章の旗',B=>{
 rod(B,'timber',[-.1,1.62,0],[1.7,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
// 色ガラス: アーチの窓枠にはめる板
for(const [k,n] of DECO.slice(8,10)) part('dc_'+k,n,'教会や館の窓にはめる色ガラス','色ガラスの窓',B=>{
 panel(B,k,1.6,1.6,0);box(B,'stone_cut',.12,1.6,.14,-.06,0,-.04,0,'');box(B,'stone_cut',.12,1.6,.14,1.66,0,-.04,0,'');
 box(B,'stone_cut',1.84,.14,.14,.8,1.6,-.04,0,'')});
// 日よけ: 窓や店先の上に斜めに出す布と腕木。幅2.2m=タイル1.1mの2回分・奥行き1.1m=1回分で、
// 絵が横にちょうど2回・縦に1回貼れる(12-18 繰り返しの修正。以前は幅2mで約1.8回・右端で切れた)
for(const [k,n] of DECO.slice(10,12)) part('dc_'+k,n,'店先の日よけ(斜めの布)','市場の日よけ',B=>{
 const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
 q([0,1,0],[2.2,1,0],[2.2,.35,1.1],[0,.35,1.1]);
 [-.05,2.25].forEach(x=>rod(B,'timber',[x,.1,0],[x,.38,1.08],.06,.06))});
// 彩色の戸: 戸口にはめる板(取っ手つき)
for(const [k,n] of DECO.slice(12,14)) part('dc_'+k,n,'彩色した戸の板','彩色の戸',B=>{
 panel(B,k,2,2,0);box(B,'brass',.07,.07,.07,1.7,.95,.05,0,'')});
// 壁掛け: 棒に掛けた織物
part('dc_tapestry','壁掛けの織物','館や宿の壁に掛ける織物','壁掛けの織物',B=>{
 rod(B,'timber',[-.15,1.62,0],[1.75,1.62,0],.06,.06);panel(B,'tapestry',1.6,1.6,0)});
// 掲示板: 壁に付ける板
part('dc_notice','掲示板','依頼やお触れを貼る板','掲示板',B=>{
 panel(B,'notice',1.2,1.2,0);box(B,'timber',1.32,.09,.09,.6,1.2,-.03,0,'');box(B,'timber',1.32,.09,.09,.6,-.09,-.03,0,'')});
export const DECO_KEYS=DECO.map(d=>d[0]);
