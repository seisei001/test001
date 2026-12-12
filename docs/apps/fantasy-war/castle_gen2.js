// 城を自動で組む(第2段): 31の型(実在20・異世界11)・文化・異世界の4つの柱。3Dの道具を使わない。
// 第1段の4つの型は castle_gen.js をそのまま使い(結果は第1段と同じ)、ここでは残りの型と、柱と文化を足す。
// 寸法の多くは手本の城の値から決めている(試験で手本と比べる)。位置はすべてm。
import {generate as gen1,TYPES as TYPES1,setCT,area,perimeter,centroid,pointIn,obb,dirv,angOf,r1,simplify,segD,radial,ringPts,hitEdge,median,insetPoly,nearWater,enclose,retaining,bld,innerSpot,highest,attackDir,angDiff,lotGrid,gridUp} from './castle_gen.js';
import {rng,hAt,wAt,lavaAt,inside,slopeAt,makeTerrain} from './castle_terrain.js';
import {CULTURES} from './castle_style.js';
export {area,perimeter,centroid,pointIn,obb};
const PI=Math.PI,TAU=2*PI;

// ---- 型 ----
// group: real(実在の城の形を学んだ型)・fantasy(異世界)。culture: 決まった文化(画面で替えられる)。mods: 型に初めから付く柱と飾り
const R=(o)=>Object.assign({group:'real',culture:'eu'},o);
export const TYPES={
 summit:R({...TYPES1.summit}),spur:R({...TYPES1.spur}),water:R({...TYPES1.water}),town:R({...TYPES1.town}),
 towerhouse:R({name:'塔の城',site:'小さな岩山',arr:'tower',arrName:'高い塔と小さな囲い',town:'城だけ',terrain:'knoll',ref:'small'}),
 edw:R({name:'円塔の囲い城',site:'河口の岩の高まり',arr:'rockline',arrName:'岩に沿う細長い囲い(2つの郭)',town:'城だけ',terrain:'rockshore',ref:'mid'}),
 nor:R({name:'方形天守の城',site:'川岸の台地',arr:'keepbailey',arrName:'大きな四角い天守と囲い',town:'城だけ',terrain:'plain',ref:'mid'}),
 con:R({name:'同心円の城',site:'海辺の平地',arr:'concentric',arrName:'囲いの中に高い囲い',town:'城だけ',terrain:'coastflat',ref:'mid'}),
 ridge:R({name:'尾根の連郭',site:'長い尾根',arr:'ridge',arrName:'尾根に沿って郭を連ねる',town:'城だけ',terrain:'ridge',ref:'large'}),
 hirayama:R({name:'平山城',site:'平野の中の丘',arr:'spiral',arrName:'渦巻き(郭を回り込んで登る)',town:'城下町',terrain:'hirayama',ref:'large',culture:'jp'}),
 monastery:R({name:'騎士団の城',site:'大河の岸',arr:'tripart',arrName:'高い城・中の城・低い城',town:'城だけ',terrain:'riverflat',ref:'large',culture:'eub'}),
 island:R({name:'島の城',site:'湖の小島',arr:'island',arrName:'島いっぱいの囲いと長い橋',town:'城だけ',terrain:'lake',ref:'small'}),
 palace:R({name:'宮殿と城塞',site:'谷にはさまれた細長い台地',arr:'palace',arrName:'城塞・宮殿・町を一列に',town:'城の中に町',terrain:'palacehill',ref:'large',culture:'me'}),
 citadel:R({name:'町の中の城塞',site:'町の中の盛り土の丘',arr:'citadel',arrName:'丘の上の囲いと石張りの斜面',town:'町の真ん中に城',terrain:'tell',ref:'large',culture:'me'}),
 towncastle:R({name:'城の中に町',site:'砂漠の岩山',arr:'crown',arrName:'岩山の縁を稜堡で囲む',town:'城の中に町',terrain:'crag',ref:'town',culture:'in'}),
 longwall:R({name:'長い壁の山の要塞',site:'山に囲まれた盆地',arr:'crest',arrName:'尾根の上を一周する長い壁',town:'壁の中に小さな町',terrain:'basin',ref:'huge',culture:'kr'}),
 grid:R({name:'格子の城壁都市',site:'大きな平野',arr:'grid',arrName:'四角い壁と碁盤の目の道',town:'城壁都市',terrain:'bigplain',ref:'huge',culture:'cn'}),
 hwaseong:R({name:'町と要塞の一体型',site:'山と平地と川',arr:'merged',arrName:'山と町を一つの壁で囲む',town:'城壁都市',terrain:'hwaseong',ref:'huge',culture:'kr'}),
 bam:R({name:'日干し煉瓦の城塞都市',site:'砂漠の岩の高まり',arr:'mudtown',arrName:'町の囲いと岩の上の城塞',town:'城壁都市',terrain:'desert',ref:'town',culture:'mea'}),
 star:R({name:'星形の要塞都市',site:'広い平野',arr:'star',arrName:'稜堡の九角形と放射状の道',town:'城壁都市',terrain:'starplain',ref:'huge'}),
 // 異世界(実在の手本はない。型ごとに「その型らしさ」を試験で確かめる)
 whiteking:R({group:'fantasy',name:'白亜の王城',site:'滝の落ちる高い岩山',arr:'mesa',arrName:'岩山の上に段々の郭',town:'城だけ',terrain:'whitecliff',ref:'large',culture:'fant',mods:{spire:1.9,waterfall:true}}),
 demon:R({group:'fantasy',name:'魔王の城',site:'火山の火口の縁',arr:'volcanic',arrName:'火口の縁に入れ子の郭',town:'城だけ',terrain:'volcano',ref:'large',culture:'dark',mods:{creature:true,deform:'lean',lava:true}}),
 mage:R({group:'fantasy',name:'魔導師の塔',site:'湖の小島',arr:'island',arrName:'島と一本の高い塔',town:'城だけ',terrain:'lake',ref:'small',culture:'fant',mage:{r:13,h:92},mods:{dome:true,crystal:true,deform:'twist'}}),
 academy:R({group:'fantasy',name:'魔法の学院の城',site:'平野の中の丘',arr:'branch',arrName:'真ん中の館と枝分かれした塔',town:'城だけ',terrain:'hirayama',ref:'large',culture:'fant',mods:{spire:1.5}}),
 skycastle:R({group:'fantasy',name:'空に浮かぶ城',site:'空(下は平野)',arr:'skynest',arrName:'浮島の上に入れ子の郭',town:'城だけ',terrain:'sky',ref:'mid',culture:'fant',mods:{float:true,waterfall:true,spire:1.6}}),
 floatcluster:R({group:'fantasy',name:'浮島の群れの城',site:'空(下は平野)',arr:'branch',arrName:'浮島ごとの郭を橋でつなぐ',town:'城だけ',terrain:'sky',ref:'large',culture:'fant',air:true,mods:{chains:true}}),
 bigtree:R({group:'fantasy',name:'巨木の城',site:'森',arr:'tree',arrName:'巨木の幹に段の床と枝の橋',town:'城だけ',terrain:'forest',ref:'large',culture:'wood',mods:{tree:true}}),
 cliffcastle:R({group:'fantasy',name:'崖の城',site:'大きな断崖',arr:'cliff',arrName:'崖の上・崖の棚・崖の下',town:'城だけ',terrain:'cliff',ref:'large'}),
 barrier:R({group:'fantasy',name:'結界の城塞都市',site:'広い平野',arr:'ringcity',arrName:'丸い町と真ん中の城を結界で覆う',town:'城壁都市',terrain:'starplain',ref:'town',culture:'fant',mods:{dome:true}}),
 accretion:R({group:'fantasy',name:'継ぎ足しの巨城',site:'山頂',arr:'accrete',arrName:'郭を次々に継ぎ足す',town:'城だけ',terrain:'hill',ref:'large',mods:{deform:'bulge'}}),
 overgrown:R({group:'fantasy',name:'自然に飲み込まれた城',site:'山頂',arr:'nested',arrName:'入れ子と段(崩れて木が生える)',town:'城だけ',terrain:'hill',ref:'large',base:'summit',mods:{ruin:true}})};
export const REAL=Object.keys(TYPES).filter(k=>TYPES[k].group==='real'),FANTASY=Object.keys(TYPES).filter(k=>TYPES[k].group==='fantasy');
export const SCALES={small:'小さな城',mid:'中くらいの城',large:'大城郭',town:'城壁都市',huge:'巨大な城壁都市'};
const F={small:.6,mid:.8,large:1,town:1,huge:1};
const DIM={small:{wallH:8,wallT:2.5,towerR:4.5,towerUp:5,gateW:7},mid:{wallH:10,wallT:3,towerR:5,towerUp:6,gateW:8},large:{wallH:11,wallT:3.4,towerR:5.5,towerUp:7,gateW:9},
 town:{wallH:10,wallT:3,towerR:5,towerUp:6,gateW:8},huge:{wallH:12,wallT:6,towerR:6,towerUp:4,gateW:10}};

// ---- 形の道具 ----
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],len=v=>Math.hypot(v[0],v[1]),nrm=v=>{const l=len(v)||1;return[v[0]/l,v[1]/l]},perp=v=>[-v[1],v[0]];
const rp=P=>P.map(p=>[r1(p[0]),r1(p[1])]);
// 半平面で切る(n の向きの側を残す)
function clip(P,o,n){const out=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=(a[0]-o[0])*n[0]+(a[1]-o[1])*n[1],db=(b[0]-o[0])*n[0]+(b[1]-o[1])*n[1];
 if(da>=0)out.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
 return out.filter((p,i)=>len(sub(p,out[(i+1)%out.length]))>.8)}
// 軸 u に直角な線で切り分ける(cuts は中心 C からの距離。小さい順に並んだ形を返す)
function cutAlong(P,C,u,cuts){const S=[-1e9,...cuts,1e9],out=[];for(let i=0;i<S.length-1;i++){let Q=P;if(S[i]>-1e8)Q=clip(Q,add(C,u,S[i]),u);if(S[i+1]<1e8)Q=clip(Q,add(C,u,S[i+1]),[-u[0],-u[1]]);out.push(Q)}return out}
function rect(C,u,L,W){const v=perp(u);return[[1,1],[-1,1],[-1,-1],[1,-1]].map(([a,b])=>[C[0]+u[0]*L/2*a+v[0]*W/2*b,C[1]+u[1]*L/2*a+v[1]*W/2*b])}
function octo(C,u,s,cut){const h=s/2,v=perp(u),L=[[h-cut,h],[-(h-cut),h],[-h,h-cut],[-h,-(h-cut)],[-(h-cut),-h],[h-cut,-h],[h,-(h-cut)],[h,h-cut]];return L.map(([a,b])=>[C[0]+u[0]*a+v[0]*b,C[1]+u[1]*a+v[1]*b])}
function circle(C,r,K,R0,amp=0){const ph=R0?R0()*TAU:0;return[...Array(K)].map((_,k)=>{const t=TAU*k/K,m=1+amp*Math.sin(3*t+ph);return[C[0]+Math.cos(t)*r*m,C[1]+Math.sin(t)*r*m]})}
function scaleAbout(P,C,k){return P.map(p=>[C[0]+(p[0]-C[0])*k,C[1]+(p[1]-C[1])*k])}
// 高い所の点を集める
function sampleTop(T,C,rad,lv){const st=Math.max(4,T.step*2),out=[];for(let z=C[1]-rad;z<=C[1]+rad;z+=st)for(let x=C[0]-rad;x<=C[0]+rad;x+=st){if(!inside(T,x,z)||wAt(T,x,z)||lavaAt(T,x,z))continue;if(hAt(T,x,z)>=lv)out.push([x,z])}return out}
// 点の並びのいちばん長い向き
function axisPCA(P){const c=centroid(P);let xx=0,zz=0,xz=0;for(const p of P){const dx=p[0]-c[0],dz=p[1]-c[1];xx+=dx*dx;zz+=dz*dz;xz+=dx*dz}const a=.5*Math.atan2(2*xz,xx-zz);return[Math.cos(a),Math.sin(a)]}
// 軸に沿った帯(尾根や台地の上を、両脇が drop m 下がる所まで)
function band(T,C,u,L,K,drop,minW,maxW){const v=perp(u),Lp=[],Rp=[],st=Math.max(2,T.step/2);
 for(let i=0;i<=K;i++){const s=-L/2+L*i/K,cx=C[0]+u[0]*s,cz=C[1]+u[1]*s,hc=hAt(T,cx,cz);
  const w=sg=>{let r=0;for(let t=st;t<maxW+30;t+=st){const x=cx+v[0]*t*sg,z=cz+v[1]*t*sg;if(!inside(T,x,z)||hAt(T,x,z)<hc-drop||wAt(T,x,z)||slopeAt(T,x,z)>1.2)break;r=t}return Math.max(minW,Math.min(maxW,r-2))};
  Lp.push([cx+v[0]*w(1),cz+v[1]*w(1)]);Rp.push([cx-v[0]*w(-1),cz-v[1]*w(-1)])}
 return Lp.concat(Rp.reverse())}
