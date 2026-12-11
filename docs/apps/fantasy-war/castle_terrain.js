// 城を自動で組む: 地面(工程1)。3Dの道具を使わない。
// 地形ごとに一辺の長さ(size)が違う。格子は 257×257 点前後(size/step+1)。点ごとに高さ(m)と、水(1)か溶岩(2)かを持つ。水面の高さは0m。
// 種は小さなでこぼこだけを変え、地形の大きな形は変えない。決まりは高さと水の場所だけを読む(後で世界ハニカムの地形に差し替えられるように)。
export const SIZE=512,STEP=2,N=SIZE/STEP+1,HALF=SIZE/2;// 第1段の4つの地形の大きさ(互換のため残す)

// 種から決まった順に数を出す(工程ごとに別の流れを作れる)
export function rng(seed,stream){let s=(Math.imul(seed>>>0,2654435761)^Math.imul((stream>>>0)+1,1597334677))>>>0;if(!s)s=1;
 return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

// 小さなでこぼこ(格子の値をなめらかにつなぐ)。half は地形の半分の長さ
function bumps(seed,cell,amp,half=HALF){const r=rng(seed,90),M=Math.ceil(2*half/cell)+2,V=[];for(let i=0;i<M*M;i++)V.push(r()*2-1);
 return(x,z)=>{const gx=(x+half)/cell,gz=(z+half)/cell,i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz);
  const v=(a,b)=>V[clamp(b,0,M-1)*M+clamp(a,0,M-1)];return amp*((v(i,j)*(1-sx)+v(i+1,j)*sx)*(1-sz)+(v(i,j+1)*(1-sx)+v(i+1,j+1)*sx)*sz)}}
// 線分までの距離
function segDist(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz,t=L?clamp(((x-a[0])*dx+(z-a[1])*dz)/L,0,1):0;return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}

// 地形の一覧: 名前・一辺の長さ・格子の間隔
export const TERRAINS={
 hill:{name:'丘',size:512,step:2},spur:{name:'川に突き出た尾根',size:512,step:2},flat:{name:'平らな水辺',size:512,step:2},slope:{name:'川沿いの斜面',size:512,step:2},
 knoll:{name:'小さな岩山',size:512,step:2},rockshore:{name:'河口の岩の高まり',size:512,step:2},coastflat:{name:'海辺の平地',size:512,step:2},plain:{name:'川岸の台地',size:512,step:2},
 lake:{name:'湖と小島',size:512,step:2},ridge:{name:'長い尾根',size:1536,step:6},hirayama:{name:'平野の中の低い丘',size:1024,step:4},riverflat:{name:'大河の岸の平地',size:1024,step:4},
 palacehill:{name:'谷にはさまれた細長い台地',size:1024,step:4},tell:{name:'町の中の盛り土の丘',size:1024,step:4},crag:{name:'砂漠の三角の岩山',size:1024,step:4},
 desert:{name:'砂漠と岩の高まり',size:1024,step:4},hwaseong:{name:'西に山・東に平地・中を川',size:2560,step:10},starplain:{name:'広い平野',size:3072,step:12},
 basin:{name:'山に囲まれた盆地',size:5120,step:20},bigplain:{name:'大きな平野',size:5120,step:20},
 // 異世界
 whitecliff:{name:'滝の落ちる高い岩山',size:1024,step:4},volcano:{name:'火山と溶岩',size:1024,step:4},cliff:{name:'大きな断崖',size:1024,step:4},
 forest:{name:'森の中の平地',size:1024,step:4},sky:{name:'雲の下の平野(浮島の下)',size:1024,step:4}};

