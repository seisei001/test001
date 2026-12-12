// 城を自動で組む: 工程2〜4(立地を読む・郭の骨組み・細部)。3Dの道具を使わない。
// 入れるもの: 型(立地と並べ方)・規模・種・地面。出すもの: 城の設計図(位置はすべてm)。
import {rng,hAt,wAt,inside,slopeAt,makeTerrain} from './castle_terrain.js';
import {GRID} from './parts_common.js';
// 町の区画を共通の格子(1マス GRID.cell=2m)にそろえる(12-12 ユーザー決定「共通の格子は1マス幅2m」・第2弾の依頼③)。
// 格子は通りごとに取る: 通りの始点から通りに沿って測る位置と、通りの中心線から横へ測る位置を、どちらも2mの倍数にする。
// 区画の幅・奥行きは2mの倍数へ切り上げる(いまの家が入らなくならないように)。間隔は2mの倍数で、元の間隔と重なりの検査の距離の両方以上。
// 返す物: w・d=区画の幅と奥行き、gap=間隔、e0=通りに沿った最初の区画の端、front=区画の前の端(中心線から)、off=区画の中心までの横の距離。
// s0=元の最初の区画の中心(そこより手前には置かない)、stw=通りの幅、hitR=重なりの検査の距離。
export const gridUp=(v,c=GRID.cell)=>Math.ceil(v/c-1e-9)*c;
export function lotGrid(lw,ld,gap,stw,s0,hitR){const c=GRID.cell,w=gridUp(lw),d=gridUp(ld);
 return{w,d,gap:gridUp(Math.max(gap,hitR)),e0:gridUp(s0-w/2),front:gridUp(stw/2+1),get off(){return this.front+d/2}}}
// いま組んでいる地面(大きさが地形ごとに違うので、道具はこれを読む)
let CT=null;export function setCT(T){CT=T}export function getCT(){return CT}

// ---- 型と規模 ----
// 型ごとに、立地・郭の並べ方・街との関係・使う地形が決まる(第1段の範囲)
export const TYPES={
 summit:{name:'山頂の段々の城',site:'山頂',arr:'nested',arrName:'入れ子と段',town:'城だけ',terrain:'hill',ref:'large'},
 spur:{name:'岬の城',site:'岬の突端',arr:'linear',arrName:'一列に連なる',town:'城だけ',terrain:'spur',ref:'small'},
 water:{name:'四角い中庭の水城',site:'平地の水辺',arr:'square',arrName:'四角い中庭の館',town:'城だけ',terrain:'flat',ref:'mid'},
 town:{name:'地形に沿う城壁都市',site:'川岸',arr:'town',arrName:'城と町の囲い',town:'地形に沿う城壁都市',terrain:'slope',ref:'town'}};
export const SCALES={small:'小さな城',mid:'中くらいの城',large:'大城郭',town:'城壁都市'};
// 規模ごとの寸法(案)
const DIM={
 small:{wallH:8,wallT:2.5,towerR:4.5,towerUp:5,gateW:7},
 mid:{wallH:10,wallT:3,towerR:5,towerUp:6,gateW:8},
 large:{wallH:11,wallT:3.4,towerR:5.5,towerUp:7,gateW:9},
 town:{wallH:10,wallT:3,towerR:5,towerUp:6,gateW:8}};
const TOWN_WALL={wallH:7,wallT:1.8,towerR:4,towerUp:3.5,gateW:8};

// ---- 幾何の道具 ----
export const r1=v=>Math.round(v*10)/10;
export function area(P){let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}return Math.abs(a)/2}
export function perimeter(P){let L=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];L+=Math.hypot(q[0]-p[0],q[1]-p[1])}return L}
export function centroid(P){let x=0,z=0;for(const p of P){x+=p[0];z+=p[1]}return[x/P.length,z/P.length]}
export function pointIn(P,x,z){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
export const dirv=a=>[Math.cos(a),Math.sin(a)];
export const angOf=v=>Math.atan2(v[1],v[0]);
export function angDiff(a,b){let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return Math.abs(d)}
// 角の数を減らす(線から外れの小さい点を落とす)。閉じた形
export function simplify(P,maxPts){let tol=1;let Q=P;
 const dp=(pts,t)=>{if(pts.length<3)return pts;let m=0,k=0;const a=pts[0],b=pts[pts.length-1];
  for(let i=1;i<pts.length-1;i++){const d=segD(pts[i],a,b);if(d>m){m=d;k=i}}
  if(m>t){const L=dp(pts.slice(0,k+1),t),R=dp(pts.slice(k),t);return L.slice(0,-1).concat(R)}return[a,b]};
 // 閉じた形は、いちばん離れた2点で切って2本の線にする
 let fi=0,fj=0,fm=0;for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const d=Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1]);if(d>fm){fm=d;fi=i;fj=j}}
 for(let it=0;it<40;it++){const A=P.slice(fi,fj+1),B=P.slice(fj).concat(P.slice(0,fi+1));Q=dp(A,tol).slice(0,-1).concat(dp(B,tol).slice(0,-1));if(Q.length<=maxPts)break;tol*=1.3}
 return Q}
