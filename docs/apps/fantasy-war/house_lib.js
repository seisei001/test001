// 家の部品キットと形の文法(house_grammar.html から切り出した共通部分・12-11)
// 使い方: import * as HL from './house_lib.js'。部品の出どころは setSRC('hh'|'kit')、
// 石の絵が読み込めた時の再描画は setOnTex(fn)、描く先は drawPlaced(list,reg,root) の root。
import * as THREE from 'three';
import {mergeGeometries} from '../sekai-hex/design/vendor/BufferGeometryUtils.js';
// ---- 格子(仮の寸法) ----
const C=2.0,H=2.6,Y0=0.4,J=0.25,TW=0.25;
// ---- 地域ごとの材質の組(色は私の見立て・仮) ----
const REG={
 plaster:{n:'白漆喰と木骨・赤茶の瓦',wall:0xebe3d0,beam:0x4a3524,roof:0xa5563c,rt:.1,pitch:.9,trim:0x9c978c,timber:true,jetty:true,door:0x5b3b22,chim:0x9a5a46,pat:{sq:.5,close:.3,herring:.2},re:{gable:.7,half:.15,hip:.15},like:{W:3,LH:1.5,H:1.5}},
 cotswold:{n:'蜂蜜色の石・石のスレート',tex:{wall:'mapstyle/gv/deco/tex/cotswolds_wall.jpg',roof:'mapstyle/gv/deco/tex/cotswolds_roof.jpg'},wall:0xcdac70,beam:0x5a4630,roof:0x7a7368,rt:.13,pitch:1.05,trim:0xb39a67,timber:false,jetty:false,door:0x4d5a52,chim:0xc2a066,re:{gable:.85,half:.15},like:{B:3,TW:2,LH:2}},
 suffolk:{n:'黄土色の塗り壁と木骨・茅葺き',wall:0xe2c48f,beam:0x3b2a1c,roof:0xb0925a,rt:.42,pitch:1.15,trim:0x8f8a80,timber:true,jetty:true,door:0x4a3322,chim:0x9a5a46,pat:{close:.5,sq:.5},re:{gable:.3,half:.35,hip:.35},like:{W:2,H:3,LH:1.5}},
 fachwerk:{n:'白壁と赤茶の木骨・急な瓦(ドイツ中部)',wall:0xf0e8d6,beam:0x7a3422,roof:0x8c3b2c,rt:.1,pitch:1.4,trim:0xa8a29a,timber:true,jetty:true,door:0x5b3b22,chim:0x9a5a46,pat:{mann:.6,sq:.4},re:{gable:.8,half:.2},gfront:.4,like:{LG:4,G:2,M:2}},
 plank:{n:'板張りの壁・灰色の屋根',tex:{wall:'assets/castle/tex/castle_plank.jpg',roof:'assets/castle/tex/castle_roof_dark.jpg'},wall:0x8a5a3c,beam:0x3a2a1c,roof:0x4f4d4a,rt:.1,pitch:1.0,trim:0x5a4636,timber:false,jetty:false,door:0x3e2e20,chim:0x8a857c,re:{gable:.8,half:.2}},
 brick:{n:'赤煉瓦と階段状の破風(低地の町)',wall:0x9b4a36,beam:0x4a3524,roof:0x8e3f2e,rt:.1,pitch:1.3,trim:0xd8d0c0,timber:false,jetty:false,door:0x2f4a3a,chim:0x8a3e2e,re:{step:1},gfront:.65,like:{LG:2,G:3,M:3,RW:2}}
};
const DARK=0x23211f;
// ---- 部品を組む道具(色は頂点に焼き込む) ----
let SRC='hh';
function PB(R,src){
 const parts=[],tw=[],tr_=[],TEX=!!(R&&R.tex&&src==='hh');
 const paint=(g,col)=>{const c=new THREE.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}g.setAttribute('color',new THREE.BufferAttribute(a,3))};
 const put=(g,col,x,y,z,rx,ry,rz)=>{g=g.index?g.toNonIndexed():g;if(g.attributes.uv)g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));
  if(TEX&&col===R.wall){paint(g,0xffffff);tw.push(g)}else if(TEX&&col===R.roof){paint(g,0xffffff);tr_.push(g)}else{paint(g,col);parts.push(g)}};
 const b={
  box(w,h,d,x,y,z,col,rx=0,ry=0,rz=0){put(new THREE.BoxGeometry(w,h,d),col,x,y,z,rx,ry,rz);return b},
  bar(x1,y1,x2,y2,w,z,col){const l=Math.hypot(x2-x1,y2-y1);return b.box(l,w,.06,(x1+x2)/2,(y1+y2)/2,z,col,0,0,Math.atan2(y2-y1,x2-x1))},
  tri(base,hgt,th,col){return b.shape([[-base/2,0],[base/2,0],[0,hgt]],th,col)},
  shape(pts,th,col,x=0,y=0,z=0){const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);s.lineTo(pts[0][0],pts[0][1]);
   put(new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:false}),col,x,y,z-th,0,0,0);return b},
  poly(pts,col){const v=[];for(let i=1;i<pts.length-1;i++){v.push(...pts[0],...pts[i],...pts[i+1],...pts[0],...pts[i+1],...pts[i])}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();put(g,col,0,0,0,0,0,0);return b},
  cyl(r0,r1,h,seg,x,y,z,col,ry=0){put(new THREE.CylinderGeometry(r0,r1,h,seg),col,x,y,z,0,ry,0);return b},
  // 三角形の並び(x,y,z の平らな配列)をそのまま足す(fantasy_kit1.js の段1の部品が使う・12-12)
  raw(pos,col){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();put(g,col,0,0,0,0,0,0);return b},
  geo(){const m=a=>a.length?mergeGeometries(a):null;return{m:m(parts),w:m(tw),r:m(tr_)}}
 };return b}
