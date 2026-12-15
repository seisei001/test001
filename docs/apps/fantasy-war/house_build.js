// house_build.js — 家を組む共通の関数(12-14 作業台 parts_bench.html から取り出した。街 castle_town.html も同じ関数で家を組む)
// 部品作りの仕様 0章「街(m-castletown): 家は組み合わせ表から読む形へ移す(読み込みは作業台と同じ関数を使う)」の、その関数。
// 作業台で検査した家と、街に出る家が、同じ作り方・同じ材料の塗り方になる(公開されるビューアの統一)。
// 中身は作業台にあった物をそのまま移した(家の一覧・種ごとの組み方・部品の形・材料キー・まとめて描く形)。作り方は変えていない。
import {RULE_IDS,PARTS1,partBag,HOUSE_NAMES,LOCAL} from './fantasy_kit1.js';
import './fantasy_kit2.js';import './fantasy_kit3.js';import './town_kit1.js';import './town_kit2.js';import './town_kit3.js';import './town_kit4.js';import './town_kit5.js';import './town_kit6.js';import './timber_kit1.js';import './hanok_l.js';
// ↑ 部品キットのファイルを足したら、ここにも足す(街はこのファイルしか読まないので、足さないと街で部品が無いと出る)
import {MATERIALS,CULTURES,FANTASY_FREE} from './parts_common.js';
import {HOUSE_META} from './house_meta.js';
import {REG,TYPES,RNG,makePlan,grammar,geoOf,PB} from './house_lib.js';
import {TOWNPARTS,wholeTrace,WHOLE_SIZED} from './town_parts.js';
import {GRID_MAT,WHOLE_MAT} from './grid_mat.js';
import {toRecipe,fromRecipe,choicesOf} from './recipe.js';
import {assemblePlan,PLANS} from './plan_kit.js';
// 12-14 街の小物(家でない・1つの部品で1つの物)。それ以外の丸ごとの建物は、形の道具の呼び出しごとに部品へ分けて組む(split)
export const PROPS=new Set(['fountain','stall','well2','questboard','statue','lamp','fence','woodpile','crates','cart','garden','signpost','doghouse']);
const META={};HOUSE_META.forEach(m=>META[m.id]=m);
// ---- 前の作り方の家も読む ----
// 格子の家(house_lib.js の形の文法)と丸ごとの建物(town_parts.js)は、材料キーでなく地域の色で直に塗っている。部品の id を「g::地域::部品」にして、
// 形を材料キーの代わりに「col#色」「wall@地域」「roof@地域」の仮のキーで集める。色だけの面は grid_mat.js の表で材料キーへ。
const GB={},WHOLESET=new Set(TOWNPARTS.map(t=>t.id));
const l2s=v=>{const c=v/255,s=c<=.0031308?c*12.92:1.055*Math.pow(c,1/2.4)-.055;return Math.round(s*255)};
const toKey=(k,reg,whole)=>{let h=k;if(k.startsWith('col#'))h='#'+[1,3,5].map(i=>l2s(parseInt(k.slice(3+i,5+i),16)).toString(16).padStart(2,'0')).join('');const T=whole?WHOLE_MAT:(GRID_MAT[reg]||{});return T[h]||(GRID_MAT[reg]||{})[h]||k};
const tpGeo=k=>{const b=PB(null,'tp'),[m,a]=JSON.parse(k);b[m](...a);return b.geo()};
function gridBag(key){if(GB[key])return GB[key];const [,reg,k]=key.split('::'),G=reg==='tp'?tpGeo(k):geoOf(reg,k),B={g:{}};if(!G){console.warn('部品が無い',key);return GB[key]=B}
 const take=(geo,kk)=>{if(!geo)return;const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position.array,c=g.attributes.color&&g.attributes.color.array;
  for(let i=0;i<p.length;i+=9){const key2=kk||('col#'+[0,1,2].map(j=>Math.round(c[i+j]*255).toString(16).padStart(2,'0')).join(''));(B.g[key2]||(B.g[key2]=[])).push(...Array.from(p.slice(i,i+9)))}};
 take(G.m,null);take(G.w,'wall@'+reg);take(G.r,'roof@'+reg);
 const wh=reg==='tp'||WHOLESET.has(k),B2={g:{}};for(const kk in B.g){const nk=toKey(kk,reg,wh);const a=B2.g[nk]||(B2.g[nk]=[]);for(const v of B.g[kk])a.push(v)}return GB[key]=B2}
