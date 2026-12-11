// 城の部品キット(castle_kit.html から切り出した共通部分・12-11)
// 形の道具・部品・城の型(LAYOUT)と素材。ページは makeMats() で素材を作り、
// setOnTex(fn) で絵が読み込めた時の再描画、setROOF('flat'|'cone') で塔の上の形を決める。
// buildCastle(type) は材質ごとの形と、囲い(rings)と門(gates: 位置と外向き n)を返す。
import * as THREE from 'three';
// ---- 素材の絵 ----
const TL=new THREE.TextureLoader();let pending=0;let onTex=()=>{};function setOnTex(f){onTex=f}
function tex(n){pending++;const t=TL.load('assets/castle/tex/castle_'+n+'.jpg',()=>{pending--;onTex()});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const TILE={wall:3.0,rubble:3.0,roof:2.6,cobble:3.2,grass:9,wood:1,dark:1,iron:1};
let MATS=null;
function makeMats(){if(MATS)return MATS;MATS={
 wall:new THREE.MeshLambertMaterial({map:tex('wall'),side:THREE.DoubleSide}),
 rubble:new THREE.MeshLambertMaterial({map:tex('rubble'),side:THREE.DoubleSide,color:new THREE.Color(1.45,1.42,1.36)}),
 roof:new THREE.MeshLambertMaterial({map:tex('roof'),side:THREE.DoubleSide,color:new THREE.Color(1.42,1.25,.98)}),
 cobble:new THREE.MeshLambertMaterial({map:tex('cobble'),side:THREE.DoubleSide}),
 wood:new THREE.MeshLambertMaterial({map:tex('gate'),side:THREE.DoubleSide,color:new THREE.Color(1.2,1.2,1.2)}),
 dark:new THREE.MeshLambertMaterial({color:0x1e1a17,side:THREE.DoubleSide}),
 iron:new THREE.MeshLambertMaterial({color:0x2f2f33,side:THREE.DoubleSide}),
};
return MATS}
// ---- 形を作る道具 ----
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const nz=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
let G=null;          // 材質ごとの三角形の入れ物
let COUNT=null;      // 部品の数
// 材質の名前(描く順も元のページと同じ)
const MAT_KEYS=['wall','rubble','roof','cobble','wood','dark','iron'];
// 城の囲いの形と門の位置(街に並べる時に使う・12-11 追加。形には影響しない)
let META=null;
function reset(){G={};for(const k of MAT_KEYS)G[k]={p:[],u:[]};COUNT={};META={rings:[]}}
function ringMeta(nodes,outer){META.rings.push({nodes:nodes.map(nd=>({k:nd.k,x:nd.x,z:nd.z,r:nd.r,w:nd.w,W:nd.W,D:nd.D})),gates:nodes.filter(nd=>nd.k==='gate').map(nd=>({x:nd.x,z:nd.z,n:nd.n,W:nd.W,D:nd.D})),outer})}
function cnt(k){COUNT[k]=(COUNT[k]||0)+1}
function tri(m,a,b,c,ua,ub,uc){const g=G[m];g.p.push(...a,...b,...c);g.u.push(...ua,...ub,...uc)}
function newell(P){let n=[0,0,0];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}return nz(n)}
// 面ごとの平らな貼り方(1枚 = TILE m)。上下の面は真上から、それ以外は横の向きと斜面の向きに沿う
function puv(m,P){const t=TILE[m],n=newell(P);
 if(Math.abs(n[1])>0.75)return P.map(p=>[p[0]/t,p[2]/t]);
 const tg=nz([n[2],0,-n[0]]);let bt=cross(n,tg);if(bt[1]<0)bt=bt.map(v=>-v);
 return P.map(p=>[dot(p,tg)/t,dot(p,bt)/t])}
function poly(m,P,U){if(!U)U=puv(m,P);for(let i=1;i<P.length-1;i++)tri(m,P[0],P[i],P[i+1],U[0],U[i],U[i+1])}
// 向きつきの箱: o=[x,z] 原点, d=[dx,dz] 長さの向き, n=[nx,nz] 厚みの向き
const PP=(o,d,n,s,t,y)=>[o[0]+d[0]*s+n[0]*t,y,o[1]+d[1]*s+n[1]*t];
function obox(m,o,d,n,s0,s1,t0,t1,y0,y1,bottom){const c=(s,t,y)=>PP(o,d,n,s,t,y);
 const A=c(s0,t0,y0),B=c(s1,t0,y0),C=c(s1,t1,y0),D=c(s0,t1,y0),E=c(s0,t0,y1),F=c(s1,t0,y1),Gg=c(s1,t1,y1),H=c(s0,t1,y1);
 poly(m,[E,F,Gg,H]);poly(m,[A,B,F,E]);poly(m,[B,C,Gg,F]);poly(m,[C,D,H,Gg]);poly(m,[D,A,E,H]);if(bottom)poly(m,[A,D,C,B])}
