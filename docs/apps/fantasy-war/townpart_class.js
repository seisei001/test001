// 街の家以外の物のクラス(12-17・項目 m-townparts・仕様 parts_spec.html 0-12-4)。three も部品の形も使わない(街でも作業台でも node でも動く)。
// 決まり(0-12-4): 街の側は「どこに何を置くか」(線・多角形・印)を渡し、部品の側(ここ)は「それを部品の並びに組む」。
// どのクラスも make(seed, 形) を持ち、組み合わせ表と同じ形 {parts:[{p,at:[x,y,z],ry:度}]} を返す(house_build.js の家と同じ読み方)。
// 形の座標: x,z は街の平面(m)。y は地面=0。部品は townpart_kit1.js。
import {ROADS,SEG,TILE,BRIDGE} from './townpart_kit1.js';
import {FENCE_SEG,QUAY,WATER_TILE} from './townpart_kit2.js';
const deg=r=>r*180/Math.PI;
// 道: 形={pts:[[x,z],...],w:幅,surface:'cobble'|'dirt'|'gravel'|'path'}(街の側の道の kind=道の格は別に持ってよい)。幅は用意した幅のうち、足りる一番狭いもの(無ければ一番広いもの)
export function roadPart(kind,w){const R=ROADS[kind]||ROADS.cobble,k=ROADS[kind]?kind:'cobble',ws=R.w;const pick=ws.find(v=>v>=w-.01)||ws[ws.length-1];return{seg:'tp_g_'+k+pick,junc:'tp_x_'+k+pick,w:pick}}
export const RoadClass={kind:'road',make(seed,s){const r=roadPart(s.surface,s.w||6),P=s.pts,out=[];
 for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.01)continue;const ux=dx/L,uz=dz/L,ry=deg(Math.atan2(dx,dz)),n=Math.max(1,Math.ceil(L/SEG));
  for(let j=0;j<n;j++){const t=Math.min(SEG/2+SEG*j,Math.max(SEG/2,L-SEG/2));out.push({p:r.seg,at:[a[0]+ux*t,0,a[1]+uz*t],ry})}}
 for(let i=1;i+1<P.length;i++)out.push({p:r.junc,at:[P[i][0],0,P[i][1]],ry:deg(Math.atan2(P[i+1][0]-P[i][0],P[i+1][1]-P[i][1]))});
 return{parts:out}}};