function hull(pts){const P=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(P.length<3)return P;const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
 for(const p of P){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(const p of P.reverse()){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
 return lo.slice(0,-1).concat(up.slice(0,-1))}
// 直線と多角形が重なる区間(道を町の中だけに引く)
function lineIn(P,p,d){const ts=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],e=sub(b,a),den=d[0]*e[1]-d[1]*e[0];if(Math.abs(den)<1e-9)continue;
  const t=((a[0]-p[0])*e[1]-(a[1]-p[1])*e[0])/den,u=((a[0]-p[0])*d[1]-(a[1]-p[1])*d[0])/den;if(u>=0&&u<1)ts.push(t)}
 ts.sort((a,b)=>a-b);const out=[];for(let i=0;i+1<ts.length;i+=2)out.push([add(p,d,ts[i]),add(p,d,ts[i+1])]);return out}
function floorOf(T,P,C){C=C||centroid(P);const fl=[hAt(T,...C)];for(const p of P)for(let t=.2;t<1;t+=.25)fl.push(hAt(T,C[0]+(p[0]-C[0])*t,C[1]+(p[1]-C[1])*t));return median(fl)}

// ---- 設計図の道具 ----
function setCA(D,C,A){D.center=[r1(C[0]),r1(C[1])];D.attack=r1(A*1000)/1000}
function addWard(D,id,ring,P,floor,insideId,extra){const w=Object.assign({id,ring,poly:rp(P),floor:r1(floor),inside:insideId||null},extra||{});D.wards.push(w);return w}
// 囲いを組む。先に組んだ囲いと重なる壁と塔は作らない(となりの郭と分け合う)
function encl(D,ward,P,C,o){const nw=D.walls.length,nt=D.towers.length,prev=o.dedupe===false?[]:D.walls.slice();
 const dim=o.noTowers?{...o.dim,towerR:.01}:o.dim;
 enclose(D,ward,P,C,{sp:o.noTowers?40:Math.min(o.sp,400),gates:o.gates||[],dim,towerShape:o.shape||(()=>'round'),enc:o.enc||ward});
 let T2=D.towers.map((t,i)=>({t,i}));if(o.noTowers)T2=T2.filter(x=>x.i<nt);
 if(prev.length){const near=(p,tol)=>prev.some(w=>segD(p,w.a,w.b)<tol);
  D.walls=D.walls.filter((w,i)=>i<nw||!(near(w.a,5)&&near(w.b,5)&&near([(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2],5)));
  T2=T2.filter(x=>x.i<nt||!near(x.t.pos,x.t.r+2))}
 D.towers=T2.map(x=>x.t);
 if(o.extraT)for(const x of T2)if(x.i>=nt)Object.assign(x.t,o.extraT);
 if(o.extraW)for(let i=0;i<D.walls.length;i++)if(D.walls[i].enc===(o.enc||ward)&&i>=nw-0)Object.assign(D.walls[i],o.extraW)}
// 町の区画: 道の両側に家を並べる(重なり・壁・水・急な斜面を避ける)
function lots(D,T,streets,o){const hitR=gridUp(o.lw)+.3,grid=new Map(),key=(x,z)=>Math.floor(x/12)+','+Math.floor(z/12);
 for(const l of D.town.lots){const k=key(...l.pos);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(l)}
 const hit=(x,z)=>{const gx=Math.floor(x/12),gz=Math.floor(z/12);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const L=grid.get((gx+i)+','+(gz+j));if(L&&L.some(l=>Math.hypot(l.pos[0]-x,l.pos[1]-z)<hitR))return true}return false};// 重なりの検査は区画の幅+0.3m
 const walls=o.walls||D.walls;
 for(const st of streets){const v=sub(st.b,st.a),L=len(v);if(L<o.lw*2)continue;const u=nrm(v),n=perp(u);let cnt=0;
  const G=lotGrid(o.lw,o.ld,o.gap,st.w,o.lw,hitR);// 格子2mにそろえた幅・奥行き・間隔・位置(castle_gen.js の lotGrid)
  for(let e=G.e0;e+G.w/2<L-o.lw/2;e+=G.gap)for(const sg of[1,-1]){if(D.town.lots.length>=o.max)return;if(o.perSt&&cnt>=o.perSt)continue;const s=e+G.w/2,off=G.off,x=st.a[0]+u[0]*s+n[0]*off*sg,z=st.a[1]+u[1]*s+n[1]*off*sg;
   if(!inside(T,x,z)||!pointIn(o.in,x,z)||(o.avoid||[]).some(P=>pointIn(P,x,z))||wAt(T,x,z)||lavaAt(T,x,z)||slopeAt(T,x,z)>(o.slope||.45))continue;
   if(o.rmax&&Math.hypot(x-o.c[0],z-o.c[1])>o.rmax)continue;
   if(walls.some(w=>segD([x,z],w.a,w.b)<(o.wallGap||9)))continue;if(hit(x,z))continue;
   cnt++;const l={pos:[r1(x),r1(z)],face:[r1(-n[0]*sg*1000)/1000,r1(-n[1]*sg*1000)/1000],w:G.w,d:G.d,h:r1(hAt(T,x,z)),grid:{street:streets.indexOf(st),along:e,front:G.front*sg}};D.town.lots.push(l);const k=key(x,z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(l)}}}
const street=(a,b,w)=>({a:rp([a])[0],b:rp([b])[0],w});
function gateBy(D,kind){return D.gates.find(g=>g.kind===kind)}
// 門の外へ、堀を渡る橋と跳ね橋
function moatBridge(D,g,outer,h,wood=true){const o=g.out;let s=4;while(s<400&&pointIn(outer,g.pos[0]+o[0]*s,g.pos[1]+o[1]*s))s+=2;
 const a=add(g.pos,o,4),b=add(g.pos,o,s-6),e=add(g.pos,o,s+2);D.links.push({kind:'bridge',a:rp([a])[0],b:rp([b])[0],ha:r1(h),hb:r1(h)});if(wood)D.links.push({kind:'drawbridge',a:rp([b])[0],b:rp([e])[0],ha:r1(h),hb:r1(h)})}

// ---- 並べ方ごとの決まり ----
const ARR={};
// 塔の城: 岩山の上に高い塔と、低い囲い(塔は置かない)
ARR.tower=(D,T,c)=>{const {R2,f,dim}=c,C=highest(T),A=attackDir(T,C,R2);setCA(D,C,A);const top=hAt(T,...C),Rm=26*f;
 const Rr=radial(C,24,Rm*2.2,(x,z)=>hAt(T,x,z)>=top-6&&!wAt(T,x,z),2,12*f).map(r=>Math.min(r,Rm)),P=simplify(ringPts(C,24,Rr),7),fl=floorOf(T,P,C);addWard(D,'k0',0,P,fl);
 encl(D,'k0',P,C,{gates:[{a:A,kind:'main',from:'外'}],dim:{...dim,wallH:4.5,wallT:1.3,towerUp:0},noTowers:true});retaining(D,T,'k0',P,C,fl);
 bld(D,'mainTower','k0',innerSpot(P,C,A+PI,dim.wallT+8),dirv(A),12,9,0,20);if(f>=.8)bld(D,'hall','k0',innerSpot(P,C,A+PI/2,dim.wallT+5),dirv(A),13,6,1,5.5);bld(D,'well','k0',innerSpot(P,C,A-PI/2,5),[1,0],2.5,2.5,0,1)};
// 円塔の囲い城: 岩の背に沿う細長い囲いを、正門の側(外の郭)と奥(内の郭)に分ける。円塔はおよそ8つ
ARR.rockline=(D,T,c)=>{const {R2,R4,f,dim}=c,C0=highest(T,(x,z)=>!nearWater(T,x,z,8)),top=hAt(T,...C0),pts=sampleTop(T,C0,220,top-5);let u=axisPCA(pts);const C=centroid(pts),A0=attackDir(T,C,R2);
 if(u[0]*Math.cos(A0)+u[1]*Math.sin(A0)<0)u=[-u[0],-u[1]];const A=angOf(u)+(R2()-.5)*.3;setCA(D,C,A);const L=125*f;
 const P=simplify(band(T,C,u,L,10,5,12*f,22*f),10),cut=L/2-L*(.56+R4()*.06),[Pin,Pout]=cutAlong(P,C,u,[cut]),ci=centroid(Pin),co=centroid(Pout);
 const fo=floorOf(T,Pout,co),fi=Math.max(floorOf(T,Pin,ci),fo+1);addWard(D,'k0',1,Pin,fi);addWard(D,'k1',0,Pout,fo,'k0');D.outline=rp(P);
 const sp=perimeter(P)/8;
 encl(D,'k0',Pin,ci,{sp,dim,gates:[{a:angOf(u),kind:'inner',from:'k1'},{a:angOf(u)+PI,kind:'postern',forecourt:true,from:'岸'}],extraT:{turret:true}});
 encl(D,'k1',Pout,co,{sp,dim,gates:[{a:angOf(u),kind:'main',forecourt:true,from:'外'}]});
 retaining(D,T,'k0',Pin,ci,fi);retaining(D,T,'k1',Pout,co,fo);
 bld(D,'hall','k1',innerSpot(Pout,co,angOf(u)+PI/2,dim.wallT+6),u,26,9,1,9);bld(D,'well','k1',co,[1,0],3,3,0,1);
 bld(D,'residence','k0',innerSpot(Pin,ci,angOf(u)-PI/2,dim.wallT+6),u,18,9,3,11);bld(D,'chapel','k0',innerSpot(Pin,ci,angOf(u)+PI/2,dim.wallT+5),u,12,7,1,9)};
// 方形天守の城: 川岸の台地に、ゆがんだ丸い囲いと、奥の角に大きな四角い天守
ARR.keepbailey=(D,T,c)=>{const {R2,R3,R4,f,dim}=c,C=highest(T,(x,z)=>nearWater(T,x,z,95)&&!nearWater(T,x,z,40)),A=attackDir(T,C,R2);setCA(D,C,A);
 const K=20,R0=55*f,ph=R3()*TAU,Rr=radial(C,K,R0*1.5,(x,z)=>!wAt(T,x,z)&&!nearWater(T,x,z,12),0,20).map((r,k)=>Math.min(r,R0*(1+.16*Math.sin(2*TAU*k/K+ph)+.08*Math.sin(3*TAU*k/K+2*ph))));
 const P=simplify(ringPts(C,K,Rr),8),fl=floorOf(T,P,C);addWard(D,'k0',0,P,fl);
 encl(D,'k0',P,C,{sp:36+Math.floor(R4()*8),dim,gates:[{a:A,kind:'main',forecourt:true,from:'外'},{a:A+PI,kind:'postern',from:'外'}],shape:()=>'square'});retaining(D,T,'k0',P,C,fl);
 const sg=R3()<.5?1:-1;bld(D,'keep','k0',innerSpot(P,C,A+PI+.55*sg,dim.wallT+17),dirv(A),21,21,0,34);
 bld(D,'hall','k0',innerSpot(P,C,A-PI/2*sg,dim.wallT+8),dirv(A),24,9,1,8);bld(D,'chapel','k0',innerSpot(P,C,A+PI/2*sg,dim.wallT+7),dirv(A),12,7,1,9);bld(D,'well','k0',add(C,dirv(A),10),[1,0],3,3,0,1)};
// 同心円の城: 高い内の囲い(四角)と低い外の囲い(八角)。外の門は内の門とずらす。堀は海につなぐ
ARR.concentric=(D,T,c)=>{const {R2,R4,f}=c;const x=Math.round((R2()*2-1)*50);let zs=0;while(zs<T.half-4&&!wAt(T,x,zs))zs+=2;const C=[x,zs-150*f],fl=hAt(T,...C),sea=PI/2;
 let A=attackDir(T,C,R2);if(angDiff(A,sea)<PI/2)A=sea+PI+(R2()-.5)*.6;setCA(D,C,A);
 const u=dirv(A),si=62*f,so=si+40*f,Pi=rect(C,u,si,si),Po=octo(C,u,so,14*f);addWard(D,'k0',1,Pi,fl+1.5);addWard(D,'k1',0,Po,fl,'k0');
 const di={wallH:13,wallT:4,towerR:6.5,towerUp:5,gateW:9},dout={wallH:7,wallT:2.5,towerR:3.6,towerUp:3,gateW:7};
 encl(D,'k0',Pi,C,{sp:si/2,dim:di,gates:[{a:A,kind:'inner',from:'k1',extra:{big:true}},{a:A+PI,kind:'inner',from:'k1',extra:{big:true}}],dedupe:false});
 const off=(R4()<.5?1:-1)*(.28+R4()*.14);encl(D,'k1',Po,C,{sp:22+Math.floor(R4()*6),dim:dout,gates:[{a:A+off,kind:'main',from:'外'},{a:A+PI-off,kind:'quay',from:'海'}],dedupe:false});
 const Mo=octo(C,u,so+44*f,36*f);D.works.push({kind:'moat',outer:rp(Mo),inner:rp(insetPoly(Po,-3)),depth:2.5,water:true,w:r1(22*f)});
 const mz=Math.max(...Mo.map(p=>p[1]));D.works.push({kind:'channel',a:[r1(C[0]),r1(mz-2)],b:[r1(C[0]),r1(zs+6)],w:10,depth:2});
 for(const g of D.gates.filter(g=>g.ward==='k1'))moatBridge(D,g,Mo,fl);
 for(let i=0;i<4;i+=2){const p=Pi[i],q=Pi[(i+1)%4],m=[(p[0]+q[0])/2,(p[1]+q[1])/2],v=nrm(sub(C,m)),L=len(sub(q,p));bld(D,'range','k0',add(m,v,di.wallT/2+5),nrm(sub(q,p)),L-2*di.towerR-14,9,2,9)}
 bld(D,'chapel','k0',add(C,perp(u),14),u,12,7,1,9);bld(D,'well','k0',add(C,u,-12),[1,0],3,3,0,1)};
// 尾根の連郭: 尾根の背に沿った長い囲いを、攻め手の端から3つの郭に分ける。真ん中に大聖堂と宮殿
ARR.ridge=(D,T,c)=>{const {R2,R3,R4,f,dim,scale}=c,Ch=highest(T),top=hAt(T,...Ch),pts=sampleTop(T,[0,0],T.half,top-10);let u=axisPCA(pts);const C=centroid(pts);if(R2()<.5)u=[-u[0],-u[1]];
 const A=angOf(u),v=perp(u);setCA(D,C,A);const n=scale==='small'?2:scale==='mid'?4:6,L=Math.min(1040*f,T.size*.7),P=simplify(band(T,C,u,L,8+n*4,10,20*f,72*f),14);
 // 尾根に沿って n 個の郭に切る(長さはほぼ同じ、少しずつ揺らす)
 const cuts=[];for(let i=1;i<n;i++)cuts.push(-L/2+L*(i/n)+(R3()-.5)*L/n*.25);const PS=cutAlong(P,C,u,cuts),cs=PS.map(p=>centroid(p));D.outline=rp(P);
 const fl=new Array(n);fl[n-1]=floorOf(T,PS[n-1],cs[n-1]);for(let i=n-2;i>=0;i--)fl[i]=Math.max(floorOf(T,PS[i],cs[i]),fl[i+1]);
 for(let i=0;i<n;i++)addWard(D,'k'+i,n-1-i,PS[i],fl[i],i?'k'+(i-1):undefined);
 const sp=60+Math.floor(R4()*15),sh=it=>it.corner?'round':'square';
 for(let i=0;i<n;i++)encl(D,'k'+i,PS[i],cs[i],{sp,dim,gates:[i<n-1?{a:A,kind:'inner',from:'k'+(i+1)}:{a:A,kind:'main',forecourt:true,from:'外'}],shape:sh});
 for(let i=0;i<n;i++)retaining(D,T,'k'+i,PS[i],cs[i],fl[i]);
 // 建物: 一番奥(高い端)に主塔と礼拝堂、二番目に大聖堂の礼拝堂と居館、途中の郭に館、入口の郭に広間と井戸
 const k1=Math.min(1,n-1),c0=cs[0],c1=cs[k1],cl=cs[n-1],L1=Math.min(90*f,L/n*.7);
 bld(D,'chapel','k0',c0,u,Math.min(36*f,L/n*.5),15,1,16);bld(D,'mainTower','k0',innerSpot(PS[0],c0,A+PI,dim.wallT+10),u,12,12,0,30);
 if(n>2){bld(D,'chapel','k1',add(c1,v,-8*f),u,L1,26*f,1,30);bld(D,'mainTower','k1',add(add(c1,u,-L1/2+8),v,14*f+6),u,12,12,0,52);bld(D,'residence','k1',innerSpot(PS[1],c1,angOf(v),dim.wallT+10),u,Math.min(70*f,L/n*.6),14,4,16)}
 for(let i=2;i<n-1;i++)bld(D,i%2?'residence':'hall','k'+i,add(cs[i],v,(i%2?1:-1)*10*f),u,Math.min(40*f,L/n*.5),12,i%2?3:1,i%2?14:9);
 bld(D,'hall','k'+(n-1),add(cl,v,-20*f),u,30,10,1,8);bld(D,'well','k'+(n-1),add(cl,v,15*f),[1,0],3,3,0,1)};
// 平山城: 丘の等高線に沿う3つの郭。門は郭ごとに回り込む(渦巻き)。本丸に天守と小天守、麓に水堀と城下町
ARR.spiral=(D,T,c)=>{const {R2,R3,R4,f,scale}=c,C=highest(T),A=attackDir(T,C,R2);setCA(D,C,A);const top=hAt(T,...C),n=scale==='small'?1:scale==='mid'?2:3;
 const levels=[top-3,top-15,9].slice(0,n),K=36,polys=[];let prev=null;
 levels.forEach((lv,k)=>{let Rr=radial(C,K,420,(x,z)=>hAt(T,x,z)>=lv&&!wAt(T,x,z),3,18+k*10);if(prev)Rr=Rr.map((r,i)=>Math.max(r,prev[i]+14));prev=Rr;polys.push(simplify(ringPts(C,K,Rr),10+k*3))});
 const fls=polys.map((P,k)=>{const fl=[];for(const p of P)for(let t=.15;t<1;t+=.2){const x=C[0]+(p[0]-C[0])*t,z=C[1]+(p[1]-C[1])*t;if(!k||!pointIn(polys[k-1],x,z))fl.push(hAt(T,x,z))}return median(fl)});
 for(let k=1;k<n;k++)if(fls[k-1]<fls[k]+3)fls[k-1]=fls[k]+3;
 polys.forEach((P,k)=>addWard(D,'k'+k,n-1-k,P,fls[k],k?'k'+(k-1):null));
 const sg=R3()<.5?1:-1,th=sg*(1.75+R4()*.45),dim={wallH:9,wallT:3,towerR:5.5,towerUp:6,gateW:8};
 polys.forEach((P,k)=>{const outer=k===n-1,a=A+(n-1-k)*th;encl(D,'k'+k,P,C,{sp:70,dim,gates:[outer?{a:A,kind:'main',forecourt:true,from:'外'}:{a,kind:'inner',from:'k'+(k+1)}],shape:()=>'yagura',dedupe:false});retaining(D,T,'k'+k,P,C,fls[k])});
 const Pout=polys[n-1];if(n===3){const Mo=insetPoly(Pout,-26);D.works.push({kind:'moat',outer:rp(Mo),inner:rp(insetPoly(Pout,-3)),depth:2,water:true,w:23});moatBridge(D,gateBy(D,'main'),Mo,fls[n-1],false)}
 const u=dirv(A),f0=fls[0];bld(D,'tenshu','k0',C,u,23,17,6,46,{base:14});
 [[PI-.9,24],[PI+.9,24],[PI,30]].forEach(([da,dd],i)=>{const p=add(C,dirv(A+da),dd);bld(D,'tenshu','k0',p,u,12,10,3,25,{base:12,small:true});D.links.push({kind:'covered',a:rp([add(C,dirv(A+da),9)])[0],b:rp([add(p,dirv(A+da+PI),5)])[0],ha:r1(f0+16),hb:r1(f0+14),watari:true})});
 if(n>1)bld(D,'hall','k1',innerSpot(polys[1],C,A+PI/2,22),u,40,16,1,9);if(n>2)bld(D,'hall','k2',innerSpot(polys[2],C,A-PI/2,28),u,34,14,1,8);
 if(n===3){const h=hitEdge(Pout,C,A),d0=len(sub(h.pt,C))+26+40,TC=add(C,u,d0+150),TP=rect(TC,u,300,420).filter(()=>true);
  D.town={poly:rp(TP),castle:null,streets:[],lots:[],open:true};const v=perp(u),st=[];
  st.push(street(add(C,u,d0-30),add(C,u,d0+300),10));for(let k=-3;k<=3;k++)if(k)st.push(street(add(add(TC,v,k*60),u,-150),add(add(TC,v,k*60),u,150),6));for(let k=-2;k<=2;k++)st.push(street(add(add(TC,u,k*60),v,-210),add(add(TC,u,k*60),v,210),6));
  D.town.streets=st;lots(D,T,st,{in:TP,avoid:[insetPoly(Pout,-30)],lw:8,ld:12,gap:9,max:520})}};
// 騎士団の城: 大河の岸に長い四角を3つに分ける(奥の高い城・中の城・入口の低い城)。郭の間に空堀
ARR.tripart=(D,T,c)=>{const {R2,R3,R4,f,dim}=c;let xb=-T.half;while(xb<T.half&&wAt(T,xb,0))xb+=2;const rot=(R2()-.5)*.12,u=dirv(PI/2+rot),v=perp(u),east=[-v[0],-v[1]];
 const Wt=262*f,Lt=550*f,C=[xb+40+Wt/2,(R2()*2-1)*60];let P=rect(C,u,Lt,Wt).map(p=>[p[0]+(R3()-.5)*16*f,p[1]+(R3()-.5)*16*f]);
 const A=angOf(east)+(R2()-.5)*.4;setCA(D,C,A);const sa=Lt/2-Lt*.19,sb=sa-Lt*.31,[Plo,Pmi,Phi]=cutAlong(P,C,u,[sb,sa]),[ch,cm,cl]=[Phi,Pmi,Plo].map(centroid);D.outline=rp(P);
 const fl=floorOf(T,P,C);addWard(D,'k0',2,Phi,fl+3);addWard(D,'k1',1,Pmi,fl+1.5,'k0');addWard(D,'k2',0,Plo,fl,'k1');
 const sh=()=>'square',d2={...dim,wallH:12};
 encl(D,'k0',Phi,ch,{sp:32,dim:d2,gates:[{a:angOf(u)+PI,kind:'inner',from:'k1'}],shape:sh});encl(D,'k1',Pmi,cm,{sp:40,dim,gates:[{a:angOf(u)+PI,kind:'inner',from:'k2'}],shape:sh});
 encl(D,'k2',Plo,cl,{sp:45,dim,gates:[{a:A,kind:'main',forecourt:true,from:'外'},{a:angOf(u)+PI,kind:'postern',from:'外'}],shape:sh});
 for(const s of[sa,sb]){const m=add(C,u,s);D.works.push({kind:'neckDitch',a:rp([add(m,v,Wt*.55)])[0],b:rp([add(m,v,-Wt*.55)])[0],w:12,depth:4})}
 const e0=add(add(C,east,Wt/2+12),u,-Lt/2),e1=add(add(C,east,Wt/2+12),u,Lt/2);D.works.push({kind:'neckDitch',a:rp([e0])[0],b:rp([e1])[0],w:14,depth:4});
 const hc=Phi.length>=4?Phi:P;for(let i=0;i<4;i++){const p=hc[i],q=hc[(i+1)%hc.length],m=[(p[0]+q[0])/2,(p[1]+q[1])/2],vv=nrm(sub(ch,m)),L=len(sub(q,p));if(L>30)bld(D,'range','k0',add(m,vv,d2.wallT/2+5),nrm(sub(q,p)),L-30,9,3,13)}
 bld(D,'mainTower','k0',innerSpot(Phi,ch,angOf(east),14),u,11,11,0,46);bld(D,'well','k0',ch,[1,0],3,3,0,1);
 bld(D,'residence','k1',innerSpot(Pmi,cm,angOf(v),dim.wallT+14),u,48,20,4,20);bld(D,'hall','k1',innerSpot(Pmi,cm,angOf(east),dim.wallT+12),u,40,15,1,14);
 bld(D,'chapel','k2',add(cl,u,-30*f),u,28,12,1,14);bld(D,'hall','k2',add(cl,east,40*f),u,40,12,1,8);bld(D,'hall','k2',add(cl,v,40*f),u,40,12,1,8);bld(D,'well','k2',cl,[1,0],3,3,0,1)};
// 島の城: 島の縁いっぱいの囲いと、いちばん近い岸へ渡る長い石の橋
ARR.island=(D,T,c)=>{const {R2,R4,dim,TY}=c,C=highest(T,(x,z)=>z>-100&&!wAt(T,x,z));let best=null;
 for(let k=0;k<32;k++){const a=TAU*k/32,d=dirv(a);let wet=false;for(let s=4;s<300;s+=2){const x=C[0]+d[0]*s,z=C[1]+d[1]*s;if(!inside(T,x,z))break;if(wAt(T,x,z))wet=true;else if(wet){if(!best||s<best.s)best={a,s};break}}}
 const A=best?best.a:-PI/2;setCA(D,C,A);const Rr=radial(C,24,90,(x,z)=>!wAt(T,x,z),2,8),P=simplify(ringPts(C,24,Rr),9),fl=floorOf(T,P,C);addWard(D,'k0',0,P,fl);
 encl(D,'k0',P,C,{sp:26+Math.floor(R4()*6),dim:{...dim,wallH:dim.wallH-1},gates:[{a:A,kind:'main',from:'岸'}],shape:it=>it.corner?'round':'square'});retaining(D,T,'k0',P,C,fl);
 const g=gateBy(D,'main');if(g){const o=g.out;let s=6;while(s<400&&wAt(T,g.pos[0]+o[0]*s,g.pos[1]+o[1]*s))s+=2;D.links.push({kind:'bridge',a:rp([add(g.pos,o,4)])[0],b:rp([add(g.pos,o,s+6)])[0],ha:r1(fl),hb:r1(fl),shore:true})}
 if(TY.mage)bld(D,'bigTower','k0',C,dirv(A),TY.mage.r*2,TY.mage.r*2,0,TY.mage.h);
 else{bld(D,'mainTower','k0',innerSpot(P,C,A+PI,dim.wallT+8),dirv(A),14,11,0,18);bld(D,'hall','k0',innerSpot(P,C,A+PI/2,dim.wallT+5),dirv(A),14,7,1,7)}
 bld(D,'well','k0',innerSpot(P,C,A-PI/2,6),[1,0],2.5,2.5,0,1)};
// 宮殿と城塞: 細長い台地を、西の城塞・宮殿・町の3つに分ける。宮殿には池のある中庭
ARR.palace=(D,T,c)=>{const {R2,R3,R4,f,dim}=c,Ch=highest(T),top=hAt(T,...Ch),pts=sampleTop(T,[0,0],T.half,top-12);let u=axisPCA(pts);if(u[0]<0)u=[-u[0],-u[1]];const C=centroid(pts),v=perp(u);
 const L=740*f,P=simplify(band(T,C,u,L,18,6,40*f,105*f),16),s1=-L/2+L*(.16+R3()*.03),s2=s1+L*(.29+R3()*.04),[P0,P1,P2]=cutAlong(P,C,u,[s1,s2]),[c0,c1,c2]=[P0,P1,P2].map(centroid);D.outline=rp(P);
 const sg=R2()<.5?1:-1,A=angOf([v[0]*sg,v[1]*sg])+(R2()-.5)*.3;setCA(D,C,A);
 const f2=floorOf(T,P2,c2),f1=Math.max(floorOf(T,P1,c1),f2),f0=Math.max(floorOf(T,P0,c0),f1)+1;addWard(D,'k0',1,P0,f0);addWard(D,'k1',1,P1,f1);addWard(D,'k2',0,P2,f2,'k1');
 const sh=()=>'square';encl(D,'k0',P0,c0,{sp:30,dim:{...dim,towerUp:9},gates:[{a:angOf(u),kind:'inner',from:'k1'}],shape:sh});
 encl(D,'k1',P1,c1,{sp:45,dim,gates:[{a:angOf(u),kind:'inner',from:'k2'}],shape:sh});encl(D,'k2',P2,c2,{sp:50,dim,gates:[{a:A,kind:'main',forecourt:true,from:'外'},{a:A+PI,kind:'postern',from:'外'}],shape:sh});
 [[P0,c0,f0],[P1,c1,f1],[P2,c2,f2]].forEach(([p,cc,ff],k)=>retaining(D,T,'k'+k,p,cc,ff));
 bld(D,'mainTower','k0',innerSpot(P0,c0,angOf(u)+PI,dim.wallT+10),u,16,16,0,27);bld(D,'well','k0',c0,[1,0],3,3,0,1);
 bld(D,'court','k1',add(c1,u,-35*f),u,36,23,1,8,{pool:[34,7]});bld(D,'court','k1',add(add(c1,u,22*f),v,-30*f),u,28,16,1,7,{pool:[6,6]});bld(D,'hall','k1',add(add(c1,u,25*f),v,45*f),u,50*f,50*f,1,15);
 bld(D,'chapel','k2',add(c2,v,30*f),u,40,18,1,16);D.town={poly:rp(P2),castle:null,streets:[],lots:[]};
 const hs=lineIn(P2,c2,u)[0]||[c2,c2],st=[street(add(hs[0],u,6),add(hs[1],u,-6),6)];for(let k=-3;k<=3;k++){const p=add(c2,u,k*45*f),seg=lineIn(P2,p,v)[0];if(seg)st.push(street(add(seg[0],v,8),add(seg[1],v,-8),4))}
 D.town.streets=st;lots(D,T,st,{in:insetPoly(P2,4),lw:8,ld:10,gap:9,max:200,wallGap:8})};
// 町の中の城塞: 盛り土の丘の上を囲み、斜面を石張りにし、麓に空堀。入口は堀を渡る橋と、斜面の途中の大きな門
ARR.citadel=(D,T,c)=>{const {R2,R4,f,dim}=c,C=highest(T),top=hAt(T,...C),A=attackDir(T,C,R2,30);setCA(D,C,A);
 const Rr=radial(C,40,330,(x,z)=>hAt(T,x,z)>=top-1.5,3,30),P=simplify(ringPts(C,40,Rr.map(r=>r*Math.min(1,f+.15))),16);addWard(D,'k0',0,P,top);
 encl(D,'k0',P,C,{sp:34+Math.floor(R4()*8),dim,gates:[{a:A,kind:'main',from:'外',extra:{big:true}}],shape:()=>'square'});
 const K=48,base=[];for(let k=0;k<K;k++){const d=dirv(TAU*k/K);let s=10;while(s<600&&hAt(T,C[0]+d[0]*s,C[1]+d[1]*s)>=3.6)s+=2;base.push(add(C,d,s))}
 D.works.push({kind:'glacis',top:rp(insetPoly(P,-2.5)),base:rp(base),h:r1(top)});const mo=scaleAbout(base,C,1.14),mi=scaleAbout(base,C,1.01);D.works.push({kind:'moat',outer:rp(mo),inner:rp(mi),depth:6,water:false,w:20});
 const g=gateBy(D,'main'),dg=nrm(sub(g.pos,C)),hb=hitEdge(base,C,angOf(dg)),rb=len(sub(hb.pt,C));let pm=g.pos;for(let s=4;s<300;s+=2){const p=add(g.pos,dg,s);if(hAt(T,...p)<=top*.55){pm=p;break}}
 const po=add(C,dg,rb*1.2);bld(D,'gatekeep',null,po,perp(dg),16,16,0,18);bld(D,'gatekeep',null,pm,perp(dg),22,18,0,20);
 D.links.push({kind:'archbridge',a:rp([add(po,dg,-9)])[0],b:rp([add(pm,dg,11)])[0],ha:r1(hAt(T,...po)+6),hb:r1(hAt(T,...pm)+6)});D.links.push({kind:'stairs',a:rp([add(pm,dg,-10)])[0],b:rp([add(g.pos,dg,5)])[0],ha:r1(hAt(T,...pm)+6),hb:r1(top)});
 const u=dirv(A),v=perp(u);bld(D,'domeHall','k0',add(C,v,-25),u,24,24,0,14);bld(D,'court','k0',add(C,v,30),u,30,22,1,7,{pool:[8,4]});bld(D,'mainTower','k0',add(add(C,v,-25),u,-18),u,5,5,0,21,{minaret:true});bld(D,'well','k0',add(C,u,-20),[1,0],3,3,0,1);
 const TP=scaleAbout(base,C,2.05).map(p=>[Math.max(-T.half+20,Math.min(T.half-20,p[0])),Math.max(-T.half+20,Math.min(T.half-20,p[1]))]);D.town={poly:rp(TP),castle:rp(mo),streets:[],lots:[],open:true};
 const st=[];for(let k=0;k<8;k++){const a=A+TAU*k/8,d=dirv(a),h1=hitEdge(mo,C,a),h2=hitEdge(TP,C,a);if(h1&&h2)st.push(street(add(h1.pt,d,6),add(h2.pt,d,-8),k?6:10))}
 const ring=scaleAbout(base,C,1.5);for(let i=0;i<ring.length;i+=2){const q=ring[(i+2)%ring.length];st.push(street(ring[i],q,5))}
 D.town.streets=st;lots(D,T,st,{in:TP,avoid:[scaleAbout(base,C,1.18)],lw:8,ld:11,gap:9,max:520})};
// 城の中に町: 岩山の縁を壁で囲み、稜堡を多く並べる。正門の外は折り返す坂と門の列。中は町と宮殿
ARR.crown=(D,T,c)=>{const {R2,R3,R4,f}=c,Ch=highest(T),top=hAt(T,...Ch),pts=sampleTop(T,Ch,T.half,top-6),C=centroid(pts),A=attackDir(T,C,R2,40);setCA(D,C,A);
 const Rr=radial(C,72,420,(x,z)=>hAt(T,x,z)>=top-4,2,40),P=scaleAbout(simplify(ringPts(C,72,Rr),40),C,f),fl=floorOf(T,P,C);
 const sg=R3()<.5?1:-1,pc=innerSpot(P,C,A+.5*sg,52*f),Q=rect(pc,dirv(A),70*f,50*f);addWard(D,'k0',1,Q,fl+4);addWard(D,'k1',0,P,fl,'k0');
 encl(D,'k1',P,C,{sp:perimeter(P)/99,dim:{wallH:8,wallT:3,towerR:4.6,towerUp:2.5,gateW:7},gates:[{a:A,kind:'main',from:'外'}]});
 encl(D,'k0',Q,pc,{sp:28,dim:{wallH:7,wallT:2,towerR:3.5,towerUp:3,gateW:6},gates:[{a:angOf(sub(C,pc)),kind:'inner',from:'k1'}]});retaining(D,T,'k1',P,C,fl);
 const g=gateBy(D,'main'),t=g.dir,o=g.out,p0=add(g.pos,o,6),path=[p0];let p=p0,dir=1;for(let i=0;i<3;i++){const q=add(add(p,t,(i?90:80)*dir),o,26);path.push(q);p=q;dir=-dir}
 for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1];D.links.push({kind:'ramp',a:rp([a])[0],b:rp([b])[0],ha:r1(i?hAt(T,...a)+1:fl),hb:r1(hAt(T,...b)+1),road:true});if(i)bld(D,'pol',null,a,nrm(sub(b,a)),12,8,0,10)}
 bld(D,'residence','k0',pc,dirv(A),40*f,14,7,26);bld(D,'court','k0',add(pc,dirv(A),-18*f),dirv(A),24,16,1,6,{pool:[5,5]});
 D.town={poly:rp(P),castle:rp(Q),streets:[],lots:[]};const st=[];const far=hitEdge(P,C,A+PI);st.push(street(add(g.pos,o,-8),C,6));if(far)st.push(street(C,add(far.pt,dirv(A),10),6));
 const sp=nrm(sub(C,g.pos));for(let k=-4;k<=4;k++){const m=add(C,sp,k*42*f);for(const seg of lineIn(insetPoly(P,6),m,perp(sp)))st.push(street(seg[0],seg[1],4))}
 for(let k=0;k<2;k++){const tp=add(C,dirv(A+PI*(.6+k*.8)),70*f);bld(D,'temple','k1',tp,dirv(A),14,10,1,9)}
 D.town.streets=st;lots(D,T,st,{in:insetPoly(P,4),avoid:[insetPoly(Q,-6)],lw:7,ld:10,gap:8.5,max:420,wallGap:7})};
