// 城を自動で組む: 工程5(3Dにする)。castle_gen.js の設計図を、castle_lib.js の部品で組む。
// castle_lib.js の関数と、囲いと門の情報の形は変えずに使う。部品は地面の高さ0で作られるので、
// 作った後に「その場所の高さ」だけ持ち上げる(at)。足りない部品(石垣・階段・坂・橋・跳ね橋・背の開いた塔・
// 居館・礼拝堂・主塔・渡り廊下・井戸・町の家)はこのファイルに足す。
import {G,COUNT,MAT_KEYS,reset,cnt,poly,PP,obox,ang,perp,ring,disc,cone,archWin,slit,wallRun,drumTower,sqTower,gateBlock,keep,hall,setROOF} from './castle_lib.js';
import {hAt,wAt,lavaAt} from './castle_terrain.js';
import {pointIn,centroid} from './castle_gen.js';

const angOf=v=>Math.atan2(v[1],v[0]);
// 作った分だけ高さ y を足す
function at(y,fn){const L={};for(const k of MAT_KEYS)L[k]=G[k].p.length;fn();for(const k of MAT_KEYS){const p=G[k].p;for(let i=L[k]+1;i<p.length;i+=3)p[i]+=y}}
function segD(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t)}

// ---- 地面の高さ(城の床・堀・首の堀を入れたもの) ----
export function groundY(D,T,x,z){let h=hAt(T,x,z);
 for(const w of D.works){
  if(w.kind==='moat'&&pointIn(w.outer,x,z)&&!pointIn(w.inner,x,z))return -w.depth;
  if(w.kind==='channel'&&segD([x,z],w.a,w.b)<w.w/2)return -w.depth;
  if(w.kind==='neckDitch'){const d=segD([x,z],w.a,w.b);if(d<w.w/2){const k=1-(d/(w.w/2))**2;h=h-w.depth*k}}}
 let f=null;for(const wd of D.wards)if(pointIn(wd.poly,x,z))f=f==null?wd.floor:Math.max(f,wd.floor);
 return f==null?h:f}
// 地面の形(4mおき)。色は 斜面の岩・水辺の砂・郭の中の土・草
export function terrainMesh(D,T,step){if(!step)step=Math.max(4,T.size/128);const n=Math.round(T.size/step)+1,pos=new Float32Array(n*n*3),col=new Float32Array(n*n*3),idx=new Uint32Array((n-1)*(n-1)*6);
 const inWard=(x,z)=>D.wards.some(w=>pointIn(w.poly,x,z))||(D.town&&pointIn(D.town.poly,x,z));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=-T.half+i*step,z=-T.half+j*step,k=j*n+i;let y=groundY(D,T,x,z);if(wAt(T,x,z))y=Math.min(y,-1.2);
  pos.set([x,y,z],k*3);const s=Math.hypot(groundY(D,T,x+step,z)-groundY(D,T,x-step,z),groundY(D,T,x,z+step)-groundY(D,T,x,z-step))/(2*step);
  let c=[.42,.52,.27];if(y<.6)c=[.62,.58,.45];if(s>.75)c=[.48,.46,.42];if(D.wards.some(w=>pointIn(w.poly,x,z)))c=[.6,.57,.5];else if(D.town&&pointIn(D.town.poly,x,z)&&s<=.75)c=[.5,.52,.36];
  const v=.94+.06*Math.sin(x*.37+z*.23);col.set([c[0]*v,c[1]*v,c[2]*v],k*3)}
 let q=0;for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.set([a,c,b,b,c,d],q);q+=6}
 return{pos,col,idx,tri:idx.length/3}}

// ---- 足りない部品 ----
// 石垣・台座: 線 A→B、外向き n、下 y0 から上 y1 まで
function plinth(A,B,n,t,y0,y1){const L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<.5||y1-y0<.3)return;const d=[(B[0]-A[0])/L,(B[1]-A[1])/L];cnt('retaining');obox('rubble',A,d,n,0,L,-t/2,t/2,y0,y1)}
// 背の開いた塔(町の囲い): 外に張り出し、内側が開いている
function openTower(o,d,n,w,T,H){cnt('openTower');const p=w*.65;
 obox('wall',o,d,n,-w/2,w/2,p-1.2,p,0,H);obox('wall',o,d,n,-w/2,-w/2+1.2,-T/2,p,0,H);obox('wall',o,d,n,w/2-1.2,w/2,-T/2,p,0,H);
 const c=(s,t,y)=>PP(o,d,n,s,t,y);poly('rubble',[c(-w/2-.6,p+.8,0),c(w/2+.6,p+.8,0),c(w/2,p,2),c(-w/2,p,2)]);
 for(let s=-w/2+.6;s<w/2-.3;s+=1.7)obox('wall',o,d,n,s-.42,s+.42,p-.6,p,H,H+1);slit(o,d,n,0,p,H*.5)}
