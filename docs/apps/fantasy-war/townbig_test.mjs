// townbig_test.mjs — 街の大きな建物(townbig_mono.js)の試験。持ち主: 街の物の担当(m-townparts)。
// 使い方(リポジトリの根から): node docs/apps/fantasy-war/townbig_test.mjs
// 確かめること: 同じ入力で同じ答え/様式を1つの建物で混ぜない(合わない組)/区画に入らない時は「入らない」/区画に入るいちばん大きい段と一間の数/
//   検査 K1〜K9 に不合格・注意が無い(段3×文化5×種1〜9)/文化の似合い方(煉瓦の欧州はゴシック、アルプスはロマネスクが多い)/種で見た目がばらつく(似すぎない)
const D=new URL('./',import.meta.url).href;
// 部品の作り方は three を読むので、node では リポジトリの中の three(sekai-hex/design/vendor)を読ませる
import {register} from 'node:module';
register('data:text/javascript,'+encodeURIComponent('let V;export function initialize(d){V=d.three}export async function resolve(s,c,n){return s==="three"?{url:V,shortCircuit:true}:n(s,c)}'),
 {data:{three:new URL('../sekai-hex/design/vendor/three.module.min.js',import.meta.url).href}});
await import(D+'townbig_kit1.js');await import(D+'townbig_kit2.js');await import(D+'townbig_kit3.js');await import(D+'townbig_kit4.js');await import(D+'townbig_kit5.js');await import(D+'townbig_kit6.js');await import(D+'townbig_kit7.js');await import(D+'townbig_kit8.js');await import(D+'townbig_kit9.js');await import(D+'townbig_kit10.js');await import(D+'townbig_kit11.js');await import(D+'townbig_kit12.js');await import(D+'townbig_kit13.js');await import(D+'townbig_kit14.js');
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
for(const st of ['S','M','L']){const S=C.stages[st];for(const sd of [1,2,3,4,5,6]){const o=T.bigRecipe(C,sd,{culture:'eu',stage:st}),p=o.rec.parts;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 for(const q of p){const B=geo(q.p);for(const k in B.g){const g=B.g[k];for(let i=0;i<g.length;i+=3){x0=Math.min(x0,g[i]+q.at[0]);x1=Math.max(x1,g[i]+q.at[0]);z0=Math.min(z0,g[i+2]+q.at[2]);z1=Math.max(z1,g[i+2]+q.at[2])}}}
 ok(x1-x0<=S.w+.01&&z1-z0<=S.fixed+S.bay*o.obj.n+.01,'申告の外形に入る '+st+sd+' '+(x1-x0).toFixed(1)+'×'+(z1-z0).toFixed(1))}}
for(let sd=1;sd<=20;sd++){const o=lot(32,60,sd).obj;ok(o.st==='L'&&o.n<=4,'奥行き60mの大聖堂は一間4つまで '+sd);
 const p=lot(32,60,sd).rec.parts;let z0=1e9,z1=-1e9;for(const q of p){const B=geo(q.p);for(const k in B.g){const g=B.g[k];for(let i=2;i<g.length;i+=3){z0=Math.min(z0,g[i]+q.at[2]);z1=Math.max(z1,g[i]+q.at[2])}}}ok(z1-z0<=60.5,'奥行き60mに入る '+sd+' '+(z1-z0).toFixed(1))}