export const geoAny=k=>k.startsWith('g::')?gridBag(k):partBag(k);
const fromMatrix=(m,key)=>{const e=m.elements;return{key,x:e[12],y:e[13],z:e[14],ry:Math.atan2(e[8],e[0]),rx:0}};
const REGCULT={};for(const c in CULTURES)for(const r of CULTURES[c].regions)REGCULT[r]=c;
export const cultOf=id=>{const c=[];for(const k in CULTURES)if(CULTURES[k].fantasy.includes(id))c.push(k);if(FANTASY_FREE.includes(id))c.push('free');if(META[id]&&META[id].culture)c.push(META[id].culture);if(/^mu_/.test(id))c.push('eu');return c.length?c:['other']};
// ---- 家の一覧と仕分け(組み合わせ表 recipes/ と town_pool.json を読む) ----
const U=p=>new URL(p,import.meta.url).href;
export async function loadHouses(){
 let RECS={},POOL={};
 try{const ix=await (await fetch(U('recipes/index.json'))).json(),A=await Promise.all(ix.map(async id=>(await fetch(U('recipes/'+id+'.json'))).json()));ix.forEach((id,i)=>RECS[id]=A[i])}catch(e){console.warn('組み合わせ表が読めない',e)}
 try{POOL=(await (await fetch(U('town_pool.json'),{cache:'no-store'})).json()).pool}catch(e){}
 const HOUSES=[...Object.keys(RECS).map(id=>({id,data:true,name:RECS[id].name,cult:RECS[id].culture?[RECS[id].culture]:cultOf(id)})),
  ...RULE_IDS.filter(id=>!RECS[id]&&!id.startsWith('cb_')).map(id=>({id,data:false,name:(HOUSE_NAMES[id]||[id])[0],cult:cultOf(id)})),
  ...Object.keys(REG).flatMap(reg=>TYPES.map(t=>({id:'grid:'+reg+':'+t[0],data:false,grid:[reg,t[0]],name:'格子の家 '+t[1]+'('+REG[reg].n+')',cult:[REGCULT[reg]||'other']}))),
  ...TOWNPARTS.filter(t=>!RULE_IDS.includes(t.id)&&!RECS[t.id]).map(t=>({id:'whole:'+t.id,data:false,whole:t.id,name:'丸ごと '+t.name,cult:[t.culture||(META[t.id]&&META[t.id].culture)||'town']}))];
 HOUSES.forEach(h=>h.m=h.grid?'grid':h.whole?(PROPS.has(h.whole)?'whole':'split'):'kit');
 return{RECS,POOL,HOUSES};
}
// 街に出してよいか(town_pool.json の st が ok か prop)
export const inTown=(H,id)=>!!(H.POOL[id]&&(H.POOL[id].st==='ok'||H.POOL[id].st==='prop'));
// ---- 1軒を組み合わせ表にする(種ごと)。作業台の「家」と同じ ----
export function recipeFor(H,id,seed){const {RECS,POOL,HOUSES}=H;
 const h=HOUSES.find(x=>x.id===id);if(!h)return null;
 // 組み合わせ表は種1の1軒を書き出した物。組む決まりがある家は、種1以外は決まりで自動で組む(組み合わせ表の元の道具)。
 if(h.data){const r=RECS[id];if(seed!==1&&RULE_IDS.includes(id)&&!choicesOf(r).length){const A=assemblePlan(id,seed);return{rec:{...toRecipe(id,A.L,{name:h.name,culture:h.cult[0],from:'組む決まり(種'+seed+')で自動で組んだ1軒・間取り '+PLANS[A.plan]}),model:r.model},src:'◆ 組み合わせ表は種1の1軒(recipes/'+id+'.json)。種'+seed+' は組む決まりで自動で組んだ1軒'}}return{rec:r,src:'◆ 組み合わせ表(データ) recipes/'+id+'.json'+(choicesOf(r).length?'(選びは種で選ぶ)':'')}}
 if(h.grid){const [reg,t]=h.grid,P=makePlan(t,RNG(seed*7919+11),false,reg),L=grammar(P,reg).out.map(p=>fromMatrix(p.m,'g::'+reg+'::'+p.key));
  return{rec:toRecipe(id,L,{name:h.name,culture:h.cult[0],from:'格子の家(house_lib.js の形の文法・種'+seed+')から書き出し'}),src:'前の作り方の格子の家(house_grammar.html の家)。種 '+seed+' の1軒を組み合わせ表にして見せています。色で直に塗っているので K6 が外れます'}}
 if(h.m==='split'){const sz=WHOLE_SIZED.includes(h.whole)&&!(POOL[id]&&POOL[id].size==='fixed'),r=RNG(seed*104729+7),P=seed===1||!sz?{}:{sw:Math.round((.85+.3*r())*20)/20,sd:Math.round((.85+.3*r())*20)/20};
  const L=wholeTrace(h.whole,P).map(c=>({key:'g::tp::'+JSON.stringify(c),x:0,y:0,z:0,ry:0}));
  return{rec:toRecipe(id,L,{name:h.name,culture:h.cult[0],from:'丸ごとの建物を部品に分けて組んだ1軒(town_parts.js の形の道具の呼び出し1つ=部品1つ'+(sz?'・幅×'+(P.sw||1)+' 奥行×'+(P.sd||1):'・大きさは1通り')+'・種'+seed+')'}),src:'丸ごとの建物を部品に分けた物(12-14)。'+(sz?'種で幅と奥行きが変わる':WHOLE_SIZED.includes(h.whole)?'大きさを変えると部品が浮いたので、大きさは1通りに固定':'作り方に幅・奥行きの値が無いので、形は1通り')}}
 if(h.whole)return{rec:toRecipe(id,[{key:'g::plaster::'+h.whole,x:0,y:0,z:0,ry:0}],{name:h.name,culture:h.cult[0],from:'丸ごとの建物(town_parts.js)'}),src:'前の作り方の丸ごとの建物(1つの部品が1軒。部品に分かれていない=段2の仮置き)。ばらつきが無いので種を変えても同じ'};
 const A=assemblePlan(id,seed);return{rec:toRecipe(id,A.L,{name:h.name,culture:h.cult[0],from:'組む決まり(種'+seed+')から書き出し・間取り '+PLANS[A.plan]}),src:'組む決まりの家(まだ書き出していない)。種 '+seed+' の1軒を組み合わせ表にして見せています'}}