// 広場・空き地を埋める: 形={poly:[[x,z],...],mat:'pave_fan' など}。2m四方の敷き物を、真ん中が多角形の中に入る所に並べる(縁は最大1mの凸凹)
const inside=(p,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
export const FillClass={kind:'fill',make(seed,s){const P=s.poly,xs=P.map(p=>p[0]),zs=P.map(p=>p[1]),out=[],id='tp_f_'+(s.mat||'pave_fan');
 for(let x=Math.floor(Math.min(...xs)/TILE)*TILE+TILE/2;x<Math.max(...xs);x+=TILE)for(let z=Math.floor(Math.min(...zs)/TILE)*TILE+TILE/2;z<Math.max(...zs);z+=TILE)if(inside([x,z],P))out.push({p:id,at:[x,0,z]});
 return{parts:out}}};
// 橋: 形={a:[x,z],b:[x,z],build:'stone'|'wood'}。a から b へ、両端に岸(橋台)、間に径間を並べる。
// 部品は川底=0 で作ってある。opts.ground=true なら路面が y=0(街の地面)に来るよう下げる(街に置く時)
// 屋根つき橋(12-18): build:'covered'。木の橋の岸と脚に、絵の上手なAIの屋根つきの一間(tp_ai_bridge_roof・長さ8.5m・幅4m。部品の x が渡る向き)を並べる。一間ごとに両端の足の下に脚
const COV={bay:8.5,edge:.3};// 一間の長さ・端の脚を内へ寄せる幅(脚は間と間の継ぎ目に1つ)
function coveredBridge(s,opts){const G=BRIDGE.wood,a=s.a,b=s.b,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,ry=deg(Math.atan2(dx,dz)),y=opts.ground?-G.deck:0;
 const at=(t,dy=0)=>[a[0]+ux*t,y+dy,a[1]+uz*t],out=[],n=Math.max(1,Math.round((L-2*G.bank)/COV.bay)),t0=G.bank+(L-2*G.bank-n*COV.bay)/2,cap=G.deck-.38;
 out.push({p:'tp_wbr_bank',at:at(t0-G.bank/2),ry},{p:'tp_wbr_bank',at:at(t0+n*COV.bay+G.bank/2),ry});
 for(let i=0;i<n;i++)out.push({p:'tp_ai_bridge_roof',at:at(t0+COV.bay*(i+.5),cap),ry:ry-90});
 for(let i=0;i<=n;i++)out.push({p:'tp_wbr_bent',at:at(t0+COV.bay*i+(i===0?COV.edge:i===n?-COV.edge:0)),ry})
 return{parts:out}}
export const BridgeClass={kind:'bridge',make(seed,s,opts={}){if(s.build==='covered')return coveredBridge(s,opts);const k=s.build==='wood'?'wood':'stone',G=BRIDGE[k],a=s.a,b=s.b,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,ry=deg(Math.atan2(dx,dz)),y=opts.ground?-G.deck:0;
 const at=t=>[a[0]+ux*t,y,a[1]+uz*t],out=[],mid=Math.max(G.span,L-2*G.bank),n=Math.max(1,Math.round(mid/G.span)),t0=G.bank+(L-2*G.bank-n*G.span)/2;
 // 石の岸は径間の端から1m内へ入る(アーチの足を受けるため。径間10m=アーチ8m+橋脚2m)
 if(k==='stone'){out.push({p:'tp_br_bank',at:at(t0+1-G.bank/2),ry},{p:'tp_br_parapet6',at:at(t0+1-G.bank/2).map((v,i)=>i===1?v+G.deck:v),ry});
  for(let i=0;i<n;i++){const c=t0+G.span*(i+.5);out.push({p:'tp_br_arch8',at:at(c),ry},{p:'tp_br_parapet10',at:at(c).map((v,j)=>j===1?v+G.deck:v),ry});if(i)out.push({p:'tp_br_pier',at:at(t0+G.span*i),ry})}
  const te=t0+n*G.span;out.push({p:'tp_br_bank',at:at(te-1+G.bank/2),ry},{p:'tp_br_parapet6',at:at(te-1+G.bank/2).map((v,i)=>i===1?v+G.deck:v),ry})}
 else{out.push({p:'tp_wbr_bank',at:at(t0-G.bank/2),ry});for(let i=0;i<=n;i++)out.push({p:'tp_wbr_bent',at:at(t0+G.span*i),ry});
  for(let i=0;i<n;i++){const c=t0+G.span*(i+.5);out.push({p:'tp_wbr_deck4',at:at(c),ry},{p:'tp_wbr_rail4',at:at(c).map((v,j)=>j===1?v+G.deck:v),ry})}
  out.push({p:'tp_wbr_bank',at:at(t0+n*G.span+G.bank/2),ry})}
 return{parts:out}}};
// 神殿・柱廊・泉・井戸: 形={pos:[x,z],ang:度}。1つの決まった組み方(種で変えない。第2回で大きさの違いを足す)
const put=(L,s)=>{const c=Math.cos((s.ang||0)*Math.PI/180),n=Math.sin((s.ang||0)*Math.PI/180),[px,pz]=s.pos||[0,0];
 return{parts:L.map(q=>{const [x,y,z]=q.at;return{...q,at:[px+x*c+z*n,y,pz-x*n+z*c],ry:(q.ry||0)+(s.ang||0)}})}};
export function templeLayout(){const L=[{p:'tp_krepis',at:[0,0,0]}];
 for(let i=0;i<6;i++)for(let j=0;j<11;j++)if(i===0||i===5||j===0||j===10)L.push({p:'tp_column',at:[-5+2*i,.9,-10+2*j]});
 L.push({p:'tp_cella',at:[0,.9,0]},{p:'tp_entab',at:[0,6.25,0]},{p:'tp_temple_roof',at:[0,7.8,0]});return L}
export function stoaLayout(){const L=[{p:'tp_stoa_base',at:[0,0,0]}];for(let i=0;i<10;i++)L.push({p:'tp_column',at:[-11.25+2.5*i,.6,3.6]});
 L.push({p:'tp_stoa_wall',at:[0,.6,0]},{p:'tp_stoa_beam',at:[0,5.95,0]},{p:'tp_stoa_roof',at:[0,7.5,-.05]});return L}
export const TempleClass={kind:'temple',make:(seed,s={})=>put(templeLayout(),s)};
export const StoaClass={kind:'market',make:(seed,s={})=>put(stoaLayout(),s)};
export const FountainClass={kind:'fountain',make:(seed,s={})=>put([{p:'tp_fountain',at:[0,0,0]}],s)};
export const WellClass={kind:'well',make:(seed,s={})=>put([{p:'tp_well',at:[0,0,0]}],s)};
// ===== 第2回(12-17) =====
// 線の上に長さ len の部品を並べる共通の手順: a→b を ceil(L/len) 等分し、それぞれの真ん中に置く(端が足りない時は少し重ねる。絵は世界の座標で貼るので重なりの継ぎ目は出ない)
const along=(a,b,len,id,y=0,ryAdd=0)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.3)return[];const n=Math.max(1,Math.ceil(L/len-.05)),s=L/n,ry=deg(Math.atan2(dx,dz))+ryAdd,o=[];
 for(let j=0;j<n;j++){const t=Math.min(Math.max(s*(j+.5),Math.min(len/2,L/2)),L-Math.min(len/2,L/2));o.push({p:id,at:[a[0]+dx/L*t,y,a[1]+dz/L*t],ry})}return o};