const ang=a=>[Math.cos(a),Math.sin(a)],perp=d=>[-d[1],d[0]];
// 円筒(根元が広がる形も): 周りの長さで絵を貼るので、継ぎ目は一か所だけ
function ring(m,cx,cz,r0,r1,y0,y1,n,a0=0){const t=TILE[m],k=Math.max(1,Math.round(2*Math.PI*Math.max(r0,r1)/t)),sl=Math.hypot(r0-r1,y1-y0);
 for(let i=0;i<n;i++){const a=a0+2*Math.PI*i/n,b=a0+2*Math.PI*(i+1)/n,ua=i/n*k,ub=(i+1)/n*k,v0=y0/t,v1=v0+sl/t;
  const A=[cx+r0*Math.cos(a),y0,cz+r0*Math.sin(a)],B=[cx+r0*Math.cos(b),y0,cz+r0*Math.sin(b)],C=[cx+r1*Math.cos(b),y1,cz+r1*Math.sin(b)],D=[cx+r1*Math.cos(a),y1,cz+r1*Math.sin(a)];
  tri(m,A,B,C,[ua,v0],[ub,v0],[ub,v1]);tri(m,A,C,D,[ua,v0],[ub,v1],[ua,v1])}}
function disc(m,cx,cz,r,y,n,a0=0){const P=[];for(let i=0;i<n;i++){const a=a0+2*Math.PI*i/n;P.push([cx+r*Math.cos(a),y,cz+r*Math.sin(a)])}poly(m,P)}
function annulus(m,cx,cz,ri,ro,y,n,a0=0){for(let i=0;i<n;i++){const a=a0+2*Math.PI*i/n,b=a0+2*Math.PI*(i+1)/n;
 poly(m,[[cx+ri*Math.cos(a),y,cz+ri*Math.sin(a)],[cx+ro*Math.cos(a),y,cz+ro*Math.sin(a)],[cx+ro*Math.cos(b),y,cz+ro*Math.sin(b)],[cx+ri*Math.cos(b),y,cz+ri*Math.sin(b)]])}}
// 円錐の屋根: 瓦の段が軒と平行に回る
function cone(m,cx,cz,r,y0,h,n,a0=0){const t=TILE[m],k=Math.max(1,Math.round(2*Math.PI*r/t)),sl=Math.hypot(r,h);
 for(let i=0;i<n;i++){const a=a0+2*Math.PI*i/n,b=a0+2*Math.PI*(i+1)/n;
  tri(m,[cx+r*Math.cos(a),y0,cz+r*Math.sin(a)],[cx+r*Math.cos(b),y0,cz+r*Math.sin(b)],[cx,y0+h,cz],[i/n*k,0],[(i+1)/n*k,0],[(i+.5)/n*k,sl/t])}}
// 細い窓(狭間)とアーチ窓: 面に貼る暗い形
function slit(o,d,n,s,tf,yc,h=1.7,w=.2){const c=(ss,y)=>PP(o,d,n,ss,tf+.04,y);
 poly('dark',[c(s-w/2,yc-h/2),c(s+w/2,yc-h/2),c(s+w/2,yc+h/2),c(s-w/2,yc+h/2)]);
 poly('dark',[c(s-w*1.8,yc-.12),c(s+w*1.8,yc-.12),c(s+w*1.8,yc+.12),c(s-w*1.8,yc+.12)])}
function archWin(o,d,n,s,tf,yb,w,h,m='dark'){const P=[],c=(ss,y)=>PP(o,d,n,ss,tf+.04,y),ys=yb+h-w/2;
 P.push(c(s-w/2,yb),c(s+w/2,yb),c(s+w/2,ys));for(let k=1;k<6;k++){const a=Math.PI*k/6;P.push(c(s+w/2*Math.cos(a),ys+w/2*Math.sin(a)))}P.push(c(s-w/2,ys));poly(m,P)}

