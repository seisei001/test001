// 城を自動で組む(第2段): 設計図(castle_gen2.js)を3Dに組む。文化ごとの見た目と、異世界の部品を足した版。
// 欧州の石(eu)で柱を使わないときは、第1段の部品(castle_lib.js / castle_build.js)をそのまま使う。
// 部品は地面の高さ0で作り、その場所の高さだけ持ち上げる(at)。最後に「浮かせる」「異形にする」を形全体にかける。
import {G,COUNT,MAT_KEYS,TILE,reset,cnt,poly,PP,obox,perp,ring,disc,annulus,cone,archWin,slit,wallRun,drumTower,sqTower,gateBlock,keep,hall,setROOF} from './castle_lib.js';
import {hAt,wAt,lavaAt} from './castle_terrain.js';
import {pointIn,centroid,area} from './castle_gen.js';
import {CULTURES} from './castle_style.js';
import {at,segD,plinth,openTower,gable,residence,chapel,mainTower,well,stairs,ramp,bridge,covered,house} from './castle_build.js';

// 足す材料: 葉・木の皮・光(結界と水晶)・溶岩・水・土・金・岩
export const EXTRA=['leaf','bark','glow','lava','water','earth','gold','rock'];
for(const k of EXTRA)if(!MAT_KEYS.includes(k))MAT_KEYS.push(k);
Object.assign(TILE,{leaf:3,bark:2.4,glow:4,lava:8,water:6,earth:9,gold:1,rock:7});
const PI=Math.PI,TAU=2*PI,angOf=v=>Math.atan2(v[1],v[0]),dv=a=>[Math.cos(a),Math.sin(a)],len=v=>Math.hypot(v[0],v[1]),nrm=v=>{const l=len(v)||1;return[v[0]/l,v[1]/l]};
let C=CULTURES.eu,LITE=false,SPIRE=1,RUIN=false,USERROOF='flat';

// ---- 形の道具 ----
// 寄棟の屋根(L は d の向き、W は n の向き)。L=W なら四角錐
function hip(o,d,n,L,W,y,rise,ov=.8,m='roof'){const c=(s,t,yy)=>PP(o,d,n,s,t,yy),a=L/2+ov,b=W/2+ov,r=Math.max(0,a-b),top=y+rise;
 poly(m,[c(-a,b,y),c(a,b,y),c(r,0,top),c(-r,0,top)]);poly(m,[c(a,-b,y),c(-a,-b,y),c(-r,0,top),c(r,0,top)]);poly(m,[c(-a,-b,y),c(-a,b,y),c(-r,0,top)]);poly(m,[c(a,b,y),c(a,-b,y),c(r,0,top)])}
// 軒の裾(四角い屋根の帯): 下の大きい四角から上の小さい四角へ
function skirt(o,d,n,L0,W0,L1,W1,y0,y1,m='roof'){const c=(s,t,yy)=>PP(o,d,n,s,t,yy);
 [[1,1,-1,1],[-1,1,-1,-1],[-1,-1,1,-1],[1,-1,1,1]].forEach(([a1,b1,a2,b2])=>poly(m,[c(a1*L0/2,b1*W0/2,y0),c(a2*L0/2,b2*W0/2,y0),c(a2*L1/2,b2*W1/2,y1),c(a1*L1/2,b1*W1/2,y1)]))}
// 丸屋根(半球に近い形)
function dome(m,cx,cz,r,y,h,n=12,k=3){for(let i=0;i<k;i++){const a0=PI/2*i/k,a1=PI/2*(i+1)/k;ring(m,cx,cz,r*Math.cos(a0),r*Math.cos(a1),y+h*Math.sin(a0),y+h*Math.sin(a1),n)}}
// 八面体(水晶・葉の塊)
function gem(m,x,y,z,rx,ry,k=6,a0=0){cone(m,x,z,rx,y,ry,k,a0);const P=[];for(let i=0;i<k;i++){const a=a0+TAU*i/k,b=a0+TAU*(i+1)/k;poly(m,[[x+rx*Math.cos(b),y,z+rx*Math.sin(b)],[x+rx*Math.cos(a),y,z+rx*Math.sin(a)],[x,y-ry*.8,z]])}}
// 塔の上の屋根(文化ごと)。r=塔の半径、y=屋根の根元
function towerRoof(kind,x,z,r,y,n=12){const S=SPIRE;
 if(kind==='cone'){cone('roof',x,z,r+.9,y,(r*2.3)*S,n);cone('iron',x,z,.18,y+r*2.3*S-.2,1.6,6)}
 else if(kind==='spire'){ring('wall',x,z,r+.5,r+.5,y,y+.9,n);cone('roof',x,z,r+.8,y+.9,r*3.4*S,n);cone('gold',x,z,.2,y+.9+r*3.4*S-.3,2.2,6)}
 else if(kind==='tent'){cone('roof',x,z,r+.7,y,r*1.6*S,8,PI/8)}
 else if(kind==='tentTall'){ring('wall',x,z,r*.8,r*.8,y,y+r*.8,8,PI/8);cone('roof',x,z,r+.6,y-.2,r*.9,8,PI/8);cone('roof',x,z,r*.85,y+r*.8,r*3.2*S,8,PI/8);cone('gold',x,z,.15,y+r*4*S,1.4,6)}
 else if(kind==='hip'||kind==='hip2'){const o=[x,z],d=[1,0],nn=[0,1],w=r*2+1.6;hip(o,d,nn,w,w,y,r*.95,.9);if(kind==='hip2'){obox('wall',o,d,nn,-r*.6,r*.6,-r*.6,r*.6,y+r*.5,y+r*1.4);hip(o,d,nn,r*1.5+1,r*1.5+1,y+r*1.4,r*.7,.7)}}
 else if(kind==='chhatri'){const h=r*.9;for(const[a,b]of[[1,1],[-1,1],[-1,-1],[1,-1]])obox('wall',[x+a*r*.55,z+b*r*.55],[1,0],[0,1],-.25,.25,-.25,.25,y,y+h);disc('wall',x,z,r*.95,y+h,8,PI/8);dome('roof',x,z,r*.8,y+h,r*.7,8,2);cone('gold',x,z,.12,y+h+r*.7,1,5)}
 else if(kind==='spike'){cone('roof',x,z,r+.6,y,r*3.2*S,8);for(let i=0;i<6;i++){const a=TAU*i/6;cone('dark',x+Math.cos(a)*(r+.3),z+Math.sin(a)*(r+.3),.35,y-.3,2.4,4)}cone('iron',x,z,.25,y+r*3.2*S-.3,3,4)}
 else if(kind==='dome'){dome('roof',x,z,r+.4,y,r*1.1,n,3);cone('gold',x,z,.15,y+r*1.1,1.2,5)}}
// 胸壁の凸(文化ごと)を、線 A→B の外側の縁に並べる。y=壁の上
function merlons(A,d,n,L,T,y,kind){if(kind==='none')return;const out=T/2;
 if(LITE){// 遠い・長い壁: 前と上の面だけの簡単な形
  const k=Math.max(1,Math.floor((L-.6)/2.4)),st=(L-(k-1)*2.4)/2;for(let i=0;i<k;i++){const s=st+i*2.4,c=(ss,t,yy)=>PP(A,d,n,ss,t,yy);poly('wall',[c(s-.6,out,y),c(s+.6,out,y),c(s+.6,out,y+1),c(s-.6,out,y+1)]);poly('wall',[c(s-.6,out-.55,y+1),c(s+.6,out-.55,y+1),c(s+.6,out,y+1),c(s-.6,out,y+1)])}return}
 if(kind==='yeo'){const k=Math.max(1,Math.round(L/3.4));for(let i=0;i<k;i++){const s0=L*i/k+.25,s1=L*(i+1)/k-.25;obox('wall',A,d,n,s0,s1,out-.6,out,y,y+1.5);obox('roof',A,d,n,s0-.1,s1+.1,out-.75,out+.15,y+1.5,y+1.75);slit(A,d,n,(s0+s1)/2,out,y+.8,.5,.3)}return}
 const P=kind==='spike'?1.3:kind==='round'?2:1.7,k=Math.max(1,Math.floor((L-.6)/P)),st=(L-(k-1)*P)/2;
 for(let i=0;i<k;i++){const s=st+i*P;
  if(kind==='swallow'){obox('wall',A,d,n,s-.5,s+.5,out-.55,out,y,y+.9);obox('wall',A,d,n,s-.5,s-.15,out-.55,out,y+.9,y+1.7);obox('wall',A,d,n,s+.15,s+.5,out-.55,out,y+.9,y+1.7)}
  else if(kind==='pointed'){obox('wall',A,d,n,s-.4,s+.4,out-.55,out,y,y+.7);const c=(ss,t,yy)=>PP(A,d,n,ss,t,yy),ap=c(s,out-.27,y+1.6);poly('wall',[c(s-.4,out,y+.7),c(s+.4,out,y+.7),ap]);poly('wall',[c(s+.4,out-.55,y+.7),c(s-.4,out-.55,y+.7),ap]);poly('wall',[c(s-.4,out-.55,y+.7),c(s-.4,out,y+.7),ap]);poly('wall',[c(s+.4,out,y+.7),c(s+.4,out-.55,y+.7),ap])}
  else if(kind==='round'){const p=PP(A,d,n,s,out-.3,0);ring('wall',p[0],p[2],.42,.42,y,y+.7,6);cone('wall',p[0],p[2],.42,y+.7,.45,6)}
  else if(kind==='spike'){const p=PP(A,d,n,s,out-.3,0);cone('dark',p[0],p[2],.32,y,1.6,4)}
  else obox('wall',A,d,n,s-.45,s+.45,out-.55,out,y,y+1)}}
