// 自動の検査(12-14・項目 m-unity。仕様 parts_spec.html 0-4)。作業台(parts_bench.html)でも node でも同じ検査が動く。three は使わない。
// 決定(items.json m-partspec 12-14 02:17 ユーザー): 部品作りを Unity 式に。③自動の検査で、長すぎ・細すぎ・浮き・隙間・筋かい無しを機械が先に見つける。
// 数値の目安は統合の担当の案(m-unity の未決)。機械が見つけるのは「明らかな無理」だけで、本物らしさは人の目(K8=写真と常識)で見る。
// 入力: L=置いた部品の並び [{key,x,y,z,ry(ラジアン),rx}]、geo(key)=部品の形 {g:{材料キー:[x,y,z,...]}}(fantasy_kit1.js の partBag)、
//       mats=材料キーの表(parts_common.js の MATERIALS と LOCAL)、rec=組み合わせ表(K8 の記録。無ければ null)。
export const LIMITS={touch:.03,gapMax:.5,woodWarn:30,woodFail:50,stoneWarn:12,stoneFail:20,braceH:3,grid:.5,minLen:.6};
const WOOD=new Set(['timber','plank','bark','door_wood','rope']),STONE=new Set(['stone_cut','rubble','sandstone','granite','marble','ishigaki','obsidian','stone_honey']);
const rotY=(p,a)=>{if(!a)return p;const c=Math.cos(a),s=Math.sin(a);return[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c]};
const rotX=(p,a)=>{if(!a)return p;const c=Math.cos(a),s=Math.sin(a);return[p[0],p[1]*c-p[2]*s,p[1]*s+p[2]*c]};
const place=(it,p)=>{const q=rotY(rotX(p,it.rx||0),it.ry||0);return[q[0]+it.x,q[1]+it.y,q[2]+it.z]};
// 1つの部品の中の「材」(つながった三角形の塊)を見つけ、長さ(一番遠い2点)と太さ(その軸から一番離れた点まで×2)を測る
const SEG={};
function members(key,geo){if(SEG[key])return SEG[key];const P=geo(key),out=[];
 for(const kk in P.g){const mat=kk.split('|')[0],a=P.g[kk],n=a.length/3,par=[...Array(n).keys()],f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},idx={};
  for(let i=0;i<n;i++){const h=Math.round(a[i*3]*500)+','+Math.round(a[i*3+1]*500)+','+Math.round(a[i*3+2]*500);if(idx[h]!=null)par[f(i)]=f(idx[h]);else idx[h]=i}
  for(let t=0;t<n;t+=3){par[f(t+1)]=f(t);par[f(t+2)]=f(t)}
  const grp={};for(let i=0;i<n;i++)(grp[f(i)]||(grp[f(i)]=[])).push([a[i*3],a[i*3+1],a[i*3+2]]);
  for(const g in grp){const V=grp[g];if(V.length<12||V.length>600)continue;// 箱・棒の大きさの塊だけ(大きな面の網は材ではない)
   let A=V[0],B=V[0],d=0;for(const v of V){const e=(v[0]-A[0])**2+(v[1]-A[1])**2+(v[2]-A[2])**2;if(e>d){d=e;B=v}}d=0;for(const v of V){const e=(v[0]-B[0])**2+(v[1]-B[1])**2+(v[2]-B[2])**2;if(e>d){d=e;A=v}}
   const len=Math.sqrt(d);if(len<LIMITS.minLen)continue;const u=[(B[0]-A[0])/len,(B[1]-A[1])/len,(B[2]-A[2])/len];let r=0;
   for(const v of V){const w=[v[0]-A[0],v[1]-A[1],v[2]-A[2]],s=w[0]*u[0]+w[1]*u[1]+w[2]*u[2],q=Math.hypot(w[0]-u[0]*s,w[1]-u[1]*s,w[2]-u[2]*s);if(q>r)r=q}
   out.push({mat,len,thick:Math.max(2*r,1e-3),u,a:A,b:B})}}
 return SEG[key]=out}
