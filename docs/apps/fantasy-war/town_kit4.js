// 絵で増やす装飾部品・第2弾(12-14 ユーザー指示「お願い。進めて」)。
// 大きな絵1枚(4x4区画)に16種の装飾を描いて切り分けた素材絵を使う。形は共通で、絵の違いで部品が増える:
// 雨戸4色・カーテン3・盾の紋章4・店の看板2(鍛冶屋/仕立て屋)・王冠の旗1・絨毯1・緑の戸1。
// 素材絵は assets/castle/tex/castle_<キー>.jpg。材料キーはここで MATERIALS に足す(共通の表 parts_common.js は
// 統合の担当の持ち分なので、正式にはそちらへ移す依頼。ここで足すと作業台で絵が貼れる)。
// 原点=取り付け位置の左下・表=+Z・単位m。絵は1枚が部品の表いっぱいに貼られる(作業台のUVは位置/タイル寸法のため、
// 表の面は x:0..幅, y:0..高さ に置き、タイル寸法=幅にそろえた)。
import {box,rod,part} from './fantasy_kit1.js';
import {MATERIALS} from './parts_common.js';

const DECO2=[
 ['shutter_blue','青い雨戸',0x3a5a8a],['shutter_green','緑の雨戸',0x4a7a4a],
 ['shutter_red','赤い雨戸',0xa03a3a],['shutter_white','白い雨戸',0xe8e2d2],
 ['curtain_red','赤いカーテン',0x8a2222],['curtain_blue','青いカーテン',0x3a5a8a],
 ['curtain_lace','レースのカーテン',0xe8e2d2],
 ['shield_lion','獅子の盾',0x8a2a22],['shield_eagle','鷲の盾',0x2a4a7a],
 ['shield_star','星の盾',0x2a5a34],['shield_wave','波の盾',0x1f6a7a],
 ['sign_anvil','鍛冶屋の看板',0x5a3a22],['sign_scissors','仕立て屋の看板',0x2e4a34],
 ['banner_crown','王冠の旗',0x4a2a6a],['rug_red','赤い絨毯',0x9c2a2a],
 ['door_green','緑の彩色の戸',0x3a6a3a]];
const TILE2={rug_red:2,shutter_blue:1.4,shutter_green:1.4,shutter_red:1.4,shutter_white:1.4,curtain_red:1.5,curtain_blue:1.5,curtain_lace:1.5,shield_lion:.9,shield_eagle:.9,shield_star:.9,shield_wave:.9,banner_crown:1.6,door_green:2};
for(const [k,n,col] of DECO2) if(!MATERIALS[k]) MATERIALS[k]={n,tex:k,col,tile:TILE2[k]||1};

// 表の板(絵が貼られる面)。w×h、左下が原点、厚みは裏へ
const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};

// 雨戸: 窓の両脇に開いた一組(絵は閉じた姿)。窓枠の横に付ける
for(const [k,n] of DECO2.slice(0,4)) part('dc_'+k,n,'窓の両脇に開くよろい戸の一組','よろい戸',B=>{
 panel(B,k,1.4,1.4,0);box(B,'timber',1.48,.07,.07,.7,1.4,-.02,0,'');box(B,'timber',1.48,.07,.07,.7,-.07,-.02,0,'')});
// カーテン: 窓の内側に掛ける布(上端に棒)
for(const [k,n] of DECO2.slice(4,7)) part('dc_'+k,n,'窓の内側に掛けるカーテン','窓のカーテン',B=>{
 rod(B,'timber',[-.08,1.52,0],[1.58,1.52,0],.05,.05);panel(B,k,1.5,1.5,0)});
// 盾の紋章: 壁や門に掛ける盾の板
for(const [k,n] of DECO2.slice(7,11)) part('dc_'+k,n,'壁や門に掛ける紋章の盾','紋章の盾',B=>{
 panel(B,k,.9,.9,0);box(B,'timber',.98,.07,.07,.45,.9,-.02,0,'')});
// 店の看板: 壁から出す腕木と、吊るした板(絵は両面に同じ物が出る)
for(const [k,n] of DECO2.slice(11,13)) part('dc_'+k,n,'店先の吊り看板(腕木つき・壁に直角)','中世の店の看板',B=>{
 rod(B,'timber',[0,1.35,-.7],[0,1.35,1.05],.09,.09);rod(B,'timber',[0,.75,-.7],[0,1.3,.85],.06,.06);
 [.2,.8].forEach(z=>rod(B,'rope',[0,1.32,z],[0,1.05,z],.03,.03));
 box(B,k,.05,1,1,0,0,.5,0,'');box(B,'timber',.07,.07,1.06,0,1.0,.5,0,'')});
// 旗: 横棒から垂らす布(上端に棒)
part('dc_banner_crown','王冠の旗','壁や門に垂らす旗','紋章の旗',B=>{
 rod(B,'timber',[-.1,1.62,0],[1.7,1.62,0],.06,.06);panel(B,'banner_crown',1.6,1.6,0)});
// 絨毯: 床に敷く(原点=左下の角、表は上向き)。UVは位置/タイル寸法なので床面でも絵が1枚貼られる
part('dc_rug_red','赤い絨毯','床に敷く絨毯','絨毯',B=>{
 const q=(p1,p2,p3,p4)=>{B.two('rug_red',p1,p2,p3);B.two('rug_red',p1,p3,p4)};
 q([0,.02,0],[2,.02,0],[2,.02,2],[0,.02,2])});
// 彩色の戸: 戸口にはめる板(取っ手つき)
part('dc_door_green','緑の彩色の戸','彩色した戸の板','彩色の戸',B=>{
 panel(B,'door_green',2,2,0);box(B,'brass',.07,.07,.07,1.7,.95,.05,0,'')});
export const DECO2_KEYS=DECO2.map(d=>d[0]);
