// 絵で増やす装飾部品・第15弾(12-19 ユーザー指示「次の足りない部品を作って」・絵の担当)。
// 監査(12-19 実測): 装飾274種(看板62・窓28・戸27・旗19・日よけ16・掲示板16・壁板16・
// 色ガラス15・壁掛け15・雨戸15・カーテン15・盾15・絨毯15)。文化の薄い朝鮮・砂漠・日本・
// アフリカ・北欧・ロシア・アルプス・ギリシャ・欧州煉瓦・ブータン・黒い石(各6)を中心に24種。
// 大きな絵1枚(6x4区画)に描いて切り分けた。装飾274→298種。絵だけ・文字なし・人と動物なし。
// 材料キーは共通の表 parts_common.js の MATERIALS に直接書く。板は正方形でタイル寸法=辺。
import {box,rod,part} from './fantasy_kit1.js';
const DECO15=[
 ['sign_jp_fan','扇子屋の看板(日本)'],['sign_kr_hat','帽子屋の看板(朝鮮)'],
 ['sign_mea_leather','革屋の看板(砂漠)'],['sign_af_gold','金細工屋の看板(アフリカ)'],
 ['sign_ne_fur','毛皮屋の看板(北欧)'],['sign_ru_boots','靴屋の看板(ロシア)'],
 ['glass_alp_edelweiss','エーデルワイスの色ガラス(アルプス)'],['glass_dark_thorn','いばらの色ガラス(黒い石)'],
 ['glass_jp_sakura','桜の色ガラス(日本)'],['tapestry_bt_mountain','雪山の壁掛け(ブータン)'],
 ['tapestry_gr_wave','波の壁掛け(ギリシャ)'],['tapestry_ru_sun','太陽の壁掛け(ロシア)'],
 ['shutter_jp_lattice','格子の雨戸(日本)'],['shutter_eub_flower','花の雨戸(欧州煉瓦)'],
 ['curtain_kr_bojagi','ポジャギのカーテン(朝鮮)'],['curtain_mea_stripe','縞のカーテン(砂漠)'],
 ['shield_gr_olive','オリーブの盾(ギリシャ)'],['shield_alp_edelweiss','エーデルワイスの盾(アルプス)'],
 ['rug_jp_indigo','藍の絨毯(日本)'],['rug_dark_thorn','いばらの絨毯(黒い石)'],
 ['banner_af_sun','太陽の旗(アフリカ)'],['wallpanel_ne_knot','結び目彫刻の壁板(北欧)'],
 ['notice_bt_festival','祭の掲示板(ブータン)'],['awning_gr_stripe','青縞の日よけ(ギリシャ)']];
export const DECO15_KEYS=DECO15.map(d=>d[0]);
const byKey=k=>DECO15.find(d=>d[0]===k);
const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};
for(const k of DECO15_KEYS.slice(0,6))
 part('dc_'+k,byKey(k)[1],'店先の吊り看板(腕木つき・壁に直角)','文化違いの店の看板',B=>{
  rod(B,'timber',[0,1.35,-.7],[0,1.35,1.05],.09,.09);rod(B,'timber',[0,.75,-.7],[0,1.3,.85],.06,.06);
  [.2,.8].forEach(z=>rod(B,'rope',[0,1.32,z],[0,1.05,z],.03,.03));
  box(B,k,.05,1,1,0,0,.5,0,'');box(B,'timber',.07,.07,1.06,0,1.0,.5,0,'')});
for(const k of ['glass_alp_edelweiss','glass_dark_thorn','glass_jp_sakura'])
 part('dc_'+k,byKey(k)[1],'教会や館の窓にはめる色ガラス','色ガラスの窓',B=>{
  panel(B,k,1.6,1.6,0);box(B,'stone_cut',.12,1.6,.14,-.06,0,-.04,0,'');
  box(B,'stone_cut',.12,1.6,.14,1.66,0,-.04,0,'');box(B,'stone_cut',1.84,.14,.14,.8,1.6,-.04,0,'')});
for(const k of ['tapestry_bt_mountain','tapestry_gr_wave','tapestry_ru_sun','banner_af_sun','wallpanel_ne_knot'])
 part('dc_'+k,byKey(k)[1],'館や宿の壁に掛ける壁板・織物','壁掛けの織物',B=>{
  rod(B,'timber',[-.15,1.62,0],[1.75,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
for(const k of ['shutter_jp_lattice','shutter_eub_flower'])
 part('dc_'+k,byKey(k)[1],'窓の両脇に開く戸の一組','よろい戸',B=>{
  panel(B,k,1.4,1.4,0);box(B,'timber',1.48,.07,.07,.7,1.4,-.02,0,'');box(B,'timber',1.48,.07,.07,.7,-.07,-.02,0,'')});
for(const k of ['curtain_kr_bojagi','curtain_mea_stripe'])
 part('dc_'+k,byKey(k)[1],'窓や戸口に掛ける布','窓のカーテン',B=>{
  rod(B,'timber',[-.08,1.52,0],[1.58,1.52,0],.05,.05);panel(B,k,1.5,1.5,0)});
for(const k of ['shield_gr_olive','shield_alp_edelweiss'])
 part('dc_'+k,byKey(k)[1],'壁や門に掛ける紋章の盾','紋章の盾',B=>{
  panel(B,k,.9,.9,0);box(B,'timber',.98,.07,.07,.45,.9,-.02,0,'')});
for(const k of ['rug_jp_indigo','rug_dark_thorn'])
 part('dc_'+k,byKey(k)[1],'床に敷く絨毯・敷物','絨毯',B=>{
  const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
  q([0,.02,0],[2,.02,0],[2,.02,2],[0,.02,2])});
part('dc_notice_bt_festival',byKey('notice_bt_festival')[1],'お触れや知らせを貼る板','掲示板',B=>{
  panel(B,'notice_bt_festival',1.2,1.2,0);box(B,'timber',1.32,.09,.09,.6,1.2,-.03,0,'');box(B,'timber',1.32,.09,.09,.6,-.09,-.03,0,'')});
part('dc_awning_gr_stripe',byKey('awning_gr_stripe')[1],'店先の日よけ(斜めの布)','市場の日よけ',B=>{
  const q=(p1,p2,p3,p4)=>{B.two('awning_gr_stripe',p1,p2,p3);B.two('awning_gr_stripe',p1,p3,p4)};
  q([0,1,0],[2.2,1,0],[2.2,.35,1.1],[0,.35,1.1]);
  [-.05,2.25].forEach(x=>rod(B,'timber',[x,.1,0],[x,.38,1.08],.06,.06))});