// 切妻の屋根(長さ L は d の向き、幅 W)
function gable(o,d,n,L,W,y,rise,ov=.5){const c=(s,t,yy)=>PP(o,d,n,s,t,yy),r=y+rise;
 poly('roof',[c(-L/2-ov,W/2+ov,y-.3),c(L/2+ov,W/2+ov,y-.3),c(L/2+ov,0,r),c(-L/2-ov,0,r)]);poly('roof',[c(L/2+ov,-W/2-ov,y-.3),c(-L/2-ov,-W/2-ov,y-.3),c(-L/2-ov,0,r),c(L/2+ov,0,r)]);
 poly('wall',[c(-L/2,-W/2,y),c(-L/2,W/2,y),c(-L/2,0,r-.2)]);poly('wall',[c(L/2,W/2,y),c(L/2,-W/2,y),c(L/2,0,r-.2)])}
// 居館: 階ごとに窓の並ぶ石の館
function residence(o,d,n,L,W,H,floors){cnt('residence');obox('wall',o,d,n,-L/2,L/2,-W/2,W/2,0,H);gable(o,d,n,L,W,H,W*.55);
 const fh=H/Math.max(1,floors);for(let f=0;f<floors;f++)for(let s=-L/2+2.2;s<L/2-1.5;s+=3.6){archWin(o,d,n,s,W/2,f*fh+fh*.3,.9,fh*.45);archWin(o,[-d[0],-d[1]],[-n[0],-n[1]],-s,W/2,f*fh+fh*.3,.9,fh*.45)}
 obox('wall',o,d,n,L/2-2.4,L/2-1.2,-.6,.6,H,H+W*.55+1.6)}
// 礼拝堂: 細長い堂と、東の半円の後陣
function chapel(o,d,n,L,W,H){cnt('chapel');obox('wall',o,d,n,-L/2,L/2,-W/2,W/2,0,H);gable(o,d,n,L,W,H,W*.7);
 const e=PP(o,d,n,L/2,0,0);ring('wall',e[0],e[2],W*.42,W*.42,0,H*.85,10);cone('roof',e[0],e[2],W*.42+.3,H*.85,W*.4,10);
 for(let s=-L/2+2;s<L/2-1;s+=3){archWin(o,d,n,s,W/2,H*.3,1,H*.5);archWin(o,[-d[0],-d[1]],[-n[0],-n[1]],-s,W/2,H*.3,1,H*.5)}
 const w0=PP(o,d,n,-L/2,0,0);obox('wall',[w0[0],w0[2]],d,n,-.6,.6,-1,1,H,H+W*.7+2.4)}
