// 絵で増やす装飾部品・第4弾(12-17 ユーザー指示「ハブを読んで絵の担当として足りない絵の部品を作ってあげて」)。
// 監査: 装飾48種のうち絨毯1・掲示板1・壁掛け2・カーテン3と薄く、絵は西洋中世に偏っていた。
// 大きな絵1枚(5x4区画)に20種を描いて切り分けた素材絵を使う。形は既存の同種部品と共通で、絵の違いで部品が増える:
// 絨毯3(青いペルシャ/キリム/畳)・壁掛け2(山と松/孔雀)・カーテン2(暖簾/幾何学)・掲示板1(地図)・色ガラス2(幾何学/蓮)・
// 雨戸2(格子/竹すだれ)・日よけ1(ケンテ布)・店の看板2(茶屋/床屋)・旗2(青海波/結び目)・盾1(亀)・彩色の戸2(障子/彫刻)。
// 素材絵は assets/castle/tex/castle_<キー>.jpg。材料キーはここで MATERIALS に足す(共通の表 parts_common.js は
// 統合の担当の持ち分なので、正式にはそちらへ移す依頼。ここで足すと作業台で絵が貼れる)。
// 原点=取り付け位置の左下・表=+Z・単位m。板は正方形でタイル寸法=辺の長さ(作業台のUVは世界座標/タイル寸法のため)。
import {box,rod,part} from './fantasy_kit1.js';
import {MATERIALS} from './parts_common.js';

const DECO4=[
 ['rug_blue','青いペルシャ絨毯',0x22447a],['rug_kilim','キリムの絨毯',0xa03a2a],
 ['tapestry_mountain','山と松の壁掛け',0x22447a],['tapestry_peacock','孔雀の壁掛け',0x8a2a22],
 ['curtain_noren','暖簾',0x22447a],['curtain_geo','幾何学模様のカーテン',0x1f6a7a],
 ['notice_map','地図の掲示板',0xc9b48a],['glass_geo','幾何学の色ガラス',0x2a4a8a],
 ['glass_lotus','蓮の色ガラス',0x2a7a6a],['shutter_lattice','格子の雨戸',0x7a5a3a],
 ['shutter_bamboo','竹すだれの雨戸',0xc9ad72],['awning_kente','ケンテ布の日よけ',0xc9a23a],
 ['sign_tea','茶屋の看板',0x5a3a22],['sign_barber','床屋の看板',0x2e4a34],
 ['banner_wave','青海波の旗',0x22447a],['banner_knot','結び目の旗',0xa02020],
 ['shield_turtle','亀の盾',0x2a6a4a],['door_shoji','障子の戸',0xe8dcc0],
 ['door_carved','彫刻の戸',0x6a4028],['rug_tatami','畳',0xb8b878]];
const TILE4={rug_blue:2,rug_kilim:2,rug_tatami:2,tapestry_mountain:1.6,tapestry_peacock:1.6,
 curtain_noren:1.5,curtain_geo:1.5,notice_map:1.2,glass_geo:1.6,glass_lotus:1.6,
 shutter_lattice:1.4,shutter_bamboo:1.4,awning_kente:1.1,banner_wave:1.6,banner_knot:1.6,
 shield_turtle:.9,door_shoji:2,door_carved:2};
for(const [k,n,col] of DECO4) if(!MATERIALS[k]) MATERIALS[k]={n,tex:k,col,tile:TILE4[k]||1};

const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};

// 絨毯・畳: 床に敷く(原点=左下の角、表は上向き)
for(const [k,n] of [DECO4[0],DECO4[1],DECO4[19]]) part('dc_'+k,n,'床に敷く絨毯・畳','絨毯',B=>{
 const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
 q([0,.02,0],[2,.02,0],[2,.02,2],[0,.02,2])});