// 壁の地(木骨なら柱・桁・土台の横木。rail=中の横木の高さ、brace=筋かい)
// 木骨の模様(家ごとに選ぶ): sq=四角の枠と筋かい / close=密な縦柱 / mann=「人の形」の筋かい / herring=煉瓦の詰め物。open=[開口の半幅,下,上]
let PAT='sq';
function wallBase(b,R,rail,brace,open){
 b.box(C,H,TW,0,H/2,-TW/2,R.wall);
 if(!R.timber||PAT==='none')return;
 [-1,1].forEach(s=>b.box(.08,H,.06,s*(C/2-.04),H/2,.03,R.beam));b.box(C,.14,.07,0,H-.07,.035,R.beam);b.box(C,.14,.07,0,.07,.035,R.beam);
 const vstud=(x,w)=>{if(open&&Math.abs(x)<open[0]){if(open[1]>.25)b.box(w,open[1]-.14,.06,x,(open[1]+.14)/2,.03,R.beam);if(open[2]<H-.25)b.box(w,H-.14-open[2],.06,x,(H-.14+open[2])/2,.03,R.beam)}else b.box(w,H-.28,.06,x,H/2,.03,R.beam)};
 if(PAT==='close'){[-.6,-.2,.2,.6].forEach(x=>vstud(x,.11));if(!open)b.box(C,.1,.06,0,H*.5,.03,R.beam);return}
 if(PAT==='mann'&&!open){b.box(.14,H-.28,.06,0,H/2,.03,R.beam);[-1,1].forEach(s=>{b.bar(s*(C/2-.08),.14,0,1.5,.11,.03,R.beam);b.bar(0,1.5,s*(C/2-.08),H-.14,.09,.03,R.beam)});b.box(C,.1,.06,0,.95,.03,R.beam);return}
 if(rail)b.box(C,.1,.06,0,rail,.03,R.beam);if(brace)b.bar(-C/2+.08,.14,-.05,rail||H*.45,.1,.03,R.beam);
 if(PAT==='herring'&&rail)b.box(C-.16,rail-.19,.02,0,(rail+.14)/2,.006,0xa2604b);
}
function win(b,R,x,y,w,h,mull,sh){
 b.box(w,h,.05,x,y,.02,DARK);
 [1,-1].forEach(s=>{b.box(w+.16,.08,.08,x,y+s*(h/2+.04),.04,R.beam);b.box(.08,h,.08,x+s*(w/2+.04),y,.04,R.beam)});
 for(let i=1;i<mull;i++)b.box(.05,h,.06,x-w/2+w*i/mull,y,.04,R.beam);
 b.box(w,.05,.06,x,y+h*.18,.04,R.beam);
 b.box(w+.3,.07,.2,x,y-h/2-.11,.1,R.trim);
 if(sh)[-1,1].forEach(s=>b.box(w/2+.02,h+.05,.05,x+s*(w/2+.1+w/4),y,.05,R.door));
}
function roofSlopes(b,R,d,w,x0){
 const Wd=d*C+(R.jetty?2*J:0),a=Wd/2+.45,ang=Math.atan(R.pitch),rise=Wd/2*R.pitch,len=a/Math.cos(ang);
 [1,-1].forEach(s=>b.box(w,R.rt,len,x0,rise-a*R.pitch/2+R.rt/2/Math.cos(ang),s*a/2,R.roof,s*ang));
 return{Wd,a,ang,rise,len}
}
// ---- 部品の一覧(キット) ----
// ---- 英国の家(hall_house.html)から移した部品(寸法は元のまま・格子の1マスに収まるように置く) ----
const STONE=0x8d8d86,BRICK=0x9a5a46;
const fc=R=>R.timber?R.beam:STONE;
function hhWin(b,R,y,rw,rh,sh){
 b.box(rw,rh,.1,0,y,0,DARK);b.box(rw+.2,rh+.2,.07,0,y,-.01,fc(R));
 b.box(rw+.25,.07,.2,0,y-rh/2-.09,.06,STONE);b.box(rw+.3,.1,.18,0,y+rh/2+.1,.05,fc(R));
 if(sh)[-1,1].forEach(a=>b.box(.34,rh+.1,.05,a*(rw/2+.3),y,.05,R.timber?R.beam:0x4a3524))}
