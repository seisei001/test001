// 城を自動で組む(第2段): 3Dの画面。文化ごとの素材、異世界の材料(光・溶岩・水・葉)、大きな城に合わせた見る距離・霞・水面。
// WebGL が使えないときは init が失敗し、ページは平面図と試験だけを出す。
import * as THREE from 'three';
import {G,MAT_KEYS,setOnTex,tex,TILE} from './castle_lib.js';
import {buildFromDesign2,terrainMesh2} from './castle_build2.js';
import {CULTURES} from './castle_style.js';

let R,S,cam,sun,hemi,ROOT,cv,az=.6,el=.5,dist=400,MAXD=1100;const tgt=new THREE.Vector3();const TC={};
const T2=n=>TC[n]||(TC[n]=tex(n));
// 素材(文化ごとに絵を入れ替える)
function mats(cul){const t=CULTURES[cul].tex,L=(o)=>new THREE.MeshLambertMaterial({side:THREE.DoubleSide,...o}),warm=t.roof==='roof';
 return{wall:L({map:T2(t.wall)}),rubble:L({map:T2(t.rubble),color:new THREE.Color(1.3,1.28,1.24)}),roof:L({map:T2(t.roof),color:CULTURES[cul].tint?.roof?new THREE.Color(...CULTURES[cul].tint.roof):warm?new THREE.Color(1.42,1.25,.98):new THREE.Color(1.1,1.1,1.1)}),
  cobble:L({map:T2('cobble')}),wood:L({map:T2('gate'),color:new THREE.Color(1.2,1.2,1.2)}),dark:L({color:0x1e1a17}),iron:L({color:0x2f2f33}),
  leaf:L({map:T2('leaf')}),bark:L({map:T2('bark')}),rock:L({map:T2('rock')}),earth:L({map:T2('earth')}),gold:L({color:0xd8b040,emissive:0x3a2a00}),
  glow:new THREE.MeshLambertMaterial({color:0x9ad8ff,emissive:0x4a90c0,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false}),
  lava:new THREE.MeshBasicMaterial({map:T2('lava'),color:new THREE.Color(1.6,1.3,1.1)}),
  water:new THREE.MeshLambertMaterial({color:0x4a86b0,emissive:0x0c2a40,transparent:true,opacity:.8,side:THREE.DoubleSide})}}
export function init(canvas){cv=canvas;R=new THREE.WebGLRenderer({canvas:cv,antialias:true});
 if(!R.getContext())throw new Error('WebGL がありません');
 R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
 S=new THREE.Scene();S.background=new THREE.Color(0xc9d6e2);S.fog=new THREE.Fog(0xc9d6e2,500,1300);
 cam=new THREE.PerspectiveCamera(40,1,1,8000);hemi=new THREE.HemisphereLight(0xfffaf0,0x6d7458,0.95);S.add(hemi);
 sun=new THREE.DirectionalLight(0xfff4e0,1.25);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-0.0005;sun.shadow.normalBias=0.08;S.add(sun);S.add(sun.target);
 setOnTex(()=>draw());ROOT=new THREE.Group();S.add(ROOT);
 // 12-16 作業台と同じ動かし方にそろえる(1本指=回す、2本指=寄る・離れると、ずらす)。作業台の家の画面と城の画面で指の動きが違っていた
 const ptr=new Map();let pd=0,pm=null;const mid=()=>{const[a,b]=[...ptr.values()];return[(a[0]+b[0])/2,(a[1]+b[1])/2]};
 const panBy=(dx,dy)=>{const s=2*dist*Math.tan(cam.fov*Math.PI/360)/Math.max(1,cv.clientHeight),c=Math.cos(az),n=Math.sin(az),g=1/Math.max(.35,Math.sin(el));tgt.x-=(c*dx)*s;tgt.z-=(-n*dx)*s;tgt.x-=(n*dy)*s*g;tgt.z-=(c*dy)*s*g};
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size==2){const[a,b]=[...ptr.values()];pd=Math.hypot(a[0]-b[0],a[1]-b[1]);pm=mid()}});
 cv.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId);
  if(ptr.size==1){if(e.shiftKey||(e.buttons&2))panBy(e.clientX-o[0],e.clientY-o[1]);else{az-=(e.clientX-o[0])*.006;el=Math.max(.04,Math.min(1.5,el+(e.clientY-o[1])*.005))}ptr.set(e.pointerId,[e.clientX,e.clientY])}
  else{ptr.set(e.pointerId,[e.clientX,e.clientY]);const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=mid();if(pm)panBy(m[0]-pm[0],m[1]-pm[1]);if(pd&&d)dist=Math.max(10,Math.min(MAXD,dist*pd/d));pd=d;pm=m}draw()});
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 const up=e=>{ptr.delete(e.pointerId);pd=0;pm=null};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();dist=Math.max(10,Math.min(MAXD,dist*(1+e.deltaY*.001)));draw()},{passive:false});
 addEventListener('resize',draw)}

