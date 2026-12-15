// 12-14 ユーザー「前はたくさんの間取りから家を選べる造りだったが、今は単純な真四角の一間の家しかでない」「ランダムとはそのことだろう」(m-unity):
// 部品キットの家に「間取りの段」を足す。家の組む決まり(assemble)で組んだ棟を1つの塊(ブロック)とし、
// 種で選んだ間取り(一列・L字・T字・コ字・妻入りの翼)に、主屋と翼を並べる。翼は同じ家の決まりを別の種で組んだ棟。
// 翼は主屋より高くない棟を選び(屋根が主屋の上に突き抜けない)、主屋に少し食い込ませてつなぐ(すき間を作らない)。
import {assemble,partBag} from './fantasy_kit1.js';
import {muPlan} from './timber_kit1.js';
import {hkPlan} from './hanok_l.js';// 12-15 韓屋の L字(屋根を棟・寄棟の端・L字の角に分けた部品)
export const PLANS={I:'一列(1棟)',L:'L字(主屋+角に翼。木骨の家は奥へ、韓屋は表へ出す)',T:'T字(主屋+奥の真ん中に翼)',U:'コ字(主屋+奥の両端に翼)',X:'妻入りの翼(主屋の横に続く棟)'};
const rotY=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c]};
function box(L){let m=[1e9,1e9,1e9],M=[-1e9,-1e9,-1e9],f=[1e9,-1e9,1e9,-1e9];for(const it of L){const B=partBag(it.key);for(const k in B.g){const a=B.g[k];for(let j=0;j<a.length;j+=3){let p=[a[j],a[j+1],a[j+2]];if(it.rx){const c=Math.cos(it.rx),s=Math.sin(it.rx);p=[p[0],p[1]*c-p[2]*s,p[1]*s+p[2]*c]}if(it.ry)p=rotY(p,it.ry);
 const q=[p[0]+it.x,p[1]+it.y,p[2]+it.z];for(let i=0;i<3;i++){m[i]=Math.min(m[i],q[i]);M[i]=Math.max(M[i],q[i])}
  if(q[1]>.3&&q[1]<2.2){f[0]=Math.min(f[0],q[0]);f[1]=Math.max(f[1],q[0]);f[2]=Math.min(f[2],q[2]);f[3]=Math.max(f[3],q[2])}}}}
 // 壁の足もと(高さ0.3〜2.2m)の広がりでつなぐ。屋根の軒の出で測ると、壁どうしの間にすき間ができる(12-14 イズバで実測)
 if(f[0]>f[1])f=[m[0],M[0],m[2],M[2]];return{m:[f[0],m[1],f[2]],M:[f[1],M[1],f[3]],top:M[1]}}
