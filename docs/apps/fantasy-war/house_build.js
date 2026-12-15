// house_build.js — 家を組む共通の関数(12-14 作業台 parts_bench.html から取り出した。街 castle_town.html も同じ関数で家を組む)
// 部品作りの仕様 0章「街(m-castletown): 家は組み合わせ表から読む形へ移す(読み込みは作業台と同じ関数を使う)」の、その関数。
// 作業台で検査した家と、街に出る家が、同じ作り方・同じ材料の塗り方になる(公開されるビューアの統一)。
// 中身は作業台にあった物をそのまま移した(家の一覧・種ごとの組み方・部品の形・材料キー・まとめて描く形)。作り方は変えていない。
import {RULE_IDS,PARTS1,partBag,HOUSE_NAMES,LOCAL,assemble} from './fantasy_kit1.js';
import './kits.js';// 部品キットの一覧(12-16 1つにまとめた。作業台も同じ物を読む)
// ↑ 部品キットのファイルを足したら kits.js に足す(作業台と街の両方に効く)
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
// ==================== 建物のクラス(12-16・仕様 parts_spec.html 0-11) ====================
// ユーザー決定(items.json b-run・m-townsim 12-16): 家と城はクラスで、部品はそのメンバー。1軒は見た時にだけ組む。残すのは「クラスの番号・文化・種・選び」だけ。
// どのクラスも同じ口を持つ: id・name・cult(文化)・m(作り方の印)・varies(種で変わるか)・make(種,選び)→{rec:組み合わせ表,src:説明}。
// 作業台も街も make だけを使う(作り方ごとの分かれ道は、ここのクラスの中にだけ書く)。中身(組み方)は 12-14 の recipeFor のまま移した。
class BuildingClass{constructor(o){Object.assign(this,o)}
 get varies(){return true}
 why(){return''}// 種で変わらない時の理由
 make(seed){throw new Error('make が無い: '+this.id)}}
// ① 組む決まりの家(まだ組み合わせ表に書き出していない)
class RuleClass extends BuildingClass{
 make(seed){const A=assemblePlan(this.id,seed);return{rec:toRecipe(this.id,A.L,{name:this.name,culture:this.cult[0],from:'組む決まり(種'+seed+')から書き出し・間取り '+PLANS[A.plan]}),src:'組む決まりの家(まだ書き出していない)。種 '+seed+' の1軒を組み合わせ表にして見せています'}}}
// ② 組み合わせ表の家(◆)。種1は表そのもの。組む決まりがある家は、種1以外は決まりで組む(間取りの段も)
class RecipeClass extends BuildingClass{
 get varies(){const r=this.H.RECS[this.id];return choicesOf(r).length>0||RULE_IDS.includes(this.id)}
 why(){return'組み合わせ表だけの家で、元の家の組む決まりが無い(種1の1軒のみ)'}
 make(seed){const r=this.H.RECS[this.id],id=this.id;
  if(seed!==1&&RULE_IDS.includes(id)&&!choicesOf(r).length){const A=assemblePlan(id,seed);return{rec:{...toRecipe(id,A.L,{name:this.name,culture:this.cult[0],from:'組む決まり(種'+seed+')で自動で組んだ1軒・間取り '+PLANS[A.plan]}),model:r.model,mats:{...(r.mats||{})}},src:'◆ 組み合わせ表は種1の1軒(recipes/'+id+'.json)。種'+seed+' は組む決まりで自動で組んだ1軒'}}
  return{rec:r,src:'◆ 組み合わせ表(データ) recipes/'+id+'.json'+(choicesOf(r).length?'(選びは種で選ぶ)':'')}}}
// ②' 変種(◆ の _b・_c・_d): 元の家のクラス+庭の物などのメンバー。
// 種1は表そのもの。種1以外は、元の家を同じ種で組み(間取りの段も)、足したメンバーを新しい家の外側の同じ側・同じ離れに置き直す。庭の物は種で左右を反転する。
// 壁に付くメンバー(背面の窓など)は、元の家と壁の位置が同じ時(一列で同じ大きさ)だけ付ける(壁が動くと宙に浮くため)。
const D2R=Math.PI/180;
function wallBox(L){let f=[1e9,-1e9,1e9,-1e9];for(const it of L){const P=geoAny(it.key);for(const k in P.g){const a=P.g[k];for(let j=0;j<a.length;j+=3){let p=[a[j],a[j+1],a[j+2]];if(it.rx)p=rotX(p,it.rx);if(it.ry)p=rotY(p,it.ry);const y=p[1]+it.y;if(y<.3||y>2.2)continue;const x=p[0]+it.x,z=p[2]+it.z;
 if(x<f[0])f[0]=x;if(x>f[1])f[1]=x;if(z<f[2])f[2]=z;if(z>f[3])f[3]=z}}}return f[0]>f[1]?null:f}
