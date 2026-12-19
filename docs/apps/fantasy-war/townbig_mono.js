// townbig_mono.js — 街の大きな建物(働きの器)の派生クラス。親の基準クラス「物」(mono.js・城の側)の派生(仕様 parts_spec.html 0-16-3・0-16-4・0-17)。
// 持ち主: 街の物の担当(m-townparts)。ユーザー 12-19 08:22「城以外で、そこそこ大きなクラスとその部品作りを始めよう」。
//
// クラスの木: 物(Mono) → 大きな建物(BigBuilding・働きの器。段 小・中・大で育つ) → 信仰の系統・西の族(FaithWest)
// 1つの建物 = 固定のメンバー(段・身廊の一間の数・文化・土地の材料) + 席(見た目を大きく決める順: 正面 → 身廊の一間 → 翼廊 → 内陣 → 後陣 → 交差部の塔)。
// 席ごとに、制約(段・様式・文化)で候補を絞り、重み(似合う文化・時代)を付け、席の種(サイコロ)で選ぶ(mono.js の fill)。
//
// 見た目の作り込み(0-16-3 の 4-5):
//  - 決める順: 正面(塔の形)を最初に振り、その様式の印(gothic か romanesque)を後の席の制約に足す。後の席は印が合う候補しか出ない(needs)。
//  - 合わない組: ゴシックとロマネスクは1つの建物で混ぜない(候補の not と needs・mono_tags.json の west に [gothic, romanesque])。
//  - そろえる組: 身廊の一間と内陣の一間は1つの組(group 'bay')。1つの建物の中は全部同じ窓と控え壁(本物と同じ)。
//  - ばらつき: 種で 正面の形(段ごとに3つ)・様式・身廊の一間の数・(大は)交差部の塔 が変わる。大きさは区画に入る幅の中だけで変える(縮めない)。
//  - 似合い方: 文化の重み(mono.js の WEIGHT)。煉瓦の欧州(eub)はゴシックが似合い(北ドイツの煉瓦のゴシック)、アルプス(alp)はロマネスクが似合う。
//    時代: 建てた年(m.built)がロマネスク(1000〜1200年)・ゴシック(1150〜1550年)の幅に近い方が重い。
//  - 土地の材料: 文化の既定の材料(PAL)で、壁・飾り・屋根の材料キーを差し替える。置き場所の土地の材料(cons.land)があればそちらが先。
import {Mono, Registry, mixSeed, dice} from './mono.js';
import {FW} from './townbig_kit1.js';

// ---- 文化の既定の材料(土地の材料が無い時)。部品は stone_cut(壁)・stone_rough(飾り)・slate(屋根)で作ってあり、ここで差し替える ----
export const PAL={
 eu:{stone_rough:'stone_cut'}, ne:{stone_rough:'stone_cut',slate:'roof_slate_grey'},
 eub:{stone_cut:'brick_red',stone_rough:'stone_cut',slate:'tile_red'},
 alp:{stone_cut:'plaster',stone_rough:'stone_cut',slate:'roof_slate_grey'},
 fant:{stone_cut:'marble',stone_rough:'marble',slate:'slate_blue'},
 dark:{stone_cut:'stone_rough',slate:'roof_dark'},
 ru:{stone_cut:'plaster',stone_rough:'stone_cut',slate:'roof_slate_grey'}};
const GOTH=['eu','eub','fant','ne','dark'],ROM=['eu','fant','alp','ne','ru'];

// ---- 候補の台帳(この系統の席の候補。役 = 系統:段:席) ----
// 様式の印: 正面が gothic か romanesque を持ち(has)、ほかの席はその印を要る(needs)。反対の印は持ってはいけない(not)
export const BIG_REG=new Registry();
const cand=(id,role,sty,o={})=>BIG_REG.add({kind:'part',id,role,family:'west',paint:true,
 cultures:sty==='g'?GOTH:ROM,era:sty==='g'?[1150,1550]:[1000,1200],...o});
const G={has:['gothic'],not:['romanesque']},R={has:['romanesque'],not:['gothic']};
const NG={needs:['gothic'],not:['romanesque']},NR={needs:['romanesque'],not:['gothic']};
// 正面(段ごとに3つ)。dz=正面の奥行き(m)・h=いちばん高い所(m)。weight=様式ごとの重みの合計がそろうように(ゴシックとロマネスクが半々。そこから文化と時代で傾ける)
cand('fw_S_front_spire','faith:S:front','g',{...G,dz:FW.S.tw,h:[25,25],weight:2});
cand('fw_S_front_pyr','faith:S:front','r',{...R,dz:FW.S.tw,h:[20.5,20.5]});
cand('fw_S_front_bell','faith:S:front','r',{...R,dz:FW.S.wt,h:[18,18],weight:.7});
cand('fw_M_front_spire','faith:M:front','g',{...G,dz:FW.M.tw,h:[40,40],weight:1.2});
cand('fw_M_front_pinn','faith:M:front','g',{...G,dz:FW.M.tw,h:[34,34],cultures:['eu','ne','eub'],weight:.8});
cand('fw_M_front_pyr','faith:M:front','r',{...R,dz:FW.M.tw,h:[37.5,37.5],weight:2});
cand('fw_L_front_spires','faith:L:front','g',{...G,dz:FW.L.tdep,h:[55,55],weight:1.2});
cand('fw_L_front_flat','faith:L:front','g',{...G,dz:FW.L.tdep,h:[40.5,40.5],weight:.8});
cand('fw_L_front_rom','faith:L:front','r',{...R,dz:FW.L.tdep,h:[50,50],weight:2});
for(const st of ['S','M','L'])for(const s of ['g','r']){const N=s==='g'?NG:NR;
 cand('fw_'+st+'_bay_'+s,'faith:'+st+':bay',s,{...N});cand('fw_'+st+'_apse_'+s,'faith:'+st+':apse',s,{...N})}
cand('fw_L_transept_g','faith:L:transept','g',{...NG});cand('fw_L_transept_r','faith:L:transept','r',{...NR});
cand('fw_L_fleche','faith:L:crossing','g',{...NG});cand('fw_L_lantern','faith:L:crossing','r',{...NR});

// ---- 大きな建物(働きの器)の親 ----
// 段: S=小・M=中・L=大。置き場所の区画(cons.lot={w,d})に入る段と大きさを、組む前に決める(縮めない。入らなければ「入らない」)
export class BigBuilding extends Mono{
 static stages={};                 // 段 → {w:外形の幅, fixed:一間の外の長さ(最大), bay:一間の長さ, n:[一間の数の小,大], h:高さ}
 static foot(st,n){const S=this.stages[st];return{w:S.w,d:S.fixed+S.bay*n,h:S.h}}
 static declare(cons={}){const L=Object.values(this.stages);
  return{role:this.role,family:this.family,cultures:this.cultures,paint:true,w:[Math.min(...L.map(s=>s.w)),Math.max(...L.map(s=>s.w))],
   d:[Math.min(...L.map(s=>s.fixed+s.bay*s.n[0])),Math.max(...L.map(s=>s.fixed+s.bay*s.n[1]))],h:[Math.min(...L.map(s=>s.h)),Math.max(...L.map(s=>s.h))],
   stages:Object.fromEntries(Object.entries(this.stages).map(([k,s])=>[k,{w:s.w,d:[s.fixed+s.bay*s.n[0],s.fixed+s.bay*s.n[1]],h:s.h}]))}}
 // 段と一間の数を決める(席を振る前)。段を渡されなければ、区画に入るいちばん大きい段
 plan(){const C=this.constructor,cons=this.cons,lot=cons.lot,order=['L','M','S'];
  const fitsN=st=>{const S=C.stages[st];if(!lot)return S.n[1];if(lot.w<S.w)return-1;return Math.min(S.n[1],Math.floor((lot.d-S.fixed)/S.bay+1e-9))};
  let st=this.m.stage||cons.stage;
  if(st&&!C.stages[st])return{fail:true,why:'段 '+st+' は無い('+C.type+' の段は '+Object.keys(C.stages).join('・')+')'};
  if(st){if(fitsN(st)<C.stages[st].n[0])return{fail:true,why:'区画に入らない('+C.type+' の段 '+st+' は 幅'+C.stages[st].w+'m・奥行き'+(C.stages[st].fixed+C.stages[st].bay*C.stages[st].n[0])+'m から)'}}
  else{st=order.find(s=>C.stages[s]&&fitsN(s)>=C.stages[s].n[0]);if(!st)return{fail:true,why:'区画に入らない(いちばん小さい段も入らない)'}}
  const S=C.stages[st],hi=fitsN(st),roll=dice(mixSeed(this.seed,'n'));
  const n=this.m.n||S.n[0]+Math.floor(roll()*(hi-S.n[0]+1));
  return{st,n,lay:this.pickLayout?this.pickLayout(st):null}}
 fill(){const p=this.plan();if(p.fail){this.fail={fail:true,seat:'段',why:p.why};this.members={};return{fail:this.fail,kids:[]}}
  this.st=p.st;this.n=p.n;this.lay=p.lay;this.pal={...((this.constructor.PAL||PAL)[this.culture]||{}),...(this.cons.land||{})};if(this.beforeSeats)this.beforeSeats();return super.fill()}
 get culture(){return this.m.culture||this.cons.culture||'eu'}
 registry(){return this.m.reg||BIG_REG}
}

// ---- 信仰の系統・西の族(礼拝堂 → 教区の教会 → 大聖堂) ----
export class FaithWest extends BigBuilding{
 static type='big:faith:west';static role='big:faith';static family='west';static cultures=['eu','eub','fant','ne','alp'];
 static name_='信仰の系統・西(礼拝堂・教区の教会・大聖堂)';
 static arch='街の大きな建物・信仰の系統(西)。手本は英仏独の村と町の教会と大聖堂(ゴシックとロマネスク)。大きさは街の中規模に縮めた見立て(parts_spec 0-17)';
 // 外形: 幅は控え壁と飛び梁の外まで。fixed=正面(塔の奥行きの最大)+後陣(+大は翼廊12m と内陣の一間6m)
 // 軒の出・後陣の屋根・飛び梁の小尖塔まで含めた外形(組んで測った値を切り上げ。townbig_test で確かめる)
 static stages={S:{w:10,bay:4,n:[3,5],fixed:10,h:25},
  M:{w:20,bay:5,n:[4,6],fixed:12.5,h:40},
  L:{w:32,bay:6,n:[4,6],fixed:33.5,h:55}};
 get seatList(){const st=this.st||'S',r=k=>'faith:'+st+':'+k;
  const L=[{name:'正面',role:r('front')},{name:'身廊',role:r('bay'),count:o=>o.n,group:'bay'}];
  if(st==='L')L.push({name:'翼廊',role:r('transept')},{name:'内陣',role:r('bay'),group:'bay'});
  L.push({name:'後陣',role:r('apse')});
  if(st==='L')L.push({name:'交差部の塔',role:r('crossing'),optional:true});
  return L}
 // 並べ方: 正面の面を z の大きい側に、奥へ 身廊 → (翼廊 → 内陣) → 後陣。全体の真ん中が原点
 layout(seat,c,i){const st=this.st,P=FW[st],mat=this.pal;
  if(seat.name==='正面'){const len=c.dz+P.bay*this.n+(st==='L'?P.trd+P.bay:0)+P.ap;this.zf=len/2-c.dz;this.len=len;return{at:[0,0,this.zf],mat}}
  const zf=this.zf,nb=this.n*P.bay;
  if(seat.name==='身廊')return{at:[0,0,zf-P.bay*(i+.5)],mat};
  if(seat.name==='翼廊')return{at:[0,0,zf-nb-P.trd/2],mat};
  if(seat.name==='内陣')return{at:[0,0,zf-nb-P.trd-P.bay/2],mat};
  if(seat.name==='後陣')return{at:[0,0,zf-nb-(st==='L'?P.trd+P.bay:0)],mat};
  if(seat.name==='交差部の塔'){const zt=zf-nb-P.trd/2,top=P.nh+P.rise*(P.trd/2)/(P.nw/2);return{at:[0,c.id==='fw_L_lantern'?top-6:top-1,zt],mat}}
  return{at:[0,0,0],mat}}
}

// ---- 信仰の系統・東アジアの族(お堂 → 本堂と鐘楼 → 塔のある伽藍。部品は townbig_kit2.js) ----
// 日本・中国・朝鮮で、屋根の形・塔の造り・伽藍の並べ方の重みが変わる(似合う文化)。材料は PAL_E で差し替える
export const PAL_E={jp:{},kr:{paint_red:'timber_red',timber:'door_green'},cn:{plaster:'paint_red',timber:'door_green'},
 tb:{paint_red:'timber_red',timber:'paint_red'},bt:{paint_red:'timber_red',plaster:'paint_white'}};
const ec=(id,role,cultures,o={})=>BIG_REG.add({kind:'part',id,role,family:'east',paint:true,cultures,...o});
ec('fe_hall_S_iri','faithE:S:hall',['jp','kr']);ec('fe_hall_S_yose','faithE:S:hall',['cn','kr']);ec('fe_hall_S_hogyo','faithE:S:hall',['jp'],{weight:.6});
ec('fe_gate_S_shi','faithE:S:gate',['jp','cn','kr']);ec('fe_gate_S_mune','faithE:S:gate',['jp'],{weight:.7});
ec('fe_lantern','faithE:lantern',['jp','cn','kr']);ec('fe_path8','faithE:path',['jp','cn','kr']);
ec('fe_hall_M_iri','faithE:M:hall',['jp','kr']);ec('fe_hall_M_moko','faithE:M:hall',['jp','cn']);
ec('fe_gate_M_ro','faithE:M:gate',['jp','cn']);ec('fe_gate_M_hak','faithE:M:gate',['jp','kr']);
ec('fe_bell_M_hak','faithE:bell',['jp']);ec('fe_bell_M_open','faithE:bell',['cn','kr','jp'],{weight:.8});
// 塔は塗り替えない(paint:false)。朝鮮の石塔を日本の寺に、中国の塼塔を朝鮮の寺に建てない(似合う文化に無い時だけ、緩め方で同じ族の塔を使う)
ec('fe_pag3','faithE:M:pagoda',['jp','cn'],{has:['wood_pagoda'],paint:false});ec('fe_pag_stone3','faithE:M:pagoda',['kr'],{has:['stone_pagoda'],paint:false});
ec('fe_pag5','faithE:L:pagoda',['jp','kr'],{has:['wood_pagoda'],paint:false});ec('fe_pag_brick','faithE:L:pagoda',['cn'],{has:['brick_pagoda'],paint:false});
ec('fe_hall_L_moko','faithE:L:hall',['jp']);ec('fe_hall_L_jyu','faithE:L:hall',['cn','kr']);ec('fe_hall_L_kodo','faithE:L:lecture',['jp','cn','kr']);
ec('fe_gate_L_nan','faithE:L:gate',['jp','cn']);ec('fe_gate_L_tri','faithE:L:gate',['cn']);
ec('fe_cor4','faithE:cloister',['jp','cn','kr']);ec('fe_cor_corner','faithE:corner',['jp','cn','kr']);ec('fe_court','faithE:court',['jp','cn','kr']);
// 伽藍の並べ方(大): side=金堂と塔が横に並ぶ(法隆寺)・axis=門・塔・金堂・講堂が一直線(四天王寺)・twin=金堂の前に塔が2つ(薬師寺・仏国寺)。文化ごとの重み
const LAYW={jp:{side:4,axis:4,twin:2},cn:{side:1,axis:8,twin:2},kr:{side:1,axis:5,twin:5}};
export class FaithEast extends BigBuilding{
 static type='big:faith:east';static role='big:faith';static family='east';static cultures=['jp','cn','kr'];static PAL=PAL_E;
 static name_='信仰の系統・東アジア(お堂・本堂と鐘楼・伽藍)';static stageNames={S:'お堂(小)',M:'本堂と鐘楼(中)',L:'伽藍(大)'};
 static arch='街の大きな建物・信仰の系統(東アジア)。手本は法隆寺・四天王寺・薬師寺の伽藍、中国の大雄宝殿と塼塔、朝鮮の石塔。大きさは街の中規模に縮めた見立て(parts_spec 0-17-2)';
 // 外形(軒の出まで・真ん中が原点・表=+Z): 小 14×26m・中 30×43m・大 48×62m(一間の数で伸ばさない。区画の奥行きは種で変えない)
 static stages={S:{w:14,bay:1,n:[1,1],fixed:25,h:13},M:{w:30,bay:1,n:[1,1],fixed:42,h:28},L:{w:48,bay:1,n:[1,1],fixed:61,h:42}};
 pickLayout(st){if(st!=='L')return null;const W=LAYW[this.culture]||LAYW.jp,r=dice(mixSeed(this.seed,'layout'))(),t=W.side+W.axis+W.twin;return r*t<W.side?'side':r*t<W.side+W.axis?'axis':'twin'}
 get seatList(){const st=this.st||'S',r=k=>'faithE:'+st+':'+k;
  if(st==='S')return[{name:'堂',role:r('hall')},{name:'門',role:r('gate')},{name:'参道',role:'faithE:path'},{name:'灯籠',role:'faithE:lantern',count:2,group:'lantern'}];
  if(st==='M')return[{name:'本堂',role:r('hall')},{name:'門',role:r('gate')},{name:'鐘楼',role:'faithE:bell'},{name:'塔',role:r('pagoda'),optional:true,count:o=>dice(mixSeed(o.seed,'pagoda'))()<.45?1:0},
   {name:'参道',role:'faithE:path',count:2,group:'path'},{name:'灯籠',role:'faithE:lantern',count:2,group:'lantern'}];
  const twin=this.lay==='twin';
  return[{name:'塔',role:twin?'faithE:M:pagoda':r('pagoda'),count:twin?2:1,group:'pagoda'},{name:'金堂',role:r('hall')},{name:'南大門',role:r('gate')},{name:'講堂',role:r('lecture')},
   {name:'中庭',role:'faithE:court'},{name:'回廊',role:'faithE:cloister',count:COR.length,group:'cor'},{name:'回廊の角',role:'faithE:corner',count:4,group:'corner'},
   {name:'鐘楼',role:'faithE:bell'},{name:'灯籠',role:'faithE:lantern',count:2,group:'lantern'}]}
 layout(seat,c,i,n){const st=this.st,mat=this.pal,o=(x,z,ry=0,y=0)=>({at:[x,y,z],ry,mat});
  if(st==='S'){const d=-.35;if(seat.name==='堂')return o(0,-5.8+d);if(seat.name==='門')return o(0,10.5+d);if(seat.name==='参道')return o(0,4.6+d);return o(i?2.3:-2.3,6.2+d)}
  if(st==='M'){const d=-.25;if(seat.name==='本堂')return o(0,-11+d);if(seat.name==='門')return o(0,16.8+d);if(seat.name==='鐘楼')return o(9.5,3.5+d);if(seat.name==='塔')return o(-9.5,3.5+d);
   if(seat.name==='参道')return o(0,(i?8.9:.9)+d);return o(i?2.6:-2.6,6+d)}
  // 大: 回廊は x -20〜20・z -12.5〜23.5(講堂の奥 -28.5 から南大門の表 29.7 までの真ん中が原点になるよう z に -0.6 ずらす)
  const dz=-.6,L=this.lay;
  if(seat.name==='塔'){if(L==='side')return o(-10.5,4+dz);if(L==='axis')return o(0,12.5+dz);return o(i?10:-10,13+dz)}
  if(seat.name==='金堂'){if(L==='side')return o(6.8,4+dz);return o(0,-1.5+dz)}
  if(seat.name==='南大門')return o(0,25.5+dz);if(seat.name==='講堂')return o(0,-20.5+dz);if(seat.name==='中庭')return o(0,5.5+dz);
  if(seat.name==='回廊'){const q=COR[i];return o(q[0],q[1]+dz,q[2])}
  if(seat.name==='回廊の角'){const q=[[-20,-12.5],[20,-12.5],[-20,23.5],[20,23.5]][i];return o(q[0],q[1]+dz)}
  if(seat.name==='鐘楼')return o(-17,-21+dz);return o(i?3:-3,L==='axis'?19+dz:19+dz)}
}
// 回廊の一間の場所(x, z, 向き)。左右の辺は z の向きのまま、前と奥の辺は90度回す。外側(格子窓)が外を向くように
const COR=[];for(let k=0;k<8;k++){const z=-8.5+4*k;COR.push([-20,z,0],[20,z,180])}
for(let k=0;k<9;k++){const x=-16+4*k;COR.push([x,-12.5,90])}
for(const x of[-14.5,-10.5,10.5,14.5])COR.push([x,23.5,270]);