// 区画の塀・柵・生け垣: 形={pts:[[x,z],...],closed:true|false,kind:'dry'|'plaster'|'plank'|'hedge'|'palisade',gate:{edge:辺の番号,w:3}}。
// 角と端に柱を立て、gate の辺の真ん中を幅3mあけて門(tp_gate3)を置く。どの塀を使うかは街の側が区画の種類と文化で選ぶ(0-12-10)
export const FENCES={dry:{seg:'tp_wall_dry2',post:'tp_wall_dry_pier'},plaster:{seg:'tp_wall_plaster2',post:'tp_wall_plaster_pier'},
 plank:{seg:'tp_fence_plank2',post:'tp_fence_post'},hedge:{seg:'tp_hedge2',post:'tp_hedge_end'},palisade:{seg:'tp_palisade2',post:null}};
export const FenceClass={kind:'fence',make(seed,s){const F=FENCES[s.kind]||FENCES.dry,P=s.pts.slice(),out=[];if(s.closed!==false&&P.length>2)P.push(P[0]);
 for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1];
  if(s.gate&&s.gate.edge===i){const gw=s.gate.w||3,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],h=Math.min(gw/2+.2,L/2-.1),g0=[m[0]-dx/L*h,m[1]-dz/L*h],g1=[m[0]+dx/L*h,m[1]+dz/L*h];
   out.push(...along(a,g0,FENCE_SEG,F.seg),...along(g1,b,FENCE_SEG,F.seg),{p:'tp_gate3',at:[m[0],0,m[1]],ry:deg(Math.atan2(dx,dz))});
   if(F.post)out.push({p:F.post,at:[g0[0],0,g0[1]]},{p:F.post,at:[g1[0],0,g1[1]]})}
  else out.push(...along(a,b,FENCE_SEG,F.seg))}
 if(F.post)for(let i=0;i<P.length-(s.closed!==false&&s.pts.length>2?1:0);i++)out.push({p:F.post,at:[P[i][0],0,P[i][1]]});
 return{parts:out}}};
// 岸壁: 形={pts:[[x,z],...](岸の縁の線),water:1|-1(線の向き (dx,dz) に対し、水が (dz,-dx) の側なら 1、反対なら -1),steps:石段の間(m・既定16),bollard:係船柱の間(m・既定8)}。
// 岸の上の地面=0、水面=QUAY.water。石段は線の途中に、岸壁の1区切りの代わりに置く
export const QuayClass={kind:'quay',make(seed,s){const P=s.pts,out=[],side=(s.water||1)>0?0:180,stepE=s.steps||16,bolE=s.bollard||8;let run=0;
 for(let i=0;i+1<P.length;i++){const segs=along(P[i],P[i+1],QUAY.seg,'tp_quay4',0,side);
  segs.forEach((q,j)=>{run+=QUAY.seg;if(run%stepE===stepE/2)q.p='tp_quay_steps4';out.push(q);
   if(q.p==='tp_quay_steps4')out.push({p:'tp_quay4',at:q.at,ry:q.ry});
   if(run%bolE===0){const r=q.ry*Math.PI/180;out.push({p:'tp_bollard',at:[q.at[0]-Math.cos(r)*.6,0,q.at[2]+Math.sin(r)*.6]})}})}
 return{parts:out}}};