function itemBox(it){const P=geoAny(it.key);let m=[1e9,1e9],M=[-1e9,-1e9];for(const k in P.g){const a=P.g[k];for(let j=0;j<a.length;j+=3){let p=[a[j],a[j+1],a[j+2]];if(it.rx)p=rotX(p,it.rx);if(it.ry)p=rotY(p,it.ry);const x=p[0]+it.x,z=p[2]+it.z;if(x<m[0])m[0]=x;if(x>M[0])M[0]=x;if(z<m[1])m[1]=z;if(z>M[1])M[1]=z}}return[m[0],M[0],m[1],M[1]]}
function rnd2(seed){let s=(seed*2246822519+12345)>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function box3(it){const P=geoAny(it.key);let m=[1e9,1e9,1e9],M=[-1e9,-1e9,-1e9];for(const k in P.g){const a=P.g[k];for(let j=0;j<a.length;j+=3){let p=[a[j],a[j+1],a[j+2]];if(it.rx)p=rotX(p,it.rx);if(it.ry)p=rotY(p,it.ry);p=[p[0]+it.x,p[1]+it.y,p[2]+it.z];for(let q=0;q<3;q++){if(p[q]<m[q])m[q]=p[q];if(p[q]>M[q])M[q]=p[q]}}}return[m,M]}
const touch=(A,B,e=.05)=>[0,1,2].every(q=>A[0][q]-e<=B[1][q]&&B[0][q]-e<=A[1][q]);
const inside=(A,B)=>[0,1,2].every(q=>A[0][q]>=B[0][q]-.01&&A[1][q]<=B[1][q]+.01);
const sameF=(F,G)=>Math.abs(G[0]-F[0])+Math.abs(G[1]-F[1])+Math.abs(G[2]-F[2])+Math.abs(G[3]-F[3])<.1;
const qItem=q=>fromRecipe({parts:[q],mats:{}},1)[0];
// 検査 K1・K2 と同じ見方で、置き直した1つの物だけを手早く見る(街で何軒も組むので、家全体の検査はしない)
// 返り値: 何かに触れているか(地面を含む)と、隙間(0.03〜0.5m)のある向きと、閉じるのに動かす量
const ovl=(A,B,q,e)=>A[0][q]<=B[1][q]+e&&B[0][q]<=A[1][q]+e;
function gapsOf(b,list){let on=b[0][1]<=.03;const g=[];for(const B of list){if([0,1,2].every(q=>ovl(b,B,q,.03)))on=true;
 for(let k=0;k<3;k++){if(![0,1,2].filter(x=>x!==k).every(x=>ovl(b,B,x,-.05)))continue;const a=b[0][k]-B[1][k],c=B[0][k]-b[1][k],gp=Math.max(a,c);if(gp>.03&&gp<.5)g.push([k,a>c?-a:c])}}return{on,g}}
// 置き直した物を、隙間があれば寄せて閉じ、それでも隙間か浮きがあれば外す。置けた時は true
function settle(q,list){for(let t=0;t<3;t++){const b=box3(qItem(q)),r=gapsOf(b,list);if(!r.g.length)return r.on?b:null;const [k,d]=r.g[0];q.at[k]+=d+(d>0?-.0:.0)}const b=box3(qItem(q)),r=gapsOf(b,list);return!r.g.length&&r.on?b:null}
class VariantClass extends RecipeClass{
 // 種2〜6で試し、どれも種1のまま(足したメンバーが合わない)なら、種で変わらないクラス
 get varies(){if(this._v==null)this._v=[2,3,4,5,6].some(s=>!/種1の1軒のまま/.test(this.make(s).src));return this._v}
 why(){return'元の家に足したメンバーの多くが、組む決まりで組んだ家(大きさ・形が違う)に合わない'}
 // 元の家と見比べて、足したメンバー(元の家に無い部品)と、それがどちら側にあるか(表・裏・右・左=庭の物/壁=壁や屋根に付く物)を1回だけ調べる
 members(){if(this._m)return this._m;const r=this.H.RECS[this.id],b=this.base,br=this.H.RECS[b];
  const B=br?fromRecipe(br,1):assemble(b,1).L,V=fromRecipe(r,1),used=new Set(),F=wallBox(B),BB=B.map(box3);
  const extra=[];V.forEach((it,i)=>{const j=B.findIndex((q,k)=>!used.has(k)&&q.key===it.key&&Math.abs(q.x-it.x)<.01&&Math.abs(q.y-it.y)<.01&&Math.abs(q.z-it.z)<.01&&Math.abs((q.ry||0)-(it.ry||0))<.01);if(j>=0){used.add(j);return}
   const bb=itemBox(it),e=.25;let side='body';
   if(bb[2]>F[3]-e)side='front';else if(bb[3]<F[2]+e)side='back';else if(bb[0]>F[1]-e)side='right';else if(bb[1]<F[0]+e)side='left';
   extra.push({q:r.parts[i],side,b3:box3(it)})});
  // 家に触れている物(と、それにつながる物)は、外にあっても家に付く物(壁の物)として扱う(縁側への階段など)
  let grew=true;const att=extra.map(()=>false);while(grew){grew=false;extra.forEach((e,i)=>{if(att[i])return;if(BB.some(B=>touch(e.b3,B))||extra.some((o,j)=>att[j]&&touch(e.b3,o.b3))){att[i]=true;grew=true}})}
  extra.forEach((e,i)=>{if(att[i])e.side='body'});
  return this._m={F,extra,body:extra.some(e=>e.side==='body')}}
 // 元の家 A(組んだ1軒)に、足したメンバーを置き直す。flip=庭の左右反転
 place(A,flip){const {F,extra}=this.members(),G=wallBox(A.L),MB=A.L.map(box3),c0=[(F[0]+F[1])/2,(F[2]+F[3])/2],c1=[(G[0]+G[1])/2,(G[2]+G[3])/2];
  const sx=(F[1]-F[0])>.1?(G[1]-G[0])/(F[1]-F[0]):1,sz=(F[3]-F[2])>.1?(G[3]-G[2])/(F[3]-F[2]):1,same=sameF(F,G);
  const parts=[],SIDE={front:[],back:[],right:[],left:[]};let dropped=0,pushed=0;
  for(const e of extra){const q=JSON.parse(JSON.stringify(e.q)),[x,y,z]=q.at;
   if(e.side==='body'){
    // 壁や屋根に付く物: 壁の位置が同じならそのまま。違えば、いちばん近い壁の面に合わせて動かす(壁に沿う向きは壁の長さの比で伸び縮み)
    if(!same){const bb=itemBox(qItem(q)),cx=(bb[0]+bb[1])/2,cz=(bb[2]+bb[3])/2,d=[F[3]-cz,cz-F[2],F[1]-cx,cx-F[0]],k=d.indexOf(Math.min(...d));
     let nx=c1[0]+(x-c0[0])*sx,nz=c1[1]+(z-c0[1])*sz;if(k===0)nz=z+(G[3]-F[3]);else if(k===1)nz=z+(G[2]-F[2]);else if(k===2)nx=x+(G[1]-F[1]);else nx=x+(G[0]-F[0]);
     q.at=[nx,y,nz];const b3=box3(qItem(q));if(!MB.some(B=>touch(b3,B))||MB.some(B=>inside(b3,B))){dropped++;continue}}
    // 隙間は寄せて閉じる。閉じない・何にも触れない物は外す(検査 K1・K2 と同じ見方)
    const ok=settle(q,MB);if(!ok){dropped++;continue}q.at=q.at.map(v=>Math.round(v*1000)/1000);parts.push(q);MB.push(ok);continue}
   // 庭の物: 新しい家の外側の同じ側・同じ離れへ。表と裏は新しい家の真ん中に合わせる。種で左右を反転する
   let dx=0,dz=0;if(e.side==='front'){dz=G[3]-F[3];dx=c1[0]-c0[0]}else if(e.side==='back'){dz=G[2]-F[2];dx=c1[0]-c0[0]}else if(e.side==='right'){dx=G[1]-F[1];dz=c1[1]-c0[1]}else{dx=G[0]-F[0];dz=c1[1]-c0[1]}
   q.at=[x+dx,y,z+dz];
   if(flip<0){if(e.side==='front'||e.side==='back')q.at[0]=2*c1[0]-q.at[0];else q.at[0]=e.side==='right'?G[0]-(q.at[0]-G[1]):G[1]+(G[0]-q.at[0]);if(q.ry)q.ry=-q.ry}
   SIDE[e.side==='right'&&flip<0?'left':e.side==='left'&&flip<0?'right':e.side].push(q)}
  // 庭の物は、同じ側の物をまとめて外へずらし、家(翼や軒も)から 0.6m 以上あける(検査 K2 の隙間を作らない・家にめり込まない)
  const out={front:[2,1],back:[2,-1],right:[0,1],left:[0,-1]};
  for(const sd in SIDE){const Q=SIDE[sd];if(!Q.length)continue;const [ax,sg]=out[sd],o=ax===0?2:0;let need=0;
   for(const q of Q){const b=box3(qItem(q));for(const B of MB){if(b[0][1]>B[1][1]-.01||B[0][1]>b[1][1]-.01)continue;if(b[0][o]>B[1][o]-.01||B[0][o]>b[1][o]-.01)continue;
     const gap=sg>0?b[0][ax]-B[1][ax]:B[0][ax]-b[1][ax];if(gap<.6)need=Math.max(need,.6-gap)}}
   if(need>0){pushed++;for(const q of Q)q.at[ax]+=sg*need}
   const QB=Q.map(q=>box3(qItem(q)));Q.forEach((q,i)=>{const r=gapsOf(QB[i],[...MB,...QB.filter((_,j)=>j!==i)]);if(r.g.length||!r.on){dropped++;return}q.at=q.at.map(v=>Math.round(v*1000)/1000);parts.push(q)})}
  return{parts,dropped,pushed,kept:extra.length-dropped}}
 // 変種らしさが残るか: 足したメンバーの 6割以上が残る時だけ、その1軒を使う
 make(seed){const r=this.H.RECS[this.id],keep0={rec:r,src:'◆ 組み合わせ表(データ) recipes/'+this.id+'.json'};if(seed===1)return keep0;
  const {F,extra,body}=this.members(),rr=rnd2(seed),flip=rr()<.5?-1:1,need=Math.ceil(extra.length*.6);
  const tries=[];
  if(!body)tries.push(()=>({A:assemblePlan(this.base,seed),how:''}));
  else{const same=()=>{for(let t=0;t<40;t++){const o=assemble(this.base,seed*31+t);if(sameF(F,wallBox(o.L)))return{A:{L:o.L,plan:'I'},how:'壁の位置が同じ1軒'}}return null},
    other=()=>({A:{L:assemble(this.base,seed).L,plan:'I'},how:'大きさの違う1軒(壁の物は壁に合わせて動かした)'});
   if(rr()<.5)tries.push(other,same);else tries.push(same,other)}
  let got=null;for(const f of tries){const t=f();if(!t)continue;const P=this.place(t.A,flip);if(P.kept>=need){got={...t,P};break}}
  if(!got)return{rec:r,src:'◆ 組み合わせ表(データ) recipes/'+this.id+'.json。種'+seed+' では元の家に足したメンバーの多くが合わなかったので、種1の1軒のまま'};
  const {A,how,P}=got,rec=toRecipe(this.id,A.L,{name:this.name,culture:this.cult[0]});rec.parts.push(...P.parts);rec.model=r.model;rec.mats={...(r.mats||{})};
  rec.from='変種のクラス(元の家 '+this.base+' を種'+seed+'で組み・間取り '+PLANS[A.plan]+(how?'・'+how:'')+'、足したメンバー '+P.kept+'個を置き直し'+(flip<0?'・庭は左右反転':'')+(P.pushed?'・庭の物を家から離した':'')+(P.dropped?'・合わない '+P.dropped+'個を外した':'')+')';
  return{rec,src:'◆ 変種のクラス(12-16)。種1は recipes/'+this.id+'.json のまま。種'+seed+' は元の家('+this.base+')を組む決まりで組み、足したメンバー(庭の物・壁の物)を置き直した1軒'}}}
// ③ 格子の家(前の作り方)
class GridClass extends BuildingClass{
 get varies(){return this.grid[1]!=='B'}// バストルは形の文法に、種で変わる所が無い(12-16 種1〜10で実測)
 why(){return'形の文法に、種で変わる所が無い'}
 make(seed){const [reg,t]=this.grid,P=makePlan(t,RNG(seed*7919+11),false,reg),L=grammar(P,reg).out.map(p=>fromMatrix(p.m,'g::'+reg+'::'+p.key));
  return{rec:toRecipe(this.id,L,{name:this.name,culture:this.cult[0],from:'格子の家(house_lib.js の形の文法・種'+seed+')から書き出し'}),src:'前の作り方の格子の家(house_grammar.html の家)。種 '+seed+' の1軒を組み合わせ表にして見せています。色で直に塗っているので K6 が外れます'}}}
// ④ 丸ごとの建物を部品に分けた物(12-14)
class SplitClass extends BuildingClass{
 get sized(){return WHOLE_SIZED.includes(this.whole)&&!(this.H.POOL[this.id]&&this.H.POOL[this.id].size==='fixed')}
 get varies(){return this.sized}
 why(){return WHOLE_SIZED.includes(this.whole)?'大きさを変えると部品が浮いたので、大きさは1通りに固定':'作り方に幅・奥行きの値が無いので、形は1通り'}
 make(seed){const sz=this.sized,r=RNG(seed*104729+7),P=seed===1||!sz?{}:{sw:Math.round((.85+.3*r())*20)/20,sd:Math.round((.85+.3*r())*20)/20};
  const L=wholeTrace(this.whole,P).map(c=>({key:'g::tp::'+JSON.stringify(c),x:0,y:0,z:0,ry:0}));
  return{rec:toRecipe(this.id,L,{name:this.name,culture:this.cult[0],from:'丸ごとの建物を部品に分けて組んだ1軒(town_parts.js の形の道具の呼び出し1つ=部品1つ'+(sz?'・幅×'+(P.sw||1)+' 奥行×'+(P.sd||1):'・大きさは1通り')+'・種'+seed+')'}),src:'丸ごとの建物を部品に分けた物(12-14)。'+(sz?'種で幅と奥行きが変わる':this.why())}}}
// ⑤ 街の小物・部品に分かれていない丸ごとの建物(1つの部品で1つの物)
class WholeClass extends BuildingClass{
 get varies(){return false}
 why(){return'1つの部品で1つの物(部品に分かれていない)。ばらつきが無い'}
 make(seed){return{rec:toRecipe(this.id,[{key:'g::plaster::'+this.whole,x:0,y:0,z:0,ry:0}],{name:this.name,culture:this.cult[0],from:'丸ごとの建物(town_parts.js)'}),src:'前の作り方の丸ごとの建物(1つの部品が1軒。部品に分かれていない=段2の仮置き)。ばらつきが無いので種を変えても同じ'}}}
export {BuildingClass,wallBox};
// ---- クラスの一覧(組み合わせ表 recipes/ と town_pool.json を読む)。一覧は名前と文化だけ。部品の形は make で組む時に作る ----
const U=p=>new URL(p,import.meta.url).href;
export async function loadHouses(){
 let RECS={},POOL={};
 try{const ix=await (await fetch(U('recipes/index.json'))).json(),A=await Promise.all(ix.map(async id=>(await fetch(U('recipes/'+id+'.json'))).json()));ix.forEach((id,i)=>RECS[id]=A[i])}catch(e){console.warn('組み合わせ表が読めない',e)}
 try{POOL=(await (await fetch(U('town_pool.json'),{cache:'no-store'})).json()).pool}catch(e){}
 const H={RECS,POOL,HOUSES:null,CLS:{}};
 const baseOf=id=>{const b=id.replace(/_[a-z]$/,'');return b!==id&&RULE_IDS.includes(b)&&!RULE_IDS.includes(id)&&!choicesOf(RECS[id]).length?b:null};
 const HOUSES=[...Object.keys(RECS).map(id=>{const o={H,id,data:true,m:'kit',name:RECS[id].name,cult:RECS[id].culture?[RECS[id].culture]:cultOf(id)},b=baseOf(id);return b?new VariantClass({...o,base:b}):new RecipeClass(o)}),
  ...RULE_IDS.filter(id=>!RECS[id]&&!id.startsWith('cb_')).map(id=>new RuleClass({H,id,data:false,m:'kit',name:(HOUSE_NAMES[id]||[id])[0],cult:cultOf(id)})),
  ...Object.keys(REG).flatMap(reg=>TYPES.map(t=>new GridClass({H,id:'grid:'+reg+':'+t[0],data:false,m:'grid',grid:[reg,t[0]],name:'格子の家 '+t[1]+'('+REG[reg].n+')',cult:[REGCULT[reg]||'other']}))),
  ...TOWNPARTS.filter(t=>!RULE_IDS.includes(t.id)&&!RECS[t.id]).map(t=>{const o={H,id:'whole:'+t.id,data:false,whole:t.id,name:'丸ごと '+t.name,cult:[t.culture||(META[t.id]&&META[t.id].culture)||'town']};return PROPS.has(t.id)?new WholeClass({...o,m:'whole'}):new SplitClass({...o,m:'split'})})];
 H.HOUSES=HOUSES;HOUSES.forEach(c=>H.CLS[c.id]=c);
 return H;
}
// 街に出してよいか(town_pool.json の st が ok か prop)
export const inTown=(H,id)=>!!(H.POOL[id]&&(H.POOL[id].st==='ok'||H.POOL[id].st==='prop'));
// ---- 1軒を組み合わせ表にする(種ごと)。クラスの make を呼ぶだけ(12-14 からの呼び名を残す) ----
export function recipeFor(H,id,seed){const c=H.CLS[id];return c?c.make(seed):null}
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
