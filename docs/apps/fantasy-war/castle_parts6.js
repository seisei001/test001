// 城の部品キット 第6便(12-19・項目 c-castle。ハブの記録では第7便)。
// 12-19 4:44 ユーザー「どんどん作って」。文化の形がまだ欧州の城のままだった文化のうち3つの形を部品で足す。
//   V 日干し煉瓦の砦(文化 mea)   … 裾が広がる土の城壁の一間(丸い胸壁と木の樋)・端・すぼまる丸い塔・すぼまる四角い塔・門の塔・主殿
//   W ヒマラヤの城(文化 tb・bt) … 強く裾が広がる白い城壁の一間(上に赤茶の帯)・端・白い棟(台形の黒枠の窓)・赤い棟・
//                                  ゾンの中央の塔(ウツェ)・浮いた屋根・金の頂の飾り・戸口の張り出し・岩の丘
//   X ゴンダールの城(文化 af)   … 茶色の石の城壁の一間・端・主殿・丸屋根の丸い塔・高い四角い塔・門の塔・木の露台
// 寸法の手本: 名前の分かる城(マスマク城・プナカ・ゾン・ポタラ宮・ファシル・ゲビ)の英語版ウィキペディアの要約には
//   寸法の数字が無い。高さと広さは私の見立て(土の砦の壁8m・ゾンの棟12m・ゴンダールの主殿16m)。
// 約束は第1便と同じ: 単位m・+Y が上・表は +Z・外から見える面だけ。材料キーはじかに書く(文化の切り替えは掛からない)。
// 斜めの面(裾広がり・すぼまる塔)の窓は、壁に穴を開けずに暗い板と枠の板を面に沿わせて貼る(面の傾きに合わせた枠 sl を使う)。
import {CK,CASTLE_BUILDINGS} from './castle_parts1.js';
import {box,rod,ring,plate,X,Y,part,addHouse} from './fantasy_kit1.js';
import {H5} from './castle_parts5.js';
const {PI,TAU,F,P,FZ,quad,wallFace,reveal,fill,hole,prism,facet,side,disc,PH,corbels,pyramid,finial}=CK;
const {put,mer,roundPts,pointPts,parBand,bay,bayEnd,slit,sqBody,sqFloor,sqCrown,ringCrown,dome,runBays}=H5;
const MV='城の部品: 日干し煉瓦の砦',MW='城の部品: ヒマラヤの城(ゾンとポタラ)',MX='城の部品: ゴンダールの城';
const NS=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]],US=[[1,0,0],[0,0,-1],[-1,0,0],[0,0,1]];
// すぼまる箱(下の半分の幅 hx0・hz0 から上の hx1・hz1 へ)の4面と上の面
function taper(B,k,hx0,hz0,hx1,hz1,y0,y1,top=true,ks){for(let i=0;i<4;i++){const n=NS[i],u=US[i],d0=i%2?hx0:hz0,d1=i%2?hx1:hz1,l0=i%2?hz0:hx0,l1=i%2?hz1:hx1;
  const p=(d,l,y)=>[n[0]*d+u[0]*l,y,n[2]*d+u[2]*l];quad(B,ks?ks[i]:k,p(d0,-l0,y0),p(d0,l0,y0),p(d1,l1,y1),p(d1,-l1,y1),[0,(y0+y1)/2,0])}
 if(top)quad(B,k+'|0.72',[-hx1,y1,-hz1],[hx1,y1,-hz1],[hx1,y1,hz1],[-hx1,y1,hz1],[0,y1-1,0])}
// すぼまる箱の面 i に沿う枠: u=横(m)、v=下の端からの高さ(m)、n=外へ(水平)。plate や quad で面に貼る
function sl(hx0,hz0,hx1,hz1,y0,y1,i){const n=NS[i],u=US[i],d0=i%2?hx0:hz0,d1=i%2?hx1:hz1,s=(d0-d1)/(y1-y0);
 return F([n[0]*d0,y0,n[2]*d0],u,[-n[0]*s,1,-n[2]*s],n)}