// 城壁の一間(文化ごと)。n=外向き
function sWall(A,B,T,H,n,w){const L=len([B[0]-A[0],B[1]-A[1]]);if(L<.5)return;const d=[(B[0]-A[0])/L,(B[1]-A[1])/L];
 if(w&&w.ruin)H=H*w.ruin;
 if(C.lib&&!LITE&&!(w&&w.ruin)){wallRun(A,B,T,H,n);return}
 cnt('wall');const c=(s,t,y)=>PP(A,d,n,s,t,y);
 if(C.wallKind==='dobei'){// 石垣の上の白い土塀と瓦
  const hs=H*.7;poly('rubble',[c(0,T/2+H*.18,0),c(L,T/2+H*.18,0),c(L,T/2,hs),c(0,T/2,hs)]);obox('rubble',A,d,n,0,L,-T/2,T/2,0,hs);
  obox('wall',A,d,n,0,L,T/2-.9,T/2,hs,hs+2.4);obox('roof',A,d,n,-.1,L+.1,T/2-1.3,T/2+.4,hs+2.4,hs+2.7);
  for(let s=2;s<L-1;s+=3.2){const q=c(s,T/2+.02,hs+1.4);slit(A,d,n,s,T/2,hs+1.3,.4,.35);void q}return}
 obox('wall',A,d,n,0,L,-T/2,T/2,0,H);
 const bt=Math.max(.8,C.batter*H);poly('rubble',[c(0,T/2+bt,0),c(L,T/2+bt,0),c(L,T/2,Math.max(2.2,H*.35)),c(0,T/2,Math.max(2.2,H*.35))]);
 if(w&&w.ruin){for(let s=1;s<L-1;s+=4)obox('wall',A,d,n,s,s+1.5+((s*7)%3),-T/2,T/2,H,H+((s*13)%5)*.5);return}
 if(LITE){poly('wall',[c(0,T/2,H),c(L,T/2,H),c(L,T/2,H+1.05),c(0,T/2,H+1.05)]);poly('wall',[c(0,T/2-.55,H+1.05),c(L,T/2-.55,H+1.05),c(L,T/2,H+1.05),c(0,T/2,H+1.05)]);poly('wall',[c(L,T/2-.55,H),c(0,T/2-.55,H),c(0,T/2-.55,H+1.05),c(L,T/2-.55,H+1.05)])}
 else{obox('wall',A,d,n,0,L,T/2-.55,T/2,H,H+1.05);obox('wall',A,d,n,0,L,-T/2,-T/2+.4,H,H+.55)}merlons(A,d,n,L,T,H+1.05,C.merlon);
 if(!LITE)for(let s=3;s<L-2;s+=6)slit(A,d,n,s,T/2,H*.45)}
// 土の城壁(星形): 外は石の崖、上は芝、内は土の斜面
function rampart(A,B,T,H,n){const L=len([B[0]-A[0],B[1]-A[1]]);if(L<.5)return;const d=[(B[0]-A[0])/L,(B[1]-A[1])/L],c=(s,t,y)=>PP(A,d,n,s,t,y);cnt('rampart');
 poly('rubble',[c(0,T/2+H*.25,0),c(L,T/2+H*.25,0),c(L,T/2,H),c(0,T/2,H)]);poly('earth',[c(0,T/2,H),c(L,T/2,H),c(L,-T/2+4,H),c(0,-T/2+4,H)]);poly('earth',[c(0,-T/2+4,H),c(L,-T/2+4,H),c(L,-T/2-H*.8,0),c(0,-T/2-H*.8,0)]);
 obox('earth',A,d,n,0,L,T/2-2.2,T/2,H,H+1.4)}
// 根の壁(巨木の城): 太い根が絡む低い壁
function rootWall(A,B,T,H,n){const L=len([B[0]-A[0],B[1]-A[1]]);if(L<.5)return;const d=[(B[0]-A[0])/L,(B[1]-A[1])/L];cnt('rootWall');
 obox('bark',A,d,n,0,L,-T/2,T/2,0,H*.8);for(let s=1.5;s<L;s+=3.2){const k=(s*17)%5;obox('bark',A,d,n,s-.8,s+.8,-T/2-.6,T/2+.8,0,H+k*.3);const p=PP(A,d,n,s,0,0);gem('leaf',p[0],H+1.2+k*.2,p[2],1.4,1.2,5,s)}}
// 手すり(床の縁)
function rail(A,B,H){const L=len([B[0]-A[0],B[1]-A[1]]);if(L<.3)return;const d=[(B[0]-A[0])/L,(B[1]-A[1])/L],n=perp(d);obox('wood',A,d,n,0,L,-.08,.08,H-.12,H);for(let s=0;s<L;s+=2.2)obox('wood',A,d,n,s-.08,s+.08,-.08,.08,0,H)}