// 長い壁の山の要塞: 盆地を囲む尾根の上を一周する壁。鞍部に4つの門、ほかに隠し門。盆地の底に離宮と村
ARR.crest=(D,T,c)=>{const {R2,R3,R4,f,scale}=c,g={small:.82,mid:.91,large:1,town:1,huge:1}[scale],K=180,rc=[],hc=[];
 for(let k=0;k<K;k++){const d=dirv(TAU*k/K);let br=0,bh=-1e9;for(let r=600;r<T.half-40;r+=20){const h=hAt(T,d[0]*r,d[1]*r);if(h>bh){bh=h;br=r}}rc.push(br);hc.push(bh)}
 const rs=rc.map((r,k)=>[rc[(k+K-1)%K],r,rc[(k+1)%K]].sort((a,b)=>a-b)[1]*g),P=simplify(ringPts([0,0],K,rs),110);
 const idx=[...Array(K).keys()].sort((a,b)=>hc[a]-hc[b]),pass=[];for(const i of idx){if(pass.every(j=>Math.min(Math.abs(i-j),K-Math.abs(i-j))>=K/8))pass.push(i);if(pass.length>=4)break}
 const A=TAU*pass[0]/K;setCA(D,[0,0],A);const gates=pass.map((i,k)=>({a:TAU*i/K,kind:k?'town':'main',forecourt:k<2,from:'外'}));
 for(let k=0;k<12;k++){const a=TAU*(k+.5)/12;if(pass.every(i=>angDiff(a,TAU*i/K)>.3))gates.push({a,kind:'postern',from:'外',w:3})}
 encl(D,'town',P,[0,0],{sp:260,dim:{wallH:5.5,wallT:4,towerR:4,towerUp:0,gateW:7},gates,shape:()=>'chi',enc:'town',dedupe:false});D.town={poly:rp(P),castle:null,streets:[],lots:[]};
 const hi=[...Array(K).keys()].sort((a,b)=>hc[b]-hc[a]),posts=[];for(const i of hi){if(posts.every(j=>Math.min(Math.abs(i-j),K-Math.abs(i-j))>=K/7))posts.push(i);if(posts.length>=5)break}
 for(const i of posts){const d=dirv(TAU*i/K);bld(D,'pavilion',null,[d[0]*(rs[i]-12),d[1]*(rs[i]-12)],perp(d),12,9,2,9)}
 const pc=[(R3()-.5)*240,(R3()-.5)*240],u=dirv(A),Q=rect(pc,u,170*f,120*f),fq=floorOf(T,Q,pc);addWard(D,'k0',0,Q,fq);
 encl(D,'k0',Q,pc,{dim:{wallH:3.5,wallT:1.2,towerR:.6,towerUp:0,gateW:6},noTowers:true,gates:[{a:A,kind:'castle',from:'町'}]});
 bld(D,'court','k0',add(pc,u,-20*f),u,44*f,30*f,1,7);bld(D,'court','k0',add(pc,u,30*f),u,34*f,24*f,1,6);bld(D,'pavilion','k0',add(add(pc,u,30*f),perp(u),40*f),u,10,8,1,7);
 const st=[];for(const gg of D.gates.filter(x=>x.kind==='main'||x.kind==='town'))st.push(street(add(gg.pos,gg.out,-10),pc,6));const cg=D.gates.find(x=>x.kind==='castle');
 for(let k=0;k<6;k++){const a=TAU*k/6+.3,p=add(pc,dirv(a),90),q=add(pc,dirv(a),520);st.push(street(p,q,5))}
 D.town.streets=st;lots(D,T,st,{in:P,avoid:[insetPoly(Q,-8)],lw:9,ld:12,gap:11,max:240,perSt:28,slope:.25,rmax:1050,c:pc});void cg};