// 面に貼る板(枠 f の上で pts=[u,v]、外へ w だけ浮かす)
const onF=(B,k,f,pts,w)=>plate(B,k,pts,P(f,0,0,w),f.u,f.v);
const rect=(u0,u1,v0,v1)=>[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
// すぼまる箱の上の胸壁(長方形・4辺)。凸は間隔 sp ごと
function rectCrown(B,k,hx,hz,y,pb,t,sp,pts){for(let i=0;i<4;i++){const hl=i%2?hz:hx,d=i%2?hx:hz,f=F([NS[i][0]*d,0,NS[i][2]*d],US[i],Y,NS[i]);
 parBand(B,k,f,-hl,hl,y,pb,t);if(pts){const n=Math.max(1,Math.round(2*hl/sp));for(let j=0;j<n;j++)mer(B,k,f,-hl+(2*hl/n)*(j+.5),y+pb,pts,t)}}}
// 裾広がりの城壁の一間の表の面に沿う枠(bay の表: 下で z=bat、上で z=0)
const bayF=(H,bat)=>F([0,0,bat],X,[0,1,-bat/H],[0,0,1]);

// ==================== V 日干し煉瓦の砦 ====================
// 城壁: 高さ8m・上の厚さ1.5m・外の裾1.2m。丸い胸壁(幅1.0m・高さ1.6m)、木の樋、小さな三角の通気口
const VH=8,VT=1.5,VB=1.2,VPB=.9,VMT=.5,VMP=roundPts(1.0,1.6);
const tri3=(u,v,s=.35)=>[[u-s/2,v],[u+s/2,v],[u,v+s*.9]];
part('ck_mea_wall','土の砦の城壁(一間)','日干し煉瓦の城壁(長さ4m・高さ8m・上の厚さ1.5m・裾1.2m)。上は歩廊、外の縁に丸い胸壁2つと三角の通気口、木の樋',MV,B=>{
 bay(B,{kw:'mud',kf:'mud|0.7',H:VH,T:VT,bat:VB,batIn:.3});const f=FZ(0);parBand(B,'mud',f,-2,2,VH,VPB,VMT);
 for(const u of[-1,1])mer(B,'mud',f,u,VH+VPB,VMP,VMT);plate(B,'dark',tri3(0,VH+.25),[0,0,.02],X,Y);
 rod(B,'timber',[0,VH-.15,-.3],[0,VH-.05,.9],.14,.14)});
part('ck_mea_wall_end','土の砦の城壁の端','城壁の端の断面(台形の板・両面)と胸壁の腰の端',MV,B=>{bayEnd(B,'mud|0.88',VH,VT,VB,.3);plate(B,'mud|0.8',[[0,VH],[0,VH+VPB],[-VMT,VH+VPB],[-VMT,VH]],[0,0,0],[0,0,1],Y)});
// すぼまる丸い塔: 下の半径5m・上4m・高さ12m(16角)。狭間2段、上に丸い胸壁の輪
part('ck_mea_tower','土の砦の丸い塔','日干し煉瓦のすぼまる丸い塔(下の半径5m・上4m・高さ12m)。狭間と三角の通気口、上に丸い胸壁の輪と床',MV,B=>{const R0=5,R1=4,H=12,n=16;
 ring(B,'mud',R0,R1,0,H,n,{ph:PH(n),ks:['mud','mud|0.95']});
 for(let i=0;i<n;i+=2){const {f,Rc}=facet(1,n,i,0);for(const v of[5,9]){const rr=(R0+(R1-R0)*v/H)*Math.cos(PI/n)+.04;slit(B,F([f.n[0]*rr,0,f.n[2]*rr],f.u,Y,f.n),0,v,.16,.9,0)}}
 ringCrown(B,'mud',R1,n,H,VPB,VMT,VMP,1);disc(B,'mud|0.72',R1-VMT+.02,n,H,PH(n))});
// すぼまる四角い塔: 下8m角・上6.8m角・高さ14m。三角の通気口の列、細い窓、上に丸い胸壁
function meaBlock(B,hx0,hz0,hx1,hz1,H,o={}){taper(B,'mud',hx0,hz0,hx1,hz1,0,H,true,['mud','mud|0.93','mud|0.88','mud|0.95']);
 for(let i=0;i<4;i++){const f=sl(hx0,hz0,hx1,hz1,0,H,i),hl=(i%2?hz1:hx1)-.6;
  for(let v=H-1.2;v>2;v-=o.row||3.2)for(let u=-hl+.6;u<=hl-.4;u+=o.sp||1.6)onF(B,'dark',f,tri3(u,v,.3),.03);
  for(const v of o.wins||[])for(const u of(o.wu||[0]))onF(B,'dark',f,rect(u-.3,u+.3,v,v+1),.03);
  if(o.door&&i===0){onF(B,'mud|0.75',f,rect(-1.9,1.9,0,5.1),.03);onF(B,'gate_plank',f,rect(-1.5,1.5,0,4.5),.06)}}
 rectCrown(B,'mud',hx1,hz1,H,VPB,VMT,1.7,VMP)}
part('ck_mea_tower_sq','土の砦の四角い塔','日干し煉瓦のすぼまる四角い塔(下8m角・上6.8m角・高さ14m)。三角の通気口の列と細い窓、上に丸い胸壁',MV,B=>meaBlock(B,4,4,3.4,3.4,14,{wins:[6,10]}));
part('ck_mea_gate','土の砦の門の塔','日干し煉瓦のすぼまる門の塔(下12×8m・高さ10m)。表に鋲を打った大きな板戸(幅3m・高さ4.5m)と土の枠、通気口の列、丸い胸壁',MV,B=>meaBlock(B,6,4,5.4,3.5,10,{door:true,wins:[7],wu:[-3,3]}));
part('ck_mea_keep','土の砦の主殿','日干し煉瓦のすぼまる主殿(下16×12m・高さ9m)。小さな窓と三角の通気口、壁から突き出る木の梁の頭の列、丸い胸壁',MV,B=>{const H=9;meaBlock(B,8,6,7.5,5.5,H,{wins:[3.2,6.4],wu:[-4.5,-1.5,1.5,4.5],sp:2});
 for(let i=0;i<4;i++){const f=sl(8,6,7.5,5.5,0,H,i),hl=i%2?5.5:7.5;for(let u=-hl+.8;u<hl;u+=1.6){const a=P(f,u,7.6,-.3),b=P(f,u,7.6,.7);rod(B,'timber',a,b,.12,.12)}}});

// ==================== W ヒマラヤの城 ====================
// 城壁: 高さ9m・上の厚さ2m・外の裾1.8m(強い裾広がり)。白い漆喰、上に赤茶の帯(1m)、胸壁は低い帯だけ
const WH=9,WT=2,WB=1.8;
function band(B,k,f,u0,u1,v0,v1,w=.03){onF(B,k,f,rect(u0,u1,v0,v1),w)}
part('ck_hm_wall','ヒマラヤの城壁(一間)','白い漆喰の城壁(長さ4m・高さ9m・上の厚さ2m・裾1.8m)。上に赤茶の帯(1m)、上は歩廊と低い胸壁',MW,B=>{
 bay(B,{kw:'plaster',kf:'plaster|0.72',H:WH,T:WT,bat:WB,inner:.7});band(B,'paint_red|0.6',bayF(WH,WB),-2,2,WH-1,WH);parBand(B,'plaster|0.95',FZ(0),-2,2,WH,.7,.4)});
part('ck_hm_wall_end','ヒマラヤの城壁の端','城壁の端の断面(台形の板・両面)',MW,B=>{bayEnd(B,'plaster|0.88',WH,WT,WB);plate(B,'plaster|0.8',[[0,WH],[0,WH+.7],[-.4,WH+.7],[-.4,WH]],[0,0,0],[0,0,1],Y)});
// 台形の黒枠の窓(下が広い)。枠 f の (u,v) に、赤い窓の枠と暗い奥
function hmWin(B,f,u,v,s=1){const a=.8*s,b=.58*s,h=1.7*s;onF(B,'dark',f,[[u-a,v],[u+a,v],[u+b,v+h],[u-b,v+h]],.03);
 onF(B,'paint_red|0.8',f,rect(u-.38*s,u+.38*s,v+.22*s,v+1.4*s),.05);onF(B,'dark',f,rect(u-.26*s,u+.26*s,v+.32*s,v+1.3*s),.06);
 onF(B,'paint_red|0.7',f,rect(u-.62*s,u+.62*s,v+h,v+h+.18*s),.04)}
// 棟: すぼまる箱(下 hx0×hz0・高さ H)に窓の段と上の赤茶の帯、屋上の低い胸壁
function hmBlock(B,k,bandK,hx0,hz0,hx1,hz1,H,rows,sp=3.2){taper(B,k,hx0,hz0,hx1,hz1,0,H,true,[k,k+'|0.94',k+'|0.88',k+'|0.96']);
 for(let i=0;i<4;i++){const f=sl(hx0,hz0,hx1,hz1,0,H,i),hl=i%2?hz1:hx1,n=Math.max(1,Math.floor((2*hl-1)/sp));
  for(const v of rows)for(let j=0;j<n;j++)hmWin(B,f,-hl+(2*hl/n)*(j+.5),v);band(B,bandK,f,-hl,hl,H-1.4,H)}
 rectCrown(B,k,hx1,hz1,H,.6,.35,0,null)}
part('ck_hm_block','ヒマラヤの白い棟','白い漆喰のすぼまる棟(下16×12m・上14×10.4m・高さ12m)。台形の黒枠の窓2段、上に赤茶の帯、屋上の低い胸壁',MW,B=>hmBlock(B,'plaster','paint_red|0.6',8,6,7,5.2,12,[3.5,7.5]));
part('ck_hm_block_red','ヒマラヤの赤い棟','赤く塗ったすぼまる棟(下16×12m・高さ12m・ポタラ宮の紅宮の色)。台形の黒枠の窓2段、上に暗い赤茶の帯',MW,B=>hmBlock(B,'paint_red','timber|0.8',8,6,7,5.2,12,[3.5,7.5]));
part('ck_hm_utse','ゾンの中央の塔(ウツェ)','白い漆喰のすぼまる中央の塔(下10m角・上8.8m角・高さ16m)。台形の窓3段と上の赤茶の帯',MW,B=>hmBlock(B,'plaster','paint_red|0.6',5,5,4.4,4.4,16,[3.5,7.5,11.5],3));
// 浮いた屋根: 柱4本と赤い梁の帯(屋根の下が明かり取りに空く)、灰色の瓦の低い四角すい、金の頂の飾り
part('ck_hm_roof','ゾンの浮いた屋根','中央の塔の上の屋根(9.6m角)。4本の柱と赤い梁の帯で持ち上げ(下は明かり取りに空く)、灰色の低い四角すいの屋根と金の頂の飾り',MW,B=>{const hs=4.4;
 for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])box(B,'timber',.4,1.6,.4,sx*(hs-.3),0,sz*(hs-.3),0,'b');
 for(let i=0;i<4;i++){const f=side(hs,i,0);prism(B,'paint_red|0.8',[[-hs,1.2],[hs,1.2],[hs,1.6],[-hs,1.6]],f,-.4,0)}
 pyramid(B,'kawara',hs+1.4,2.6,1.6,.5);quad(B,'kawara|0.6',[-hs-1.4,1.6,hs+1.4],[hs+1.4,1.6,hs+1.4],[hs+1.4,1.6,-hs-1.4],[-hs-1.4,1.6,-hs-1.4],[0,3,0]);
 ring(B,'gold_leaf',.5,.5,4.1,4.4,8,{});ring(B,'gold_leaf',.5,.25,4.4,5.4,8,{});ring(B,'gold_leaf',.25,.05,5.4,6.2,8,{})});