// ---- 塔(文化と形ごと) ----
function tower(t,base,d,out,wallT){const[x,z]=t.pos;let H=t.h,r=t.r;const br=t.broken;if(br)H*=br;
 const roofOK=!br&&!RUIN,sh=t.shape;cnt('tower_'+sh);
 if(C.lib&&!br&&(sh==='round'||sh==='square')&&!SPIRE_ON()){at(base,()=>sh==='round'?drumTower(x,z,r,H,t.turret?{turret:angOf(out)+2.2}:{}):sqTower(x,z,r*1.6,H,angOf(d)));return}
 at(base,()=>{
  if(sh==='open'){openTower([x,z],d,out,r*2,wallT||1.8,H);return}
  if(sh==='yagura'){const w=r*2.4,o=[x,z],dd=d,nn=perp(d);obox('rubble',o,dd,nn,-w/2-1,w/2+1,-w/2-1,w/2+1,0,2);obox('wall',o,dd,nn,-w/2,w/2,-w/2*.85,w/2*.85,2,H*.55);skirt(o,dd,nn,w+2.4,w*.85+2.4,w*.8,w*.7,H*.55,H*.55+1.6);
   obox('wall',o,dd,nn,-w*.36,w*.36,-w*.3,w*.3,H*.55+1.2,H+1);if(roofOK)hip(o,dd,nn,w*.72+.4,w*.6+.4,H+1,w*.35,1.1);for(const s of[-w/4,w/4])archWin(o,dd,nn,s,w/2*.85,H*.3,.7,1);return}
  if(sh==='chi'||sh==='corner'){const o=PP([x,z],d,out,0,r*.55,0),oo=[o[0],o[2]],w=r*2,dp=r*1.4;obox('wall',oo,d,out,-w/2,w/2,-dp/2,dp/2,0,H);const bt=Math.max(.8,C.batter*H);
   const c=(s,tt,y)=>PP(oo,d,out,s,tt,y);poly('rubble',[c(-w/2,dp/2+bt,0),c(w/2,dp/2+bt,0),c(w/2,dp/2,H*.35),c(-w/2,dp/2,H*.35)]);
   if(!br){[[d,out,w,dp],[out,[-d[0],-d[1]],dp,w],[[-out[0],-out[1]],d,dp,w]].forEach(([dd,nn,LL,DD],i)=>{const p=PP(oo,dd,nn,-LL/2,DD/2,0),A=[p[0],p[2]];obox('wall',A,dd,nn,0,LL,-.55,0,H,H+1.05);merlons(A,dd,nn,LL,1.1,H+1.05,C.merlon)})}
   if(sh==='corner'&&roofOK){obox('wall',oo,d,out,-w*.35,w*.35,-dp*.35,dp*.35,H,H+r*1.2);hip(oo,d,out,w*.8,dp*.8,H+r*1.2,r*.7,1);obox('wall',oo,d,out,-w*.22,w*.22,-dp*.22,dp*.22,H+r*1.6,H+r*2.4);hip(oo,d,out,w*.55,dp*.55,H+r*2.4,r*.6,.8)}
   else if(C.gateTop&&roofOK&&t.pavilion){hip(oo,d,out,w*.7,dp*.7,H+3,r*.5,.6)}return}
  if(sh==='mudround'||sh==='gongsim'||sh==='round'||sh==='sentry'){const tp=sh==='mudround'?.18:sh==='gongsim'?.12:(C.taper||0),r0=r*(1+tp),n=sh==='sentry'?10:12;
   if(t.hang){cone('rubble',x,z,r0,0,-t.hang,n);}
   ring('rubble',x,z,r0+.8,r0,0,Math.min(2.6,H*.2),n);ring('wall',x,z,r0,r,Math.min(2.6,H*.2),H,n);if(!br&&!LITE&&sh!=='sentry')for(const y of[H*.35,H*.7])for(let i=0;i<4;i++){const a=i*PI/2+y*.1,nn=dv(a);slit([x,z],perp(nn),nn,0,r*(1+tp*(1-y/H))*.97,y)}
   if(sh==='gongsim')for(let k=0;k<3;k++)for(let i=0;i<6;i++){const a=TAU*i/6+k*.5,nn=dv(a);archWin([x,z],perp(nn),nn,0,r*1.04,H*(.25+.25*k),.6,1.1)}
   if(br){return}
   const alt=(C.roof==='spire'||C.roof==='spike')&&!t.keepRoof&&((Math.round(x*7+z*13)%3+3)%3)!==0;const rk=alt?'flat':sh==='sentry'?(C.roof==='flat'?'dome':C.roof==='spire'?'cone':C.roof):sh==='gongsim'?'hip':sh==='mudround'?'flat':C.roof;
   annulus('wall',x,z,r-.05,r+.5,H,n);ring('wall',x,z,r+.5,r+.5,H,H+1,n);
   if(rk==='flat'||!roofOK){disc('rubble',x,z,r,H+.05,n);const k=Math.max(6,Math.round(TAU*r/(C.merlon==='round'?2:1.7)));for(let i=0;i<k;i++){const a=TAU*i/k,nn=dv(a),p=[x+nn[0]*(r+.25),z+nn[1]*(r+.25)];
     if(C.merlon==='round'||sh==='mudround'){ring('wall',p[0],p[1],.4,.4,H+1,H+1.7,5);cone('wall',p[0],p[1],.4,H+1.7,.4,5)}else if(C.merlon==='pointed'){obox('wall',p,perp(nn),nn,-.4,.4,-.25,.25,H+1,H+1.6);cone('wall',p[0],p[1],.42,H+1.6,.7,4,PI/4)}else if(C.merlon==='spike')cone('dark',p[0],p[1],.3,H+1,1.6,4);else obox('wall',p,perp(nn),nn,-.42,.42,-.27,.28,H+1,H+2)}}
   else towerRoof(rk,x,z,r,H+1,n);
   if(t.turret&&!LITE)drumTower(x+Math.cos(angOf(out)+2.2)*(r-1.9),z+Math.sin(angOf(out)+2.2)*(r-1.9),1.7,H+5.5,{small:true,onTop:true,y0:H});return}
  // square(四角い塔)
  const w=r*1.6,o=[x,z],nn=perp(d),h=w/2;obox('rubble',o,d,nn,-h-.9,h+.9,-h-.9,h+.9,0,2.6);obox('wall',o,d,nn,-h,h,-h,h,2.6,H);
  if(!LITE)[[d,nn],[nn,[-d[0],-d[1]]],[[-d[0],-d[1]],[-nn[0],-nn[1]]],[[-nn[0],-nn[1]],d]].forEach(([dd,n2])=>slit(o,dd,n2,0,h,H*.5));
  if(br)return;
  if(C.roof==='flat'||C.roof==='chhatri'||!roofOK){[[d,nn],[nn,[-d[0],-d[1]]],[[-d[0],-d[1]],[-nn[0],-nn[1]]],[[-nn[0],-nn[1]],d]].forEach(([dd,n2])=>{const p=PP(o,dd,n2,-h-.3,h+.3,0),A=[p[0],p[2]];obox('wall',A,dd,n2,0,w+.6,-.55,0,H,H+1.05);merlons(A,dd,n2,w+.6,1.1,H+1.05,C.merlon)});obox('rubble',o,d,nn,-h,h,-h,h,H-.4,H+.02);if(C.roof==='chhatri'&&roofOK)towerRoof('chhatri',x,z,h*.8,H+1.05,8)}
  else if(C.roof==='hip'||C.roof==='hip2'){obox('wall',o,d,nn,-h-.4,h+.4,-h-.4,h+.4,H,H+1);hip(o,d,nn,w+1.2,w+1.2,H+1,h*1.1,1);if(C.roof==='hip2'){obox('wall',o,d,nn,-h*.6,h*.6,-h*.6,h*.6,H+h*.6,H+h*1.6);hip(o,d,nn,w*.8,w*.8,H+h*1.6,h*.8,.8)}}
  else{obox('wall',o,d,nn,-h-.5,h+.5,-h-.5,h+.5,H,H+.9);const top=[x,H+.9+w*1.15*(C.roof==='spire'?2:1)*SPIRE,z],b=h+.95,c=(s,tt)=>PP(o,d,nn,s,tt,H+.9);[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(([a1,b1,a2,b2])=>poly('roof',[c(a1*b,b1*b),c(a2*b,b2*b),top]))}})}
const SPIRE_ON=()=>SPIRE!==1;

// ---- 門(文化ごと) ----
function gate(D,g,base,big){const[x,z]=g.pos;cnt('gate_'+g.kind);
 if(g.kind==='water'){at(base,()=>sluice([x,z],g.dir,g.out,g.w,g.h));return}
 const W=big?9:Math.max(5,g.w),Dp=big?11:g.w<5?4:7,aw=g.w<5?2.4:4.2,sp=g.w<5?2:3.6,H=g.w<5?Math.max(4,g.h-3):g.h;
 const roofLib=C.lib&&!SPIRE_ON()?USERROOF:'flat';setROOF(roofLib);
 at(base,()=>{gateBlock(x,z,g.dir,g.out,W,Dp,H,aw,sp,big||g.big?{twin:{r:4.5,H:H+2}}:{});
  if(g.w>=5){if(C.wallKind==='dobei'||C.gateTop==='pavilion'||C.gateTop==='pavilion2'||g.big&&C.roof==='hip'){const o=[x,z];obox('wall',o,g.dir,g.out,-W*.42,W*.42,-Dp*.4,Dp*.4,H+1,H+4.5);hip(o,g.dir,g.out,W*.95,Dp*.95,H+4.5,Dp*.45,1.2);
    if(C.gateTop==='pavilion2'){obox('wall',o,g.dir,g.out,-W*.3,W*.3,-Dp*.28,Dp*.28,H+5.5,H+8.5);hip(o,g.dir,g.out,W*.7,Dp*.7,H+8.5,Dp*.35,1)}}
   else if(C.roof==='chhatri'){const p=PP([x,z],g.dir,g.out,0,0,0);towerRoof('chhatri',p[0],p[2],2.2,H+2,8)}}});
 setROOF(USERROOF);
 if(g.forecourt)fore(D,g,base)}
// 門の前の囲い(文化ごと)
function fore(D,g,base){const[x,z]=g.pos,o=[x+g.out[0]*5.5,z+g.out[1]*5.5],c=(s,t)=>[o[0]+g.dir[0]*s+g.out[0]*t,o[1]+g.dir[1]*s+g.out[1]*t],nd=[-g.dir[0],-g.dir[1]],no=[-g.out[0],-g.out[1]];
 const k=C.fore;cnt('fore_'+k);setROOF(C.lib?USERROOF:'flat');
 at(base,()=>{if(k==='masu'||k==='wengcheng'){const s=k==='masu'?11:16,e=k==='masu'?20:28;sWall(c(-s,0),c(-s,e),2.4,8,nd);sWall(c(s,e),c(s,0),2.4,8,g.dir);sWall(c(-s,e),c(s-2,e),2.4,8,g.out);
   const gp=c(s,e*.55);gateBlock(gp[0],gp[1],g.out,g.dir,8,4,8,3.6,3)}
  else if(k==='ongseong'){const R=14,K=8;let prev=null;for(let i=0;i<=K;i++){const a=PI*i/K;if(i===K)break;const p=c(R*Math.cos(a+.25),R*Math.sin(a+.25)+1),q=c(R*Math.cos(PI*(i+1)/K+.25),R*Math.sin(PI*(i+1)/K+.25)+1);if(i<K-1){const m=[(p[0]+q[0])/2-o[0],(p[1]+q[1])/2-o[1]];sWall(p,q,2.4,7,nrm(m))}prev=q}void prev}
  else if(k==='bent'){sWall(c(-7,0),c(-7,16),2.4,8,nd);sWall(c(-7,16),c(9,16),2.4,8,g.out);const gp=c(7,8);gateBlock(gp[0],gp[1],g.out,g.dir,8,4,8,3.6,3)}
  else{const e=13;sWall(c(-6,0),c(-6,e),2,6,nd);sWall(c(6,0),c(6,e),2,6,g.dir);gateBlock(...c(0,e+1.5),g.dir,g.out,8,4,8,3.6,3)}});setROOF(USERROOF);void no}
// 水門: アーチの並ぶ石の橋と上の楼
function sluice(o,d,n,W,H){const k=7,L=W,c=(s,t,y)=>PP(o,d,n,s,t,y);obox('wall',o,d,n,-L/2,L/2,-5,5,H*.45,H*.75);for(let i=0;i<=k;i++){const s=-L/2+L*i/k;obox('wall',o,d,n,s-1,s+1,-5,5,-2,H*.45)}
 for(let i=0;i<k;i++){const s=-L/2+L*(i+.5)/k;archWin(o,d,n,s,5,-1.5,L/k-2.2,H*.45+1.2);archWin(o,[-d[0],-d[1]],[-n[0],-n[1]],-s,5,-1.5,L/k-2.2,H*.45+1.2)}
 obox('wall',o,d,n,-L/2,L/2,4.4,5,H*.75,H*.75+1.2);obox('wall',o,d,n,-L*.3,L*.3,-3,3,H*.75,H*.75+3.5);hip(o,d,n,L*.65,7.5,H*.75+3.5,2.8,1);void c}

// ---- 建物 ----
function body(o,d,n,L,W,H){// 文化ごとの屋根の建物
 obox('wall',o,d,n,-L/2,L/2,-W/2,W/2,0,H);if(RUIN){for(let s=-L/2+1;s<L/2-1;s+=3)archWin(o,d,n,s,W/2,H*.3,1.2,H*.45);return}
 const b=C.body;if(b==='flat'){obox('wall',o,d,n,-L/2,L/2,-W/2,-W/2+.4,H,H+1);obox('wall',o,d,n,-L/2,L/2,W/2-.4,W/2,H,H+1);obox('wall',o,d,n,-L/2,-L/2+.4,-W/2,W/2,H,H+1);obox('wall',o,d,n,L/2-.4,L/2,-W/2,W/2,H,H+1);obox('rubble',o,d,n,-L/2,L/2,-W/2,W/2,H-.3,H+.05)}
 else if(b==='hip')hip(o,d,n,L+.4,W+.4,H,W*.45,1.2);else gable(o,d,n,L,W,H,W*(b==='gableSteep'?1.1:.6));
 for(let s=-L/2+2.5;s<L/2-1.5;s+=4){archWin(o,d,n,s,W/2,H*.3,1.1,H*.45);archWin(o,[-d[0],-d[1]],[-n[0],-n[1]],-s,W/2,H*.3,1.1,H*.45)}}
function building(b,base){const[x,z]=b.pos,d=b.dir,n=perp(d),o=[x,z],rot=angOf(d),L=b.w,W=b.d,H=b.ruin?b.h*.6:b.h;cnt(b.kind);
 const libOK=C.lib&&!b.ruin&&!SPIRE_ON();
 at(base,()=>{switch(b.kind){
  case'keep':if(libOK)keep(x,z,L,W,H,rot);else{obox('rubble',o,d,n,-L/2-.9,L/2+.9,-W/2-.9,W/2+.9,0,2.8);obox('wall',o,d,n,-L/2,L/2,-W/2,W/2,2.8,H);for(const s of[-L/4,L/4])for(const y of[H*.3,H*.6]){archWin(o,d,n,s,W/2,y,1.2,2.6);archWin(o,[-d[0],-d[1]],[-n[0],-n[1]],-s,W/2,y,1.2,2.6)}
    if(!b.ruin){if(C.roof==='flat'||C.roof==='chhatri'||C.roof==='dome'){[[d,n,L,W],[n,[-d[0],-d[1]],W,L],[[-d[0],-d[1]],[-n[0],-n[1]],L,W],[[-n[0],-n[1]],d,W,L]].forEach(([dd,nn,LL,WW])=>{const p=PP(o,dd,nn,-LL/2,WW/2,0),A=[p[0],p[2]];obox('wall',A,dd,nn,0,LL,-.55,0,H,H+1.05);merlons(A,dd,nn,LL,1.1,H+1.05,C.merlon)})}
     else if(C.roof==='hip'||C.roof==='hip2')hip(o,d,n,L+1,W+1,H,W*.5,1.2);else{const top=[x,H+Math.min(L,W)*.7*SPIRE,z],c=(s,t)=>PP(o,d,n,s,t,H);[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(([a1,b1,a2,b2])=>poly('roof',[c(a1*L/2,b1*W/2),c(a2*L/2,b2*W/2),top]))}
     for(const[a,bb]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=PP(o,d,n,a*(L/2-1.6),bb*(W/2-1.6),0);tower({pos:[p[0],p[2]],shape:'round',r:2,h:H+5},0,d,n,1)}}}break;
  case'hall':case'range':if(libOK&&C.body==='gable')hall(x,z,L,W,H,rot);else body(o,d,n,L,W,H);break;
  case'residence':if(libOK)residence(o,d,n,L,W,H,b.floors||2);else body(o,d,n,L,W,H);break;
  case'chapel':if(libOK)chapel(o,d,n,L,W,H);else if(C.dome||C.body==='flat'){body(o,d,n,L,W,H*.7);if(!b.ruin){dome('roof',x,z,Math.min(L,W)*.42,H*.7,Math.min(L,W)*.4,12);cone('gold',x,z,.15,H*.7+Math.min(L,W)*.4,1.4,5)}}else{body(o,d,n,L,W,H);if(!b.ruin){const p=PP(o,d,n,-L/2+3,0,0);tower({pos:[p[0],p[2]],shape:'square',r:2.4,h:H+W*.9},0,d,n,1)}}break;
  case'mainTower':if(b.minaret){ring('wall',x,z,W/2,W/2*.8,0,H,8);ring('wall',x,z,W/2+.4,W/2+.4,H*.8,H*.85,8);if(!b.ruin){ring('wall',x,z,W/2*.6,W/2*.6,H,H+3,8);cone('roof',x,z,W/2*.7,H+3,3,8)}}
   else if(libOK)mainTower(o,d,n,L,W,H);else{obox('wall',o,d,n,-L/2,L/2,-W/2,W/2,0,H);for(let y=5;y<H-3;y+=5)for(const s of[-L/4,L/4]){archWin(o,d,n,s,W/2,y,.8,2);archWin(o,[-d[0],-d[1]],[-n[0],-n[1]],-s,W/2,y,.8,2)}
    if(!b.ruin)tower({pos:[x,z],shape:'square',r:Math.min(L,W)/1.6+.3,h:0.01},H,d,n,1),void 0;if(!b.ruin){if(C.roof==='flat'||C.roof==='chhatri'){obox('wall',o,d,n,-L/2-.3,L/2+.3,-W/2-.3,W/2+.3,H,H+1);merlons(PP(o,d,n,-L/2-.3,W/2+.3,0).filter((_,i)=>i!==1),d,n,L+.6,1.1,H+1,C.merlon);if(C.roof==='chhatri')towerRoof('chhatri',x,z,Math.min(L,W)*.35,H+1,8)}
     else if(C.roof==='hip'||C.roof==='hip2')hip(o,d,n,L+1,W+1,H,W*.6,1);else{const top=[x,H+Math.min(L,W)*1.3*SPIRE,z],c=(s,t)=>PP(o,d,n,s,t,H);[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(([a1,b1,a2,b2])=>poly('roof',[c(a1*(L/2+.6),b1*(W/2+.6)),c(a2*(L/2+.6),b2*(W/2+.6)),top]))}}}break;
  case'well':if(!b.inTower)well(x,z);break;
  case'tenshu':{const bs=b.base||12,k=b.small?3:Math.min(5,b.floors||5),th=(H-bs)/k;poly('rubble',[...[[1,1],[-1,1],[-1,-1],[1,-1]]].map(([a,c])=>PP(o,d,n,a*(L/2+bs*.3),c*(W/2+bs*.3),0)));
   skirt(o,d,n,L+bs*.6,W+bs*.6,L,W,0,bs,'rubble');for(let i=0;i<k;i++){const s=1-.13*i,y=bs+th*i,LL=L*s,WW=W*s;obox('wall',o,d,n,-LL/2,LL/2,-WW/2,WW/2,y,y+th*.82);
    for(let q=-LL/2+1.6;q<LL/2-1;q+=2.4){archWin(o,d,n,q,WW/2,y+th*.35,.8,1,'dark');archWin(o,[-d[0],-d[1]],[-n[0],-n[1]],-q,WW/2,y+th*.35,.8,1,'dark')}
    if(b.ruin&&i===k-1)break;if(i<k-1)skirt(o,d,n,LL+3,WW+3,LL*.86,WW*.86,y+th*.82,y+th*1.05);else hip(o,d,n,LL+1.5,WW+1.5,y+th*.82,WW*.55,1.4);
    if(i%2===1){const p=PP(o,n,[-d[0],-d[1]],0,WW/2+1,0);gable([p[0],p[2]],n,[-d[0],-d[1]],WW*.45,2.6,y+th*.85,1.6,.4)}}break}
  case'pavilion':{const fl=Math.max(1,b.floors||1),pc=b.ruin?0:1;obox('rubble',o,d,n,-L/2,L/2,-W/2,W/2,0,1.2);const ph=Math.min(4.5,H/(fl+.5));for(const[a,c]of[[1,1],[-1,1],[-1,-1],[1,-1],[0,1],[0,-1]])obox('wood',o,d,n,a*(L/2-.6)-.3,a*(L/2-.6)+.3,c*(W/2-.6)-.3,c*(W/2-.6)+.3,1.2,1.2+ph);
   if(pc){hip(o,d,n,L+1,W+1,1.2+ph,W*.38,1.4);if(fl>1){obox('wall',o,d,n,-L*.32,L*.32,-W*.32,W*.32,1.2+ph+W*.2,1.2+ph*2);hip(o,d,n,L*.75,W*.75,1.2+ph*2,W*.32,1.2)}}break}
  case'court':{const t=4;for(const[s,tt,LL,WW]of[[0,W/2-t/2,L,t],[0,-W/2+t/2,L,t],[L/2-t/2,0,t,W-2*t],[-L/2+t/2,0,t,W-2*t]]){const p=PP(o,d,n,s,tt,0);body([p[0],p[2]],LL>WW?d:n,LL>WW?n:[-d[0],-d[1]],Math.max(LL,WW),Math.min(LL,WW),H)}
   if(b.pool){const[pl,pw]=b.pool,c=(s,tt)=>PP(o,d,n,s,tt,.15);poly('water',[c(-pl/2,-pw/2),c(pl/2,-pw/2),c(pl/2,pw/2),c(-pl/2,pw/2)]);obox('rubble',o,d,n,-pl/2-.5,pl/2+.5,-pw/2-.5,pw/2+.5,0,.1)}
   const c=(s,tt)=>PP(o,d,n,s,tt,.06);poly('cobble',[c(-L/2+t,-W/2+t),c(L/2-t,-W/2+t),c(L/2-t,W/2-t),c(-L/2+t,W/2-t)]);break}
  case'domeHall':{obox('wall',o,d,n,-L/2,L/2,-W/2,W/2,0,H*.6);ring('wall',x,z,Math.min(L,W)*.42,Math.min(L,W)*.42,H*.6,H*.72,12);if(!b.ruin){dome('roof',x,z,Math.min(L,W)*.44,H*.72,Math.min(L,W)*.42,12);cone('gold',x,z,.15,H*.72+Math.min(L,W)*.42,1.4,5)}
   for(const s of[-L/4,0,L/4]){archWin(o,d,n,s,W/2,1,1.4,H*.35);archWin(o,[-d[0],-d[1]],[-n[0],-n[1]],-s,W/2,1,1.4,H*.35)}break}
  case'bellTower':{const hb=H*.42;obox('rubble',o,d,n,-L/2,L/2,-W/2,W/2,0,hb);for(const[dd,nn,LL]of[[d,n,W],[n,[-d[0],-d[1]],L],[[-d[0],-d[1]],[-n[0],-n[1]],W],[[-n[0],-n[1]],d,L]])archWin(o,dd,nn,0,LL/2,0,6,9);
   obox('wall',o,d,n,-L/2,L/2,-W/2,-W/2+.5,hb,hb+1.2);obox('wall',o,d,n,-L/2,L/2,W/2-.5,W/2,hb,hb+1.2);obox('wall',o,d,n,-L*.36,L*.36,-W*.33,W*.33,hb,hb+(H-hb)*.45);hip(o,d,n,L*.86,W*.8,hb+(H-hb)*.45,(H-hb)*.18,1.6);
   obox('wall',o,d,n,-L*.28,L*.28,-W*.25,W*.25,hb+(H-hb)*.55,hb+(H-hb)*.8);hip(o,d,n,L*.72,W*.65,hb+(H-hb)*.8,(H-hb)*.2,1.4);break}
  case'bigTower':{const r=L/2,n2=16,top=H;ring('rubble',x,z,r+1.5,r+.3,0,4,n2);ring('wall',x,z,r+.3,r,4,top,n2);for(let y=8;y<top-6;y+=7)for(let i=0;i<6;i++){const a=TAU*i/6+y*.3,nn=dv(a);archWin([x,z],perp(nn),nn,0,r*.99,y,.9,2.2)}
   for(const y of[top*.5,top*.8])if(y>10){annulus('wall',x,z,r,r+1.6,y,n2);ring('wall',x,z,r+1.6,r+1.6,y,y+1,n2)}if(b.ruin)break;annulus('wall',x,z,r-.05,r+.6,top,n2);ring('wall',x,z,r+.6,r+.6,top,top+1.2,n2);
   const rk=C.roof==='flat'||C.roof==='chhatri'?'dome':C.roof==='hip'||C.roof==='hip2'?'cone':C.roof;towerRoof(rk==='cone'?'spire':rk,x,z,r,top+1.2,n2);
   for(let i=0;i<4;i++){const a=TAU*i/4+.4,p=[x+Math.cos(a)*(r+.6),z+Math.sin(a)*(r+.6)];ring('wall',p[0],p[1],1.4,1.4,top*.8-4,top+4,8);towerRoof(rk==='dome'?'dome':'cone',p[0],p[1],1.4,top+4,8)}break}
  case'temple':{obox('rubble',o,d,n,-L/2-1,L/2+1,-W/2-1,W/2+1,0,1.5);obox('wall',o,d,n,-L/2,L/2,-W/2,W/2,1.5,H*.6);if(!b.ruin){cone('roof',x,z,Math.min(L,W)*.45,H*.6,H*.7,8,PI/8);for(const[a,c]of[[1,1],[-1,1],[-1,-1],[1,-1]]){const p=PP(o,d,n,a*(L/2-1),c*(W/2-1),0);towerRoof('chhatri',p[0],p[2],1.2,H*.6,6)}}break}
  case'gatekeep':gateBlock(x,z,d,n,L,W,H,4.2,3.6,{});if(!b.ruin){const p=PP(o,d,n,0,0,0);if(C.roof==='chhatri')towerRoof('chhatri',p[0],p[2],2.4,H+2,8)}break;
  case'pol':gateBlock(x,z,n,d,L,W,H,4,3.4,{});if(!b.ruin)towerRoof('chhatri',x,z,2,H+2,8);break;
  case'hut':obox('wood',o,d,n,-L/2,L/2,-W/2,W/2,0,H*.6);if(!b.ruin)cone('leaf',x,z,Math.max(L,W)*.7,H*.6,H*.6,7);archWin(o,d,n,0,W/2,0,1,1.8);break;
  default:body(o,d,n,L,W,H)}})}

// ---- 異世界の部品 ----
function islandRock(P,y,depth,seed){cnt('island');const c=centroid(P),K=P.length,mid=P.map((p,i)=>{const j=.55+.18*Math.sin(i*2.3+seed);return[c[0]+(p[0]-c[0])*j,c[1]+(p[1]-c[1])*j]}),tip=[c[0],y-depth,c[1]];
 poly('earth',P.map(p=>[p[0],y-.05,p[1]]).reverse());
 for(let i=0;i<K;i++){const a=P[i],b=P[(i+1)%K],m0=mid[i],m1=mid[(i+1)%K],ym=y-depth*(.4+.1*Math.sin(i+seed));poly('rock',[[a[0],y,a[1]],[b[0],y,b[1]],[m1[0],ym,m1[1]],[m0[0],ym,m0[1]]]);poly('rock',[[m0[0],ym,m0[1]],[m1[0],ym,m1[1]],tip])}}
function waterfall(a,dir,top,bottom,w){cnt('waterfall');const n=perp(dir),c=(t,y,o=0)=>[a[0]+n[0]*t+dir[0]*o,y,a[1]+n[1]*t+dir[1]*o];const s=Math.max(4,(top-bottom));
 poly('water',[c(-w/2,top),c(w/2,top),c(w/2,top-s*.5,2),c(-w/2,top-s*.5,2)]);poly('water',[c(-w/2,top-s*.5,2),c(w/2,top-s*.5,2),c(w*.7,bottom,4),c(-w*.7,bottom,4)])}
function trunk(x,z,r,h,y,seed){cnt('giantTree');ring('bark',x,z,r*1.7,r,0+y,y+6,12);ring('bark',x,z,r,r*.75,y+6,y+h*.6,12);ring('bark',x,z,r*.75,r*.45,y+h*.6,y+h*.85,10);
 for(let i=0;i<7;i++){const a=TAU*i/7+seed%7,d=dv(a);obox('bark',[x+d[0]*r,z+d[1]*r],d,perp(d),0,r*1.6,-1.2,1.2,y-1,y+2.5)}
 const K=9;for(let i=0;i<K;i++){const a=TAU*i/K+seed%5,dd=dv(a),hh=y+h*(.62+.3*((i*37+seed)%7)/7),rr=r*(1.8+((i*13)%5)*.5);obox('bark',[x,z],dd,perp(dd),0,rr,-.9,.9,hh-1,hh+.6);gem('leaf',x+dd[0]*rr,hh+3,z+dd[1]*rr,r*1.5,r*1.1,7,i)}
 gem('leaf',x,y+h,z,r*2.4,r*1.8,8)}
function smallTree(x,y,z,h,seed){cnt('tree');ring('bark',x,z,.4,.25,y,y+h*.5,5);gem('leaf',x,y+h*.62,z,h*.32,h*.42,6,seed%3)}
function spiralStair(x,z,r,y0,y1){cnt('spiral');const k=Math.ceil((y1-y0)/.6);for(let i=0;i<k;i+=2){const a=i*.16,d=dv(a),y=y0+(y1-y0)*i/k;obox('wood',[x+d[0]*r,z+d[1]*r],perp(d),d,-1,1,-.2,1.8,y-.25,y)}}
function deck(P,y,trunkR){cnt('deck');const c=centroid(P);if(trunkR){for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ia=[c[0]+(a[0]-c[0])*(trunkR/len([a[0]-c[0],a[1]-c[1]])),c[1]+(a[1]-c[1])*(trunkR/len([a[0]-c[0],a[1]-c[1]]))],ib=[c[0]+(b[0]-c[0])*(trunkR/len([b[0]-c[0],b[1]-c[1]])),c[1]+(b[1]-c[1])*(trunkR/len([b[0]-c[0],b[1]-c[1]]))];
   poly('wood',[[ia[0],y,ia[1]],[a[0],y,a[1]],[b[0],y,b[1]],[ib[0],y,ib[1]]]);poly('wood',[[a[0],y-.5,a[1]],[ia[0],y-.5,ia[1]],[ib[0],y-.5,ib[1]],[b[0],y-.5,b[1]]]);poly('wood',[[a[0],y,a[1]],[a[0],y-.5,a[1]],[b[0],y-.5,b[1]],[b[0],y,b[1]]])}
  for(let i=0;i<P.length;i+=2){const a=P[i],d=nrm([a[0]-c[0],a[1]-c[1]]);obox('wood',[c[0]+d[0]*trunkR,c[1]+d[1]*trunkR],d,perp(d),0,len([a[0]-c[0],a[1]-c[1]])-trunkR,-.3,.3,y-4,y-.5)}}
 else{poly('rubble',P.map(p=>[p[0],y,p[1]]).reverse());for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];poly('rubble',[[a[0],y,a[1]],[a[0],y-1.5,a[1]],[b[0],y-1.5,b[1]],[b[0],y,b[1]]]);const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],d=nrm([m[0]-c[0],m[1]-c[1]]);obox('rubble',m,perp(d),d,-.5,.5,-6,0,y-7,y-1.5)}}}
