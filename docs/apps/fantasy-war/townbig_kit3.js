// 街の大きな建物の部品 第3回: 信仰の系統・中東と南アジアの族(モスク。12-19・項目 m-townparts・仕様 parts_spec.html 0-17-3)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の FaithMiddle(親の基準クラス「物」の派生)。
// 段: 小=町角のモスク(礼拝堂・塔1つ・前の柱廊)・中=中庭のモスク(礼拝堂・中庭・回廊・泉・門・塔1〜2つ)・大=大モスク(様式3つ)。
// 大の様式(手本は文章の資料・大きさは街の中規模に縮めた見立て):
//   オスマン(イスタンブルのスレイマニエ・モスクの形: 大きな丸屋根と前後の半丸屋根・鉛の灰色・鉛筆のような細い塔4本)
//   ペルシャ(イスファハーンの金曜モスクの形: 4つのイーワーンの中庭・青緑の釉の丸屋根・門の左右の2本の塔)
//   ムガル(デリーのジャーマー・マスジドの形: 赤い砂岩の基壇と礼拝堂・白い大理石の3つの玉ねぎの丸屋根・頂に小亭の塔)
// 材料キー: 壁=ashlar_cream・飾り=stone_cut・丸屋根=roof_slate_grey(鉛の灰色)・窓=glass_geo・扉=door_wood・奥の暗がり=roof_dark。文化で差し替える(PAL_M)。
//   様式の色(ペルシャの青緑の瓦 tile_turq・ムガルの赤い砂岩 sandstone と白い大理石 marble)は部品に直に書く(塗り替えない)。
// 原点: 建物の真ん中の地面・表=+Z・単位m。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
const PI=Math.PI,Z=[0,0,1];
const quad=(B,k,a,b,c,d)=>{B.two(k,a,b,c);B.two(k,a,c,d)};
const WL='ashlar_cream',TR='stone_cut',DM='roof_slate_grey',GL='glass_geo',DK='roof_dark',DR='door_wood',TQ='tile_turq',RS='sandstone',WM='marble',GD='brass';
// 尖ったアーチ(イスラームの2心アーチ)
const arch=(w,h)=>{const s=w*.8,P=[[-w/2,0],[w/2,0],[w/2,h-s]];for(let i=1;i<6;i++){const a=PI/2*i/6;P.push([w/2-w*(1-Math.cos(a))*.5,h-s+s*Math.sin(a)])}P.push([0,h]);for(let i=5;i>0;i--){const a=PI/2*i/6;P.push([-w/2+w*(1-Math.cos(a))*.5,h-s+s*Math.sin(a)])}P.push([-w/2,h-s]);return P};
const rect=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
const onZ=(B,k,z,s,x,y,pts)=>plate(B,k,pts,[x,y,z+s*.04],X,Y),onX=(B,k,x,s,z,y,pts)=>plate(B,k,pts,[x+s*.04,y,z],Z,Y);
// 丸屋根: 半球(half)・尖った丸屋根(point)・玉ねぎ(onion)。cx,cz=真ん中・y0=付け根・R=半径。頂に飾り(三日月の金の棒)
export function dome(B,k,R,y0,{cx=0,cz=0,kind='half',n=16,a0=0,a1=2*PI,fin=true}={}){
 const rows=7,pr=t=>kind==='onion'?R*(1+.22*Math.sin(2*t))*Math.cos(t):R*Math.cos(t),ph=t=>kind==='half'?R*.95*Math.sin(t):kind==='point'?R*1.25*Math.sin(t):R*1.3*Math.sin(t);
 for(let i=0;i<rows;i++){const t0=PI/2*i/rows,t1=PI/2*(i+1)/rows;ring(B,k,pr(t0),i===rows-1?0:pr(t1),y0+ph(t0),y0+ph(t1),n,{cx,cz,a0,a1})}
 const top=y0+ph(PI/2);if(fin){ring(B,GD,R*.06,R*.06,top-.1,top+R*.25,6,{cx,cz});ring(B,GD,R*.1,0,top+R*.25,top+R*.38,6,{cx,cz})}return top}