// ---- 信仰の系統・中東と南アジアの族(町角のモスク → 中庭のモスク → 大モスク。部品は townbig_kit3.js) ----
// 大の様式(オスマン・ペルシャ・ムガル)は種で選び、文化で重みが変わる。様式の印を席の制約に足し、門・塔・回廊は同じ様式の物しか出ない
export const PAL_M={me:{},mea:{ashlar_cream:'mud',stone_cut:'tapial',roof_slate_grey:'mud'},in:{ashlar_cream:'sandstone',stone_cut:'marble',roof_slate_grey:'marble'}};
const mc=(id,role,cultures,o={})=>BIG_REG.add({kind:'part',id,role,family:'middle',paint:true,cultures,...o});
mc('fm_hall_S_dome','faithM:S:hall',['me','in']);mc('fm_hall_S_flat','faithM:S:hall',['mea']);mc('fm_portico_S','faithM:S:porch',['me','mea','in']);
mc('fm_hall_M_dome','faithM:M:hall',['me','in']);mc('fm_hall_M_flat','faithM:M:hall',['mea']);
mc('fm_arc_dome','faithM:M:arcade',['me']);mc('fm_arc_flat','faithM:M:arcade',['mea','in']);mc('fm_fountain','faithM:fountain',['me','mea','in']);mc('fm_gate_M','faithM:M:gate',['me','mea','in']);
// 塔は塗り替えない(オスマンの鉛筆の塔をムガルの街に建てない)
mc('fm_min_pencil30','faithM:minaret',['me'],{paint:false});mc('fm_min_square24','faithM:minaret',['mea','me'],{paint:false,weight:.6});mc('fm_min_mud18','faithM:minaret',['mea'],{paint:false});mc('fm_min_mughal28','faithM:minaret',['in'],{paint:false});
const ST3=s=>({has:[s],needs:[s]}),NS=s=>({needs:[s],paint:false});
mc('fm_hall_L_ott','faithM:L:hall',['me','mea','in'],ST3('ottoman'));mc('fm_hall_L_per','faithM:L:hall',['me','mea','in'],ST3('persian'));mc('fm_hall_L_mug','faithM:L:hall',['me','mea','in'],ST3('mughal'));
for(const [id,st] of [['fm_gate_L_ott','ottoman'],['fm_gate_L_per','persian'],['fm_gate_L_mug','mughal']])mc(id,'faithM:L:gate',['me','mea','in'],NS(st));
mc('fm_min_pencil50','faithM:L:minaret',['me','mea','in'],NS('ottoman'));mc('fm_min_mughal40','faithM:L:minaret',['me','mea','in'],NS('mughal'));
mc('fm_plinth_mug','faithM:L:plinth',['me','mea','in'],NS('mughal'));mc('fm_court_L','faithM:L:court',['me','mea','in']);
// 回廊の一間は大でも中と同じ部品(様式で決まる: オスマンとペルシャは丸屋根、ムガルは平ら。席の fix で決める)
const STYW={me:{ottoman:5,persian:4,mughal:1},mea:{ottoman:2,persian:5,mughal:1},in:{ottoman:1,persian:2,mughal:7}};
// 大の並べ方(様式ごと): 礼拝堂・回廊の一間(x,z,向き)・門・塔・中庭・泉。z は真ん中が原点になるよう決めた
const MIDL={
 ottoman:{hall:[0,-17],court:[0,15],arc:[...[2,6,10,14,18,22,26].flatMap(z=>[[-17,z-2,90],[17,z-2,-90]]),[-7,30,180],[-11,30,180],[7,30,180],[11,30,180]],arcId:'fm_arc_dome',gate:[0,30],min:[[-16.5,-3.5],[16.5,-3.5],[-16.5,30],[16.5,30]],fount:[0,15],y:0},
 persian:{hall:[0,-16.5],court:[0,7],arc:[...[-6,-2,2,6,10,14,18].flatMap(z=>[[-18,z,90],[18,z,-90]]),[-11,22,180],[-15,22,180],[11,22,180],[15,22,180]],arcId:'fm_arc_dome',gate:[0,25],min:[],fount:[0,7],y:0},
 mughal:{hall:[0,-14],court:[0,4],arc:[...[-3,1,5,9,13,17].flatMap(z=>[[-23,z,90],[23,z,-90]]),[-12,19,180],[-16,19,180],[-20,19,180],[12,19,180],[16,19,180],[20,19,180]],arcId:'fm_arc_flat',gate:[0,19],min:[[-22.5,-9],[22.5,-9]],fount:[0,4],y:2}};
export class FaithMiddle extends BigBuilding{
 static type='big:faith:middle';static role='big:faith';static family='middle';static cultures=['me','mea','in'];static PAL=PAL_M;
 static name_='信仰の系統・中東と南アジア(町角のモスク・中庭のモスク・大モスク)';static stageNames={S:'町角のモスク(小)',M:'中庭のモスク(中)',L:'大モスク(大)'};
 static arch='街の大きな建物・信仰の系統(中東と南アジア)。手本はオスマンのモスク(スレイマニエ)・ペルシャの金曜モスク(イスファハーン)・ムガルのジャーマー・マスジド、土の町のモスク。大きさは街の中規模に縮めた見立て(parts_spec 0-17-3)';
 // 外形(軒と塔の露台まで・真ん中が原点・表=+Z): 小 16×16m・中 36×39m・大 52.5×67m
 static stages={S:{w:16,bay:1,n:[1,1],fixed:15,h:31},M:{w:36,bay:1,n:[1,1],fixed:38,h:31},L:{w:52.5,bay:1,n:[1,1],fixed:66,h:51}};
 pickLayout(st){if(st!=='L')return null;const W=STYW[this.culture]||STYW.me,r=dice(mixSeed(this.seed,'style'))(),t=W.ottoman+W.persian+W.mughal;return r*t<W.ottoman?'ottoman':r*t<W.ottoman+W.persian?'persian':'mughal'}
 get seatList(){const st=this.st||'S',r=k=>'faithM:'+st+':'+k;
  if(st==='S')return[{name:'礼拝堂',role:r('hall')},{name:'塔',role:'faithM:minaret',cons:{h:[0,30]}},{name:'柱廊',role:r('porch')}];
  if(st==='M')return[{name:'礼拝堂',role:r('hall')},{name:'塔',role:'faithM:minaret',count:o=>dice(mixSeed(o.seed,'minarets'))()<.5?1:2,group:'min'},{name:'門',role:r('gate')},
   {name:'回廊',role:r('arcade'),count:MIDM.arc.length,group:'arc'},{name:'泉',role:'faithM:fountain'}];
  const s=this.lay,P=MIDL[s],c={has:[s]};
  const L=[{name:'礼拝堂',role:r('hall'),cons:c},{name:'門',role:r('gate'),cons:c},{name:'塔',role:r('minaret'),cons:c,count:P.min.length,group:'min',optional:true},
   {name:'回廊',role:'faithM:M:arcade',count:P.arc.length,group:'arc'},{name:'中庭',role:'faithM:L:court'},{name:'泉',role:'faithM:fountain'}];
  if(s==='mughal')L.push({name:'基壇',role:r('plinth'),cons:c});return L}
 // 大の回廊の一間は様式で決まる(親の席を入れ替える口 swap と同じ仕組み。種で振らない)
 beforeSeats(){if(this.st==='L'){this._fix={...(this._fix||{}),'回廊':{id:MIDL[this.lay].arcId,gen:0}}}}
 layout(seat,c,i){const st=this.st,mat=this.pal;let o=(x,z,ry=0,y=0)=>({at:[x,y,z],ry,mat});
  if(st==='S'){const d=1.05,e=-1.5;if(seat.name==='礼拝堂')return o(e,-3+d);if(seat.name==='柱廊')return o(e,3.8+d);return o(6.5+e,3.5+d)}
  if(st==='M'){const P=MIDM,d=.85;if(seat.name==='礼拝堂')return o(0,P.hall+d);if(seat.name==='門')return o(0,P.gate+d);if(seat.name==='泉')return o(0,P.fount+d);
   if(seat.name==='塔')return o(i?-14.5:14.5,P.hall+4+d);const q=P.arc[i];return o(q[0],q[1]+d,q[2])}
  const P=MIDL[this.lay],y=P.y,o2=o;o=(x,z,ry=0,yy=0)=>o2(x,z-.5,ry,yy);
  if(seat.name==='基壇')return o(0,0);if(seat.name==='礼拝堂')return o(P.hall[0],P.hall[1],0,y);if(seat.name==='門')return o(P.gate[0],P.gate[1],0,y);
  if(seat.name==='中庭')return o(P.court[0],P.court[1],0,y);if(seat.name==='泉')return o(P.fount[0],P.fount[1],0,y);
  if(seat.name==='塔'){const q=P.min[i];return o(q[0],q[1],0,y)}const q=P.arc[i];return o(q[0],q[1],q[2],y)}
}
const MIDM={hall:-12,gate:16,fount:4,arc:[...[-4,0,4,8,12].flatMap(z=>[[-13,z,90],[13,z,-90]]),[-6,16,180],[-10,16,180],[6,16,180],[10,16,180]]};

// ---- 信仰の系統・異世界の族(光の神殿・影の神殿・森の神殿。部品は townbig_kit4.js) ----
// 異世界の3つの文化は建て方が根から違う(白い切石と水晶/黒い石と溶岩/大樹と立石)ので、文化ごとに形と席を分ける。
// 役の名前に文化を入れる(faithF:文化:段:席)ので、ほかの文化の部品は候補に出ない(緩めても混ざらない)。部品は塗り替えない(paint:false)。
// front=部品の原点から表の端まで(m)。主の建物の表を決まった線にそろえて置く
const fc=(id,cul,role,o={})=>BIG_REG.add({kind:'part',id,role:'faithF:'+cul+':'+role,family:'fantasy',paint:false,cultures:[cul],...o});
fc('ft_S_tholos','fant','S:shrine',{front:6.4});fc('ft_S_spring','fant','S:shrine',{front:6.4,weight:.8});fc('ft_S_spire','fant','S:spire');fc('ft_lamp','fant','lamp');fc('ft_path8','fant','path');
fc('ft_M_peri','fant','M:hall',{front:15.6});fc('ft_M_apse','fant','M:hall',{front:12.5});fc('ft_M_tower','fant','M:tower');fc('ft_M_tower_round','fant','M:tower');fc('ft_M_gate','fant','M:gate');fc('ft_M_pool','fant','M:pool');
fc('ft_L_rot_crys','fant','L:main',{front:13});fc('ft_L_rot_star','fant','L:main',{front:13});fc('ft_L_portico','fant','L:portico');fc('ft_L_spire_slim','fant','L:spire');fc('ft_L_spire_tier','fant','L:spire',{weight:.8});
fc('ft_L_pool','fant','L:pool');fc('ft_L_gate','fant','L:gate');fc('ft_L_court','fant','L:court');
fc('dk_S_obel','dark','S:shrine',{front:6});fc('dk_S_cave','dark','S:shrine',{front:6.7});fc('dk_brazier','dark','brazier');fc('dk_path8','dark','path');
fc('dk_M_zig','dark','M:main',{front:12.56});fc('dk_M_hall','dark','M:main',{front:12.6,weight:.8});fc('dk_M_obel','dark','M:obelisk');fc('dk_M_gate','dark','M:gate');fc('dk_M_basin','dark','M:basin');
fc('dk_L_zig','dark','L:main',{front:20.56});fc('dk_L_cath','dark','L:main',{front:20.1,weight:.8});fc('dk_L_tower','dark','L:tower');fc('dk_L_gate','dark','L:gate');fc('dk_L_basin','dark','L:basin');fc('dk_L_court','dark','L:court');
fc('wd_S_oak','wood','S:tree');fc('wd_S_ash','wood','S:tree');fc('wd_S_shrine','wood','S:shrine');fc('wd_S_dolmen','wood','S:shrine');fc('wd_S_ring','wood','S:ring');fc('wd_path6','wood','path');
fc('wd_M_tree','wood','M:tree');fc('wd_M_round','wood','M:hall');fc('wd_M_long','wood','M:hall');fc('wd_M_stones','wood','M:stones');fc('wd_M_gate','wood','M:gate');
fc('wd_L_great','wood','L:tree');fc('wd_L_banyan','wood','L:tree',{weight:.8});fc('wd_L_long','wood','L:hall');fc('wd_L_round','wood','L:hall');fc('wd_L_stones','wood','L:stones');fc('wd_L_gate','wood','L:gate');
// 席と並べ方(文化×段)。p(席, 候補, 番号, 数) → [x, z, 向き(度), 高さ]。z は組み上がりの真ん中が原点になるよう d だけずらす。主の建物は表の線 F にそろえる
const N2=o=>dice(mixSeed(o.seed,'twin'))()<.5?1:2,N24=o=>dice(mixSeed(o.seed,'corner'))()<.5?2:4;
const FANT={
 fant:{
  S:{d:1.5,seats:[['祠','S:shrine'],['尖塔','S:spire',{optional:true,count:o=>dice(mixSeed(o.seed,'spire'))()<.5?1:0}],['参道','path'],['灯','lamp',{count:2,group:'lamp'}]],
   p:{祠:c=>[0,2.4-c.front],尖塔:()=>[0,-11.9],参道:()=>[0,6.4],灯:(c,i)=>[i?2.6:-2.6,8.5]}},
  M:{d:-1.9,seats:[['聖堂','M:hall'],['塔','M:tower',{count:N2,group:'tower'}],['池','M:pool'],['門','M:gate'],['灯','lamp',{count:4,group:'lamp'}]],
   p:{聖堂:c=>[0,9.6-c.front],塔:(c,i)=>[i?13:-13,-12],池:()=>[0,15.2],門:()=>[0,22.5],灯:(c,i)=>[i%2?4.2:-4.2,i<2?12.2:18.2]}},
  L:{d:-5.65,seats:[['中庭','L:court'],['大円堂','L:main'],['柱廊','L:portico'],['尖塔','L:spire',{count:N24,group:'spire'}],['池','L:pool'],['門','L:gate'],['灯','lamp',{count:4,group:'lamp'}]],
   p:{中庭:()=>[0,5.65],大円堂:c=>[0,3-c.front],柱廊:()=>[0,6.5],尖塔:(c,i)=>[i%2?15:-15,i<2?1:-21],池:()=>[0,21.8],門:()=>[0,32.8],灯:(c,i)=>[i%2?5.2:-5.2,i<2?17:26.6]}}},
 dark:{
  S:{d:-.15,seats:[['祠','S:shrine'],['参道','path'],['火鉢','brazier',{count:2,group:'fire'}]],
   p:{祠:c=>[0,3-c.front],参道:()=>[0,7],火鉢:(c,i)=>[i?3.2:-3.2,9.5]}},
  M:{d:-.1,seats:[['神殿','M:main'],['方尖塔','M:obelisk',{count:2,group:'obel'}],['溶岩の池','M:basin'],['門','M:gate'],['火鉢','brazier',{count:2,group:'fire'}]],
   p:{神殿:c=>[0,6.5-c.front],方尖塔:(c,i)=>[i?7:-7,11],溶岩の池:()=>[0,11],門:()=>[0,17],火鉢:(c,i)=>[i?6:-6,15]}},
  L:{d:-.97,seats:[['中庭','L:court'],['大神殿','L:main'],['塔','L:tower',{count:N24,group:'tower'}],['溶岩の池','L:basin'],['門','L:gate'],['火鉢','brazier',{count:4,group:'fire'}]],
   p:{中庭:()=>[0,.97],大神殿:c=>[0,12.5-c.front],塔:(c,i)=>[i%2?23.5:-23.5,i<2?9:-25],溶岩の池:()=>[0,19.5],門:()=>[0,28.5],火鉢:(c,i)=>[i%2?6.5:-6.5,i<2?16:23]}}},
 wood:{
  S:{d:-.6,seats:[['聖樹','S:tree'],['祠','S:shrine'],['石の輪','S:ring'],['参道','path']],
   p:{聖樹:()=>[0,-3.5],祠:()=>[0,2.5],石の輪:()=>[0,-2],参道:()=>[0,8]}},
  M:{d:2.05,seats:[['聖樹','M:tree'],['堂','M:hall'],['石の輪','M:stones'],['門','M:gate']],
   p:{聖樹:()=>[0,-10],堂:()=>[0,2],石の輪:()=>[0,-2],門:()=>[0,15]}},
  L:{d:4.85,seats:[['大樹','L:tree'],['大堂','L:hall'],['石の輪','L:stones'],['門','L:gate']],
   p:{大樹:()=>[0,-16],大堂:()=>[0,6],石の輪:()=>[0,-4],門:()=>[0,23]}}}};