function hhDoor(b,R){b.box(1.54,2.22,.16,0,1.11,.02,fc(R));b.box(1.14,2.07,.1,0,1.035,.08,DARK);b.box(.12,.16,.07,.41,1.0,.14,STONE);b.box(1.54,.12,.68,0,-Y0+.06,.34,STONE)}
const KITDEF=[
 ['plinth','土台の石','すべての壁の下(1マス)',(b,R)=>b.box(C,Y0,.4,0,Y0/2,-.1,R.trim)],
 ['pcorner','土台の角','土台の四隅',(b,R)=>b.box(.42,Y0,.42,0,Y0/2,0,R.trim)],
 ['wall','壁(窓なし)','物置・妻の脇・裏の壁',(b,R)=>wallBase(b,R,H*.45,true)],
 ['win','壁+窓','部屋・2階の部屋',(b,R,h)=>{wallBase(b,R,.85,false,[.55,.85,2.05]);h?hhWin(b,R,1.45,.8,.85,false):win(b,R,0,1.45,.8,1.0,2,false)},'hh'],
 ['win_sh','壁+窓+よろい戸','部屋(家ごとに窓の型を選ぶ)',(b,R,h)=>{wallBase(b,R,.85,false,[.55,.85,2.05]);h?hhWin(b,R,1.45,.8,.85,true):win(b,R,0,1.45,.7,1.0,2,true)},'hh'],
 ['win_wide','壁+大きな窓','広間(明かりが要る)',(b,R,h)=>{wallBase(b,R,.75,false,[.85,.8,2.05]);h?hhWin(b,R,1.5,1.1,.55,false):win(b,R,0,1.4,1.5,1.1,3,false)},'hh'],
 ['win_small','壁+小窓','台所・物置・妻の2階',(b,R,h)=>{wallBase(b,R,H*.45,false,[.35,1.15,2.15]);h?hhWin(b,R,1.6,.45,.85,false):win(b,R,0,1.7,.45,.55,1,false)},'hh'],
 ['door','壁+戸一式','入口(戸・枠・踏み石)',(b,R,h)=>{wallBase(b,R,0,false,[.8,0,2.3]);if(h)return hhDoor(b,R);b.box(.95,1.95,.05,0,.975,.03,R.door);b.box(1.25,.14,.1,0,2.02,.05,R.beam);[-1,1].forEach(s=>b.box(.12,2.0,.1,s*.535,1.0,.05,R.beam));b.box(1.3,.22,.55,0,-.11,.27,R.trim)},'hh'],
 ['shop','壁+店の口','街の店(1階の表だけ)',(b,R)=>{wallBase(b,R,0,false,[.95,.3,2.45]);b.box(1.6,1.45,.05,0,1.15,.02,DARK);b.box(1.75,.08,.45,0,.82,.22,R.door);b.box(1.9,.06,1.0,0,2.2,.45,R.door,.35);[-1,1].forEach(s=>b.box(.1,1.6,.08,s*.85,1.15,.04,R.beam))}],
 ['corner','角の柱','各階の四隅(壁の継ぎ目を隠す)',(b,R)=>b.box(.32,H,.32,0,H/2,0,R.timber?R.beam:R.trim)],
 ['band','階の帯(張り出し)','2階の床の前後',(b,R)=>R.jetty?b.box(C,.22,J+.15,0,-.11,(J+.15)/2-.15,R.beam):b.box(C,.12,.12,0,-.06,.06,R.trim)],
 ['band0','階の帯(妻側)','2階の床の妻側',(b,R)=>R.timber?b.box(C,.2,.1,0,-.1,.05,R.beam):b.box(C,.12,.12,0,-.06,.06,R.trim)],
 ['gable2','妻(奥行き2マス)','奥行き2マスの棟の両端',(b,R)=>gable(b,R,2)],
 ['gable3','妻(奥行き3マス)','奥行き3マスの棟の両端',(b,R)=>gable(b,R,3)],
 ['roof2','屋根(奥行き2マス)','棟の上に1マスずつ',(b,R)=>{const r=roofSlopes(b,R,2,C,0);b.box(C,.16,.3,0,r.rise+R.rt*.8,0,R.roof)}],
 ['roof3','屋根(奥行き3マス)','棟の上に1マスずつ',(b,R)=>{const r=roofSlopes(b,R,3,C,0);b.box(C,.16,.3,0,r.rise+R.rt*.8,0,R.roof)}],
 ['rend2','軒の出(奥行き2マス)','屋根の端(ほかの棟にぶつからない端)',(b,R)=>rend(b,R,2)],
 ['rend3','軒の出(奥行き3マス)','屋根の端(ほかの棟にぶつからない端)',(b,R)=>rend(b,R,3)],
 ['chim2','煙突(奥行き2マス)','炉のある間(台所)',(b,R,h)=>chim(b,R,2,h),'hh'],
 ['chim3','煙突(奥行き3マス)','炉のある間(広間・台所)',(b,R,h)=>chim(b,R,3,h),'hh'],
 ['leanto','差し掛け小屋','台所の裏(貯蔵)',(b,R)=>{b.box(C-.1,2.4,1.6,0,1.2,.8,R.wall);b.box(C+.2,R.rt,2.0,0,2.5+R.rt/2,.85,R.roof,.33);b.box(.45,.45,.04,0,1.5,1.62,DARK);b.box(C-.1,.3,1.6,0,.15,.8,R.trim)}],
 ['porch','ポーチ','入口(3割の家)',(b,R)=>{[-1,1].forEach(s=>b.box(.14,2.5,.14,s*.8,1.25,1.5,R.beam));[-1,1].forEach(s=>b.box(1.1,.08,1.9,s*.5,2.72,.85,R.roof,0,0,-s*.45));b.box(2.0,.12,1.8,0,.06,.9,R.trim)}],
 ['bay','壁+出窓','広間の表(4割の家・1軒に1つ)',(b,R)=>{wallBase(b,R,.75,false,[1.0,.7,2.25]);const y=1.45;b.box(1.7,1.3,.55,0,y,.28,R.wall);b.box(1.4,.9,.06,0,y,.58,DARK);b.box(1.55,1.05,.05,0,y,.57,fc(R));b.box(1.9,.1,.75,0,y-.7,.34,STONE);b.box(1.95,.08,.85,0,y+.78,.3,R.roof,.3)},'only'],
 ['tower','階段塔(2m角)','2階建て・4マス以上の母屋の裏(上階への階段)',(b,R)=>{const tw=2,th=Y0+2*H+1.3,z=1.0;b.box(tw,th,tw,0,th/2,z,R.wall);b.box(tw+.2,.35,tw+.2,0,.175,z,STONE);b.box(tw+.14,.14,tw+.14,0,th-.1,z,STONE);
  [1.3,th-1.0].forEach(y=>{b.box(.3,.7,.1,0,y,z+tw/2+.02,DARK);[-1,1].forEach(a=>b.box(.1,.7,.3,a*(tw/2+.02),y,z,DARK))});
  b.cyl(.01,tw*.82,1.9,4,0,th+.95,z,R.roof,Math.PI/4);b.box(tw+.5,.1,tw+.5,0,th+.02,z,fc(R))},'only'],
 ['wall@close','壁(木骨: 密な縦柱)','木骨の家ごとに模様を選ぶ(英国東部に多い)',(b,R)=>wallBase(b,R,H*.45,true),'new'],
 ['wall@mann','壁(木骨: 人の形の筋かい)','木骨の家ごとに模様を選ぶ(ドイツ中部に多い)',(b,R)=>wallBase(b,R,H*.45,true),'new'],
 ['wall@herring','壁(木骨: 煉瓦の詰め物)','木骨の家ごとに模様を選ぶ',(b,R)=>wallBase(b,R,H*.45,true),'new'],
 ['hgable2','半寄棟の妻(奥行き2マス)','屋根の端が半寄棟の家',(b,R)=>hgable(b,R,2),'new'],
 ['hgable3','半寄棟の妻(奥行き3マス)','屋根の端が半寄棟の家',(b,R)=>hgable(b,R,3),'new'],
 ['half2','半寄棟の屋根の端(1マス)','屋根の端が半寄棟の家(茅葺きに多い)',(b,R)=>halfEnd(b,R,2),'new'],
 ['half3','半寄棟の屋根の端(1マス)','屋根の端が半寄棟の家(茅葺きに多い)',(b,R)=>halfEnd(b,R,3),'new'],
 ['hip2','寄棟の屋根の端(2マス)','屋根の端が寄棟の家(4マス以上の棟)',(b,R)=>hipEnd(b,R,2),'new'],
 ['hip3','寄棟の屋根の端(2マス)','屋根の端が寄棟の家(4マス以上の棟)',(b,R)=>hipEnd(b,R,3),'new'],
 ['step2','階段状の破風(奥行き2マス)','煉瓦の町の妻',(b,R)=>stepg(b,R,2),'new'],
 ['step3','階段状の破風(奥行き3マス)','煉瓦の町の妻',(b,R)=>stepg(b,R,3),'new'],
 ['dorm2','屋根窓(奥行き2マス)','1階建ての屋根裏部屋(5割の家)',(b,R)=>dorm(b,R,2),'new'],
 ['dorm3','屋根窓(奥行き3マス)','1階建ての屋根裏部屋(5割の家)',(b,R)=>dorm(b,R,3),'new'],
 ['bdoor','壁+大戸(両開き)','家畜・荷車の出入り(ロングハウス・低地ドイツの農家)',(b,R)=>{wallBase(b,R,0,false,[.95,0,2.5]);[-1,1].forEach(a=>b.box(.8,2.3,.07,a*.41,1.15,.04,R.door));b.box(1.9,.18,.1,0,2.4,.05,fc(R));[-1,1].forEach(a=>b.box(.14,2.4,.1,a*.95,1.2,.05,fc(R)));b.box(.05,2.3,.08,0,1.15,.06,DARK)},'new2'],
 ['slit','壁+細い窓(狭間)','塔の家・バストルの下の階(守りの家)',(b,R)=>{wallBase(b,R,0,false,[.3,1.0,2.0]);b.box(.42,1.05,.04,0,1.5,.01,R.trim);b.box(.16,.8,.06,0,1.5,.02,DARK)},'new2'],
 ['cren','胸壁(1マス)','塔の家の屋上のふち',(b,R)=>{b.box(C,.18,.55,0,0,-.13,R.trim);b.box(C,.9,.4,0,.45,-.2,R.wall);[-1,1].forEach(a=>b.box(.55,.55,.4,a*.48,1.17,-.2,R.wall))},'new2'],
 ['ccorner','胸壁の角','塔の家の屋上の四隅',(b,R)=>b.box(.6,1.45,.6,0,.72,0,R.wall),'new2'],
 ['flat2','平らな屋上(奥行き2マス)','塔の家',(b,R)=>b.box(C,.18,2*C,0,.09,0,0x77726a),'new2'],
 ['flat3','平らな屋上(奥行き3マス)','塔の家',(b,R)=>b.box(C,.18,3*C,0,.09,0,0x77726a),'new2'],
 ['stair','外階段(石)','バストル(2階の戸へ外から上る)',(b,R)=>{const T=Y0+H;for(let k=0;k<9;k++){const h=(k+1)*T/9;b.box(.22,h,.9,-C/2+.12+k*.21,h/2,.45,R.trim)}b.box(1.0,T,.9,C/2+.5,T/2,.45,R.trim)},'new2'],
 ['hoist','荷揚げ口と梁','商家の妻の上(屋根裏の倉庫)',(b,R)=>{b.box(.9,1.2,.06,0,1.0,.03,DARK);b.box(1.1,.12,.1,0,1.65,.05,fc(R));b.box(.2,.2,1.3,0,2.0,.65,R.beam);b.box(1.2,.06,.7,0,2.2,.3,R.roof,.3);b.box(.04,.9,.04,0,1.5,1.2,0x333333)},'new2'],
 ['arch','壁+馬車の通り口','宿屋の表(中庭へ抜ける)',(b,R)=>{wallBase(b,R,0,false,[.95,0,2.5]);b.box(1.8,2.45+Y0,.05,0,(2.45-Y0)/2,.02,DARK);[-1,1].forEach(a=>b.box(.16,2.5+Y0,.12,a*.95,(2.5-Y0)/2,.06,fc(R)));b.box(2.0,.22,.14,0,2.55,.07,fc(R))},'new2'],
 ['sign','吊り看板','宿屋・店の表',(b,R)=>{b.box(.06,.06,1.0,0,2.35,.5,R.beam);b.box(.7,.5,.05,0,1.95,.85,R.door);b.box(.42,.28,.06,0,1.95,.85,0xd9b44a)},'new2']
];
// ---- 検索で足した部品(12-10): 屋根の端の形・階段状の破風・屋根窓 ----
function rp(R,d){const Wd=d*C+(R.jetty?2*J:0),p=R.pitch,rise=Wd/2*p,tk=R.rt/Math.cos(Math.atan(p));return{Wd,p,rise,tk}}
function face(b,R,pts,tk){b.poly(pts.map(q=>[q[0],q[1]+tk,q[2]]),R.roof);b.poly(pts,R.roof)}
const KH=.6; // 半寄棟: 妻の高さの下6割が壁、上4割が屋根
function hgable(b,R,d){const {Wd,rise,p}=rp(R,d),yk=rise*KH,zk=(rise-yk)/p;b.shape([[-Wd/2,0],[Wd/2,0],[zk,yk],[-zk,yk]],TW,R.wall);
 if(R.timber){b.box(.16,yk-.1,.06,0,(yk-.1)/2,.03,R.beam);b.box(Wd,.16,.07,0,.08,.035,R.beam);b.box(2*zk+.2,.14,.07,0,yk-.07,.035,R.beam)}
 win(b,R,R.timber?.55:0,yk*.45,.4,.45,1,false)}