part('ck_hm_gyaltsen','金の頂の飾り(ギェルツェン)','屋根の上の金の筒の飾り(高さ2.2m)。平らな屋上の角に',MW,B=>{ring(B,'gold_leaf',.35,.35,0,.2,8,{});ring(B,'gold_leaf',.35,.45,.2,1.6,8,{ks:['gold_leaf','gold_leaf|0.9']});ring(B,'gold_leaf',.45,.05,1.6,2.2,8,{})});
// 戸口の張り出し: 幅5m・奥行き2.4m・高さ5m の白い箱、暗い戸口と赤い枠、上に小さな瓦の屋根
part('ck_hm_porch','ヒマラヤの戸口の張り出し','棟から張り出す戸口(幅5m・奥行き2.4m・高さ5m)。赤い枠の暗い戸口(幅2m・高さ3m)、上に赤茶の帯と灰色の瓦の小さな屋根',MW,B=>{
 box(B,'plaster',5,5,2.4,0,0,1.2,0,'b');const f=FZ(2.4);onF(B,'paint_red|0.8',f,rect(-1.3,1.3,0,3.4),.02);onF(B,'dark',f,rect(-1,1,0,3),.04);
 onF(B,'paint_red|0.6',f,rect(-2.5,2.5,4.2,5),.02);quad(B,'kawara',[-3,5,3.2],[3,5,3.2],[3,5.9,0],[-3,5.9,0],[0,4,1]);quad(B,'kawara|0.6',[3,5,3.2],[-3,5,3.2],[-3,5.9,0],[3,5.9,0],[0,7,1])});