// ---- 部品 ----
const SEG=16;
// 1) 城壁の一間(A→B)。n=外向き
function wallRun(A,B,T,H,n){const L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<.5)return;const d=[(B[0]-A[0])/L,(B[1]-A[1])/L];cnt('wall');
 obox('wall',A,d,n,0,L,-T/2,T/2,0,H);
 // 根元の斜めの台(外側)
 const c=(s,t,y)=>PP(A,d,n,s,t,y);
 poly('rubble',[c(0,T/2+.8,0),c(L,T/2+.8,0),c(L,T/2,2.2),c(0,T/2,2.2)]);
 poly('rubble',[c(0,T/2,0),c(0,T/2+.8,0),c(0,T/2,2.2)]);poly('rubble',[c(L,T/2,0),c(L,T/2+.8,0),c(L,T/2,2.2)]);
 // 胸壁(外)と低い縁(内)
 obox('wall',A,d,n,0,L,T/2-.55,T/2,H,H+1.05);
 obox('wall',A,d,n,0,L,-T/2,-T/2+.4,H,H+.55);
 const k=Math.max(1,Math.floor((L-.6)/1.7));const st=(L-(k-1)*1.7)/2;
 for(let i=0;i<k;i++){const s=st+i*1.7;obox('wall',A,d,n,s-.45,s+.45,T/2-.55,T/2,H+1.05,H+2.05)}
 // 狭間
 for(let s=3;s<L-2;s+=6)slit(A,d,n,s,T/2,H*.45);
}
// 2) 円塔
function drumTower(cx,cz,r,H,opt={}){cnt(opt.small?'drumS':'drum');const n=opt.small?12:SEG,a0=Math.PI/n;
 if(!opt.onTop){ring('rubble',cx,cz,r+.9,r,0,2.6,n,a0);ring('wall',cx,cz,r,r,2.6,H,n,a0)}else ring('wall',cx,cz,r,r,opt.y0,H,n,a0);
 if(!opt.small){ring('wall',cx,cz,r+.2,r+.2,H*.55,H*.55+.35,n,a0);annulus('wall',cx,cz,r,r+.2,H*.55+.35,n,a0)}
 // 狭間
 const lv=opt.onTop?[]:opt.small?[H*.5]:[H*.32,H*.7];
 lv.forEach((y,j)=>{for(let i=0;i<5;i++){const a=i*2*Math.PI/5+j*.6+.3;const nn=ang(a),dd=perp(nn);slit([cx,cz],dd,nn,0,r*Math.cos(Math.PI/n)-.02,y)}});
 if(ROOF==='cone'){
  for(let i=0;i<n;i++){const a=a0+2*Math.PI*i/n;const nn=ang(a);obox('wall',[cx,cz],perp(nn),nn,-.3,.3,r-.1,r+.5,H-.7,H-.05)}
  ring('wall',cx,cz,r+.55,r+.55,H-.05,H+.9,n,a0);annulus('wall',cx,cz,r,r+.55,H-.05,n,a0);
  const rr=r+.95,hh=r*2.3+(opt.small?1:0);cone('roof',cx,cz,rr,H+.9,hh,n,a0);disc('dark',cx,cz,rr,H+.9,n,a0);
  cone('iron',cx,cz,.18,H+.9+hh-.2,1.6,6);
 }else{
  for(let i=0;i<n;i++){const a=a0+2*Math.PI*i/n;const nn=ang(a);obox('wall',[cx,cz],perp(nn),nn,-.3,.3,r-.1,r+.5,H-.7,H-.05)}
  ring('wall',cx,cz,r+.5,r+.5,H-.05,H+1.05,n,a0);ring('wall',cx,cz,r-.05,r-.05,H,H+1.05,n,a0);
  annulus('wall',cx,cz,r-.05,r+.5,H+1.05,n,a0);annulus('wall',cx,cz,r,r+.5,H-.05,n,a0);disc('rubble',cx,cz,r-.05,H+.02,n,a0);
  const rm=r+.22,k=Math.max(6,Math.round(2*Math.PI*rm/1.7));
  for(let i=0;i<k;i++){const a=2*Math.PI*i/k;const nn=ang(a);obox('wall',[cx,cz],perp(nn),nn,-.45,.45,rm-.27,rm+.28,H+1.05,H+2.05)}
 }
 if(opt.turret){const a=opt.turret,tr=1.7,tx=cx+Math.cos(a)*(r-tr-.2),tz=cz+Math.sin(a)*(r-tr-.2);drumTower(tx,tz,tr,H+5.5,{small:true,onTop:true,y0:H})}
}
// 3) 角塔(rot=向き)
function sqTower(cx,cz,w,H,rot=0,opt={}){cnt(opt.keepTurret?'kturret':'sq');const d=ang(rot),n=perp(d),o=[cx,cz],h=w/2;
 if(!opt.onTop){
  // 根元の台(四角錐台)
  const b=h+.9,c=(s,t,y)=>PP(o,d,n,s,t,y);
  [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(([a1,b1,a2,b2])=>poly('rubble',[c(a1*b,b1*b,0),c(a2*b,b2*b,0),c(a2*h,b2*h,2.6),c(a1*h,b1*h,2.6)]));
  obox('wall',o,d,n,-h,h,-h,h,2.6,H);
  obox('wall',o,d,n,-h-.2,h+.2,-h-.2,h+.2,H*.55,H*.55+.35);
 }else obox('wall',o,d,n,-h,h,-h,h,opt.y0,H);
 // 狭間(4面)
 if(!opt.onTop)[[d,n],[n,[-d[0],-d[1]]],[[-d[0],-d[1]],[-n[0],-n[1]]],[[-n[0],-n[1]],d]].forEach(([dd,nn])=>{[H*.35,H*.72].forEach(y=>slit(o,dd,nn,0,h,y))});
 const sides=[[d,n],[n,[-d[0],-d[1]]],[[-d[0],-d[1]],[-n[0],-n[1]]],[[-n[0],-n[1]],d]];
 if(ROOF==='cone'){
  sides.forEach(([dd,nn])=>{for(let s=-h+.6;s<=h-.5;s+=1.4)obox('wall',o,dd,nn,s-.3,s+.3,h-.1,h+.5,H-.7,H-.05)});
  obox('wall',o,d,n,-h-.55,h+.55,-h-.55,h+.55,H-.05,H+.9);
  const b=h+.95,top=[cx,H+.9+w*1.15,cz],c=(s,t)=>PP(o,d,n,s,t,H+.9);
  [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(([a1,b1,a2,b2])=>poly('roof',[c(a1*b,b1*b),c(a2*b,b2*b),top]));
  poly('dark',[c(-b,-b),c(b,-b),c(b,b),c(-b,b)]);cone('iron',cx,cz,.16,top[1]-.2,1.5,6);
 }else{
  sides.forEach(([dd,nn])=>{for(let s=-h+.6;s<=h-.5;s+=1.4)obox('wall',o,dd,nn,s-.3,s+.3,h-.1,h+.5,H-.7,H-.05);
   obox('wall',o,dd,nn,-h-.5,h+.5,h-.05,h+.5,H-.05,H+1.05);
   const k=Math.max(2,Math.round((w+1)/1.7));for(let i=0;i<k;i++){const s=-h-.05+(i+.5)*(w+.1)/k;obox('wall',o,dd,nn,s-.42,s+.42,h-.05,h+.5,H+1.05,H+2.05)}});
  obox('rubble',o,d,n,-h,h,-h,h,H-.4,H+.02);
 }
}
// 4) 門(城壁の線の上。通路はアーチで抜く)。d=城壁の向き n=外向き
function gateBlock(cx,cz,d,n,W,D,H,aw=4.2,sp=3.6,opt={}){cnt('gate');const o=[cx,cz],R=aw/2,cr=sp+R,c=(s,t,y)=>PP(o,d,n,s,t,y);
 obox('wall',o,d,n,-W/2,-R,-D/2,D/2,0,H);obox('wall',o,d,n,R,W/2,-D/2,D/2,0,H);obox('wall',o,d,n,-R,R,-D/2,D/2,cr,H);
 const A=8,arc=[];for(let k=0;k<=A;k++){const a=Math.PI-Math.PI*k/A;arc.push([R*Math.cos(a),sp+R*Math.sin(a)])}
 [-D/2,D/2].forEach(t=>{const L=[c(-R,t,cr)],Rr=[c(R,t,cr)];for(let k=0;k<=A/2;k++)L.push(c(arc[k][0],t,arc[k][1]));for(let k=A;k>=A/2;k--)Rr.push(c(arc[k][0],t,arc[k][1]));poly('wall',L);poly('wall',Rr)});
 for(let k=0;k<A;k++)poly('wall',[c(arc[k][0],-D/2,arc[k][1]),c(arc[k+1][0],-D/2,arc[k+1][1]),c(arc[k+1][0],D/2,arc[k+1][1]),c(arc[k][0],D/2,arc[k][1])]);
 poly('cobble',[c(-R,-D/2,.04),c(R,-D/2,.04),c(R,D/2,.04),c(-R,D/2,.04)]);
 // 城門(扉)
 const G2=[c(-R,0,0),c(R,0,0)],U2=[[0,0],[1,0]];for(let k=A;k>=0;k--){G2.push(c(arc[k][0],0,arc[k][1]));U2.push([(arc[k][0]+R)/aw,arc[k][1]/cr])}poly('wood',G2,U2);
 // 落とし格子(半分上げた所)
 const tp=D/2-.7,yb=sp*.45;
 for(let s=-R+.35;s<R-.2;s+=.5){const top=sp+Math.sqrt(Math.max(0,R*R-s*s))-.05;obox('iron',o,d,n,s-.05,s+.05,tp-.05,tp+.05,yb,top)}
 for(let y=yb+.25;y<cr;y+=.6){const half=y>sp?Math.sqrt(Math.max(0,R*R-(y-sp)**2)):R;obox('iron',o,d,n,-half+.05,half-.05,tp-.06,tp+.06,y-.05,y+.05)}
 // 根元・持ち送り・胸壁
 poly('rubble',[c(-W/2,D/2+.8,0),c(-R,D/2+.8,0),c(-R,D/2,2.2),c(-W/2,D/2,2.2)]);poly('rubble',[c(R,D/2+.8,0),c(W/2,D/2+.8,0),c(W/2,D/2,2.2),c(R,D/2,2.2)]);
 for(let s=-W/2+.5;s<=W/2-.4;s+=1.2)obox('wall',o,d,n,s-.3,s+.3,D/2-.1,D/2+.6,H-.8,H-.05);
 if(ROOF==='cone'){obox('wall',o,d,n,-W/2,W/2,-D/2,D/2+.6,H-.05,H+.9);
  const top1=c(-W/2+D/2,0,H+.9+D*.75),top2=c(W/2-D/2,0,H+.9+D*.75),e=(s,t)=>c(s,t,H+.9),ov=.7;
  poly('roof',[e(-W/2-ov,D/2+.6+ov),e(W/2+ov,D/2+.6+ov),top2,top1]);poly('roof',[e(W/2+ov,-D/2-ov),e(-W/2-ov,-D/2-ov),top1,top2]);
  poly('roof',[e(-W/2-ov,-D/2-ov),e(-W/2-ov,D/2+.6+ov),top1]);poly('roof',[e(W/2+ov,D/2+.6+ov),e(W/2+ov,-D/2-ov),top2]);
 }else{
  obox('wall',o,d,n,-W/2,W/2,D/2-.5,D/2+.6,H-.05,H+1.05);obox('wall',o,d,n,-W/2,W/2,-D/2,-D/2+.5,H-.05,H+1.05);
  [[D/2-.5,D/2+.6],[-D/2,-D/2+.5]].forEach(([t0,t1])=>{const k=Math.max(2,Math.round(W/1.7));for(let i=0;i<k;i++){const s=-W/2+(i+.5)*W/k;obox('wall',o,d,n,s-.42,s+.42,t0,t1,H+1.05,H+2.05)}});
  obox('rubble',o,d,n,-W/2,W/2,-D/2+.5,D/2-.5,H-.4,H+.02);
 }
 archWin(o,d,n,0,D/2,cr+1.2,.9,1.8);archWin(o,d,n,0,-D/2-.08,cr+1.2,.9,1.8);
 if(opt.twin){const r=opt.twin.r,off=W/2+r*.55;[-1,1].forEach(sg=>{const p=PP(o,d,n,sg*off,D*.18,0);drumTower(p[0],p[2],r,opt.twin.H)})}
}
// 5) 方形の天守
function keep(cx,cz,w,dp,H,rot=0){cnt('keep');const d=ang(rot),n=perp(d),o=[cx,cz],hw=w/2,hd=dp/2,c=(s,t,y)=>PP(o,d,n,s,t,y);
 const b=.9;[[-hw,-hd,hw,-hd,0,-1],[hw,-hd,hw,hd,1,0],[hw,hd,-hw,hd,0,1],[-hw,hd,-hw,-hd,-1,0]].forEach(([s0,t0,s1,t1,ds,dt])=>{
  const ex=(s,t)=>[s+(s>0?b:-b),t+(t>0?b:-b)];const e0=ex(s0,t0),e1=ex(s1,t1);poly('rubble',[c(e0[0],e0[1],0),c(e1[0],e1[1],0),c(s1,t1,2.8),c(s0,t0,2.8)])});
 obox('wall',o,d,n,-hw,hw,-hd,hd,2.8,H);
 // 付け柱(角と中ほど)・帯
 const faces=[[d,n,hw,hd],[n,[-d[0],-d[1]],hd,hw],[[-d[0],-d[1]],[-n[0],-n[1]],hw,hd],[[-n[0],-n[1]],d,hd,hw]];
 faces.forEach(([dd,nn,half,dist])=>{[-half+.8,0,half-.8].forEach(s=>obox('wall',o,dd,nn,s-.8,s+.8,dist-.05,dist+.5,2.8,H));
  obox('wall',o,dd,nn,-half-.2,half+.2,dist-.05,dist+.25,H*.42,H*.42+.35);
  // アーチ窓(3段・各面2つ)
  [[H*.22,1.1,2.4],[H*.52,1.3,3.0],[H*.78,1.0,2.2]].forEach(([yb,ww,hh])=>[-half/2,half/2].forEach(s=>archWin(o,dd,nn,s,dist,yb,ww,hh)));
  obox('wall',o,dd,nn,-half,half,dist-.5,dist+.1,H-.05,H+1.1);
  const k=Math.round(w/1.7);for(let i=0;i<k;i++){const s=-half+(i+.5)*2*half/k;if(Math.abs(Math.abs(s)-half)<2.4)continue;obox('wall',o,dd,nn,s-.42,s+.42,dist-.5,dist+.1,H+1.1,H+2.1)}});
 // 角の小塔
 [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,bb])=>{const p=PP(o,d,n,a*(hw-1.8),bb*(hd-1.8),0);sqTower(p[0],p[2],3.8,H+4.2,rot,{onTop:true,y0:H,keepTurret:true})});
 if(ROOF==='cone'){const top=[cx,H+1.1+Math.min(w,dp)*.55,cz],e=(s,t)=>c(s,t,H+1.1),i=1.0;
  [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(([a1,b1,a2,b2])=>poly('roof',[e(a1*(hw-i),b1*(hd-i)),e(a2*(hw-i),b2*(hd-i)),top]))}
 else obox('rubble',o,d,n,-hw+.5,hw-.5,-hd+.5,hd-.5,H-.3,H+.02);
 // 前塔(入口の建屋)
 const fH=H*.5,fp=PP(o,d,n,0,hd+3.2,0);obox('wall',[fp[0],fp[2]],d,n,-5,5,-3.2,3.2,0,fH);
 poly('rubble',[c(-5.8,hd+7.2,0),c(5.8,hd+7.2,0),c(5,hd+6.4,2.4),c(-5,hd+6.4,2.4)]);
 archWin([fp[0],fp[2]],d,n,0,3.2,fH*.35,1.4,3.2,'dark');
 obox('wall',[fp[0],fp[2]],d,n,-5,5,2.7,3.2,fH,fH+1);for(let s=-4.2;s<=4.3;s+=1.7)obox('wall',[fp[0],fp[2]],d,n,s-.42,s+.42,2.7,3.2,fH+1,fH+2);
}
// 6) 大広間(切妻屋根)
function hall(cx,cz,L,Wd,H,rot=0){cnt('hall');const d=ang(rot),n=perp(d),o=[cx,cz],c=(s,t,y)=>PP(o,d,n,s,t,y);
 obox('wall',o,d,n,-L/2,L/2,-Wd/2,Wd/2,0,H);
 const ov=.6,rise=Wd*.6,ridge=H+rise;
 poly('roof',[c(-L/2-ov,Wd/2+ov,H-.4),c(L/2+ov,Wd/2+ov,H-.4),c(L/2+ov,0,ridge),c(-L/2-ov,0,ridge)]);
 poly('roof',[c(L/2+ov,-Wd/2-ov,H-.4),c(-L/2-ov,-Wd/2-ov,H-.4),c(-L/2-ov,0,ridge),c(L/2+ov,0,ridge)]);
 poly('wall',[c(-L/2,-Wd/2,H),c(-L/2,Wd/2,H),c(-L/2,0,ridge-.2)]);poly('wall',[c(L/2,-Wd/2,H),c(L/2,Wd/2,H),c(L/2,0,ridge-.2)]);
 for(let s=-L/2+3;s<L/2-2;s+=4.5){archWin(o,d,n,s,Wd/2,H*.3,1.2,H*.55);archWin(o,[-d[0],-d[1]],[-n[0],-n[1]],-s,Wd/2,H*.3,1.2,H*.55)}
 obox('wall',o,d,n,-L/2-.4,-L/2+.6,-1,1,H,ridge+1.6);
}

// ---- 並べ方(城の型) ----
function centroid(P){return[P.reduce((a,p)=>a+p.x,0)/P.length,P.reduce((a,p)=>a+p.z,0)/P.length]}
function circuit(nodes,T,H,noFloor){const C=centroid(nodes),N=nodes.length;
 nodes.forEach((nd,i)=>{if(nd.k==='gate'){const p=nodes[(i-1+N)%N],q=nodes[(i+1)%N];nd.d=[(q.x-p.x),(q.z-p.z)];const l=Math.hypot(nd.d[0],nd.d[1]);nd.d=[nd.d[0]/l,nd.d[1]/l];let n=perp(nd.d);if(n[0]*(nd.x-C[0])+n[1]*(nd.z-C[1])<0)n=[-n[0],-n[1]];nd.n=n}});
 const stopR=nd=>nd.k==='drum'?nd.r*.75:nd.k==='sq'?nd.w*.45:nd.k==='gate'?nd.W/2-.05+(nd.twin?0:0):0;
 for(let i=0;i<N;i++){const a=nodes[i],b=nodes[(i+1)%N];const L=Math.hypot(b.x-a.x,b.z-a.z),d=[(b.x-a.x)/L,(b.z-a.z)/L];
  let n=perp(d);const m=[(a.x+b.x)/2-C[0],(a.z+b.z)/2-C[1]];if(n[0]*m[0]+n[1]*m[1]<0)n=[-n[0],-n[1]];
  const A=[a.x+d[0]*stopR(a),a.z+d[1]*stopR(a)],B=[b.x-d[0]*stopR(b),b.z-d[1]*stopR(b)];
  if(a.twin||b.twin){/* 双塔の門: 塔の外まで延ばす */}
  wallRun(A,B,T,H,n)}
 nodes.forEach(nd=>{if(nd.k==='drum')drumTower(nd.x,nd.z,nd.r,nd.H,{turret:nd.turret});else if(nd.k==='sq')sqTower(nd.x,nd.z,nd.w,nd.H,nd.rot||0);
  else if(nd.k==='gate')gateBlock(nd.x,nd.z,nd.d,nd.n,nd.W,nd.D,nd.H,nd.aw,nd.sp,{twin:nd.twin})});
 // 中庭の石畳
 if(!noFloor)poly('cobble',nodes.map(nd=>[nd.x,.03,nd.z]));
 ringMeta(nodes,!!noFloor);
}
const LAYOUT={
 edw(){// コンウィ城: 細長い囲い・円塔8・西の門・郭を仕切る壁・大広間
  const T=3,H=10.5,tr=5,tH=17.5,inA=Math.atan2(1,0);
  const nodes=[{k:'drum',x:-46,z:-12,r:tr,H:tH},{k:'drum',x:-16,z:-15.5,r:tr,H:tH},{k:'drum',x:16,z:-15.5,r:tr,H:tH,turret:Math.atan2(15.5,-16-16)},{k:'drum',x:46,z:-12,r:tr,H:tH,turret:Math.atan2(12,-46)},
   {k:'drum',x:46,z:12,r:tr,H:tH,turret:Math.atan2(-12,-46)},{k:'drum',x:16,z:15.5,r:tr,H:tH,turret:Math.atan2(-15.5,-32)},{k:'drum',x:-16,z:15.5,r:tr,H:tH},{k:'drum',x:-46,z:12,r:tr,H:tH},{k:'gate',x:-47,z:0,W:7,D:7,H:13,aw:4.2,sp:3.6}];
  circuit(nodes,T,H);
  // 郭を仕切る壁(内の郭の入口付き)
  wallRun([16,-11.5],[16,-2.6],2.4,8.5,[-1,0]);wallRun([16,2.6],[16,11.5],2.4,8.5,[-1,0]);gateBlock(16,0,[0,1],[-1,0],5.2,4,9.5,3.4,2.8);
  hall(-17,9.5,34,9,8.5,0);
  VIEWS={all:[.6,.55,135,[0,6,0]],gate:[-1.25,.2,34,[-47,6,0]],tower:[.9,.25,38,[46,9,12]],ward:[3.14,.7,40,[-30,3,4]]};
 },
 nor(){// ロチェスター城: 四角い囲い・角塔・門の塔・方形の天守と前塔
  const T=2.6,H=9;
  const nodes=[{k:'sq',x:-30,z:-24,w:7,H:13},{k:'sq',x:30,z:-24,w:7,H:13},{k:'sq',x:30,z:24,w:7,H:13},{k:'gate',x:0,z:24,W:10,D:9,H:13.5,aw:4.2,sp:3.6},{k:'sq',x:-30,z:24,w:7,H:13}];
  circuit(nodes,T,H);
  keep(-6,-6,21,21,27,0);
  VIEWS={all:[.55,.5,120,[0,8,0]],gate:[.15,.18,34,[0,6,24]],tower:[.45,.22,58,[-6,14,-6]],ward:[2.6,.35,44,[8,6,8]]};
 },
 con(){// ボーマリス城: 内の四角い囲い(角と中ほどに円塔・南北に双塔の門)と低い八角の外の囲い
  const T=3.4,H=12,r=5.5,tH=17;
  const inner=[{k:'drum',x:-27,z:-27,r,H:tH},{k:'gate',x:0,z:-27,W:9,D:13,H:16,aw:4.2,sp:3.8,twin:{r:5,H:17.5}},{k:'drum',x:27,z:-27,r,H:tH},{k:'drum',x:27,z:0,r,H:tH},
   {k:'drum',x:27,z:27,r,H:tH},{k:'gate',x:0,z:27,W:9,D:13,H:16,aw:4.2,sp:3.8,twin:{r:5,H:17.5}},{k:'drum',x:-27,z:27,r,H:tH},{k:'drum',x:-27,z:0,r,H:tH}];
  // 双塔の門: 門の脇の塔の分だけ、城壁を手前で止める
  inner.forEach(nd=>{if(nd.k==='gate')nd.W2=nd.W});
  circuitTwin(inner,T,H);
  const s=3,oH=6.5,tr=2.6,th=9;
  const outer=[{k:'drum',x:-34,z:-52,r:tr,H:th},{k:'drum',x:-12,z:-52,r:tr,H:th},{k:'drum',x:12,z:-52,r:tr,H:th},{k:'drum',x:34,z:-52,r:tr,H:th},{k:'drum',x:52,z:-34,r:tr,H:th},{k:'drum',x:52,z:-11,r:tr,H:th},{k:'drum',x:52,z:11,r:tr,H:th},{k:'drum',x:52,z:34,r:tr,H:th},
   {k:'drum',x:34,z:52,r:tr,H:th},{k:'gate',x:12,z:52,W:6,D:5,H:8.5,aw:3.6,sp:3},{k:'drum',x:-12,z:52,r:tr,H:th},{k:'drum',x:-34,z:52,r:tr,H:th},{k:'drum',x:-52,z:34,r:tr,H:th},{k:'drum',x:-52,z:11,r:tr,H:th},{k:'drum',x:-52,z:-11,r:tr,H:th},{k:'drum',x:-52,z:-34,r:tr,H:th}];
  circuit(outer,2.2,oH,true);
  VIEWS={all:[.6,.55,165,[0,6,0]],gate:[.05,.2,40,[0,8,30]],tower:[.75,.25,46,[27,9,27]],ward:[1.9,.45,46,[-10,4,8]]};
 },
 kit(){// 部品の一覧
  const X=[-60,-40,-22,-2,22,48,82];
  wallRun([-68,0],[-52,0],3,10.5,[0,1]);
  drumTower(X[1],0,5,17.5);
  drumTower(X[2],0,5,17.5,{turret:Math.PI*.75});
  sqTower(X[3],0,7,13);
  gateBlock(X[4],0,[1,0],[0,1],7,7,13,4.2,3.6);
  gateBlock(X[5],0,[1,0],[0,1],9,13,16,4.2,3.8,{twin:{r:5,H:17.5}});
  keep(X[6],0,21,21,27,0);
  hall(X[6]+34,0,26,9,8.5,Math.PI/2);
  VIEWS={all:[.2,.28,165,[27,8,0]],gate:[.05,.18,40,[48,7,0]],tower:[.35,.2,36,[-31,9,0]],ward:[.35,.25,50,[82,12,0]]};
 },
};
// 双塔の門の入った囲い: 門の脇の塔の外側から城壁をつなぐ
function circuitTwin(nodes,T,H){nodes.forEach(nd=>{if(nd.twin){nd.stop=nd.W/2+nd.twin.r*.55+nd.twin.r*.6}});
 const C=centroid(nodes),N=nodes.length;
 nodes.forEach((nd,i)=>{if(nd.k==='gate'){const p=nodes[(i-1+N)%N],q=nodes[(i+1)%N];let dd=[q.x-p.x,q.z-p.z];const l=Math.hypot(dd[0],dd[1]);nd.d=[dd[0]/l,dd[1]/l];let n=perp(nd.d);if(n[0]*(nd.x-C[0])+n[1]*(nd.z-C[1])<0)n=[-n[0],-n[1]];nd.n=n}});
 const stopR=nd=>nd.k==='drum'?nd.r*.75:nd.k==='sq'?nd.w*.45:nd.stop||nd.W/2;
 for(let i=0;i<N;i++){const a=nodes[i],b=nodes[(i+1)%N];const L=Math.hypot(b.x-a.x,b.z-a.z),d=[(b.x-a.x)/L,(b.z-a.z)/L];
  let n=perp(d);const m=[(a.x+b.x)/2-C[0],(a.z+b.z)/2-C[1]];if(n[0]*m[0]+n[1]*m[1]<0)n=[-n[0],-n[1]];
  wallRun([a.x+d[0]*stopR(a),a.z+d[1]*stopR(a)],[b.x-d[0]*stopR(b),b.z-d[1]*stopR(b)],T,H,n)}
 nodes.forEach(nd=>{if(nd.k==='drum')drumTower(nd.x,nd.z,nd.r,nd.H);else if(nd.k==='gate')gateBlock(nd.x,nd.z,nd.d,nd.n,nd.W,nd.D,nd.H,nd.aw,nd.sp,{twin:nd.twin})});
 poly('cobble',nodes.map(nd=>[nd.x,.05,nd.z]));
 ringMeta(nodes,false);
}

let VIEWS={};
// 材質ごとに1つの形にまとめる(三角形の数も返す)
function bakeGeos(){const out={};let tri=0;
 for(const m in G){const g=G[m];if(!g.p.length)continue;const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));geo.computeVertexNormals();
  out[m]=geo;tri+=g.p.length/9}
 return{geos:out,tri}}
let ROOF='flat';function setROOF(v){ROOF=v}
// 城の型を1つ作る: 形(材質ごと)・部品の数・囲いと門・見る向き
function buildCastle(type,roof){if(roof)ROOF=roof;reset();LAYOUT[type]();const b=bakeGeos();return{geos:b.geos,tri:b.tri,count:{...COUNT},meta:META,views:VIEWS}}
export {TL,pending,setOnTex,tex,TILE,MATS,makeMats,MAT_KEYS,sub,dot,cross,nz,G,COUNT,META,reset,cnt,tri,newell,puv,poly,PP,obox,ang,perp,ring,disc,annulus,cone,slit,archWin,SEG,wallRun,drumTower,sqTower,gateBlock,keep,hall,centroid,circuit,LAYOUT,circuitTwin,VIEWS,ROOF,setROOF,bakeGeos,buildCastle};
