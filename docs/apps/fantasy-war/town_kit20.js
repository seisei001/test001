// 絵で増やす装飾部品・第10弾(12-19 ユーザー指示「次の足りない部品を作って」・絵の担当)。
// 監査(12-19 実測): 装飾158種(看板38・窓20・戸19・旗11・色ガラス9・盾9・絨毯9・
// 壁掛け8・雨戸8・カーテン8・日よけ7・掲示板7・壁板5)。薄い壁板・日よけ・掲示板を中心に
// 文化違い20種。装飾158→178種。絵だけ・文字なし・人と動物なし。
// 日よけは幅2.2m・タイル1.1mで横2回・縦1回、絵は継ぎ目を合わせてある。
// 材料キーは共通の表 parts_common.js に直接書く。板は正方形でタイル寸法=辺。
import {box,rod,part} from './fantasy_kit1.js';
const DECO10=[
 ['awning_jp_indigo','藍縞の日よけ(日本)'],['awning_in_marigold','マリーゴールド色の日よけ(インド)'],
 ['awning_oc_pandanus','パンダナス編みの日よけ(オセアニア)'],['wallpanel_cn_lacquer','赤漆と金の雲の壁板(中国)'],
 ['wallpanel_kr_bojagi','ポジャギの壁板(朝鮮)'],['wallpanel_bt_painted','蓮の彩色壁板(ブータン)'],
 ['notice_tavern','宿屋の掲示板'],['notice_tide','潮の掲示板'],
 ['tapestry_cn_cloud','雲文の壁掛け(中国)'],['tapestry_an_rainbow','虹の山の壁掛け(アンデス)'],
 ['shutter_alp_flower','花とハートの雨戸(アルプス)'],['shutter_me_geo','幾何学格子の雨戸(中東)'],
 ['curtain_in_sari','サリー布のカーテン(インド)'],['curtain_ne_wool','毛織物のカーテン(北欧)'],
 ['glass_fant_crystal','水晶の色ガラス(白亜)'],['rug_me_arch','アーチ文の絨毯(中東)'],
 ['shield_jp_tomoe','巴の盾(日本)'],['banner_an_chakana','チャカナの旗(アンデス)'],
 ['banner_ru_sun','太陽の旗(ロシア)'],['banner_bt_lotus','蓮の旗(ブータン)']];
export const DECO10_KEYS=DECO10.map(d=>d[0]);
const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};
const byKey=k=>DECO10.find(d=>d[0]===k);
for(const k of ['awning_jp_indigo','awning_in_marigold','awning_oc_pandanus'])
 part('dc_'+k,byKey(k)[1],'店先の日よけ(斜めの布)','市場の日よけ',B=>{
  const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
  q([0,1,0],[2.2,1,0],[2.2,.35,1.1],[0,.35,1.1]);
  [-.05,2.25].forEach(x=>rod(B,'timber',[x,.1,0],[x,.38,1.08],.06,.06))});
for(const k of ['wallpanel_cn_lacquer','wallpanel_kr_bojagi','wallpanel_bt_painted','tapestry_cn_cloud','tapestry_an_rainbow'])
 part('dc_'+k,byKey(k)[1],'館や宿の壁に掛ける壁板・織物','壁掛けの織物',B=>{
  rod(B,'timber',[-.15,1.62,0],[1.75,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
for(const k of ['notice_tavern','notice_tide'])
 part('dc_'+k,byKey(k)[1],'お触れや知らせを貼る板','掲示板',B=>{
  panel(B,k,1.2,1.2,0);box(B,'timber',1.32,.09,.09,.6,1.2,-.03,0,'');box(B,'timber',1.32,.09,.09,.6,-.09,-.03,0,'')});
for(const k of ['shutter_alp_flower','shutter_me_geo'])
 part('dc_'+k,byKey(k)[1],'窓の両脇に開く戸の一組','よろい戸',B=>{
  panel(B,k,1.4,1.4,0);box(B,'timber',1.48,.07,.07,.7,1.4,-.02,0,'');box(B,'timber',1.48,.07,.07,.7,-.07,-.02,0,'')});
for(const k of ['curtain_in_sari','curtain_ne_wool'])
 part('dc_'+k,byKey(k)[1],'窓や戸口に掛ける布','窓のカーテン',B=>{
  rod(B,'timber',[-.08,1.52,0],[1.58,1.52,0],.05,.05);panel(B,k,1.5,1.5,0)});
part('dc_glass_fant_crystal',byKey('glass_fant_crystal')[1],'教会や館の窓にはめる色ガラス','色ガラスの窓',B=>{
 panel(B,'glass_fant_crystal',1.6,1.6,0);box(B,'stone_cut',.12,1.6,.14,-.06,0,-.04,0,'');
 box(B,'stone_cut',.12,1.6,.14,1.66,0,-.04,0,'');box(B,'stone_cut',1.84,.14,.14,.8,1.6,-.04,0,'')});
part('dc_rug_me_arch',byKey('rug_me_arch')[1],'床に敷く絨毯・敷物','絨毯',B=>{
 const q=(p1,p2,p3,p4)=>{B.two('rug_me_arch',p1,p2,p3);B.two('rug_me_arch',p1,p3,p4)};
 q([0,.02,0],[2,.02,0],[2,.02,2],[0,.02,2])});
part('dc_shield_jp_tomoe',byKey('shield_jp_tomoe')[1],'壁や門に掛ける紋章の盾','紋章の盾',B=>{
 panel(B,'shield_jp_tomoe',.9,.9,0);box(B,'timber',.98,.07,.07,.45,.9,-.02,0,'')});
for(const k of ['banner_an_chakana','banner_ru_sun','banner_bt_lotus'])
 part('dc_'+k,byKey(k)[1],'壁や門に垂らす旗','紋章の旗',B=>{
  rod(B,'timber',[-.1,1.62,0],[1.7,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
