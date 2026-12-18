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
cand('fw_S_front_bell','faith:S:front','r',{...R,dz:FW.S.wt,h:[16.5,16.5],weight:.7});
cand('fw_M_front_spire','faith:M:front','g',{...G,dz:FW.M.tw,h:[40,40],weight:1.2});
cand('fw_M_front_pinn','faith:M:front','g',{...G,dz:FW.M.tw,h:[34,34],cultures:['eu','ne','eub'],weight:.8});
cand('fw_M_front_pyr','faith:M:front','r',{...R,dz:FW.M.tw,h:[34,34],weight:2});
cand('fw_L_front_spires','faith:L:front','g',{...G,dz:FW.L.tdep,h:[55,55],weight:1.2});
cand('fw_L_front_flat','faith:L:front','g',{...G,dz:FW.L.tdep,h:[40,40],weight:.8});
cand('fw_L_front_rom','faith:L:front','r',{...R,dz:FW.L.tdep,h:[47,47],weight:2});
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
  if(st){if(fitsN(st)<C.stages[st].n[0])return{fail:true,why:'区画に入らない('+C.type+' の段 '+st+' は 幅'+C.stages[st].w+'m・奥行き'+(C.stages[st].fixed+C.stages[st].bay*C.stages[st].n[0])+'m から)'}}
  else{st=order.find(s=>C.stages[s]&&fitsN(s)>=C.stages[s].n[0]);if(!st)return{fail:true,why:'区画に入らない(いちばん小さい段も入らない)'}}
  const S=C.stages[st],hi=fitsN(st),roll=dice(mixSeed(this.seed,'n'));
  const n=this.m.n||S.n[0]+Math.floor(roll()*(hi-S.n[0]+1));
  return{st,n,lay:this.pickLayout?this.pickLayout(st):null}}
 fill(){const p=this.plan();if(p.fail){this.fail={fail:true,seat:'段',why:p.why};this.members={};return{fail:this.fail,kids:[]}}
  this.st=p.st;this.n=p.n;this.lay=p.lay;this.pal={...((this.constructor.PAL||PAL)[this.culture]||{}),...(this.cons.land||{})};return super.fill()}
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

// ---- 作業台と街から使う口 ----
// 作業台(parts_bench.html)は「段ごとの型」を1つずつ並べ、種で見比べる。make(種,{culture}) → {rec, src}(家と城のクラスと同じ口)
const STN={S:'礼拝堂(小)',M:'教区の教会(中)',L:'大聖堂(大)'};
export function bigRecipe(Cls,seed,{culture=Cls.cultures[0],stage,lot,built}={}){
 const o=new Cls(null,{stage,culture,built,cons:{culture,family:Cls.family,lot,year:built}},seed);o.fill();
 const rec=o.recipe({id:Cls.type+(stage?':'+stage:''),name:Cls.name_+(stage?' '+(Cls.stageNames||STN)[stage]:''),
  model:{arch:Cls.arch,photos:[],checked:''}});
 rec.culture=culture;
 const top=o.members?Object.entries(o.members).filter(([k,v])=>v.length).slice(0,3).map(([k,v])=>k+'='+v[0].id).join('・'):'';
 return{rec,obj:o,src:'親の基準クラス「物」の派生 '+Cls.type+'。種 '+seed+' で 段 '+(o.st||'?')+(Cls===FaithWest?'・身廊の一間 '+o.n:'')+(o.lay?'・並べ方 '+o.lay:'')+'・'+top+(o.fail?'・組めない: '+o.fail.why:'')}}
export const BIG_CLASSES=[FaithWest,FaithEast];
const STE={S:'お堂(小)',M:'本堂と鐘楼(中)',L:'伽藍(大)'};
export const BIG_BENCH=[...['S','M','L'].map(st=>({id:'big:faith:west:'+st,name:STN[st]+'・信仰の系統・西',cult:FaithWest.cultures,stage:st,varies:true,
 why:()=>'種で正面の形・様式(ゴシックかロマネスク)・身廊の一間の数・交差部の塔が変わる',
 make(seed,o={}){return bigRecipe(FaithWest,seed,{culture:o.culture||'eu',stage:st})}})),
 ...['S','M','L'].map(st=>({id:'big:faith:east:'+st,name:STE[st]+'・信仰の系統・東アジア',cult:FaithEast.cultures,stage:st,varies:true,
 why:()=>'種で堂の屋根の形・門・鐘楼・塔(中は有る無し)・伽藍の並べ方(大)が変わる',
 make(seed,o={}){return bigRecipe(FaithEast,seed,{culture:o.culture||'jp',stage:st})}}))];