// 格子の城壁都市: 東西に長い四角の壁。120mおきに壁から張り出す台(馬面)、四隅に角楼、東西南北の門に四角い前囲い。碁盤の目の道
ARR.grid=(D,T,c)=>{const {R2,f}=c,C=[r1((R2()-.5)*120),r1((R2()-.5)*120)],u=[1,0],v=[0,1],L=4230*f,W=2725*f,TP=rect(C,u,L,W),A=PI/2;setCA(D,C,A);
 D.town={poly:rp(TP),castle:null,streets:[],lots:[],blocks:[]};const dim={wallH:12,wallT:15,towerR:10,towerUp:0,gateW:12};
 encl(D,'town',TP,C,{sp:120,dim,gates:[{a:A,kind:'main',forecourt:true,from:'外'},{a:-A,kind:'town',forecourt:true,from:'外'},{a:0,kind:'town',forecourt:true,from:'外'},{a:PI,kind:'town',forecourt:true,from:'外'}],shape:it=>it.corner?'corner':'chi',enc:'town',dedupe:false});
 const Mo=rect(C,u,L+190,W+190);D.works.push({kind:'moat',outer:rp(Mo),inner:rp(rect(C,u,L+140,W+140)),depth:2.5,water:true,w:25});
 for(const g of D.gates){const a=add(g.pos,g.out,62),b=add(g.pos,g.out,104);D.links.push({kind:'bridge',a:rp([a])[0],b:rp([b])[0],ha:r1(hAt(T,...a)+1),hb:r1(hAt(T,...b)+1)})}
 const pc=[C[0]+L*.18,C[1]-W*.2],Q=rect(pc,u,600*f,500*f);addWard(D,'k0',0,Q,floorOf(T,Q,pc));
 encl(D,'k0',Q,pc,{sp:150,dim:{wallH:8,wallT:5,towerR:5,towerUp:3,gateW:8},gates:[{a:A,kind:'castle',from:'町'}],shape:it=>it.corner?'corner':'chi',dedupe:false});
 bld(D,'hall','k0',add(pc,v,-60*f),u,70,30,1,14);bld(D,'hall','k0',add(pc,v,60*f),u,60,24,1,12);bld(D,'pavilion','k0',add(pc,v,-150*f),u,26,14,2,12);
 bld(D,'bellTower',null,C,u,35,35,0,36);bld(D,'bellTower',null,[C[0]-260*f,C[1]-90*f],u,52,38,0,34);
 const st=[street(add(C,v,-W/2+24),add(C,v,W/2-24),30),street(add(C,u,-L/2+24),add(C,u,L/2-24),30)],gx=[],gz=[];const sp=300*f;
 for(let x=-L/2+sp;x<L/2-sp/2;x+=sp)gx.push(C[0]+x);for(let z=-W/2+sp;z<W/2-sp/2;z+=sp)gz.push(C[1]+z);
 const Qx0=pc[0]-300*f-20,Qx1=pc[0]+300*f+20,Qz0=pc[1]-250*f-20,Qz1=pc[1]+250*f+20,inQ=(x,z)=>x>Qx0&&x<Qx1&&z>Qz0&&z<Qz1;
 for(const x of gx){if(Math.abs(x-C[0])<sp/2)continue;const segs=[[C[1]-W/2+24,C[1]+W/2-24]];if(x>Qx0&&x<Qx1){segs[0]=[C[1]-W/2+24,Qz0];segs.push([Qz1,C[1]+W/2-24])}for(const[a,b]of segs)if(b-a>40)st.push(street([x,a],[x,b],12))}
 for(const z of gz){if(Math.abs(z-C[1])<sp/2)continue;const segs=[[C[0]-L/2+24,C[0]+L/2-24]];if(z>Qz0&&z<Qz1){segs[0]=[C[0]-L/2+24,Qx0];segs.push([Qx1,C[0]+L/2-24])}for(const[a,b]of segs)if(b-a>40)st.push(street([a,z],[b,z],12))}
 D.town.streets=st;const xs=[C[0]-L/2+30,...gx.filter(x=>Math.abs(x-C[0])>=sp/2),C[0],C[0]+L/2-30].sort((a,b)=>a-b),zs=[C[1]-W/2+30,...gz.filter(z=>Math.abs(z-C[1])>=sp/2),C[1],C[1]+W/2-30].sort((a,b)=>a-b);let n=0;
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){const x0=xs[i]+12,x1=xs[i+1]-12,z0=zs[j]+12,z1=zs[j+1]-12;if(x1-x0<40||z1-z0<40)continue;
  for(let a=0;a<2;a++)for(let b=0;b<2;b++){const bx0=x0+(x1-x0)*a/2+(a?4:0),bx1=x0+(x1-x0)*(a+1)/2-(a?0:4),bz0=z0+(z1-z0)*b/2+(b?4:0),bz1=z0+(z1-z0)*(b+1)/2-(b?0:4),cx=(bx0+bx1)/2,cz=(bz0+bz1)/2;
   if(inQ(cx,cz)||Math.hypot(cx-C[0],cz-C[1])<40)continue;D.town.blocks.push({pos:[r1(cx),r1(cz)],dir:u,w:r1(bx1-bx0),d:r1(bz1-bz0),h:6+((n++*7)%4)})}}};