export function makeTerrain(kind,seed=1){const TD=TERRAINS[kind]||TERRAINS.hill,size=TD.size,step=TD.step,n=size/step+1,half=size/2;
 const H=new Float32Array(n*n),W=new Uint8Array(n*n),sc=size/512,b=bumps(seed,24*sc,1.2,half),b2=bumps(seed+7,64*sc,2.5,half);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=-half+i*step,z=-half+j*step;let h=0,w=0;
  if(kind==='hill'){// 中央に高さ60mの山。頂上はやや平らで、段々に下がる。南に川
   const r=Math.hypot(x/150,z/95);h=60-48*smooth(.55,1.25,r)-12*smooth(1.25,2.1,r)+b2(x,z)*smooth(.6,1.5,r)+b(x,z);
   if(z>205-10*Math.sin(x/60)){h=-2;w=1}}
  else if(kind==='spur'){// 根元(西)の台地から、川の上40mに尾根が東へ突き出る。先と両脇は崖
   const spine=[[-120,0],[140,10]],d=segDist(x,z,spine[0],spine[1]),t=clamp((x+120)/260,0,1),hw=30-10*t-12*smooth(-.02,.12,t)*(1-smooth(.12,.3,t));
   const plateau=x<-120?1:0,top=40+4*smooth(.5,1,t);
   if(plateau){h=44+8*smooth(-120,-256,x)+b(x,z)}
   else{const e=d-hw;h=e<0?top+b(x,z)*.6:e<14?top-(top-1)*smooth(0,14,e):1;
    const rd=Math.abs(e-40);if(e>18&&rd<24){h=-2;w=1}}}
  else if(kind==='flat'){// 平地。北に川
   h=1+b(x,z)*.4;if(z<-170+8*Math.sin(x/50)){h=-1.5;w=1}}
  else if(kind==='slope'){// 東は入り江、北は川。陸は南西へ向けてゆるく上がる。水の角に岩の高まり
   const dx=170-x,dz=z+180;if(dx<0||dz<0){h=-2;w=1}else{const d=Math.min(dx,dz);h=1.5+30*smooth(0,420,d)+14*Math.exp(-((x-130)**2+(z+140)**2)/(2*32*32))+b(x,z)*.8}}
  else if(kind==='knoll'){// ゆるい丘の上に小さな岩山(高さ16m)。南に小川
   h=3+6*smooth(300,0,Math.hypot(x,z))+14*Math.exp(-(x*x+z*z)/(2*38*38))+b(x,z);if(z>215+8*Math.sin(x/40)){h=-1;w=1}}
  else if(kind==='rockshore'){// 北と東が河口。東西に細長い岩の高まり(高さ14m)
   const d=segDist(x,z,[-110,-40],[110,-40]);h=3+12*smooth(36,14,d)+b(x,z)*.6+2*smooth(0,200,z);
   if(z<-110+6*Math.sin(x/45)||x>190){h=-2;w=1}}
  else if(kind==='coastflat'){// 南が海の平地
   h=2+b(x,z)*.4;if(z>140+10*Math.sin(x/70)){h=-2;w=1}}
  else if(kind==='plain'){// 西を川が流れる台地。川岸が少し高い
   h=4+5*smooth(-180,200,x)+3*Math.exp(-((x+40)**2+z*z)/(2*70*70))+b(x,z)*.5;if(x<-170+8*Math.sin(z/50)){h=-2;w=1}}
  else if(kind==='lake'){// 湖。北の岸は山。岸から60mの所に小さな島(高さ7m)
   const isl=Math.hypot((x-0)/34,(z+20)/26);if(z<-120+10*Math.sin(x/60)){h=4+40*smooth(-120,-256,z)+b2(x,z)}else if(isl<1){h=7*smooth(1,.3,isl)+.6+b(x,z)*.3}else{h=-3;w=1}}
  else if(kind==='ridge'){// 東西に長い尾根(長さ約1.1km・高さ55m・幅90m)。北に川
   const d=segDist(x,z,[-560,0],[560,30]);h=6+50*smooth(130,55,d)+b2(x,z)*smooth(55,130,d)+b(x,z);if(z<-420+15*Math.sin(x/90)){h=-2;w=1}}
  else if(kind==='hirayama'){// 平野の中の低い丘(高さ45m)。東と西に川
   const r=Math.hypot((x+20)/170,(z-10)/120);h=5+40*smooth(1.25,.35,r)+b2(x,z)*smooth(.3,1.2,r)*.6+b(x,z)*.5;
   if(x>430+12*Math.sin(z/80)||x<-440+12*Math.sin(z/70)){h=-2;w=1}}
  else if(kind==='riverflat'){// 西を大河。東へ少し上がる平地
   h=4+4*smooth(-300,500,x)+b(x,z)*.5;if(x<-240+15*Math.sin(z/110)){h=-2;w=1}}
  else if(kind==='palacehill'){// 東西に細長い台地(上は高さ80m)。北の谷に川。南は町へ下る
   const d=segDist(x,z,[-370,0],[370,-10]),top=80+6*smooth(-370,370,x);h=8+(top-8)*smooth(150,95,d)+b2(x,z)*smooth(95,150,d)+b(x,z)*.6;
   if(z<-300+12*Math.sin(x/70)){h=-2;w=1}}
  else if(kind==='tell'){// 平らな町の真ん中に、楕円の盛り土の丘(高さ40m・裾450×325m・上285×160m)
   const r=Math.hypot(x/225,z/162),rt=Math.hypot(x/142,z/80);const k=clamp((1-r)/(1-.63),0,1);h=3+37*(rt<=1?1:smooth(0,1,k))+b(x,z)*.5}
  else if(kind==='crag'){// 砂漠の中の三角に近い岩山(高さ76m・上は460×230m)
   const r=Math.hypot((x)/250,(z)/130)+.12*Math.sin(Math.atan2(z,x)*3);h=2+74*smooth(1.25,.95,r)+b(x,z)*.6+b2(x,z)*smooth(.95,1.3,r)*.4}
  else if(kind==='desert'){// 平らな砂漠。北西に岩の高まり(高さ28m)
   h=5+b2(x,z)*.5+26*Math.exp(-((x+120)**2+(z+90)**2)/(2*55*55))+b(x,z)*.4}
  else if(kind==='hwaseong'){// 西に山(高さ140m)、東は平地(高さ30m)。南北に川が町の中を流れる
   h=30+110*Math.exp(-((x+640)**2/(2*300*300)+z*z/(2*420*420)))+b2(x,z)*3+b(x,z);if(Math.abs(x-60-30*Math.sin(z/260))<9){h=24;w=1}}
  else if(kind==='starplain'){h=8+b2(x,z)*.6+b(x,z)*.3}
  else if(kind==='basin'){// 盆地(床の高さ260m)を、尾根(高さ480m)が輪になって囲む。尾根には低い鞍部がある
   const a=Math.atan2(z,x),rr=Math.hypot(x,z),cr=1720+160*Math.sin(3*a+.5)+110*Math.sin(7*a+1.2)+60*Math.sin(13*a),d=rr-cr;
   const pass=1-.55*Math.max(0,Math.cos(4*a+.3))**12;h=d<0?260+220*pass*smooth(-480,0,d):40+440*pass*smooth(900,0,d);h+=b2(x,z)*5+b(x,z)*3}
  else if(kind==='bigplain'){h=8+b2(x,z)*2+b(x,z)*.5}
  else if(kind==='whitecliff'){// 高い岩山(上は高さ120m・300×200m)。南に湖
   const r=Math.hypot(x/170,z/115);h=10+110*smooth(1.12,.95,r)+b(x,z)*.6;if(z>260+12*Math.sin(x/60)){h=-2;w=1}}
  else if(kind==='volcano'){// 火山(高さ150m)。頂の火口と、溶岩の川
   const r=Math.hypot(x,z);h=5+150*smooth(430,120,r)-20*smooth(70,40,r)+b2(x,z)*smooth(100,400,r);if(r<46){h=110;w=2}
   if(Math.abs(z-.35*x-20*Math.sin(x/80))<8&&x>130&&r<480){h=Math.max(2,h-6);w=2}}
  else if(kind==='cliff'){// 北が台地(高さ140m)、南へ断崖で下がる平地。平地の先に川
   const e=z+20*Math.sin(x/90);h=e<0?140+b(x,z):e<10?140-130*smooth(0,10,e):10+b(x,z);if(z>320){h=-2;w=1}}
  else if(kind==='forest'){h=6+6*Math.sin(x/160)*Math.cos(z/190)+b2(x,z)+b(x,z);if(Math.hypot(x-260,z-260)<120){h=-2;w=1}}
  else if(kind==='sky'){h=8+b2(x,z)*2+b(x,z);if(Math.hypot(x+120,z-80)<150){h=-2;w=1}}
  H[j*n+i]=h;W[j*n+i]=w}
 return{kind,name:TD.name,seed,size,step,n,half,H,W}}