ok(!!T.bigRecipe(C,1,{culture:'eu',stage:'L',lot:{w:30,d:40}}).rec.fail,'段を指定して入らない時は組まない');
// ---- 東アジアの族(寺) ----
const E=T.FaithEast,ce={};
for(const st of ['S','M','L'])for(const cu of E.cultures)for(let sd=1;sd<=9;sd++){
 const a=T.bigRecipe(E,sd,{culture:cu,stage:st}),b=T.bigRecipe(E,sd,{culture:cu,stage:st});
 ok(JSON.stringify(a.rec.parts)===JSON.stringify(b.rec.parts),'寺 同じ入力で同じ答え '+st+cu+sd);ok(!a.rec.fail&&a.rec.parts.length>0,'寺 組める '+st+cu+sd);
 const M=a.obj.members,L=a.rec.parts.map(q=>({key:q.p,x:q.at[0],y:q.at[1],z:q.at[2],ry:(q.ry||0)*Math.PI/180,rx:0}));
 const r=checkHouse(L,geo,MATERIALS,{model:{photos:['試験'],checked:'試験'}},{}),nb=r.res.filter(x=>x.lvl==='ng'||x.lvl==='warn');ok(!nb.length,'寺 検査 '+st+cu+sd+' '+nb.map(x=>x.k+' '+x.msg).join('/'));
 for(const e of (M['塔']||[])){const c=T.BIG_REG.get(e.id);ok(c.cultures.includes(cu),'寺 塔は似合う文化だけ(塗り替えない) '+st+cu+sd+' '+e.id)}
 if(M['回廊'])ok(new Set(M['回廊'].map(e=>e.id)).size===1&&new Set((M['塔']||[]).map(e=>e.id)).size<=1,'寺 回廊と2つの塔はそろう '+st+cu+sd);
 if(st==='L'){ce[cu]=ce[cu]||{};ce[cu][a.obj.lay]=(ce[cu][a.obj.lay]||0)+1}
}
for(let sd=10;sd<70;sd++){const lay=T.bigRecipe(E,sd,{culture:'cn',stage:'L'}).obj.lay;ce.cn2=ce.cn2||{};ce.cn2[lay]=(ce.cn2[lay]||0)+1}
ok((ce.cn2.axis||0)>(ce.cn2.side||0),'中国の伽藍は一直線が多い '+JSON.stringify(ce.cn2));
ok(Object.keys(ce.jp).length>=2,'日本の伽藍は並べ方が種で変わる '+JSON.stringify(ce.jp));
ok(!!T.bigRecipe(E,1,{culture:'jp',lot:{w:10,d:30}}).rec.fail,'寺 幅10mの区画には入らない');
ok(T.bigRecipe(E,1,{culture:'jp',lot:{w:30,d:45}}).obj.st==='M','寺 30×45mは本堂と鐘楼');ok(T.bigRecipe(E,1,{culture:'jp',lot:{w:50,d:65}}).obj.st==='L','寺 50×65mは伽藍');
for(const st of ['S','M','L']){const S=E.stages[st];for(let sd=1;sd<=6;sd++){const p=T.bigRecipe(E,sd,{culture:'jp',stage:st}).rec.parts;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 for(const q of p){const B=geo(q.p),c=Math.cos((q.ry||0)*Math.PI/180),s=Math.sin((q.ry||0)*Math.PI/180);for(const k in B.g){const g=B.g[k];for(let i=0;i<g.length;i+=3){const x=g[i]*c+g[i+2]*s+q.at[0],z=-g[i]*s+g[i+2]*c+q.at[2];x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}}}
 ok(x1-x0<=S.w+.01&&z1-z0<=S.fixed+S.bay+.01,'寺 申告の外形に入る '+st+sd+' '+(x1-x0).toFixed(1)+'×'+(z1-z0).toFixed(1))}}
