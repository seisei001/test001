// 街の家以外の部品 第1回(12-17・項目 m-townparts・仕様 parts_spec.html 0-12)。
// ユーザーの決定: 道・広場・空き地・その他すべてを部品にする(06:49〜06:51)。素材の絵や写真で本物らしくできる物から作る(06:52)。
// 作る順(06:46): 礼拝の建物・市場の館・橋から。文化は白亜(fant)。地面の部品は素材の絵が最もそろう物なので、最初の段に入れた。
// 材料キーは共通の表(parts_common.js)のものだけ。地面と石の絵は Poly Haven(CC0、assets/castle/tex/CREDITS.md)。
// 原点=地面の真ん中・表=+Z・単位m。道の部品は長さの向きが Z。並べ方は townpart_class.js(街の側の線と多角形から組む)。
// 絵は面の向きごとに世界の座標で貼られるので、同じ材料の部品を重ねて並べても継ぎ目が出ない。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
const Z=[0,0,1];
// 縦の帯(平らな4角)を両面で。a,b=下の2点、c,d=上の2点
const quad=(B,k,a,b,c,d)=>{B.two(k,a,b,c);B.two(k,a,c,d)};

// ==================== G 地面(道・広場・空き地) ====================
// 道の1区切り=長さ4m。厚さ8cm(地面より少し上)。交差点の四角は 0.5cm 高くして重なりのちらつきを避ける。
export const ROADS={cobble:{mat:'road_cobble',w:[3,6,10],n:'丸石の道'},dirt:{mat:'road_dirt',w:[4],n:'石まじりの土の道'},
 gravel:{mat:'gravel',w:[4],n:'砂利の道'},path:{mat:'path_grass',w:[2],n:'草の中の小道'}};
export const SEG=4,ROAD_H=.08,JUNC_H=.085,FILL_H=.06,TILE=2;
for(const kind in ROADS){const R=ROADS[kind];for(const w of R.w){
 part('tp_g_'+kind+w,R.n+'(幅'+w+'m・長さ4m)','道の1区切り。道の線に沿って4mごとに並べる','中世の街の道(Poly Haven の写真の素材)',B=>box(B,R.mat,w,ROAD_H,SEG,0,0,0));
 part('tp_x_'+kind+w,R.n+'の交差点(幅'+w+'m)','道の折れ目と交わる所に置く四角','中世の街の道',B=>box(B,R.mat,w,JUNC_H,w,0,0,0))}}
// 広場と空き地を埋める2m四方の敷き物
export const FILLS={pave_fan:'扇形の石畳',flag_grey:'灰色の大きな敷石',flag_rough:'粗い敷石',pave_rect:'長方形の敷石',road_cobble:'丸石敷き',
 gravel:'砂利',lot_grass:'まばらな草地',lot_dirt:'ならした土',lot_dry:'枯れ草'};
for(const m in FILLS)part('tp_f_'+m,FILLS[m]+'(2m四方)','広場・空き地を埋める敷き物','広場と空き地(Poly Haven の写真の素材)',B=>box(B,m,TILE,FILL_H,TILE,0,0,0));
part('tp_kerb2','縁石(2m)','道と広場の縁。石を一列に並べる','中世の街の縁石',B=>box(B,'stone_rough',.25,.18,2,0,0,0));

// ==================== A 礼拝の建物: 白亜の神殿(手本=ギリシャの周柱式神殿) ====================
// 手本: アテネのヘファイストス神殿(基壇の上面 約13.7×31.8m・柱 6×13本・柱の高さ 約5.7m・下の径 約1m・3段の基壇)。
// 白亜(異世界)の街の大きさに合わせ、柱 6×11本・柱の間 2m・基壇の上面 11.4×21.4m に縮めた。屋根は文化の決まり(青いスレート)。
part('tp_krepis','神殿の基壇(3段)','大理石の3段の台。上の段(柱が立つ面)は 11.4×21.4m・高さ0.9m','ギリシャ神殿のクレピス',B=>{
 [0,1,2].forEach(i=>box(B,i===1?'marble|0.96':'marble',12.6-.6*i,.3,22.6-.6*i,0,.3*i,0))});
part('tp_column','白い柱(ドーリア式)','柱身(下の径0.9m・上0.76m)・柱頭のまんじゅう形・四角い板。高さ5.35m','ギリシャ神殿の柱',B=>{
 ring(B,'marble',.45,.38,0,4.9,16);ring(B,'marble|0.95',.38,.56,4.9,5.15,16);box(B,'marble',1.15,.2,1.15,0,5.15,0,0,'')});