function halfEnd(b,R,d){const {Wd,rise,p,tk}=rp(R,d),yk=rise*KH,zk=(rise-yk)/p,E=C/2,ov=.45,oh=.35;
 [1,-1].forEach(s=>face(b,R,[[-C/2,rise,0],[E-zk,rise,0],[E+oh,yk-p*oh,s*(zk+oh)],[E+oh,-p*ov,s*(Wd/2+ov)],[-C/2,-p*ov,s*(Wd/2+ov)]],tk));
 face(b,R,[[E-zk,rise,0],[E+oh,yk-p*oh,zk+oh],[E+oh,yk-p*oh,-(zk+oh)]],tk);
 const l=E-zk+C/2;b.box(l,.16,.3,-C/2+l/2,rise+tk*.8,0,R.roof)}
function hipEnd(b,R,d){const {Wd,rise,p,tk}=rp(R,d),run=Wd/2,E=C,ov=.45;
 [1,-1].forEach(s=>face(b,R,[[-C,rise,0],[E-run,rise,0],[E+ov,-p*ov,s*(Wd/2+ov)],[-C,-p*ov,s*(Wd/2+ov)]],tk));
 face(b,R,[[E-run,rise,0],[E+ov,-p*ov,Wd/2+ov],[E+ov,-p*ov,-(Wd/2+ov)]],tk);
 const l=E-run+C;b.box(l,.16,.3,-C+l/2,rise+tk*.8,0,R.roof)}