export function segD(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz;let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t)}
// 中心から放射状に歩き、ok が成り立つ最後の所までを形にする
export function radial(C,K,maxR,ok,inset,minR){const R=[];for(let k=0;k<K;k++){const d=dirv(2*Math.PI*k/K);let r=0;
  const st=Math.max(2,CT.step/2);for(let s=st;s<=maxR;s+=st){const x=C[0]+d[0]*s,z=C[1]+d[1]*s;if(!inside(CT,x,z)||!ok(x,z))break;r=s}R.push(r)}
 // とがりを抑える(となりとの真ん中の値)
 const S=R.map((r,k)=>{const a=R[(k+K-1)%K],b=R[(k+1)%K];return[a,r,b].sort((p,q)=>p-q)[1]});
 return S.map(r=>Math.max(minR||0,r-inset))}
export function ringPts(C,K,R){return R.map((r,k)=>{const d=dirv(2*Math.PI*k/K);return[C[0]+d[0]*r,C[1]+d[1]*r]})}
// 形の縁で、中心から向き a の線が当たる点
export function hitEdge(P,C,a){const d=dirv(a);let best=null,bt=1e9;
 for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],ex=q[0]-p[0],ez=q[1]-p[1],den=d[0]*ez-d[1]*ex;if(Math.abs(den)<1e-9)continue;
  const t=((p[0]-C[0])*ez-(p[1]-C[1])*ex)/den,u=((p[0]-C[0])*d[1]-(p[1]-C[1])*d[0])/den;if(t>0&&u>=0&&u<=1&&t<bt){bt=t;best={pt:[C[0]+d[0]*t,C[1]+d[1]*t],edge:i,u}}}
 return best}
// いちばん小さい外接長方形(長さと幅)
export function obb(P){let best=null;for(let k=0;k<180;k++){const a=Math.PI*k/180,c=Math.cos(a),s=Math.sin(a);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  for(const p of P){const u=p[0]*c+p[1]*s,v=-p[0]*s+p[1]*c;x0=Math.min(x0,u);x1=Math.max(x1,u);z0=Math.min(z0,v);z1=Math.max(z1,v)}
  const ar=(x1-x0)*(z1-z0);if(!best||ar<best.ar)best={ar,len:Math.max(x1-x0,z1-z0),wid:Math.min(x1-x0,z1-z0)}}return best}
export function median(a){if(!a.length)return 0;const s=[...a].sort((p,q)=>p-q);return s[Math.floor(s.length/2)]}
export function insetPoly(P,d){const C=centroid(P);return P.map(p=>{const v=[p[0]-C[0],p[1]-C[1]],L=Math.hypot(...v)||1;return[p[0]-v[0]/L*d,p[1]-v[1]/L*d]})}

// ---- 工程2: 立地を読む ----
// 攻め手の向き: 中心から外を見て、地面がいちばんゆるやかに続く向き(15m下がるまでの距離が長い向き)。水は止まる
export function attackDir(T,C,R,drop=15){const K=32,top=hAt(T,...C),L=[],sc=T.size/512;
 for(let k=0;k<K;k++){const a=2*Math.PI*k/K,d=dirv(a);let s=0;for(s=4*sc;s<=260*sc;s+=4*sc){const x=C[0]+d[0]*s,z=C[1]+d[1]*s;if(!inside(T,x,z)||wAt(T,x,z)||hAt(T,x,z)<top-drop)break}L.push({a,s})}
 const m=Math.max(...L.map(o=>o.s)),cand=L.filter(o=>o.s>=m*.95);
 // 同じくらいの向きが並ぶときは、そのまとまりの中から種で選ぶ
 return cand[Math.floor(R()*cand.length)].a}
export function highest(T,test){let best=null;const st=Math.max(4,T.step*2);for(let z=-T.half+st;z<T.half-st;z+=st)for(let x=-T.half+st;x<T.half-st;x+=st){if(test&&!test(x,z))continue;if(wAt(T,x,z))continue;const h=hAt(T,x,z);if(!best||h>best.h)best={x,z,h}}return[best.x,best.z]}
export function nearWater(T,x,z,r){for(let k=0;k<16;k++){const d=dirv(2*Math.PI*k/16);for(let s=4;s<=r;s+=4)if(wAt(T,x+d[0]*s,z+d[1]*s))return true}return false}

// ---- 工程3: 郭の骨組み ----
export function wardsNested(T,C,scale,R){// 頂上から等高線を段の高さごとに取る
 const n=scale==='small'?1:scale==='mid'?2:3+Math.floor(R()*2),step=n>3?8:8+Math.floor(R()*5),top=hAt(T,...C),K=36;
 const wards=[];let prev=null;
 for(let k=0;k<n;k++){const lv=top-5-step*k;let Rr=radial(C,K,200,(x,z)=>hAt(T,x,z)>=lv&&!wAt(T,x,z)&&slopeAt(T,x,z)<1.2,3,14);
  if(prev)Rr=Rr.map((r,i)=>Math.max(r,prev[i]+10));prev=Rr;
  wards.push({poly:simplify(ringPts(C,K,Rr),6+Math.min(6,2*k+2)),level:lv})}
 return{wards,step}}