function creature(f,base){cnt('creature');const[x,z]=f.pos,d=f.dir,n=perp(d),h=f.h,m=C.merlon==='spike'?'dark':'wall',o=[x,z],k=(f.seed%3);
 at(base,()=>{if(f.on==='ground')obox('rubble',o,d,n,-h*.35,h*.35,-h*.25,h*.25,0,h*.25);const y=f.on==='ground'?h*.25:0;
  obox(m,o,d,n,-h*.25,h*.2,-h*.12,h*.12,y,y+h*.38);obox(m,o,d,n,h*.12,h*.32,-h*.09,h*.09,y+h*.3,y+h*.52);
  for(const sg of[-1,1]){const c=(s,t,yy)=>PP(o,d,n,s,t,yy);poly(m,[c(-h*.1,sg*h*.1,y+h*.32),c(h*.05,sg*h*.12,y+h*.36),c(-h*(.25+.1*k),sg*h*(.6+.1*k),y+h*.8)]);const hp=c(h*.25,sg*h*.06,0);cone(m,hp[0],hp[2],h*.035,y+h*.52,h*.18,4)}
  const c=(s,t,yy)=>PP(o,d,n,s,t,yy);poly(m,[c(-h*.25,-h*.05,y+h*.1),c(-h*.25,h*.05,y+h*.1),c(-h*.55,0,y+h*(.02+.1*k))]);for(const sg of[-1,1]){const p=c(h*.15,sg*h*.09,0),q=c(-h*.15,sg*h*.09,0);obox(m,[p[0],p[2]],d,n,-h*.04,h*.04,-h*.04,h*.04,y-h*.0,y+h*.05);obox(m,[q[0],q[2]],d,n,-h*.04,h*.04,-h*.04,h*.04,y,y+h*.05)}})}