let CUR=null;
export function show(D,T,roof){ROOT.traverse(o=>{if(o.isMesh)o.geometry.dispose()});ROOT.clear();
 const r=buildFromDesign2(D,T,{roof}),M=mats(D.culture||'eu');
 for(const m of MAT_KEYS){const g=G[m];if(!g.p.length)continue;const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));geo.computeVertexNormals();
  const me=new THREE.Mesh(geo,M[m]||M.wall);me.castShadow=!['cobble','glow','water','lava'].includes(m);me.receiveShadow=m!=='glow';if(m==='glow')me.renderOrder=2;ROOT.add(me)}
 const t=terrainMesh2(D,T),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(t.pos,3));geo.setAttribute('color',new THREE.BufferAttribute(t.col,3));
 const uv=new Float32Array(t.pos.length/3*2);for(let i=0;i<uv.length/2;i++){uv[i*2]=t.pos[i*3]/TILE.grass;uv[i*2+1]=t.pos[i*3+2]/TILE.grass}geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 geo.setIndex(new THREE.BufferAttribute(t.idx,1));geo.computeVertexNormals();
 const gm=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,map:T2('grass'),color:new THREE.Color(1.5,1.5,1.5)}));gm.receiveShadow=true;ROOT.add(gm);
 const wa=new THREE.Mesh(new THREE.PlaneGeometry(T.size,T.size),new THREE.MeshLambertMaterial({color:0x3e6f9a,transparent:true,opacity:.85}));wa.rotation.x=-Math.PI/2;wa.position.y=.05;ROOT.add(wa);
 MAXD=Math.max(1100,T.size*1.6);cam.far=Math.max(3000,T.size*4);cam.updateProjectionMatrix();
 const dark=D.culture==='dark';S.background.set(dark?0x8a7a78:0xc9d6e2);S.fog.color.set(dark?0x8a7a78:0xc9d6e2);
 CUR=D;view('all',D);return{tri:r.tri,ttri:t.tri,count:r.count}}

// 城の主な範囲(中心と半径)
function extent(D){const P=[];for(const w of D.wards)P.push(...w.poly);if(D.town)P.push(...D.town.poly);if(!P.length)P.push(D.center);
 const c=[P.reduce((a,p)=>a+p[0],0)/P.length,P.reduce((a,p)=>a+p[1],0)/P.length];return{c,r:Math.max(30,...P.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])))}}
// 見る向き: 全体・近く・正門・真上
export function view(v,D){D=D||CUR;const {c,r:rad}=extent(D),top=(D.wards.length?Math.max(...D.wards.map(w=>w.floor)):0)+(D.lift||0),a=D.attack,fromA=Math.atan2(Math.cos(a),Math.sin(a));
 if(v==='near'){az=fromA+.4;el=.3;dist=Math.min(280,Math.max(70,rad*1.1));tgt.set(D.center[0],top,D.center[1])}
 else if(v==='gate'){const g=D.gates.find(g=>g.kind==='main')||D.gates[0];if(!g)return view('near',D);const w=D.wards.find(w=>w.id===g.ward),y=(w?w.floor:0)+(D.lift||0);az=Math.atan2(g.out[0],g.out[1]);el=.22;dist=60;tgt.set(g.pos[0],y+6,g.pos[1])}
 else if(v==='top'){az=0;el=1.5;dist=rad*2.6+80;tgt.set(c[0],top,c[1])}
 else{az=fromA+.6;el=.55;dist=rad*2.6+90;tgt.set(c[0],top*.6,c[1])}
 draw()}
// 12-16 描くのは1コマに1回だけ。描く板は大きさが変わった時だけ作り直す(指を動かすたびに影つきで描き直していて重かった)
let SZ='',RAF=0;function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||w+'x'+h===SZ)return;SZ=w+'x'+h;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
function draw(){if(!R||RAF)return;RAF=requestAnimationFrame(()=>{RAF=0;drawNow()})}
export function drawNow(){if(!R)return;size();cam.position.set(tgt.x+dist*Math.cos(el)*Math.sin(az),tgt.y+dist*Math.sin(el),tgt.z+dist*Math.cos(el)*Math.cos(az));cam.lookAt(tgt);
 S.fog.near=dist*1.1;S.fog.far=dist*4+400;const sh=Math.min(600,Math.max(170,dist*.7)),c=sun.shadow.camera;if(c.right!==sh){c.left=-sh;c.right=sh;c.top=sh;c.bottom=-sh;c.near=10;c.far=sh*4;c.updateProjectionMatrix()}
 sun.position.set(tgt.x-sh*.7,tgt.y+sh*1.1,tgt.z+sh*.55);sun.target.position.copy(tgt);R.render(S,cam)}

// 街のページ(castle_town.html)から文化ごとの素材を使うために出す(12-11 追記)
export {mats};