export function wardsLinear(T,C,attack,scale,R){// 尾根の背骨に沿って、先から根元へ郭を区切る
 const n=scale==='small'?1:scale==='mid'?2:3,toNeck=dirv(attack),toTip=[-toNeck[0],-toNeck[1]],side=[-toNeck[1],toNeck[0]],top=hAt(T,...C);
 // 先: 中心から先へ、高さが保たれる所まで
 let tip=0;for(let s=2;s<200;s+=2){const x=C[0]+toTip[0]*s,z=C[1]+toTip[1]*s;if(hAt(T,x,z)<top-8||slopeAt(T,x,z)>1.2)break;tip=s}
 const lens=[60+Math.floor(R()*20)];for(let k=1;k<n;k++)lens.push(50+Math.floor(R()*20));
 const wards=[];let s0=-(tip-3);
 for(let k=0;k<n;k++){const s1=s0+lens[k],L=[],Rt=[];
  for(let s=s0;s<=s1+.01;s+=(s1-s0)/8){const cx=C[0]+toNeck[0]*s,cz=C[1]+toNeck[1]*s,hc=hAt(T,cx,cz),w=sgn=>{let r=0;for(let t=2;t<80;t+=2){const x=cx+side[0]*t*sgn,z=cz+side[1]*t*sgn;if(hAt(T,x,z)<hc-6||slopeAt(T,x,z)>1.2||wAt(T,x,z))break;r=t}return Math.max(8,r-3)};
   L.push([cx+side[0]*w(1),cz+side[1]*w(1)]);Rt.push([cx-side[0]*w(-1),cz-side[1]*w(-1)])}
  wards.push({poly:simplify(L.concat(Rt.reverse()),12),s0,s1});s0=s1}
 return{wards,neck:s0,toNeck,side}}
export function wardSquare(C,attack,scale,R){// 四角い囲み。一辺は規模で決まる。攻め手の側を前にする
 const s=scale==='small'?40:scale==='mid'?55:70,ac=s*(1+R()*.1),f=dirv(attack),sd=[-f[1],f[0]];
 const P=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>[C[0]+f[0]*s/2*a+sd[0]*ac/2*b,C[1]+f[1]*s/2*a+sd[1]*ac/2*b]);
 return{poly:P,along:s,across:ac,f,sd}}

// ---- 工程4: 細部 ----
// 囲いの塔: 30度より大きく曲がる角には必ず置き、その間は間隔 sp でほぼ等分
export function placeTowers(P,sp){const N=P.length,corner=[];
 for(let i=0;i<N;i++){const a=P[(i+N-1)%N],b=P[i],c=P[(i+1)%N],t=angDiff(angOf([b[0]-a[0],b[1]-a[1]]),angOf([c[0]-b[0],c[1]-b[1]]));corner.push(t>Math.PI/6)}
 if(!corner.some(x=>x))corner[0]=true;
 // 角の塔を起点に、周りを歩く長さで位置を持つ
 const cum=[0];for(let i=0;i<N;i++){const p=P[i],q=P[(i+1)%N];cum.push(cum[i]+Math.hypot(q[0]-p[0],q[1]-p[1]))}
 const L=cum[N],pos=[];const idx=corner.map((c,i)=>c?i:-1).filter(i=>i>=0);
 for(let k=0;k<idx.length;k++){const a=cum[idx[k]],b=k+1<idx.length?cum[idx[k+1]]:L+cum[idx[0]],n=Math.max(1,Math.round((b-a)/sp));
  for(let j=0;j<n;j++)pos.push({s:(a+(b-a)*j/n)%L,corner:j===0})}
 return{pos,L,cum}}