// ---- 中東と南アジアの族(モスク) ----
const Mi=T.FaithMiddle,cm={};
for(const st of ['S','M','L'])for(const cu of Mi.cultures)for(let sd=1;sd<=9;sd++){
 const a=T.bigRecipe(Mi,sd,{culture:cu,stage:st}),b=T.bigRecipe(Mi,sd,{culture:cu,stage:st});
 ok(JSON.stringify(a.rec.parts)===JSON.stringify(b.rec.parts),'モスク 同じ入力で同じ答え '+st+cu+sd);ok(!a.rec.fail&&a.rec.parts.length>0,'モスク 組める '+st+cu+sd);
 const M=a.obj.members,L=a.rec.parts.map(q=>({key:q.p,x:q.at[0],y:q.at[1],z:q.at[2],ry:(q.ry||0)*Math.PI/180,rx:0}));
 const r=checkHouse(L,geo,MATERIALS,{model:{photos:['試験'],checked:'試験'}},{}),nb=r.res.filter(x=>x.lvl==='ng'||x.lvl==='warn');ok(!nb.length,'モスク 検査 '+st+cu+sd+' '+nb.map(x=>x.k+' '+x.msg).join('/'));
 if(st!=='L')for(const e of (M['塔']||[])){const c=T.BIG_REG.get(e.id);ok(c.cultures.includes(cu),'モスク 塔は似合う文化だけ '+st+cu+sd+' '+e.id)}
 if(st==='L'){const sty=new Set(Object.values(M).flat().flatMap(e=>(T.BIG_REG.get(e.id)||{}).needs||[]));ok(sty.size===1&&sty.has(a.obj.lay),'モスク 大は様式を混ぜない '+cu+sd+' '+[...sty]);
  cm[cu]=cm[cu]||{};cm[cu][a.obj.lay]=(cm[cu][a.obj.lay]||0)+1}
 for(const k of ['回廊','塔'])if(M[k])ok(new Set(M[k].map(e=>e.id)).size<=1,'モスク '+k+'はそろう '+st+cu+sd);
}
const cin={};for(let sd=1;sd<=60;sd++){const l=T.bigRecipe(Mi,sd,{culture:'in',stage:'L'}).obj.lay;cin[l]=(cin[l]||0)+1}
ok((cin.mughal||0)>30,'インドの大モスクはムガルが多い '+JSON.stringify(cin));
const cme={};for(let sd=1;sd<=60;sd++){const l=T.bigRecipe(Mi,sd,{culture:'me',stage:'L'}).obj.lay;cme[l]=(cme[l]||0)+1}
ok((cme.ottoman||0)+(cme.persian||0)>45,'中東の大モスクはオスマンとペルシャが多い '+JSON.stringify(cme));
ok(!!T.bigRecipe(Mi,1,{culture:'me',lot:{w:12,d:30}}).rec.fail,'モスク 幅12mの区画には入らない');
ok(T.bigRecipe(Mi,1,{culture:'me',lot:{w:40,d:40}}).obj.st==='M','モスク 40×40mは中庭のモスク');ok(T.bigRecipe(Mi,1,{culture:'me',lot:{w:55,d:70}}).obj.st==='L','モスク 55×70mは大モスク');
for(const st of ['S','M','L']){const S=Mi.stages[st];for(let sd=1;sd<=6;sd++){const p=T.bigRecipe(Mi,sd,{culture:['me','mea','in'][sd%3],stage:st}).rec.parts;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
 for(const q of p){const B=geo(q.p),c=Math.cos((q.ry||0)*Math.PI/180),s=Math.sin((q.ry||0)*Math.PI/180);for(const k in B.g){const g=B.g[k];for(let i=0;i<g.length;i+=3){const x=g[i]*c+g[i+2]*s+q.at[0],z=-g[i]*s+g[i+2]*c+q.at[2];x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}}}
 ok(2*Math.max(-x0,x1)<=S.w+.01&&2*Math.max(-z0,z1)<=S.fixed+S.bay+.01,'モスク 申告の外形に入る(真ん中から) '+st+sd+' '+(x1-x0).toFixed(1)+'×'+(z1-z0).toFixed(1))}}
