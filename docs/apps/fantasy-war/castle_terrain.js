// 城を自動で組む: 地面(工程1)。3Dの道具を使わない。
// 一辺512m・2mおきの格子(257×257点)。点ごとに高さ(m)と水かどうかを持つ。水面の高さは0m。
// 種は小さなでこぼこだけを変え、地形の大きな形は変えない。
export const SIZE=512,STEP=2,N=SIZE/STEP+1,HALF=SIZE/2;

// 種から決まった順に数を出す(工程ごとに別の流れを作れる)
export function rng(seed,stream){let s=(Math.imul(seed>>>0,2654435761)^Math.imul((stream>>>0)+1,1597334677))>>>0;if(!s)s=1;
 return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

// 小さなでこぼこ(格子の値をなめらかにつなぐ)
function bumps(seed,cell,amp){const r=rng(seed,90),M=Math.ceil(SIZE/cell)+2,V=[];for(let i=0;i<M*M;i++)V.push(r()*2-1);
 return(x,z)=>{const gx=(x+HALF)/cell,gz=(z+HALF)/cell,i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz);
  const v=(a,b)=>V[clamp(b,0,M-1)*M+clamp(a,0,M-1)];return amp*((v(i,j)*(1-sx)+v(i+1,j)*sx)*(1-sz)+(v(i,j+1)*(1-sx)+v(i+1,j+1)*sx)*sz)}}

// 線分までの距離
function segDist(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz,t=L?clamp(((x-a[0])*dx+(z-a[1])*dz)/L,0,1):0;return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}

export const TERRAINS={
 hill:{name:'丘',type:'summit'},spur:{name:'川に突き出た尾根',type:'spur'},
 flat:{name:'平らな水辺',type:'water'},slope:{name:'川沿いの斜面',type:'town'}};

export function makeTerrain(kind,seed=1){
 const H=new Float32Array(N*N),W=new Uint8Array(N*N),b=bumps(seed,24,1.2),b2=bumps(seed+7,64,2.5);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=-HALF+i*STEP,z=-HALF+j*STEP;let h=0,w=0;
  if(kind==='hill'){// 中央に高さ60mの山。頂上はやや平らで、段々に下がる。南に川
   const r=Math.hypot(x/150,z/95);h=60-48*smooth(.55,1.25,r)-12*smooth(1.25,2.1,r)+b2(x,z)*smooth(.6,1.5,r)+b(x,z);
   if(z>205-10*Math.sin(x/60)){h=-2;w=1}}
  else if(kind==='spur'){// 根元(西)の台地から、川の上40mに尾根が東へ突き出る。先と両脇は崖
   const spine=[[-120,0],[140,10]],d=segDist(x,z,spine[0],spine[1]),t=clamp((x+120)/260,0,1),half=30-10*t-12*smooth(-.02,.12,t)*(1-smooth(.12,.3,t));
   const plateau=x<-120?1:0,top=40+4*smooth(.5,1,t);
   if(plateau){h=44+8*smooth(-120,-256,x)+b(x,z)}
   else{const e=d-half;h=e<0?top+b(x,z)*.6:e<14?top-(top-1)*smooth(0,14,e):1;
    const rd=Math.abs(e-40);if(e>18&&rd<24){h=-2;w=1}}}
  else if(kind==='flat'){// 平地。北に川
   h=1+b(x,z)*.4;if(z<-170+8*Math.sin(x/50)){h=-1.5;w=1}}
  else if(kind==='slope'){// 東は入り江、北は川。陸は南西へ向けてゆるく上がる。水の角に岩の高まり
   const dx=170-x,dz=z+180;if(dx<0||dz<0){h=-2;w=1}else{const d=Math.min(dx,dz);h=1.5+30*smooth(0,420,d)+14*Math.exp(-((x-130)**2+(z+140)**2)/(2*32*32))+b(x,z)*.8}}
  H[j*N+i]=h;W[j*N+i]=w}
 return{kind,name:TERRAINS[kind].name,seed,H,W}}

// 位置(m)の高さと水(格子の間はなめらかにつなぐ)
export function hAt(T,x,z){const gx=clamp((x+HALF)/STEP,0,N-1.001),gz=clamp((z+HALF)/STEP,0,N-1.001),i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,H=T.H;
 return(H[j*N+i]*(1-fx)+H[j*N+i+1]*fx)*(1-fz)+(H[(j+1)*N+i]*(1-fx)+H[(j+1)*N+i+1]*fx)*fz}
export function wAt(T,x,z){const i=Math.round(clamp((x+HALF)/STEP,0,N-1)),j=Math.round(clamp((z+HALF)/STEP,0,N-1));return T.W[j*N+i]===1}
export function inside(x,z){return Math.abs(x)<HALF-2&&Math.abs(z)<HALF-2}
// 傾き(高さの変わり方。1で45度)
export function slopeAt(T,x,z){const e=STEP;return Math.hypot(hAt(T,x+e,z)-hAt(T,x-e,z),hAt(T,x,z+e)-hAt(T,x,z-e))/(2*e)}