// 町と要塞の一体型: 山の斜面と平地をひとつの壁で囲む(柳の葉の形)。川が壁を抜ける所に水門。4つの門に半円の前囲い
ARR.merged=(D,T,c)=>{const {R2,R3,R4,f}=c,Cc=[-170+(R2()-.5)*60,(R2()-.5)*60],ph=R3()*TAU,ps=R3()*TAU,K=96;
 const raw=[...Array(K)].map((_,k)=>{const t=TAU*k/K,m=1+.18*Math.sin(3*t+ph)+.12*Math.sin(5*t+ps)+.08*Math.sin(9*t+2*ph)+.05*Math.sin(13*t+ps);return[Math.cos(t)*450*m,Math.sin(t)*900*m]});
 let lo=.2,hi=2.5;for(let it=0;it<40;it++){const m=(lo+hi)/2;if(area(raw.map(p=>[p[0]*m,p[1]*m]))<1.3e6*f*f)lo=m;else hi=m}
 const P=simplify(raw.map(p=>[Cc[0]+p[0]*lo,Cc[1]+p[1]*lo]),64),A=-PI/2+(R2()-.5)*.2;setCA(D,Cc,A);
 // 壁が川を渡る所(周りを続けて歩き、陸→水→陸の真ん中)に水門
 const cross=[],walk=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=len(sub(b,a));for(let s=0;s<L;s+=2)walk.push(add(a,nrm(sub(b,a)),s))}
 {let st=walk.findIndex(p=>!wAt(T,...p));if(st>=0){let inW=null;for(let k=1;k<=walk.length;k++){const p=walk[(st+k)%walk.length],w=wAt(T,...p);if(w&&inW==null)inW=k;if(!w&&inW!=null){cross.push(walk[(st+Math.round((inW+k)/2))%walk.length]);inW=null}}}}
 const gates=[{a:A,kind:'main',forecourt:true,from:'外'},{a:PI/2,kind:'town',forecourt:true,from:'外'},{a:PI,kind:'town',forecourt:true,from:'外'},{a:0,kind:'town',forecourt:true,from:'外'}];
 for(const p of cross)gates.push({a:angOf(sub(p,Cc)),kind:'water',w:34,from:'川'});
 encl(D,'town',P,Cc,{sp:115,dim:{wallH:6,wallT:5,towerR:5,towerUp:0,gateW:9},gates,shape:()=>'chi',enc:'town',dedupe:false});D.town={poly:rp(P),castle:null,streets:[],lots:[]};
 const tw=D.towers.filter(t=>t.enc==='town');[.15,.45,.8].forEach(fr=>{const t=tw[Math.floor(fr*tw.length)];if(t){t.shape='gongsim';t.h=16}});
 let top=null;for(let z=Cc[1]-900;z<Cc[1]+900;z+=16)for(let x=Cc[0]-500;x<Cc[0]+500;x+=16)if(pointIn(insetPoly(P,20),x,z)){const h=hAt(T,x,z);if(!top||h>top.h)top={x,z,h}}
 if(top)bld(D,'pavilion',null,[top.x,top.z],[1,0],14,10,2,10);const ex=[P.reduce((a,p)=>p[0]<a[0]?p:a),P.reduce((a,p)=>p[0]>a[0]?p:a),P.reduce((a,p)=>p[1]<a[1]?p:a),P.reduce((a,p)=>p[1]>a[1]?p:a)];
 for(const p of ex)bld(D,'pavilion',null,add(p,nrm(sub(Cc,p)),8),[1,0],8,8,1,6);
 let pc=[Cc[0],Cc[1]];while(pointIn(P,pc[0]-10,pc[1])&&hAt(T,pc[0]-10,pc[1])<48)pc=[pc[0]-10,pc[1]];pc=[pc[0]+140*f,pc[1]+40];const wet=c=>{for(let dx=-130*f;dx<=130*f;dx+=4)for(const dz of[-90*f,0,90*f])if(wAt(T,c[0]+dx,c[1]+dz))return true;return false};for(let k=0;k<60&&wet(pc);k++)pc=[pc[0]-10,pc[1]];const Q=rect(pc,[1,0],220*f,160*f);addWard(D,'k0',0,Q,floorOf(T,Q,pc));
 encl(D,'k0',Q,pc,{dim:{wallH:3.5,wallT:1.2,towerR:.6,towerUp:0,gateW:6},noTowers:true,gates:[{a:0,kind:'castle',from:'町'}],dedupe:false});
 bld(D,'court','k0',add(pc,[1,0],-30*f),[1,0],50*f,34*f,1,8);bld(D,'court','k0',add(pc,[1,0],50*f),[1,0],36*f,26*f,1,7);
 const gN=D.gates.find(g=>g.kind==='main'),others=D.gates.filter(g=>g.kind==='town'),gS=others.find(g=>Math.abs(angDiff(angOf(sub(g.pos,Cc)),PI/2))<.6),gW=others.find(g=>angDiff(angOf(sub(g.pos,Cc)),PI)<.6),gE=others.find(g=>angDiff(angOf(sub(g.pos,Cc)),0)<.6);
 const st=[];if(gN&&gS)st.push(street(add(gN.pos,gN.out,-8),add(gS.pos,gS.out,-8),12));if(gW&&gE)st.push(street(add(gW.pos,gW.out,-8),add(gE.pos,gE.out,-8),12));
 for(let k=-5;k<=5;k++){if(!k)continue;for(const seg of lineIn(insetPoly(P,25),add(Cc,[0,1],k*160),[1,0]))st.push(street(seg[0],seg[1],5));for(const seg of lineIn(insetPoly(P,25),add(Cc,[1,0],k*130),[0,1]))st.push(street(seg[0],seg[1],5))}
 D.town.streets=st;lots(D,T,st,{in:P,avoid:[insetPoly(Q,-8)],lw:9,ld:13,gap:10,max:900,perSt:36,slope:.3})};