// 岩の丘: 下80×36m・上68×30m・高さ10m の岩肌
part('ck_hm_hill','城の岩の丘','ポタラ宮の下の岩の丘(下80×36m・上68×30m・高さ10m)。斜めの岩肌と平らな上の面',MW,B=>{taper(B,'rock',40,18,34,15,0,10,false,['rock','rock|0.9','rock|0.85','rock|0.92']);quad(B,'earth',[-34,10,-15],[34,10,-15],[34,10,15],[-34,10,15],[0,9,0])});

// ==================== X ゴンダールの城 ====================
// 茶色の不揃いな石(stone_rough)。城壁は高さ8m・厚さ2m、丸い胸壁
const XH=8,XT=2,XPB=.8,XMT=.5,XMP=roundPts(.9,1.2);
part('ck_af_wall','ゴンダールの城壁(一間)','茶色の不揃いな石の城壁(長さ4m・高さ8m・厚さ2m)。上は歩廊、外の縁に丸い胸壁2つ',MX,B=>{
 bay(B,{kw:'stone_rough',kf:'stone_rough|0.72',H:XH,T:XT});const f=FZ(0);parBand(B,'stone_rough',f,-2,2,XH,XPB,XMT);for(const u of[-1,1])mer(B,'stone_rough',f,u,XH+XPB,XMP,XMT)});