function stepg(b,R,d){const {Wd,rise,p}=rp(R,d),N=5,h=rise/N;
 for(let i=0;i<N;i++){const w=(rise-i*h)/p+.1;b.box(2*w,h,.3,0,i*h+h/2,-.15,R.wall);b.box(2*w+.08,.08,.36,0,(i+1)*h+.04,-.15,R.trim)}
 b.box(.3,.5,.3,0,rise+.33,-.15,R.trim);win(b,R,0,rise*.3,.5,.6,1,false);b.box(.5,.3,.05,0,rise*.62,.02,DARK)}
function dorm(b,R,d){const {Wd,rise,p}=rp(R,d),zf=Wd/2-.4,yb=rise-p*zf,top=yb+1.25,zb=Math.max(.3,(rise-top)/p),dep=zf-zb;if(dep<.4)return;
 b.box(1.3,top-yb+.4,dep,0,(top+yb-.4)/2,(zf+zb)/2,R.wall);
 b.box(.6,.7,.05,0,yb+.6,zf+.02,DARK);[yb+.99,yb+.21].forEach(y=>b.box(.72,.08,.08,0,y,zf+.04,R.timber?R.beam:R.trim));
 b.shape([[-.65,0],[.65,0],[0,.47]],.1,R.wall,0,top,zf);
 [-1,1].forEach(s=>b.box(.85,.07,dep+.35,s*.36,top+.25,(zf+zb)/2+.15,R.roof,0,0,-s*Math.atan(.5/.7)))}
function gable(b,R,d){const Wd=d*C+(R.jetty?2*J:0),rise=Wd/2*R.pitch;b.tri(Wd,rise,TW,R.wall);
 if(R.timber){b.box(.16,rise-.1,.06,0,(rise-.1)/2,.03,R.beam);b.box(Wd*.5,.14,.06,0,rise*.5,.03,R.beam);b.box(Wd,.16,.07,0,.08,.035,R.beam)}
 win(b,R,R.timber?.55:0,rise*.28,.4,.45,1,false)}
function rend(b,R,d){const r=roofSlopes(b,R,d,.4,.2);b.box(.4,.16,.3,.2,r.rise+R.rt*.8,0,R.roof);
 [1,-1].forEach(s=>b.box(.06,.22,r.len,.42,r.rise-r.a*R.pitch/2,s*r.a/2,R.beam,s*r.ang))}
function chim(b,R,d,hh){const Wd=d*C+(R.jetty?2*J:0),rise=Wd/2*R.pitch,h=rise+1.2;if(hh){b.box(1.1,h,1.1,0,h/2,0,R.chim);b.box(1.3,.2,1.3,0,h+.1,0,STONE);[-.42,0,.42].forEach(x=>b.cyl(.11,.14,.5,8,x,h+.45,0,BRICK));return}b.box(.95,h,.8,0,h/2,0,R.chim);b.box(1.05,.12,.9,0,h+.06,0,R.trim);[-.22,.22].forEach(x=>b.box(.2,.4,.2,x,h+.32,0,0x8a4a38))}
const KITS={};
function geoOf(reg,key){const ck=reg+':'+SRC+':'+key;if(ck in KITS)return KITS[ck];const [id,pat]=String(key).split('@'),h=SRC==='hh';
 const row=KITDEF.find(r=>r[0]===key)||KITDEF.find(r=>r[0]===id);if(!row||(row[4]==='only'&&!h))return KITS[ck]=undefined;
 const R=REG[reg];PAT=pat||'sq';const b=PB(R,SRC);row[3](b,R,h&&row[4]==='hh');PAT='sq';return KITS[ck]=b.geo()}
function kit(reg){return new Proxy({},{get:(t,k)=>geoOf(reg,k)})}
const relevant=(d,R)=>d[0].includes('@')?R.timber:d[0].startsWith('step')?!!(R.re&&R.re.step):true;