// 主塔: 高い住まいの塔(寄棟の屋根と角の小塔)
function mainTower(o,d,n,L,W,H){cnt('mainTower');const c=(s,t,y)=>PP(o,d,n,s,t,y);
 [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(([a1,b1,a2,b2])=>poly('rubble',[c(a1*(L/2+.9),b1*(W/2+.9),0),c(a2*(L/2+.9),b2*(W/2+.9),0),c(a2*L/2,b2*W/2,3),c(a1*L/2,b1*W/2,3)]));
 obox('wall',o,d,n,-L/2,L/2,-W/2,W/2,3,H);obox('wall',o,d,n,-L/2-.2,L/2+.2,-W/2-.2,W/2+.2,H*.5,H*.5+.35);
 const fl=Math.floor(H/5);for(let f=1;f<fl;f++)for(const s of[-L/4,L/4]){archWin(o,d,n,s,W/2,f*5,.8,2);archWin(o,[-d[0],-d[1]],[-n[0],-n[1]],-s,W/2,f*5,.8,2)}
 const r=Math.min(L,W)*.55,top=c(0,0,H+r*1.4),e=(s,t)=>c(s,t,H),ov=.6;
 poly('roof',[e(-L/2-ov,-W/2-ov),e(L/2+ov,-W/2-ov),c(L/4,0,H+r*1.4),c(-L/4,0,H+r*1.4)]);poly('roof',[e(L/2+ov,W/2+ov),e(-L/2-ov,W/2+ov),c(-L/4,0,H+r*1.4),c(L/4,0,H+r*1.4)]);
 poly('roof',[e(-L/2-ov,W/2+ov),e(-L/2-ov,-W/2-ov),c(-L/4,0,H+r*1.4)]);poly('roof',[e(L/2+ov,-W/2-ov),e(L/2+ov,W/2+ov),c(L/4,0,H+r*1.4)]);void top;
 [[-1,-1],[1,1]].forEach(([a,b])=>{const p=c(a*(L/2-1.2),b*(W/2-1.2),0);drumTower(p[0],p[2],1.6,H+4,{small:true,onTop:true,y0:H-2})})}
// 井戸
function well(x,z){cnt('well');ring('wall',x,z,1.3,1.3,0,.9,10);disc('dark',x,z,1.25,.6,10);obox('wood',[x,z],[1,0],[0,1],-1.4,-1.2,-.1,.1,0,2.4);obox('wood',[x,z],[1,0],[0,1],1.2,1.4,-.1,.1,0,2.4);obox('wood',[x,z],[1,0],[0,1],-1.5,1.5,-.12,.12,2.3,2.5)}
// 階段: 段ごとの石の塊
function stairs(a,b,ha,hb,base){cnt('stairs');const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=perp(d),k=Math.max(2,Math.min(40,Math.ceil(Math.abs(hb-ha)/.35)));
 for(let i=0;i<k;i++){const y=ha+(hb-ha)*(i+1)/k;obox('rubble',a,d,n,L*i/k,L*(i+1)/k,-1.6,1.6,base,y)}}
// 坂: 石畳の斜面と、下の土留め
function ramp(a,b,ha,hb,base){cnt('ramp');const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=perp(d),c=(s,t,y)=>PP(a,d,n,s,t,y);
 poly('cobble',[c(0,-2,ha+.05),c(L,-2,hb+.05),c(L,2,hb+.05),c(0,2,ha+.05)]);
 [-2,2].forEach(t=>poly('rubble',[c(0,t,base),c(L,t,base),c(L,t,hb),c(0,t,ha)]))}
// 橋(石の脚)と跳ね橋(木)
function bridge(a,b,h,wood){cnt(wood?'drawbridge':'bridge');const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=perp(d);
 if(wood){obox('wood',a,d,n,0,L,-1.8,1.8,h-.35,h);return}
 obox('rubble',a,d,n,0,L,-2.2,2.2,h-1,h);obox('wall',a,d,n,0,L,-2.2,-1.8,h,h+1);obox('wall',a,d,n,0,L,1.8,2.2,h,h+1);
 for(let s=4;s<L-2;s+=8)obox('rubble',a,d,n,s-1,s+1,-2,2,-3,h-1)}
// 渡り廊下: 柱の上の屋根つきの通路
function covered(a,b,ha,hb,gy){cnt('covered');const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=perp(d),y=Math.min(ha,hb);
 obox('wall',a,d,n,0,L,-1.6,1.6,y-1,y+3);gable(PP(a,d,n,L/2,0,0).filter((_,i)=>i!==1),d,n,L,3.2,y+3,1.4,.3);
 for(let s=3;s<L-1;s+=6){const g=gy(PP(a,d,n,s,0,0)[0],PP(a,d,n,s,0,0)[2]);if(y-1-g>.5)obox('wall',a,d,n,s-.8,s+.8,-1.2,1.2,g-.5,y-1)}
 for(let s=2;s<L-1;s+=3){archWin(a,d,n,s,1.6,y,.7,1.6);archWin(a,[-d[0],-d[1]],[-n[0],-n[1]],-s,1.6,y,.7,1.6)}}
// 町の家: 箱と切妻。遠くは窓を省く
function house(o,d,n,w,dp,H,far){cnt(far?'houseFar':'house');obox('wall',o,d,n,-w/2,w/2,-dp/2,dp/2,0,H);gable(o,n,[-d[0],-d[1]],dp,w,H,w*.45,.4);
 if(!far){archWin(o,d,n,0,dp/2,0,1.2,2.4);archWin(o,d,n,-w/4,dp/2,H*.55,.7,1.2);archWin(o,d,n,w/4,dp/2,H*.55,.7,1.2)}}

// ---- 設計図から組む ----
// 返すもの: 三角形の数・部品の数。形そのものは castle_lib の G(材質ごと)に入る
export function buildFromDesign(D,T,opt={}){reset();if(opt.roof)setROOF(opt.roof);
 const gy=(x,z)=>groundY(D,T,x,z),raw=(x,z)=>{let h=hAt(T,x,z);for(const w of D.works){if(w.kind==='moat'&&pointIn(w.outer,x,z)&&!pointIn(w.inner,x,z))return -w.depth;if(w.kind==='channel'&&segD([x,z],w.a,w.b)<w.w/2)return -w.depth;
  if(w.kind==='neckDitch'){const d=segD([x,z],w.a,w.b);if(d<w.w/2)h-=w.depth*(1-(d/(w.w/2))**2)}}return h};
 const floorOf=id=>{const w=D.wards.find(w=>w.id===id);return w?w.floor:null};
 const minAround=(x,z,r)=>{let m=raw(x,z);for(let i=0;i<8;i++){const a=i*Math.PI/4;m=Math.min(m,raw(x+Math.cos(a)*r,z+Math.sin(a)*r))}return m};
 const lodFar=opt.lodFar||1e9,ctr=D.arrangement==='town'?centroid(D.town.poly):D.center,farOf=(x,z)=>Math.hypot(x-ctr[0],z-ctr[1])>lodFar;
 // 城壁
 for(const w of D.walls){const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);if(L<1)continue;const d=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L];
  const A=[w.a[0]+d[0]*w.cutA,w.a[1]+d[1]*w.cutA],B=[w.b[0]-d[0]*w.cutB,w.b[1]-d[1]*w.cutB];if(Math.hypot(B[0]-A[0],B[1]-A[1])<.6)continue;
  const fw=floorOf(w.ward);
  if(fw!=null){let g=1e9;for(let t=0;t<=1;t+=.25){const x=A[0]+(B[0]-A[0])*t+w.out[0]*(w.t/2+1.5),z=A[1]+(B[1]-A[1])*t+w.out[1]*(w.t/2+1.5);g=Math.min(g,raw(x,z))}
   if(fw-g>.4)plinth(A,B,w.out,w.t+1.8,g-.6,fw+.2);at(fw,()=>wallRun(A,B,w.t,w.h,w.out))}
  else{const k=Math.max(1,Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])/12));for(let i=0;i<k;i++){const P=[A[0]+(B[0]-A[0])*i/k,A[1]+(B[1]-A[1])*i/k],Q=[A[0]+(B[0]-A[0])*(i+1)/k,A[1]+(B[1]-A[1])*(i+1)/k];
   const y0=raw(...P),y1=raw(...Q),y=(y0+y1)/2,g=Math.min(y0,y1);if(y-g>.3)plinth(P,Q,w.out,w.t+1.4,g-.6,y);at(y,()=>wallRun(P,Q,w.t,w.h,w.out))}}}
 // 塔
 for(const t of D.towers){const[x,z]=t.pos,fw=floorOf(t.ward),base=fw!=null?fw:raw(x,z),g=minAround(x,z,t.r+1.5);
  let wl=null,bd=1e9;for(const w of D.walls)if(w.enc===t.enc){const dd=segD(t.pos,w.a,w.b);if(dd<bd){bd=dd;wl=w}}
  const dv=wl?[wl.b[0]-wl.a[0],wl.b[1]-wl.a[1]]:[1,0],dl=Math.hypot(...dv)||1,d=[dv[0]/dl,dv[1]/dl],out=wl?wl.out:[0,1];
  if(base-g>.4)ring('rubble',x,z,t.r+1.3,t.r+1.3,g-.6,base,12);
  if(t.shape==='round')at(base,()=>drumTower(x,z,t.r,t.h));
  else if(t.shape==='square')at(base,()=>sqTower(x,z,t.r*1.6,t.h,angOf(d)));
  else at(base,()=>openTower([x,z],d,out,t.r*2,wl?wl.t:1.8,t.h))}
 // 門
 for(const g of D.gates){const[x,z]=g.pos,fw=floorOf(g.ward),base=fw!=null?fw:raw(x,z),big=g.kind==='main'&&D.scale!=='small';
  const gm=minAround(x,z,g.w*.7);if(base-gm>.4)plinth([x-g.dir[0]*g.w*.7,z-g.dir[1]*g.w*.7],[x+g.dir[0]*g.w*.7,z+g.dir[1]*g.w*.7],g.out,big?13:9,gm-.6,base);
  at(base,()=>gateBlock(x,z,g.dir,g.out,big?9:g.w,big?11:7,g.h,4.2,3.6,big?{twin:{r:4.5,H:g.h+2}}:{}));
  if(g.forecourt){const o=[x+g.out[0]*5.5,z+g.out[1]*5.5],e=13,c=(s,t)=>[o[0]+g.dir[0]*s+g.out[0]*t,o[1]+g.dir[1]*s+g.out[1]*t];
   at(base,()=>{wallRun(c(-6,0),c(-6,e),2,6,[-g.dir[0],-g.dir[1]]);wallRun(c(6,0),c(6,e),2,6,g.dir);gateBlock(...c(0,e+1.5),g.dir,g.out,8,4,8,3.6,3)});
   const fg=minAround(...c(0,e/2),8);if(base-fg>.4)plinth(c(0,0),c(0,e+3),g.dir,13,fg-.6,base)}}
 // 建物
 for(const b of D.buildings){const[x,z]=b.pos,fw=floorOf(b.ward),base=fw!=null?fw:raw(x,z),d=b.dir,n=perp(d),rot=angOf(d);
  if(b.kind==='keep')at(base,()=>keep(x,z,b.w,b.d,b.h,rot));
  else if(b.kind==='hall'||b.kind==='range')at(base,()=>hall(x,z,b.w,b.d,b.h,rot));
  else if(b.kind==='residence')at(base,()=>residence([x,z],d,n,b.w,b.d,b.h,b.floors||2));
  else if(b.kind==='chapel')at(base,()=>chapel([x,z],d,n,b.w,b.d,b.h));
  else if(b.kind==='mainTower')at(base,()=>mainTower([x,z],d,n,b.w,b.d,b.h));
  else if(b.kind==='well'&&!b.inTower)at(base,()=>well(x,z))}
 // つなぎ
 for(const l of D.links){const lo=Math.min(l.ha,l.hb),g=Math.min(raw(...l.a),raw(...l.b),lo);
  if(l.kind==='stairs')stairs(l.a,l.b,l.ha,l.hb,g-.5);else if(l.kind==='ramp')ramp(l.a,l.b,l.ha,l.hb,g-.5);
  else if(l.kind==='bridge')bridge(l.a,l.b,l.ha,false);else if(l.kind==='drawbridge')bridge(l.a,l.b,l.ha,true);
  else if(l.kind==='covered')covered(l.a,l.b,l.ha,l.hb,gy)}
 // 地面の工事: 郭の縁の石垣
 for(const w of D.works)if(w.kind==='retaining'){const wd=D.wards.find(x=>x.id===w.ward);if(!wd)continue;const c=centroid(wd.poly),m=[(w.a[0]+w.b[0])/2-c[0],(w.a[1]+w.b[1])/2-c[1]],L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])||1;
  let n=[(w.b[1]-w.a[1])/L,-(w.b[0]-w.a[0])/L];if(n[0]*m[0]+n[1]*m[1]<0)n=[-n[0],-n[1]];
  const sh=(p,k)=>[p[0]+n[0]*k,p[1]+n[1]*k];plinth(sh(w.a,.8),sh(w.b,.8),n,1.6,wd.floor-w.h-1,wd.floor+.15)}
 // 町: 道と家
 if(D.town){for(const s of D.town.streets){const L=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]),d=[(s.b[0]-s.a[0])/L,(s.b[1]-s.a[1])/L],n=perp(d),k=Math.ceil(L/8);
   for(let i=0;i<k;i++){const P=PP(s.a,d,n,L*i/k,0,0),Q=PP(s.a,d,n,L*(i+1)/k,0,0),y0=gy(P[0],P[2])+.12,y1=gy(Q[0],Q[2])+.12,c=(ss,t,y)=>PP(s.a,d,n,ss,t,y);
    poly('cobble',[c(L*i/k,-s.w/2,y0),c(L*(i+1)/k,-s.w/2,y1),c(L*(i+1)/k,s.w/2,y1),c(L*i/k,s.w/2,y0)])}}
  D.town.lots.forEach((t,i)=>{const[x,z]=t.pos,f=t.face,d=[-f[1],f[0]],H=6+((i*37)%4),g=minAround(x,z,5);at(g-.3,()=>house([x,z],d,f,t.w,t.d,H+(raw(x,z)-g),farOf(x,z)))})}
 let tri=0;for(const k of MAT_KEYS)tri+=G[k].p.length/9;
 return{tri:Math.round(tri),count:{...COUNT}}}
export {at,segD,plinth,openTower,gable,residence,chapel,mainTower,well,stairs,ramp,bridge,covered,house};