// ---- 共通: 組んだ外形(真ん中から)を測る ----
const ext=p=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,h=0;for(const q of p){const B=geo(q.p),c=Math.cos((q.ry||0)*Math.PI/180),s=Math.sin((q.ry||0)*Math.PI/180);for(const k in B.g){const g=B.g[k];for(let i=0;i<g.length;i+=3){const x=g[i]*c+g[i+2]*s+q.at[0],z=-g[i]*s+g[i+2]*c+q.at[2];x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);h=Math.max(h,g[i+1]+q.at[1])}}}return{w:2*Math.max(-x0,x1),d:2*Math.max(-z0,z1),h}};
const chk=(rec)=>{const L=rec.parts.map(q=>({key:q.p,x:q.at[0],y:q.at[1],z:q.at[2],ry:(q.ry||0)*Math.PI/180,rx:0}));return checkHouse(L,geo,MATERIALS,{model:{photos:['試験'],checked:'試験'}},{}).res.filter(x=>x.lvl==='ng'||x.lvl==='warn')};
// ---- 異世界の族(光の神殿・影の神殿・森の神殿) ----
const F=T.FaithFantasy,PFX={fant:'ft_',dark:'dk_',wood:'wd_'};
for(const st of ['S','M','L'])for(const cu of F.cultures){const mains=new Set();
 for(let sd=1;sd<=9;sd++){const a=T.bigRecipe(F,sd,{culture:cu,stage:st}),b=T.bigRecipe(F,sd,{culture:cu,stage:st});
  ok(JSON.stringify(a.rec.parts)===JSON.stringify(b.rec.parts),'異世界 同じ入力で同じ答え '+st+cu+sd);ok(!a.rec.fail&&a.rec.parts.length>0,'異世界 組める '+st+cu+sd);
  const nb=chk(a.rec);ok(!nb.length,'異世界 検査 '+st+cu+sd+' '+nb.map(x=>x.k+' '+x.msg).join('/'));
  const M=a.obj.members;ok(Object.values(M).flat().every(e=>e.id.startsWith(PFX[cu])),'異世界 ほかの文化の部品を混ぜない '+st+cu+sd);
  for(const k in M)if(M[k].length>1)ok(new Set(M[k].map(e=>e.id)).size===1,'異世界 '+k+'はそろう '+st+cu+sd);
  const S=F.stagesFor(cu)[st],e=ext(a.rec.parts);ok(e.w<=S.w+.01&&e.d<=S.fixed+1.01&&e.h<=S.h+.01,'異世界 申告の外形に入る(真ん中から) '+st+cu+sd+' '+e.w.toFixed(1)+'×'+e.d.toFixed(1)+'×'+e.h.toFixed(1))}
 for(let sd=1;sd<=30;sd++){const M=T.bigRecipe(F,sd,{culture:cu,stage:st}).obj.members;mains.add(Object.values(M).map(v=>(v[0]||{}).id).join(','))}
 ok(mains.size>=2,'異世界 種でばらつく '+st+cu+' '+mains.size+'通り')}