part('tp_cella','神殿の本殿の壁','切石の壁(厚さ0.5m)と正面の戸口(幅2m・高さ3.6m)。高さ5.35m','ギリシャ神殿のケラ(内陣)',B=>{
 const h=5.35,x=3.2,z0=-7.5,z1=6.5,t=.5;
 [-1,1].forEach(s=>box(B,'ashlar_cream',t,h,z1-z0,s*(x-t/2),0,(z0+z1)/2));box(B,'ashlar_cream',2*x-2*t,h,t,0,0,z0+t/2);
 [-1,1].forEach(s=>box(B,'ashlar_cream',x-t-1,h,t,s*(1+(x-t-1)/2),0,z1-t/2));box(B,'ashlar_cream',2,h-3.6,t,0,3.6,z1-t/2);
 plate(B,'dark',[[-1,0],[1,0],[1,3.6],[-1,3.6]],[0,0,z1-t+.05],X,Y)});
// 梁(アーキトレーヴ)は柱から柱へ渡す石の塊を並べる(本物も1間ごとの石)。上に軒の板。高さ1.55m
part('tp_entab','神殿の梁と軒','柱の上を一周する梁(1間ごとの大理石の塊)・帯(フリーズ)・軒の板','ギリシャ神殿のエンタブラチュア',B=>{
 const W=11.4,D=21.4,b=1.3,n=10,L=D/n;
 [-1,1].forEach(s=>{for(let i=0;i<n;i++){const z=-D/2+L*(i+.5);box(B,'marble',b,.65,L-.006,s*(W/2-b/2),0,z);box(B,'marble|0.9',b,.65,L-.006,s*(W/2-b/2),.65,z)}});
 [-1,1].forEach(s=>{for(let i=0;i<4;i++){const w=(W-2*b)/4,x=-W/2+b+w*(i+.5);box(B,'marble',w-.006,.65,b,x,0,s*(D/2-b/2));box(B,'marble|0.9',w-.006,.65,b,x,.65,s*(D/2-b/2))}});
 box(B,'marble',12,.25,22,0,1.3,0,0,'')});
part('tp_temple_roof','神殿の屋根と破風','ゆるい切妻(勾配 約15度)の青いスレートと、両端の三角の破風(大理石)','ギリシャ神殿の屋根とペディメント',B=>{
 const w=6,r=1.6,d=11;[-1,1].forEach(s=>quad(B,'slate_blue',[s*w,0,-d],[s*w,0,d],[0,r,d],[0,r,-d]));
 [-1,1].forEach(s=>{plate(B,'marble',[[-5.8,0],[5.8,0],[0,1.5]],[0,0,s*(d-.3)],X,Y)})});

// ==================== A 市場の館: 白亜の柱廊(手本=アテネのアッタロスの柱廊) ====================
// 手本: アッタロスのストア(長さ 約115m・奥行き 約20m・2階建て・正面の柱廊の奥に店の部屋の列)。
// ここでは1階建て・長さ24m・奥行き8m に縮め、正面の柱10本、奥の壁に店の戸口6つ。柱は神殿と同じ tp_column。
part('tp_stoa_base','柱廊の基壇(2段)','大理石の2段の台。上の面 24.6×8.6m・高さ0.6m','アッタロスのストア',B=>{
 box(B,'marble',25.2,.3,9.2,0,0,0);box(B,'marble|0.96',24.6,.3,8.6,0,.3,0)});
part('tp_stoa_wall','柱廊の壁(奥と両脇)と店の戸口','切石の壁(厚さ0.5m・高さ6.65m)。奥の壁に店の戸口6つ','アッタロスのストア',B=>{
 const h=6.65;box(B,'ashlar_cream',24,h,.5,0,0,-3.8);[-1,1].forEach(s=>box(B,'ashlar_cream',.5,h,6.2,s*11.75,0,-.95));
 for(let i=0;i<6;i++){const x=-10+i*4;plate(B,'dark',[[-.8,0],[.8,0],[.8,2.6],[-.8,2.6]],[x,0,-3.53],X,Y);box(B,'marble',2.0,.25,.12,x,2.6,-3.49,0,'')}});
part('tp_stoa_beam','柱廊の正面の梁と天井','正面の柱の上の梁(1間ごとの大理石の塊)と天井の板','アッタロスのストア',B=>{
 for(let i=0;i<10;i++){const x=-12.5+2.5*(i+.5);box(B,'marble',2.494,.65,1.3,x,0,3.6);box(B,'marble|0.9',2.494,.65,1.3,x,.65,3.6)}
 box(B,'marble',25.2,.25,8.6,0,1.3,-.05,0,'')});