// 日干し煉瓦の城塞都市: 四角に近い町の壁(丸い塔が並ぶ)。北西の岩の上に2段の城塞。町の真ん中を市場の道
ARR.mudtown=(D,T,c)=>{const {R2,R3,R4,f}=c,Cr=highest(T),tr=hAt(T,...Cr),rot=(R2()-.5)*.25,u=dirv(rot),v=perp(u),W=450*f,H=400*f;
 const Cc=[Cr[0]+u[0]*(W/2-95)+v[0]*(H/2-95),Cr[1]+u[1]*(W/2-95)+v[1]*(H/2-95)],TP=rect(Cc,u,W,H).map(p=>[p[0]+(R3()-.5)*24*f,p[1]+(R3()-.5)*24*f]),A=angOf(sub(Cc,Cr));setCA(D,Cc,A);
 encl(D,'town',TP,Cc,{sp:perimeter(TP)/38,dim:{wallH:7,wallT:3,towerR:4.5,towerUp:3,gateW:7},gates:[{a:A,kind:'main',forecourt:true,from:'外'},{a:A+PI/2,kind:'postern',from:'外'}],shape:()=>'mudround',enc:'town',dedupe:false});
 D.town={poly:rp(TP),castle:null,streets:[],lots:[]};D.works.push({kind:'moat',outer:rp(insetPoly(TP,-14)),inner:rp(insetPoly(TP,-3)),depth:3,water:false,w:11});
 const P1=simplify(ringPts(Cr,32,radial(Cr,32,150,(x,z)=>hAt(T,x,z)>=tr-11,2,30).map(r=>Math.min(r,80))),10),P0=simplify(ringPts(Cr,24,radial(Cr,24,80,(x,z)=>hAt(T,x,z)>=tr-3.5,2,14)),8);
 addWard(D,'k0',1,P0,tr-1);addWard(D,'k1',0,P1,floorOf(T,P1,Cr),'k0');
 encl(D,'k0',P0,Cr,{sp:20,dim:{wallH:6,wallT:2.5,towerR:3.6,towerUp:3,gateW:5},gates:[{a:A,kind:'inner',from:'k1'}],shape:()=>'mudround',dedupe:false});
 encl(D,'k1',P1,Cr,{sp:26,dim:{wallH:7,wallT:3,towerR:4,towerUp:3,gateW:6},gates:[{a:A+.25,kind:'castle',from:'町'}],shape:()=>'mudround',dedupe:false});
 retaining(D,T,'k1',P1,Cr,D.wards[1].floor);bld(D,'residence','k0',Cr,u,22,13,2,9);bld(D,'hall','k1',innerSpot(P1,Cr,A+PI/2,12),u,28,10,1,6);bld(D,'well','k1',innerSpot(P1,Cr,A-PI/2,10),[1,0],3,3,0,1);
 const mg=gateBy(D,'main'),cg=D.gates.find(g=>g.kind==='castle'),st=[street(add(mg.pos,mg.out,-8),add(cg.pos,cg.out,8),7)],sd=nrm(sub(cg.pos,mg.pos));
 for(let k=1;k<7;k++){const m=add(mg.pos,sd,k*48*f);for(const seg of lineIn(insetPoly(TP,8),m,perp(sd)))st.push(street(seg[0],seg[1],4))}
 bld(D,'domeHall',null,add(add(mg.pos,sd,150*f),perp(sd),22),sd,18,18,0,10);D.town.streets=st;lots(D,T,st,{in:insetPoly(TP,4),avoid:[insetPoly(P1,-10)],lw:8,ld:10,gap:8.5,max:420,wallGap:7})};
// 星形の要塞都市: 9つの稜堡の多角形、水堀の中の三角の島(半月堡)、外の土塁。真ん中の六角の広場から放射状の道
ARR.star=(D,T,c)=>{const {R2,f}=c,n=9,th0=R2()*TAU/n,dt=TAU/n,pol=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r];
 const starP=Rc=>{const P=[];for(let i=0;i<n;i++){const t=th0+dt*i;P.push(pol(Rc*.97,t-.115),pol(Rc*1.06,t-.10),pol(Rc*1.30,t),pol(Rc*1.06,t+.10),pol(Rc*.97,t+.115))}return P};
 const owP=Rc=>{const P=[];for(let i=0;i<n;i++){const t=th0+dt*i;P.push(pol(Rc*1.48,t),pol(Rc*1.66,t+dt/2))}return P};
 let lo=100,hi=1500;for(let it=0;it<40;it++){const m=(lo+hi)/2;if(perimeter(owP(m))<7000*f)lo=m;else hi=m}const Rc=lo,TP=starP(Rc),A=th0+dt/2;setCA(D,[0,0],A);
 encl(D,'town',TP,[0,0],{sp:60,dim:{wallH:9,wallT:14,towerR:1.6,towerUp:2.5,gateW:9},gates:[{a:A,kind:'main',from:'外'},{a:A+TAU/3,kind:'town',from:'外'},{a:A-TAU/3,kind:'town',from:'外'}],shape:()=>'sentry',enc:'town',dedupe:false,extraW:{rampart:true}});
 const tips=[...Array(n)].map((_,i)=>pol(Rc*1.30,th0+dt*i));D.towers=D.towers.filter(t=>tips.some(q=>len(sub(t.pos,q))<8));for(const q of tips)if(!D.towers.some(t=>len(sub(t.pos,q))<8))D.towers.push({id:'t'+D.towers.length,ward:'town',pos:rp([q])[0],shape:'sentry',r:1.6,h:11.5,enc:'town'});
 D.town={poly:rp(TP),castle:null,streets:[],lots:[],bastions:tips.map(p=>rp([p])[0])};const Mo=scaleAbout(owP(Rc),[0,0],.93);
 D.works.push({kind:'moat',outer:rp(Mo),inner:rp(insetPoly(TP,-4)),depth:2,water:true,w:r1(Rc*.3)});
 for(let i=0;i<n;i++){const t=th0+dt*i+dt/2;D.works.push({kind:'ravelin',poly:rp([pol(Rc*1.42,t),pol(Rc*1.16,t+.09),pol(Rc*1.16,t-.09)]),h:6})}
 D.works.push({kind:'covertway',poly:rp(owP(Rc)),h:2.5});
 for(const g of D.gates){const t=angOf(g.pos);D.links.push({kind:'bridge',a:rp([add(g.pos,g.out,6)])[0],b:rp([pol(Rc*1.17,t)])[0],ha:4,hb:4});D.links.push({kind:'bridge',a:rp([pol(Rc*1.41,t)])[0],b:rp([pol(Rc*1.55,t)])[0],ha:4,hb:4})}
 const pz=[...Array(6)].map((_,k)=>pol(95*f,A+TAU*k/6+PI/6));D.town.piazza=rp(pz);const st=[];
 for(let k=0;k<6;k++){const a=A+TAU*k/6,h=hitEdge(TP,[0,0],a);if(h)st.push(street(pol(96*f,a),add(h.pt,dirv(a),-22),12))}
 for(const fr of[.34,.56,.78]){const R0=Rc*fr,M=18;for(let k=0;k<M;k++)st.push(street(pol(R0,A+TAU*k/M),pol(R0,A+TAU*(k+1)/M),7))}
 D.town.streets=st;lots(D,T,st,{in:insetPoly(TP,40),avoid:[pz],lw:9,ld:13,gap:10,max:1400,wallGap:30})};

// ---- 異世界の並べ方 ----
// 入れ子の郭(内ほど高い)。白亜の王城・空に浮かぶ城・魔王の城が使う
function nestFrom(D,T,c,C,A,polys,floors,o){const n=polys.length;polys.forEach((P,k)=>addWard(D,'k'+k,n-1-k,P,floors[k],k?'k'+(k-1):null));
 const R4=c.R4,th=(R4()<.5?1:-1)*(.9+R4()*.5);
 polys.forEach((P,k)=>{const outer=k===n-1;encl(D,'k'+k,P,C,{sp:o.sp||26,dim:k===0?c.dim:{...c.dim,wallH:c.dim.wallH-1},gates:[outer?{a:A,kind:'main',forecourt:true,from:'外'}:{a:A+(n-1-k)*th,kind:'inner',from:'k'+(k+1)}],shape:o.shape||(it=>'round'),dedupe:false});retaining(D,T,'k'+k,P,C,floors[k])})}
ARR.mesa=(D,T,c)=>{const {R2,f}=c,Ch=highest(T),top=hAt(T,...Ch),pts=sampleTop(T,Ch,T.half,top-3),C=centroid(pts),A=attackDir(T,C,R2);setCA(D,C,A);
 const P2=simplify(ringPts(C,40,radial(C,40,400,(x,z)=>hAt(T,x,z)>=top-3,3,30).map(r=>r*f)),14),P1=insetPoly(P2,28*f),P0=insetPoly(P2,58*f);
 nestFrom(D,T,c,C,A,[P0,P1,P2],[top+12,top+5,top],{sp:24});const u=dirv(A);
 bld(D,'keep','k0',add(C,u,-8),u,26,26,0,30);bld(D,'bigTower','k0',add(C,u,16),u,18,18,0,70);bld(D,'residence','k1',innerSpot(P1,C,A+PI/2,14),u,30,12,4,16);bld(D,'chapel','k1',innerSpot(P1,C,A-PI/2,14),u,34,14,1,18);bld(D,'hall','k2',innerSpot(P2,C,A+PI*.75,14),u,26,10,1,8);
 const g=gateBy(D,'main');let p=add(g.pos,g.out,8),y=top,dir=1,i=0;const bot=hAt(T,...add(g.pos,g.out,90))||10;while(y>bot+4&&i<8){const q=add(add(p,g.dir,70*dir),g.out,9),y2=Math.max(bot+2,y-24);D.links.push({kind:'ramp',a:rp([p])[0],b:rp([q])[0],ha:r1(y),hb:r1(y2),road:true});p=q;y=y2;dir=-dir;i++}
 let wl=-1,wb=null;for(let k=0;k<36;k++){const h=hitEdge(P2,C,TAU*k/36);if(!h)continue;const d=nrm(sub(h.pt,C));let s=4;while(s<500&&!wAt(T,...add(h.pt,d,s)))s+=4;if(s<500&&(wl<0||s<wl)){wl=s;wb=k}}
 if(wb!=null)for(const dk of[-2,0,2]){const h=hitEdge(P2,C,TAU*(wb+dk)/36);if(!h)continue;const d=nrm(sub(h.pt,C)),q=add(h.pt,d,3);let s=3;while(s<60&&hAt(T,...add(h.pt,d,s))>top-25)s+=2;D.features.push({kind:'waterfall',a:rp([add(h.pt,d,s)])[0],dir:rp([d])[0],top:r1(top-1),bottom:r1(hAt(T,...add(h.pt,d,s+20))),w:12,stream:rp([add(h.pt,d,s+20),add(h.pt,d,wl+4)])})}};
ARR.skynest=(D,T,c)=>{const {R2,R3,f}=c;let C=[0,0];for(let k=0;k<40;k++){const p=[(R3()-.5)*500,(R3()-.5)*500];if(!wAt(T,...p)&&!nearWater(T,...p,140)){C=p;break}}const A=R2()*TAU;setCA(D,C,A);
 const fl=hAt(T,...C),P2=circle(C,100*f,16,R3,.08),P1=circle(C,62*f,12,R3,.06),P0=circle(C,32*f,10,R3,.05);nestFrom(D,T,c,C,A,[P0,P1,P2],[fl+10,fl+4,fl],{sp:24});const u=dirv(A);
 bld(D,'keep','k0',C,u,22,22,0,28);bld(D,'bigTower','k0',add(C,u,-14),u,14,14,0,58);bld(D,'residence','k1',innerSpot(P1,C,A+PI/2,12),u,24,10,3,12);bld(D,'chapel','k1',innerSpot(P1,C,A-PI/2,12),u,22,10,1,14)};
ARR.volcanic=(D,T,c)=>{const {R2,R4}=c,C=highest(T,(x,z)=>!lavaAt(T,x,z)&&Math.hypot(x,z)>75&&Math.hypot(x,z)<140),A=attackDir(T,C,R2);setCA(D,C,A);const top=hAt(T,...C),K=36,polys=[];let prev=null;
 [top-3,top-14,top-28].forEach((lv,k)=>{let Rr=radial(C,K,260,(x,z)=>hAt(T,x,z)>=lv&&!lavaAt(T,x,z)&&Math.hypot(x,z)>52,3,16+k*10);if(prev)Rr=Rr.map((r,i)=>Math.max(r,prev[i]+12));prev=Rr;polys.push(simplify(ringPts(C,K,Rr),10+k*3))});
 const fl=polys.map(P=>floorOf(T,P,C));for(let k=1;k<3;k++)if(fl[k-1]<fl[k]+3)fl[k-1]=fl[k]+3;nestFrom(D,T,c,C,A,polys,fl,{sp:22+Math.floor(R4()*6)});const u=dirv(A);
 bld(D,'keep','k0',C,u,24,24,0,32);bld(D,'bigTower','k0',add(C,u,-18),u,16,16,0,80);bld(D,'hall','k1',innerSpot(polys[1],C,A+PI/2,14),u,30,12,1,10)};