ok(!!T.bigRecipe(F,1,{culture:'dark',lot:{w:10,d:30}}).rec.fail,'異世界 幅10mの区画には入らない');
ok(T.bigRecipe(F,1,{culture:'dark',lot:{w:25,d:38}}).obj.st==='M','異世界 影の神殿 25×38mは中');ok(T.bigRecipe(F,1,{culture:'dark',lot:{w:54,d:60}}).obj.st==='L','異世界 影の神殿 54×60mは大');
ok(T.bigRecipe(F,1,{culture:'fant',lot:{w:30,d:60}}).obj.st==='S','異世界 光の神殿 幅30mは小(中は幅32m)');
// ---- 市場町の組・西の族(市庁舎・大倉庫と取引所・宿屋と馬車宿) ----
for(const [K,tag] of [[T.CivicWest,'市庁舎'],[T.TradeWest,'交易'],[T.InnWest,'宿'],[T.ManorWest,'館'],[T.BarracksWest,'兵舎'],[T.LearningWest,'学び'],[T.SpectacleWest,'催し'],[T.CivicEast,'役所'],[T.TradeEast,'蔵'],[T.InnEast,'旅籠'],[T.ManorEast,'屋敷'],[T.BarracksEast,'番所'],[T.LearningEast,'書院'],[T.SpectacleEast,'芝居'],[T.CivicMiddle,'政庁'],[T.TradeMiddle,'市場'],[T.InnMiddle,'隊商宿'],[T.ManorMiddle,'屋敷M'],[T.BarracksMiddle,'砦'],[T.LearningMiddle,'学院'],[T.SpectacleMiddle,'浴場と広場'],[T.CivicFantasy,'評議の館'],[T.TradeFantasy,'異世界の市'],[T.InnFantasy,'異世界の宿'],[T.ManorFantasy,'異世界の館'],[T.BarracksFantasy,'異世界の兵営'],[T.LearningFantasy,'異世界の学院'],[T.SpectacleFantasy,'異世界の催し'],[T.TheaterWest,'劇場']])for(const st of Object.keys(K.stages))for(const cu of K.cultures){const seen=new Set();
 for(let sd=1;sd<=9;sd++){const a=T.bigRecipe(K,sd,{culture:cu,stage:st}),b=T.bigRecipe(K,sd,{culture:cu,stage:st});
  ok(JSON.stringify(a.rec.parts)===JSON.stringify(b.rec.parts),tag+' 同じ入力で同じ答え '+st+cu+sd);ok(!a.rec.fail&&a.rec.parts.length>0,tag+' 組める '+st+cu+sd);
  const nb=chk(a.rec);ok(!nb.length,tag+' 検査 '+st+cu+sd+' '+nb.map(x=>x.k+' '+x.msg).join('/'));
  const all=Object.values(a.obj.members).flat().map(e=>T.BIG_REG.get(e.id)),has=new Set(all.flatMap(c=>c.has||[])),need=new Set(all.flatMap(c=>c.needs||[]));
  ok([...need].every(t=>has.has(t))&&has.size<=1,tag+' 様式を混ぜない '+st+cu+sd+' '+[...has]+'/'+[...need]);
  for(const k in a.obj.members){const v=a.obj.members[k];if(v.length>1&&k!=='ギルドハウス')ok(new Set(v.map(e=>e.id)).size===1,tag+' '+k+'はそろう '+st+cu+sd)}
  const S=K.stages[st],e=ext(a.rec.parts);ok(e.w<=S.w+.01&&e.d<=S.fixed+S.bay*a.obj.n+.01&&e.h<=S.h+.01,tag+' 申告の外形に入る(真ん中から) '+st+cu+sd+' '+e.w.toFixed(1)+'×'+e.d.toFixed(1)+'×'+e.h.toFixed(1))}
 for(let sd=1;sd<=30;sd++){const o=T.bigRecipe(K,sd,{culture:cu,stage:st}).obj;seen.add(Object.values(o.members).map(v=>(v[0]||{}).id).join(',')+'/'+o.n+'/'+o.lay)}
 ok(seen.size>=2,tag+' 種でばらつく '+st+cu+' '+seen.size+'通り')}