export class FaithFantasy extends BigBuilding{
 static type='big:faith:fantasy';static role='big:faith';static family='fantasy';static cultures=['fant','dark','wood'];static PAL={fant:{},dark:{},wood:{}};
 static name_='信仰の系統・異世界(光の神殿・影の神殿・森の神殿)';static stageNames={S:'祠(小)',M:'神殿(中)',L:'大神殿(大)'};
 static arch='街の大きな建物・信仰の系統(異世界)。白亜=光の神殿(トロスとパルテノンの形に水晶)・黒い石=影の神殿(ジッグラトと方尖塔に溶岩と骨)・木と石=森の神殿(聖樹と立石の輪と茅の堂)。大きさは街の中規模に縮めた見立て(parts_spec 0-17-4)';
 // 外形(真ん中が原点・表=+Z)。3つの文化で外形が違うので、文化ごとの段の表を持ち、申告は3つの中の大きい方
 static stagesBy={fant:{S:{w:13,fixed:24,h:22},M:{w:32,fixed:44,h:36.5},L:{w:35,fixed:58.5,h:47}},
  dark:{S:{w:14,fixed:22,h:13},M:{w:24,fixed:36,h:21},L:{w:53,fixed:58.5,h:41}},
  wood:{S:{w:15.5,fixed:21.5,h:19.5},M:{w:31.5,fixed:35,h:25},L:{w:49,fixed:57.6,h:48.5}}};
 static stages=Object.fromEntries(['S','M','L'].map(st=>{const L=Object.values(FaithFantasy.stagesBy).map(o=>o[st]);return[st,{w:Math.max(...L.map(s=>s.w)),bay:1,n:[1,1],fixed:Math.max(...L.map(s=>s.fixed)),h:Math.max(...L.map(s=>s.h))}]}));
 static stagesFor(cul){const T=this.stagesBy[cul]||this.stagesBy.fant;return Object.fromEntries(Object.entries(T).map(([k,s])=>[k,{...s,bay:1,n:[1,1]}]))}
 // 区画に入るかは、その文化の外形で見る(plan は this.constructor.stages を読むので、文化の表に差し替えて見る)
 plan(){const C=this.constructor,keep=C.stages;C.stages=C.stagesFor(this.culture);try{return super.plan()}finally{C.stages=keep}}
 get T(){return FANT[this.culture]||FANT.fant}
 get seatList(){const st=this.st||'S',cul=FANT[this.culture]?this.culture:'fant';
  return this.T[st].seats.map(([name,role,o])=>({name,role:'faithF:'+cul+':'+role,...(o||{})}))}
 layout(seat,c,i,n){const P=this.T[this.st],q=P.p[seat.name](c,i,n);return{at:[q[0],q[3]||0,q[1]+P.d],ry:q[2]||0,mat:this.pal}}
}

// ---- 市場町の組・西の族: 政(市庁舎)・交易(大倉庫と取引所)・宿(宿屋と馬車宿)。部品は townbig_kit5.js ----
// 小の段は家や今ある街の物(村長の家・市場の館と計量所・家の宿)なので、この3つは中と大だけを持つ(仕様 0-17 の表)。
// 様式の印(石 stone・木骨 timber・煉瓦の段の妻 brick・寄棟 hip)は、主の棟が持ち(has)、同じ建物の一間はその印を要る(needs)ので混ぜない。
// 似合い方: 煉瓦の欧州(eub)と北欧(ne)は煉瓦の段の妻、アルプス(alp)とロシア(ru)は木骨と玉ねぎの頂、欧州の石(eu)は石と尖り屋根が重い。材料は PAL で塗り替える
const MKT=['eu','eub','alp','ne','ru','fant'];
const wc=(id,role,cultures,o={})=>BIG_REG.add({kind:'part',id,role,family:'west',paint:true,cultures,...o});
const STY={stone:['eu','eub','ne','fant','ru'],timber:['alp','ne','eu','ru'],hip:['eu','fant','ru'],brick:['eub','ne','eu']};
for(const st of ['M','L']){for(const s of ['stone','timber','hip'])wc('cv_'+st+'_hall_'+s,'civic:'+st+':hall',STY[s],{has:[s],front:{stone:10,timber:10,hip:10}[s]});
 wc('cv_'+st+'_bel_spire','civic:'+st+':belfry',['eu','eub','ne','fant']);wc('cv_'+st+'_bel_cupola','civic:'+st+':belfry',['alp','ru','eu']);wc('cv_'+st+'_bel_turret','civic:'+st+':belfry',['eu','eub','ne'])}
wc('cv_gh_step','civic:guild',['eub','ne','eu']);wc('cv_gh_curve','civic:guild',['eu','fant']);wc('cv_gh_timber','civic:guild',['alp','ne','ru','eu']);
for(const s of ['brick','timber','stone']){const N={needs:[s]};wc('tw_M_front_'+s,'trade:M:front',STY[s],{has:[s]});wc('tw_M_bay_'+s,'trade:M:bay',STY[s],N);wc('tw_M_back_'+s,'trade:M:back',STY[s],N);
 wc('tw_L_ex_'+s,'trade:L:exchange',STY[s],{has:[s]});wc('tw_L_row_'+s,'trade:L:row',STY[s],N)}
wc('tw_yard','trade:yard',MKT);wc('tw_L_gate','trade:L:gate',MKT);wc('tw_L_court','trade:L:court',MKT);
wc('in_M_main_timber','inn:M:main',['alp','ne','eu','ru']);wc('in_M_main_stone','inn:M:main',['eu','eub','fant','ru']);wc('in_M_main_plaster','inn:M:main',['alp','eu']);
wc('in_M_stable_timber','inn:M:stable',['alp','ne','eu','ru']);wc('in_M_stable_stone','inn:M:stable',['eu','eub','fant','ne']);
wc('in_M_barn','inn:M:barn',MKT);wc('in_M_wall','inn:M:wall',MKT);wc('in_well','inn:well',MKT);wc('in_trough','inn:trough',MKT);wc('in_yard','inn:M:yard',MKT);
wc('in_L_front_timber','inn:L:front',['alp','ne','eu','ru']);wc('in_L_front_stone','inn:L:front',['eu','eub','fant','ru']);wc('in_L_stable','inn:L:side',MKT);wc('in_L_rooms','inn:L:side',MKT);
wc('in_L_barn','inn:L:barn',MKT);wc('in_L_yard','inn:L:yard',MKT);
// 政: 市庁舎(中)→ 市庁舎とギルド会館(大)。本館の妻を表に向け、その前に鐘楼(大は鐘楼の左右にギルドハウス2軒)
export class CivicWest extends BigBuilding{
 static type='big:civic:west';static role='big:civic';static family='west';static cultures=MKT;
 static name_='政の系統・西(市庁舎・市庁舎とギルド会館)';static stageNames={M:'市庁舎(中)',L:'市庁舎とギルド会館(大)'};
 static arch='街の大きな建物・政の系統(西)。手本はフランドルとドイツの市庁舎(1階が市のアーケード・上が議場・前に鐘楼)、大はブルッヘの鐘楼とブリュッセルのギルドハウス。大きさは街の中規模に縮めた見立て(parts_spec 0-17-5)';
 static stages={M:{w:18,bay:1,n:[1,1],fixed:27,h:32.5},L:{w:24,bay:1,n:[1,1],fixed:35,h:52.5}};
 get seatList(){const st=this.st||'M',r=k=>'civic:'+st+':'+k;const L=[{name:'本館',role:r('hall')},{name:'鐘楼',role:r('belfry')}];
  if(st==='L')L.push({name:'ギルドハウス',role:'civic:guild',count:2});return L}
 layout(seat,c,i){const mat=this.pal,o=(x,z)=>({at:[x,0,z],mat});
  if(this.st==='M'){const H=-3.05;if(seat.name==='本館')return o(0,H);return o(0,H+13)}
  const H=-4.05;if(seat.name==='本館')return o(0,H);if(seat.name==='鐘楼')return o(0,H+17);return o(i?7.25:-7.25,H+17)}
}
// 交易: 大倉庫(中・妻を道に向けた倉。一間の数は種と区画で変わる)→ 取引所と倉の列(大・中庭を倉が囲む)
export class TradeWest extends BigBuilding{
 static type='big:trade:west';static role='big:trade';static family='west';static cultures=MKT;
 static name_='交易の系統・西(大倉庫・取引所と倉の列)';static stageNames={M:'大倉庫(中)',L:'取引所と倉の列(大)'};
 static arch='街の大きな建物・交易の系統(西)。手本はハンザの倉(リューベックとアムステルダムの妻を道に向けた倉)とアントウェルペンの取引所(中庭を倉が囲む)。大きさは街の中規模に縮めた見立て(parts_spec 0-17-5)';
 static stages={M:{w:15,bay:5,n:[4,6],fixed:9,h:21.5},L:{w:32,bay:5,n:[4,6],fixed:15,h:22}};
 get seatList(){const st=this.st||'M';if(st==='M')return[{name:'表の妻',role:'trade:M:front'},{name:'倉の一間',role:'trade:M:bay',count:o=>o.n,group:'bay'},{name:'奥の妻',role:'trade:M:back'},{name:'荷の置き場',role:'trade:yard'}];
  return[{name:'取引所',role:'trade:L:exchange'},{name:'倉の列',role:'trade:L:row',count:o=>2*o.n,group:'row'},{name:'中庭',role:'trade:L:court',count:o=>o.n,group:'court'},{name:'奥の門',role:'trade:L:gate'}]}
 layout(seat,c,i){const mat=this.pal,n=this.n,o=(x,z,ry=0)=>({at:[x,0,z],ry,mat});
  if(this.st==='M'){const len=9+5*n,zf=len/2-6.5;if(seat.name==='荷の置き場')return o(0,zf+3);if(seat.name==='表の妻')return o(0,zf-.5);if(seat.name==='倉の一間')return o(0,zf-1-2.5-5*i);return o(0,zf-1-5*n-.5)}
  const len=15+5*n,ze=len/2-7.2;if(seat.name==='取引所')return o(0,ze);if(seat.name==='中庭')return o(0,ze-6-2.5-5*i);
  if(seat.name==='倉の列'){const k=i%n,r=i>=n;return o(r?11:-11,ze-6-2.5-5*k,r?180:0)}return o(0,ze-6-5*n-.5)}
}
// 宿: 宿屋(中・表の棟と厩と車小屋が中庭を囲む。厩が左か右かは種)→ 馬車宿(大・4つの棟が中庭を囲む)
export class InnWest extends BigBuilding{
 static type='big:inn:west';static role='big:inn';static family='west';static cultures=MKT;
 static name_='宿の系統・西(宿屋・馬車宿)';static stageNames={M:'宿屋(中)',L:'馬車宿(大)'};
 static arch='街の大きな建物・宿の系統(西)。手本は英国とドイツの馬車宿(表の棟の真ん中を馬車が抜けるアーチ・中庭・厩・回廊のある客室の棟)。大きさは街の中規模に縮めた見立て(parts_spec 0-17-5)';
 static stages={M:{w:23,bay:1,n:[1,1],fixed:27,h:16.5},L:{w:33,bay:1,n:[1,1],fixed:33,h:17.5}};
 pickLayout(st){return dice(mixSeed(this.seed,'mirror'))()<.5?1:-1}
 get seatList(){const st=this.st||'M';if(st==='M')return[{name:'表の棟',role:'inn:M:main'},{name:'厩',role:'inn:M:stable'},{name:'車小屋',role:'inn:M:barn'},{name:'塀',role:'inn:M:wall'},
  {name:'中庭',role:'inn:M:yard'},{name:'井戸',role:'inn:well'},{name:'水桶',role:'inn:trough'}];
  return[{name:'表の棟',role:'inn:L:front'},{name:'左の棟',role:'inn:L:side'},{name:'右の棟',role:'inn:L:side'},{name:'奥の車庫',role:'inn:L:barn'},{name:'中庭',role:'inn:L:yard'},{name:'井戸',role:'inn:well'},{name:'水桶',role:'inn:trough'}]}
 layout(seat,c,i){const mat=this.pal,m=this.lay||1,o=(x,z,ry=0)=>({at:[x*m,0,z],ry,mat});
  if(this.st==='M'){const d=-.45;const P={表の棟:[0,8.5],厩:[-8,-3.5,m>0?0:180],車小屋:[3,-10.5],塀:[10.7,-2],中庭:[2.7,-2],井戸:[3,-1],水桶:[-3.2,-5,90]}[seat.name];return o(P[0],P[1]+d,P[2]||0)}
  const P={表の棟:[0,11.5],左の棟:[-12.5,-1,m>0?0:180],右の棟:[12.5,-1,m>0?180:0],奥の車庫:[0,-12.5],中庭:[0,-1],井戸:[0,-1],水桶:[-7.4,-4,90]}[seat.name];return o(P[0],P[1]-.45,P[2]||0)}
}

// ---- 住まいの上(領主・貴族の館)と守り(兵舎と練兵場)・西の族。部品は townbig_kit6.js ----
// 小の段は家(住まいの上)と城の側の柵と見張り(守り)なので、中と大だけを持つ(仕様 0-17 の表)。
// 館: 表の門と塀 → 前庭 → 左右の翼 → 母屋 → 奥の庭(パリの館の並び)。母屋の様式(classic・timber・palazzo・brick)を翼も要る(混ぜない)。門は種で石のアーチか鉄の門
// 兵舎: 表の門 → 兵舎の棟(一間5mが 中4〜6・大8〜9)と練兵場 → 奥の武器庫か指揮官の館。棟の一間の様式を奥の棟も要る
const SMN={classic:['eu','fant','ru'],timber:['alp','ne','eu','ru'],palazzo:['eu','fant'],brick:['eub','ne']},SBK={stone:['eu','eub','ne','ru','fant','alp'],brick:['eub','ne'],timber:['alp','ne','ru','eu']};
for(const st of ['M','L']){for(const s of Object.keys(SMN)){wc('mn_'+st+'_main_'+s,'manor:'+st+':main',SMN[s],{has:[s]});wc('mn_'+st+'_wing_'+s,'manor:'+st+':wing',SMN[s],{needs:[s]})}
 wc('mn_'+st+'_gate_arch','manor:'+st+':gate',MKT);wc('mn_'+st+'_gate_iron','manor:'+st+':gate',MKT,{weight:.8});wc('mn_'+st+'_court','manor:'+st+':court',MKT);wc('mn_'+st+'_garden','manor:'+st+':garden',MKT);
 for(const s of Object.keys(SBK)){wc('bk_'+st+'_bay_'+s,'barracks:'+st+':bay',SBK[s],{has:[s]});wc('bk_'+st+'_back_'+s,'barracks:'+st+':back',SBK[s],{needs:[s]})}
 wc('bk_'+st+'_gate','barracks:'+st+':gate',MKT);wc('bk_'+st+'_yard','barracks:'+st+':yard',MKT)}
wc('bk_target','barracks:target',MKT);
export class ManorWest extends BigBuilding{
 static type='big:manor:west';static role='big:manor';static family='west';static cultures=MKT;
 static name_='住まいの上の系統・西(貴族の館・大きな館と庭)';static stageNames={M:'貴族の館(中)',L:'大きな館と庭(大)'};
 static arch='街の大きな建物・住まいの上の系統(西)。手本はパリの館(表の門と前庭と左右の翼と奥の庭)・フィレンツェの館・ドイツと英国の木骨の館・北の煉瓦の商人の館。大きさは街の中規模に縮めた見立て(parts_spec 0-17-6)';
 static stages={M:{w:31.5,bay:1,n:[1,1],fixed:40,h:19.5},L:{w:41.5,bay:1,n:[1,1],fixed:50,h:27.5}};
 get seatList(){const st=this.st||'M',r=k=>'manor:'+st+':'+k;return[{name:'母屋',role:r('main')},{name:'翼',role:r('wing'),count:2,group:'wing'},{name:'門',role:r('gate')},{name:'前庭',role:r('court')},{name:'庭',role:r('garden')}]}
 layout(seat,c,i){const mat=this.pal,o=(x,z,ry=0)=>({at:[x,0,z],ry,mat}),M=this.st==='M';
  const P=M?{母屋:[0,-1.5],翼:[12,10.5],門:[0,19.3],前庭:[0,12],庭:[0,-13.75]}:{母屋:[0,0],翼:[16.5,14],門:[0,24.3],前庭:[0,15.5],庭:[0,-16]};const q=P[seat.name];
  if(seat.name==='翼')return o(i?q[0]:-q[0],q[1],i?180:0);return o(q[0],q[1])}
}
export class BarracksWest extends BigBuilding{
 static type='big:barracks:west';static role='big:barracks';static family='west';static cultures=MKT;
 static name_='守りの系統・西(兵舎・兵舎と練兵場)';static stageNames={M:'兵舎(中)',L:'兵舎と練兵場(大)'};
 static arch='街の大きな建物・守りの系統(西)。手本は近世の兵舎(長い2〜3階の棟と練兵場・表の門の塔・奥の武器庫と指揮官の館)。大きさは街の中規模に縮めた見立て(parts_spec 0-17-6)';
 static stages={M:{w:23,bay:5,n:[5,7],fixed:11.8,h:18},L:{w:31,bay:5,n:[8,9],fixed:17,h:21}};
 get seatList(){const st=this.st||'M',r=k=>'barracks:'+st+':'+k;
  return[{name:'兵舎の一間',role:r('bay'),count:o=>st==='M'?o.n:2*o.n,group:'bay'},{name:'奥の棟',role:r('back')},{name:'門',role:r('gate')},{name:'練兵場',role:r('yard'),count:o=>o.n,group:'yard'},{name:'的',role:'barracks:target',count:2,group:'target'}]}
 layout(seat,c,i){const mat=this.pal,n=this.n,o=(x,z,ry=0)=>({at:[x,0,z],ry,mat});
  if(this.st==='M'){const len=11.8+5*n,z0=len/2-6.3;if(seat.name==='門')return o(0,len/2-3.3);if(seat.name==='兵舎の一間')return o(-6,z0-2.5-5*i);if(seat.name==='練兵場')return o(5,z0-2.5-5*i);
   if(seat.name==='奥の棟')return o(0,z0-5*n-2.5);return o(6.5,z0-7.5-(i?5*(n-3):0),0)}
  const len=17+5*n,z0=len/2-10.6;if(seat.name==='門')return o(0,len/2-7.1);if(seat.name==='兵舎の一間'){const k=i%n,r=i>=n;return o(r?10.5:-10.5,z0-2.5-5*k,r?180:0)}
  if(seat.name==='練兵場')return o(0,z0-2.5-5*i);if(seat.name==='奥の棟')return o(0,z0-5*n-3);return o(i?3:-3,z0-7.5-5*(n-3))}
}

// ---- 学び(学寮と図書館・学院)と催し(浴場か芝居小屋・円形闘技場)・西の族。部品は townbig_kit7.js ----
// 0-17 の「学びと催し」は2つの系統に分けた(学びは広場から一歩入った通り・催しは街の外れの広い所と、立つ所と育ち方が違うため)。どちらも中と大の段。
// 学び: 本館や門の塔の様式(gothic・classic・brick)を、同じ建物の塀・棟・図書館も要る(混ぜない)。催し: 中は浴場か芝居小屋を種で、大は円形闘技場(2段か3段・門の形・日よけの柱の有る無し)
const SLN={gothic:['eu','eub','ne','fant'],classic:['eu','fant','ru'],brick:['eub','ne']};
for(const s of Object.keys(SLN)){wc('ln_M_main_'+s,'learning:M:main',SLN[s],{has:[s],front:s==='classic'?9.1:6});wc('ln_M_gate_'+s,'learning:M:gate',SLN[s],{needs:[s]});
 wc('ln_L_tower_'+s,'learning:L:tower',SLN[s],{has:[s]});wc('ln_L_front_'+s,'learning:L:front',SLN[s],{needs:[s]});wc('ln_L_side_'+s,'learning:L:side',SLN[s],{needs:[s]});wc('ln_L_hall_'+s,'learning:L:hall',SLN[s],{needs:[s]})}