part('ck_af_wall_end','ゴンダールの城壁の端','城壁の端の断面(長方形の板・両面)と胸壁の腰の端',MX,B=>{bayEnd(B,'stone_rough|0.88',XH,XT);plate(B,'stone_rough|0.8',[[0,XH],[0,XH+XPB],[-XMT,XH+XPB],[-XMT,XH]],[0,0,0],[0,0,1],Y)});
// 主殿: 24×14m・高さ16m。2段の半円アーチの窓、赤みの石の帯、表の真ん中に戸口、上に丸い胸壁と平らな屋上
part('ck_af_keep','ゴンダールの主殿','茶色の石の主殿(24×14m・高さ16m・2階建ての大きな城館)。半円アーチの窓2段、帯の石、表に戸口、上に丸い胸壁と平らな屋上',MX,B=>{const hx=12,hz=7,H=16;
 const wins=(hl,v,n)=>Array.from({length:n},(_,j)=>{const u=-hl+(2*hl/n)*(j+.5);return{u0:u-.6,u1:u+.6,v0:v,vs:v+1.4,a:'r'}});
 for(let i=0;i<4;i++){const hl=i%2?hz:hx,d=i%2?hx:hz,f=F([NS[i][0]*d,0,NS[i][2]*d],US[i],Y,NS[i]),n=i%2?3:6;
  const Hs=[...wins(hl,3.5,n),...wins(hl,10,n)];if(i===0)Hs.splice(Math.floor(n/2),1,{u0:-1.2,u1:1.2,v0:0,vs:3,a:'r'});
  wallFace(B,'stone_rough',f,-hl,hl,0,H,Hs);Hs.forEach(h=>h.v0===0?fill(B,'gate_plank',f,h,-.5):hole(B,'stone_rough|0.8',f,h,.5));
  for(const v of[7.2,13.4])prism(B,'stone_rough|0.8',[[-hl,v],[hl,v],[hl,v+.35],[-hl,v+.35]],f,0,.25)}
 quad(B,'stone_rough|0.7',[-hx,H,-hz],[hx,H,-hz],[hx,H,hz],[-hx,H,hz],[0,H-1,0]);rectCrown(B,'stone_rough',hx,hz,H,XPB,XMT,2,XMP)});