// ---- 材料キーの見た目(作業台と街で同じ) ----
// opt.tex(): 絵を貼るか。opt.loaded(): 絵が読めたら呼ぶ(描き直し)
export function makeKeyMat(THREE,opt){const TXL=new THREE.TextureLoader(),TXM={};
 return function keyMat(k){const TEX=opt.tex(),id=k+(TEX?'t':'c');if(TXM[id])return TXM[id];const m=MATERIALS[k],mt=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  if(k.startsWith('col#')){mt.color=new THREE.Color(parseInt(k.slice(4),16));return TXM[id]=mt}
  if(/^(wall|roof)@/.test(k)){const [w,reg]=k.split('@'),R=REG[reg],u=R.tex&&R.tex[w];if(TEX&&u){const t=TXL.load(U(u),()=>opt.loaded());t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;mt.map=t}else mt.color=new THREE.Color(w==='wall'?R.wall:R.roof);return TXM[id]=mt}
  if(TEX&&m&&m.tex){const t=TXL.load(U('assets/castle/tex/castle_'+m.tex+'.jpg'),()=>opt.loaded());t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;mt.map=t}
  else mt.color=new THREE.Color(m?m.col:(LOCAL[k]!=null?LOCAL[k]:0x888888));return TXM[id]=mt}}