// 枝分かれ: 真ん中の館(丸い囲い)と、まわりの塔の郭。高い所を橋で結ぶ。air なら郭ごとに浮島
ARR.branch=(D,T,c)=>{const {R2,R3,R4,f,dim,TY}=c,air=!!TY.air;let C=highest(T);if(air){C=[0,0];for(let k=0;k<40;k++){const p=[(R3()-.5)*300,(R3()-.5)*300];if(!nearWater(T,...p,120)){C=p;break}}}
 const A=air?R2()*TAU:attackDir(T,C,R2);setCA(D,C,A);const m=c.scale==='small'?3:c.scale==='mid'?4:5,u=dirv(A);
 const P0=circle(C,48*f,14,R3,.06),f0=floorOf(T,P0,C)+(air?160:0);addWard(D,'k0',1,P0,f0,null,air?{air:true,island:true}:null);
 encl(D,'k0',P0,C,{sp:26,dim,gates:[{a:A,kind:'main',forecourt:!air,from:'外'}]});if(!air)retaining(D,T,'k0',P0,C,f0);
 const hubH=80;bld(D,'bigTower','k0',C,u,20,20,0,hubH);bld(D,'hall','k0',add(C,u,-28*f),perp(u),30,12,1,10);bld(D,'residence','k0',add(C,perp(u),24*f),u,22,10,3,12);
 for(let i=0;i<m;i++){const a=A+PI*(.35+1.3*i/Math.max(1,m-1))+(R3()-.5)*.2,dd=(150+R3()*55)*f,p=add(C,dirv(a),dd),r=(24+R3()*8)*f,P=circle(p,r,10,R3,.05);
  const fl=floorOf(T,P,p)+(air?110+R4()*50:0),id='k'+(i+1),h=40+Math.floor(R4()*22);addWard(D,id,0,P,fl,null,air?{air:true,island:true}:null);
  encl(D,id,P,p,{sp:22,dim:{wallH:7,wallT:2,towerR:3.6,towerUp:5,gateW:6},gates:[{a:angOf(sub(C,p)),kind:air?'bridgeGate':'inner',from:'k0'}]});if(!air)retaining(D,T,id,P,p,fl);
  bld(D,'bigTower',id,p,u,14,14,0,h);const y=Math.min(f0+hubH-12,fl+h-8),d=nrm(sub(p,C));D.links.push({kind:'skybridge',a:rp([add(C,d,11)])[0],b:rp([add(p,d,-8)])[0],ha:r1(Math.max(f0+20,y)),hb:r1(Math.max(fl+14,y))});
  if(air&&i>0){const prevW=D.wards[D.wards.length-2];D.features.push({kind:'chain',a:rp([centroid(prevW.poly)])[0],b:rp([p])[0],ya:r1(prevW.floor-30),yb:r1(fl-30)})}}};
// 巨木の城: 森の中に巨木を数本。幹のまわりに段の床、枝の橋、根の壁、幹を巻く階段
ARR.tree=(D,T,c)=>{const {R2,R3,R4,f,scale}=c,C=[(R2()-.5)*80,(R2()-.5)*80],A=attackDir(T,C,R2);setCA(D,C,A);const m=scale==='small'?2:scale==='mid'?3:4;
 const trees=[{p:C,r:17,h:170,lv:[38,74,110]}];for(let i=0;i<m;i++){const a=A+PI*(.45+1.1*i/Math.max(1,m-1)),p=add(C,dirv(a),(110+R3()*25)*f);trees.push({p,r:11+R3()*4,h:125+R3()*30,lv:[30+R4()*8,64+R4()*8]})}
 const hullP=insetPoly(hull(trees.map(t=>t.p)).concat([]),0),ring=trees.length>2?hullP:circle(C,90,10);const G0=simplify(ring.length>2?insetPoly(ring,-48):circle(C,110,12),12);
 const g0=floorOf(T,G0,C);addWard(D,'k0',0,G0,g0);encl(D,'k0',G0,C,{dim:{wallH:6,wallT:3,towerR:.6,towerUp:0,gateW:7},noTowers:true,gates:[{a:A,kind:'main',from:'外'}],extraW:{root:true}});
 let id=1;const plats=[];for(const t of trees){D.features.push({kind:'trunk',pos:rp([t.p])[0],r:r1(t.r),h:r1(t.h),y:r1(g0),seed:Math.floor(R4()*1e6)});D.features.push({kind:'spiral',pos:rp([t.p])[0],r:r1(t.r+2.2),y0:r1(g0),y1:r1(g0+t.lv[t.lv.length-1])});
  for(const lv of t.lv){const rr=t.r+15+R3()*5,P=circle(t.p,rr,14),w='k'+(id++);addWard(D,w,1,P,g0+lv,null,{air:true,deck:true,trunk:r1(t.r)});plats.push({w,t,lv,rr});
   encl(D,w,P,t.p,{dim:{wallH:1.3,wallT:.5,towerR:.6,towerUp:0,gateW:3},noTowers:true,gates:[],extraW:{rail:true},dedupe:false});
   const k2=2+Math.floor(R4()*2);for(let j=0;j<k2;j++){const a=R4()*TAU;bld(D,'hut',w,add(t.p,dirv(a),t.r+7.5),dirv(a+PI/2),7,7,1,5)}}}
 const main=plats.filter(p=>p.t===trees[0]);for(const p of plats.filter(p=>p.t!==trees[0])){const q=main.reduce((a,b)=>Math.abs(b.lv-p.lv)<Math.abs(a.lv-p.lv)?b:a),d=nrm(sub(p.t.p,q.t.p));
  D.links.push({kind:'branch',a:rp([add(q.t.p,d,q.rr-1)])[0],b:rp([add(p.t.p,d,-(p.rr-1))])[0],ha:r1(g0+q.lv),hb:r1(g0+p.lv)})}
 bld(D,'hall','k0',add(C,dirv(A),40),perp(dirv(A)),24,10,1,8)};
// 崖の城: 崖の上の郭・崖の途中の2つの棚(宙に張り出す)・崖の下の郭。つづら折りの階段と昇降機、崖に彫った正面
ARR.cliff=(D,T,c)=>{const {R2,R3,f,dim}=c,x0=(R2()-.5)*200,zf=x=>-20*Math.sin(x/90),A=PI/2+(R2()-.5)*.3;
 const faceZ=(x,y)=>{let lo=0,hi=10;for(let i=0;i<20;i++){const m=(lo+hi)/2;if(hAt(T,x,zf(x)+m)>y)lo=m;else hi=m}return zf(x)+lo};
 const strip=(xa,xb,za,zb)=>{const L=[],Rr=[];for(let i=0;i<=8;i++){const x=xa+(xb-xa)*i/8;L.push([x,za(x)]);Rr.push([x,zb(x)])}return L.concat(Rr.reverse())};
 const top=hAt(T,x0,zf(x0)-60),P0=simplify(strip(x0-85*f,x0+85*f,x=>zf(x)-80*f,x=>zf(x)-6),10),x1=x0+(R3()-.5)*50,x2=x0+(R3()-.5)*50;
 const P1=strip(x1-55*f,x1+55*f,x=>faceZ(x,98)-2,x=>faceZ(x,98)+24*f),P2=strip(x2-60*f,x2+60*f,x=>faceZ(x,58)-2,x=>faceZ(x,58)+26*f),P3=simplify(strip(x0-80*f,x0+80*f,x=>zf(x)+16,x=>zf(x)+16+60*f),10);
 const C=[x0,zf(x0)+30];setCA(D,C,A);addWard(D,'k0',3,P0,top);addWard(D,'k1',2,P1,98,'k0',{air:true,deck:true});addWard(D,'k2',1,P2,58,'k1',{air:true,deck:true});addWard(D,'k3',0,P3,floorOf(T,P3),'k2');
 const c0=centroid(P0),c1=centroid(P1),c2=centroid(P2),c3=centroid(P3);
 encl(D,'k0',P0,c0,{sp:40,dim,gates:[{a:PI/2,kind:'inner',from:'k1'}],dedupe:false});encl(D,'k1',P1,c1,{sp:50,dim:{wallH:3,wallT:1.2,towerR:4,towerUp:9,gateW:4},gates:[],dedupe:false,extraT:{hang:14}});
 encl(D,'k2',P2,c2,{sp:50,dim:{wallH:3,wallT:1.2,towerR:4,towerUp:9,gateW:4},gates:[],dedupe:false,extraT:{hang:14}});encl(D,'k3',P3,c3,{sp:40,dim,gates:[{a:A,kind:'main',forecourt:true,from:'外'}],dedupe:false});
 retaining(D,T,'k0',P0,c0,top);retaining(D,T,'k3',P3,c3,D.wards[3].floor);
 const fl3=D.wards[3].floor,fly=(xa,ya,xb,yb)=>D.links.push({kind:'flight',a:[r1(xa),r1(faceZ(xa,ya)+2.5)],b:[r1(xb),r1(faceZ(xb,yb)+2.5)],ha:r1(ya),hb:r1(yb)});
 fly(x0-40,fl3,x0+40,34);fly(x0+40,34,x0-30,58);fly(x2+20,58,x2-40,78);fly(x2-40,78,x1+30,98);fly(x1-30,98,x1+30,119);fly(x1+30,119,x0-20,top);
 D.features.push({kind:'elevator',pos:[r1(x0+70*f),r1(zf(x0+70*f)+12)],y0:r1(fl3),y1:r1(top)});D.features.push({kind:'carved',a:[r1(x0-45),r1(faceZ(x0-45,30))],b:[r1(x0+45),r1(faceZ(x0+45,30))],y0:16,y1:46});
 const u=[1,0];bld(D,'keep','k0',add(c0,[0,1],-14),u,22,22,0,30);bld(D,'residence','k0',add(c0,u,-50*f),u,30,12,4,15);bld(D,'chapel','k0',add(c0,u,52*f),u,20,9,1,12);
 bld(D,'hall','k1',c1,u,40*f,10,1,8);bld(D,'residence','k2',c2,u,36*f,10,2,8);bld(D,'hall','k3',add(c3,[0,1],12),u,30,10,1,8);bld(D,'well','k3',add(c3,u,30),[1,0],3,3,0,1)};
// 結界の城塞都市: 丸い町の壁、真ん中に同心円の城、放射状の道。全体を結界の丸天井で覆う
ARR.ringcity=(D,T,c)=>{const {R2,R3,R4,f,dim}=c,C=[0,0],A=R2()*TAU,R0=620*f,TP=circle(C,R0,48,R3,.02),u=dirv(A);setCA(D,C,A);
 encl(D,'town',TP,C,{sp:70,dim:{wallH:10,wallT:3,towerR:5,towerUp:7,gateW:9},gates:[0,1,2,3].map(k=>({a:A+k*PI/2,kind:k?'town':'main',forecourt:!k,from:'外'})),enc:'town',dedupe:false});
 const Pi=rect(C,u,90,90),Po=octo(C,u,150,22),fl=hAt(T,...C);addWard(D,'k0',1,Pi,fl+2);addWard(D,'k1',0,Po,fl,'k0');
 encl(D,'k0',Pi,C,{sp:45,dim:{...dim,wallH:14},gates:[{a:A,kind:'inner',from:'k1'}],dedupe:false});encl(D,'k1',Po,C,{sp:28,dim,gates:[{a:A+.3,kind:'castle',from:'町'}],dedupe:false});
 bld(D,'keep','k0',C,u,24,24,0,32);bld(D,'bigTower','k0',add(C,u,-28),u,14,14,0,70);bld(D,'chapel','k1',add(C,perp(u),-50),u,24,10,1,14);
 D.town={poly:rp(TP),castle:rp(Po),streets:[],lots:[]};const st=[];for(let k=0;k<8;k++){const a=A+k*PI/4+.3*(k%2);st.push(street(add(C,dirv(a),95),add(C,dirv(a),R0-18),k%2?6:10))}
 for(const fr of[.45,.75]){const M=24;for(let k=0;k<M;k++)st.push(street(add(C,dirv(A+TAU*k/M),R0*fr),add(C,dirv(A+TAU*(k+1)/M),R0*fr),6))}
 D.town.streets=st;lots(D,T,st,{in:insetPoly(TP,10),avoid:[insetPoly(Po,-12)],lw:9,ld:12,gap:10,max:800,perSt:22});D.features.push({kind:'dome',c:C,r:r1(R0*1.12),h:r1(R0*.75)})};