const turn=(L,a)=>L.map(it=>{const p=rotY([it.x,it.y,it.z],a);return{...it,x:p[0],y:p[1],z:p[2],ry:(it.ry||0)+a}});
const move=(L,dx,dz)=>L.map(it=>({...it,x:it.x+dx,z:it.z+dz}));
function rnd(seed){let s=(seed*2246822519+7)>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
// 種1は一列(組み合わせ表に書き出した1軒)。それ以外は種で間取りを選ぶ
export function pickPlan(seed){if(seed===1)return'I';const r=rnd(seed)(),w=[['I',.3],['L',.25],['T',.2],['U',.1],['X',.15]];let a=0;for(const [k,p] of w){a+=p;if(r<a)return k}return'I'}
// 翼の棟: 主屋より高くなく(同じ高さまで)、大きくない棟を種を変えて探す(10回まで)。見つからなければ null
function wing(id,seed,main,k){for(let t=0;t<10;t++){const A=assemble(id,seed*97+k*13+t+5),b=box(A.L);
 const wx=b.M[0]-b.m[0],wz=b.M[2]-b.m[2],mx=main.M[0]-main.m[0];if(b.M[1]<=main.M[1]+.05&&Math.max(wx,wz)<=Math.max(mx,main.M[2]-main.m[2])*1.05)return{L:A.L,b}}return null}
// 1つの物で1軒になる家は間取りを持たない(翼を足すと木・島・かぼちゃが2つになる)。目視で決めた(12-14)
export const NOPLAN={f_treehouse:'1本の木に載る家',f_floating:'1つの浮島に載る家',f_pumpkin:'1つのかぼちゃの家',f_boat:'1艘の逆さ舟の家',f_stump:'1つの切り株の家',f_rockcut:'1つの岩をくり抜いた家'};
// 12-14 ユーザー「インドネシアの部品が変だね。交わる時にただ重なるだけだよね」: 家ごとに、手本にある間取りとつなぎ方だけを許す。
// native=家のキットがマスの部品(谷・入り隅)で組む / join=棟を食い込ませる(平屋根・丸屋根で、重なっても形が崩れない家だけ) / apart=離して寄せ集める(1棟ずつ独立が本物の家)
// どれにも無い家(屋根が1つの塊で、つなぎ目の部品が無い家)は一列だけ。つなぎ目の部品を作れば足せる。
// 3つめ(あれば)= 許さない間取りが出た時に代わりに使う間取り(無ければ一列)。12-16 ユーザー「韓国はランダムを押しても変更しない」: 韓屋は一列が半分を超え、一列どうしの違いが小さかったので、L字に寄せる
export const ALLOW={kr_hanok:['native','IL','L'],mu_house_a:['native','ILU'],mu_house_b:['native','ILU'],mu_house_c:['native','ILU'],
 greek:['join','ILTUX'],tibet:['join','ILTUX'],f_ice:['join','ILTX'],f_shell:['join','ILTUX'],
 f_yurt:['apart','ILTX'],africa:['apart','ILTUX'],f_mushroom:['apart','ILTX'],f_burrow:['apart','IX'],f_stilt:['apart','IX']};
export const WHY_I={tongkonan:'トンコナンは1棟ずつ独立して列に並ぶ家。舟形の屋根は1つの塊で、つなぐ部品も無い',izba:'屋根が1つの塊で、つなぐ部品が無い',roman:'屋根が1つの塊で、つなぐ部品が無い',inca:'屋根が1つの塊で、つなぐ部品が無い',maori:'集会所(ファレヌイ)は1棟',in_haveli:'ハヴェリはもとから中庭を囲む1棟'};
export function assemblePlan(id,seed=1){const al=ALLOW[id];let plan=NOPLAN[id]||!al?'I':pickPlan(seed);if(al&&!al[1].includes(plan))plan=al[2]||'I';
 if(plan!=='I'&&al[0]==='native'){if(plan==='T')plan='L';const o=id==='kr_hanok'?hkPlan(rnd(seed*31+1)):muPlan(id,rnd(seed*31+1),plan);if(o.cz)o.L.forEach(it=>it.z-=o.cz);return{L:o.L,plan}}
 const A=assemble(id,seed),apart=al&&al[0]==='apart';if(plan==='I')return{L:A.L,plan};
 const mb=box(A.L),out=[...A.L],dep=mb.M[2]-mb.m[2],wid=mb.M[0]-mb.m[0];
 const add=(k,a,place)=>{const w=wing(id,seed,mb,k);if(!w)return false;const T=turn(w.L,a),b=box(T),[dx,dz]=place(b);
  // 主屋の中に埋まる翼の部品(つなぎ目の壁・その壁の窓)は除く。中に浮いて残るため(12-14 イズバの窓で実測)
  for(const it of move(T,dx,dz)){const q=box([it]),cx=(q.m[0]+q.M[0])/2,cz=(q.m[2]+q.M[2])/2;if(cx>mb.m[0]+.05&&cx<mb.M[0]-.05&&cz>mb.m[2]+.05&&cz<mb.M[2]-.05&&q.top<mb.top)continue;out.push(it)}
  // 埋まった壁を除いたあと、何にも載らなくなった翼の部品(その壁に付いていた戸口のポーチなど)も除く
  for(let k=0;k<4;k++){const n0=out.length,B=out.map(it=>{const q=box([it]);return[q.m[0],q.m[1],q.m[2],q.M[0],q.top,q.M[2]]});
   const keep=out.filter((it,i)=>{if(i<A.L.length||B[i][1]<=.03)return true;const e=.03;return B.some((o,j)=>j!==i&&o[0]-e<=B[i][3]&&B[i][0]<=o[3]+e&&o[1]-e<=B[i][4]&&B[i][1]<=o[4]+e&&o[2]-e<=B[i][5]&&B[i][2]<=o[5]+e)});
   out.length=0;out.push(...keep);if(out.length===n0)break}
  return true};
 const ov=b=>apart?-1.2:Math.min(1.2,(b.M[2]-b.m[2])*.25,dep*.25);// 主屋に食い込ませる長さ(離す家は 1.2m あける)
 let ok=true;
 if(plan==='L'||plan==='U'){const s=plan==='L'&&rnd(seed+3)()<.5?-1:1;
  ok=add(1,s*Math.PI/2,b=>[s>0?mb.M[0]-b.M[0]:mb.m[0]-b.m[0],mb.m[2]-b.M[2]+ov(b)]);
  if(ok&&plan==='U')ok=add(2,-s*Math.PI/2,b=>[s>0?mb.m[0]-b.m[0]:mb.M[0]-b.M[0],mb.m[2]-b.M[2]+ov(b)])}
 else if(plan==='T')ok=add(1,Math.PI/2,b=>[(mb.m[0]+mb.M[0])/2-(b.m[0]+b.M[0])/2,mb.m[2]-b.M[2]+ov(b)]);
 else if(plan==='X'){const s=rnd(seed+5)()<.5?-1:1;ok=add(1,0,b=>[s>0?mb.M[0]-b.m[0]-(apart?-1.2:Math.min(1.2,wid*.2)):mb.m[0]-b.M[0]+(apart?-1.2:Math.min(1.2,wid*.2)),(mb.m[2]+mb.M[2])/2-(b.m[2]+b.M[2])/2-dep*.15])}
 return ok?{L:out,plan}:{L:A.L,plan:'I',note:'翼にできる低い棟が見つからず一列'}}