// 位置(m)の高さと水(格子の間はなめらかにつなぐ)
export function hAt(T,x,z){const n=T.n,gx=clamp((x+T.half)/T.step,0,n-1.001),gz=clamp((z+T.half)/T.step,0,n-1.001),i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,H=T.H;
 return(H[j*n+i]*(1-fx)+H[j*n+i+1]*fx)*(1-fz)+(H[(j+1)*n+i]*(1-fx)+H[(j+1)*n+i+1]*fx)*fz}
export function wAt(T,x,z){const i=Math.round(clamp((x+T.half)/T.step,0,T.n-1)),j=Math.round(clamp((z+T.half)/T.step,0,T.n-1));return T.W[j*T.n+i]===1}
export function lavaAt(T,x,z){const i=Math.round(clamp((x+T.half)/T.step,0,T.n-1)),j=Math.round(clamp((z+T.half)/T.step,0,T.n-1));return T.W[j*T.n+i]===2}
// 地形の中か(T を省くと第1段の大きさ)
export function inside(T,x,z){if(typeof T==='number'){z=x;x=T;return Math.abs(x)<HALF-2&&Math.abs(z)<HALF-2}return Math.abs(x)<T.half-T.step&&Math.abs(z)<T.half-T.step}
// 傾き(高さの変わり方。1で45度)
export function slopeAt(T,x,z){const e=T.step;return Math.hypot(hAt(T,x+e,z)-hAt(T,x-e,z),hAt(T,x,z+e)-hAt(T,x,z-e))/(2*e)}
