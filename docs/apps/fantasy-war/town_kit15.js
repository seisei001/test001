// 絵で増やす装飾部品・第5弾(12-17 ユーザー指示「次の足りない部品作成に移って」・絵の担当)。
// 第4弾後の監査: 装飾68種(看板12・旗10・戸7・盾7・色ガラス6・雨戸6・日よけ5・カーテン5・絨毯4・壁掛け4・掲示板2)。
// 薄いのは掲示板・絨毯・壁掛け・日よけ・カーテン。文化では朝鮮・アンデス・オセアニア・インドネシア・北欧・
// ロシア・チベット/ブータンに絵の装飾が無かった。大きな絵1枚(4x4区画)に16種を描いて切り分けた素材絵と、
// 使われていなかった既存の絵4枚(汎用シャッター・スレート・毛皮・蛇紋石)で20種。装飾は68→88種。
// 素材絵は assets/castle/tex/castle_<キー>.jpg(既存4枚はアップロード済み・新規16枚は要アップロード)。
// 材料キーはここで MATERIALS に足す(共通の表 parts_common.js は統合の担当の持ち分なので、
// 正式にはそちらへ移す依頼。ここで足すと作業台で絵が貼れる)。
// 原点=取り付け位置の左下・表=+Z・単位m。板は正方形でタイル寸法=辺の長さ(作業台のUVは世界座標/タイル寸法のため)。
import {box,rod,part} from './fantasy_kit1.js';
import {MATERIALS} from './parts_common.js';

const DECO5=[
 ['rug_andean','アンデスの織物絨毯',0xa03a2a],['rug_pandanus','パンダナスの敷物',0xc9ad72],
 ['tapestry_koru','コルの壁掛け',0x8a2a22],['tapestry_rune','ルーンの壁掛け',0x2a3a4a],
 ['curtain_ger','ゲルのフェルト幕',0xe8dcc0],['curtain_batik','バティックのカーテン',0x22447a],
 ['awning_bamboo','竹すだれの日よけ',0xc9a23a],['awning_ikat','イカットの日よけ',0xa02020],
 ['notice_festival','祭りの掲示板',0xa03a2a],['notice_ship','港の掲示板',0x7a5a3a],
 ['glass_mosaic','モザイクの色ガラス',0xc9a23a],['shutter_hanji','韓紙の格子戸',0xe8dcc0],
 ['door_hanok','韓屋の板戸',0x8a5a3c],['door_russian','ロシアの彩色の戸',0x2e5a3a],
 ['banner_mandala','曼荼羅の旗',0xa02020],['shield_sunstone','太陽石の盾',0x8d8d86],
 // 既存の未使用の絵を使う分(絵の名前はキーと違う)
 ['shutter_plain','木の雨戸',0x7a5a3a,'shutter'],['wallpanel_slate','スレートの壁板',0x5a6470,'slate'],
 ['rug_fur','毛皮の敷物',0x8a6a4a,'fur'],['wallpanel_serpentine','蛇紋石の壁板',0x2a6a4a,'serpentine']];
const TILE5={rug_andean:2,rug_pandanus:2,rug_fur:2,tapestry_koru:1.6,tapestry_rune:1.6,
 wallpanel_serpentine:1.6,curtain_ger:1.5,curtain_batik:1.5,awning_bamboo:1.1,awning_ikat:1.1,
 notice_festival:1.2,notice_ship:1.2,wallpanel_slate:1.6,glass_mosaic:1.6,shutter_hanji:1.4,
 shutter_plain:1.4,door_hanok:2,door_russian:2,banner_mandala:1.6,shield_sunstone:.9};
for(const [k,n,col,tex] of DECO5) if(!MATERIALS[k]) MATERIALS[k]={n,tex:tex||k,col,tile:TILE5[k]||1};

const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};
const byKey=k=>DECO5.find(d=>d[0]===k);

// 絨毯・敷物: 床に敷く(原点=左下の角、表は上向き)
for(const k of ['rug_andean','rug_pandanus','rug_fur']) part('dc_'+k,byKey(k)[1],'床に敷く絨毯・敷物','絨毯',B=>{
 const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
 q([0,.02,0],[2,.02,0],[2,.02,2],[0,.02,2])});