// 丸屋根の丸い塔: 半径3.6m・高さ18m。狭間とアーチの窓、上に丸い胸壁の輪・ドラム・石の丸屋根
part('ck_af_tower_dome','ゴンダールの丸屋根の塔','茶色の石の丸い塔(半径3.6m・高さ18m・12角)。アーチの窓と狭間、上に丸い胸壁の輪、ドラム(高さ1.5m)と石の丸屋根',MX,B=>{const R=3.6,n=12,H=18;
 for(let i=0;i<n;i++){const {f,hw}=facet(R,n,i,0);const Hs=i%3===0?[{u0:-.4,u1:.4,v0:6,vs:7.2,a:'r'},{u0:-.4,u1:.4,v0:12,vs:13.2,a:'r'}]:[];wallFace(B,'stone_rough',f,-hw,hw,0,H,Hs);Hs.forEach(h=>hole(B,'stone_rough|0.8',f,h,.4));
  if(i%3===1)slit(B,F(P(f,0,0,.02),f.u,Y,f.n),0,9,.14,.9,0)}
 ringCrown(B,'stone_rough',R,n,H,XPB,XMT,XMP,1);disc(B,'stone_rough|0.72',R-XMT+.02,n,H,PH(n));
 ring(B,'stone_rough|0.95',2.6,2.6,H,H+1.5,12,{});dome(B,'stone_rough',2.6,12,.95,H+1.5);ring(B,'stone_rough|0.8',.2,.05,H+1.5+2.45,H+1.5+3.2,6,{})});
// 高い四角い塔: 7m角・高さ24m。アーチの窓3段、上に丸い胸壁
part('ck_af_tower_sq','ゴンダールの高い四角い塔','茶色の石の高い四角い塔(7m角・高さ24m)。半円アーチの窓3段と帯の石、上に丸い胸壁',MX,B=>{const hs=3.5,H=24;
 sqBody(B,'stone_rough',hs,0,H,()=>[6,12,18].map(v=>({u0:-.5,u1:.5,v0:v,vs:v+1.3,a:'r'})),.4);
 for(let i=0;i<4;i++)for(const v of[10,16,22])prism(B,'stone_rough|0.8',[[-hs,v],[hs,v],[hs,v+.3],[-hs,v+.3]],side(hs,i),0,.2);
 sqFloor(B,'stone_rough|0.7',hs,H);sqCrown(B,'stone_rough',hs,H,XPB,XMT,3,XMP)});
// 門の塔: 10m角・高さ14m。表から裏へ抜ける半円アーチ(幅4m)と板戸、上に丸い胸壁
part('ck_af_gate','ゴンダールの門の塔','茶色の石の門の塔(10m角・高さ14m)。表から裏へ抜ける半円アーチ(幅4m)、開いた板戸、上に丸い胸壁',MX,B=>{const hs=5,H=14,A={u0:-2,u1:2,v0:0,vs:4,a:'r'};
 sqBody(B,'stone_rough',hs,0,H,i=>i===0?[{...A,open:2*hs}]:i===2?[{...A,open:.01}]:[{u0:-.4,u1:.4,v0:8,vs:9.2,a:'r'}],.4);
 for(const s of[-1,1])box(B,'gate_plank',2,4,.2,s*2.9,0,hs-1.4,s*1.4,'b');
 sqFloor(B,'stone_rough|0.7',hs,H);sqCrown(B,'stone_rough',hs,H,XPB,XMT,4,XMP)});
// 木の露台: 幅4m・出1.4m。石の持ち送り、板の床、手すり、片流れの小屋根
part('ck_af_balcony','ゴンダールの木の露台','主殿の2階の窓の前の木の露台(幅4m・出1.4m)。石の持ち送り3つ、板の床と手すり、片流れの小屋根',MX,B=>{
 for(const u of[-1.6,0,1.6])for(let i=0;i<3;i++)box(B,'stone_rough|0.85',.35,.35,(i+1)*.45,u,-1.05+i*.35,(i+1)*.225,0,'');
 box(B,'plank',4,.18,1.5,0,0,.75,0,'');for(let k=0;k<=8;k++)rod(B,'timber',[-2+.5*k,.18,1.45],[-2+.5*k,1.1,1.45],.06,.06);
 rod(B,'timber',[-2,1.1,1.45],[2,1.1,1.45],.08,.08);for(const s of[-1,1]){rod(B,'timber',[s*2,.18,.05],[s*2,1.1,1.45],.06,.06);rod(B,'timber',[s*2,.18,1.45],[s*2,2.6,1.45],.12,.12)}
 quad(B,'plank|0.8',[-2.2,2.6,1.7],[2.2,2.6,1.7],[2.2,3.2,0],[-2.2,3.2,0],[0,0,.8]);quad(B,'plank|0.6',[2.2,2.6,1.7],[-2.2,2.6,1.7],[-2.2,3.2,0],[2.2,3.2,0],[0,6,.8])});