const rotY=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c]},rotX=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0],p[1]*c-p[2]*s,p[1]*s+p[2]*c]};
export {rotY,rotX};
// 置いた部品を材料キーごとに集める。G={材料キー:{pos,col}}。hot(i)=赤く塗る部品(作業台の検査)。T=置き場所(街: 家の位置と向き・色の濃さ)
export function collect(L,G={},hot=null,T=null){
 const tc=T?Math.cos(T.ry||0):1,ts=T?Math.sin(T.ry||0):0,sh=T&&T.shade!=null?T.shade:1;
 L.forEach((it,i)=>{const P=geoAny(it.key),h=hot&&hot(i);for(const kk in P.g){let [k,sf]=kk.split('|');k=(it.mat&&it.mat[k])||k;const a=P.g[kk],g=G[k]||(G[k]={pos:[],col:[]}),f=(sf?+sf:1)*sh;
  for(let j=0;j<a.length;j+=3){let p=[a[j],a[j+1],a[j+2]];if(it.rx)p=rotX(p,it.rx);if(it.ry)p=rotY(p,it.ry);p=[p[0]+it.x,p[1]+it.y,p[2]+it.z];
   if(T)p=[p[0]*tc+p[2]*ts+T.x,p[1]+T.y,-p[0]*ts+p[2]*tc+T.z];g.pos.push(p[0],p[1],p[2]);if(h)g.col.push(1,.25,.2);else g.col.push(f,f,f)}}});return G}
// 集めた形を材料キーごとに1つの網にする(絵の座標は面の向きで平らに貼る)。三角形の数を返す
export function meshes(THREE,G,keyMat,root){let tri=0;
 for(const k in G){const g=G[k],n=g.pos.length/3,uv=new Float32Array(n*2),T=(MATERIALS[k]&&MATERIALS[k].tile)||2;
  for(let t=0;t<n;t+=3){const p=i=>[g.pos[(t+i)*3],g.pos[(t+i)*3+1],g.pos[(t+i)*3+2]],a=p(0),b=p(1),c=p(2),e1=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],e2=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],
   nx=Math.abs(e1[1]*e2[2]-e1[2]*e2[1]),ny=Math.abs(e1[2]*e2[0]-e1[0]*e2[2]),nz=Math.abs(e1[0]*e2[1]-e1[1]*e2[0]);
   [a,b,c].forEach((q,i)=>{const [u,w]=nx>=ny&&nx>=nz?[q[2],q[1]]:ny>=nz?[q[0],q[2]]:[q[0],q[1]];uv[(t+i)*2]=u/T;uv[(t+i)*2+1]=w/T})}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(g.pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(g.col,3));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.computeVertexNormals();
  const me=new THREE.Mesh(geo,keyMat(k));me.name=k;root.add(me);tri+=n/3}return tri}
// 1軒の大きさ(部品の形から測る。[x最小,x最大,z最小,z最大,高さ])
export function bounds(L){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y1=-1e9;
 for(const it of L){const P=geoAny(it.key);for(const kk in P.g){const a=P.g[kk];for(let j=0;j<a.length;j+=3){let p=[a[j],a[j+1],a[j+2]];if(it.rx)p=rotX(p,it.rx);if(it.ry)p=rotY(p,it.ry);const x=p[0]+it.x,y=p[1]+it.y,z=p[2]+it.z;if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z;if(y>y1)y1=y}}}
 return[x0,x1,z0,z1,y1]}
export {fromRecipe,MATERIALS,LOCAL,PARTS1,partBag,HOUSE_NAMES,RULE_IDS,CULTURES,FANTASY_FREE,REG,TYPES,RNG,TOWNPARTS,WHOLE_SIZED,PLANS};
