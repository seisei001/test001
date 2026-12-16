// 街の家以外の物のクラス(12-17・項目 m-townparts・仕様 parts_spec.html 0-12-4)。three も部品の形も使わない(街でも作業台でも node でも動く)。
// 決まり(0-12-4): 街の側は「どこに何を置くか」(線・多角形・印)を渡し、部品の側(ここ)は「それを部品の並びに組む」。
// どのクラスも make(seed, 形) を持ち、組み合わせ表と同じ形 {parts:[{p,at:[x,y,z],ry:度}]} を返す(house_build.js の家と同じ読み方)。
// 形の座標: x,z は街の平面(m)。y は地面=0。部品は townpart_kit1.js。
import {ROADS,SEG,TILE,BRIDGE} from './townpart_kit1.js';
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
export const BridgeClass={kind:'bridge',make(seed,s,opts={}){const k=s.build==='wood'?'wood':'stone',G=BRIDGE[k],a=s.a,b=s.b,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,ry=deg(Math.atan2(dx,dz)),y=opts.ground?-G.deck:0;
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
// 物の種類 → クラス(街の側は種類の名前で選ぶ)
export const TOWNPART_CLASSES={road:RoadClass,fill:FillClass,bridge:BridgeClass,temple:TempleClass,market:StoaClass,fountain:FountainClass,well:WellClass};
export function makeTownPart(type,seed,shape,opts){const C=TOWNPART_CLASSES[type];if(!C)throw new Error('街の物のクラスが無い: '+type);return C.make(seed,shape,opts)}
