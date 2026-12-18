// 絵の無い部品に絵を与える第7弾(12-18 ユーザー指示「絵のない部品に絵を与えてあげて」)。
// 監査(12-18 実測): 部品1,170種のうち全面色だけは516種で、514種は旗(形と色替えで作る決まり)、
// 残り2種は暗がりだけの窓(tr_win 小さな窓・tb_window 黒い縁の台形窓)。
// 材料キー231のうち絵が無いのは36で、旗の色22+布6(設計どおり)、水・ガラス・暗がり、
// 取り込み時に色だけと決めた果物2・素焼き・鉄・灰の5つ。
// ここでは (1) 果物2・素焼き・鉄・灰・ガラスの6キーに、継ぎ目の合う素材絵を当て、
// (2) 暗がりだけの窓の代わりになる絵の窓10種を足す。
// 水は水面の絵(water_tex)が既にあり、城の堀の water は変えない決まりなので触らない。
// 暗がり(dark)は開口の奥を表す色で、絵を貼ると繰り返しとずれが出るので色のまま。
// 材料キーはここで MATERIALS を直す(共通の表 parts_common.js は統合の担当の持ち分なので、
// tex と tile をそちらへ移す依頼。ここで直すと作業台で絵が貼れる)。
// 原点=取り付け位置の左下・表=+Z・単位m。窓の板は正方形1.6mでタイル寸法=辺。
import {box,part} from './fantasy_kit1.js';
import {MATERIALS} from './parts_common.js';

// (1) 色だけだった材料キーに絵を当てる。tile は絵1枚が覆う大きさ(m)
const MAT7={fruit_red:.6,fruit_yellow:.6,terracotta:.8,iron:.5,ash:1.5,glass:1.0};
for(const k in MAT7) if(MATERIALS[k]&&!MATERIALS[k].tex){MATERIALS[k].tex=k;MATERIALS[k].tile=MAT7[k]}

// (2) 絵の窓10種
const WIN7=[
 ['win_lit','灯りの窓(赤いカーテン)',0xc98a3a],['win_lattice','木の格子の窓',0x5a3a22],
 ['win_mashrabiya','マシュラビーヤの格子窓',0x6a4028],['win_hanji','韓紙の窓',0xe8dcc0],
 ['win_tibet','チベットの台形窓(絵)',0x2a2a2a],['win_trulli','小さなアーチ窓(絵)',0xe8e2d2],
 ['win_round','丸窓',0x3a6a9a],['win_bars','鉄格子の窓',0x3a3a3a],
 ['win_flower','花箱のある窓',0xc98a3a],['win_shutter_blue','青い雨戸の窓',0x2a5a8a]];
export const DECO7_KEYS=WIN7.map(w=>w[0]);
for(const [k,n,col] of WIN7) if(!MATERIALS[k]) MATERIALS[k]={n,tex:k,col,tile:1.6};

const panel=(B,k,w,h,z=0)=>{box(B,k,w,h,.05,w/2,0,z-.05,0,'')};
for(const [k,n] of WIN7) part('dc_'+k,n,'壁に付ける絵の窓(暗がりだけの窓の代わり)','絵の窓',B=>{
 panel(B,k,1.6,1.6,0);
 box(B,'timber',1.72,.08,.1,.8,-.08,-.02,0,'')});