wc('ln_M_garden','learning:M:garden',MKT);wc('ln_L_court','learning:L:court',MKT);
wc('sp_M_baths','spectacle:M:main',['eu','fant','ru','eub','ne','alp'],{front:10.1});wc('sp_M_playhouse','spectacle:M:main',['eu','ne','eub','alp'],{front:13.1,weight:.8});wc('sp_M_plaza','spectacle:M:plaza',MKT);
wc('sp_L_amph3','spectacle:L:main',MKT,{has:['tier3']});wc('sp_L_amph2','spectacle:L:main',MKT,{has:['tier2'],weight:.7});wc('sp_L_gate_arch','spectacle:L:gate',MKT);wc('sp_L_gate_tower','spectacle:L:gate',['eu','eub','ne','alp','ru'],{weight:.6});
wc('sp_L_masts3','spectacle:L:masts',MKT,{needs:['tier3']});wc('sp_L_masts2','spectacle:L:masts',MKT,{needs:['tier2']});wc('sp_L_ground','spectacle:L:ground',MKT);
export class LearningWest extends BigBuilding{
 static type='big:learning:west';static role='big:learning';static family='west';static cultures=MKT;
 static name_='学びの系統・西(学寮と図書館・学院)';static stageNames={M:'学寮と図書館(中)',L:'学院(大)'};
 static arch='街の大きな建物・学びの系統(西)。手本はオックスフォードの学寮と中庭(クアドラングル)と門の塔・ルネサンスの図書館・北ドイツの煉瓦の大学。大きさは街の中規模に縮めた見立て(parts_spec 0-17-7)';
 static stages={M:{w:25,bay:1,n:[1,1],fixed:29.6,h:18.5},L:{w:31,bay:1,n:[1,1],fixed:42,h:36}};
 get seatList(){const st=this.st||'M',r=k=>'learning:'+st+':'+k;if(st==='M')return[{name:'本館',role:r('main')},{name:'門',role:r('gate')},{name:'庭',role:r('garden')}];
  return[{name:'門の塔',role:r('tower')},{name:'表の棟',role:r('front'),count:2,group:'front'},{name:'左右の棟',role:r('side'),count:2,group:'side'},{name:'図書館',role:r('hall')},{name:'中庭',role:r('court')}]}
 layout(seat,c,i){const mat=this.pal,o=(x,z,ry=0)=>({at:[x,0,z],ry,mat});
  if(this.st==='M'){const d=2.2;if(seat.name==='本館')return o(0,-2+d);if(seat.name==='門')return o(0,12+d);return o(0,-12.5+d)}
  const d=-.9,P={門の塔:[0,17],図書館:[0,-16],中庭:[0,1]};if(seat.name==='表の棟')return o(i?9:-9,17+d);if(seat.name==='左右の棟')return o(i?12:-12,1+d,i?180:0);const q=P[seat.name];return o(q[0],q[1]+d)}
}
export class SpectacleWest extends BigBuilding{
 static type='big:spectacle:west';static role='big:spectacle';static family='west';static cultures=MKT;
 static name_='催しの系統・西(浴場か芝居小屋・円形闘技場)';static stageNames={M:'浴場か芝居小屋(中)',L:'円形闘技場(大)'};
 static arch='街の大きな建物・催しの系統(西)。手本はローマの浴場・ロンドンのグローブ座・コロッセウムとニームとアルルの円形闘技場。大きさは街の中規模に縮めた見立て(parts_spec 0-17-7)';
 static stages={M:{w:26.5,bay:1,n:[1,1],fixed:30.2,h:19},L:{w:60,bay:1,n:[1,1],fixed:79,h:23.5}};
 get seatList(){const st=this.st||'M';if(st==='M')return[{name:'主の建物',role:'spectacle:M:main'},{name:'前の広場',role:'spectacle:M:plaza'}];
  return[{name:'まわりの敷石',role:'spectacle:L:ground'},{name:'闘技場',role:'spectacle:L:main'},{name:'大門',role:'spectacle:L:gate',count:2,group:'gate'},{name:'帆柱',role:'spectacle:L:masts',optional:true,count:o=>dice(mixSeed(o.seed,'masts'))()<.5?1:0}]}
 layout(seat,c,i){const mat=this.pal,o=(x,z,ry=0,y=0)=>({at:[x,y,z],ry,mat});
  if(this.st==='M'){const F=11.1;if(seat.name==='主の建物')return o(0,F-c.front);return o(0,F+2)}
  if(seat.name==='大門')return o(0,i?-36.3:36.3,i?180:0);return o(0,0)}
}

// ---- 政・交易・宿・東アジアの族(役所・蔵の並びと問屋・旅籠と本陣。部品は townbig_kit8.js) ----
// 塀で囲んだ敷地に、門 → 白い砂利の前庭 → 基壇の上の柱の建物、の並び。材料は PAL_E で塗り替える(朝鮮=赤茶の柱と緑の戸・中国=赤い壁と緑の戸)
const EA=['jp','cn','kr'],ec2=(id,role,cultures,o={})=>BIG_REG.add({kind:'part',id,role,family:'east',paint:true,cultures,...o});
ec2('cvE_gate_naga','civicE:M:gate',['jp'],{paint:false});ec2('cvE_gate_ro','civicE:M:gate',['cn','kr'],{paint:false});ec2('cvE_gate_yaku','civicE:M:gate',['jp','kr'],{weight:.8,paint:false});
ec2('cvE_L_gate_naga','civicE:L:gate',['jp'],{paint:false});ec2('cvE_L_gate_ro','civicE:L:gate',['cn','kr','jp'],{weight:.8});
ec2('cvE_M_hall_iri','civicE:M:hall',['jp','cn']);ec2('cvE_M_hall_kiri','civicE:M:hall',['kr','cn']);ec2('cvE_L_hall','civicE:L:hall',EA);ec2('cvE_L_side','civicE:L:side',EA);ec2('cvE_L_drum','civicE:L:drum',EA);
ec2('cvE_wall_side','civicE:M:wall',EA);ec2('cvE_wall_back','civicE:M:back',EA);ec2('cvE_court','civicE:M:court',EA);ec2('cvE_wall_side_L','civicE:L:wall',EA);ec2('cvE_wall_back_L','civicE:L:back',EA);ec2('cvE_court_L','civicE:L:court',EA);
ec2('twE_M_shop_jp','tradeE:M:shop',['jp','kr'],{paint:false});ec2('twE_M_shop_cn','tradeE:M:shop',['cn'],{paint:false});ec2('twE_M_kura','tradeE:M:kura',EA);ec2('twE_M_lane','tradeE:M:lane',EA);ec2('twE_M_back','tradeE:M:back',EA);
ec2('twE_L_shop_jp','tradeE:L:shop',['jp','kr'],{paint:false});ec2('twE_L_shop_cn','tradeE:L:shop',['cn'],{paint:false});ec2('twE_L_kura','tradeE:L:kura',EA);ec2('twE_L_court','tradeE:L:court',EA);ec2('twE_L_backkura','tradeE:L:back',EA);
ec2('inE_M_main_iri','innE:M:main',['jp','cn']);ec2('inE_M_main_kiri','innE:M:main',['jp','kr']);ec2('inE_M_annex','innE:M:annex',EA);ec2('inE_M_garden','innE:M:garden',EA);ec2('inE_wall_z','innE:M:wall',EA);ec2('inE_wall_back','innE:M:back',EA);
ec2('inE_L_gate','innE:L:gate',EA);ec2('inE_L_main','innE:L:main',EA);ec2('inE_L_wing','innE:L:wing',EA);ec2('inE_L_garden','innE:L:garden',EA);ec2('inE_L_court','innE:L:court',EA);ec2('inE_L_wall','innE:L:wall',EA);ec2('inE_L_back','innE:L:back',EA);
export class CivicEast extends BigBuilding{
 static type='big:civic:east';static role='big:civic';static family='east';static cultures=EA;static PAL=PAL_E;
 static name_='政の系統・東アジア(役所・大きな役所と鼓楼)';static stageNames={M:'役所(中)',L:'大きな役所と鼓楼(大)'};
 static arch='街の大きな建物・政の系統(東アジア)。大の鼓楼と脇の棟が左か右かは種で決める。手本は日本の奉行所と代官所(長屋門・白洲)・中国の衙門(楼門と大堂と鼓楼)・朝鮮の東軒。大きさは街の中規模に縮めた見立て(parts_spec 0-17-8)';
 static stages={M:{w:26.2,bay:1,n:[1,1],fixed:34,h:13},L:{w:34.2,bay:1,n:[1,1],fixed:46,h:17.5}};
 pickLayout(st){return st==='L'?(dice(mixSeed(this.seed,'mirror'))()<.5?1:-1):1}
 get seatList(){const st=this.st||'M',r=k=>'civicE:'+st+':'+k;const L=[{name:'門',role:r('gate')},{name:'本館',role:r('hall')},{name:'塀',role:r('wall'),count:2,group:'wall'},{name:'奥の塀',role:r('back')},{name:'前庭',role:r('court')}];
  if(st==='L')L.push({name:'脇の棟',role:r('side')},{name:'鼓楼',role:r('drum')});return L}
 layout(seat,c,i){const mat=this.pal,o=(x,z,ry=0)=>({at:[x,0,z],ry,mat});
  if(this.st==='M'){const P={門:[0,12],本館:[0,-8.75],奥の塀:[0,-16],前庭:[0,4]};if(seat.name==='塀')return o(i?11.55:-11.55,-2);const q=P[seat.name];return o(q[0],q[1])}
  const m=this.lay||1,d=-1.05,P={門:[0,19],本館:[0,-12],奥の塀:[0,-21],前庭:[0,8],脇の棟:[11.5*m,6,m>0?180:0],鼓楼:[-9*m,11]};if(seat.name==='塀')return o(i?15.55:-15.55,-1+d);const q=P[seat.name];return o(q[0],q[1]+d,q[2]||0)}
}
export class TradeEast extends BigBuilding{
 static type='big:trade:east';static role='big:trade';static family='east';static cultures=EA;static PAL=PAL_E;
 static name_='交易の系統・東アジア(蔵の並び・大問屋と蔵の中庭)';static stageNames={M:'蔵の並び(中)',L:'大問屋と蔵の中庭(大)'};
 static arch='街の大きな建物・交易の系統(東アジア)。手本は京都と近江の町家・川越と倉敷の蔵の並び・大坂の大問屋・中国の商家の大院。大きさは街の中規模に縮めた見立て(parts_spec 0-17-8)';
 static stages={M:{w:16.5,bay:5,n:[3,5],fixed:10.7,h:9.6},L:{w:26.5,bay:5,n:[4,6],fixed:17.2,h:10.5}};
 get seatList(){const st=this.st||'M',r=k=>'tradeE:'+st+':'+k;if(st==='M')return[{name:'表の店',role:r('shop')},{name:'蔵',role:r('kura'),count:o=>o.n,group:'kura'},{name:'道',role:r('lane'),count:o=>o.n,group:'lane'},{name:'奥の塀',role:r('back')}];
  return[{name:'表の店',role:r('shop')},{name:'蔵',role:r('kura'),count:o=>2*o.n,group:'kura'},{name:'中庭',role:r('court'),count:o=>o.n,group:'court'},{name:'奥の大蔵',role:r('back')}]}
 layout(seat,c,i){const mat=this.pal,n=this.n,o=(x,z,ry=0)=>({at:[x,0,z],ry,mat});
  if(this.st==='M'){const len=10.7+5*n,zs=len/2-5.5;if(seat.name==='表の店')return o(0,zs);if(seat.name==='蔵')return o(-2.5,zs-4-2.5-5*i);if(seat.name==='道')return o(4.5,zs-4-2.5-5*i);return o(0,zs-4-5*n-.45)}
  const len=17.2+5*n,zs=len/2-6;if(seat.name==='表の店')return o(0,zs);if(seat.name==='中庭')return o(0,zs-4.5-2.5-5*i);if(seat.name==='蔵'){const k=i%n,r=i>=n;return o(r?8:-8,zs-4.5-2.5-5*k,r?180:0)}return o(0,zs-4.5-5*n-3)}
}
export class InnEast extends BigBuilding{
 static type='big:inn:east';static role='big:inn';static family='east';static cultures=EA;static PAL=PAL_E;
 static name_='宿の系統・東アジア(旅籠・本陣)';static stageNames={M:'旅籠(中)',L:'本陣(大)'};
 static arch='街の大きな建物・宿の系統(東アジア)。離れと奥の棟が左か右かは種で決める。手本は東海道と中山道の宿場の旅籠と本陣(草津宿・関宿)。大きさは街の中規模に縮めた見立て(parts_spec 0-17-8)';
 static stages={M:{w:19,bay:1,n:[1,1],fixed:22.6,h:10.5},L:{w:31,bay:1,n:[1,1],fixed:41.7,h:11.5}};
 pickLayout(st){return dice(mixSeed(this.seed,'mirror'))()<.5?1:-1}
 get seatList(){const st=this.st||'M',r=k=>'innE:'+st+':'+k;if(st==='M')return[{name:'母屋',role:r('main')},{name:'離れ',role:r('annex')},{name:'庭',role:r('garden')},{name:'塀',role:r('wall'),count:2,group:'wall'},{name:'奥の塀',role:r('back')}];
  return[{name:'門',role:r('gate')},{name:'母屋',role:r('main')},{name:'奥の棟',role:r('wing')},{name:'庭',role:r('garden')},{name:'前庭',role:r('court')},{name:'塀',role:r('wall'),count:2,group:'wall'},{name:'奥の塀',role:r('back')}]}
 layout(seat,c,i){const mat=this.pal,m=this.lay||1,o=(x,z,ry=0)=>({at:[x*m,0,z],ry:(seat.name==='離れ'||seat.name==='奥の棟')&&m<0?180:ry,mat});
  if(this.st==='M'){const zm=22.6/2-5.9,P={母屋:[0,zm],離れ:[-4,zm-4.5-5.3],庭:[4.1,zm-4.5-5.3],奥の塀:[0,zm-15.9]};if(seat.name==='塀')return o(i?8.45:-8.45,zm-4.5-5.7);const q=P[seat.name];return o(q[0],q[1])}
  const G=41.7/2-3.4,zm=G-14.45,P={門:[0,G],前庭:[0,G-4.45],母屋:[0,zm],奥の棟:[-10.25,zm-6-8.3],庭:[2.5,zm-6-8.3],奥の塀:[0,zm-6-16.6-.45]};if(seat.name==='塀')return o(i?14.55:-14.55,G-18.75);const q=P[seat.name];return o(q[0],q[1])}
}