// 水面: 形={poly:[[x,z],...],level:水面の高さ(既定 QUAY.water)}。4m四方の水面を、真ん中が多角形の中に入る所に並べる(岸の下に入り込む所は岸が隠す)
export const WaterClass={kind:'water',make(seed,s){const P=s.poly,xs=P.map(p=>p[0]),zs=P.map(p=>p[1]),y=s.level??QUAY.water,T=WATER_TILE,out=[];
 for(let x=Math.floor(Math.min(...xs)/T)*T+T/2;x<Math.max(...xs)+T/2;x+=T)for(let z=Math.floor(Math.min(...zs)/T)*T+T/2;z<Math.max(...zs)+T/2;z+=T)if(inside([x,z],P))out.push({p:'tp_water4',at:[x,y,z]});
 return{parts:out}}};
// 桟橋: 形={a:[x,z](岸の縁),b:[x,z](先)}。4mごとに木の桟橋を並べる
export const JettyClass={kind:'jetty',make(seed,s){return{parts:along(s.a,s.b,4,'tp_jetty4')}}};
// 倉・作業小屋と、広場と通りの小物: 形={pos:[x,z],ang:度}。小物は形に id を入れる(PROPS2 のどれか)
export function storehouseLayout(){return[{p:'tp_sh_base',at:[0,0,0]},{p:'tp_sh_walls',at:[0,.6,0]},{p:'tp_sh_doors',at:[0,.6,0]},{p:'tp_sh_roof',at:[0,5.1,0]}]}
export const StorehouseClass={kind:'storehouse',make:(seed,s={})=>put(storehouseLayout(),s)};
export const ShedClass={kind:'shed',make:(seed,s={})=>put([{p:'tp_shed',at:[0,0,0]}],s)};
export const PROPS2=['tp_trough','tp_bench_stone','tp_bench_wood','tp_lamp_post','tp_barrel','tp_crate','tp_bollard'];
// 12-18 絵の上手なAI(Muse Spark)が作った部品(parts_in/townpart_ai.json・kit_json.js が登録)。1つ置く物は小物と同じ形 {id,pos,ang} で置く
export const PROPS_AI=['tp_ai_cart','tp_ai_stall','tp_ai_crane','tp_ai_weighhouse','tp_ai_ruin'];
PROPS2.push(...PROPS_AI);
export const PropClass={kind:'prop',make(seed,s={}){if(!PROPS2.includes(s.id))throw new Error('小物の id が無い: '+s.id);return put([{p:s.id,at:[0,0,0]}],s)}};
// 物の種類 → クラス(街の側は種類の名前で選ぶ)
export const TOWNPART_CLASSES={road:RoadClass,fill:FillClass,bridge:BridgeClass,temple:TempleClass,market:StoaClass,fountain:FountainClass,well:WellClass,
 fence:FenceClass,quay:QuayClass,water:WaterClass,jetty:JettyClass,storehouse:StorehouseClass,shed:ShedClass,prop:PropClass};
// 地面の高さに乗せる(12-17 地面のマス ground.js・決 18:11 2m/25cm に合わせて): opts.yfn(x,z) は街の平面の場所の地面の高さ(m)。town_view.js の yfn と同じ口。
// 線と面の物(道・敷き物・囲い・岸壁・桟橋)は1つずつその場所の高さに、1つの建物と小物(神殿・柱廊・泉・井戸・倉・小屋・小物)は置き場所の高さ1つに、
// 橋は両端の高さの平均に、水面は多角形の真ん中の高さに乗せる。yfn が無ければ今まで通り y=地面0。
const ONE={temple:1,market:1,fountain:1,well:1,storehouse:1,shed:1,prop:1};
function onGround(type,shape,r,Y){if(!Y||!r||!r.parts)return r;
 let base=null;
 if(ONE[type])base=Y(...(shape.pos||[0,0]));
 else if(type==='bridge')base=(Y(...shape.a)+Y(...shape.b))/2;
 else if(type==='water'){const P=shape.poly;base=Y(P.reduce((a,p)=>a+p[0],0)/P.length,P.reduce((a,p)=>a+p[1],0)/P.length)}
 return{...r,parts:r.parts.map(q=>({...q,at:[q.at[0],q.at[1]+(base??Y(q.at[0],q.at[2])),q.at[2]]}))}}
export function makeTownPart(type,seed,shape,opts={}){const C=TOWNPART_CLASSES[type];if(!C)throw new Error('街の物のクラスが無い: '+type);return onGround(type,shape,C.make(seed,shape,opts),opts.yfn)}
