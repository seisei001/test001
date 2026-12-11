// 城を自動で組む: 3Dの画面(castle_gen.html から読む)。WebGL が使えないときは init が失敗し、ページは平面図と試験だけを出す。
import * as THREE from 'three';
import {G,MAT_KEYS,makeMats,setOnTex,tex,TILE} from './castle_lib.js';
import {buildFromDesign,terrainMesh} from './castle_build.js';
import {centroid} from './castle_gen.js';

let R,S,cam,sun,ROOT,MATS,cv,az=.6,el=.5,dist=400;const tgt=new THREE.Vector3();
export function init(canvas){cv=canvas;R=new THREE.WebGLRenderer({canvas:cv,antialias:true});
 if(!R.getContext())throw new Error('WebGL がありません');
 R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
 S=new THREE.Scene();S.background=new THREE.Color(0xc9d6e2);S.fog=new THREE.Fog(0xc9d6e2,500,1300);
 cam=new THREE.PerspectiveCamera(40,1,1,3000);S.add(new THREE.HemisphereLight(0xfffaf0,0x6d7458,0.95));
 sun=new THREE.DirectionalLight(0xfff4e0,1.25);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const c=sun.shadow.camera;c.left=-170;c.right=170;c.top=170;c.bottom=-170;c.near=10;c.far=700}
 sun.shadow.bias=-0.0005;sun.shadow.normalBias=0.08;S.add(sun);S.add(sun.target);
 MATS=makeMats();setOnTex(()=>draw());
 ROOT=new THREE.Group();S.add(ROOT);
 const ptr=new Map();let pd=0;
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size==2){const[a,b]=[...ptr.values()];pd=Math.hypot(a[0]-b[0],a[1]-b[1])}});
 cv.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId);
  if(ptr.size==1){az-=(e.clientX-o[0])*.006;el=Math.max(.04,Math.min(1.5,el+(e.clientY-o[1])*.005));ptr.set(e.pointerId,[e.clientX,e.clientY])}
  else{ptr.set(e.pointerId,[e.clientX,e.clientY]);const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)dist=Math.max(10,Math.min(1100,dist*pd/d));pd=d}draw()});
 const up=e=>{ptr.delete(e.pointerId);pd=0};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();dist=Math.max(10,Math.min(1100,dist*(1+e.deltaY*.001)));draw()},{passive:false});
 addEventListener('resize',draw)}

export function show(D,T,roof){ROOT.traverse(o=>{if(o.isMesh)o.geometry.dispose()});ROOT.clear();
 const r=buildFromDesign(D,T,{roof});
 for(const m of MAT_KEYS){const g=G[m];if(!g.p.length)continue;const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));geo.computeVertexNormals();
  const me=new THREE.Mesh(geo,MATS[m]);me.castShadow=m!=='cobble';me.receiveShadow=true;ROOT.add(me)}
 // 地面(4mおき・色は斜面・水辺・郭の中で変える)と水面
 const t=terrainMesh(D,T,4),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(t.pos,3));geo.setAttribute('color',new THREE.BufferAttribute(t.col,3));
 const uv=new Float32Array(t.pos.length/3*2);for(let i=0;i<uv.length/2;i++){uv[i*2]=t.pos[i*3]/TILE.grass;uv[i*2+1]=t.pos[i*3+2]/TILE.grass}geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 geo.setIndex(new THREE.BufferAttribute(t.idx,1));geo.computeVertexNormals();
 if(!init.grass){init.grass=tex('grass')}
 const gm=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,map:init.grass,color:new THREE.Color(1.5,1.5,1.5)}));gm.receiveShadow=true;ROOT.add(gm);
 const wa=new THREE.Mesh(new THREE.PlaneGeometry(520,520),new THREE.MeshLambertMaterial({color:0x3e6f9a,transparent:true,opacity:.85}));wa.rotation.x=-Math.PI/2;wa.position.y=.05;ROOT.add(wa);
 view('all',D);return{tri:r.tri,ttri:t.tri,count:r.count}}

// 見る向き: 全体・近く・正門・真上
export function view(v,D){const c=D.arrangement==='town'?centroid(D.town.poly):D.center,f=D.wards.length?D.wards[0].floor:0,a=D.attack;
 const P=D.arrangement==='town'?D.town.poly:(D.wards.find(w=>w.ring===0)||D.wards[0]).poly,rad=Math.max(...P.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])));
 const fromA=Math.atan2(Math.cos(a),Math.sin(a));
 if(v==='near'){az=fromA+.5;el=.32;dist=Math.max(70,rad*1.3);tgt.set(c[0],f,c[1])}
 else if(v==='gate'){const g=D.gates.find(g=>g.kind==='main')||D.gates[0],w=D.wards.find(w=>w.id===g.ward),y=w?w.floor:0;az=Math.atan2(g.out[0],g.out[1]);el=.22;dist=60;tgt.set(g.pos[0],y+6,g.pos[1])}
 else if(v==='top'){az=0;el=1.5;dist=rad*2.6+80;tgt.set(c[0],f,c[1])}
 else{az=fromA+.6;el=.55;dist=rad*2.6+90;tgt.set(c[0],f*.6,c[1])}
 draw()}
function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
function draw(){if(!R)return;size();cam.position.set(tgt.x+dist*Math.cos(el)*Math.sin(az),tgt.y+dist*Math.sin(el),tgt.z+dist*Math.cos(el)*Math.cos(az));cam.lookAt(tgt);
 sun.position.set(tgt.x-120,tgt.y+190,tgt.z+95);sun.target.position.copy(tgt);R.render(S,cam)}