// ==================== 組む建物 ====================
const endAt=(L,key,x,z,a=0)=>put(L,[{key,x:0,y:0,z:0,ry:0}],x,z,a);
addHouse('cb_mea_gate','土の砦の門と城壁(部品で組む)','日干し煉瓦のすぼまる門の塔(大きな板戸)の両脇に、丸い胸壁の土の城壁と、すぼまる丸い塔',r=>{
 const L=[{key:'ck_mea_gate',x:0,y:0,z:1.5,ry:0}],k=2+Math.floor(r()*2);
 for(const s of[1,-1]){runBays(L,'ck_mea_wall',{s0:s>0?6:-6-4*k,s1:s>0?6+4*k:-6,z:0});const tx=s*(6+4*k+3.5);L.push({key:'ck_mea_tower',x:tx,y:0,z:-1,ry:0});
  runBays(L,'ck_mea_wall',{s0:s>0?6+4*k+7:-6-4*k-15,s1:s>0?6+4*k+15:-6-4*k-7,z:0});L.push({key:'ck_mea_wall_end',x:s*(6+4*k+15),y:0,z:0,ry:0})}
 return{L,size:{w:2*(6+4*k+15)+4,d:16,h:15}}});
addHouse('cb_mea_fort','土の砦(部品で組む)','40m角を丸い胸壁の土の城壁で囲み、角にすぼまる丸い塔4つ、表に門の塔、横にすぼまる四角い塔、中に主殿',r=>{
 const L=[],E=20;for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])L.push({key:'ck_mea_tower',x:sx*E,y:0,z:sz*E,ry:0});
 L.push({key:'ck_mea_gate',x:0,y:0,z:E+1.5,ry:0});runBays(L,'ck_mea_wall',{s0:6,s1:18,z:E});runBays(L,'ck_mea_wall',{s0:-18,s1:-6,z:E});runBays(L,'ck_mea_wall',{s0:-16,s1:16,z:E,a:PI});
 const sq=r()<.6;for(const s of[1,-1]){if(sq){L.push({key:'ck_mea_tower_sq',x:s*E,y:0,z:0,ry:0});runBays(L,'ck_mea_wall',{s0:-16,s1:-4,z:E,a:s*PI/2});runBays(L,'ck_mea_wall',{s0:4,s1:16,z:E,a:s*PI/2})}else runBays(L,'ck_mea_wall',{s0:-16,s1:16,z:E,a:s*PI/2})}
 L.push({key:'ck_mea_keep',x:0,y:0,z:-6,ry:0});return{L,size:{w:52,d:52,h:16}}});
addHouse('cb_hm_dzong','ゾン(ヒマラヤの城・部品で組む)','白い棟を四角く並べて中庭を囲み、表に戸口の張り出し、中庭の真ん中に中央の塔(ウツェ)と浮いた屋根、屋上の角に金の頂の飾り',r=>{
 const L=[],tall=r()<.5;
 for(const s of[1,-1]){L.push({key:'ck_hm_block',x:s*8,y:0,z:14,ry:0},{key:'ck_hm_block',x:s*8,y:0,z:-14,ry:PI});L.push({key:'ck_hm_block',x:s*18,y:0,z:0,ry:s*PI/2})}
 L.push({key:'ck_hm_porch',x:0,y:0,z:19.6,ry:0},{key:'ck_hm_utse',x:0,y:0,z:0,ry:0},{key:'ck_hm_roof',x:0,y:16,z:0,ry:0});
 if(tall)L.push({key:'ck_hm_block_red',x:0,y:0,z:-14,ry:PI});
 for(const [sx,sz] of[[1,1],[-1,1],[1,-1],[-1,-1]])L.push({key:'ck_hm_gyaltsen',x:sx*13.5,y:12.6,z:sz*17.5,ry:0});
 return{L,size:{w:52,d:44,h:24}}});