const cnt5=(K,cu,st,seat)=>{const c={};for(let sd=1;sd<=60;sd++){const id=T.bigRecipe(K,sd,{culture:cu,stage:st}).obj.members[seat][0].id;c[id]=(c[id]||0)+1}return c};
{const a=cnt5(T.CivicWest,'alp','M','本館');ok((a.cv_M_hall_timber||0)>30,'アルプスの市庁舎は木骨が多い '+JSON.stringify(a));const b=cnt5(T.TradeWest,'eub','M','表の妻');ok((b.tw_M_front_brick||0)>(b.tw_M_front_stone||0),'煉瓦の欧州の倉は煉瓦の段の妻が多い '+JSON.stringify(b))}
ok(!!T.bigRecipe(T.CivicWest,1,{culture:'eu',lot:{w:10,d:30}}).rec.fail,'市庁舎 幅10mの区画には入らない');
ok(T.bigRecipe(T.CivicWest,1,{culture:'eu',lot:{w:20,d:30}}).obj.st==='M','市庁舎 20×30mは中');ok(T.bigRecipe(T.CivicWest,1,{culture:'eu',lot:{w:25,d:40}}).obj.st==='L','市庁舎 25×40mは大');
{const o=T.bigRecipe(T.TradeWest,1,{culture:'eu',lot:{w:16,d:30}}).obj;ok(o.st==='M'&&o.n===4,'大倉庫 16×30mは一間4つ '+o.st+o.n)}
ok(!!T.bigRecipe(T.TradeWest,1,{culture:'eu',stage:'S'}).rec.fail,'交易 小の段は無い(市場の館は街の物)');
ok(T.bigRecipe(T.InnWest,1,{culture:'eu',lot:{w:35,d:35}}).obj.st==='L','宿 35×35mは馬車宿');
ok(T.bigRecipe(T.ManorWest,1,{culture:'eu',lot:{w:32,d:42}}).obj.st==='M','館 32×42mは貴族の館');ok(T.bigRecipe(T.ManorWest,1,{culture:'eu',lot:{w:42,d:52}}).obj.st==='L','館 42×52mは大きな館と庭');
{const o=T.bigRecipe(T.BarracksWest,1,{culture:'eu',lot:{w:24,d:40}}).obj;ok(o.st==='M'&&o.n===5,'兵舎 24×40mは一間5つ '+o.st+o.n)}
ok(T.bigRecipe(T.SpectacleWest,1,{culture:'eu',lot:{w:40,d:60}}).obj.st==='M','催し 40×60mは中(闘技場は60×80m)');ok(T.bigRecipe(T.SpectacleWest,1,{culture:'eu',lot:{w:62,d:82}}).obj.st==='L','催し 62×82mは円形闘技場');
{const c={};for(let sd=1;sd<=60;sd++){const id=T.bigRecipe(T.SpectacleWest,sd,{culture:'eu',stage:'M'}).obj.members['主の建物'][0].id;c[id]=(c[id]||0)+1}ok(Object.keys(c).length===2,'催し 中は浴場と芝居小屋の両方が出る '+JSON.stringify(c))}
{const c=cnt5(T.CivicEast,'cn','M','門');ok(!c.cvE_gate_naga&&!c.cvE_gate_yaku,'中国の役所に長屋門と薬医門は出ない '+JSON.stringify(c));const t=cnt5(T.TradeEast,'cn','M','表の店');ok(Object.keys(t).join()==='twE_M_shop_cn','中国の蔵の並びの表の店は中国の店 '+JSON.stringify(t))}
for(const [K,seat] of [[T.ManorEast,'門'],[T.LearningEast,'門'],[T.SpectacleEast,'主の建物']])for(const cu of ['jp','cn','kr']){const c=cnt5(K,cu,'M',seat);ok(Object.keys(c).every(id=>T.BIG_REG.get(id).cultures.includes(cu)),K.type+' '+cu+' の'+seat+'は文化に合う物だけ '+JSON.stringify(c))}
{const a=cnt5(T.ManorWest,'eub','M','母屋');ok((a.mn_M_main_brick||0)>30,'煉瓦の欧州の館は煉瓦の館が多い '+JSON.stringify(a))}
// ---- 政・交易・宿・中東と南アジアの族 ----
for(const K of [T.CivicMiddle,T.TradeMiddle,T.InnMiddle,T.ManorMiddle,T.BarracksMiddle,T.LearningMiddle,T.SpectacleMiddle])for(const cu of ['me','mea','in'])for(const st of ['M','L']){const ids=new Set();for(let sd=1;sd<=20;sd++)Object.values(T.bigRecipe(K,sd,{culture:cu,stage:st}).obj.members).flat().forEach(e=>ids.add(e.id));
 ok([...ids].every(id=>T.BIG_REG.get(id).cultures.join()===cu),K.type+' '+st+cu+' はその文化の部品だけ '+[...ids].filter(id=>T.BIG_REG.get(id).cultures.join()!==cu))}
{const o=T.bigRecipe(T.TradeMiddle,1,{culture:'me',lot:{w:16,d:26}}).obj;ok(o.st==='M'&&o.n===4,'市場 16×26mは一間4つ '+o.st+o.n)}
ok(T.bigRecipe(T.InnMiddle,1,{culture:'mea',lot:{w:47,d:47}}).obj.st==='L','隊商宿 47×47mは大');ok(T.bigRecipe(T.CivicMiddle,1,{culture:'in',lot:{w:30,d:36}}).obj.st==='M','政庁 30×36mは中');
// ---- 政・交易・宿・異世界の族 ----
for(const K of [T.CivicFantasy,T.TradeFantasy,T.InnFantasy,T.ManorFantasy,T.BarracksFantasy,T.LearningFantasy,T.SpectacleFantasy])for(const cu of ['fant','dark','wood'])for(const st of ['M','L']){const ids=new Set();for(let sd=1;sd<=20;sd++)Object.values(T.bigRecipe(K,sd,{culture:cu,stage:st}).obj.members).flat().forEach(e=>ids.add(e.id));
 ok([...ids].every(id=>T.BIG_REG.get(id).cultures.join()===cu),K.type+' '+st+cu+' はその文化の部品だけ '+[...ids].filter(id=>T.BIG_REG.get(id).cultures.join()!==cu))}
{const o=T.bigRecipe(T.TradeFantasy,1,{culture:'dark',lot:{w:21,d:33}}).obj;ok(o.st==='M'&&o.n===4,'異世界の市 21×33mは一間4つ '+o.st+o.n)}
// ---- 西の劇場 ----
ok(T.bigRecipe(T.TheaterWest,1,{culture:'eu',lot:{w:50,d:40}}).obj.st==='L','劇場 50×40mの区画に入る');ok(!!T.bigRecipe(T.TheaterWest,1,{culture:'eu',lot:{w:45,d:40}}).rec.fail,'劇場 幅45mには入らない');
{const c=cnt5(T.TheaterWest,'eub','L','劇場');ok((c.th_L_opera||0)>45,'煉瓦の欧州の劇場はほとんど歌劇場 '+JSON.stringify(c));const e=cnt5(T.TheaterWest,'eu','L','劇場');ok(Object.keys(e).length===2,'欧州の石は2つの形が出る '+JSON.stringify(e))}
// ---- 文化と系統からクラスを選ぶ口 ----
ok(T.bigClassFor('civic','fant')===T.CivicFantasy,'白亜の政は異世界のクラス');ok(T.bigClassFor('civic','eu')===T.CivicWest,'欧州の政は西');ok(T.bigClassFor('inn','in')===T.InnMiddle,'南アジアの宿は中東と南アジア');
ok(T.bigClassFor('trade','id')===T.TradeEast,'東南アジア(id)の交易は形の族で東アジア');ok(T.bigClassFor('manor','zz')===T.ManorWest,'知らない文化は西');ok(T.bigClassFor('faith','jp')===T.faithClassFor('jp'),'信仰は faithClassFor と同じ');
ok(T.bigClassFor('theater','eub')===T.TheaterWest&&T.bigClassFor('theater','jp')===T.SpectacleEast,'劇場は西の族だけ劇場のクラス、ほかは催しのクラス');ok(T.bigClassFor('nope','eu')===null,'無い系統は null');
{const A=T.bigClassesFor('dark');ok(Object.keys(A).length===9&&Object.values(A).every(K=>K&&K.cultures.includes('dark')||K===T.TheaterWest),'影(dark)の9つの系統のクラス '+Object.values(A).map(K=>K&&K.type))}
console.log('townbig_test: '+n+' 件中 '+(bad?bad+' 件 不合格':'すべて合格'));