// ---- 住まいの上・守り・学び・催し・東アジアの族(部品は townbig_kit9.js) ----
// 住まいの上と学びは「築地塀で囲んだ院」: 門 → 前庭 → 左右の脇の棟 → 主の建物(大は奥に庭か書庫の楼)。門と主の建物は文化に合う物だけ(paint:false)
// 守りは西と同じく一間5mで伸びる(兵の長屋と庭)。催しは中も大も1つの建物で、文化で芝居小屋(日本・朝鮮)か戯台(中国)
const pe=(id,role,cultures,o={})=>ec2(id,role,cultures,{paint:false,...o});
pe('mnE_M_gate_jp','manorE:M:gate',['jp']);pe('mnE_M_gate_cn','manorE:M:gate',['cn']);pe('mnE_M_gate_kr','manorE:M:gate',['kr']);pe('mnE_M_main_jp','manorE:M:main',['jp']);pe('mnE_M_main_cn','manorE:M:main',['cn']);pe('mnE_M_main_kr','manorE:M:main',['kr']);
ec2('mnE_M_wing','manorE:M:wing',EA);ec2('mnE_M_court','manorE:M:court',EA);ec2('mnE_wall_side','manorE:M:wall',EA);ec2('mnE_wall_back','manorE:M:back',EA);
pe('mnE_M_main_jp2','manorE:M:main',['jp']);pe('mnE_M_main_cn2','manorE:M:main',['cn']);pe('mnE_M_main_kr2','manorE:M:main',['kr']);ec2('mnE_L_main2','manorE:L:main',EA);ec2('lnE_M_hall2','learningE:M:main',EA);ec2('lnE_L_hall2','learningE:L:main',EA);
pe('mnE_L_gate_jp','manorE:L:gate',['jp']);pe('mnE_L_gate_cn','manorE:L:gate',['cn']);pe('mnE_L_gate_kr','manorE:L:gate',['kr']);ec2('mnE_L_main','manorE:L:main',EA);ec2('mnE_L_wing','manorE:L:wing',EA);ec2('mnE_L_court','manorE:L:court',EA);ec2('mnE_L_garden','manorE:L:back2',EA);ec2('mnE_L_wall_side','manorE:L:wall',EA);ec2('mnE_L_wall_back','manorE:L:back',EA);
pe('bkE_M_gate_jp','barracksE:M:gate',['jp']);pe('bkE_M_gate_ro','barracksE:M:gate',['cn','kr']);pe('bkE_L_gate_jp','barracksE:L:gate',['jp']);pe('bkE_L_gate_ro','barracksE:L:gate',['cn','kr']);
ec2('bkE_bay','barracksE:bay',EA);ec2('bkE_M_yard','barracksE:M:yard',EA);ec2('bkE_L_yard','barracksE:L:yard',EA);ec2('bkE_tower','barracksE:tower',EA);ec2('bkE_M_back','barracksE:M:back',EA);ec2('bkE_L_back','barracksE:L:back',EA);
pe('lnE_M_gate_jp','learningE:M:gate',['jp']);pe('lnE_M_gate_cn','learningE:M:gate',['cn']);pe('lnE_M_gate_kr','learningE:M:gate',['kr']);ec2('lnE_M_hall','learningE:M:main',EA);ec2('lnE_M_dorm','learningE:M:wing',EA);ec2('lnE_M_court','learningE:M:court',EA);ec2('lnE_wall_side','learningE:M:wall',EA);ec2('lnE_wall_back','learningE:M:back',EA);
pe('lnE_L_gate_jp','learningE:L:gate',['jp']);pe('lnE_L_gate_cn','learningE:L:gate',['cn']);pe('lnE_L_gate_kr','learningE:L:gate',['kr']);ec2('lnE_L_hall','learningE:L:main',EA);ec2('lnE_L_lib','learningE:L:back2',EA);ec2('lnE_L_dorm','learningE:L:wing',EA);ec2('lnE_L_court','learningE:L:court',EA);ec2('lnE_L_wall_side','learningE:L:wall',EA);ec2('lnE_L_wall_back','learningE:L:back',EA);
pe('spE_M_kabuki','spectacleE:M:main',['jp','kr'],{front:12.7});pe('spE_M_xitai','spectacleE:M:main',['cn'],{front:11.9});ec2('spE_M_plaza','spectacleE:M:plaza',EA);
pe('spE_M_kabuki2','spectacleE:M:main',['jp','kr'],{front:12.7});pe('spE_M_xitai2','spectacleE:M:main',['cn'],{front:11.9});pe('spE_L_kabuki2','spectacleE:L:main',['jp','kr'],{front:18.7});pe('spE_L_xilou2','spectacleE:L:main',['cn'],{front:17.9});
pe('spE_L_kabuki','spectacleE:L:main',['jp','kr'],{front:18.7});pe('spE_L_xilou','spectacleE:L:main',['cn'],{front:17.9});ec2('spE_L_plaza','spectacleE:L:plaza',EA);
// 院の並べ方(住まいの上と学びで同じ)。G=門の塀の線
const INE={M:{d:.65,P:{門:[0,13],主:[0,-10],前庭:[0,3.5],奥の塀:[0,-17]},wing:[8,2.5],wall:[11.55,-2]},L:{d:-.82,P:{門:[0,19.5],主:[0,-3],前庭:[0,11],奥:[0,-16.25],奥の塀:[0,-22]},wing:[13,9],wall:[16.55,-1.25]}};
class CourtEast extends BigBuilding{
 static family='east';static cultures=EA;static PAL=PAL_E;
 get seatList(){const st=this.st||'M',T=this.constructor.R,r=k=>T+':'+st+':'+k,N=this.constructor.N;const L=[{name:'門',role:r('gate')},{name:N[0],role:r('main')},{name:N[1],role:r('wing'),count:2,group:'wing'},{name:'前庭',role:r('court')},{name:'塀',role:r('wall'),count:2,group:'wall'},{name:'奥の塀',role:r('back')}];
  if(st==='L')L.push({name:N[2],role:r('back2')});return L}
 layout(seat,c,i){const mat=this.pal,Q=INE[this.st],N=this.constructor.N,o=(x,z,ry=0)=>({at:[x,0,z+Q.d],ry,mat});
  if(seat.name===N[1])return o(i?Q.wing[0]:-Q.wing[0],Q.wing[1],i?180:0);if(seat.name==='塀')return o(i?Q.wall[0]:-Q.wall[0],Q.wall[1]);
  const k=seat.name===N[0]?'主':seat.name===N[2]?'奥':seat.name;const q=Q.P[k];return o(q[0],q[1])}
}
export class ManorEast extends CourtEast{
 static type='big:manor:east';static role='big:manor';static R='manorE';static N=['主屋','脇の棟','奥の庭'];
 static name_='住まいの上の系統・東アジア(武家屋敷と四合院と韓屋・大名屋敷と王府)';static stageNames={M:'屋敷(中)',L:'大きな屋敷(大)'};
 static arch='街の大きな建物・住まいの上の系統(東アジア)。手本は武家屋敷と大名屋敷(長屋門)・北京の四合院と王府・朝鮮の両班の韓屋。大きさは街の中規模に縮めた見立て(parts_spec 0-17-9)';
 static stages={M:{w:26.5,bay:1,n:[1,1],fixed:35.3,h:13},L:{w:34.8,bay:1,n:[1,1],fixed:47.5,h:16}};
}
export class LearningEast extends CourtEast{
 static type='big:learning:east';static role='big:learning';static R='learningE';static N=['講堂','学生の棟','書庫の楼'];
 static name_='学びの系統・東アジア(藩校と書院・学問所と国子監)';static stageNames={M:'書院(中)',L:'学問所(大)'};
 static arch='街の大きな建物・学びの系統(東アジア)。手本は閑谷学校・昌平坂学問所・北京の国子監と孔子廟(棂星門と大成殿と尊経閣)・朝鮮の陶山書院と成均館。大きさは街の中規模に縮めた見立て(parts_spec 0-17-9)';
 static stages={M:{w:26.5,bay:1,n:[1,1],fixed:35.3,h:13},L:{w:36.2,bay:1,n:[1,1],fixed:47.5,h:16}};
}
export class BarracksEast extends BigBuilding{
 static type='big:barracks:east';static role='big:barracks';static family='east';static cultures=EA;static PAL=PAL_E;
 static name_='守りの系統・東アジア(番所・兵営)';static stageNames={M:'番所(中)',L:'兵営(大)'};
 static arch='街の大きな建物・守りの系統(東アジア)。手本は江戸の番所と陣屋の長屋門と火の見櫓・中国と朝鮮の兵営の楼門。大きさは街の中規模に縮めた見立て(parts_spec 0-17-9)';
 static stages={M:{w:26.2,bay:5,n:[4,6],fixed:14.9,h:16.7},L:{w:36.2,bay:5,n:[6,8],fixed:14.9,h:16.7}};
 get seatList(){const st=this.st||'M',r=k=>'barracksE:'+st+':'+k;return[{name:'門',role:r('gate')},{name:'長屋',role:'barracksE:bay',count:o=>st==='M'?o.n:2*o.n,group:'bay'},{name:'庭',role:r('yard'),count:o=>o.n,group:'yard'},{name:'火の見櫓',role:'barracksE:tower'},{name:'武器蔵',role:r('back')}]}
 layout(seat,c,i){const mat=this.pal,n=this.n,o=(x,z,ry=0)=>({at:[x,0,z],ry,mat}),len=14.9+5*n,G=len/2-4.9,z0=G-3.3;
  if(seat.name==='門')return o(0,G);if(seat.name==='武器蔵')return o(0,z0-5*n-3);
  if(this.st==='M'){if(seat.name==='長屋')return o(-8,z0-2.5-5*i);if(seat.name==='庭')return o(4,z0-2.5-5*i);return o(6,z0-2.5-5*(n-1))}
  if(seat.name==='長屋'){const k=i%n,r=i>=n;return o(r?13:-13,z0-2.5-5*k,r?180:0)}if(seat.name==='庭')return o(0,z0-2.5-5*i);return o(0,z0-2.5-5*(n-1))}
}
export class SpectacleEast extends BigBuilding{
 static type='big:spectacle:east';static role='big:spectacle';static family='east';static cultures=EA;static PAL=PAL_E;
 static name_='催しの系統・東アジア(芝居小屋と戯台・大芝居と戯楼)';static stageNames={M:'芝居小屋か戯台(中)',L:'大芝居か戯楼(大)'};
 static arch='街の大きな建物・催しの系統(東アジア)。手本は江戸の芝居小屋(櫓と幟)と江戸三座・中国の会館の戯台と北京の戯楼。大きさは街の中規模に縮めた見立て(parts_spec 0-17-9)';
 static stages={M:{w:21,bay:1,n:[1,1],fixed:29,h:14},L:{w:31,bay:1,n:[1,1],fixed:42,h:18.5}};
 get seatList(){const st=this.st||'M';return[{name:'主の建物',role:'spectacleE:'+st+':main'},{name:'前の広場',role:'spectacleE:'+st+':plaza'}]}
 layout(seat,c,i){const mat=this.pal,M=this.st==='M',F=M?(30/2-4):(43/2-5),o=(x,z)=>({at:[x,0,z],mat});if(seat.name==='主の建物')return o(0,F-c.front);return o(0,F+(M?1.9:2.4))}
}

// ---- 政・交易・宿・中東と南アジアの族(政庁・屋根つきの市場と商館・隊商宿。部品は townbig_kit10.js) ----
// 中東と南アジアの大きな建物は「部屋の棟が四方から中庭を囲み、表に高い門」の形(サライ・隊商宿)。棟・門・中庭・池を部品にし、主の建物だけを替える。
// 文化(me=中東の石の町・mea=土の町・in=南アジア)で形が根から違うので、部品は文化ごとに作り、役の名前に文化を入れる(塗り替えない・混ざらない)
const MDC=['me','mea','in'],mp=(id,role,cu,o={})=>BIG_REG.add({kind:'part',id,role,family:'middle',paint:false,cultures:[cu],...o});
for(const c of MDC){for(const st of ['M','L']){const r=k=>'civicM:'+c+':'+st+':'+k;for(const k of ['gate','front','side','court','pool'])mp('cvM_'+c+'_'+st+'_'+k,r(k),c);
  for(const h of {me:['dome','konak'],mea:['talar','qasr'],in:['diwan','mahal']}[c])mp('cvM_'+c+'_'+st+'_hall_'+h,r('hall'),c);
  const q=k=>'innM:'+c+':'+st+':'+k;for(const k of ['gate','front','side','back','court'])mp('inM_'+c+'_'+st+'_'+k,q(k),c)}
 mp('cvM_'+c+'_L_tower','civicM:'+c+':L:tower',c);mp('twM_'+c+'_portal','tradeM:'+c+':portal',c);mp('twM_'+c+'_bay_a','tradeM:'+c+':bay',c);mp('twM_'+c+'_bay_b','tradeM:'+c+':bay',c);mp('twM_'+c+'_L_hall','tradeM:'+c+':L:hall',c);
 mp('inM_'+c+'_kiosk_a','innM:'+c+':kiosk',c);mp('inM_'+c+'_kiosk_b','innM:'+c+':kiosk',c);mp('inM_'+c+'_L_tower','innM:'+c+':L:tower',c);mp('inM_'+c+'_L_stable','innM:'+c+':L:side',c,{weight:.7})}
const sg=(v)=>v?1:-1;
// 院の並べ方(系統×段)。席 [名前, 役のキー, 数]。P[名前](i, 鏡) → [x, z, 向き(度)]。真ん中が原点
const MIDQ={
 civicM:{M:{seats:[['門','gate'],['表の棟','front',2],['脇の棟','side',2],['謁見の間','hall'],['中庭','court'],['池','pool']],
   P:{門:()=>[0,14],表の棟:i=>[i?9:-9,14.5,180],脇の棟:i=>[i?11.5:-11.5,-2.5,i?-90:90],謁見の間:()=>[0,-11],中庭:()=>[0,3.5],池:()=>[0,3.5]}},
  L:{seats:[['門','gate'],['表の棟','front',2],['脇の棟','side',2],['謁見の間','hall'],['中庭','court'],['池','pool'],['塔','tower']],
   P:{門:()=>[0,20.5],表の棟:i=>[i?12:-12,21,180],脇の棟:i=>[i?16:-16,-3,i?-90:90],謁見の間:()=>[0,-17],中庭:()=>[0,4],池:()=>[0,4],塔:(i,m)=>[-8.5*m,13]}}},
 innM:{M:{seats:[['門','gate'],['表の棟','front',2],['脇の棟','side',2],['奥の棟','back'],['中庭','court'],['中庭の亭','kiosk',1,true]],
   P:{門:()=>[0,12.5],表の棟:i=>[i?10:-10,13,180],脇の棟:i=>[i?13:-13,-3,i?-90:90],奥の棟:()=>[0,-13],中庭:()=>[0,0],中庭の亭:()=>[0,0]}},
  L:{seats:[['門','gate'],['表の棟','front',2],['脇の棟','side',2],['奥の棟','back'],['中庭','court'],['中庭の亭','kiosk',1,true],['角の塔','tower',4]],
   P:{門:()=>[0,17],表の棟:i=>[i?13:-13,18,180],脇の棟:i=>[i?18:-18,-3,i?-90:90],奥の棟:()=>[0,-18],中庭:()=>[0,0],中庭の亭:()=>[0,0],角の塔:i=>[i%2?20.5:-20.5,i<2?20.5:-20.5]}}}};
class CourtMiddle extends BigBuilding{
 static family='middle';static cultures=MDC;static PAL={me:{},mea:{},in:{}};
 pickLayout(st){return this.constructor.R==='civicM'&&st==='L'?(dice(mixSeed(this.seed,'mirror'))()<.5?1:-1):1}
 get seatList(){const st=this.st||'M',R=this.constructor.R,c=MDC.includes(this.culture)?this.culture:'me';
  return MIDQ[R][st].seats.map(([name,k,n,shared])=>({name,role:R+':'+c+':'+(shared?'':st+':')+k,...(n>1?{count:n,group:k}:{})}))}
 layout(seat,c,i){const Q=MIDQ[this.constructor.R][this.st],q=Q.P[seat.name](i,this.lay||1);return{at:[q[0],0,q[1]],ry:q[2]||0,mat:this.pal}}
}
export class CivicMiddle extends CourtMiddle{
 static type='big:civic:middle';static role='big:civic';static R='civicM';
 static name_='政の系統・中東と南アジア(政庁・宮廷の政庁)';static stageNames={M:'政庁(中)',L:'宮廷の政庁と塔(大)'};
 static arch='街の大きな建物・政の系統(中東と南アジア)。部屋の棟が中庭を囲み、表に高い門、奥に謁見の間。大の塔(時計の塔・風の塔・太鼓の楼)が左か右かは種で決める。手本はダマスカスのアサド・パシャの宮・オスマンの町のコナクと時計の塔・ペルシャのターラール・ムガルのディーワーネ・アーム。大きさは街の中規模に縮めた見立て(parts_spec 0-17-10)';
 static stages={M:{w:29.8,bay:1,n:[1,1],fixed:34.9,h:16},L:{w:39.8,bay:1,n:[1,1],fixed:48.9,h:22}};
}
export class InnMiddle extends CourtMiddle{
 static type='big:inn:middle';static role='big:inn';static R='innM';
 static name_='宿の系統・中東と南アジア(隊商宿・大きな隊商宿)';static stageNames={M:'隊商宿(中)',L:'大きな隊商宿(大)'};
 static arch='街の大きな建物・宿の系統(中東と南アジア)。2階の部屋の棟が四方から中庭を囲み、表にラクダの通れる高い門、中庭の真ん中に小さな礼拝所か泉か井戸。大は角の塔と厩の棟。手本はダマスカスとアレッポのハン・イランの隊商宿(キャラバンサライ)・ムガルの街道のサライ。大きさは街の中規模に縮めた見立て(parts_spec 0-17-10)';
 static stages={M:{w:33.8,bay:1,n:[1,1],fixed:32.8,h:16.6},L:{w:46.8,bay:1,n:[1,1],fixed:45.8,h:18.6}};
}
// 交易: 屋根つきの市場(中・両側に店の並ぶ通り。一間4mが種と区画で4〜6)→ 市場と商館(大・市場の奥に丸屋根の商館)
export class TradeMiddle extends BigBuilding{
 static type='big:trade:middle';static role='big:trade';static family='middle';static cultures=MDC;static PAL={me:{},mea:{},in:{}};
 static name_='交易の系統・中東と南アジア(屋根つきの市場・市場と商館)';static stageNames={M:'屋根つきの市場(中)',L:'市場と商館(大)'};
 static arch='街の大きな建物・交易の系統(中東と南アジア)。両側に店の並ぶ通りに屋根をかけた市場(一間4m)。通りの屋根は種で2つの型(丸屋根か、切妻・葦・布)。大は奥に丸屋根の商館。手本はイスタンブルのグランド・バザールとベデステン・アレッポのスーク・イスファハーンのバザールとティムチェ・デリーのチャンドニー・チョーク。大きさは街の中規模に縮めた見立て(parts_spec 0-17-10)';
 static stages={M:{w:15.2,bay:4,n:[4,6],fixed:9.8,h:15.6},L:{w:31.2,bay:4,n:[4,6],fixed:23.8,h:21}};
 get seatList(){const st=this.st||'M',c=MDC.includes(this.culture)?this.culture:'me',r=k=>'tradeM:'+c+':'+k;
  const L=[{name:'表の門',role:r('portal')},{name:'市場の一間',role:r('bay'),count:o=>o.n,group:'bay'}];L.push(st==='M'?{name:'奥の門',role:r('portal')}:{name:'商館',role:r('L:hall')});return L}
 layout(seat,c,i){const n=this.n,M=this.st==='M',len=(M?8:22)+4*n,zf=len/2,o=(z,ry=0)=>({at:[0,0,z],ry,mat:this.pal});
  if(seat.name==='表の門')return o(zf-2);if(seat.name==='市場の一間')return o(zf-6-4*i);if(seat.name==='奥の門')return o(zf-4-4*n-2,180);return o(zf-4-4*n-9)}
}

// ---- 住まいの上・守り・学び・催し・中東と南アジアの族(屋敷・砦・学院・浴場と広場。部品は townbig_kit11.js) ----
// 屋敷・学院・砦も中庭の院(CourtMiddle)に載せる。学院は左右の棟を2つに分けて真ん中にイーワーン(4つのイーワーン)。砦は表と奥が城壁、四隅に塔、奥に主塔
for(const c of MDC){for(const st of ['M','L']){const r=(t,k)=>t+':'+c+':'+st+':'+k;
  for(const k of ['gate','front','side','court'])mp('mnM_'+c+'_'+st+'_'+k,r('manorM',k),c);for(const h of {me:['konak','damas'],mea:['talar','tower'],in:['mahal','haveli']}[c])mp('mnM_'+c+'_'+st+'_main_'+h,r('manorM','main'),c);
  for(const k of ['gate','front','side','iwan','court'])mp('lnM_'+c+'_'+st+'_'+k,r('learningM',k),c);for(const h of {me:['dome','iwan'],mea:['iwan','mud'],in:['iwan','diwan']}[c])mp('lnM_'+c+'_'+st+'_main_'+h,r('learningM','main'),c);
  for(const k of ['gate','front','side','back','yard','keep_a','keep_b'])mp('bkM_'+c+'_'+st+'_'+k,r('barracksM',k.replace(/_[ab]$/,'')),c)}
 mp('mnM_'+c+'_pool','manorM:'+c+':pool',c);mp('lnM_'+c+'_pool','learningM:'+c+':pool',c);mp('lnM_'+c+'_L_minaret','learningM:'+c+':L:minaret',c);mp('bkM_'+c+'_tower','barracksM:'+c+':tower',c);mp('bkM_'+c+'_well','barracksM:'+c+':well',c);
 mp('spM_'+c+'_M_hammam_a','spectacleM:'+c+':M:main',c);mp('spM_'+c+'_M_hammam_b','spectacleM:'+c+':M:main',c);mp('spM_'+c+'_M_plaza','spectacleM:'+c+':M:plaza',c);
 for(const k of ['arc','front','back','gate','pavilion','pool'])mp('spM_'+c+'_L_'+k,'spectacleM:'+c+':L:'+k,c);mp('spM_'+c+'_L_ground_a','spectacleM:'+c+':L:ground',c);mp('spM_'+c+'_L_ground_b','spectacleM:'+c+':L:ground',c)}