part('tp_stoa_roof','柱廊の屋根と破風','長い向きに棟を通した切妻(青いスレート)と両端の破風','アッタロスのストア',B=>{
 const l=12.7,d=4.5,r=1.3;[-1,1].forEach(s=>quad(B,'slate_blue',[-l,0,s*d],[l,0,s*d],[l,r,0],[-l,r,0]));
 [-1,1].forEach(s=>plate(B,'marble',[[-4.3,0],[4.3,0],[0,1.2]],[s*12.45,0,0],Z,Y))});

// ==================== B 広場の物: 泉と井戸 ====================
part('tp_fountain','白亜の泉','八角の水盤(径4.8m)・中の台と上の皿・水','ヨーロッパの広場の泉',B=>{
 ring(B,'marble',2.4,2.4,0,.6,8,{ph:Math.PI/8});ring(B,'marble',2.1,2.1,0,.6,8,{ph:Math.PI/8,two:true});ring(B,'marble|0.95',2.4,2.1,.6,.6,8,{ph:Math.PI/8,two:true});
 const oc=r=>[...Array(8)].map((_,i)=>[r*Math.cos(Math.PI/8+i*Math.PI/4),r*Math.sin(Math.PI/8+i*Math.PI/4)]);
 plate(B,'water',oc(2.1),[0,.45,0],X,[0,0,-1]);
 ring(B,'marble',.5,.35,0,1.6,12);ring(B,'marble|0.95',.35,1.1,1.6,1.9,12);plate(B,'water',oc(1.0),[0,1.86,0],X,[0,0,-1]);
 ring(B,'marble',.15,.1,1.9,2.6,8,{cap:true})});
part('tp_well','石の井戸','石積みの丸い井筒(径1.8m・高さ0.8m)・木の柱2本と横木・小さな板屋根','ヨーロッパの村の井戸',B=>{
 ring(B,'stone_rough',.9,.9,0,.8,12);ring(B,'stone_rough|0.9',.7,.7,0,.8,12,{two:true});ring(B,'stone_rough',.9,.7,.8,.8,12,{two:true});
 plate(B,'water',[...Array(12)].map((_,i)=>[.7*Math.cos(i*Math.PI/6),.7*Math.sin(i*Math.PI/6)]),[0,.3,0],X,[0,0,-1]);
 [-1,1].forEach(s=>box(B,'timber',.18,2.3,.18,s*.8,0,0,0,''));box(B,'timber',1.8,.16,.16,0,1.9,0,0,'');
 [-1,1].forEach(s=>quad(B,'plank',[-1.1,2.3,0],[1.1,2.3,0],[1.1,1.95,s*.9],[-1.1,1.95,s*.9]))});

// ==================== C 橋: 石のアーチ橋と木の桁橋 ====================
// 石の橋の手本: ヨーロッパの中世の石の橋(弓形のアーチ・川上を向く三角の水切り・石の手すり壁)。
// 橋は長さの向き Z・幅 W=6m。川底を y=0 とし、路面は y=5.0。街に置く時は路面が地面の高さになるよう下げる(townpart_class.js)。
const BW=6,DECK=5.0,SP=8,SPR=1.5,RISE=2.5;
part('tp_br_pier','石の橋脚(水切りつき)','粗い石の橋脚(幅2m)と、両側の三角の水切り(川の流れを割る)','中世の石の橋',B=>{
 box(B,'stone_rough',BW,DECK-.1,2,0,0,0);
 [-1,1].forEach(s=>{const a=[s*BW/2,0,-1],b=[s*BW/2,0,1],c=[s*(BW/2+1.5),0,0],h=3.0,up=p=>[p[0],h,p[2]];
  quad(B,'stone_rough|0.92',a,c,up(c),up(a));quad(B,'stone_rough|0.92',c,b,up(b),up(c));B.two('stone_rough|0.85',up(a),up(c),up(b))})});