function vine(w,s,L,y){cnt('vine');const d=nrm([w.b[0]-w.a[0],w.b[1]-w.a[1]]),W=len([w.b[0]-w.a[0],w.b[1]-w.a[1]]),p=[w.a[0]+d[0]*W*s+w.out[0]*(w.t/2+.05),w.a[1]+d[1]*W*s+w.out[1]*(w.t/2+.05)],n=perp(d);
 const top=y+w.h*(w.ruin||1);for(const o of[-.6,.6]){const q=[p[0]+d[0]*o*2.4,p[1]+d[1]*o*2.4];poly('leaf',[[q[0]-d[0]*1.8,top+.6,q[1]-d[1]*1.8],[q[0]+d[0]*1.8,top+.6,q[1]+d[1]*1.8],[q[0]+d[0]*1.1+n[0]*.2,top-L,q[1]+d[1]*1.1+n[1]*.2],[q[0]-d[0]*1.4+n[0]*.2,top-L*.75,q[1]-d[1]*1.4+n[1]*.2]]);gem('leaf',q[0],top+.4,q[1],1.6,1.1,5,o)}}
function chain(a,b,ya,yb){cnt('chain');const L=len([b[0]-a[0],b[1]-a[1]]),k=Math.ceil(L/3),d=nrm([b[0]-a[0],b[1]-a[1]]),n=perp(d);for(let i=0;i<k;i++){const t=(i+.5)/k,y=ya+(yb-ya)*t-L*.12*4*t*(1-t),p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];obox('iron',p,d,n,-1.2,1.2,-.25,.25,y-.25,y+.25)}}
function skybridge(a,b,ha,hb){cnt('skybridge');const L=len([b[0]-a[0],b[1]-a[1]])||1,d=nrm([b[0]-a[0],b[1]-a[1]]),n=perp(d),c=(s,t,y)=>PP(a,d,n,s,t,y),y=(s)=>ha+(hb-ha)*s/L;
 const K=Math.max(2,Math.ceil(L/10));for(let i=0;i<K;i++){const s0=L*i/K,s1=L*(i+1)/K;poly('cobble',[c(s0,-1.8,y(s0)),c(s1,-1.8,y(s1)),c(s1,1.8,y(s1)),c(s0,1.8,y(s0))]);
  for(const t of[-1.8,1.8]){poly('wall',[c(s0,t,y(s0)-1.2),c(s1,t,y(s1)-1.2),c(s1,t,y(s1)+1.1),c(s0,t,y(s0)+1.1)])}poly('wall',[c(s0,-1.8,y(s0)-1.2),c(s1,-1.8,y(s1)-1.2),c(s1,1.8,y(s1)-1.2),c(s0,1.8,y(s0)-1.2)]);
  const sm=(s0+s1)/2;poly('wall',[c(s0,-1.8,y(s0)-1.2),c(s1,-1.8,y(s1)-1.2),c(sm,-1.8,y(sm)-1.2-L/K*.35)]);poly('wall',[c(s1,1.8,y(s1)-1.2),c(s0,1.8,y(s0)-1.2),c(sm,1.8,y(sm)-1.2-L/K*.35)])}}
