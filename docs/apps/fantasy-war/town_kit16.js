// 絵で増やす装飾部品・第6弾(12-17 ユーザー指示「看板の文化違いを作って」)。
// 既存の店の看板12種は西洋中世(パン/酒/武器/薬草/鍛冶/仕立て/魚/鍵/本/魔法薬)と茶屋/床屋で、
// 朝鮮・中国・中東・インド・アフリカ・アンデス・オセアニア・北欧・ロシア・チベット・インドネシア・
// アルプス・ギリシャ・砂漠の店の看板が無かった。大きな絵1枚(5x4区画)に20種を描いて切り分けた。
// 絵だけ・文字なし(チベットの祈祷輪の帯は幾何学模様)。形は既存の看板と共通:
// 壁から出す腕木と、壁に直角に吊るした正方形の板(タイル寸法=辺1m、絵は両面に同じ物が出て裏は鏡像)。
// 素材絵は assets/castle/tex/castle_<キー>.jpg。材料キーはここで MATERIALS に足す(共通の表
// parts_common.js は統合の担当の持ち分なので、正式にはそちらへ移す依頼)。
// 原点=取り付け位置の左下・単位m(看板は板が YZ 面・腕木が -Z へ壁に届く)。
import {box,rod,part} from './fantasy_kit1.js';
import {MATERIALS} from './parts_common.js';

const DECO6=[
 ['sign_kr_tteok','餅屋の看板(朝鮮)',0x1f6a6a],['sign_kr_ginseng','高麗人参屋の看板(朝鮮)',0xe8dcc0],
 ['sign_cn_noodle','麺屋の看板(中国)',0x22447a],['sign_cn_silk','絹屋の看板(中国)',0xa02020],
 ['sign_me_spice','香辛料屋の看板(中東)',0xc9a23a],['sign_me_lamp','真鍮細工屋の看板(中東)',0x4a2a6a],
 ['sign_mea_dates','ナツメヤシ屋の看板(砂漠)',0x2a6a34],['sign_in_marigold','花輪屋の看板(インド)',0xa03a2a],
 ['sign_in_brass','真鍮の水瓶屋の看板(インド)',0x1f6a7a],['sign_jp_sugidama','酒蔵の杉玉の看板(日本)',0xe8dcc0],
 ['sign_jp_wagasa','和傘屋の看板(日本)',0x22447a],['sign_af_drum','太鼓屋の看板(アフリカ)',0xc9a23a],
 ['sign_an_maize','トウモロコシ屋の看板(アンデス)',0x2a6a34],['sign_oc_hook','釣り針細工屋の看板(オセアニア)',0xe8dcc0],
 ['sign_ne_ship','船具屋の看板(北欧)',0xa02020],['sign_ru_samovar','茶器屋の看板(ロシア)',0x1f6a7a],
 ['sign_tb_wheel','祈祷輪屋の看板(チベット)',0x4a2a6a],['sign_id_coffee','珈琲屋の看板(インドネシア)',0xe8dcc0],
 ['sign_alp_cheese','チーズ屋の看板(アルプス)',0x22447a],['sign_gr_olive','オリーブ油屋の看板(ギリシャ)',0xb04a20]];
for(const [k,n,col] of DECO6) if(!MATERIALS[k]) MATERIALS[k]={n,tex:k,col,tile:1};

// 店の看板: 壁から出す腕木と、吊るした板(絵は両面に同じ物が出る)
for(const [k,n] of DECO6) part('dc_'+k,n,'店先の吊り看板(腕木つき・壁に直角)','文化違いの店の看板',B=>{
 rod(B,'timber',[0,1.35,-.7],[0,1.35,1.05],.09,.09);rod(B,'timber',[0,.75,-.7],[0,1.3,.85],.06,.06);
 [.2,.8].forEach(z=>rod(B,'rope',[0,1.32,z],[0,1.05,z],.03,.03));
 box(B,k,.05,1,1,0,0,.5,0,'');box(B,'timber',.07,.07,1.06,0,1.0,.5,0,'')});
export const DECO6_KEYS=DECO6.map(d=>d[0]);
