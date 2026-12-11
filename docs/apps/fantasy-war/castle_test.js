// 城を自動で組む: 試験(工程6)。設計図から数を測り、手本の城と比べる。3Dの道具を使わない。
import {generate,TYPES,area,perimeter,obb,centroid} from './castle_gen.js';

// 手本の城の値(資料にあったものと、資料の値から計算したものだけ。無い値は null)
export const REF={
 summit:{name:'ホーエンザルツブルク城',wards:null,steps:null,spacing:null,size:{len:250,wid:150},src:'英語版Wikipedia: 長さ250m・幅150m'},
 spur:{name:'クリーブシュタイン城',wards:1,steps:null,spacing:null,size:null,src:'ドイツ語版Wikipedia: 楕円の囲いが1つ・首の堀'},
 water:{name:'ボディアム城',wards:1,steps:1,spacing:null,size:{moat:[155,115]},src:'英語版Wikipedia・Gatehouse Gazetteer: 四角い囲み1つ・北の正門が近づく道に向く・堀155×115m'},
 town:{name:'コンウィの町の城壁',wards:2,steps:null,spacing:1300/24,size:{area:100000},src:'英語版Wikipedia: 長さ1.3km・塔21と門3・10ヘクタール。城は内と外の郭の2つ'}};

const within=(v,ref,tol=.2)=>Math.abs(v-ref)<=ref*tol;
const fmt=v=>typeof v==='number'?(Math.abs(v)>=1000?Math.round(v).toLocaleString('ja-JP'):Math.round(v*10)/10):v;
// 高さの段: 床の高さを低い順に並べ、2m以上離れるごとに1段と数える
export function steps(D){const f=D.wards.map(w=>w.floor).sort((a,b)=>a-b);let n=f.length?1:0;for(let i=1;i<f.length;i++)if(f[i]-f[i-1]>=2)n++;return n}
// 塔の間隔: 1つの囲いで、周りの順にとなり合う塔と門の距離の平均
export function spacing(D,enc){const it=D.towers.filter(t=>t.enc===enc).concat(D.gates.filter(g=>g.enc===enc)).sort((a,b)=>a.s-b.s);
 if(it.length<2)return null;let L=0;for(let i=0;i<it.length;i++){const a=it[i].pos,b=it[(i+1)%it.length].pos;L+=Math.hypot(b[0]-a[0],b[1]-a[1])}return L/it.length}
export function outerEnc(D){if(D.arrangement==='town')return'town';const w=D.wards.find(w=>w.ring===0);return w?w.id:'k0'}
export function measure(D){const enc=outerEnc(D),mg=D.gates.find(g=>g.kind==='main');
 const c=D.arrangement==='town'?centroid(D.town.poly):D.center;
 const ga=mg?Math.abs(((Math.atan2(mg.pos[1]-c[1],mg.pos[0]-c[0])-D.attack)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI)*180/Math.PI:null;
 const outerPoly=D.arrangement==='town'?D.town.poly:(D.wards.find(w=>w.ring===0)||D.wards[0]).poly;
 const moat=D.works.find(w=>w.kind==='moat');
 return{wards:D.wards.length,steps:steps(D),gateAngle:ga,spacing:spacing(D,enc),area:area(outerPoly),box:obb(outerPoly),moatBox:moat?obb(moat.outer):null,perimeter:perimeter(outerPoly),towers:D.towers.length,gates:D.gates.length}}

// 手本と比べる表(1行に1項目)
export function compare(type,D){const r=REF[type],m=measure(D),rows=[];
 const row=(item,val,ref,ok,how)=>rows.push({item,val,ref,ok,how});
 row('郭の数',m.wards,r.wards,r.wards==null?null:m.wards===r.wards,'手本と同じ');
 row('高さの段の数',m.steps,r.steps,r.steps==null?null:m.steps===r.steps,'手本と同じ');
 row('正門の位置(攻め手の向きとの差)',fmt(m.gateAngle)+'度','60度以内',m.gateAngle!=null&&m.gateAngle<=60,'範囲の中');
 row('塔の間隔',m.spacing==null?'-':fmt(m.spacing)+'m',r.spacing==null?null:fmt(r.spacing)+'m',r.spacing==null||m.spacing==null?null:within(m.spacing,r.spacing),'差2割以内');
 if(r.size&&r.size.len)row('囲む広さ(外接する長方形の長さ×幅)',fmt(m.box.len)+'×'+fmt(m.box.wid)+'m',r.size.len+'×'+r.size.wid+'m',within(m.box.len,r.size.len)&&within(m.box.wid,r.size.wid),'長さも幅も差2割以内');
 else if(r.size&&r.size.moat)row('囲む広さ(堀の外形)',fmt(m.moatBox.len)+'×'+fmt(m.moatBox.wid)+'m',r.size.moat.join('×')+'m',within(m.moatBox.len,r.size.moat[0])&&within(m.moatBox.wid,r.size.moat[1]),'長さも幅も差2割以内');
 else if(r.size&&r.size.area)row('囲む広さ(町の囲いの面積)',fmt(m.area/10000)+'ha',r.size.area/10000+'ha',within(m.area,r.size.area),'差2割以内');
 else row('囲む広さ',fmt(m.area)+'㎡',null,null,'差2割以内');
 return{type,name:TYPES[type].name,ref:r.name,src:r.src,rows,m}}

// 決まりそのものの試験
export function ruleTests(types=Object.keys(TYPES)){const out=[];
 for(const t of types){const a=JSON.stringify(generate({type:t,seed:7})),b=JSON.stringify(generate({type:t,seed:7}));out.push({item:TYPES[t].name+': 同じ種で2回作って同じ設計図',ok:a===b,val:a===b?'同じ':'違う'})}
 for(const t of['summit','spur','water']){const v=['small','mid','large'].map(sc=>{const D=generate({type:t,scale:sc,seed:7}),m=measure(D);return{w:m.wards,p:perimeter((D.wards.find(w=>w.ring===0)||D.wards[0]).poly)}});
  const ok=v[1].w>=v[0].w&&v[2].w>=v[1].w&&(v[2].w>v[0].w||v[2].p>v[0].p);out.push({item:TYPES[t].name+': 規模を上げると郭の数か囲いの長さが増える',ok,val:v.map(x=>'郭'+x.w+'・'+Math.round(x.p)+'m').join(' → ')})}
 const arr=Object.keys(TYPES).map(t=>generate({type:t,seed:7}).arrangement);out.push({item:'立地を替えると郭の並べ方が替わる',ok:new Set(arr).size===arr.length,val:arr.map((a,i)=>TYPES[Object.keys(TYPES)[i]].site+'→'+TYPES[Object.keys(TYPES)[i]].arrName).join('・')});
 for(const t of types){const a=generate({type:t,seed:7}),b=generate({type:t,seed:8}),sa=JSON.stringify([a.towers.map(x=>x.pos),a.gates.map(x=>x.pos)]),sb=JSON.stringify([b.towers.map(x=>x.pos),b.gates.map(x=>x.pos)]);out.push({item:TYPES[t].name+': 種を替えると塔か門の位置が変わる',ok:sa!==sb,val:sa!==sb?'変わる':'同じ'})}
 return out}

// 種を何通りも替えて、合格の割合を出す
export function sweep(type,seeds=20){const rows={};for(let s=1;s<=seeds;s++){const c=compare(type,generate({type,seed:s}));for(const r of c.rows){const k=r.item;rows[k]=rows[k]||{item:k,pass:0,n:0};if(r.ok!=null){rows[k].n++;if(r.ok)rows[k].pass++}}}return Object.values(rows)}
