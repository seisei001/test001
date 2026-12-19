// 絵で増やす装飾部品・第14弾(12-19 ユーザー指示「次の足りない部品を作って」・絵の担当)。
// 監査(12-19 実測): 装飾250種(看板54・窓28・戸27・旗17・壁掛け15・色ガラス14・
// 雨戸14・カーテン14・盾14・絨毯14・日よけ13・掲示板13・壁板13)。
// 文化の薄いローマ・白亜・木と石4、チベット・アルプス・欧州煉瓦・黒い石・欧州の石5を
// 中心に、商売の看板8と薄い日よけ・掲示板・壁板各3・他7の計24種。
// 大きな絵1枚(6x4区画)に描いて切り分けた。装飾250→274種。
// 絵だけ・文字なし・人と動物なし(鎧屋の盾の獅子は紋章)。祈祷旗に文字は入れていない。
// 材料キーは共通の表 parts_common.js の MATERIALS に直接書く。板は正方形でタイル寸法=辺。
import {box,rod,part} from './fantasy_kit1.js';
const DECO14=[
 ['sign_rm_mosaic','モザイク屋の看板(ローマ)'],['sign_fant_star','星図屋の看板(白亜)'],
 ['sign_wood_berry','木の実屋の看板(木と石)'],['sign_tb_butter','バター茶屋の看板(チベット)'],
 ['sign_alp_carve','木彫り屋の看板(アルプス)'],['sign_eub_glass','ガラス屋の看板(欧州煉瓦)'],
 ['sign_dark_candle','蝋燭屋の看板(黒い石)'],['sign_eu_armour','鎧屋の看板(欧州の石)'],
 ['awning_rm_linen','麻の日よけ(ローマ)'],['awning_fant_star','星空の日よけ(白亜)'],
 ['awning_wood_leaf','葉文の日よけ(木と石)'],['notice_fant_star','星図の掲示板(白亜)'],
 ['notice_wood_forest','森の道の掲示板(木と石)'],['notice_eu_fair','市(いち)の掲示板(欧州の石)'],
 ['wallpanel_rm_mosaic','モザイクの壁板(ローマ)'],['wallpanel_fant_crystal','水晶の壁板(白亜)'],
 ['wallpanel_wood_carved','樫の彫刻壁板(木と石)'],['banner_rm_laurel','月桂冠の旗(ローマ)'],
 ['banner_tb_prayer','祈祷旗(チベット)'],['glass_eu_rose','薔薇窓の色ガラス(欧州の石)'],
 ['shutter_wood_bark','樹皮の雨戸(木と石)'],['curtain_eu_lace','レースのカーテン(欧州の石)'],
 ['shield_wood_acorn','どんぐりの盾(木と石)'],['rug_fant_star','星空の絨毯(白亜)']];
export const DECO14_KEYS=DECO14.map(d=>d[0]);
const byKey=k=>DECO14.find(d=>d[0]===k);
const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};
for(const k of DECO14_KEYS.slice(0,8))
 part('dc_'+k,byKey(k)[1],'店先の吊り看板(腕木つき・壁に直角)','文化違いの店の看板',B=>{
  rod(B,'timber',[0,1.35,-.7],[0,1.35,1.05],.09,.09);rod(B,'timber',[0,.75,-.7],[0,1.3,.85],.06,.06);
  [.2,.8].forEach(z=>rod(B,'rope',[0,1.32,z],[0,1.05,z],.03,.03));
  box(B,k,.05,1,1,0,0,.5,0,'');box(B,'timber',.07,.07,1.06,0,1.0,.5,0,'')});
for(const k of ['awning_rm_linen','awning_fant_star','awning_wood_leaf'])
 part('dc_'+k,byKey(k)[1],'店先の日よけ(斜めの布)','市場の日よけ',B=>{
  const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
  q([0,1,0],[2.2,1,0],[2.2,.35,1.1],[0,.35,1.1]);
  [-.05,2.25].forEach(x=>rod(B,'timber',[x,.1,0],[x,.38,1.08],.06,.06))});
for(const k of ['notice_fant_star','notice_wood_forest','notice_eu_fair'])
 part('dc_'+k,byKey(k)[1],'お触れや知らせを貼る板','掲示板',B=>{
  panel(B,k,1.2,1.2,0);box(B,'timber',1.32,.09,.09,.6,1.2,-.03,0,'');box(B,'timber',1.32,.09,.09,.6,-.09,-.03,0,'')});
for(const k of ['wallpanel_rm_mosaic','wallpanel_fant_crystal','wallpanel_wood_carved'])
 part('dc_'+k,byKey(k)[1],'館や宿の壁に掛ける壁板・織物','壁掛けの織物',B=>{
  rod(B,'timber',[-.15,1.62,0],[1.75,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
for(const k of ['banner_rm_laurel','banner_tb_prayer'])
 part('dc_'+k,byKey(k)[1],'壁や門に垂らす旗','紋章の旗',B=>{
  rod(B,'timber',[-.1,1.62,0],[1.7,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
part('dc_glass_eu_rose',byKey('glass_eu_rose')[1],'教会や館の窓にはめる色ガラス','色ガラスの窓',B=>{
  panel(B,'glass_eu_rose',1.6,1.6,0);box(B,'stone_cut',.12,1.6,.14,-.06,0,-.04,0,'');
  box(B,'stone_cut',.12,1.6,.14,1.66,0,-.04,0,'');box(B,'stone_cut',1.84,.14,.14,.8,1.6,-.04,0,'')});
part('dc_shutter_wood_bark',byKey('shutter_wood_bark')[1],'窓の両脇に開く戸の一組','よろい戸',B=>{
  panel(B,'shutter_wood_bark',1.4,1.4,0);box(B,'timber',1.48,.07,.07,.7,1.4,-.02,0,'');box(B,'timber',1.48,.07,.07,.7,-.07,-.02,0,'')});
part('dc_curtain_eu_lace',byKey('curtain_eu_lace')[1],'窓や戸口に掛ける布','窓のカーテン',B=>{
  rod(B,'timber',[-.08,1.52,0],[1.58,1.52,0],.05,.05);panel(B,'curtain_eu_lace',1.5,1.5,0)});
part('dc_shield_wood_acorn',byKey('shield_wood_acorn')[1],'壁や門に掛ける紋章の盾','紋章の盾',B=>{
  panel(B,'shield_wood_acorn',.9,.9,0);box(B,'timber',.98,.07,.07,.45,.9,-.02,0,'')});
part('dc_rug_fant_star',byKey('rug_fant_star')[1],'床に敷く絨毯・敷物','絨毯',B=>{
  const q=(p1,p2,p3,p4)=>{B.two('rug_fant_star',p1,p2,p3);B.two('rug_fant_star',p1,p3,p4)};
  q([0,.02,0],[2,.02,0],[2,.02,2],[0,.02,2])});
