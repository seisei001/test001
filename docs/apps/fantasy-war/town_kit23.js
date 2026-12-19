// 絵で増やす装飾部品・第13弾(12-19 ユーザー指示「次の足りない部品を作って」・絵の担当)。
// 監査(12-19 実測): 装飾226種(看板46・窓28・戸27・旗17・日よけ13・壁掛け11・
// 色ガラス12・雨戸12・カーテン12・盾12・絨毯12・掲示板12・壁板12)。
// 文化の薄い欧州煉瓦3、朝鮮・砂漠・アフリカ・北欧・ロシア・チベット・インドネシア・
// アルプス・ギリシャ・ローマ・白亜・木と石・欧州の石4を中心に、商売の看板8と
// 薄い壁掛け4・他12の計24種。大きな絵1枚(6x4区画)に描いて切り分けた。装飾226→250種。
// 絵だけ・文字なし・人と動物なし。太極の盾は現代の国旗配置にならないよう四隅の卦を消した。
// 材料キーは共通の表 parts_common.js の MATERIALS に直接書く。板は正方形でタイル寸法=辺。
import {box,rod,part} from './fantasy_kit1.js';
const DECO13=[
 ['sign_eub_tile','瓦屋の看板(欧州煉瓦)'],['sign_kr_paper','韓紙屋の看板(朝鮮)'],
 ['sign_mea_salt','塩屋の看板(砂漠)'],['sign_af_beads','ビーズ屋の看板(アフリカ)'],
 ['sign_ne_amber','琥珀屋の看板(北欧)'],['sign_ru_honey','蜂蜜屋の看板(ロシア)'],
 ['sign_tb_wool','毛糸屋の看板(チベット)'],['sign_id_rattan','籐細工屋の看板(インドネシア)'],
 ['tapestry_alp_edelweiss','エーデルワイスの壁掛け(アルプス)'],['tapestry_gr_olive','オリーブの壁掛け(ギリシャ)'],
 ['tapestry_id_wave','波のバティック壁掛け(インドネシア)'],['tapestry_eu_castle','城の壁掛け(欧州の石)'],
 ['glass_an_sun','太陽の色ガラス(アンデス)'],['glass_oc_shell','貝の色ガラス(オセアニア)'],
 ['shutter_ru_painted','花の彩色雨戸(ロシア)'],['shutter_mea_palm','椰子編みの雨戸(砂漠)'],
 ['curtain_af_kente','ケンテ布のカーテン(アフリカ)'],['curtain_an_wool','毛織物のカーテン(アンデス)'],
 ['shield_eub_tower','煉瓦塔の盾(欧州煉瓦)'],['shield_kr_taegeuk','太極の盾(朝鮮)'],
 ['rug_ne_rune','ルーン文の絨毯(北欧)'],['rug_id_ikat','イカットの絨毯(インドネシア)'],
 ['wallpanel_id_carved','チーク彫刻の壁板(インドネシア)'],['notice_gr_games','競技祭の掲示板(ギリシャ)']];
export const DECO13_KEYS=DECO13.map(d=>d[0]);
const byKey=k=>DECO13.find(d=>d[0]===k);
const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};
for(const k of DECO13_KEYS.slice(0,8))
 part('dc_'+k,byKey(k)[1],'店先の吊り看板(腕木つき・壁に直角)','文化違いの店の看板',B=>{
  rod(B,'timber',[0,1.35,-.7],[0,1.35,1.05],.09,.09);rod(B,'timber',[0,.75,-.7],[0,1.3,.85],.06,.06);
  [.2,.8].forEach(z=>rod(B,'rope',[0,1.32,z],[0,1.05,z],.03,.03));
  box(B,k,.05,1,1,0,0,.5,0,'');box(B,'timber',.07,.07,1.06,0,1.0,.5,0,'')});
for(const k of ['tapestry_alp_edelweiss','tapestry_gr_olive','tapestry_id_wave','tapestry_eu_castle','wallpanel_id_carved'])
 part('dc_'+k,byKey(k)[1],'館や宿の壁に掛ける壁板・織物','壁掛けの織物',B=>{
  rod(B,'timber',[-.15,1.62,0],[1.75,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
for(const k of ['glass_an_sun','glass_oc_shell'])
 part('dc_'+k,byKey(k)[1],'教会や館の窓にはめる色ガラス','色ガラスの窓',B=>{
  panel(B,k,1.6,1.6,0);box(B,'stone_cut',.12,1.6,.14,-.06,0,-.04,0,'');
  box(B,'stone_cut',.12,1.6,.14,1.66,0,-.04,0,'');box(B,'stone_cut',1.84,.14,.14,.8,1.6,-.04,0,'')});
for(const k of ['shutter_ru_painted','shutter_mea_palm'])
 part('dc_'+k,byKey(k)[1],'窓の両脇に開く戸の一組','よろい戸',B=>{
  panel(B,k,1.4,1.4,0);box(B,'timber',1.48,.07,.07,.7,1.4,-.02,0,'');box(B,'timber',1.48,.07,.07,.7,-.07,-.02,0,'')});
for(const k of ['curtain_af_kente','curtain_an_wool'])
 part('dc_'+k,byKey(k)[1],'窓や戸口に掛ける布','窓のカーテン',B=>{
  rod(B,'timber',[-.08,1.52,0],[1.58,1.52,0],.05,.05);panel(B,k,1.5,1.5,0)});
for(const k of ['shield_eub_tower','shield_kr_taegeuk'])
 part('dc_'+k,byKey(k)[1],'壁や門に掛ける紋章の盾','紋章の盾',B=>{
  panel(B,k,.9,.9,0);box(B,'timber',.98,.07,.07,.45,.9,-.02,0,'')});
for(const k of ['rug_ne_rune','rug_id_ikat'])
 part('dc_'+k,byKey(k)[1],'床に敷く絨毯・敷物','絨毯',B=>{
  const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
  q([0,.02,0],[2,.02,0],[2,.02,2],[0,.02,2])});
part('dc_notice_gr_games',byKey('notice_gr_games')[1],'お触れや知らせを貼る板','掲示板',B=>{
 panel(B,'notice_gr_games',1.2,1.2,0);box(B,'timber',1.32,.09,.09,.6,1.2,-.03,0,'');box(B,'timber',1.32,.09,.09,.6,-.09,-.03,0,'')});