// ---- 間取りの型(形の文法の入力) ----
function RNG(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const TYPES=[['I','一列'],['L','L字'],['T','T字'],['U','コ字'],['X','妻入りの翼'],['G','妻入りの町家'],
 ['H','貧しい小屋'],['LH','ロングハウス(人と家畜が同居)'],['W','ウィールデン(真ん中がへこむ)'],['LG','低地ドイツの農家(大屋根と妻の大戸)'],['TW','塔の家'],['B','バストル(下が家畜・外階段)'],['RW','長屋'],['M','商家(荷揚げ口つき)'],['IN','宿屋(馬車の通り口)'],['MN','屋敷(H字)']];
const TN=t=>TYPES.find(x=>x[0]===t);
const wp=(r,o)=>{let t=r()*Object.values(o).reduce((a,b)=>a+b,0);for(const k in o){t-=o[k];if(t<=0)return k}return Object.keys(o)[0]};
const P_re=x=>x==='hip'?'half':x;
function makePlan(type,r,town,reg){
 const RR=REG[reg],sty={pat:RR.timber?wp(r,RR.pat||{sq:1}):'sq',re:wp(r,RR.re||{gable:1}),dorm:r()<.5};
 if(type==='G'){const n=pick(r,[3,4,5]),fl=pick(r,[2,2,3]),f=['shop','room','hall','kitchen','store'].slice(0,n);if(!town)f[0]='room';
  return Object.assign({type,blocks:[{cx:0,cz:0,rot:1,n,d:3,fl,f,entry:-1,main:true,gfront:true}],sh:r()<.5,porch:false,lean:r()<.5,bay:false},sty)}
 // ---- 検索で足した型(12-10 その2): 形・大きさ・用途がひと目で違う家 ----
 const mk=(blocks,ex)=>Object.assign({type,blocks,sh:r()<.5,porch:false,lean:false,bay:false},sty,ex||{});
 if(type==='H')return mk([{cx:0,cz:0,rot:0,n:2,d:2,fl:1,f:['room','room'],entry:0,main:true}],{nochim:true,dorm:false});
 if(type==='LH'){const n=pick(r,[6,7]);return mk([{cx:0,cz:0,rot:0,n,d:2,fl:1,f:['room','hall','hall'].concat(Array(n-3).fill('byre')),entry:2,bdoor:4,main:true}],{dorm:false})}
 if(type==='W')return mk([{cx:0,cz:0,rot:0,n:5,d:3,fl:2,f:['room','hall','hall','kitchen','store'],entry:3,main:true,weald:true}],{re:'hip'});
 if(type==='LG'){const n=pick(r,[5,6]);return mk([{cx:0,cz:0,rot:1,n,d:3,fl:1,f:['byre','byre','byre','hall','room','room'].slice(0,n),entry:-1,main:true,gfront:true,lowg:true}],{re:'half',dorm:false,big:1})}
 // 12-14: 板張りの地方の塔は、石の胸壁でなく寄棟の屋根をかける(感性の判定「板張りの塔の上に石の城の胸壁」)
 if(type==='TW')return mk([{cx:0,cz:0,rot:0,n:3,d:3,fl:4,f:['room','room','room'],entry:1,main:true}],{re:reg==='plank'?'hip':'battle',stone:true,slit:true,nochim:true,dorm:false});
 if(type==='B')return mk([{cx:0,cz:0,rot:0,n:3,d:2,fl:2,f:['byre','byre','kitchen'],entry:-1,updoor:1,main:true,enddoor:true}],{stone:true,slit:true,re:'gable',dorm:false});
 if(type==='RW'){const k=pick(r,[3,4]);return mk([{cx:0,cz:0,rot:0,n:2*k,d:3,fl:town?2:pick(r,[1,2]),f:Array(2*k).fill('room'),entry:-1,main:true,row:k}],{re:P_re(sty.re)})}
 if(type==='M'){const n=pick(r,[3,4]);return mk([{cx:0,cz:0,rot:1,n,d:3,fl:3,f:['shop','hall','kitchen','store'].slice(0,n),entry:-1,main:true,gfront:true}],{hoist:true,re:sty.re==='step'?'step':'gable'})}
 if(type==='IN'){const L=5*C,D=3*C;return mk([{cx:0,cz:0,rot:0,n:5,d:3,fl:2,f:['room','hall','hall','kitchen','store'],entry:1,arch:2,main:true},
   {cx:-(L/2-C),cz:-D/2-1.5*C,rot:1,n:3,d:2,fl:2,f:['room','room','store']},{cx:(L/2-C),cz:-D/2-1.5*C,rot:1,n:3,d:2,fl:2,f:['room','room','store']}],{re:P_re(sty.re),big:1})}
 if(type==='MN'){const L=4*C,D=3*C;return mk([{cx:0,cz:0,rot:0,n:4,d:3,fl:2,f:['hall','hall','hall','hall'],entry:1,main:true},
   {cx:-(L/2+D/2),cz:0,rot:1,n:5,d:3,fl:2,f:Array(5).fill('room')},{cx:L/2+D/2,cz:0,rot:1,n:5,d:3,fl:2,f:['room','room','kitchen','room','room']}],{porch:true,bay:true,big:1})}
 const n=type==='I'?pick(r,[3,4,5]):pick(r,[3,4]),d=3,fl=(town||r()<.6)?2:1,L=n*C,D=d*C;
 let f=n===3?['room','hall','kitchen']:n===4?['room','hall','hall','kitchen']:['room','hall','hall','kitchen','store'];
 if(r()<.5)f=f.slice().reverse();
 const wings=[];
 if(type==='L'||type==='T'||type==='U'){
  f=f.map(x=>x==='kitchen'?'room':x);
  const nw=pick(r,[2,3]),dw=2,flw=r()<.5?1:fl,wf=['kitchen','store','store'].slice(0,nw);
  const xs=type==='L'?[pick(r,[-1,1])*(L/2-dw*C/2)]:type==='T'?[n%2?C/2:0]:[-(L/2-dw*C/2),L/2-dw*C/2];
  xs.forEach((x,i)=>wings.push({cx:x,cz:-D/2-nw*C/2,rot:1,n:nw,d:dw,fl:flw,f:i?['store','store','store'].slice(0,nw):wf}));
 }
 if(type==='X'){const s=pick(r,[-1,1]);f=f.map(x=>x==='room'?'hall':x);if(!f.includes('kitchen'))f[f.length-1]='kitchen';
  wings.push({cx:s*(L/2+D/2),cz:0,rot:1,n:d+2,d:3,fl:2,f:Array(d+2).fill('room')})}
 let entry=-1;for(let i=0;i<n;i++)if(f[i]==='hall'&&(f[i-1]==='kitchen'||f[i+1]==='kitchen'||f[i+1]==='store'||f[i-1]==='store'))entry=i;
 if(entry<0)entry=f.indexOf('hall');if(entry<0)entry=0;
 if(town&&r()<.5)f=f.map((x,i)=>x==='room'&&i!==entry?'shop':x);
 return Object.assign({type,blocks:[{cx:0,cz:0,rot:0,n,d,fl,f,entry,main:true},...wings],sh:r()<.5,porch:r()<.3,lean:r()<.5,bay:r()<.4},sty);
}
// ---- 形の文法: 間取り → 部品の置き場所 ----
const M4=()=>new THREE.Matrix4(),UP=new THREE.Vector3(0,1,0);
const tr=(x,y,z,ry)=>new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z);
function bMat(B){return tr(B.cx,0,B.cz,B.rot*Math.PI/2)}
function aabb(B){const L=B.n*C,D=B.d*C,X=B.rot?D:L,Z=B.rot?L:D;return[B.cx-X/2,B.cx+X/2,B.cz-Z/2,B.cz+Z/2]}
function hiddenBy(p,blocks,self){for(let k=0;k<blocks.length;k++){if(k===self)continue;const a=aabb(blocks[k]);if(p.x>a[0]+.01&&p.x<a[1]-.01&&p.z>a[2]+.01&&p.z<a[3]-.01)return true}return false}
const WK=new Set(['wall','win','win_sh','win_wide','win_small','door','shop','bay']);
function grammar(P,reg){
 P._bay=0;const R=REG[reg],out=[],cells=[];
 const add=(key,Mb,m,stage)=>out.push({key,m:Mb.clone().multiply(m),stage});
 P.blocks.forEach((B,bi)=>{
  const Mb=bMat(B),L=B.n*C,D=B.d*C,top=Y0+B.fl*H;
  const outside=(lx,ly,lz)=>!hiddenBy(new THREE.Vector3(lx,ly,lz).applyMatrix4(Mb),P.blocks,bi);
  for(let fl=0;fl<B.fl;fl++){
   const yb=Y0+fl*H,jz=(R.jetty&&fl>=1)?J:0,zf=D/2+jz;
   const sides=[];
   for(let i=0;i<B.n;i++){const x=-L/2+C*(i+.5);sides.push({side:'front',i,x,z:zf,ry:0,nx:0,nz:1});sides.push({side:'back',i,x,z:-zf,ry:Math.PI,nx:0,nz:-1})}
   for(let j=0;j<B.d;j++){const z=-D/2+C*(j+.5);sides.push({side:'end',i:j,x:L/2,z,ry:Math.PI/2,nx:1,nz:0});sides.push({side:'end',i:j,x:-L/2,z,ry:-Math.PI/2,nx:-1,nz:0})}
   for(const s of sides){
    if(B.weald&&s.side==='front'&&B.f[s.i]==='hall'&&jz)s.z=D/2; // ウィールデン: 広間の2階は張り出さない
    if(!outside(s.x+s.nx*.3,yb+1,s.z+s.nz*.3))continue;
    const fn=s.side==='end'?'end':B.f[s.i],W_=P.sh?'win_sh':'win',mid=s.i===Math.floor(B.d/2);
    let key;
    if(s.side==='front'){
     if(fl===0){
      if(B.row)key=s.i%2===0?'door':W_;
      else if(B.arch===s.i)key='arch';
      else key=(B.main&&s.i===B.entry)?'door':fn==='shop'?'shop':fn==='byre'?(s.i===B.bdoor?'bdoor':'wall'):fn==='hall'?'win_wide':fn==='kitchen'?'win_small':fn==='store'?'wall':W_;
     }else key=(fl===1&&B.updoor===s.i)?'door':(fn==='store'||fn==='byre')?'win_small':W_;
    }else if(s.side==='back'){key=fn==='kitchen'?'win_small':(fn==='store'||fn==='byre')?'wall':(s.i%2===0?W_:'wall')}
    else if(B.gfront&&s.x<0)key=fl===0?(mid?(B.lowg?'bdoor':'door'):(B.lowg?'win_small':B.f[0]==='shop'?'shop':W_)):W_;
    else if(B.enddoor&&s.x<0&&fl===0&&mid)key='door';
    else key=mid?(fl===0?W_:'win_small'):'wall';
    if(P.slit&&fl<=1&&key!=='door'&&key!=='bdoor')key='slit';
    if(SRC==='hh'&&key==='win_wide'&&P.bay&&!P._bay){key='bay';P._bay=1}
    if(R.timber&&(P.stone||P.pat!=='sq')&&(WK.has(key)||key==='slit'||key==='bdoor'))key+='@'+(P.stone?'none':P.pat);
    add(key,Mb,tr(s.x,yb,s.z,s.ry),4);
    cells.push({m:Mb.clone().multiply(tr(s.x,yb,s.z,s.ry)),fn:(s.side==='front'&&fl===0&&B.main&&s.i===B.entry)?'entry':fn});
    if(fl===0&&key!=='arch')add('plinth',Mb,tr(s.x,0,s.side==='end'?s.z:(s.nz*D/2),s.ry),4);
    if(fl===0&&s.side==='front'&&B.updoor===s.i+1)add('stair',Mb,tr(s.x,0,s.z,0),5);
    if(fl===0&&s.side==='front'&&B.arch!=null&&s.i===B.arch+1)add('sign',Mb,tr(s.x,yb,s.z,0),5);
    if(fl===B.fl-1&&P.re==='battle')add('cren',Mb,tr(s.x,top,s.z,s.ry),5);
    if(fl>=1)add(s.side==='end'?'band0':'band',Mb,tr(s.x,yb,s.side==='end'?s.z:s.nz*D/2,s.ry),4);
    if(fl===0&&s.side==='front'&&B.main&&s.i===B.entry&&P.porch)add('porch',Mb,tr(s.x,0,s.z,0),5);
    if(fl===0&&s.side==='back'&&fn==='kitchen'&&P.lean)add('leanto',Mb,tr(s.x,0,s.z,Math.PI),5);
    if(SRC==='hh'&&fl===0&&s.side==='back'&&B.main&&B.fl===2&&B.n>=4&&s.i===B.entry&&outside(s.x,1,-D/2-1.5))add('tower',Mb,tr(s.x,0,s.z,Math.PI),5);
   }
   [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([sx,sz])=>{const x=sx*L/2,z=sz*(D/2+jz);if(outside(x+sx*.3,yb+1,z+sz*.3)||outside(x+sx*.3,yb+1,z-sz*.3)||outside(x-sx*.3,yb+1,z+sz*.3)){add('corner',Mb,tr(x,yb,z,0),4);if(fl===0)add('pcorner',Mb,tr(x,0,sz*D/2,0),4);if(fl===B.fl-1&&P.re==='battle')add('ccorner',Mb,tr(x,top,z,0),5)}});
  }
  // 屋根
  const dk=B.d===2?'2':'3';
  // 屋根の端の形(家ごと): 切妻・半寄棟・寄棟・階段状の破風。寄棟は端の2マスを使うので、足りない棟は半寄棟にする
  const ends=[1,-1].filter(s=>outside(s*(L/2+.3),top-1,0)),skip=new Set();
  let es=P.re;if(es==='hip'&&B.n<2*Math.max(1,ends.length))es='half';
  if(es==='battle'){for(let i=0;i<B.n;i++)skip.add(i),add('flat'+dk,Mb,tr(-L/2+C*(i+.5),top,0,0),5)}
  if(P.hoist&&B.gfront)add('hoist',Mb,tr(-L/2,top,0,-Math.PI/2),5);
  ends.forEach(s=>{
   if(es==='battle')return;
   if(es==='step')add('step'+dk,Mb,tr(s*L/2,top,0,s*Math.PI/2),5);
   else if(es==='half'){const i=s>0?B.n-1:0;skip.add(i);add('half'+dk,Mb,tr(-L/2+C*(i+.5),top,0,s>0?0:Math.PI),5);add('hgable'+dk,Mb,tr(s*L/2,top,0,s*Math.PI/2),5)}
   else if(es==='hip'){const i0=s>0?B.n-2:0;skip.add(i0);skip.add(i0+1);add('hip'+dk,Mb,tr(-L/2+C*(i0+1),top,0,s>0?0:Math.PI),5)}
   else{add('gable'+dk,Mb,tr(s*L/2,top,0,s*Math.PI/2),5);add('rend'+dk,Mb,tr(s*L/2,top,0,s>0?0:Math.PI),5)}});
  for(let i=0;i<B.n;i++)if(!skip.has(i))add('roof'+dk,Mb,tr(-L/2+C*(i+.5),top,0,0),5);
  // 炉 → 煙突
  let ch=P.nochim?9:0;const chx=[];if(B.row){ch=9;for(let u=1;u<B.row;u++){const x=-L/2+2*u*C;chx.push(x);add('chim'+dk,Mb,tr(x,top,0,0),5)}}
  for(let i=0;i<B.n&&ch<2;i++){const a=B.f[i],nb=B.f[i+1];if((a==='hall'&&(nb==='kitchen'||nb==='room'||nb==='hall'&&ch===0))||a==='kitchen'){const x=-L/2+C*(i+(a==='kitchen'?.5:1));chx.push(x);add('chim'+dk,Mb,tr(x,top,0,0),5);ch++;if(a==='hall')i++}}
  // 屋根窓: 1階建ての屋根裏部屋(表の屋根に1マスおき)
  if(B.fl===1&&P.dorm&&P.re!=='step')for(let i=1;i<B.n;i+=2){const x=-L/2+C*(i+.5);if(skip.has(i)||chx.some(c=>Math.abs(c-x)<1.3)||!outside(x,top+1,D/2+1))continue;add('dorm'+dk,Mb,tr(x,top,0,0),5)}
 });
 return{out,cells};
}
// ---- 描く(同じ部品は1回でまとめて描く) ----
// 色だけの部品の素材。initMat() で作る(作る順で描く順が決まるので、ページの側で呼ぶ時を決める)
let MAT=null;function initMat(){return MAT=MAT||new THREE.MeshLambertMaterial({vertexColors:true})}
// 石の絵: 部品をまたいで模様がつながるよう、世界の位置から貼る(1枚=tile m)
const TL=new THREE.TextureLoader(),TM={};
function texMat(url,tile){if(TM[url])return TM[url];const t=TL.load(url,()=>onTex());t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 const m=new THREE.MeshLambertMaterial({map:t,vertexColors:true});m.color.setScalar(1.18);
 m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 wq=vec4(transformed,1.0);vec3 nq=objectNormal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;nq=mat3(instanceMatrix)*nq;\n#endif\nvWP=(modelMatrix*wq).xyz;vWN=normalize(mat3(modelMatrix)*nq);');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;varying vec3 vWN;').replace('#include <map_fragment>','vec3 an=abs(vWN);vec2 tq=an.y>max(an.x,an.z)?vWP.xz:(an.x>an.z?vWP.zy:vWP.xy);diffuseColor*=texture2D(map,tq/'+tile.toFixed(1)+');')};
 return TM[url]=m}