// 継ぎ足し: 山頂の郭に、まわりへ四角い郭を次々に足す(高さもまちまち)。高い塔どうしを渡り廊下で結ぶ
ARR.accrete=(D,T,c)=>{const {R2,R3,R4,scale}=c,C=highest(T),A=attackDir(T,C,R2);setCA(D,C,A);const top=hAt(T,...C),cnt=scale==='small'?5:scale==='mid'?8:12;
 const P0=simplify(ringPts(C,20,radial(C,20,120,(x,z)=>hAt(T,x,z)>=top-4,2,18)),8),W=[{P:P0,id:'k0',fl:top}];addWard(D,'k0',1,P0,top);
 for(let tries=0;tries<cnt*60&&W.length<cnt+1;tries++){const par=W[Math.floor(R3()*W.length)],P=par.P,i=Math.floor(R3()*P.length),a=P[i],b=P[(i+1)%P.length],L=len(sub(b,a));if(L<18)continue;
  const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],cp=centroid(P);let nn=perp(nrm(sub(b,a)));if(nn[0]*(m[0]-cp[0])+nn[1]*(m[1]-cp[1])<0)nn=[-nn[0],-nn[1]];
  const dd=22+R3()*28,ww=Math.min(L*.9,24+R3()*36),cc=add(m,nn,dd/2+1),Q=rect(cc,nn,dd,ww);if(!Q.every(p=>inside(T,...p)&&!wAt(T,...p)))continue;
  if(W.some(w=>pointIn(w.P,...cc)))continue;let ov=0;for(const p of Q.concat([cc]))if(W.some(w=>pointIn(w.P,...p)))ov++;if(ov>1)continue;
  const fl=floorOf(T,Q,cc)+(R4()<.3?6+R4()*8:0),id='k'+W.length;W.push({P:Q,id,fl,par:par.id,gate:m});addWard(D,id,0,Q,fl)}
 for(const w of W){const cw=centroid(w.P),up=4+Math.floor(R4()*14);encl(D,w.id,w.P,cw,{sp:20+Math.floor(R4()*15),dim:{...c.dim,towerUp:up},gates:[w.par?{a:angOf(sub(w.gate,cw)),kind:'inner',from:w.par}:{a:A,kind:'main',forecourt:true,from:'外'}],shape:()=>R4()<.5?'round':'square'});retaining(D,T,w.id,w.P,cw,w.fl)}
 bld(D,'keep','k0',C,dirv(A),20,20,0,28);for(const w of W.slice(1)){const cw=centroid(w.P),r=R4();if(r<.3)bld(D,'mainTower',w.id,cw,dirv(A),10,10,0,24+R4()*20);else if(r<.7)bld(D,'hall',w.id,cw,nrm(sub(w.P[1],w.P[0])),Math.min(20,len(sub(w.P[1],w.P[0]))-8),8,1,8)}
 const hiT=[...D.towers].sort((a,b)=>b.h-a.h).slice(0,14);let nl=0;for(let i=0;i<hiT.length&&nl<5;i++)for(let j=i+1;j<hiT.length&&nl<5;j++){const a=hiT[i],b=hiT[j],d=len(sub(a.pos,b.pos));if(d<30||d>90||a.ward===b.ward)continue;
  const fa=D.wards.find(w=>w.id===a.ward).floor,fb=D.wards.find(w=>w.id===b.ward).floor,y=Math.min(fa+a.h,fb+b.h)-4,dv=nrm(sub(b.pos,a.pos));D.links.push({kind:'covered',a:rp([add(a.pos,dv,a.r)])[0],b:rp([add(b.pos,dv,-b.r)])[0],ha:r1(y),hb:r1(y)});nl++}
 D.outline=rp(hull(W.flatMap(w=>w.P)))};

// ---- 柱と飾り(どの型にも足せる) ----
function applyMods(D,T,M,R5){const outerP=D.town?D.town.poly:D.outline||(D.wards.find(w=>w.ring===0)||D.wards[0]).poly;
 if(M.float&&!D.wards.some(w=>w.island)){D.lift=r1(110+R5()*40);D.features.push({kind:'island',poly:rp(insetPoly(hull(outerP.concat(D.wards.flatMap(w=>w.poly))),-8)),depth:r1(70+R5()*30)})}
 for(const w of D.wards)if(w.island)D.features.push({kind:'island',poly:rp(insetPoly(w.poly,-5)),y:w.floor,depth:r1(45+R5()*30)});
 if(M.waterfall||(M.float&&!D.features.some(x=>x.kind==='waterfall'))){const isl=D.features.filter(x=>x.kind==='island');for(const s of isl.slice(0,3)){const P=s.poly,i=Math.floor(R5()*P.length),c=centroid(P),d=nrm(sub(P[i],c));D.features.push({kind:'waterfall',a:rp([add(P[i],d,2)])[0],dir:rp([d])[0],top:null,bottom:null,w:8,fromIsland:true})}}
 if(M.tree&&D.arrangement!=='tree'){const W=[...D.wards].filter(w=>!w.air).sort((a,b)=>area(b.poly)-area(a.poly))[0];if(W){const c=centroid(W.poly);let best=c,bd=-1;
   for(let k=0;k<60;k++){const p=add(c,dirv(R5()*TAU),R5()*Math.sqrt(area(W.poly))*.35);if(!pointIn(W.poly,...p))continue;const d=Math.min(...D.buildings.map(b=>len(sub(b.pos,p))-Math.max(b.w,b.d)/2),99);if(d>bd){bd=d;best=p}}
   const r=9,h=110;D.features.push({kind:'trunk',pos:rp([best])[0],r,h,y:W.floor,seed:Math.floor(R5()*1e6)});const id='kt',P=circle(best,24,12);D.wards.push({id,ring:9,poly:rp(P),floor:r1(W.floor+42),inside:null,air:true,deck:true,trunk:r});
   D.features.push({kind:'spiral',pos:rp([best])[0],r:r+2.2,y0:W.floor,y1:r1(W.floor+42)});
   const tw=[...D.towers].sort((a,b)=>len(sub(a.pos,best))-len(sub(b.pos,best)))[0];if(tw){const d=nrm(sub(tw.pos,best)),ft=(D.wards.find(w=>w.id===tw.ward)||W).floor;D.links.push({kind:'branch',a:rp([add(best,d,23)])[0],b:rp([add(tw.pos,d,-tw.r)])[0],ha:r1(W.floor+42),hb:r1(ft+tw.h)})}
   const outer=D.walls.filter(w=>w.ward===W.id||w.enc==='town');for(const w of outer)if(R5()<.3)w.root=true}}
 if(M.creature){const out=[];const mg=gateBy(D,'main');if(mg)for(const s of[-1,1])out.push({pos:add(add(mg.pos,mg.out,6),mg.dir,s*(mg.w/2+2.5)),dir:mg.out,h:6,on:'ground',ward:mg.ward});
  const tw=[...D.towers].sort((a,b)=>b.h-a.h).slice(0,8);for(const t of tw)out.push({pos:t.pos,dir:[1,0],h:3,on:'tower',tower:t.id,ward:t.ward});
  const kp=D.buildings.find(b=>b.kind==='keep'||b.kind==='bigTower');if(kp)out.push({pos:add(kp.pos,kp.dir,kp.d/2+10),dir:kp.dir,h:14,on:'ground',ward:kp.ward,colossus:true});
  for(const o of out)D.features.push({kind:'creature',pos:rp([o.pos])[0],dir:rp([o.dir])[0],h:o.h,on:o.on,tower:o.tower||null,ward:o.ward||null,colossus:!!o.colossus,seed:Math.floor(R5()*1e6)})}
 if(M.deform){const kinds=['twist','lean','bulge','spine'],k=typeof M.deform==='string'?M.deform:kinds[Math.floor(R5()*4)];D.mods.deform={kind:k,k:r1((.5+R5()*.5)*100)/100}}
 if(M.lava){const Po=(D.wards.find(w=>w.ring===0)||D.wards[0]).poly;D.works.push({kind:'moat',outer:rp(insetPoly(Po,-18)),inner:rp(insetPoly(Po,-3)),depth:3,water:false,lava:true,w:15})}
 if(M.dome&&!D.features.some(x=>x.kind==='dome')){const c=D.center,P=D.wards[0].poly,r=Math.max(...P.map(p=>len(sub(p,c))))+40;D.features.push({kind:'dome',c,r:r1(r),h:r1(r*.85)})}
 if(M.crystal){const c=D.center,f0=D.wards[0].floor;for(let i=0;i<7;i++){const a=TAU*i/7+R5(),d=30+R5()*30;D.features.push({kind:'crystal',pos:rp([add(c,dirv(a),d)])[0],y:r1(f0+30+R5()*50),h:r1(5+R5()*6)})}}
 if(M.ruin){for(const w of D.walls){const r=R5();if(r<.2)w.gone=true;else if(r<.6)w.ruin=r1(.35+R5()*.4)}for(const t of D.towers)if(R5()<.55)t.broken=r1(.5+R5()*.3);for(const b of D.buildings)if(b.kind!=='well')b.ruin=true;
  for(const w of D.walls)if(!w.gone&&R5()<.4)D.features.push({kind:'vine',wall:w.id,s:r1(R5()),len:r1(4+R5()*8)});
  for(const wd of D.wards)for(let k=0;k<6;k++){const c=centroid(wd.poly),p=add(c,dirv(R5()*TAU),R5()*Math.sqrt(area(wd.poly))*.4);if(pointIn(wd.poly,...p)&&D.buildings.every(b=>len(sub(b.pos,p))>Math.max(b.w,b.d)/2+3))D.features.push({kind:'tree',pos:rp([p])[0],y:wd.floor,h:r1(8+R5()*9),seed:Math.floor(R5()*1e6)})}}
 if(M.spire)D.mods.spire=M.spire;if(M.chains)D.mods.chains=true}

// ---- 設計図を作る ----
// opt: {type, scale, seed, terrain, culture, mods:{tree,float,creature,deform}}(mods は型の初めの柱を上書きする)
export function generate(opt){const type=opt.type,TY=TYPES[type],scale=opt.scale||TY.ref,seed=opt.seed>>>0||1;const T=opt.terrain||makeTerrain(TY.terrain,seed);setCT(T);
 let D;const M=Object.assign({},TY.mods||{});for(const[k,v]of Object.entries(opt.mods||{}))if(v!=null)M[k]=v;for(const k of Object.keys(M))if(!M[k])delete M[k];
 if(TYPES1[type]||TY.base){const base=TY.base||type;D=gen1({type:base,scale:['small','mid','large','town'].includes(scale)?scale:undefined,seed,terrain:T});D.version=2;D.type=type;D.typeName=TY.name;D.arrangementName=TY.arrName;D.features=[];D.mods={};D.lift=0}
 else{const R2=rng(seed,2),R3=rng(seed,3),R4=rng(seed,4),dim=DIM[scale]||DIM.mid,f=F[scale]/F[TY.ref];
  D={version:2,type,typeName:TY.name,site:TY.site,arrangement:TY.arr,arrangementName:TY.arrName,townRel:TY.town,scale,scaleName:SCALES[scale],seed,terrain:T.kind,center:null,attack:null,
   wards:[],walls:[],towers:[],gates:[],buildings:[],links:[],works:[],town:null,features:[],mods:{},lift:0};
  ARR[TY.arr](D,T,{R2,R3,R4,f,dim,scale,TY});
  // 郭どうしのつなぎ: 内の門から外の郭の床へ、坂(差3m以下)か階段
  for(const g of D.gates)if(g.kind==='inner'){const wi=D.wards.find(w=>w.id===g.ward),wo=D.wards.find(w=>w.id===g.from)||wi;if(!wi||!wo||wi.air||wo.air)continue;const b=add(g.pos,g.out,12),dh=Math.abs(wi.floor-wo.floor);
   D.links.push({kind:dh<=3?'ramp':'stairs',a:g.pos,b:rp([b])[0],ha:wi.floor,hb:wo.floor})}}
 D.group=TY.group;D.culture=opt.culture||TY.culture;D.cultureName=CULTURES[D.culture].name;
 applyMods(D,T,M,rng(seed,5));D.modsOn=Object.keys(M).sort();
 // 城壁の上の通路へ上がる階段(郭ごとに1つ)と塔の入口(第2段で足したもの)
 addAccess(D);
 return D}
// 郭ごとに、城壁の内側から通路へ上がる石段を1つ。塔には郭の側に入口
function addAccess(D){const done=new Set();for(const w of D.walls){if(done.has(w.ward)||w.gone||w.rail||w.root||w.rampart)continue;const wd=D.wards.find(x=>x.id===w.ward);const L=len(sub(w.b,w.a));if(L<16)continue;
  const d=nrm(sub(w.b,w.a)),inn=[-w.out[0],-w.out[1]],a=add(add(w.a,d,L/2-w.h*.6),inn,w.t/2+1.2),b=add(add(w.a,d,L/2+w.h*.6),inn,w.t/2+1.2);D.links.push({kind:'wallstair',a:rp([a])[0],b:rp([b])[0],ha:wd?wd.floor:null,hb:r1((wd?wd.floor:0)+w.h),wall:w.id});done.add(w.ward)}
 for(const t of D.towers){const wd=D.wards.find(x=>x.id===t.ward)||null,c=wd?centroid(wd.poly):D.town?centroid(D.town.poly):D.center;t.door=rp([nrm(sub(c,t.pos))])[0]}}
export {makeTerrain};