function branchBridge(a,b,ha,hb){cnt('branch');const L=len([b[0]-a[0],b[1]-a[1]])||1,d=nrm([b[0]-a[0],b[1]-a[1]]),n=perp(d),K=Math.max(2,Math.ceil(L/6));for(let i=0;i<K;i++){const t0=i/K,t1=(i+1)/K,y0=ha+(hb-ha)*t0+Math.sin(PI*t0)*L*.06,y1=ha+(hb-ha)*t1+Math.sin(PI*t1)*L*.06,c=(t,tt,y)=>PP(a,d,n,L*t,tt,y);
 poly('bark',[c(t0,-1.2,y0),c(t1,-1.2,y1),c(t1,1.2,y1),c(t0,1.2,y0)]);poly('bark',[c(t0,-1.2,y0-1),c(t1,-1.2,y1-1),c(t1,-1.2,y1),c(t0,-1.2,y0)]);poly('bark',[c(t0,1.2,y0),c(t1,1.2,y1),c(t1,1.2,y1-1),c(t0,1.2,y0-1)]);for(const tt of[-1.1,1.1])poly('wood',[c(t0,tt,y0+1),c(t1,tt,y1+1),c(t1,tt,y1+1.1),c(t0,tt,y0+1.1)])}}
function archBridge(a,b,ha,hb,gr){cnt('archbridge');const L=len([b[0]-a[0],b[1]-a[1]])||1,d=nrm([b[0]-a[0],b[1]-a[1]]),n=perp(d),c=(s,t,y)=>PP(a,d,n,s,t,y),K=Math.max(2,Math.round(L/9));
 for(let i=0;i<K;i++){const s0=L*i/K,s1=L*(i+1)/K,y0=ha+(hb-ha)*i/K,y1=ha+(hb-ha)*(i+1)/K;poly('cobble',[c(s0,-2.4,y0),c(s1,-2.4,y1),c(s1,2.4,y1),c(s0,2.4,y0)]);for(const t of[-2.4,2.4])poly('wall',[c(s0,t,y0-2),c(s1,t,y1-2),c(s1,t,y1+1),c(s0,t,y0+1)]);
  const p=c(s1,0,0),g=gr(p[0],p[2]);if(i<K-1&&y1-g>1)obox('wall',[p[0],p[2]],d,n,-1.2,1.2,-2.4,2.4,g-.5,y1-2)}}
function wallStair(a,b,ha,hb){cnt('wallstair');stairs(a,b,ha,hb,ha-.2)}
function elevator(x,z,y0,y1){cnt('elevator');const o=[x,z],d=[1,0],n=[0,1];for(const[a,b]of[[1,1],[-1,1],[-1,-1],[1,-1]])obox('wood',o,d,n,a*2-.25,a*2+.25,b*2-.25,b*2+.25,y0,y1+4);obox('wood',o,d,n,-2.5,2.5,-2.5,2.5,y1+4,y1+4.6);obox('wood',o,d,n,-1.7,1.7,-1.7,1.7,(y0+y1)*.5,(y0+y1)*.5+2.6);ring('iron',x,z,.08,.08,(y0+y1)*.5+2.6,y1+4,4)}
function carved(a,b,y0,y1){cnt('carved');const L=len([b[0]-a[0],b[1]-a[1]])||1,d=nrm([b[0]-a[0],b[1]-a[1]]),nn=perp(d),n=[nn[0],nn[1]];const z0=a;
 obox('wall',z0,d,n,0,L,-.5,1,y0,y0+2);obox('wall',z0,d,n,0,L,-.5,1.4,y1-2,y1);for(let s=4;s<L-2;s+=7){obox('wall',z0,d,n,s-1,s+1,-.5,1.6,y0+2,y1-2);archWin(z0,d,n,s+3.5,1,y0+3,3.4,(y1-y0)*.55)}
 const m=PP(z0,d,n,L/2,0,0);poly('wall',[PP(z0,d,n,L*.3,1.4,y1),PP(z0,d,n,L*.7,1.4,y1),[m[0]+n[0]*1.4,y1+(y1-y0)*.35,m[2]+n[1]*1.4]])}
function barrierDome(c,r,h){cnt('dome');dome('glow',c[0],c[1],r,0,h,28,6)}

// ---- 地面の高さ(城の床・堀・首の堀・斜面・土塁を入れたもの) ----
function makeGround(D,T){const lifted=D.lift>0;
 const raw=(x,z)=>{let h=hAt(T,x,z);for(const w of D.works){
   if(w.kind==='moat'&&pointIn(w.outer,x,z)&&!pointIn(w.inner,x,z))return -w.depth+(w.lava?Math.max(0,h-6)*0:0);
   if(w.kind==='channel'&&segD([x,z],w.a,w.b)<w.w/2)return -w.depth;
   if(w.kind==='neckDitch'){const d=segD([x,z],w.a,w.b);if(d<w.w/2)h-=w.depth*(1-(d/(w.w/2))**2)}
   if(w.kind==='ravelin'&&pointIn(w.poly,x,z))h+=w.h;
   if(w.kind==='glacis'&&pointIn(w.base,x,z)&&!pointIn(w.top,x,z)){const c=centroid(w.top),a=Math.atan2(z-c[1],x-c[0]),rt=edgeR(w.top,c,a),rb=edgeR(w.base,c,a),r=Math.hypot(x-c[0],z-c[1]),t=Math.max(0,Math.min(1,(rb-r)/Math.max(1,rb-rt)));h=Math.max(h,3+(w.h-3)*t)}}
  const cw=D.works.find(w=>w.kind==='covertway');if(cw&&pointIn(cw.poly,x,z)){const mo=D.works.find(w=>w.kind==='moat');if(mo&&!pointIn(mo.outer,x,z))h+=cw.h}
  return h};
 const edgeR=(P,c,a)=>{const d=[Math.cos(a),Math.sin(a)];let best=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],e=[q[0]-p[0],q[1]-p[1]],den=d[0]*e[1]-d[1]*e[0];if(Math.abs(den)<1e-9)continue;const t=((p[0]-c[0])*e[1]-(p[1]-c[1])*e[0])/den,u=((p[0]-c[0])*d[1]-(p[1]-c[1])*d[0])/den;if(t>0&&u>=0&&u<=1)best=Math.max(best,t)}return best};
 const ground=D.wards.filter(w=>!w.air);
 const gy=(x,z)=>{let f=null;for(const wd of ground)if(pointIn(wd.poly,x,z))f=f==null?wd.floor:Math.max(f,wd.floor);return f==null?raw(x,z):f};
 // 浮かせた城(柱「浮島」): 床どうしの差だけを見る
 const base=lifted?Math.min(...D.wards.map(w=>w.floor)):0;
 const rawL=lifted?(x,z)=>{let f=null;for(const wd of D.wards)if(pointIn(wd.poly,x,z))f=f==null?wd.floor:Math.min(f,wd.floor);return f==null?base:f}:raw;
 return{raw,gy,rawL,edgeR}}