// 壁掛け: 棒に掛けた織物
for(const [k,n] of DECO4.slice(2,4)) part('dc_'+k,n,'館や宿の壁に掛ける織物','壁掛けの織物',B=>{
 rod(B,'timber',[-.15,1.62,0],[1.75,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
// カーテン・暖簾: 窓や戸口に掛ける布(上端に棒)
for(const [k,n] of DECO4.slice(4,6)) part('dc_'+k,n,'窓や戸口に掛ける布','窓のカーテン',B=>{
 rod(B,'timber',[-.08,1.52,0],[1.58,1.52,0],.05,.05);panel(B,k,1.5,1.5,0)});
// 掲示板: 壁に付ける板
part('dc_notice_map','地図の掲示板','地図やお触れを貼る板','掲示板',B=>{
 panel(B,'notice_map',1.2,1.2,0);box(B,'timber',1.32,.09,.09,.6,1.2,-.03,0,'');box(B,'timber',1.32,.09,.09,.6,-.09,-.03,0,'')});
// 色ガラス: 窓枠にはめる板
for(const [k,n] of DECO4.slice(7,9)) part('dc_'+k,n,'教会や館の窓にはめる色ガラス','色ガラスの窓',B=>{
 panel(B,k,1.6,1.6,0);box(B,'stone_cut',.12,1.6,.14,-.06,0,-.04,0,'');box(B,'stone_cut',.12,1.6,.14,1.66,0,-.04,0,'');
 box(B,'stone_cut',1.84,.14,.14,.8,1.6,-.04,0,'')});
// 雨戸: 窓の両脇に開いた一組
for(const [k,n] of DECO4.slice(9,11)) part('dc_'+k,n,'窓の両脇に開く戸・すだれの一組','よろい戸',B=>{
 panel(B,k,1.4,1.4,0);box(B,'timber',1.48,.07,.07,.7,1.4,-.02,0,'');box(B,'timber',1.48,.07,.07,.7,-.07,-.02,0,'')});
// 日よけ: 店先の上に斜めに出す布と腕木。幅2.2m=タイル1.1mの2回分・奥行き1.1m=1回分で、
// 絵が横にちょうど2回・縦に1回貼れる(12-18 繰り返しの修正。以前は幅2mで約1.8回・右端で切れた)
part('dc_awning_kente','ケンテ布の日よけ','店先の日よけ(斜めの布)','市場の日よけ',B=>{
 const q=(p1,p2,p3,p4)=>{B.two('awning_kente',p1,p2,p3);B.two('awning_kente',p1,p3,p4)};
 q([0,1,0],[2.2,1,0],[2.2,.35,1.1],[0,.35,1.1]);
 [-.05,2.25].forEach(x=>rod(B,'timber',[x,.1,0],[x,.38,1.08],.06,.06))});
// 店の看板: 壁から出す腕木と、吊るした板(絵は両面に同じ物が出る)
for(const [k,n] of DECO4.slice(12,14)) part('dc_'+k,n,'店先の吊り看板(腕木つき・壁に直角)','中世の店の看板',B=>{
 rod(B,'timber',[0,1.35,-.7],[0,1.35,1.05],.09,.09);rod(B,'timber',[0,.75,-.7],[0,1.3,.85],.06,.06);
 [.2,.8].forEach(z=>rod(B,'rope',[0,1.32,z],[0,1.05,z],.03,.03));
 box(B,k,.05,1,1,0,0,.5,0,'');box(B,'timber',.07,.07,1.06,0,1.0,.5,0,'')});
// 旗: 横棒から垂らす布
for(const [k,n] of DECO4.slice(14,16)) part('dc_'+k,n,'壁や門に垂らす旗','紋章の旗',B=>{
 rod(B,'timber',[-.1,1.62,0],[1.7,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
// 盾の紋章: 壁や門に掛ける盾の板
part('dc_shield_turtle','亀の盾','壁や門に掛ける紋章の盾','紋章の盾',B=>{
 panel(B,'shield_turtle',.9,.9,0);box(B,'timber',.98,.07,.07,.45,.9,-.02,0,'')});
// 彩色の戸: 戸口にはめる板(取っ手つき)
for(const [k,n] of DECO4.slice(17,19)) part('dc_'+k,n,'彩色・彫刻した戸の板','彩色の戸',B=>{
 panel(B,k,2,2,0);box(B,'brass',.07,.07,.07,1.7,.95,.05,0,'')});
export const DECO4_KEYS=DECO4.map(d=>d[0]);