function ptAt(P,cum,s){const N=P.length,L=cum[N];s=((s%L)+L)%L;for(let i=0;i<N;i++)if(s<=cum[i+1]){const p=P[i],q=P[(i+1)%N],t=(s-cum[i])/((cum[i+1]-cum[i])||1);return{pt:[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],edge:i}}return{pt:P[0],edge:0}}
function sOfHit(cum,h){return cum[h.edge]+(cum[h.edge+1]-cum[h.edge])*h.u}
// 1つの囲いを組む: 塔・門・城壁(周りの長さの順に並べて、間を城壁でつなぐ)
export function enclose(D,ward,P,C,o){const {pos,L,cum}=placeTowers(P,o.sp);let items=pos.map(p=>({s:p.s,k:'tower',corner:p.corner}));
 for(const g of o.gates){const h=hitEdge(P,C,g.a);if(!h)continue;const s=sOfHit(cum,h);
  // 門の近く(8m以内)の塔は門に置き換える
  items=items.filter(it=>{const d=Math.min(Math.abs(it.s-s),L-Math.abs(it.s-s));return d>Math.max(8,o.sp*.35)});items.push({s,k:'gate',g})}
 items.sort((a,b)=>a.s-b.s);
 const out=[];for(const it of items){const {pt,edge}=ptAt(P,cum,it.s),e0=P[edge],e1=P[(edge+1)%P.length],tg=[e1[0]-e0[0],e1[1]-e0[1]],tl=Math.hypot(...tg)||1;
  const dir=[tg[0]/tl,tg[1]/tl];let nrm=[dir[1],-dir[0]];const m=[pt[0]-C[0],pt[1]-C[1]];if(nrm[0]*m[0]+nrm[1]*m[1]<0)nrm=[-nrm[0],-nrm[1]];
  if(it.k==='tower'){const t={id:'t'+D.towers.length,ward,pos:[r1(pt[0]),r1(pt[1])],shape:o.towerShape(it),r:o.dim.towerR,h:o.dim.wallH+o.dim.towerUp,s:r1(it.s),enc:o.enc};D.towers.push(t);out.push({s:it.s,id:t.id,kind:'tower',pt,r:t.r})}
  else{const g={id:'g'+D.gates.length,ward,pos:[r1(pt[0]),r1(pt[1])],dir:[r1(dir[0]*1000)/1000,r1(dir[1]*1000)/1000],out:[r1(nrm[0]*1000)/1000,r1(nrm[1]*1000)/1000],kind:it.g.kind,forecourt:!!it.g.forecourt,from:it.g.from,to:ward,w:it.g.w||o.dim.gateW,h:o.dim.wallH+3,s:r1(it.s),enc:o.enc};if(it.g.extra)Object.assign(g,it.g.extra);D.gates.push(g);out.push({s:it.s,id:g.id,kind:'gate',pt,r:g.w/2})}}
 // 城壁: となりどうしの間。間に形の角があれば、そこで折る
 for(let i=0;i<out.length;i++){const a=out[i],b=out[(i+1)%out.length];let sa=a.s,sb=b.s;if(sb<=sa)sb+=L;const pts=[a.pt];
  for(let v=0;v<P.length*2;v++){const sv=cum[v%P.length]+(v>=P.length?L:0);if(sv>sa+.5&&sv<sb-.5)pts.push(P[v%P.length])}pts.push(b.pt);
  for(let j=0;j<pts.length-1;j++){const p=pts[j],q=pts[j+1],d=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...d);if(l<1)continue;let n=[d[1]/l,-d[0]/l];const m=[(p[0]+q[0])/2-C[0],(p[1]+q[1])/2-C[1]];if(n[0]*m[0]+n[1]*m[1]<0)n=[-n[0],-n[1]];
   D.walls.push({id:'w'+D.walls.length,ward,a:[r1(p[0]),r1(p[1])],b:[r1(q[0]),r1(q[1])],out:[r1(n[0]*1000)/1000,r1(n[1]*1000)/1000],h:o.dim.wallH,t:o.dim.wallT,walk:true,shield:false,cutA:j===0?a.r*.75:0,cutB:j===pts.length-2?b.r*.75:0,enc:o.enc})}}
 return out}
// 郭の縁の石垣: 外の地面が床より1.5m以上低い辺
export function retaining(D,T,ward,P,C,floor){for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],m=[(p[0]+q[0])/2,(p[1]+q[1])/2],d=[m[0]-C[0],m[1]-C[1]],l=Math.hypot(...d)||1;
  let low=[];for(let t=.1;t<=.9;t+=.2){const x=p[0]+(q[0]-p[0])*t+d[0]/l*5,z=p[1]+(q[1]-p[1])*t+d[1]/l*5;low.push(floor-Math.max(0,hAt(T,x,z)))}
  const hh=median(low);if(hh>1.5)D.works.push({kind:'retaining',ward,a:[r1(p[0]),r1(p[1])],b:[r1(q[0]),r1(q[1])],h:r1(hh)})}}
export function bld(D,kind,ward,pos,dir,w,d,floors,h,extra){D.buildings.push(Object.assign({id:'b'+D.buildings.length,kind,ward,pos:[r1(pos[0]),r1(pos[1])],dir:[r1(dir[0]*1000)/1000,r1(dir[1]*1000)/1000],w,d,floors,h},extra||{}))}
// 郭の縁から内へ入った所(向き a の側)
export function innerSpot(P,C,a,inn){const h=hitEdge(P,C,a);if(!h)return C;const v=[C[0]-h.pt[0],C[1]-h.pt[1]],l=Math.hypot(...v)||1;return[h.pt[0]+v[0]/l*inn,h.pt[1]+v[1]/l*inn]}