// ---- 設計図から組む ----
export function buildFromDesign2(D,T,opt={}){reset();USERROOF=opt.roof||'flat';setROOF(USERROOF);C=CULTURES[D.culture||'eu'];SPIRE=D.mods&&D.mods.spire||1;RUIN=!!(D.modsOn&&D.modsOn.includes('ruin'));
 const wallLen=D.walls.reduce((a,w)=>a+len([w.b[0]-w.a[0],w.b[1]-w.a[1]]),0);LITE=wallLen>4000;
 const {raw,gy,rawL}=makeGround(D,T),R=D.lift>0?rawL:raw;
 const fOf=id=>{const w=D.wards.find(w=>w.id===id);return w?w.floor:null},air=id=>{const w=D.wards.find(w=>w.id===id);return!!(w&&w.air)};
 const minAround=(x,z,r)=>{let m=R(x,z);for(let i=0;i<8;i++){const a=i*PI/4;m=Math.min(m,R(x+Math.cos(a)*r,z+Math.sin(a)*r))}return m};
 const lodFar=opt.lodFar||(D.town&&D.town.lots.length>300?260:1e9),ctr=D.town?centroid(D.town.poly):D.center,farOf=(x,z)=>Math.hypot(x-ctr[0],z-ctr[1])>lodFar;
 // 空の床(島と棚)
 for(const wd of D.wards){if(wd.deck)deck(wd.poly,wd.floor,wd.trunk?wd.trunk+.2:0);else if(wd.air&&!wd.island)deck(wd.poly,wd.floor,0)}
 for(const f of D.features)if(f.kind==='island'){const y=f.y!=null?f.y:Math.min(...D.wards.map(w=>w.floor));islandRock(f.poly,y,f.depth,f.poly.length)}
 if(D.lift>0){const y=Math.min(...D.wards.map(w=>w.floor));for(const wd of D.wards)if(wd.floor>y+.3)poly('cobble',wd.poly.map(p=>[p[0],wd.floor+.03,p[1]]).reverse())}
 for(const wd of D.wards)if(wd.island&&!wd.deck)poly('cobble',wd.poly.map(p=>[p[0],wd.floor+.03,p[1]]).reverse());
 // 城壁
 for(const w of D.walls){if(w.gone){const fw=fOf(w.ward),L=len([w.b[0]-w.a[0],w.b[1]-w.a[1]]);if(L<1)continue;const d=nrm([w.b[0]-w.a[0],w.b[1]-w.a[1]]);cnt('rubblePile');at(fw!=null?fw:R(...w.a),()=>{for(let s=0;s<L;s+=3.5){const k=((s*13)|0)%4;obox('rubble',w.a,d,w.out,s,Math.min(L,s+2.6+k*.4),-w.t/2-1.2,w.t/2+1.2,0,.8+k*.45)}});continue}const L=len([w.b[0]-w.a[0],w.b[1]-w.a[1]]);if(L<1)continue;const d=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L];
  const A=[w.a[0]+d[0]*w.cutA,w.a[1]+d[1]*w.cutA],B=[w.b[0]-d[0]*w.cutB,w.b[1]-d[1]*w.cutB];if(len([B[0]-A[0],B[1]-A[1]])<.6)continue;
  const fw=fOf(w.ward),aw=air(w.ward);
  if(w.rail){at(fw,()=>rail(A,B,w.h));continue}
  const draw=(P,Q)=>w.rampart?rampart(P,Q,w.t,w.h,w.out):w.root?rootWall(P,Q,w.t,w.h,w.out):sWall(P,Q,w.t,w.h,w.out,w);
  if(fw!=null&&!(w.enc==='town'&&!D.wards.some(x=>x.id===w.ward))){if(!aw){let g=1e9;for(let t=0;t<=1;t+=.25){const x=A[0]+(B[0]-A[0])*t+w.out[0]*(w.t/2+1.5),z=A[1]+(B[1]-A[1])*t+w.out[1]*(w.t/2+1.5);g=Math.min(g,R(x,z))}
    if(fw-g>.4)plinth(A,B,w.out,w.t+1.8,g-.6,fw+.2)}at(fw,()=>draw(A,B))}
  else{const k=Math.max(1,Math.ceil(len([B[0]-A[0],B[1]-A[1]])/(LITE?40:12)));for(let i=0;i<k;i++){const P=[A[0]+(B[0]-A[0])*i/k,A[1]+(B[1]-A[1])*i/k],Q=[A[0]+(B[0]-A[0])*(i+1)/k,A[1]+(B[1]-A[1])*(i+1)/k];
   const y0=R(...P),y1=R(...Q),y=(y0+y1)/2,g=Math.min(y0,y1);if(y-g>.3)plinth(P,Q,w.out,w.t+1.4,g-.6,y);at(y,()=>draw(P,Q))}}}
 // 塔(郭の側に入口)
 const topWard=D.wards.length?D.wards.reduce((a,w)=>w.floor>a.floor?w:a).id:null;
 for(const t of D.towers){t.keepRoof=t.ward===topWard&&D.wards.length>1;const[x,z]=t.pos,fw=fOf(t.ward),base=fw!=null?fw:R(x,z),g=air(t.ward)?base:minAround(x,z,t.r+1.5);
  let wl=null,bd=1e9;for(const w of D.walls)if(w.enc===t.enc){const dd=segD(t.pos,w.a,w.b);if(dd<bd){bd=dd;wl=w}}
  const dv0=wl?[wl.b[0]-wl.a[0],wl.b[1]-wl.a[1]]:[1,0],d=nrm(dv0),out=wl?wl.out:[0,1];
  if(base-g>.4&&!t.hang)ring('rubble',x,z,t.r+1.3,t.r+1.3,g-.6,base,12);
  tower(t,base,d,out,wl?wl.t:1.8);
  if(t.door&&!LITE&&t.shape!=='chi'&&t.shape!=='open'){const nn=t.door,rr=t.shape==='square'?t.r*.8:t.shape==='yagura'?t.r*1.2*.85:t.r*(1+(C.taper||0));at(base,()=>archWin([x,z],perp(nn),nn,0,rr+.02,.05,1.3,2.4))}}
 // 門
 for(const g of D.gates){const fw=fOf(g.ward),base=fw!=null?fw:R(...g.pos),big=g.kind==='main'&&D.scale!=='small'&&g.w>=6;
  if(!air(g.ward)){const gm=minAround(...g.pos,g.w*.7);if(base-gm>.4)plinth([g.pos[0]-g.dir[0]*g.w*.7,g.pos[1]-g.dir[1]*g.w*.7],[g.pos[0]+g.dir[0]*g.w*.7,g.pos[1]+g.dir[1]*g.w*.7],g.out,big?13:9,gm-.6,base)}
  gate(D,g,base,big)}
 // 建物
 for(const b of D.buildings){const fw=fOf(b.ward),base=fw!=null?fw:R(...b.pos);building(b,base)}
 // つなぎ
 for(const l of D.links){if(l.ha==null)l.ha=R(...l.a);const lo=Math.min(l.ha,l.hb),g=Math.min(R(...l.a),R(...l.b),lo);
  switch(l.kind){case'stairs':stairs(l.a,l.b,l.ha,l.hb,g-.5);break;case'ramp':ramp(l.a,l.b,l.ha,l.hb,g-.5);break;
   case'bridge':bridge(l.a,l.b,l.ha,false);break;case'drawbridge':bridge(l.a,l.b,l.ha,true);break;case'covered':covered(l.a,l.b,l.ha,l.hb,R);break;
   case'archbridge':archBridge(l.a,l.b,l.ha,l.hb,R);break;case'skybridge':skybridge(l.a,l.b,l.ha,l.hb);break;case'branch':branchBridge(l.a,l.b,l.ha,l.hb);break;
   case'flight':stairs(l.a,l.b,l.ha,l.hb,Math.min(l.ha,l.hb)-1);break;case'wallstair':if(!LITE)wallStair(l.a,l.b,l.ha,l.hb);break}}
 // 地面の工事: 郭の縁の石垣
 for(const w of D.works)if(w.kind==='retaining'){const wd=D.wards.find(x=>x.id===w.ward);if(!wd)continue;const c=centroid(wd.poly),m=[(w.a[0]+w.b[0])/2-c[0],(w.a[1]+w.b[1])/2-c[1]],L=len([w.b[0]-w.a[0],w.b[1]-w.a[1]])||1;
  let n=[(w.b[1]-w.a[1])/L,-(w.b[0]-w.a[0])/L];if(n[0]*m[0]+n[1]*m[1]<0)n=[-n[0],-n[1]];const sh=(p,k)=>[p[0]+n[0]*k,p[1]+n[1]*k];plinth(sh(w.a,.8),sh(w.b,.8),n,1.6,wd.floor-w.h-1,wd.floor+.15)}
  else if(w.kind==='moat'&&w.lava){const c=centroid(w.outer);for(let i=0;i<w.outer.length;i++){const a=w.outer[i],b=w.outer[(i+1)%w.outer.length],ia=w.inner[i%w.inner.length],ib=w.inner[(i+1)%w.inner.length];poly('lava',[[a[0],-1.2,a[1]],[b[0],-1.2,b[1]],[ib[0],-1.2,ib[1]],[ia[0],-1.2,ia[1]]])}void c}
  else if(w.kind==='ravelin'){const c=centroid(w.poly),P=w.poly;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],m=[(a[0]+b[0])/2-c[0],(a[1]+b[1])/2-c[1]],L=len([b[0]-a[0],b[1]-a[1]]);let n=nrm([b[1]-a[1],-(b[0]-a[0])]);if(n[0]*m[0]+n[1]*m[1]<0)n=[-n[0],-n[1]];
    const y=raw(...c);at(y-.2,()=>obox('rubble',a,nrm([b[0]-a[0],b[1]-a[1]]),n,0,L,-.6,.6,-w.h,1.2))}}
 // 町: 道・広場・家・区画
 if(D.town){for(const s of D.town.streets){const L=len([s.b[0]-s.a[0],s.b[1]-s.a[1]]);if(L<1)continue;const d=[(s.b[0]-s.a[0])/L,(s.b[1]-s.a[1])/L],n=perp(d),k=Math.ceil(L/(LITE?30:8));
   for(let i=0;i<k;i++){const P=PP(s.a,d,n,L*i/k,0,0),Q=PP(s.a,d,n,L*(i+1)/k,0,0),y0=gy(P[0],P[2])+.12,y1=gy(Q[0],Q[2])+.12,c=(ss,t,y)=>PP(s.a,d,n,ss,t,y);
    poly('cobble',[c(L*i/k,-s.w/2,y0),c(L*(i+1)/k,-s.w/2,y1),c(L*(i+1)/k,s.w/2,y1),c(L*i/k,s.w/2,y0)])}}
  if(D.town.piazza){const c=centroid(D.town.piazza),y=gy(...c)+.15;poly('cobble',D.town.piazza.map(p=>[p[0],y,p[1]]).reverse());cnt('piazza')}
  const flat=C.body==='flat';
  D.town.lots.forEach((t,i)=>{const[x,z]=t.pos,f=t.face,d=[-f[1],f[0]],H=6+((i*37)%4),g=minAround(x,z,5),far=farOf(x,z);at(g-.3,()=>{if(flat){cnt(far?'houseFar':'house');obox('wall',[x,z],d,f,-t.w/2,t.w/2,-t.d/2,t.d/2,0,H+(raw(x,z)-g));if(!far){archWin([x,z],d,f,0,t.d/2,0,1.2,2.4);obox('wall',[x,z],d,f,-t.w/2,t.w/2,-t.d/2,-t.d/2+.3,H+(raw(x,z)-g),H+(raw(x,z)-g)+.8)}}
   else house([x,z],d,f,t.w,t.d,H+(raw(x,z)-g),far)})});
  // 区画(碁盤の目の町): 縁に長屋、真ん中の近くでは中庭のある家。中は空けて木を植える
  for(const b of D.town.blocks||[]){const[x,z]=b.pos,g=gy(x,z),o=[x,z],d=b.dir,n=perp(d),dp=Math.min(11,b.w*.12),H=Math.min(6,b.h),near=Math.hypot(x-ctr[0],z-ctr[1])<200;cnt('block');
   at(g,()=>{const row=(s,t,L,W,dd,nn)=>{const p=PP(o,d,n,s,t,0),q=[p[0],p[2]];obox('wall',q,dd,nn,-L/2,L/2,-W/2,W/2,0,H);if(C.body==='hip'||C.body==='gable')gable(q,dd,nn,L,W,H,W*.45);else obox('rubble',q,dd,nn,-L/2,L/2,-W/2,W/2,H-.2,H+.1)};
    const gap=4,L=b.w-2*gap,W=b.d-2*gap;row(0,b.d/2-gap-dp/2,L,dp,d,n);row(0,-b.d/2+gap+dp/2,L,dp,[-d[0],-d[1]],[-n[0],-n[1]]);row(b.w/2-gap-dp/2,0,W-2*dp,dp,n,[-d[0],-d[1]]);row(-b.w/2+gap+dp/2,0,W-2*dp,dp,[-n[0],-n[1]],d);
    if(near){const k=2,cw=(L-2*dp)/k,cd=(W-2*dp)/k;for(let i=0;i<k;i++)for(let j=0;j<k;j++){const s=-L/2+dp+cw*(i+.5),t=-W/2+dp+cd*(j+.5);row(s,t+cd*.15,cw*.6,cd*.3,d,n)}}
    else{const p=PP(o,d,n,0,0,0);gem('leaf',p[0],4,p[2],Math.min(L,W)*.12,4,5,b.w)}})}}
 // 異世界の部品
 for(const f of D.features){switch(f.kind){
  case'waterfall':{let top=f.top,bot=f.bottom;if(f.fromIsland){top=Math.min(...D.wards.map(w=>w.floor))-.3;bot=top-80}waterfall(f.a,f.dir,top,bot,f.w);if(f.stream){const[a,b]=f.stream,d=nrm([b[0]-a[0],b[1]-a[1]]),n=perp(d),L=len([b[0]-a[0],b[1]-a[1]]),K=Math.ceil(L/10);for(let i=0;i<K;i++){const P=[a[0]+d[0]*L*i/K,a[1]+d[1]*L*i/K],Q=[a[0]+d[0]*L*(i+1)/K,a[1]+d[1]*L*(i+1)/K];poly('water',[[P[0]-n[0]*4,raw(...P)+.25,P[1]-n[1]*4],[Q[0]-n[0]*4,raw(...Q)+.25,Q[1]-n[1]*4],[Q[0]+n[0]*4,raw(...Q)+.25,Q[1]+n[1]*4],[P[0]+n[0]*4,raw(...P)+.25,P[1]+n[1]*4]])}}break}
  case'trunk':trunk(f.pos[0],f.pos[1],f.r,f.h,f.y,f.seed);break;
  case'spiral':spiralStair(f.pos[0],f.pos[1],f.r,f.y0,f.y1);break;
  case'tree':smallTree(f.pos[0],D.lift>0?f.y:gy(...f.pos),f.pos[1],f.h,f.seed);break;
  case'creature':{let base;if(f.on==='tower'){const t=D.towers.find(t=>t.id===f.tower);if(!t)break;const fw=fOf(t.ward);base=(fw!=null?fw:R(...t.pos))+t.h*(t.broken||1)+(C.roof==='flat'||C.roof==='spike'?1:0)}else{const fw=fOf(f.ward);base=fw!=null&&pointIn(D.wards.find(w=>w.id===f.ward).poly,...f.pos)?fw:R(...f.pos)}creature(f,base);break}
  case'vine':{const w=D.walls.find(w=>w.id===f.wall);if(w){const fw=fOf(w.ward);vine(w,f.s,f.len,fw!=null?fw:R(...w.a))}break}
  case'chain':chain(f.a,f.b,f.ya,f.yb);break;
  case'elevator':elevator(f.pos[0],f.pos[1],f.y0,f.y1);break;
  case'carved':carved(f.a,f.b,f.y0,f.y1);break;
  case'crystal':{cnt('crystal');gem('glow',f.pos[0],f.y,f.pos[1],f.h*.3,f.h,6)}break;
  case'dome':barrierDome(f.c,f.r,f.h);break}}
 // 柱「異形」: 形を ねじる・傾ける・膨らませる(地面に近いほど小さく)
 const y0=D.wards.length?Math.min(...D.wards.map(w=>w.floor)):0,cc=D.center,def=D.mods&&D.mods.deform;
 if(def){const k=def.k,ad=dv(D.attack||0);for(const m of MAT_KEYS){if(m==='glow'||m==='water')continue;const p=G[m].p;for(let i=0;i<p.length;i+=3){const h=Math.max(0,p[i+1]-y0);if(h<.5)continue;let x=p[i]-cc[0],z=p[i+2]-cc[1];
   if(def.kind==='twist'){const a=k*h/90,ca=Math.cos(a),sa=Math.sin(a);[x,z]=[x*ca-z*sa,x*sa+z*ca]}
   else if(def.kind==='lean'){const s=k*h*h/220;x+=ad[0]*s;z+=ad[1]*s}
   else if(def.kind==='bulge'){const s=1+k*.22*Math.sin(Math.min(PI,h/30*PI/2));x*=s;z*=s}
   else{const s=1+k*.08*Math.sin(h*.4+Math.atan2(z,x)*3);x*=s;z*=s}
   p[i]=x+cc[0];p[i+2]=z+cc[1]}}}
 // 柱「浮島」: 全体を持ち上げる
 if(D.lift>0)for(const m of MAT_KEYS){const p=G[m].p;for(let i=1;i<p.length;i+=3)p[i]+=D.lift}
 let tri=0;for(const k of MAT_KEYS)tri+=G[k].p.length/9;
 return{tri:Math.round(tri),count:{...COUNT}}}