function aabb(it,geo){const P=geo(it.key),m=[1e9,1e9,1e9],M=[-1e9,-1e9,-1e9];let tri=0;
 for(const kk in P.g){const a=P.g[kk];tri+=a.length/9;for(let i=0;i<a.length;i+=3){const p=place(it,[a[i],a[i+1],a[i+2]]);for(let j=0;j<3;j++){if(p[j]<m[j])m[j]=p[j];if(p[j]>M[j])M[j]=p[j]}}}return{m,M,tri}}
const ov=(a,b,j,e)=>a.m[j]<=b.M[j]+e&&b.m[j]<=a.M[j]+e;
// 検査の本体。返り値: {res:[{k,lvl:'ng'|'warn'|'ok'|'info',msg,idx:[部品の番号(1から)]}], tris, pass}
export function checkHouse(L,geo,mats,rec=null,opts={}){const T=LIMITS,res=[],bx=L.map(it=>aabb(it,geo)),tris=bx.reduce((s,b)=>s+b.tri,0);
 const add=(k,lvl,msg,idx=[])=>res.push({k,lvl,msg,idx});
 // K1 浮き: 地面(土台の深さまで)に届くか、ほかの部品に触れているか
 // 12-14 ユーザーの写し(教会の尖り屋根が塔から離れて宙にある)で、部品どうしが触れ合っているだけの塊を見逃していたと分かった。
 // 地面に触れる部品から、触れ合う部品をたどって届くかで見る(届かない塊=浮き)。opts.floatOK=浮くのが作りの家(浮島)
 const reach=bx.map(b=>b.m[1]<=T.touch),q=[];reach.forEach((v,i)=>v&&q.push(i));
 while(q.length){const i=q.pop();bx.forEach((c,j)=>{if(!reach[j]&&[0,1,2].every(k=>ov(bx[i],c,k,T.touch))){reach[j]=true;q.push(j)}})}
 const fl=[],alone=[];bx.forEach((b,i)=>{if(reach[i])return;fl.push(i+1);if(!bx.some((c,j)=>j!==i&&[0,1,2].every(k=>ov(b,c,k,T.touch))))alone.push(i+1)});
 if(opts.floatOK&&fl.length)add('K1 浮き','info','地面につながらない部品 '+fl.length+'個(浮くのが作りの家)',fl);
 else fl.length?add('K1 浮き','ng',(alone.length?'どこにも触れていない部品 '+alone.length+'個':'')+(fl.length>alone.length?(alone.length?'・':'')+'地面につながらない部品の塊 '+(fl.length-alone.length)+'個':''),fl):add('K1 浮き','ok','浮いた部品なし(すべて地面につながる)');
 // K2 隙間: 1つの向きだけ 0.03〜0.5m 離れ、ほかの2つの向きは重なる組
 const gp=[];for(let i=0;i<bx.length;i++)for(let j=i+1;j<bx.length;j++){const a=bx[i],b=bx[j];if(L[i].gap||L[j].gap)continue;
  for(let k=0;k<3;k++){const o=[0,1,2].filter(x=>x!==k);if(!o.every(x=>ov(a,b,x,-.05)))continue;const g=Math.max(a.m[k]-b.M[k],b.m[k]-a.M[k]);if(g>T.touch&&g<T.gapMax&&!bx.some((c,q)=>q!==i&&q!==j&&[0,1,2].every(x=>ov(a,c,x,T.touch))&&[0,1,2].every(x=>ov(b,c,x,T.touch))))gp.push([i+1,j+1,g])}}
 gp.length?add('K2 隙間','warn','空きのある組 '+gp.length+'(例 '+gp.slice(0,4).map(g=>g[0]+'と'+g[1]+' '+g[2].toFixed(2)+'m').join('・')+')',[...new Set(gp.flatMap(g=>[g[0],g[1]]))]):add('K2 隙間','ok','空きなし');
 // K3 細長すぎ / K4 支え
 const sl=[],sw=[],tall=[];let brace=false;
 L.forEach((it,i)=>{for(const m of members(it.key,geo)){const w=WOOD.has(m.mat),s=STONE.has(m.mat);if(!w&&!s)continue;const r=m.len/m.thick,F=w?T.woodFail:T.stoneFail,W=w?T.woodWarn:T.stoneWarn;
  if(r>F)sl.push([i+1,m.len,m.thick,r]);else if(r>W)sw.push([i+1,m.len,m.thick,r]);
  const u=rotY(rotX(m.u,it.rx||0),it.ry||0),vert=Math.abs(u[1]);
  if(w&&vert>.94&&m.len>T.braceH)tall.push(i+1);if(w&&vert>.25&&vert<.94)brace=true}});
 const f3=a=>a[1].toFixed(1)+'m÷'+a[2].toFixed(2)+'m='+Math.round(a[3]);
 if(sl.length)add('K3 細長すぎ','ng','長さ÷太さが限度を超える材 '+sl.length+'本(例 '+sl.slice(0,3).map(f3).join('・')+')',[...new Set(sl.map(a=>a[0]))]);
 if(sw.length)add('K3 細長すぎ','warn','細長い材 '+sw.length+'本(例 '+sw.slice(0,3).map(f3).join('・')+')',[...new Set(sw.map(a=>a[0]))]);
 if(!sl.length&&!sw.length)add('K3 細長すぎ','ok','細長すぎる材なし');
 const tu=[...new Set(tall)];if(tu.length>=2&&!brace)add('K4 支え','ng','高さ'+T.braceH+'mを超える木の柱・杭が'+tu.length+'本あり、斜めの筋かいが無い',tu);
 else add('K4 支え','ok',tu.length>=2?'高い柱'+tu.length+'本・筋かいあり':'高い柱なし');
 // K5 格子(参考): 置く位置が半マスの倍数か・向きが90度刻みか。丸い家は外れて当然なので警告にしない
 const gr=L.map((it,i)=>{const on=v=>Math.abs(v/T.grid-Math.round(v/T.grid))<.02,r=(it.ry||0)/(Math.PI/2);return(on(it.x)&&on(it.z)&&Math.abs(r-Math.round(r))<.01)?0:i+1}).filter(Boolean);
 add('K5 格子','info',gr.length?'格子に乗らない置き方 '+gr.length+'個(丸い家などは外れて当然。参考)':'すべて格子に乗る',gr);
 // K6 材料キー
 const bad=new Set();L.forEach(it=>{for(const kk in geo(it.key).g){const k=kk.split('|')[0];if(!(k in mats))bad.add(k)}});
 const bc=[...bad].filter(k=>/^(col#|wall@|roof@)/.test(k)).length,bo=[...bad].filter(k=>!/^(col#|wall@|roof@)/.test(k));
 bad.size?add('K6 材料キー','ng',(bc?'材料キーでなく色で直に塗っている面 '+bc+'種(前の作り方の家。材料キーへの塗り替えは家の担当の仕事)':'')+(bo.length?(bc?'/':'')+'表に無いキー: '+bo.slice(0,8).join('・')+(bo.length>8?' ほか':''):'')):add('K6 材料キー','ok','すべて共通の表にある');
 // K7 id
 if(opts.dupIds&&opts.dupIds.length)add('K7 id','ng','重なる id: '+opts.dupIds.join('・'));else add('K7 id','ok','重なりなし');
 // K8 写真と常識(人の目の記録)
 const md=rec&&rec.model,ph=md&&md.photos&&md.photos.length,ck=md&&md.checked;
 const jd=opts.judge;ph&&ck?add('K8 写真と常識','ok','写真'+md.photos.length+'件・確かめた記録あり: '+ck):jd?add('K8 写真と常識',jd.v==='ng'?'ng':'ok','写真は無い。'+(jd.by||'Claude(感性)')+'の判定で'+(jd.v==='ng'?'不合格':'合格')+': '+jd.why):add('K8 写真と常識','ng','記録が無い(model.photos・model.checked)。公開しない');
 add('K9 三角形','info',Math.round(tris)+'(上限なし。測るだけ)');
 return{res,tris:Math.round(tris),pass:!res.some(r=>r.lvl==='ng')}}