Object.assign(MIDQ,{
 manorM:{M:{seats:[['門','gate'],['表の棟','front',2],['脇の棟','side',2],['主屋','main'],['中庭','court'],['池','pool',1,true]],
   P:{門:()=>[0,13.5],表の棟:i=>[i?8:-8,13.5,180],脇の棟:i=>[i?10.5:-10.5,-2.5,i?-90:90],主屋:()=>[0,-11],中庭:()=>[0,2.5],池:()=>[0,2.5]}},
  L:{seats:[['門','gate'],['表の棟','front',2],['脇の棟','side',2],['主屋','main'],['庭','court']],
   P:{門:()=>[0,20],表の棟:i=>[i?11:-11,20,180],脇の棟:i=>[i?15:-15,-3,i?-90:90],主屋:()=>[0,-16],庭:()=>[0,4]}}},
 learningM:{M:{seats:[['門','gate'],['表の棟','front',2],['脇の棟','side',4],['脇のイーワーン','iwan',2],['講堂','main'],['中庭','court'],['池','pool',1,true]],
   P:{門:()=>[0,14],表の棟:i=>[i?9:-9,14.5,180],脇の棟:i=>[i%2?11.5:-11.5,i<2?6.5:-11.5,i%2?-90:90],脇のイーワーン:i=>[i?11.5:-11.5,-2.5,i?-90:90],講堂:()=>[0,-11],中庭:()=>[0,3.5],池:()=>[0,3.5]}},
  L:{seats:[['門','gate'],['表の棟','front',2],['脇の棟','side',4],['脇のイーワーン','iwan',2],['講堂','main'],['中庭','court'],['池','pool',1,true],['塔','minaret',2]],
   P:{門:()=>[0,20.5],表の棟:i=>[i?12:-12,21,180],脇の棟:i=>[i%2?16:-16,i<2?9.75:-15.75,i%2?-90:90],脇のイーワーン:i=>[i?16:-16,-3,i?-90:90],講堂:()=>[0,-17],中庭:()=>[0,4],池:()=>[0,4],塔:i=>[i?7:-7,21]}}},
 barracksM:{M:{seats:[['門','gate'],['表の城壁','front',2],['兵の棟','side',2],['奥の城壁','back'],['主塔','keep'],['練兵場','yard'],['井戸','well',1,true],['角の塔','tower',4,true]],
   P:{門:()=>[0,14],表の城壁:i=>[i?10:-10,15.5],兵の棟:i=>[i?12.5:-12.5,0,i?-90:90],奥の城壁:()=>[0,-15.5],主塔:()=>[0,-8.5],練兵場:()=>[0,0],井戸:()=>[6,3],角の塔:i=>[i%2?14:-14,i<2?16:-16]}},
  L:{seats:[['門','gate'],['表の城壁','front',2],['兵の棟','side',2],['奥の城壁','back'],['主塔','keep'],['練兵場','yard'],['井戸','well',1,true],['角の塔','tower',4,true]],
   P:{門:()=>[0,19.5],表の城壁:i=>[i?13:-13,21.5],兵の棟:i=>[i?17:-17,0,i?-90:90],奥の城壁:()=>[0,-21.5],主塔:()=>[0,-14.2],練兵場:()=>[0,0],井戸:()=>[8,5],角の塔:i=>[i%2?19:-19,i<2?22:-22]}}}});
export class ManorMiddle extends CourtMiddle{
 static type='big:manor:middle';static role='big:manor';static R='manorM';
 static name_='住まいの上の系統・中東と南アジア(屋敷・大きな屋敷と庭)';static stageNames={M:'屋敷(中)',L:'大きな屋敷と庭(大)'};
 static arch='街の大きな建物・住まいの上の系統(中東と南アジア)。2階の棟が中庭を囲み、奥に主屋、中庭に池(大は十字の水路の庭)。手本はダマスカスとアレッポの屋敷・オスマンのコナク・カーシャーンとヤズドの屋敷・ナジュドの土の家・ラージャスターンのハヴェリー。大きさは街の中規模に縮めた見立て(parts_spec 0-17-11)';
 static stages={M:{w:27.8,bay:1,n:[1,1],fixed:33.8,h:16.5},L:{w:37.8,bay:1,n:[1,1],fixed:47.8,h:18.1}};
}
export class LearningMiddle extends CourtMiddle{
 static type='big:learning:middle';static role='big:learning';static R='learningM';
 static name_='学びの系統・中東と南アジア(学院・大きな学院)';static stageNames={M:'学院(中)',L:'大きな学院と塔(大)'};
 static arch='街の大きな建物・学びの系統(中東と南アジア)。学生の部屋の2階の棟が中庭を囲み、左右の棟の真ん中と奥にイーワーン(4つのイーワーンの中庭)、奥の講堂に丸屋根。大は門の左右に塔。手本はイスファハーンとサマルカンドとカイロのマドラサ・ムガルのマドラサ。大きさは街の中規模に縮めた見立て(parts_spec 0-17-11)';
 static stages={M:{w:29.8,bay:1,n:[1,1],fixed:34.8,h:17.6},L:{w:39.8,bay:1,n:[1,1],fixed:48.8,h:32}};
}
export class BarracksMiddle extends CourtMiddle{
 static type='big:barracks:middle';static role='big:barracks';static R='barracksM';
 static name_='守りの系統・中東と南アジア(砦・大きな砦)';static stageNames={M:'砦(中)',L:'大きな砦(大)'};
 static arch='街の大きな建物・守りの系統(中東と南アジア)。表と奥の胸壁のある城壁と左右の兵の棟が練兵場を囲み、四隅に丸い塔、奥に主塔、表に左右の塔のある門。手本は北アフリカのカスバ・イランの土の城・オスマンの町の砦・ラージプートの砦と門。大きさは街の中規模に縮めた見立て(parts_spec 0-17-11)';
 static stages={M:{w:33.7,bay:1,n:[1,1],fixed:36.7,h:21.8},L:{w:43.7,bay:1,n:[1,1],fixed:48.7,h:25.2}};
}
// 催し: 浴場(中・ハマムと前の広場)→ 広場(大・アーケードの店に囲まれた広い場と見物の高殿)
export class SpectacleMiddle extends BigBuilding{
 static type='big:spectacle:middle';static role='big:spectacle';static family='middle';static cultures=MDC;static PAL={me:{},mea:{},in:{}};
 static name_='催しの系統・中東と南アジア(浴場・広場)';static stageNames={M:'浴場(中)',L:'広場と見物の高殿(大)'};
 static arch='街の大きな建物・催しの系統(中東と南アジア)。中は浴場(ハマム・星の明かり取りの丸屋根の群れ)と前の広場、大はアーケードの店に囲まれた広い場(メイダーン)と見物の高殿・長い池。地面は種でポロの場か市の日。手本はダマスカスとイスタンブルのハマム・イスファハーンのナクシェ・ジャハーン広場とアーリー・カープー宮。大きさは街の中規模に縮めた見立て(parts_spec 0-17-11)';
 static stages={M:{w:20.4,bay:1,n:[1,1],fixed:31.6,h:15.7},L:{w:55.8,bay:1,n:[1,1],fixed:74.8,h:21}};
 get seatList(){const st=this.st||'M',c=MDC.includes(this.culture)?this.culture:'me',r=k=>'spectacleM:'+c+':'+st+':'+k;
  if(st==='M')return[{name:'浴場',role:r('main')},{name:'前の広場',role:r('plaza')}];
  return[{name:'広場の地面',role:r('ground')},{name:'長い棟',role:r('arc'),count:2,group:'arc'},{name:'表の棟',role:r('front'),count:2,group:'front'},{name:'奥の棟',role:r('back'),count:2,group:'back'},{name:'門',role:r('gate')},{name:'見物の高殿',role:r('pavilion')},{name:'池',role:r('pool')}]}
 layout(seat,c,i){const o=(x,z,ry=0)=>({at:[x,0,z],ry,mat:this.pal});if(this.st==='M')return seat.name==='浴場'?o(0,-3.5):o(0,12);
  const P={広場の地面:[0,0],長い棟:[i?25:-25,0,i?-90:90],表の棟:[i?14:-14,35,180],奥の棟:[i?15:-15,-35],門:[0,34],見物の高殿:[0,-32],池:[0,0]}[seat.name];return o(P[0],P[1],P[2]||0)}
}

// ---- 政・交易・宿・異世界の族(光の評議の館・水晶の市と鍛冶の市と木の市・白亜の宿と影の宿と森の宿。部品は townbig_kit12.js) ----
// 異世界の3つの文化は建て方が根から違うので、文化ごとに席と並べ方を分ける(第4回の信仰の系統と同じ)。役の名前に文化を入れる(混ざらない・塗り替えない)
const FCU=['fant','dark','wood'],fp=(id,role,cu,o={})=>BIG_REG.add({kind:'part',id,role,family:'fantasy',paint:false,cultures:[cu],...o});
{const R=(s,c,k)=>s+':'+c+':'+k;
 for(const st of ['M','L'])for(const h of ['dome','gable'])fp('cvF_fant_'+st+'_hall_'+h,R('civicF','fant',st+':hall'),'fant');
 for(const [id,k] of [['cvF_fant_tower_M','M:tower'],['cvF_fant_M_gate','M:gate'],['cvF_fant_M_court','M:court'],['cvF_fant_pool_M','M:pool'],['cvF_fant_wall7','M:wall'],['cvF_fant_tower_L','L:tower'],['cvF_fant_L_stoa','L:stoa'],['cvF_fant_L_court','L:court'],['cvF_fant_pool_L','L:pool'],['cvF_fant_L_gate','L:gate'],['cvF_fant_wall8','L:wall']])fp(id,R('civicF','fant',k),'fant');
 for(const st of ['M','L'])for(const h of ['step','gable'])fp('cvF_dark_'+st+'_hall_'+h,R('civicF','dark',st+':hall'),'dark');
 for(const [id,k] of [['cvF_dark_tower_M','M:tower'],['cvF_dark_M_gate','M:gate'],['cvF_dark_M_court','M:court'],['cvF_dark_wall6','M:wall'],['cvF_dark_brazier','brazier'],['cvF_dark_tower_L','L:tower'],['cvF_dark_L_gate','L:gate'],['cvF_dark_L_court','L:court'],['cvF_dark_wall11','L:wall'],['cvF_dark_wall22','L:side']])fp(id,R('civicF','dark',k),'dark');
 for(const [id,k] of [['cvF_wood_tree_M','M:tree'],['cvF_wood_M_long','M:hall'],['cvF_wood_M_round','M:hall'],['cvF_wood_fire','fire'],['cvF_wood_gate6','M:gate'],['cvF_wood_M_ground','M:ground'],['cvF_wood_tree_L','L:tree'],['cvF_wood_L_long','L:long'],['cvF_wood_L_round','L:round'],['cvF_wood_gate8','L:gate'],['cvF_wood_L_ground','L:ground']])fp(id,R('civicF','wood',k),'wood');
 for(const c of FCU){fp('twF_'+c+'_bay_a',R('tradeF',c,'bay'),c);fp('twF_'+c+'_bay_b',R('tradeF',c,'bay'),c);fp('twF_'+c+'_front',R('tradeF',c,'M:front'),c);fp('twF_'+c+'_M_back',R('tradeF',c,'M:back'),c);fp('twF_'+c+'_L_front',R('tradeF',c,'L:front'),c);fp('twF_'+c+'_L_back',R('tradeF',c,'L:back'),c)}
 for(const c of ['fant','dark']){for(const k of ['main','court','stable'])for(const st of ['M','L'])fp('inF_'+c+'_'+st+'_'+k,R('innF',c,st+':'+k),c);fp('inF_'+c+'_tower',R('innF',c,'tower'),c);fp('inF_'+c+'_wall18',R('innF',c,'M:wall'),c);fp('inF_'+c+'_L_wing',R('innF',c,'L:wing'),c)}
 for(const [id,k] of [['inF_wood_M_main','M:main'],['inF_wood_hut','hut'],['inF_wood_M_ground','M:ground'],['inF_wood_L_main','L:main'],['inF_wood_L_ground','L:ground'],['inF_wood_fire','fire'],['inF_wood_tree','tree']])fp(id,R('innF','wood',k),'wood')}
// 並べ方(系統×文化×段)。席 [名前, 役のキー(段つきか共通), 数]。p[名前](i, 鏡 m, 一間の数 n) → [x, z, 向き(度)]。d=真ん中が原点になるよう z をずらす量
const L2=(a,b)=>i=>i?b:a;
const FZ={
 civicF:{
  fant:{M:{d:-.46,seats:[['前庭','M:court'],['館','M:hall'],['塔','M:tower',2],['門','M:gate'],['塀','M:wall',2],['池','M:pool']],
     p:{前庭:()=>[0,7],館:()=>[0,-7],塔:i=>[i?11:-11,-9],門:()=>[0,14],塀:i=>[i?7.5:-7.5,14],池:()=>[0,7]}},
   L:{d:0,seats:[['前庭','L:court'],['殿','L:hall'],['塔','L:tower',2],['柱廊','L:stoa',2],['池','L:pool'],['門','L:gate'],['塀','L:wall',2]],
     p:{前庭:()=>[0,7],殿:()=>[0,-12],塔:i=>[i?15.5:-15.5,-13],柱廊:i=>[i?15.5:-15.5,8.6,i?-90:90],池:()=>[0,8],門:()=>[0,20],塀:i=>[i?9:-9,20]}}},
  dark:{M:{d:0,seats:[['前庭','M:court'],['館','M:hall'],['塔','M:tower'],['門','M:gate'],['塀','M:wall',2],['火鉢','brazier',4]],
     p:{前庭:()=>[0,5.5],館:()=>[0,-7],塔:(i,m)=>[-10*m,-9],門:()=>[0,12.5],塀:i=>[i?7:-7,12.5],火鉢:i=>[i%2?6:-6,i<2?3:8]}},
   L:{d:0,seats:[['前庭','L:court'],['殿','L:hall'],['塔','L:tower',2],['脇の城壁','L:side',2],['門','L:gate'],['表の城壁','L:wall',2],['火鉢','brazier',4]],
     p:{前庭:()=>[0,7.5],殿:()=>[0,-12],塔:i=>[i?14.5:-14.5,-14],脇の城壁:i=>[i?17:-17,8.4,90],門:()=>[0,20],表の城壁:i=>[i?11:-11,20],火鉢:i=>[i%2?7:-7,i<2?4:12]}}},
  wood:{M:{d:0,seats:[['地面','M:ground'],['館','M:hall'],['大樹','M:tree'],['焚き火','fire'],['門','M:gate']],
     p:{地面:()=>[0,0],館:(i,m)=>[4*m,-1],大樹:(i,m)=>[-6*m,-6],焚き火:(i,m)=>[-5*m,6],門:()=>[0,13.5]}},
   L:{d:0,seats:[['地面','L:ground'],['大樹','L:tree'],['長い館','L:long',2],['円い館','L:round'],['焚き火','fire'],['門','L:gate']],
     p:{地面:()=>[0,0],大樹:()=>[0,-11],長い館:i=>[i?12.5:-12.5,-4],円い館:()=>[0,8],焚き火:()=>[0,-2],門:()=>[0,19.5]}}}},
 tradeF:{
  fant:{M:{len:n=>12+5*n,seats:[['表の門','M:front'],['市の一間','bay','n'],['奥の館','M:back']],p:{表の門:(i,m,n,zf)=>[0,zf-1.1],市の一間:(i,m,n,zf)=>[0,zf-4.5-5*i],奥の館:(i,m,n,zf)=>[0,zf-7-5*n]}},
   L:{len:n=>18+5*n,seats:[['表の門','L:front'],['市の一間','bay','n'],['取引所','L:back']],p:{表の門:(i,m,n,zf)=>[0,zf-1.1],市の一間:(i,m,n,zf)=>[0,zf-4.5-5*i],取引所:(i,m,n,zf)=>[0,zf-10-5*n]}}},
  dark:{M:{len:n=>9+5*n,seats:[['表の門','M:front'],['市の一間','bay','n'],['奥の塔','M:back']],p:{表の門:(i,m,n,zf)=>[0,zf-1.54],市の一間:(i,m,n,zf)=>[0,zf-5.5-5*i],奥の塔:(i,m,n,zf)=>[0,zf-6-5*n]}},
   L:{len:n=>17+5*n,seats:[['表の門','L:front'],['市の一間','bay','n'],['取引所','L:back']],p:{表の門:(i,m,n,zf)=>[0,zf-1.54],市の一間:(i,m,n,zf)=>[0,zf-5.5-5*i],取引所:(i,m,n,zf)=>[0,zf-10-5*n]}}},
  wood:{M:{len:n=>11.2+5*n,seats:[['表の門','M:front'],['市の一間','bay','n'],['奥の蔵','M:back']],p:{表の門:(i,m,n,zf)=>[0,zf-.7],市の一間:(i,m,n,zf)=>[0,zf-3.9-5*i],奥の蔵:(i,m,n,zf)=>[0,zf-6.3-5*n]}},
   L:{len:n=>21.4+5*n,seats:[['表の門','L:front'],['市の一間','bay','n'],['市の大樹','L:back']],p:{表の門:(i,m,n,zf)=>[0,zf-.7],市の一間:(i,m,n,zf)=>[0,zf-3.9-5*i],市の大樹:(i,m,n,zf)=>[0,zf-11.4-5*n]}}}},
 innF:{
  fant:{M:{d:.45,seats:[['宿の館','M:main'],['中庭','M:court'],['厩','M:stable'],['塔','tower'],['塀','M:wall',2]],
     p:{宿の館:()=>[0,7.5],中庭:()=>[0,-3],厩:()=>[0,-11],塔:(i,m)=>[-8*m,-3],塀:i=>[i?10.45:-10.45,-1,90]}},
   L:{d:.45,seats:[['宿の館','L:main'],['中庭','L:court'],['客の棟','L:wing',2],['厩','L:stable'],['塔','tower',2]],
     p:{宿の館:()=>[0,11],中庭:()=>[0,-3],客の棟:i=>[i?12:-12,-3,i?-90:90],厩:()=>[0,-15],塔:i=>[i?15.5:-15.5,-15]}}},
  dark:{M:{d:.7,seats:[['宿の館','M:main'],['中庭','M:court'],['厩','M:stable'],['塔','tower'],['塀','M:wall',2]],
     p:{宿の館:()=>[0,7],中庭:()=>[0,-3],厩:()=>[0,-11],塔:(i,m)=>[-8*m,-3],塀:i=>[i?10.6:-10.6,-1,90]}},
   L:{d:.75,seats:[['宿の館','L:main'],['中庭','L:court'],['客の棟','L:wing',2],['厩','L:stable'],['塔','tower',2]],
     p:{宿の館:()=>[0,10.5],中庭:()=>[0,-3],客の棟:i=>[i?12:-12,-3,i?-90:90],厩:()=>[0,-15],塔:i=>[i?15.5:-15.5,-15]}}},
  wood:{M:{d:0,seats:[['地面','M:ground'],['宿の館','M:main'],['小屋','hut',3],['焚き火','fire'],['木','tree']],
     p:{地面:()=>[0,0],宿の館:()=>[0,-2],小屋:(i,m)=>i<2?[i?8.2:-8.2,-6]:[8.2*m,4],焚き火:(i,m)=>[5.5*m,7.5],木:(i,m)=>[-6.5*m,7]}},
   L:{d:0,seats:[['地面','L:ground'],['宿の館','L:main'],['小屋','hut',5],['焚き火','fire'],['木','tree']],
     p:{地面:()=>[0,0],宿の館:()=>[0,-3],小屋:(i,m)=>i<4?[i%2?11:-11,i<2?-10:0]:[11*m,10],焚き火:()=>[0,11],木:(i,m)=>[-9*m,11]}}}}};