// 地面の形。色は 斜面の岩・水辺の砂・郭の中の土・草・溶岩・石張りの斜面
export function terrainMesh2(D,T,step){if(!step)step=Math.max(4,T.size/128);const n=Math.round(T.size/step)+1,pos=new Float32Array(n*n*3),col=new Float32Array(n*n*3),idx=new Uint32Array((n-1)*(n-1)*6);
 const {raw,gy}=makeGround(D,T),G2=D.lift>0?raw:gy,inTown=(x,z)=>D.town&&pointIn(D.town.poly,x,z),gl=D.works.find(w=>w.kind==='glacis'),rav=D.works.filter(w=>w.kind==='ravelin');
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=-T.half+i*step,z=-T.half+j*step,k=j*n+i;let y=G2(x,z);if(wAt(T,x,z))y=Math.min(y,-1.2);
  pos.set([x,y,z],k*3);const s=Math.hypot(G2(x+step,z)-G2(x-step,z),G2(x,z+step)-G2(x,z-step))/(2*step);
  let c=[.42,.52,.27];if(y<.6)c=[.62,.58,.45];if(s>.75)c=[.48,.46,.42];if(D.lift<=0&&D.wards.some(w=>!w.air&&pointIn(w.poly,x,z)))c=[.6,.57,.5];else if(inTown(x,z)&&s<=.75)c=[.5,.52,.36];
  if(lavaAt(T,x,z))c=[1.6,.55,.12];if(gl&&pointIn(gl.base,x,z)&&!pointIn(gl.top,x,z))c=[.66,.62,.52];if(rav.some(w=>pointIn(w.poly,x,z)))c=[.4,.5,.25];
  if(T.kind==='desert'&&s<=.75&&c[1]>.5)c=[.74,.64,.46];if(T.kind==='volcano'&&!lavaAt(T,x,z))c=[c[0]*.55,c[1]*.5,c[2]*.5];
  const v=.94+.06*Math.sin(x*.37+z*.23);col.set([c[0]*v,c[1]*v,c[2]*v],k*3)}
 let q=0;for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.set([a,c,b,b,c,d],q);q+=6}
 return{pos,col,idx,tri:idx.length/3}}

// 街のページ(castle_town.html)から地面の高さを読むために出す(12-11 追記)
export {makeGround};