addHouse('cb_hm_wall','ヒマラヤの城壁と棟(部品で組む)','強く裾が広がる白い城壁の両脇に、白い棟と戸口の張り出し',r=>{
 const L=[{key:'ck_hm_block',x:0,y:0,z:-4.5,ry:0},{key:'ck_hm_porch',x:0,y:0,z:1.1,ry:0}],k=3+Math.floor(r()*2);
 for(const s of[1,-1]){runBays(L,'ck_hm_wall',{s0:s>0?7.5:-7.5-4*k,s1:s>0?7.5+4*k:-7.5,z:0});L.push({key:'ck_hm_wall_end',x:s*(7.5+4*k),y:0,z:0,ry:0})}
 L.push({key:'ck_hm_gyaltsen',x:5.5,y:12.6,z:.4,ry:0},{key:'ck_hm_gyaltsen',x:-5.5,y:12.6,z:.4,ry:0});return{L,size:{w:2*(7.5+4*k)+4,d:16,h:15}}});
addHouse('cb_hm_potala','ポタラ宮のような丘の城(部品で組む)','岩の丘の上に白い棟を2段に重ね、上の段の真ん中に赤い棟と浮いた屋根、屋上に金の頂の飾り',r=>{
 const L=[{key:'ck_hm_hill',x:0,y:0,z:0,ry:0}],y1=10,y2=22;
 for(const x of[-24,-8,8,24])L.push({key:'ck_hm_block',x,y:y1,z:6,ry:0});for(const x of[-16,0,16])L.push({key:'ck_hm_block',x,y:y1,z:-7,ry:0});
 L.push({key:'ck_hm_block',x:-15,y:y2,z:-1,ry:0},{key:'ck_hm_block',x:15,y:y2,z:-1,ry:0},{key:'ck_hm_block_red',x:0,y:y2,z:-1,ry:0});
 const two=r()<.6;for(const x of two?[-3.2,3.2]:[0])L.push({key:'ck_hm_roof',x,y:y2+12,z:-1,ry:0});
 for(const x of[-28,-20,20,28])L.push({key:'ck_hm_gyaltsen',x,y:y1+12.6,z:9.5,ry:0});
 return{L,size:{w:84,d:40,h:y2+12+7}}});
addHouse('cb_af_castle','ゴンダールの城館(部品で組む)','茶色の石の主殿の3つの角に丸屋根の丸い塔、残りの角に高い四角い塔、2階の窓の前に木の露台',r=>{
 const L=[{key:'ck_af_keep',x:0,y:0,z:0,ry:0}],c=Math.floor(r()*4),C=[[1,1],[-1,1],[-1,-1],[1,-1]];
 C.forEach(([sx,sz],i)=>L.push({key:i===c?'ck_af_tower_sq':'ck_af_tower_dome',x:sx*12,y:0,z:sz*7,ry:0}));
 L.push({key:'ck_af_balcony',x:-6,y:9.4,z:7,ry:0});if(r()<.6)L.push({key:'ck_af_balcony',x:6,y:9.4,z:7,ry:0});
 return{L,size:{w:34,d:24,h:26}}});
addHouse('cb_af_ghebbi','ゴンダールの囲い(ゲビ・部品で組む)','64×44mを丸い胸壁の石の城壁で囲み、角に丸屋根の丸い塔、表に門の塔、中に主殿と丸い塔と四角い塔',r=>{
 const L=[],ex=30,ez=20;for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])L.push({key:'ck_af_tower_dome',x:sx*ex,y:0,z:sz*ez,ry:0});
 L.push({key:'ck_af_gate',x:0,y:0,z:ez-1,ry:0});runBays(L,'ck_af_wall',{s0:5,s1:25,z:ez});runBays(L,'ck_af_wall',{s0:-25,s1:-5,z:ez});runBays(L,'ck_af_wall',{s0:-25,s1:25,z:ez,a:PI});
 for(const s of[1,-1])runBays(L,'ck_af_wall',{s0:-16,s1:16,z:ex,a:s*PI/2});
 L.push({key:'ck_af_keep',x:-4,y:0,z:-6,ry:0},{key:'ck_af_tower_dome',x:-16,y:0,z:-13,ry:0},{key:'ck_af_tower_sq',x:8,y:0,z:-13,ry:0},{key:'ck_af_balcony',x:-4,y:9.4,z:1,ry:0});
 return{L,size:{w:70,d:50,h:26}}});

export const CASTLE6_BUILDINGS=['cb_mea_gate','cb_mea_fort','cb_hm_dzong','cb_hm_wall','cb_hm_potala','cb_af_castle','cb_af_ghebbi'];
for(const id of CASTLE6_BUILDINGS)CASTLE_BUILDINGS.push(id);