class FantSeries extends BigBuilding{
 static family='fantasy';static cultures=FCU;static PAL={fant:{},dark:{},wood:{}};
 pickLayout(st){return dice(mixSeed(this.seed,'mirror'))()<.5?1:-1}
 get T(){const c=FCU.includes(this.culture)?this.culture:'fant';return FZ[this.constructor.R][c][this.st||'M']}
 get seatList(){const R=this.constructor.R,c=FCU.includes(this.culture)?this.culture:'fant';
  return this.T.seats.map(([name,k,n])=>({name,role:R+':'+c+':'+k,...(n==='n'?{count:o=>o.n,group:k}:typeof n==='function'?{count:n,group:k}:n>1?{count:n,group:k}:{})}))}
 layout(seat,c,i){const T=this.T,n=this.n,zf=T.len?T.len(n)/2:0,q=T.p[seat.name](i,this.lay||1,n,zf);return{at:[q[0],0,q[1]+(T.d||0)],ry:q[2]||0,mat:this.pal}}
}
export class CivicFantasy extends FantSeries{
 static type='big:civic:fantasy';static role='big:civic';static R='civicF';
 static name_='政の系統・異世界(光の評議の館・影の評議の館・長老の館)';static stageNames={M:'評議の館(中)',L:'評議の殿(大)'};
 static arch='街の大きな建物・政の系統(異世界)。文化で形が根から変わる(白亜=白い評議の館と細い塔と水晶の池・黒い石=段の館と棘の塔と溶岩の前庭・木と石=長老の大樹と長い館と焚き火)。手本は古代ギリシャのブーレウテリオンとストア・ジッグラト・北欧のロングハウス。大きさは街の中規模に縮めた見立て(parts_spec 0-17-12)';
 static stages={M:{w:26.3,bay:1,n:[1,1],fixed:28,h:23},L:{w:36.9,bay:1,n:[1,1],fixed:42.2,h:31}};
}
export class TradeFantasy extends FantSeries{
 static type='big:trade:fantasy';static role='big:trade';static R='tradeF';
 static name_='交易の系統・異世界(水晶の市・鍛冶の市・木の市)';static stageNames={M:'市の通り(中)',L:'市の通りと取引所(大)'};
 static arch='街の大きな建物・交易の系統(異世界)。通りの両側に店が並び、一間5mが種と区画で4〜6。白亜=柱廊の水晶の店・黒い石=鍛冶の店と溶岩の炉・木と石=茅の屋台と円い小屋の店。手本は古代ギリシャのストア・鍛冶の町の通り・森の村の市。大きさは街の中規模に縮めた見立て(parts_spec 0-17-12)';
 static stages={M:{w:20.5,bay:5,n:[4,6],fixed:12.3,h:20},L:{w:28.1,bay:5,n:[4,6],fixed:21.5,h:20}};
 pickLayout(st){return 1}
}
export class InnFantasy extends FantSeries{
 static type='big:inn:fantasy';static role='big:inn';static R='innF';
 static name_='宿の系統・異世界(白亜の宿・影の宿・森の宿)';static stageNames={M:'宿(中)',L:'大きな宿(大)'};
 static arch='街の大きな建物・宿の系統(異世界)。白亜と黒い石は表の館・中庭・厩・塔(大は左右の客の棟)、木と石は円い館か長い館のまわりに客の小屋と焚き火。塔と小屋と木が左か右かは種で決める。大きさは街の中規模に縮めた見立て(parts_spec 0-17-12)';
 static stages={M:{w:24.6,bay:1,n:[1,1],fixed:28,h:21},L:{w:35.2,bay:1,n:[1,1],fixed:37,h:21}};
}

// ---- 住まいの上・守り・学び・催し・異世界の族(部品は townbig_kit13.js) ----
{const R=(s,c,k)=>s+':'+c+':'+k,reg=(s,c,L)=>{for(const [id,k] of L)fp(id,R(s,c,k),c)};
 reg('manorF','fant',[['mnF_fant_M_main_gable','M:main'],['mnF_fant_M_main_dome','M:main'],['mnF_fant_M_garden','M:garden'],['mnF_fant_pool','M:pool'],['mnF_fant_tree','tree'],['mnF_fant_M_gate','M:gate'],['mnF_fant_wall7','M:wall'],
  ['mnF_fant_L_main','L:main'],['mnF_fant_L_main_gable','L:main'],['mnF_fant_L_garden','L:garden'],['mnF_fant_L_pool','L:pool'],['mnF_fant_L_gate','L:gate'],['mnF_fant_wall10','L:wall'],['mnF_fant_tower','L:tower']]);
 reg('manorF','dark',[['mnF_dark_M_main_tall','M:main'],['mnF_dark_M_main_step','M:main'],['mnF_dark_M_ground','M:ground'],['mnF_dark_tree','tree'],['mnF_dark_M_gate','M:gate'],['mnF_dark_wall6','M:wall'],
  ['mnF_dark_L_main','L:main'],['mnF_dark_L_main_step','L:main'],['mnF_dark_L_ground','L:ground'],['mnF_dark_L_gate','L:gate'],['mnF_dark_wall10','L:wall'],['mnF_dark_wall20','L:side'],['mnF_dark_tower','L:tower']]);
 reg('manorF','wood',[['mnF_wood_M_tree','M:treehouse'],['mnF_wood_M_round','M:round'],['mnF_wood_M_ground','M:ground'],['mnF_wood_fire','fire'],['mnF_wood_L_tree','L:treehouse'],['mnF_wood_bridge','L:bridge'],['mnF_wood_L_long','L:long'],['mnF_wood_L_ground','L:ground']]);
 for(const c of FCU){const q=c==='wood'?'pal':'wall';reg('barracksF',c,[['bkF_'+c+'_M_'+q+'9','M:front'],['bkF_'+c+'_M_'+q+'26','M:side'],['bkF_'+c+'_M_hall','M:hall'],['bkF_'+c+'_M_yard','M:yard'],['bkF_'+c+'_M_gate','M:gate'],
  ['bkF_'+c+'_L_'+q+'13','L:front'],['bkF_'+c+'_L_'+q+'36','L:side'],['bkF_'+c+'_L_hall','L:hall'],['bkF_'+c+'_L_yard','L:yard'],['bkF_'+c+'_L_gate','L:gate']])}
 reg('barracksF','fant',[['bkF_fant_tower','tower'],['bkF_fant_L_side','L:side2']]);reg('barracksF','dark',[['bkF_dark_tower','tower'],['bkF_dark_brazier','brazier'],['bkF_dark_L_keep','L:keep']]);reg('barracksF','wood',[['bkF_wood_watch','watch'],['bkF_wood_fire','fire']]);
 reg('learningF','fant',[['lnF_fant_M_tower','M:tower'],['lnF_fant_M_lib','M:lib'],['lnF_fant_M_court','M:court'],['lnF_fant_pool','pool'],['lnF_fant_M_gate','M:gate'],['lnF_fant_wall7','M:wall'],['lnF_fant_L_tower','L:tower'],['lnF_fant_L_lib','L:lib'],['lnF_fant_L_court','L:court'],['lnF_fant_L_gate','L:gate'],['lnF_fant_wall10','L:wall'],['lnF_fant_tree','L:tree']]);
 reg('learningF','dark',[['lnF_dark_M_main','M:main'],['lnF_dark_obelisk','obelisk'],['lnF_dark_M_court','M:court'],['lnF_dark_M_gate','M:gate'],['lnF_dark_L_main','L:main'],['lnF_dark_L_court','L:court'],['lnF_dark_L_gate','L:gate'],['lnF_dark_L_tower','L:tower']]);
 reg('learningF','wood',[['lnF_wood_M_round','M:round'],['lnF_wood_M_stones','M:stones'],['lnF_wood_tree','M:tree'],['lnF_wood_M_ground','M:ground'],['lnF_wood_L_stones','L:stones'],['lnF_wood_L_tree','L:tree'],['lnF_wood_L_long','L:long'],['lnF_wood_L_round','L:round'],['lnF_wood_L_ground','L:ground']]);
 reg('spectacleF','fant',[['spF_fant_M_theater','M:main'],['spF_fant_M_plaza','M:plaza'],['spF_fant_M_plaza_b','M:plaza'],['spF_fant_L_theater','L:main'],['spF_fant_L_tower','L:tower'],['spF_fant_L_plaza','L:plaza'],['spF_fant_L_plaza_b','L:plaza']]);
 reg('spectacleF','dark',[['spF_dark_M_arena','M:main'],['spF_dark_M_gate','M:gate'],['spF_dark_brazier','brazier'],['spF_dark_L_arena','L:main'],['spF_dark_L_gate','L:gate'],['spF_dark_L_tower','L:tower']]);
 reg('spectacleF','wood',[['spF_wood_M_ring','M:ring'],['spF_wood_pole','pole'],['spF_wood_fire','fire'],['spF_wood_tent_a','tent'],['spF_wood_tent_b','tent'],['spF_wood_M_ground','M:ground'],['spF_wood_L_ring','L:ring'],['spF_wood_stands','L:stands'],['spF_wood_L_ground','L:ground']])}
const N24F=o=>dice(mixSeed(o.seed,'count'))()<.5?2:4;
Object.assign(FZ,{
 manorF:{
  fant:{M:{d:-.96,seats:[['庭','M:garden'],['館','M:main'],['池','M:pool'],['木','tree',2],['門','M:gate'],['塀','M:wall',2]],p:{庭:()=>[0,7],館:()=>[0,-7],池:()=>[0,7],木:i=>[i?8.2:-8.2,7],門:()=>[0,14],塀:i=>[i?6.95:-6.95,14]}},
   L:{d:1.04,seats:[['庭','L:garden'],['館','L:main'],['塔','L:tower',2],['池','L:pool'],['木','tree',4],['門','L:gate'],['塀','L:wall',2]],p:{庭:()=>[0,7],館:()=>[0,-12],塔:i=>[i?13.9:-13.9,-12],池:()=>[0,7],木:i=>[i%2?10:-10,i<2?1:11.5],門:()=>[0,16.9],塀:i=>[i?9.45:-9.45,16.9]}}},
  dark:{M:{d:-.77,seats:[['庭','M:ground'],['館','M:main'],['枯れ木','tree',2],['門','M:gate'],['城壁','M:wall',2]],p:{庭:()=>[0,4.5],館:()=>[0,-6.5],枯れ木:i=>[i?6.5:-6.5,5],門:()=>[0,12],城壁:i=>[i?6.3:-6.3,12]}},
   L:{d:-.27,seats:[['庭','L:ground'],['館','L:main'],['塔','L:tower',2],['枯れ木','tree',4],['門','L:gate'],['表の城壁','L:wall',2],['脇の城壁','L:side',2]],p:{庭:()=>[0,6],館:()=>[0,-11],塔:i=>[i?12:-12,-11],枯れ木:i=>[i%2?9:-9,i<2?2:11],門:()=>[0,17.5],表の城壁:i=>[i?9:-9,17.5],脇の城壁:i=>[i?14.6:-14.6,7.5,90]}}},
  wood:{M:{d:0,seats:[['地面','M:ground'],['樹上の館','M:treehouse'],['円い館','M:round'],['焚き火','fire']],p:{地面:()=>[0,0],樹上の館:(i,m)=>[-5*m,-4],円い館:(i,m)=>[6*m,3],焚き火:(i,m)=>[-4*m,8]}},
   L:{d:0,seats:[['地面','L:ground'],['樹上の館','L:treehouse',2],['吊り橋','L:bridge'],['長い館','L:long'],['焚き火','fire']],p:{地面:()=>[0,0],樹上の館:i=>[i?10:-10,-6],吊り橋:()=>[0,-6],長い館:()=>[0,9,90],焚き火:(i,m)=>[12*m,12]}}}},
 barracksF:{
  fant:{M:{d:0,seats:[['庭','M:yard'],['表の城壁','M:front',2],['脇の城壁','M:side',2],['奥の城壁','M:side'],['角の塔','tower',4],['門','M:gate'],['兵舎','M:hall']],
     p:{庭:()=>[0,0],表の城壁:i=>[i?8.5:-8.5,13.6],脇の城壁:i=>[i?13.6:-13.6,0,90],奥の城壁:()=>[0,-13.6],角の塔:i=>[i%2?13.6:-13.6,i<2?13.6:-13.6],門:()=>[0,13.6],兵舎:(i,m)=>[3.5*m,-8]}},
   L:{d:0,seats:[['庭','L:yard'],['表の城壁','L:front',2],['脇の城壁','L:side',2],['奥の城壁','L:side'],['角の塔','tower',4],['門','L:gate'],['兵舎','L:hall'],['脇の兵舎','L:side2']],
     p:{庭:()=>[0,0],表の城壁:i=>[i?11.5:-11.5,18.6],脇の城壁:i=>[i?18.6:-18.6,0,90],奥の城壁:()=>[0,-18.6],角の塔:i=>[i%2?18.6:-18.6,i<2?18.6:-18.6],門:()=>[0,18.6],兵舎:()=>[0,-12.5],脇の兵舎:(i,m)=>[-12*m,5,m>0?90:-90]}}},
  dark:{M:{d:0,seats:[['庭','M:yard'],['表の城壁','M:front',2],['脇の城壁','M:side',2],['奥の城壁','M:side'],['角の塔','tower',4],['門','M:gate'],['兵舎','M:hall'],['火鉢','brazier',4]],
     p:{庭:()=>[0,0],表の城壁:i=>[i?8.5:-8.5,13.6],脇の城壁:i=>[i?13.6:-13.6,0,90],奥の城壁:()=>[0,-13.6],角の塔:i=>[i%2?13.6:-13.6,i<2?13.6:-13.6],門:()=>[0,13.6],兵舎:(i,m)=>[3.5*m,-8.5],火鉢:i=>[i%2?6:-6,i<2?3:9]}},
   L:{d:0,seats:[['庭','L:yard'],['表の城壁','L:front',2],['脇の城壁','L:side',2],['奥の城壁','L:side'],['角の塔','tower',4],['門','L:gate'],['兵舎','L:hall'],['主塔','L:keep'],['火鉢','brazier',4]],
     p:{庭:()=>[0,0],表の城壁:i=>[i?11.5:-11.5,18.6],脇の城壁:i=>[i?18.6:-18.6,0,90],奥の城壁:()=>[0,-18.6],角の塔:i=>[i%2?18.6:-18.6,i<2?18.6:-18.6],門:()=>[0,18.6],兵舎:()=>[0,-12.5],主塔:(i,m)=>[8*m,2],火鉢:i=>[i%2?8:-8,i<2?9:14]}}},
  wood:{M:{d:0,seats:[['庭','M:yard'],['表の柵','M:front',2],['脇の柵','M:side',2],['奥の柵','M:side'],['見張りの台','watch',2],['門','M:gate'],['長い館','M:hall'],['焚き火','fire']],
     p:{庭:()=>[0,0],表の柵:i=>[i?7.8:-7.8,13.2],脇の柵:i=>[i?13.2:-13.2,0,i?-90:90],奥の柵:()=>[0,-13.2,180],見張りの台:i=>[i?10.5:-10.5,-10.5],門:()=>[0,13.2],長い館:(i,m)=>[-5.5*m,-2],焚き火:(i,m)=>[5*m,3]}},
   L:{d:0,seats:[['庭','L:yard'],['表の柵','L:front',2],['脇の柵','L:side',2],['奥の柵','L:side'],['見張りの台','watch',4],['門','L:gate'],['長い館','L:hall',2],['焚き火','fire']],
     p:{庭:()=>[0,0],表の柵:i=>[i?11.3:-11.3,18.2],脇の柵:i=>[i?18.2:-18.2,0,i?-90:90],奥の柵:()=>[0,-18.2,180],見張りの台:i=>[i%2?15.5:-15.5,i<2?15.5:-15.5],門:()=>[0,18.2],長い館:i=>[i?10:-10,-4],焚き火:(i,m)=>[4*m,4]}}}},
 learningF:{
  fant:{M:{d:.49,seats:[['塔','M:tower'],['書庫','M:lib'],['中庭','M:court'],['池','pool'],['門','M:gate'],['塀','M:wall',2]],p:{塔:()=>[0,-9],書庫:(i,m)=>[10*m,-6,m>0?-90:90],中庭:()=>[0,6],池:()=>[0,6],門:()=>[0,12.5],塀:i=>[i?7.95:-7.95,12.5]}},
   L:{d:1.4,seats:[['塔','L:tower'],['書庫','L:lib',2],['中庭','L:court'],['池','pool'],['木','L:tree'],['門','L:gate'],['塀','L:wall',2]],p:{塔:()=>[0,-12],書庫:i=>[i?13:-13,-8,i?-90:90],中庭:()=>[0,6],池:()=>[0,6],木:(i,m)=>[-10*m,8],門:()=>[0,14.9],塀:i=>[i?10.45:-10.45,14.9]}}},
  dark:{M:{d:-.67,seats:[['書庫','M:main'],['方尖塔','obelisk',N24F],['前庭','M:court'],['門','M:gate']],p:{書庫:()=>[0,-6],方尖塔:i=>[i%2?7.5:-7.5,i<2?5:10],前庭:()=>[0,6],門:()=>[0,12.8]}},
   L:{d:-.17,seats:[['書庫','L:main'],['塔','L:tower',2],['方尖塔','obelisk',N24F],['前庭','L:court'],['門','L:gate']],p:{書庫:()=>[0,-9],塔:i=>[i?14.4:-14.4,-12],方尖塔:i=>[i%2?10:-10,i<2?6:13],前庭:()=>[0,9],門:()=>[0,17.8]}}},
  wood:{M:{d:.25,seats:[['地面','M:ground'],['石の輪','M:stones'],['学び舎','M:round'],['古木','M:tree']],p:{地面:()=>[0,0],石の輪:()=>[0,6],学び舎:(i,m)=>[4*m,-7],古木:(i,m)=>[-6*m,-7]}},
   L:{d:0,seats:[['地面','L:ground'],['石の輪','L:stones'],['古木','L:tree'],['長い館','L:long'],['円い館','L:round']],p:{地面:()=>[0,0],石の輪:()=>[0,6],古木:()=>[0,6],長い館:(i,m)=>[10*m,-15,90],円い館:(i,m)=>[-10*m,-14]}}}},
 spectacleF:{
  fant:{M:{d:-3.2,seats:[['劇場','M:main'],['前庭','M:plaza']],p:{劇場:()=>[0,-4],前庭:()=>[0,12]}},
   L:{d:-4.2,seats:[['劇場','L:main'],['塔','L:tower',2],['前庭','L:plaza']],p:{劇場:()=>[0,-7],塔:i=>[i?14.4:-14.4,-10],前庭:()=>[0,17]}}},
  dark:{M:{d:-.55,seats:[['闘技の輪','M:main'],['門','M:gate'],['火鉢','brazier',N24F]],p:{闘技の輪:()=>[0,-1],門:()=>[0,13.7],火鉢:i=>i<2?[i?5.5:-5.5,14.5]:[i%2?14:-14,-1]}},
   L:{d:-.45,seats:[['闘技の輪','L:main'],['門','L:gate'],['塔','L:tower',4],['火鉢','brazier',N24F]],p:{闘技の輪:()=>[0,-1],門:()=>[0,22],塔:i=>[i%2?16:-16,i<2?14:-16],火鉢:i=>i<2?[i?6.5:-6.5,22.5]:[i%2?21:-21,-1]}}},
  wood:{M:{d:0,seats:[['地面','M:ground'],['石の輪','M:ring'],['祭りの柱','pole'],['焚き火','fire'],['天幕','tent',2]],p:{地面:()=>[0,0],石の輪:()=>[0,-1],祭りの柱:()=>[0,-1],焚き火:(i,m)=>[5.5*m,4.5],天幕:(i,m)=>[-6.5*m,i?3.5:-5]}},
   L:{d:-1.2,seats:[['地面','L:ground'],['石の輪','L:ring'],['祭りの柱','pole'],['焚き火','fire'],['天幕','tent',4],['観客席','L:stands',2]],p:{地面:()=>[0,1.2],石の輪:()=>[0,-2],祭りの柱:()=>[0,-2],焚き火:(i,m)=>[7*m,4],天幕:(i,m)=>[-9*m,-10+i*6],観客席:i=>[i?9:-9,18,180]}}}}});
