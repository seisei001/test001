// 絵で増やす装飾部品・第8弾(12-19 ユーザー指示「次の足りない部品を作って」・絵の担当)。
// 監査(12-19 実測): 装飾118種(看板32・旗11・窓10・戸9・雨戸8・盾8・色ガラス7・日よけ7・
// カーテン7・絨毯7・壁掛け6・掲示板4・壁板2)。看板の無い文化は欧州煉瓦・ローマ・ブータン・
// 異世界3種(白亜/黒い石/木と石)。材料キー241のうち絵が無いのは30で、水・暗がり・旗の色22・布6
// (全部設計どおり)。未使用の絵は無し。街の物82種は絵の無い物0。
// 大きな絵1枚(5x4区画)に20種を描いて切り分けた: 看板6(残りの文化)・掲示板3・壁板3・
// 壁掛け2・絨毯2・色ガラス2・カーテン1・盾1。装飾は118→138種。
// 絵だけ・文字なし・人と動物なし(市場の掲示板の魚は絵記号)。形は既存の同種部品と共通。
// 素材絵は assets/castle/tex/castle_<キー>.jpg。材料キーは共通の表 parts_common.js に直接書く
// (12-19 ユーザー指示「ハブを変更するだけでできないの？」により局所登録はしない)。
// 原点=取り付け位置の左下・表=+Z・単位m。板は正方形でタイル寸法=辺の長さ。
import {box,rod,part} from './fantasy_kit1.js';

const DECO8=[
 ['sign_eub_pretzel','プレッツェル屋の看板(欧州煉瓦)',0x8a2a22],['sign_rm_amphora','酒壺屋の看板(ローマ)',0x1f5a5a],
 ['sign_bt_chili','唐辛子屋の看板(ブータン)',0xe8dcc0],['sign_fant_crystal','水晶屋の看板(白亜)',0xd9c98a],
 ['sign_dark_thorn','いばらの看板(黒い石)',0x4a2a6a],['sign_wood_mushroom','きのこ屋の看板(木と石)',0x4a6a34],
 ['notice_market','市場の掲示板',0xc9b48a],['notice_weather','天気の掲示板',0xc9b48a],
 ['notice_road','道しるべの掲示板',0x7a5a3a],['wallpanel_azulejo','青いタイルの壁板',0x22447a],
 ['wallpanel_carved','彫刻の壁板',0x5a3a22],['wallpanel_mudcloth','泥染めの壁板',0xe8dcc0],
 ['tapestry_dune','砂丘の壁掛け',0xc98a3a],['tapestry_wave','波と松の壁掛け',0x22447a],
 ['rug_tartan','格子縞の絨毯',0x8a2a22],['rug_straw','ござの敷物',0xc9ad72],
 ['glass_sunrise','日の出の色ガラス',0xc98a3a],['glass_vine','ぶどうの色ガラス',0x4a6a34],
 ['curtain_beads','ビーズのカーテン',0x1f6a7a],['shield_oak','樫の葉の盾',0x2a6a34]];

const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};
const byKey=k=>DECO8.find(d=>d[0]===k);

// 店の看板: 壁から出す腕木と、壁に直角に吊るした板(絵は両面・裏は鏡像)
for(const [k,n] of DECO8.slice(0,6)) part('dc_'+k,n,'店先の吊り看板(腕木つき・壁に直角)','文化違いの店の看板',B=>{
 rod(B,'timber',[0,1.35,-.7],[0,1.35,1.05],.09,.09);rod(B,'timber',[0,.75,-.7],[0,1.3,.85],.06,.06);
 [.2,.8].forEach(z=>rod(B,'rope',[0,1.32,z],[0,1.05,z],.03,.03));
 box(B,k,.05,1,1,0,0,.5,0,'');box(B,'timber',.07,.07,1.06,0,1.0,.5,0,'')});
// 掲示板: 壁に付ける板
for(const k of ['notice_market','notice_weather','notice_road']) part('dc_'+k,byKey(k)[1],'お触れや知らせを貼る板','掲示板',B=>{
 panel(B,k,1.2,1.2,0);box(B,'timber',1.32,.09,.09,.6,1.2,-.03,0,'');box(B,'timber',1.32,.09,.09,.6,-.09,-.03,0,'')});
// 壁板・壁掛け: 棒に掛けた板・織物
for(const k of ['wallpanel_azulejo','wallpanel_carved','wallpanel_mudcloth','tapestry_dune','tapestry_wave'])
 part('dc_'+k,byKey(k)[1],'館や宿の壁に掛ける壁板・織物','壁掛けの織物',B=>{
 rod(B,'timber',[-.15,1.62,0],[1.75,1.62,0],.06,.06);panel(B,k,1.6,1.6,0)});
// 絨毯・敷物: 床に敷く
for(const k of ['rug_tartan','rug_straw']) part('dc_'+k,byKey(k)[1],'床に敷く絨毯・敷物','絨毯',B=>{
 const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
 q([0,.02,0],[2,.02,0],[2,.02,2],[0,.02,2])});
// 色ガラス: 窓枠にはめる板
for(const k of ['glass_sunrise','glass_vine']) part('dc_'+k,byKey(k)[1],'教会や館の窓にはめる色ガラス','色ガラスの窓',B=>{
 panel(B,k,1.6,1.6,0);box(B,'stone_cut',.12,1.6,.14,-.06,0,-.04,0,'');box(B,'stone_cut',.12,1.6,.14,1.66,0,-.04,0,'');
 box(B,'stone_cut',1.84,.14,.14,.8,1.6,-.04,0,'')});
// カーテン: 戸口に掛ける布
part('dc_curtain_beads','ビーズのカーテン','窓や戸口に掛ける布','窓のカーテン',B=>{
 rod(B,'timber',[-.08,1.52,0],[1.58,1.52,0],.05,.05);panel(B,'curtain_beads',1.5,1.5,0)});
// 盾の紋章
part('dc_shield_oak','樫の葉の盾','壁や門に掛ける紋章の盾','紋章の盾',B=>{
 panel(B,'shield_oak',.9,.9,0);box(B,'timber',.98,.07,.07,.45,.9,-.02,0,'')});
export const DECO8_KEYS=DECO8.map(d=>d[0]);