// 丸屋根の台の太鼓(窓つき)
function drum(B,k,R,y0,h,{cx=0,cz=0,n=16,win=8}={}){ring(B,k,R,R,y0,y0+h,n,{cx,cz});
 for(let i=0;i<win;i++){const a=2*PI*(i+.5)/win,m=R*Math.cos(PI/n)+.04;plate(B,GL,arch(Math.min(1.2,R*.35),h*.6),[cx+m*Math.cos(a),y0+h*.2,cz+m*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}}
// 半丸屋根(前か後ろへ。s=+1 で +Z へ開く)
const half=(B,k,R,y0,cz,s)=>{dome(B,k,R,y0,{cz,a0:s>0?0:PI,a1:s>0?PI:2*PI,fin:false,n:16})};
// ---- 塔(ミナレット)。原点は塔の足もと ----(12-19 23:06「塔をもっと洗練させて」で作り直し。形の手本はオスマンのスルタンアフメト・スレイマニエ、
//   マグリブのクトゥビーヤとハサンの塔、サヘルのジェンネとトンブクトゥ、ムガルのバードシャーヒーとタージ・マハル。形の考え方だけ)
const ks2=(a,b,n)=>Array.from({length:n},(_,i)=>i%2?b:a);
// 金の三日月の飾り(棒・2つの玉・三日月)
function alem(B,y,s=1){ring(B,GD,.07*s,.07*s,y,y+1.1*s,6);ring(B,GD,.06*s,.2*s,y+.25*s,y+.45*s,8);ring(B,GD,.2*s,0,y+.45*s,y+.65*s,8);ring(B,GD,.04*s,.13*s,y+.75*s,y+.85*s,8);ring(B,GD,.13*s,0,y+.85*s,y+.98*s,8);
 const C=[];for(let i=0;i<=8;i++){const a=PI*.15+PI*.7*i/8;C.push([.42*Math.cos(a)*s,.42*Math.sin(a)*s])}for(let i=8;i>=0;i--){const a=PI*.15+PI*.7*i/8;C.push([.3*Math.cos(a)*s,(.3*Math.sin(a)+.1)*s])}
 const P=C.map(([u,v])=>[u,-v]);plate(B,GD,P,[0,y+1.55*s,0],X,Y);return y+1.55*s}
// 露台(下に段の持ち送り・床・透かしの手すり)。r=胴の半径・rb=露台の半径・n=角の数
function balcony(B,y,r,rb,{n=16,k=WL,kt=TR,h=.95,step=4}={}){for(let i=0;i<step;i++){const r0=r+(rb-r)*i/step,r1=r+(rb-r)*(i+1)/step;ring(B,i%2?kt+'|0.85':kt,r0+.02,r1,y-(step-i)*.28,y-(step-i-1)*.28,n,{ks:ks2(kt,kt+'|0.8',n)})}
 ring(B,kt,rb+.1,rb+.1,y,y+.2,n,{cap:true});ring(B,k,rb,rb,y+.2,y+.2+h,n,{two:true});ring(B,kt,rb+.08,rb+.08,y+.2+h,y+.35+h,n,{cap:true});
 for(let i=0;i<n;i++){const a=2*PI*(i+.5)/n,m=rb*Math.cos(PI/n)+.04;plate(B,'dark',[[-.14,0],[.14,0],[.14,.42],[0,.55],[-.14,.42]],[m*Math.cos(a),y+.38,m*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}return y+.35+h}
// オスマン: 四角い台(扉と見せかけのアーチ)・三角の移り(台から多角へ)・16角の胴(縦の溝の色)・段の持ち送りの露台(30m は2つ・50m は3つ)・細い上の胴・鉛の高い円すいと三日月
function minPencil(B,H,{k=WL,cap=DM}={}){const hb=Math.max(3,H*.1);box(B,TR,3.2,.5,3.2,0,0,0);box(B,k,3,hb,3,0,.5,0);
 for(const s of[-1,1]){onZ(B,TR,1.5*s,s,0,.5,arch(1.5,2.6));onZ(B,s>0?DR:'dark',1.52*s,s,0,.5,rect(1.1,1.9));onX(B,TR,1.5*s,s,0,1.2,arch(1.3,1.9));onX(B,'dark',1.52*s,s,0,1.3,arch(.9,1.6))}
 box(B,TR,3.3,.35,3.3,0,hb+.5,0);let y=hb+.85;ring(B,k,1.5*Math.SQRT2,1.32,y,y+1.6,4,{ph:PI/4});ring(B,TR,1.4,1.4,y+1.6,y+1.85,16,{cap:true});y+=1.85;
 const nb=H>=45?3:2,tops=nb===3?[.5,.68,.82]:[.6,.8],r0=1.22;let r=r0;
 for(let i=0;i<nb;i++){const yt=H*tops[i],r1=r*.96;ring(B,k,r,r1,y,yt-1.1,16,{ks:ks2(k,k+'|0.9',16)});r=r1;y=balcony(B,yt,r,r+.75,{k,kt:TR});r*=.92;onZ(B,DR,r*Math.cos(PI/16),1,0,y-1.15,arch(.5,1.1))}
 const yc=H*.88;ring(B,k,r,r*.97,y,yc,16,{ks:ks2(k,k+'|0.9',16)});ring(B,TR,r+.15,r+.15,yc,yc+.3,16,{cap:true});for(let i=0;i<8;i++){const a=PI/8+PI/4*i;plate(B,'dark',arch(.28,.7),[(r*.98)*Math.cos(a),yc-1.2,(r*.98)*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}
 ring(B,cap,r+.1,0,yc+.3,H-.6,16);alem(B,H-.65,.75)}
// マグリブ: 四角い胴・面ごとの3つの段(小窓・2つの光のアーチの窓・菱形の網目の飾りの板)・上の瓦の帯・段の胸壁・上の小さな塔(アーチの窓・瓦の帯・胸壁)・緑の丸屋根と金の玉の棒
function minSquare(B,H,{k=WL}={}){const hs=H*.78;box(B,TR,4.4,.6,4.4,0,0,0);box(B,k,4,hs,4,0,.6,0);const top=hs+.6;
 const face=(f,fn)=>{for(const s of[-1,1]){fn((kk,u,y,pts,o=.04)=>f==='z'?plate(B,kk,pts,[u,y,2*s+s*o],X,Y):plate(B,kk,pts,[2*s+s*o,y,u],Z,Y))}};
 for(const f of['z','x'])face(f,P=>{P(DR,0,.6,rect(1.2,2.2));P(TR,0,top*.28,arch(.9,1.8));P('dark',0,top*.28+.1,arch(.55,1.5),.06);
  P(TR,0,top*.5,rect(2.6,3.4));P('dark',-.6,top*.5+.3,arch(.75,2.4),.06);P('dark',.6,top*.5+.3,arch(.75,2.4),.06);
  P(TR,0,top*.72-.4,rect(3.2,3.6));for(let i=0;i<4;i++)for(let j=0;j<3;j++)P(k+'|0.78',-1.1+j*1.1+(i%2)*.55-.27,top*.72+i*.8-.2,[[0,0],[.35,.4],[0,.8],[-.35,.4]],.07);
  P(TQ,0,top-1.2,rect(4,.7),.05)});
 box(B,TR,4.6,.4,4.6,0,top,0);for(const s of[-1,1])for(let i=0;i<4;i++){const u=-1.65+1.1*i;for(const [dx,dz] of[[1,0],[0,1]]){const x=dx?s*2.05:u,z=dz?s*2.05:u;box(B,k,.55,.6,.55,x,top+.4,z);box(B,k,.3,.35,.3,x,top+1,z)}}
 const lh=H*.13,y=top+.4;box(B,k,2.4,lh,2.4,0,y,0);for(const s of[-1,1]){onZ(B,TR,1.2*s,s,0,y+.4,arch(1.1,lh*.62));onZ(B,'dark',1.22*s,s,0,y+.5,arch(.8,lh*.55));onX(B,TR,1.2*s,s,0,y+.4,arch(1.1,lh*.62));onX(B,'dark',1.22*s,s,0,y+.5,arch(.8,lh*.55));
  onZ(B,TQ,1.2*s,s,0,y+lh-.6,rect(2.4,.4));onX(B,TQ,1.2*s,s,0,y+lh-.6,rect(2.4,.4))}
 box(B,TR,2.7,.3,2.7,0,y+lh,0);for(const s of[-1,1])for(const u of[-.9,0,.9]){box(B,k,.4,.45,.4,u,y+lh+.3,s*1.15);box(B,k,.4,.45,.4,s*1.15,y+lh+.3,u)}
 const t=dome(B,'metal_green',1.05,y+lh+.3,{kind:'point',n:12,fin:false});ring(B,GD,.06,.06,t,t+.4,6);for(const [r,o] of[[.34,.4],[.26,1.05],[.18,1.55]]){ring(B,GD,0,r,t+o,t+o+r,10);ring(B,GD,r,0,t+o+r,t+o+2*r,10)}ring(B,GD,.05,.05,t+1.55,t+2.3,6)}
// サヘルの土: すぼまる四角い土の胴・面ごとの3本の付け柱(上で小さな尖りになる)・8段の木の杭・四隅と真ん中の円すいの尖りと白い卵
function minMud(B,H,{k='mud'}={}){ring(B,k,3,1.6,0,H,4,{ph:PI/4});const w=y=>(3-1.4*y/H)*Math.SQRT1_2;
 for(const [dx,dz] of[[1,0],[-1,0],[0,1],[0,-1]]){for(const u of[-.62,0,.62]){const a=[dx*w(0)+dz*u*w(0)*0,0,0];const P=y=>[dx?dx*(w(y)+.12):u*w(y)*1.15,y,dz?dz*(w(y)+.12):u*w(y)*1.15];
   for(let m=0;m<3;m++){const y0=H*m/3,y1=H*(m+1)/3;rod(B,k,P(y0),P(y1),.55,.4)}const t=P(H);ring(B,k,.32,0,H-.1,H+1.3,6,{cx:t[0],cz:t[2]});ring(B,'paint_white',.12,.12,H+1.25,H+1.45,6,{cx:t[0],cz:t[2],cap:true})}}
 for(let i=0;i<8;i++){const y=H*(.1+.105*i),r=w(y);for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]])for(const u of[-.35,.35])box(B,'timber',.14,.14,1.1,a*r+(b?u*r*1.4:0),y,b*r+(a?u*r*1.4:0),a?PI/2:0,'')}
 for(const a of[-1,1])for(const b of[-1,1]){const r=w(H)/Math.SQRT1_2*.5;ring(B,k,.45,0,H,H+1.8,6,{cx:a*r,cz:b*r});ring(B,'paint_white',.14,.14,H+1.75,H+1.95,6,{cx:a*r,cz:b*r,cap:true})}
 ring(B,k,1.1,0,H,H+1.6,4,{ph:PI/4});ring(B,'paint_white',.16,.16,H+1.55,H+1.8,6,{cap:true})}
function chhatri(B,y,r,{k=RS,dk=WM}={}){box(B,k,2*r+.4,.3,2*r+.4,0,y,0);for(let i=0;i<8;i++){const a=2*PI*i/8;box(B,k,.22,1.8,.22,r*Math.cos(a),y+.3,r*Math.sin(a));plate(B,k,arch(r*.7,1.6),[r*.93*Math.cos(a+PI/8),y+.3,r*.93*Math.sin(a+PI/8)],[-Math.sin(a+PI/8),0,Math.cos(a+PI/8)],Y)}
 ring(B,k,r+.15,r+.75,y+2.1,y+1.85,8,{two:true});ring(B,k,r+.4,r+.4,y+2.1,y+2.4,8,{cap:true});ring(B,dk,r*.55,r*.55,y+2.4,y+2.7,12);const t=dome(B,dk,r*.9,y+2.7,{kind:'onion',n:12,fin:false});
 ring(B,dk,r*.15,r*.25,t-.05,t+.3,8);ring(B,GD,.07,.07,t+.3,t+1.3,6);for(const o of[.45,.8])ring(B,GD,.18,.18,t+o,t+o+.2,8,{cap:true});ring(B,GD,.14,0,t+1.1,t+1.5,8)}
// ムガル: 八角の台・赤い砂岩と白い大理石の縦の筋の八角の胴(上へ細る)・持ち送りと庇と透かしの手すりの露台を3つ・頂の小亭(8本の柱・庇・大理石の玉ねぎ・金の壺の飾り)
function minMughal(B,H){ring(B,RS,2.6,2.6,0,.6,8,{cap:true});ring(B,WM,2.4,2.4,.6,1.4,8,{cap:true});let y=1.4,r=1.95;
 for(const f of[.3,.55,.78]){const yt=H*f,r1=r*.9;ring(B,RS,r,r1,y,yt-.9,8,{ks:[RS,WM+'|0.95',RS,WM+'|0.95',RS,WM+'|0.95',RS,WM+'|0.95'].map((x,i)=>i%2?x:RS)});
  ring(B,WM,r1+.05,r1+.05,yt-1.6,yt-1.3,8,{cap:true});r=r1;y=balcony(B,yt,r,r+.65,{n:8,k:WM,kt:RS,h:.8,step:3});ring(B,RS,r+.75,r+1,y-.05,y-.3,8,{two:true})}
 chhatri(B,y,Math.max(1.2,r*.8))}
// ---- 礼拝堂 ----
// 小: 丸屋根の堂(10m角・壁8m・太鼓と半球の丸屋根)・平らな屋根の堂(土の町のモスク)
function hallDome(B,{w=10,h=8,R=4.6,kind='half',k=WL,dk=DM}={}){box(B,k,w,h,w,0,0,0);box(B,TR,w+.3,.5,w+.3,0,h,0);
 for(const s of[-1,1]){[-w/4,w/4].forEach(o=>{onX(B,GL,s*w/2,s,o,2,arch(1.3,3));onZ(B,GL,-w/2,-1,o,2,arch(1.3,3))})}
 ring(B,TR,w/2*Math.SQRT2,R+.3,h+.5,h+1.6,4,{ph:PI/4});drum(B,k,R+.2,h+1.6,1.6);return dome(B,dk,R,h+3.2,{kind})}
part('fm_hall_S_dome','町角のモスクの礼拝堂(丸屋根)','10m角・壁8m の石の堂、角を落とした台と窓のある太鼓の上に半球の丸屋根(径9m)','中東の町のモスク(オスマンの小さなモスク)',B=>{hallDome(B);onZ(B,TR,5,1,0,0,arch(2.6,4.8));onZ(B,DR,5,1,0,0,rect(1.6,2.8))});
part('fm_hall_S_flat','町角のモスクの礼拝堂(平らな屋根)','12×10m・壁6m の土の堂、平らな屋根と胸壁、奥(キブラの壁)の上に小さな丸屋根','砂漠と土の町のモスク',B=>{
 box(B,'mud',12,6,10,0,0,0);for(let i=0;i<12;i++)box(B,'mud',.6,.7,.4,-5.7+i*1.04,6,4.8);for(let i=0;i<12;i++)box(B,'mud',.6,.7,.4,-5.7+i*1.04,6,-4.8);
 for(const o of[-3.5,0,3.5])onZ(B,DK,5,1,o,0,arch(2,3.4));dome(B,'mud',2.2,6,{cz:-3,kind:'half',n:12})});
// 前の柱廊(小): 3つの尖ったアーチと平らな屋根、上に3つの小さな丸屋根
part('fm_portico_S','前の柱廊(3つのアーチ)','幅10m・奥行き3.4m・高さ5.4m の柱廊、上に小さな丸屋根3つ','オスマンのモスクの前の柱廊(ソンジェマート)',B=>{
 box(B,TR,10.4,.4,3.6,0,0,0);for(const x of[-5,-1.67,1.67,5])box(B,WL,.55,4.4,.55,x,.4,1.5);box(B,WL,10.4,1,3.4,0,4.8,0);for(const x of[-3.33,0,3.33]){onZ(B,DK,1.75,1,x,.4,arch(2.6,4.2));dome(B,DM,1.4,5.8,{cx:x,n:12,fin:false})}});
// 中: 礼拝堂(24×12m)。大きな丸屋根1つと小さな丸屋根4つ・平らな屋根の柱の広間と奥の丸屋根
part('fm_hall_M_dome','中庭のモスクの礼拝堂(丸屋根5つ)','24×12m・壁9m、真ん中に太鼓と丸屋根(径12m)、左右に小さな丸屋根2つずつ、中庭に向く5つのアーチ','オスマンと中東の町の大きなモスク',B=>{
 box(B,WL,24,9,12,0,0,0);box(B,TR,24.3,.5,12.3,0,9,0);for(let i=0;i<5;i++){const x=-9.6+i*4.8;onZ(B,DK,6,1,x,0,arch(3,6.6))}
 for(const s of[-1,1])[-3,3].forEach(o=>onX(B,GL,s*12,s,o,2.5,arch(1.4,3.4)));ring(B,TR,8.4,6.4,9.5,10.6,8,{ph:PI/8});drum(B,WL,6.4,10.6,2);dome(B,DM,6.2,12.6);
 for(const x of[-9.5,-5.2,5.2,9.5])dome(B,DM,2,9.5,{cx:x,cz:x<0?(x<-7?-2.5:2.5):(x>7?-2.5:2.5),n:12})});
part('fm_hall_M_flat','中庭のモスクの礼拝堂(柱の広間)','24×12m・壁7m の土の柱の広間、平らな屋根と鋸歯の胸壁、奥のミフラーブの上に丸屋根','アラビアと北アフリカの柱の広間のモスク',B=>{
 box(B,'mud',24,7,12,0,0,0);for(let i=0;i<20;i++)box(B,'mud',.7,.8,.4,-11.4+i*1.2,7,5.8);for(let i=0;i<7;i++){const x=-10.3+i*3.43;onZ(B,DK,6,1,x,0,arch(2.4,4.6))}
 box(B,'mud',5,2,5,0,7,-3.5);dome(B,'metal_green',2.3,9,{cz:-3.5,kind:'point',n:12})});
// 回廊の一間(中庭の縁・長さ4m・奥行き4m・表=+Z が中庭)。丸屋根のある一間・平らな一間
part('fm_arc_dome','回廊の一間(丸屋根)','中庭に向く尖ったアーチ、奥の壁、上に小さな丸屋根(径3.4m)','オスマンとペルシャのモスクの中庭の回廊',B=>{
 box(B,TR,4,.35,4,0,0,0);box(B,WL,4,5,.5,0,.35,-1.75);for(const x of[-2,2])box(B,WL,.6,4.2,.6,x,.35,1.7);box(B,WL,4,1,4,0,4.55,0);onZ(B,DK,2,1,0,.35,arch(2.9,4));
 dome(B,DM,1.7,5.55,{n:12,fin:false})});
part('fm_arc_flat','回廊の一間(平らな屋根)','中庭に向く尖ったアーチと奥の壁、平らな屋根と胸壁','アラビア・北アフリカ・ムガルのモスクの中庭の回廊',B=>{
 box(B,TR,4,.35,4,0,0,0);box(B,WL,4,5,.5,0,.35,-1.75);for(const x of[-2,2])box(B,WL,.6,4.2,.6,x,.35,1.7);box(B,WL,4,1,4,0,4.55,0);onZ(B,DK,2,1,0,.35,arch(2.9,4));
 for(let i=0;i<4;i++)box(B,WL,.6,.6,.35,-1.5+i,5.55,1.8)});
part('fm_fountain','清めの泉','八角の水盤(径5m)と8本の柱の上の丸屋根の小亭','モスクの中庭の泉(シャドルヴァン)',B=>{
 ring(B,WM,2.6,2.6,0,.8,8,{ph:PI/8,cap:true});ring(B,'water_tex',2.3,2.3,.8,.82,8,{ph:PI/8,cap:true});for(let i=0;i<8;i++){const a=PI/8+2*PI*i/8;box(B,WM,.3,3,.3,2.3*Math.cos(a),.8,2.3*Math.sin(a))}
 ring(B,WL,2.8,2.8,3.8,4.3,8,{ph:PI/8,cap:true});dome(B,DM,2.3,4.3,{n:12})});
part('fm_gate_M','中庭のモスクの門','幅8m・高さ11m の門、尖ったアーチの奥まった入口と扉、上に胸壁','中東のモスクの門',B=>{
 box(B,WL,8,11,4,0,0,0);onZ(B,TR,2,1,0,0,arch(5.6,9));onZ(B,DK,2.02,1,0,0,arch(4.4,8));onZ(B,DR,2.04,1,0,0,rect(2.4,2.9));for(let i=0;i<7;i++)box(B,TR,.7,.7,.4,-3.3+i*1.1,11,1.8)});
// 塔(中・小で使う。高さ別)
part('fm_min_pencil30','細い丸い塔(30m)','石の台・細い円柱・2つの露台・鉛の尖り屋根','オスマンのミナレット',B=>minPencil(B,30));
part('fm_min_square24','四角い塔(24m)','4m角の塔・上の小さな塔と緑の丸屋根','北アフリカとアラビアのミナレット',B=>minSquare(B,24));
part('fm_min_mud18','土の塔(18m)','すぼまる四角い土の塔と突き出た木の杭','サヘルとアラビアの土のミナレット',B=>minMud(B,18));
part('fm_min_mughal28','小亭の塔(28m)','赤い砂岩の八角の塔・白い大理石の帯・頂の小亭と玉ねぎの丸屋根','ムガルのミナレット',B=>minMughal(B,28));
// ---- 大: 礼拝堂(様式3つ)・門・塔 ----
part('fm_hall_L_ott','大モスクの礼拝堂(オスマン)','30×30m・壁14m、太鼓の上の大きな丸屋根(径22m)と前後の半丸屋根、四隅の小塔','オスマンの大モスク(スレイマニエ・モスクを街の中規模に)',B=>{
 box(B,WL,30,14,30,0,0,0);box(B,TR,30.4,.6,30.4,0,14,0);for(const s of[-1,1])for(let i=0;i<5;i++){const o=-11+i*5.5;onX(B,GL,s*15,s,o,3,arch(1.8,4));onX(B,GL,s*15,s,o,9,arch(1.6,3))}
 for(let i=0;i<5;i++)onZ(B,GL,-15,-1,-11+i*5.5,3,arch(1.8,4));onZ(B,TR,15,1,0,0,arch(7,11));onZ(B,DK,15.02,1,0,0,arch(5.6,9.6));onZ(B,DR,15.04,1,0,0,rect(3,2.9));
 for(const a of[-1,1])for(const b of[-1,1]){box(B,WL,3,4,3,a*13.5,14.6,b*13.5);dome(B,DM,1.6,18.6,{cx:a*13.5,cz:b*13.5,n:12})}
 for(const s of[-1,1]){box(B,WL,14,3,6,0,14.6,s*9);half(B,DM,7,17.6,s*6,s)}
 drum(B,WL,11.4,14.6,4,{n:24,win:16});dome(B,DM,11,18.6,{n:24})});
part('fm_hall_L_per','大モスクの礼拝堂(ペルシャ)','奥の大イーワーン(高さ20m・青緑の瓦の縁)と、その奥の丸屋根の間(太鼓の上の尖った青緑の丸屋根・径16m)','ペルシャの金曜モスク(イスファハーンの形を街の中規模に)',B=>{
 box(B,'brick_red',24,14,20,0,0,-4);box(B,'brick_red',18,20,6,0,0,7);onZ(B,TQ,10,1,0,0,arch(13,18.4));onZ(B,DK,10.02,1,0,0,arch(10,16));onZ(B,TQ,10.03,1,0,13,rect(16,1.2));
 for(const s of[-1,1])box(B,TQ,1.2,20.5,1.2,s*9,0,9.4);ring(B,'brick_red',10,8.6,14,16,8,{cz:-4,ph:PI/8});drum(B,TQ,8.4,16,5,{cz:-4,n:20,win:12});dome(B,TQ,8,21,{cz:-4,kind:'point',n:20})});
part('fm_hall_L_mug','大モスクの礼拝堂(ムガル)','40×14m の赤い砂岩の礼拝堂・真ん中の高い門・白い大理石の3つの玉ねぎの丸屋根・両端の小亭','ムガルの大モスク(デリーのジャーマー・マスジドを街の中規模に)',B=>{
 box(B,RS,40,10,14,0,0,0);box(B,WM,40.4,.6,14.4,0,10,0);for(let i=0;i<10;i++){const x=-18+i*4;if(Math.abs(x)>4)onZ(B,DK,7,1,x,0,arch(3,7.4))}
 box(B,RS,10,15,2,0,0,7.2);onZ(B,WM,8.2,1,0,0,arch(7.4,12.6));onZ(B,DK,8.22,1,0,0,arch(6,11.6));for(const s of[-1,1])ring(B,WM,.5,.5,0,17,8,{cx:s*5,cz:8.2});
 for(const [x,R] of[[0,6],[-12,4.2],[12,4.2]]){ring(B,WM,R+.2,R+.2,10.6,12.4,16,{cx:x});dome(B,WM,R,12.4,{cx:x,kind:'onion',n:16})}
 for(const s of[-1,1])box(B,RS,2.6,2,2.6,s*19,10.6,6);
 for(const s of[-1,1]){const x=s*19;for(let i=0;i<8;i++){const a=2*PI*i/8;box(B,RS,.2,1.8,.2,x+1.1*Math.cos(a),12.6,6+1.1*Math.sin(a))}ring(B,RS,1.6,1.6,14.4,14.7,8,{cx:x,cz:6,cap:true});dome(B,WM,1.1,14.7,{cx:x,cz:6,kind:'onion',n:12})}});
part('fm_gate_L_ott','大モスクの門(オスマン)','中庭への高い門(幅10m・高さ16m)と、上の小さな丸屋根','オスマンのモスクの中庭の門',B=>{
 box(B,WL,10,14,6,0,0,0);onZ(B,TR,3,1,0,0,arch(6.4,12));onZ(B,DK,3.02,1,0,0,arch(5,10.6));onZ(B,DR,3.04,1,0,0,rect(2.8,2.9));box(B,TR,10.4,.6,6.4,0,14,0);dome(B,DM,2.6,14.6,{n:16})});
part('fm_gate_L_per','大モスクの門(ペルシャ)','高さ22m の門のイーワーン(青緑の瓦の縁と奥まった尖ったアーチ)と左右の2本の塔','ペルシャのモスクの門(イスファハーンのイマーム・モスクの門を街の中規模に)',B=>{
 box(B,'brick_red',14,20,6,0,0,0);onZ(B,TQ,3,1,0,0,arch(10,18));onZ(B,DK,3.02,1,0,0,arch(7.6,16));onZ(B,DR,3.04,1,0,0,rect(3,2.9));onZ(B,TQ,3.03,1,0,18.6,rect(13,1));
 for(const s of[-1,1]){ring(B,TQ,1.2,1.05,20,32,12,{cx:s*6,cz:1});ring(B,TR,1.8,1.8,32,32.6,12,{cx:s*6,cz:1,cap:true});ring(B,TQ,.9,.9,32.6,35,12,{cx:s*6,cz:1});dome(B,TQ,1,35,{cx:s*6,cz:1,kind:'point',n:12})}});
part('fm_gate_L_mug','大モスクの門(ムガル)','赤い砂岩の高い門(幅16m・高さ17m)・上の小亭の並びと四隅の小塔','ムガルの大モスクの門(ブランド・ダルワーザの形を街の中規模に)',B=>{
 box(B,RS,16,15,8,0,0,0);onZ(B,WM,4,1,0,1.6,arch(9,12));onZ(B,DK,4.02,1,0,1.6,arch(7.4,11));
 for(let i=0;i<5;i++){const x=-6+i*3;dome(B,WM,1,15.6,{cx:x,kind:'onion',n:10});box(B,RS,2.2,.6,2.2,x,15,0)}for(const a of[-1,1])ring(B,RS,.9,.7,0,18,8,{cx:a*8,cz:4})});
part('fm_min_pencil50','細い丸い塔(50m)','石の台・細い円柱・2つの露台・鉛の尖り屋根(高さ50m)','オスマンの大モスクのミナレット',B=>minPencil(B,50));
part('fm_min_mughal40','小亭の塔(40m)','赤い砂岩と大理石の帯の八角の塔・頂の小亭(高さ40m)','ムガルの大モスクのミナレット',B=>minMughal(B,40));
part('fm_plinth_mug','赤い砂岩の基壇(52×46m・高さ2m)','大モスクの全体を載せる赤い砂岩の基壇','ムガルの大モスクの基壇',B=>{box(B,RS,52,2,46,0,0,0);box(B,'flag_grey',50,.04,44,0,2,0)});
part('fm_court_L','大モスクの中庭(敷石・36×30m)','回廊の中の敷石','モスクの中庭',B=>box(B,'flag_grey',36,.05,30,0,0,0));
// 次の回の部品が使う形の道具
export {arch,chhatri,drum,minPencil,minSquare,minMud,minMughal};
export const TOWNBIG_KIT3_IDS=Object.freeze(['fm_hall_S_dome','fm_hall_S_flat','fm_portico_S','fm_hall_M_dome','fm_hall_M_flat','fm_arc_dome','fm_arc_flat','fm_fountain','fm_gate_M',
 'fm_min_pencil30','fm_min_square24','fm_min_mud18','fm_min_mughal28','fm_hall_L_ott','fm_hall_L_per','fm_hall_L_mug','fm_gate_L_ott','fm_gate_L_per','fm_gate_L_mug','fm_min_pencil50','fm_min_mughal40','fm_plinth_mug','fm_court_L']);