part('tp_br_arch8','石のアーチ(径間8m)','弓形のアーチ(高さ2.5m)・白い迫石の輪・アーチの上の壁・丸石の路面(長さ10m、橋脚の上まで)','中世の石の橋',B=>{
 const R=(SP*SP/4+RISE*RISE)/(2*RISE),cy=SPR+RISE-R,a0=Math.asin(SP/2/R),n=12,T=.6,pt=(r,a)=>[0,cy+r*Math.cos(a),r*Math.sin(a)];
 for(let i=0;i<n;i++){const t0=-a0+2*a0*i/n,t1=-a0+2*a0*(i+1)/n,p0=pt(R,t0),p1=pt(R,t1),q0=pt(R+T,t0),q1=pt(R+T,t1);
  quad(B,'stone_rough|0.88',[-BW/2,p0[1],p0[2]],[BW/2,p0[1],p0[2]],[BW/2,p1[1],p1[2]],[-BW/2,p1[1],p1[2]]);
  [-1,1].forEach(s=>{const x=s*(BW/2+.02),xs=s*BW/2;quad(B,i%2?'marble':'marble|0.94',[x,p0[1],p0[2]],[x,p1[1],p1[2]],[x,q1[1],q1[2]],[x,q0[1],q0[2]]);
   quad(B,'stone_rough',[xs,q0[1],q0[2]],[xs,q1[1],q1[2]],[xs,DECK-.1,q1[2]],[xs,DECK-.1,q0[2]])})}
 box(B,'road_cobble',BW,.1,SP+2,0,DECK-.1,0)});
part('tp_br_parapet10','石の手すり壁(長さ10m)','路面の両端の石の壁(高さ0.9m)と上の笠石','中世の石の橋',B=>{
 [-1,1].forEach(s=>{box(B,'stone_rough',.4,.9,10,s*(BW/2-.2),0,0);box(B,'ashlar_cream',.5,.12,10,s*(BW/2-.2),.9,0,0,'')})});
part('tp_br_parapet6','石の手すり壁(長さ6m)','岸の上の両端の石の壁と笠石','中世の石の橋',B=>{
 [-1,1].forEach(s=>{box(B,'stone_rough',.4,.9,6,s*(BW/2-.2),0,0);box(B,'ashlar_cream',.5,.12,6,s*(BW/2-.2),.9,0,0,'')})});
part('tp_br_bank','石の橋の岸(橋台)','岸の石積み(長さ6m)と丸石の路面。アーチの端を受ける','中世の石の橋',B=>{
 box(B,'stone_rough',BW+1,DECK-.1,6,0,0,0);box(B,'road_cobble',BW,.1,6,0,DECK-.1,0)});
// 木の桁橋の手本: ヨーロッパの村の木の橋(杭の脚・梁・板の床・手すり)。脚の間 4m・幅5m・路面は川底から 3.0m
const WW=5,WD=2.6;
part('tp_wbr_bent','木の橋の脚','杭3本・上の横梁・X の筋かい','村の木の橋',B=>{
 [-2,0,2].forEach(x=>box(B,'timber',.3,WD-.3,.3,x,0,0,0,''));box(B,'timber',WW,.3,.35,0,WD-.3,0,0,'');
 [-1,1].forEach(s=>{rod(B,'timber',[s*2,.35,0],[0,WD-.45,0],.14,.14);rod(B,'timber',[0,.35,0],[s*2,WD-.45,0],.14,.14)})});
part('tp_wbr_deck4','木の橋の床(長さ4m)','縦の梁5本と横に並べた板','村の木の橋',B=>{
 for(let i=0;i<5;i++)box(B,'timber',.2,.3,4,-2+i,WD,0,0,'');box(B,'plank',WW,.08,4,0,WD+.3,0)});
part('tp_wbr_rail4','木の橋の手すり(長さ4m)','両端の柱と横木','村の木の橋',B=>{
 [-1,1].forEach(s=>{[-1.9,0,1.9].forEach(z=>box(B,'timber',.15,1.0,.15,s*(WW/2-.1),0,z,0,''));box(B,'timber',.15,.15,4,s*(WW/2-.1),1.0,0,0,'')})});
part('tp_wbr_bank','木の橋の岸','土の土手(長さ5m)と土の道','村の木の橋',B=>{
 box(B,'earth',WW+2,WD+.3,5,0,0,0);box(B,'road_dirt',4,.08,5,0,WD+.3,0)});

export const TOWNPART_KIT1_IDS=['tp_krepis','tp_column','tp_cella','tp_entab','tp_temple_roof','tp_stoa_base','tp_stoa_wall','tp_stoa_beam','tp_stoa_roof',
 'tp_fountain','tp_well','tp_br_pier','tp_br_arch8','tp_br_parapet10','tp_br_parapet6','tp_br_bank','tp_wbr_bent','tp_wbr_deck4','tp_wbr_rail4','tp_wbr_bank','tp_kerb2',
 ...Object.keys(ROADS).flatMap(k=>ROADS[k].w.flatMap(w=>['tp_g_'+k+w,'tp_x_'+k+w])),...Object.keys(FILLS).map(m=>'tp_f_'+m)];
export const BRIDGE={stone:{w:BW,deck:DECK,span:SP+2,bank:6},wood:{w:WW,deck:WD+.38,span:4,bank:5}};