function drawPlaced(list,reg,ROOT){
 const k=kit(reg),by={},R=REG[reg];list.forEach(p=>(by[p.key]=by[p.key]||[]).push(p));
 let tri=0,calls=0;
 for(const key in by){const a=by[key];
  for(const ch of ['m','w','r']){const g=k[key][ch];if(!g)continue;
   const mt=ch==='m'?initMat():ch==='w'?texMat(R.tex.wall,3):texMat(R.tex.roof,3);
   const im=new THREE.InstancedMesh(g,mt,a.length);
   a.forEach((p,i)=>{im.setMatrixAt(i,p.m);im.setColorAt(i,p.col||new THREE.Color(1,1,1))});
   im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;ROOT.add(im);
   tri+=g.attributes.position.count/3*a.length;calls++}}
 return{tri,calls,pieces:list.length,kinds:Object.keys(by).length};
}
function houseJit(r){const s=1+(r()-.5)*.08,sy=1+(r()-.5)*.08,c=1+(r()-.5)*.08;return{S:new THREE.Matrix4().makeScale(s,sy,s),col:new THREE.Color(c*(1+(r()-.5)*.02),c,c*(1+(r()-.5)*.02))}}
function footprint(P){let a=[1e9,-1e9,1e9,-1e9];P.blocks.forEach(B=>{const b=aabb(B);a=[Math.min(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.max(a[3],b[3])]});a[3]+=P.porch?1.8:.6;a[2]-=2.2;return a}

// 町と村に置く型の割合(ONE は1つの町・村に1軒まで)
const POOL={town:{G:2,M:1.5,RW:1.5,IN:.6,I:1,L:.7,T:.7,X:.7,W:.7},vil:{H:1.5,LH:1.5,LG:1,B:1,TW:.4,MN:.4,I:1,L:1,T:.6,U:.6,X:.6,W:1}};
const ONE=new Set(['IN','MN','TW']);
function setSRC(v){SRC=v}
let onTex=()=>{};function setOnTex(f){onTex=f}
export {C,H,Y0,J,TW,REG,DARK,SRC,PB,PAT,wallBase,win,roofSlopes,STONE,BRICK,fc,hhWin,hhDoor,KITDEF,rp,face,KH,hgable,halfEnd,hipEnd,stepg,dorm,gable,rend,chim,KITS,geoOf,kit,relevant,RNG,pick,TYPES,TN,wp,P_re,makePlan,M4,UP,tr,bMat,aabb,hiddenBy,WK,grammar,MAT,texMat,initMat,drawPlaced,houseJit,footprint,setSRC,setOnTex,POOL,ONE};