export class ManorFantasy extends FantSeries{
 static type='big:manor:fantasy';static role='big:manor';static R='manorF';
 static name_='住まいの上の系統・異世界(白亜の館と庭・黒い館・樹上の館)';static stageNames={M:'館(中)',L:'大きな館(大)'};
 static arch='街の大きな建物・住まいの上の系統(異世界)。白亜=白い館と芝の庭と水晶の池と銀の葉の木・黒い石=黒い高い館と枯れた庭と棘の城壁・木と石=大樹の上の板の台と小屋(大は2本の大樹と吊り橋)。手本はローマの別荘・ゴシックの館・樹上の家。大きさは街の中規模に縮めた見立て(parts_spec 0-17-13)';
 static stages={M:{w:26.9,bay:1,n:[1,1],fixed:27,h:23},L:{w:38.9,bay:1,n:[1,1],fixed:37,h:25}};
}
export class BarracksFantasy extends FantSeries{
 static type='big:barracks:fantasy';static role='big:barracks';static R='barracksF';
 static name_='守りの系統・異世界(光の騎士の詰所・影の兵営・森の番所)';static stageNames={M:'詰所(中)',L:'兵営(大)'};
 static arch='街の大きな建物・守りの系統(異世界)。城壁(白い胸壁・黒い棘・丸太の柵)が練兵場を囲み、四隅に塔か見張りの台、中に兵舎。手本は中世の城郭の詰所・ログの柵の砦。大きさは街の中規模に縮めた見立て(parts_spec 0-17-13)';
 static stages={M:{w:31.9,bay:1,n:[1,1],fixed:30.9,h:22},L:{w:41.9,bay:1,n:[1,1],fixed:40.9,h:28}};
}
export class LearningFantasy extends FantSeries{
 static type='big:learning:fantasy';static role='big:learning';static R='learningF';
 static name_='学びの系統・異世界(魔法の学院・黒の書庫・古木の学び舎)';static stageNames={M:'学院(中)',L:'大きな学院(大)'};
 static arch='街の大きな建物・学びの系統(異世界)。白亜=水晶の窓の高い魔法の塔と書庫と中庭・黒い石=段の台の書庫と黒曜石の方尖塔・木と石=立石の輪と古木と学び舎。手本は塔の天文台・ジッグラト・ストーンヘンジ。大きさは街の中規模に縮めた見立て(parts_spec 0-17-13)';
 static stages={M:{w:30.1,bay:1,n:[1,1],fixed:28,h:36},L:{w:39.2,bay:1,n:[1,1],fixed:43.2,h:46.1}};
}
export class SpectacleFantasy extends FantSeries{
 static type='big:spectacle:fantasy';static role='big:spectacle';static R='spectacleF';
 static name_='催しの系統・異世界(光の劇場・影の闘技の輪・祭りの輪)';static stageNames={M:'劇場か闘技の輪か祭りの輪(中)',L:'大劇場か大きな闘技の輪か大きな祭りの輪(大)'};
 static arch='街の大きな建物・催しの系統(異世界)。白亜=大理石の半円の段の劇場と柱の舞台・黒い石=段の観客席の輪と棘と溶岩の穴の闘技の輪・木と石=立石の輪と祭りの柱と焚き火と天幕。手本は古代ギリシャの劇場(エピダウロス)・ローマの闘技場・夏至の祭り。大きさは街の中規模に縮めた見立て(parts_spec 0-17-13)';
 static stages={M:{w:29.8,bay:1,n:[1,1],fixed:29.8,h:14},L:{w:44.1,bay:1,n:[1,1],fixed:45.3,h:24}};
}

// ---- 催しの系統・西の族の劇場(50×40m。部品は townbig_kit14.js) ----
// 劇場は闘技場(60×80m)と同じ区画の大きさで答えられないので、催しの系統の別のクラスにした(大の段だけ)。形は種と文化で2つ:
// ローマの劇場(欧州の石・白亜・アルプス・ロシア)/歌劇場(欧州の石・煉瓦の欧州・北欧・ロシア・アルプス)。主の建物は表の線 F にそろえる
wc('th_L_roman','theater:L:main',['eu','fant','alp','ru'],{front:23.3});wc('th_L_opera','theater:L:main',['eu','eub','ne','ru','alp'],{front:20.71});
wc('th_L_plaza_a','theater:L:plaza',MKT);wc('th_L_plaza_b','theater:L:plaza',MKT);
export class TheaterWest extends BigBuilding{
 static type='big:spectacle:theater';static role='big:spectacle';static family='west';static cultures=MKT;
 static name_='催しの系統・西の劇場(ローマの劇場か歌劇場)';static stageNames={L:'劇場(大)'};
 static arch='街の大きな建物・催しの系統(西)の劇場。種と文化でローマの劇場(半円の段の客席と柱の舞台の壁)か歌劇場(柱の玄関と円い客席の胴と舞台の塔)、前の広場は噴水か像と灯。手本はオランジュのローマの劇場・マルケッルス劇場・パリのガルニエ宮・ゼンパー歌劇場。大きさは街の中規模に縮めた見立て(parts_spec 0-17-14)';
 static stages={L:{w:50,bay:1,n:[1,1],fixed:39,h:27.1}};
 get seatList(){return[{name:'劇場',role:'theater:L:main'},{name:'前の広場',role:'theater:L:plaza'}]}
 layout(seat,c,i){const F=12,o=z=>({at:[0,0,z],mat:this.pal});return seat.name==='劇場'?o(F-c.front):o(F+4)}
}

// ---- 作業台と街から使う口 ----
// 作業台(parts_bench.html)は「段ごとの型」を1つずつ並べ、種で見比べる。make(種,{culture}) → {rec, src}(家と城のクラスと同じ口)
const STN={S:'礼拝堂(小)',M:'教区の教会(中)',L:'大聖堂(大)'};
export function bigRecipe(Cls,seed,{culture=Cls.cultures[0],stage,lot,built}={}){
 const o=new Cls(null,{stage,culture,built,cons:{culture,family:Cls.family,lot,year:built}},seed);o.fill();
 const rec=o.recipe({id:Cls.type+(stage?':'+stage:''),name:Cls.name_+(stage?' '+(Cls.stageNames||STN)[stage]:''),
  model:{arch:Cls.arch,photos:[],checked:''}});
 rec.culture=culture;
 const top=o.members?Object.entries(o.members).filter(([k,v])=>v.length).slice(0,3).map(([k,v])=>k+'='+v[0].id).join('・'):'';
 return{rec,obj:o,src:'親の基準クラス「物」の派生 '+Cls.type+'。種 '+seed+' で 段 '+(o.st||'?')+(Cls===FaithWest?'・身廊の一間 '+o.n:(Cls===TradeWest||Cls===TradeEast)?'・倉の一間 '+o.n:(Cls===TradeMiddle||Cls===TradeFantasy)?'・店の一間 '+o.n:(Cls===BarracksEast)?'・長屋の一間 '+o.n:Cls===BarracksWest?'・兵舎の一間 '+o.n:'')+(o.lay?'・並べ方 '+o.lay:'')+'・'+top+(o.fail?'・組めない: '+o.fail.why:'')}}
export const BIG_CLASSES=[FaithWest,FaithEast,FaithMiddle,FaithFantasy,CivicWest,TradeWest,InnWest,ManorWest,BarracksWest,LearningWest,SpectacleWest,CivicEast,TradeEast,InnEast,ManorEast,BarracksEast,LearningEast,SpectacleEast,CivicMiddle,TradeMiddle,InnMiddle,ManorMiddle,BarracksMiddle,LearningMiddle,SpectacleMiddle,CivicFantasy,TradeFantasy,InnFantasy,ManorFantasy,BarracksFantasy,LearningFantasy,SpectacleFantasy,TheaterWest];
// 文化 → その文化の信仰の系統のクラス(街の側が「この街の信仰の建物」を選ぶ口)。似合う文化を持つクラスを先に、無ければ形の族(mono_inventory.mjs の FAMILY)で決める
const FAM_OF={east:['jp','cn','kr','id'],middle:['me','mea','in','tb','bt'],fantasy:['fant','dark','wood']};
export function faithClassFor(culture){const C=[FaithEast,FaithMiddle,FaithFantasy,FaithWest].find(K=>K.cultures.includes(culture)&&K!==FaithWest);if(C)return C;
 const f=Object.keys(FAM_OF).find(k=>FAM_OF[k].includes(culture));return f==='east'?FaithEast:f==='middle'?FaithMiddle:f==='fantasy'?FaithFantasy:FaithWest}
// 文化と系統 → その文化の大きな建物のクラス(街の側が「この街の政の建物」などを選ぶ口)。faithClassFor と同じ考え:
// 似合う文化を持つクラスを東アジア・中東と南アジア・異世界・西の順に探し(fant は西にも入るので異世界を先に)、無ければ形の族(FAM_OF)で決める。
// 系統は faith・civic・trade・inn・manor・barracks・learning・spectacle・theater(劇場。西の族だけの別のクラス。ほかの族は催しのクラスを返す)
const BIG_SERIES={faith:[FaithEast,FaithMiddle,FaithFantasy,FaithWest],civic:[CivicEast,CivicMiddle,CivicFantasy,CivicWest],trade:[TradeEast,TradeMiddle,TradeFantasy,TradeWest],
 inn:[InnEast,InnMiddle,InnFantasy,InnWest],manor:[ManorEast,ManorMiddle,ManorFantasy,ManorWest],barracks:[BarracksEast,BarracksMiddle,BarracksFantasy,BarracksWest],
 learning:[LearningEast,LearningMiddle,LearningFantasy,LearningWest],spectacle:[SpectacleEast,SpectacleMiddle,SpectacleFantasy,SpectacleWest]};
export function bigClassFor(series,culture){if(series==='theater'){const K=bigClassFor('spectacle',culture);return K===SpectacleWest?TheaterWest:K}
 const L=BIG_SERIES[series];if(!L)return null;const [E,M,F,W]=L,C=[E,M,F].find(K=>K.cultures.includes(culture));if(C)return C;if(W.cultures.includes(culture))return W;
 const f=Object.keys(FAM_OF).find(k=>FAM_OF[k].includes(culture));return f==='east'?E:f==='middle'?M:f==='fantasy'?F:W}
export function bigClassesFor(culture){return Object.fromEntries([...Object.keys(BIG_SERIES),'theater'].map(k=>[k,bigClassFor(k,culture)]))}
const STE={S:'お堂(小)',M:'本堂と鐘楼(中)',L:'伽藍(大)'};
export const BIG_BENCH=[...['S','M','L'].map(st=>({id:'big:faith:west:'+st,name:STN[st]+'・信仰の系統・西',cult:FaithWest.cultures,stage:st,varies:true,
 why:()=>'種で正面の形・様式(ゴシックかロマネスク)・身廊の一間の数・交差部の塔が変わる',
 make(seed,o={}){return bigRecipe(FaithWest,seed,{culture:o.culture||'eu',stage:st})}})),
 ...['S','M','L'].map(st=>({id:'big:faith:east:'+st,name:STE[st]+'・信仰の系統・東アジア',cult:FaithEast.cultures,stage:st,varies:true,
 why:()=>'種で堂の屋根の形・門・鐘楼・塔(中は有る無し)・伽藍の並べ方(大)が変わる',
 make(seed,o={}){return bigRecipe(FaithEast,seed,{culture:o.culture||'jp',stage:st})}})),
 ...['S','M','L'].map(st=>({id:'big:faith:middle:'+st,name:FaithMiddle.stageNames[st]+'・信仰の系統・中東と南アジア',cult:FaithMiddle.cultures,stage:st,varies:true,
 why:()=>'種で礼拝堂の形・塔(数と形)・大は様式(オスマン・ペルシャ・ムガル)が変わる',
 make(seed,o={}){return bigRecipe(FaithMiddle,seed,{culture:o.culture||'me',stage:st})}})),
 ...['S','M','L'].map(st=>({id:'big:faith:fantasy:'+st,name:FaithFantasy.stageNames[st]+'・信仰の系統・異世界',cult:FaithFantasy.cultures,stage:st,varies:true,
 why:()=>'文化で形が変わる(白亜=光の神殿・黒い石=影の神殿・木と石=森の神殿)。種で主の建物の形・塔の数と形・小の尖塔の有る無しが変わる',
 make(seed,o={}){return bigRecipe(FaithFantasy,seed,{culture:o.culture||'fant',stage:st})}})),
 ...[[CivicWest,'civic','種で本館の様式(石の段の妻・木骨・寄棟)・鐘楼の頂(尖り屋根・玉ねぎ・胸壁と小塔)・大はギルドハウス2軒の形が変わる'],
  [TradeWest,'trade','種で様式(煉瓦の段の妻・木骨・石)・倉の一間の数(4〜6)・大は取引所の形が変わる'],
  [InnWest,'inn','種で表の棟の様式・厩の造りと左右・大は左右の棟(厩か回廊の客室)が変わる'],
  [ManorWest,'manor','種で母屋と翼の様式(石の館・木骨の館・イタリアの館・煉瓦の館)・門(石のアーチか鉄の門)が変わる'],
  [BarracksWest,'barracks','種で兵舎の棟の様式(石の胸壁・煉瓦・木骨)・棟の一間の数が変わる'],
  [LearningWest,'learning','種で様式(ゴシック・柱と丸屋根・煉瓦)が変わり、本館や門の塔に合わせて塀と棟と図書館がそろう'],
  [SpectacleWest,'spectacle','中は種で浴場か芝居小屋、大は円形闘技場のアーケードの段(2か3)・大門の形・日よけの柱の有る無しが変わる'],
  [CivicEast,'civic','種で門(長屋門・楼門・薬医門)と本館の屋根(入母屋・切妻)が変わる。文化で門と柱の色が変わる'],
  [TradeEast,'trade','種で蔵の数(中3〜5・大4〜6)が変わる。文化で表の店(町家か中国の店)が変わる'],
  [InnEast,'inn','種で母屋の屋根(入母屋・切妻)が変わる。大は門のある本陣と庭'],
  [ManorEast,'manor','文化で門と主屋が変わる(日本=長屋門と武家屋敷・中国=四合院の門と正房・朝鮮=高い門と韓屋)。大は裳階の主屋と奥の庭'],
  [BarracksEast,'barracks','種で長屋の数(中4〜6・大6〜8)が変わる。文化で門(長屋門か楼門)が変わる。庭に火の見櫓'],
  [LearningEast,'learning','文化で門が変わる(薬医門と長屋門・牌楼・高い門)。大は大成殿と奥の書庫の楼'],
  [SpectacleEast,'spectacle','文化で形が変わる(日本と朝鮮=櫓と幟の芝居小屋・中国=戯台と戯楼の院)'],
  [CivicMiddle,'civic','文化で形が変わる(中東の石の町・土の町・南アジア)。種で謁見の間(2つの型)と大の塔の左右が変わる'],
  [TradeMiddle,'trade','種で店の一間の数(4〜6)と通りの屋根の型が変わる。文化で店と屋根と大の商館が変わる'],
  [InnMiddle,'inn','種で中庭の真ん中の物(2つの型)と大の左右の棟(部屋か厩)が変わる。文化で門と棟と塔が変わる'],
  [ManorMiddle,'manor','種で主屋(2つの型)が変わる。文化で門と棟と主屋の形が変わる。大は十字の水路の庭'],
  [BarracksMiddle,'barracks','種で主塔(2つの型)が変わる。文化で門と城壁と塔の形が変わる'],
  [LearningMiddle,'learning','種で講堂(2つの型)が変わる。文化でイーワーンと丸屋根の形が変わる。大は門の左右の塔'],
  [SpectacleMiddle,'spectacle','中は種で浴場の丸屋根の並び(2つの型)、大は種で広場の地面(ポロの場か市の日)が変わる。文化で形と見物の高殿が変わる'],
  [CivicFantasy,'civic','文化で形が根から変わる(白亜・黒い石・木と石)。種で館の型(丸屋根か切妻・段か切妻・長い館か円い館)と左右が変わる'],
  [TradeFantasy,'trade','種で店の一間の数(4〜6)と店の型が変わる。文化で店と門と奥の館が変わる'],
  [InnFantasy,'inn','文化で形が根から変わる。種で塔と小屋と木の左右が変わる'],
  [ManorFantasy,'manor','文化で形が根から変わる(白亜の館と庭・黒い館・樹上の館)。種で館の型と左右が変わる'],
  [BarracksFantasy,'barracks','文化で城壁と塔が変わる(白い胸壁・黒い棘・丸太の柵)。種で兵舎と主塔の左右が変わる'],
  [LearningFantasy,'learning','文化で形が根から変わる(魔法の塔・黒の書庫・立石の輪)。種で書庫や木の左右と方尖塔の数が変わる'],
  [SpectacleFantasy,'spectacle','文化で形が根から変わる(劇場・闘技の輪・祭りの輪)。種で前庭の型・火鉢の数・天幕と焚き火の左右が変わる']].flatMap(([K,t,why])=>['M','L'].map(st=>({id:'big:'+t+':'+K.family+':'+st,name:K.stageNames[st]+'・'+K.name_.split('(')[0],cult:K.cultures,stage:st,varies:true,
 why:()=>why,make(seed,o={}){return bigRecipe(K,seed,{culture:o.culture||K.cultures[0],stage:st})}}))),
 {id:'big:spectacle:theater:L',name:TheaterWest.stageNames.L+'・'+TheaterWest.name_.split('(')[0],cult:TheaterWest.cultures,stage:'L',varies:true,
  why:()=>'種と文化で形(ローマの劇場か歌劇場)と前の広場(噴水か像と灯)が変わる。区画は50×40m',make(seed,o={}){return bigRecipe(TheaterWest,seed,{culture:o.culture||'eu',stage:'L'})}}];