// ---- 設計図を作る ----
export function generate(opt){const type=opt.type,TY=TYPES[type],scale=opt.scale||TY.ref,seed=opt.seed>>>0||1;
 const T=opt.terrain||makeTerrain(TY.terrain,seed);setCT(T);
 const R2=rng(seed,2),R3=rng(seed,3),R4=rng(seed,4);// 工程ごとの乱数の流れ
 const dim=DIM[scale]||DIM.mid;
 const D={version:1,type,typeName:TY.name,site:TY.site,arrangement:TY.arr,arrangementName:TY.arrName,townRel:TY.town,scale,scaleName:SCALES[scale],seed,terrain:T.kind,
  center:null,attack:null,wards:[],walls:[],towers:[],gates:[],buildings:[],links:[],works:[],town:null};
 // 工程2
 let C;
 if(type==='summit')C=highest(T);
 else if(type==='spur')C=highest(T,(x,z)=>x>-90);
 else if(type==='water'){const x=Math.round((R2()*2-1)*60);let e=-T.half;while(e<T.half&&wAt(T,x,e))e+=2;C=[x,e+125]}
 else C=highest(T,(x,z)=>nearWater(T,x,z,44));
 const attack=type==='spur'?attackDir(T,C,R2):attackDir(T,C,R2);
 D.center=[r1(C[0]),r1(C[1])];D.attack=r1(attack*1000)/1000;
 const A=attack,inner=(k,n)=>A+(k%2?1:-1)*(Math.PI*(.25+.14*R4()));
 // 工程3と4
 if(TY.arr==='nested'){const {wards,step}=wardsNested(T,C,scale,R3),n=wards.length;
  wards.forEach((w,k)=>{const P=w.poly,prevP=k?wards[k-1].poly:null;let fl=[];
   for(const p of P){for(let t=.15;t<1;t+=.2){const x=C[0]+(p[0]-C[0])*t,z=C[1]+(p[1]-C[1])*t;if(!prevP||!pointIn(prevP,x,z))fl.push(hAt(T,x,z))}}
   w.floor=median(fl)});
  for(let k=1;k<n;k++)if(wards[k-1].floor<wards[k].floor+3)wards[k-1].floor=wards[k].floor+3;
  // 内から外へ並んでいるので、外から何番目かを付ける
  wards.forEach((w,k)=>D.wards.push({id:'k'+k,ring:n-1-k,poly:w.poly.map(p=>[r1(p[0]),r1(p[1])]),floor:r1(w.floor),inside:k?'k'+(k-1):null}));
  wards.forEach((w,k)=>{const outer=k===n-1,gates=[outer?{a:A,kind:'main',forecourt:scale!=='small',from:'外'}:{a:inner(k),kind:'inner',from:'k'+(k+1)}];
   if(k===0&&n>1)gates[0]={a:inner(0),kind:'inner',from:'k1'};if(outer&&n>1)gates.push({a:A+Math.PI,kind:'postern',from:'外'});
   enclose(D,'k'+k,w.poly,C,{sp:25+Math.floor(R4()*11),gates,dim:k===0?dim:{...dim,wallH:dim.wallH-1},towerShape:()=>'round',enc:'k'+k});
   retaining(D,T,'k'+k,w.poly,C,w.floor)});
  // 建物: 天守はいちばん奥の郭のいちばん高い所、居館は攻め手と反対の壁ぞい
  const P0=wards[0].poly,f0=wards[0].floor;bld(D,'keep','k0',C,dirv(A),21,21,0,27);
  const back=A+Math.PI,rs=innerSpot(P0,C,back,dim.wallT+6),tg=dirv(back+Math.PI/2),fl=scale==='large'?5:scale==='mid'?4:3;
  bld(D,'residence','k0',rs,tg,24,10,fl,fl*3.5);
  const hw=n>1?'k1':'k0',P1=wards[n>1?1:0].poly;bld(D,'hall',hw,innerSpot(P1,C,A+Math.PI/2,dim.wallT+12),dirv(A),26,9,1,8.5);
  bld(D,'chapel','k0',innerSpot(P0,C,A-Math.PI/2,dim.wallT+8),dirv(A),14,8,1,10);bld(D,'well','k0',[C[0]+dirv(A)[0]*16,C[1]+dirv(A)[1]*16],[1,0],3,3,0,1);
  if(scale==='large'){const tw=D.towers.filter(t=>t.ward==='k0').sort((a,b)=>Math.hypot(a.pos[0]-C[0],a.pos[1]-C[1])-Math.hypot(b.pos[0]-C[0],b.pos[1]-C[1]))[0];
   if(tw)D.links.push({kind:'covered',a:[r1(C[0]),r1(C[1])],b:tw.pos,ha:r1(f0+14),hb:r1(f0+dim.wallH)})}
 }
 else if(TY.arr==='linear'){const {wards,neck,toNeck,side}=wardsLinear(T,C,A,scale,R3),n=wards.length;
  wards.forEach(w=>{const fl=[];for(const p of w.poly)fl.push(hAt(T,(p[0]+C[0]+toNeck[0]*(w.s0+w.s1)/2)/2,(p[1]+C[1]+toNeck[1]*(w.s0+w.s1)/2)/2));w.floor=median(fl)});
  for(let k=1;k<n;k++)if(wards[k-1].floor<wards[k].floor)wards[k-1].floor=wards[k].floor+2;
  wards.forEach((w,k)=>D.wards.push({id:'k'+k,ring:n-1-k,poly:w.poly.map(p=>[r1(p[0]),r1(p[1])]),floor:r1(w.floor),inside:k?'k'+(k-1):null}));
  wards.forEach((w,k)=>{const outer=k===n-1,Ck=centroid(w.poly),gates=[];
   if(outer)gates.push({a:A,kind:'main',forecourt:scale!=='small',from:'外'});
   else gates.push({a:A+(k%2?.35:-.35),kind:'inner',from:'k'+(k+1)});
   const ws=D.walls.length,wt=D.towers.length;enclose(D,'k'+k,w.poly,Ck,{sp:25+Math.floor(R4()*11),gates,dim,towerShape:()=>'round',enc:'k'+k});
   // 内側の郭と分け合う辺(先を向く辺)は、内側の郭の壁がすでにあるので作らない
   if(k>0){const tip=[-toNeck[0],-toNeck[1]],bd=D.wards[k-1].poly,near=(x,z)=>bd.some((p,i)=>segD([x,z],p,bd[(i+1)%bd.length])<6);
    D.walls=D.walls.filter((wl,i)=>i<ws||!(wl.out[0]*tip[0]+wl.out[1]*tip[1]>.6&&near(...wl.a)&&near(...wl.b)));
    D.towers=D.towers.filter((t,i)=>i<wt||!near(...t.pos))}
   // 首を向く壁は盾の壁(厚さ2倍・高さ1.5倍)
   if(outer)for(let i=ws;i<D.walls.length;i++){const wl=D.walls[i];if(wl.out[0]*toNeck[0]+wl.out[1]*toNeck[1]>.7){wl.shield=true;wl.t=r1(wl.t*2);wl.h=r1(wl.h*1.5)}}
   retaining(D,T,'k'+k,w.poly,Ck,w.floor)});
  // 首の堀
  const nc=[C[0]+toNeck[0]*(neck+10),C[1]+toNeck[1]*(neck+10)];
  D.works.push({kind:'neckDitch',a:[r1(nc[0]+side[0]*45),r1(nc[1]+side[1]*45)],b:[r1(nc[0]-side[0]*45),r1(nc[1]-side[1]*45)],w:15,depth:8});
  const mg=D.gates.find(g=>g.kind==='main');if(mg){const o=[mg.pos[0]+toNeck[0]*4,mg.pos[1]+toNeck[1]*4],e=[mg.pos[0]+toNeck[0]*24,mg.pos[1]+toNeck[1]*24],hf=D.wards[n-1].floor;
   D.links.push({kind:'bridge',a:[r1(o[0]),r1(o[1])],b:[r1(e[0]-toNeck[0]*6),r1(e[1]-toNeck[1]*6)],ha:hf,hb:hf});D.links.push({kind:'drawbridge',a:[r1(e[0]-toNeck[0]*6),r1(e[1]-toNeck[1]*6)],b:[r1(e[0]),r1(e[1])],ha:hf,hb:hf})}
  // 主塔: いちばん奥の郭の先寄り(いちばん高い岩)
  const P0=wards[0].poly,mt=[C[0]-toNeck[0]*10,C[1]-toNeck[1]*10];bld(D,'mainTower','k0',mt,toNeck,22,12,0,45);
  bld(D,'residence','k0',innerSpot(P0,centroid(P0),A+Math.PI/2,dim.wallT+5),toNeck,20,9,scale==='small'?3:4,(scale==='small'?3:4)*3.5);
  bld(D,'chapel','k0',innerSpot(P0,centroid(P0),A-Math.PI/2,dim.wallT+5),toNeck,12,7,1,9);bld(D,'well','k0',centroid(P0),[1,0],3,3,0,1);
 }
 else if(TY.arr==='square'){const q=wardSquare(C,A,scale,R3),P=q.poly,fl=median(P.map(p=>hAt(T,...p)).concat([hAt(T,...C)]));
  D.wards.push({id:'k0',ring:0,poly:P.map(p=>[r1(p[0]),r1(p[1])]),floor:r1(fl),inside:null});
  const gates=[{a:A,kind:'main',forecourt:scale!=='small',from:'外'},{a:A+Math.PI,kind:'postern',from:'外'}];
  enclose(D,'k0',P,C,{sp:25+Math.floor(R4()*11),gates,dim,towerShape:it=>it.corner?'round':'square',enc:'k0'});
  // 堀: 囲みの約2.8倍×2.1倍(手本の比)。外の端に跳ね橋
  const mw=q.across*2.8,ml=q.along*2.1,f=q.f,sd=q.sd,M=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>[C[0]+f[0]*ml/2*a+sd[0]*mw/2*b,C[1]+f[1]*ml/2*a+sd[1]*mw/2*b]);
  D.works.push({kind:'moat',outer:M.map(p=>[r1(p[0]),r1(p[1])]),inner:insetPoly(P,-3).map(p=>[r1(p[0]),r1(p[1])]),depth:2,water:true,w:r1(Math.min(mw-q.across,ml-q.along)/2)});
  // 川へ水を引く水路
  const mz=Math.min(...M.map(p=>p[1]));let e=mz;while(e>-T.half&&!wAt(T,C[0],e))e-=2;D.works.push({kind:'channel',a:[r1(C[0]),r1(mz+2)],b:[r1(C[0]),r1(e-2)],w:8,depth:2});
  for(const g of D.gates){const o=g.out,a=[g.pos[0]+o[0]*4,g.pos[1]+o[1]*4],lenM=Math.abs(o[0]*f[0]+o[1]*f[1])>.5?ml/2-q.along/2:mw/2-q.across/2,b=[g.pos[0]+o[0]*(lenM-2),g.pos[1]+o[1]*(lenM-2)],c=[g.pos[0]+o[0]*(lenM+4),g.pos[1]+o[1]*(lenM+4)];
   D.links.push({kind:'bridge',a:[r1(a[0]),r1(a[1])],b:[r1(b[0]),r1(b[1])],ha:r1(fl),hb:r1(fl)});D.links.push({kind:'drawbridge',a:[r1(b[0]),r1(b[1])],b:[r1(c[0]),r1(c[1])],ha:r1(fl),hb:r1(fl)})}
  // 中庭の周りに2階建ての棟を回す(天守なし)
  for(let i=0;i<4;i++){const p=P[i],qq=P[(i+1)%4],m=[(p[0]+qq[0])/2,(p[1]+qq[1])/2],v=[C[0]-m[0],C[1]-m[1]],l=Math.hypot(...v),L=Math.hypot(qq[0]-p[0],qq[1]-p[1]);
   bld(D,'range','k0',[m[0]+v[0]/l*(dim.wallT/2+4.5),m[1]+v[1]/l*(dim.wallT/2+4.5)],[(qq[0]-p[0])/L,(qq[1]-p[1])/L],L-2*dim.towerR-4,9,2,dim.wallH-1.5)}
  const sw=D.towers.find(t=>t.shape==='round');if(sw)bld(D,'well','k0',sw.pos,[1,0],2.75,2.75,0,1,{inTower:sw.id});
  bld(D,'hall','k0',innerSpot(P,C,A+Math.PI,dim.wallT+9),dirv(A+Math.PI/2),18,9,1,dim.wallH-1);
 }
 else{// 城壁都市: 水に面した高い角に城。町の囲いは水辺から8m内側と、規模の周りの長さで切る
  const back=dirv(A+Math.PI),sd=[-back[1],back[0]],cl=100,cw=36;
  const CP=[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>[C[0]+sd[0]*cl/2*a+back[0]*cw/2*b,C[1]+sd[1]*cl/2*a+back[1]*cw/2*b]);
  const Tc=[C[0]+Math.cos(A)*150,C[1]+Math.sin(A)*150],K=40,target=1300;
  const mk=Rmax=>simplify(ringPts(Tc,K,radial(Tc,K,Rmax,(x,z)=>!wAt(T,x,z)&&!nearWater(T,x,z,8),0,10)),10);
  let lo=60,hi=420,TP=null;for(let it=0;it<22;it++){const m=(lo+hi)/2,P=mk(m);if(perimeter(P)<target)lo=m;else hi=m;TP=P}
  TP=mk(lo);
  // 城の郭(2つ、海側を奥に)
  const half=k=>k?[CP[0],[ (CP[0][0]+CP[1][0])/2,(CP[0][1]+CP[1][1])/2],[(CP[2][0]+CP[3][0])/2,(CP[2][1]+CP[3][1])/2],CP[3]]:[[ (CP[0][0]+CP[1][0])/2,(CP[0][1]+CP[1][1])/2],CP[1],CP[2],[(CP[2][0]+CP[3][0])/2,(CP[2][1]+CP[3][1])/2]];
  // 町に近い側を外の郭にする
  const dA=P=>{const c=centroid(P);return Math.hypot(c[0]-Tc[0],c[1]-Tc[1])},W0=half(0),W1=half(1),inn=dA(W0)>dA(W1)?W0:W1,out=inn===W0?W1:W0;
  const fl=P=>median(P.map(p=>hAt(T,...p)).concat([hAt(T,...centroid(P))]));let fi=fl(inn),fo=fl(out);if(fi<fo)fi=fo+1;
  D.wards.push({id:'k0',ring:1,poly:inn.map(p=>[r1(p[0]),r1(p[1])]),floor:r1(fi),inside:'k1'});
  D.wards.push({id:'k1',ring:0,poly:out.map(p=>[r1(p[0]),r1(p[1])]),floor:r1(fo),inside:null});
  const cc=centroid(CP),toT=angOf([Tc[0]-cc[0],Tc[1]-cc[1]]);
  enclose(D,'k1',out,cc,{sp:25+Math.floor(R4()*11),gates:[{a:toT,kind:'castle',from:'町'}],dim,towerShape:()=>'round',enc:'castle'});
  // 内の郭は外の郭との境の壁に門
  const ci=centroid(inn),co=centroid(out);enclose(D,'k0',inn,ci,{sp:25+Math.floor(R4()*11),gates:[{a:angOf([co[0]-ci[0],co[1]-ci[1]])+.3,kind:'inner',from:'k1'}],dim,towerShape:()=>'round',enc:'castle-inner'});
  // 町の囲い: 城の中に入る所は壁を作らない
  const nw=D.walls.length,nt=D.towers.length;
  // 町の門: 正門は攻め手の側。岸の門は水に一番近い辺(城から40m以上離す)。もう1つは正門から離れた陸の側
  const cand=[];for(let i=0;i<72;i++){const a=i*Math.PI/36,h=hitEdge(TP,Tc,a);if(!h)continue;const p=h.pt,o=[Math.cos(a),Math.sin(a)];let wd=99;for(let t=0;t<60;t+=3)if(wAt(T,p[0]+o[0]*t,p[1]+o[1]*t)){wd=t;break}
   cand.push({a,p,wd,dc:Math.min(...CP.map(q=>Math.hypot(q[0]-p[0],q[1]-p[1])))})}
  const hm=hitEdge(TP,Tc,A),pm=hm?hm.pt:Tc,far=(p,q,m)=>Math.hypot(p[0]-q[0],p[1]-q[1])>m;
  const qs=cand.filter(c=>c.dc>40&&far(c.p,pm,150)).sort((x,y)=>x.wd-y.wd||x.a-y.a),qc=qs.length?qs[Math.floor(R4()*Math.min(3,qs.length))]:null;
  const ts=cand.filter(c=>c.wd>=99&&c.dc>40&&far(c.p,pm,120)&&(!qc||far(c.p,qc.p,150))),tc=ts.length?ts[Math.floor(R4()*ts.length)]:null;
  const tg=[{a:A,kind:'main',forecourt:true,from:'外'}];if(qc)tg.push({a:qc.a,kind:'quay',from:'岸'});if(tc)tg.push({a:tc.a,kind:'town',from:'外'});
  enclose(D,'town',TP,Tc,{sp:50+Math.floor(R4()*16),gates:tg,dim:TOWN_WALL,towerShape:()=>'open',enc:'town'});
  const cIn=(x,z)=>pointIn(insetPoly(CP,-4),x,z);
  D.walls=D.walls.filter((w,i)=>i<nw||!(cIn(...w.a)&&cIn(...w.b)));D.towers=D.towers.filter((t,i)=>i<nt||!cIn(...t.pos));
  D.town={poly:TP.map(p=>[r1(p[0]),r1(p[1])]),castle:CP.map(p=>[r1(p[0]),r1(p[1])]),streets:[],lots:[]};
  // 道: 正門から城の門へ大通り、その真ん中で交わる通り
  const mg=D.gates.find(g=>g.kind==='main'),cg=D.gates.find(g=>g.kind==='castle');
  if(mg&&cg){const s0=[mg.pos[0]-mg.out[0]*6,mg.pos[1]-mg.out[1]*6],s1=[cg.pos[0]+cg.out[0]*8,cg.pos[1]+cg.out[1]*8];D.town.streets.push({a:s0.map(r1),b:s1.map(r1),w:7});
   const mid=[(s0[0]+s1[0])/2,(s0[1]+s1[1])/2],dv=[s1[0]-s0[0],s1[1]-s0[1]],dl=Math.hypot(...dv),pv=[-dv[1]/dl,dv[0]/dl];
   const hc=hitEdge(TP,mid,angOf(pv)),hd=hitEdge(TP,mid,angOf(pv)+Math.PI);if(hc&&hd)D.town.streets.push({a:hd.pt.map(r1),b:hc.pt.map(r1),w:6});
   // 区画: 通りの両側に、幅8m・奥行14m(格子にそろえて 幅8m・奥行14m・10mおき)
   const wallsT=D.walls.filter(w=>w.enc==='town'||w.enc==='castle'||w.enc==='castle-inner');
   const farFromWalls=(x,z,m)=>wallsT.every(w=>segD([x,z],w.a,w.b)>m);
   for(const st of D.town.streets){const v=[st.b[0]-st.a[0],st.b[1]-st.a[1]],L=Math.hypot(...v),u=[v[0]/L,v[1]/L],n=[-u[1],u[0]];
    const G=lotGrid(8,14,9,st.w,10,8.5);// 元は 幅8m・奥行14m・9mおき・最初の中心10m
    for(let e=G.e0;e+G.w/2<L-10;e+=G.gap)for(const sg of[1,-1]){const s=e+G.w/2,off=G.off,x=st.a[0]+u[0]*s+n[0]*off*sg,z=st.a[1]+u[1]*s+n[1]*off*sg;
     if(!pointIn(TP,x,z)||cIn(x,z)||pointIn(insetPoly(CP,-12),x,z)||!farFromWalls(x,z,10))continue;
     if(D.town.lots.some(l=>Math.hypot(l.pos[0]-x,l.pos[1]-z)<8.5))continue;
     D.town.lots.push({pos:[r1(x),r1(z)],face:[r1(-n[0]*sg*1000)/1000,r1(-n[1]*sg*1000)/1000],w:G.w,d:G.d,h:r1(hAt(T,x,z)),grid:{street:D.town.streets.indexOf(st),along:e,front:G.front*sg}})}}}
  // 城の建物
  bld(D,'residence','k0',centroid(inn),dirv(angOf(sd)),24,10,4,14);bld(D,'hall','k1',centroid(out),dirv(angOf(sd)),30,9,1,8.5);
  bld(D,'chapel','k0',[centroid(inn)[0]+back[0]*8,centroid(inn)[1]+back[1]*8],dirv(angOf(sd)),12,7,1,9);bld(D,'well','k0',[centroid(inn)[0]-back[0]*8,centroid(inn)[1]-back[1]*8],[1,0],3,3,0,1);
 }
 // 郭どうしのつなぎ: 内の門から外の郭の床へ、坂(差3m以下)か階段
 for(const g of D.gates)if(g.kind==='inner'){const wi=D.wards.find(w=>w.id===g.ward),wo=D.wards.find(w=>w.id===g.from)||wi;const a=g.pos,b=[g.pos[0]+g.out[0]*12,g.pos[1]+g.out[1]*12],dh=Math.abs(wi.floor-wo.floor);
  D.links.push({kind:dh<=3?'ramp':'stairs',a,b:[r1(b[0]),r1(b[1])],ha:wi.floor,hb:wo.floor})}
 return D}

export {makeTerrain};
