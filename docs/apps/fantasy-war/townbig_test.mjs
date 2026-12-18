// townbig_test.mjs — 街の大きな建物(townbig_mono.js)の試験。持ち主: 街の物の担当(m-townparts)。
// 使い方(リポジトリの根から): node docs/apps/fantasy-war/townbig_test.mjs
// 確かめること: 同じ入力で同じ答え/様式を1つの建物で混ぜない(合わない組)/区画に入らない時は「入らない」/区画に入るいちばん大きい段と一間の数/
//   検査 K1〜K9 に不合格・注意が無い(段3×文化5×種1〜9)/文化の似合い方(煉瓦の欧州はゴシック、アルプスはロマネスクが多い)/種で見た目がばらつく(似すぎない)
const D=new URL('./',import.meta.url).href;
// 部品の作り方は three を読むので、node では リポジトリの中の three(sekai-hex/design/vendor)を読ませる
import {register} from 'node:module';
register('data:text/javascript,'+encodeURIComponent('let V;export function initialize(d){V=d.three}export async function resolve(s,c,n){return s==="three"?{url:V,shortCircuit:true}:n(s,c)}'),
 {data:{three:new URL('../sekai-hex/design/vendor/three.module.min.js',import.meta.url).href}});
await import(D+'townbig_kit1.js');
const K1=await import(D+'fantasy_kit1.js');const {checkHouse}=await import(D+'parts_check.js');const {MATERIALS}=await import(D+'parts_common.js');
const T=await import(D+'townbig_mono.js');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('NG',m)}};
const geo=k=>K1.partBag(k),sty=o=>Object.values(o.members).flat().map(e=>T.BIG_REG.get(e.id)).filter(Boolean).flatMap(c=>c.has||[]).filter(t=>t==='gothic'||t==='romanesque');
const C=T.FaithWest,CU=C.cultures,cnt={};
for(const st of ['S','M','L'])for(const cu of CU)for(let sd=1;sd<=9;sd++){
 const a=T.bigRecipe(C,sd,{culture:cu,stage:st}),b=T.bigRecipe(C,sd,{culture:cu,stage:st});
 ok(JSON.stringify(a.rec.parts)===JSON.stringify(b.rec.parts),'同じ入力で同じ答え '+st+cu+sd);
 ok(!a.rec.fail&&a.rec.parts.length>0,'組める '+st+cu+sd);
 const need=a.obj.members,all=Object.values(need).flat();
 const S=new Set(all.flatMap(e=>(T.BIG_REG.get(e.id)||{}).needs||[]).concat(all.flatMap(e=>(T.BIG_REG.get(e.id)||{}).has||[])));
 ok(!(S.has('gothic')&&S.has('romanesque')),'様式を混ぜない '+st+cu+sd);
 ok(new Set(need['身廊'].map(e=>e.id)).size===1,'身廊の一間はそろう '+st+cu+sd);
 const L=a.rec.parts.map(q=>({key:q.p,x:q.at[0],y:q.at[1],z:q.at[2],ry:(q.ry||0)*Math.PI/180,rx:0}));
 const r=checkHouse(L,geo,MATERIALS,{model:{photos:['試験'],checked:'試験'}},{});
 const nb=r.res.filter(x=>x.lvl==='ng'||x.lvl==='warn');ok(!nb.length,'検査 '+st+cu+sd+' '+nb.map(x=>x.k+' '+x.msg).join('/'));
 const s=S.has('gothic')?'g':'r';cnt[cu]=cnt[cu]||{g:0,r:0};cnt[cu][s]++;
 cnt[st]=cnt[st]||new Set();cnt[st].add(need['正面'][0].id+'/'+need['身廊'].length);
}
ok(cnt.eub.g>cnt.eub.r,'煉瓦の欧州はゴシックが多い '+JSON.stringify(cnt.eub));
ok(cnt.alp.r>cnt.alp.g,'アルプスはロマネスクが多い '+JSON.stringify(cnt.alp));
for(const st of ['S','M','L'])ok(cnt[st].size>=4,'種でばらつく '+st+' '+cnt[st].size+'通り');
// 区画: 入らない・入るいちばん大きい段・一間の数
const lot=(w,d,sd=1)=>T.bigRecipe(C,sd,{culture:'eu',lot:{w,d}});
ok(!!lot(8,30).rec.fail,'幅8mの区画には入らない');
ok(lot(12,30).obj.st==='S','幅12mは礼拝堂');ok(lot(22,45).obj.st==='M','幅22m・奥行き45mは教区の教会');ok(lot(32,70).obj.st==='L','幅32m・奥行き70mは大聖堂');
for(let sd=1;sd<=20;sd++){const o=lot(32,60,sd).obj;ok(o.st==='L'&&o.n<=4,'奥行き60mの大聖堂は一間4つまで '+sd);
 const p=lot(32,60,sd).rec.parts;let z0=1e9,z1=-1e9;for(const q of p){const B=geo(q.p);for(const k in B.g){const g=B.g[k];for(let i=2;i<g.length;i+=3){z0=Math.min(z0,g[i]+q.at[2]);z1=Math.max(z1,g[i]+q.at[2])}}}ok(z1-z0<=60.5,'奥行き60mに入る '+sd+' '+(z1-z0).toFixed(1))}
ok(!!T.bigRecipe(C,1,{culture:'eu',stage:'L',lot:{w:30,d:40}}).rec.fail,'段を指定して入らない時は組まない');
console.log('townbig_test: '+n+' 件中 '+(bad?bad+' 件 不合格':'すべて合格'));