// 壁掛け・壁板: 棒に掛けた織物/壁に付ける板
for(const k of ['tapestry_koru','tapestry_rune','wallpanel_serpentine','wallpanel_slate']) part('dc_'+k,byKey(k)[1],'館や宿の壁に掛ける織物・壁板','壁掛けの織物',B=>{
 rod(B,'timber',[-.15,1.62,0],[1.75,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
// カーテン・幕: 窓や戸口に掛ける布(上端に棒)
for(const k of ['curtain_ger','curtain_batik']) part('dc_'+k,byKey(k)[1],'窓や戸口に掛ける布','窓のカーテン',B=>{
 rod(B,'timber',[-.08,1.52,0],[1.58,1.52,0],.05,.05);panel(B,k,1.5,1.5,0)});
// 日よけ: 店先の上に斜めに出す布と腕木。幅2.2m=タイル1.1mの2回分・奥行き1.1m=1回分で、
// 絵が横にちょうど2回・縦に1回貼れる(12-18 繰り返しの修正。以前は幅2mで約1.8回・右端で切れた)
for(const k of ['awning_bamboo','awning_ikat']) part('dc_'+k,byKey(k)[1],'店先の日よけ(斜めの布)','市場の日よけ',B=>{
 const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
 q([0,1,0],[2.2,1,0],[2.2,.35,1.1],[0,.35,1.1]);
 [-.05,2.25].forEach(x=>rod(B,'timber',[x,.1,0],[x,.38,1.08],.06,.06))});
// 掲示板: 壁に付ける板
for(const k of ['notice_festival','notice_ship']) part('dc_'+k,byKey(k)[1],'お触れや知らせを貼る板','掲示板',B=>{
 panel(B,k,1.2,1.2,0);box(B,'timber',1.32,.09,.09,.6,1.2,-.03,0,'');box(B,'timber',1.32,.09,.09,.6,-.09,-.03,0,'')});
// 色ガラス: 窓枠にはめる板
part('dc_glass_mosaic','モザイクの色ガラス','教会や館の窓にはめる色ガラス','色ガラスの窓',B=>{
 panel(B,'glass_mosaic',1.6,1.6,0);box(B,'stone_cut',.12,1.6,.14,-.06,0,-.04,0,'');box(B,'stone_cut',.12,1.6,.14,1.66,0,-.04,0,'');
 box(B,'stone_cut',1.84,.14,.14,.8,1.6,-.04,0,'')});
// 雨戸・格子戸: 窓の両脇に開いた一組
for(const k of ['shutter_hanji','shutter_plain']) part('dc_'+k,byKey(k)[1],'窓の両脇に開く戸の一組','よろい戸',B=>{
 panel(B,k,1.4,1.4,0);box(B,'timber',1.48,.07,.07,.7,1.4,-.02,0,'');box(B,'timber',1.48,.07,.07,.7,-.07,-.02,0,'')});
// 彩色の戸: 戸口にはめる板(取っ手つき)
for(const k of ['door_hanok','door_russian']) part('dc_'+k,byKey(k)[1],'彩色・板張りの戸の板','彩色の戸',B=>{
 panel(B,k,2,2,0);box(B,'brass',.07,.07,.07,1.7,.95,.05,0,'')});
// 旗: 横棒から垂らす布
part('dc_banner_mandala','曼荼羅の旗','壁や門に垂らす旗','紋章の旗',B=>{
 rod(B,'timber',[-.1,1.62,0],[1.7,1.62,0],.06,.06);panel(B,'banner_mandala',1.6,1.6,0)});
// 盾の紋章: 壁や門に掛ける盾の板
part('dc_shield_sunstone','太陽石の盾','壁や門に掛ける紋章の盾','紋章の盾',B=>{
 panel(B,'shield_sunstone',.9,.9,0);box(B,'timber',.98,.07,.07,.45,.9,-.02,0,'')});
export const DECO5_KEYS=DECO5.map(d=>d[0]);
