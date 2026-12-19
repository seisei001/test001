// 絵で増やす装飾部品・第12弾(12-19 ユーザー指示「次の足りない部品を作って」・絵の担当)。
// 監査(12-19 実測): 装飾202種(看板46・窓28・戸27・旗14・色ガラス10・日よけ10・壁掛け10・
// 雨戸10・カーテン10・盾10・絨毯10・掲示板9・壁板8)。薄い壁板・掲示板・日よけと、
// 文化の薄い欧州の石・欧州煉瓦・チベット・砂漠・黒い石・木と石・ギリシャ・ローマを中心に24種。
// 大きな絵1枚(6x4区画)に描いて切り分けた。装飾202→226種。絵だけ・文字なし・人と動物なし。
// 日よけは幅2.2m・タイル1.1mで横2回・縦1回、絵は継ぎ目を合わせて裾を前縁側へ向けた。
// 材料キーは共通の表 parts_common.js に直接書く。板は正方形でタイル寸法=辺。
import {box,rod,part} from './fantasy_kit1.js';
const DECO12=[
 ['wallpanel_eu_knot','結び目彫刻の壁板(欧州の石)'],['wallpanel_tb_thangka','タンカの壁板(チベット)'],
 ['wallpanel_gr_mosaic','波のモザイク壁板(ギリシャ)'],['wallpanel_rm_fresco','月桂冠の壁画板(ローマ)'],
 ['notice_harvest','収穫祭の掲示板'],['notice_caravan','隊商の掲示板(砂漠)'],
 ['notice_fireworks','花火の掲示板'],['awning_cn_cloud','雲文の日よけ(中国)'],
 ['awning_mea_palm','椰子編みの日よけ(砂漠)'],['awning_eub_stripe','麻縞の日よけ(欧州煉瓦)'],
 ['banner_eu_fleur','百合紋の旗(欧州の石)'],['banner_dark_thorn','いばらと月の旗(黒い石)'],
 ['banner_wood_acorn','どんぐりの旗(木と石)'],['glass_me_girih','幾何学星の色ガラス(中東)'],
 ['glass_ru_arch','アーチの色ガラス(ロシア)'],['shutter_cn_lattice','赤格子の雨戸(中国)'],
 ['shutter_oc_tapa','タパ布の雨戸(オセアニア)'],['curtain_tb_wool','毛織物のカーテン(チベット)'],
 ['curtain_dark_velvet','いばらの天鵞絨カーテン(黒い石)'],['shield_me_crescent','月星の盾(中東)'],
 ['shield_oc_koru','コルの盾(オセアニア)'],['rug_cn_cloud','雲文の絨毯(中国)'],
 ['rug_bt_knot','吉祥結びの絨毯(ブータン)'],['tapestry_me_girih','幾何学星の壁掛け(中東)']];
export const DECO12_KEYS=DECO12.map(d=>d[0]);
const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};
const byKey=k=>DECO12.find(d=>d[0]===k);
for(const k of ['awning_cn_cloud','awning_mea_palm','awning_eub_stripe'])
 part('dc_'+k,byKey(k)[1],'店先の日よけ(斜めの布)','市場の日よけ',B=>{
  const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
  q([0,1,0],[2.2,1,0],[2.2,.35,1.1],[0,.35,1.1]);
  [-.05,2.25].forEach(x=>rod(B,'timber',[x,.1,0],[x,.38,1.08],.06,.06))});
for(const k of ['wallpanel_eu_knot','wallpanel_tb_thangka','wallpanel_gr_mosaic','wallpanel_rm_fresco','tapestry_me_girih'])
 part('dc_'+k,byKey(k)[1],'館や宿の壁に掛ける壁板・織物','壁掛けの織物',B=>{
  rod(B,'timber',[-.15,1.62,0],[1.75,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
for(const k of ['notice_harvest','notice_caravan','notice_fireworks'])
 part('dc_'+k,byKey(k)[1],'お触れや知らせを貼る板','掲示板',B=>{
  panel(B,k,1.2,1.2,0);box(B,'timber',1.32,.09,.09,.6,1.2,-.03,0,'');box(B,'timber',1.32,.09,.09,.6,-.09,-.03,0,'')});
for(const k of ['shutter_cn_lattice','shutter_oc_tapa'])
 part('dc_'+k,byKey(k)[1],'窓の両脇に開く戸の一組','よろい戸',B=>{
  panel(B,k,1.4,1.4,0);box(B,'timber',1.48,.07,.07,.7,1.4,-.02,0,'');box(B,'timber',1.48,.07,.07,.7,-.07,-.02,0,'')});
for(const k of ['curtain_tb_wool','curtain_dark_velvet'])
 part('dc_'+k,byKey(k)[1],'窓や戸口に掛ける布','窓のカーテン',B=>{
  rod(B,'timber',[-.08,1.52,0],[1.58,1.52,0],.05,.05);panel(B,k,1.5,1.5,0)});
for(const k of ['glass_me_girih','glass_ru_arch'])
 part('dc_'+k,byKey(k)[1],'教会や館の窓にはめる色ガラス','色ガラスの窓',B=>{
  panel(B,k,1.6,1.6,0);box(B,'stone_cut',.12,1.6,.14,-.06,0,-.04,0,'');
  box(B,'stone_cut',.12,1.6,.14,1.66,0,-.04,0,'');box(B,'stone_cut',1.84,.14,.14,.8,1.6,-.04,0,'')});
for(const k of ['rug_cn_cloud','rug_bt_knot'])
 part('dc_'+k,byKey(k)[1],'床に敷く絨毯・敷物','絨毯',B=>{
  const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
  q([0,.02,0],[2,.02,0],[2,.02,2],[0,.02,2])});
for(const k of ['shield_me_crescent','shield_oc_koru'])
 part('dc_'+k,byKey(k)[1],'壁や門に掛ける紋章の盾','紋章の盾',B=>{
  panel(B,k,.9,.9,0);box(B,'timber',.98,.07,.07,.45,.9,-.02,0,'')});
for(const k of ['banner_eu_fleur','banner_dark_thorn','banner_wood_acorn'])
 part('dc_'+k,byKey(k)[1],'壁や門に垂らす旗','紋章の旗',B=>{
  rod(B,'timber',[-.1,1.62,0],[1.7,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
