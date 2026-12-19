// town_big_plan_test.mjs — 街の大きな建物の敷地(town_plan.js の bigNeeds・bigLots)の確かめ。持ち主: 街の側(m-townsim)。
// 使い方(リポジトリの根から): node docs/apps/fantasy-war/town_big_plan_test.mjs [west|east|middle|fantasy] [書き出すJSON]
// 段階1〜5×(交差・川)で、取れた敷地の数・取れなかった物・家の区画の数を出す。外形は townbig_mono.js の declare() から読む(組まない)。
import {register} from 'node:module';
const D=new URL('./',import.meta.url).href;
register('data:text/javascript,'+encodeURIComponent('let V;export function initialize(d){V=d.three}export async function resolve(s,c,n){return s==="three"?{url:V,shortCircuit:true}:n(s,c)}'),{data:{three:D+'../sekai-hex/design/vendor/three.module.min.js'}});
const T=await import(D+'townbig_mono.js'); const TP=await import(D+'town_plan.js');
const fam=process.argv[2]||'west';
const foot=(role,st)=>{const C=T.BIG_CLASSES.find(K=>K.role===role&&K.family===fam);if(!C)return null;const s=C.declare().stages[st]||C.declare().stages[st==='S'?'M':st];if(!s)return null;return{w:s.w,d:s.d[1]}};
const out=[];
for(const [st,pop] of [[1,300],[2,2500],[3,12000],[4,40000],[5,120000]]){
 for(const story of ['cross','river']){
  const t=Date.now();const P=TP.planTown({seed:7,stage:st,pop,story,bigFoot:foot});
  const cnt={};for(const b of P.bigs)cnt[b.role.slice(4)+b.stage]=(cnt[b.role.slice(4)+b.stage]||0)+1;
  console.log(st,pop,story,'敷地',P.bigs.length,'取れない',P.bigMiss.length,JSON.stringify(cnt),'家',P.lots.length,'/',P.need,Date.now()-t+'ms', P.bigMiss.map(m=>m.role.slice(4)+m.stage+':'+m.why).join(' '));
  out.push({st,story,P:{roads:P.roads.map(r=>({pts:r.pts,w:r.w})),lots:P.lots.map(l=>l.poly),bigs:P.bigs.map(b=>({poly:b.poly,role:b.role,main:b.main})),plaza:P.plaza,river:P.river,walls:P.walls.map(w=>w.pts)}});
 }}
if(process.argv[3])(await import('node:fs')).writeFileSync(process.argv[3],JSON.stringify(out));
