// 動的メンバー部品コンテナ(12-17 ユーザー指示「動的メンバクラスにして何にでも使えるコンテナ」
// 「部品を作る何かが要求してきたら作って渡す仕組み」)。
//
// 考え方: 部品は固定の並びとして登録するだけではなく、要求(種類+条件+版)に応じて
// 中身が決まる「器」としても持てる。使う側(作業台・世界地図・街)は種類を意識せず、
// 置いて(placements)、説明を読み(describe)、署名で見分け(signature)、数を数える(triangles)。
// 保存するのは中身ではなく要求だけ(toJSON)。開くたびに同じ物を作り直す(決定的)。
//
// 使い方:
//   import {Part,registerPartKind,listPartKinds} from './part_container.js';
//   import './part_kinds.js';              // 作り手の登録(旗・家)。使う側はこれ1つ読む
//   const p=new Part({kind:'flag',culture:'jp',seed:42});  // 器だけ作る(中身はまだ作らない)
//   p.placements();   // [{key,x,y,z,ry,rx,mat}] 既存の collect/checkHouse にそのまま渡せる
//   p.describe(); p.signature(); p.triangles(); p.recipe(); p.validate();
//   JSON.stringify(p);                    // 要求だけ {"kind":"flag","culture":"jp","seed":42,"version":1}
//   Part.fromJSON(json);                  // 同じ物に戻る
// 入れ子: {kind:'group',children:[{request:{...},at:[x,y,z],ry:度},...]}
//
// 作り手の登録(新しい種類を足す人へ。詳しくは part_container.md):
//   registerPartKind('flag',{version:1,name:'旗',
//     conditions:{culture:{type:'string',required:true,enum:[...]},seed:{type:'integer',default:1}},
//     limits:{maxTriangles:600,maxMicros:1000},
//     make(req){ return {placements,describe,signature,triangles,recipe,model} }});
// 決まり: 同じ要求には必ず同じ物(決定的)。作り手を改良したら version を上げ、
// 古い版は残す(既存の国の旗・家が勝手に変わらないため)。対応しない版は黙って
// 新しい物を作らず、エラーで知らせる。条件は作る前に検証し、間違いは弾く。

const KINDS=new Map(); // 'kind@version' -> 作り手
const keyOf=(kind,version)=>kind+'@'+version;

export function registerPartKind(kind,def){
 if(!kind||typeof kind!=='string')throw new Error('種類(kind)が無い');
 if(!def||typeof def.make!=='function')throw new Error(kind+': make(要求→中身)が無い');
 const version=def.version==null?1:def.version;
 if(!Number.isInteger(version)||version<1)throw new Error(kind+': 版は1以上の整数');
 const k=keyOf(kind,version);
 if(KINDS.has(k))throw new Error('作り手が重なっている: '+k+'(改良は版を上げて、古い版は残す)');
 KINDS.set(k,{kind,version,name:def.name||kind,conditions:def.conditions||{},
  limits:def.limits||{},make:def.make,note:def.note||null});
 return k;
}
export function listPartKinds(){
 return [...KINDS.values()].map(d=>({kind:d.kind,version:d.version,name:d.name,
  conditions:Object.fromEntries(Object.entries(d.conditions).map(([n,s])=>
   [n,{type:s.type,required:!!s.required,default:s.default,enum:s.enum,note:s.note}])),
  limits:d.limits,note:d.note}));
}
function providerFor(kind,version){
 if(version!=null){
  const d=KINDS.get(keyOf(kind,version));
  if(!d){const vs=[...KINDS.values()].filter(x=>x.kind===kind).map(x=>x.version);
   throw new Error(vs.length?kind+' の版 '+version+' は無い(ある版: '+vs.join('・')+'。古い要求は、その版の作り手を残して再現する)'
    :'種類が無い: '+kind+'(登録済み: '+[...new Set([...KINDS.values()].map(x=>x.kind))].join('・')+'。part_kinds.js を読んだか確かめる)')}
  return d}
 let best=null;
 for(const d of KINDS.values())if(d.kind===kind&&(!best||d.version>best.version))best=d;
 if(!best)throw new Error('種類が無い: '+kind+'(登録済み: '+[...new Set([...KINDS.values()].map(x=>x.kind))].join('・')+'。part_kinds.js を読んだか確かめる)');
 return best;
}
// 条件の検証と既定値。間違いは作る前に弾く(理由を全部並べる)。
function checkConditions(def,req){
 const out={},errs=[];
 for(const name in req)if(name!=='kind'&&name!=='version'&&!(name in def.conditions))
  errs.push('知らない条件: '+name);
 for(const [name,s] of Object.entries(def.conditions)){
  let v=req[name];
  if(v==null){if(s.default!==undefined)v=typeof s.default==='function'?s.default():s.default;
   else if(s.required){errs.push(name+' が要る');continue}else continue}
  if(s.type==='string'&&typeof v!=='string')errs.push(name+' は文字列');
  else if(s.type==='integer'&&!Number.isInteger(v))errs.push(name+' は整数');
  else if(s.type==='number'&&(typeof v!=='number'||!isFinite(v)))errs.push(name+' は数');
  else if(s.type==='boolean'&&typeof v!=='boolean')errs.push(name+' は真偽');
  else if(s.type==='array'&&!Array.isArray(v))errs.push(name+' は並び');
  else if(s.type==='object'&&(typeof v!=='object'||Array.isArray(v)))errs.push(name+' は物');
  if(s.enum&&!s.enum.includes(v))errs.push(name+' は '+s.enum.join('・')+' のどれか(来た値: '+v+')');
  if(s.min!=null&&v<s.min)errs.push(name+' は '+s.min+' 以上');
  if(s.max!=null&&v>s.max)errs.push(name+' は '+s.max+' 以下');
  if(s.check){const e=s.check(v);if(e)errs.push(name+': '+e)}
  out[name]=v}
 if(errs.length)throw new Error(def.kind+' の条件が違う: '+errs.join(' / '));
 return out;
}
const rotYp=(x,z,a)=>{const c=Math.cos(a),s=Math.sin(a);return[x*c+z*s,-x*s+z*c]};

export class Part{
 // 器だけ作る。中身は必要になるまで作らない(遅延)。条件の検証だけ先にする。
 constructor(request){
  if(!request||typeof request!=='object')throw new Error('要求が無い({kind,...条件,version})');
  this._def=providerFor(request.kind,request.version);
  this.kind=this._def.kind;this.version=this._def.version;
  this.conditions=checkConditions(this._def,request);
  this.request={kind:this.kind,...this.conditions,version:this.version};
  this._made=null;this.makeMicros=null;
 }
 get made(){return !!this._made}
 _make(){
  if(this._made)return this._made;
  const t0=performance.now();
  const m=this._def.make({...this.conditions});
  this.makeMicros=(performance.now()-t0)*1000;
  if(!m||!Array.isArray(m.placements))throw new Error(this.kind+': 作り手が placements を返さなかった');
  if(this._def.limits.maxTriangles!=null&&m.triangles!=null&&m.triangles>this._def.limits.maxTriangles)
   throw new Error(this.kind+': 三角形 '+m.triangles+' が上限 '+this._def.limits.maxTriangles+' を超えた');
  return this._made=m;
 }
 placements(){return this._make().placements.map(it=>({...it}))}
 describe(){const m=this._make();return m.describe||(this._def.name+'('+JSON.stringify(this.conditions)+')')}
 signature(){const m=this._make();
  return m.signature||(this.kind+'@'+this.version+'|'+JSON.stringify(this.conditions))}
 triangles(){const m=this._make();return m.triangles!=null?m.triangles:null}
 name(){const m=this._make();return m.name||this._def.name}
 // 組み合わせ表(JSON)の形。作り手が recipe を返せばそれを、無ければ placements から作る。
 recipe(){
  const m=this._make();
  if(m.recipe)return m.recipe;
  const D=Math.PI/180,r3=v=>Math.round(v*1000)/1000;
  return{id:this.kind+'_'+this.signature().replace(/[^A-Za-z0-9]+/g,'_').slice(0,40),
   name:this.name(),culture:this.conditions.culture||null,
   from:'動的部品 '+this.kind+' 版'+this.version+'(要求: '+JSON.stringify(this.request)+')',
   model:m.model||{arch:null,photos:[],checked:null},mats:{},
   parts:m.placements.map(it=>{const o={p:it.key,at:[r3(it.x),r3(it.y),r3(it.z)]};
    if(it.ry)o.ry=r3(it.ry/D);if(it.rx)o.rx=r3(it.rx/D);if(it.mat)o.mat=it.mat;return o})};
 }
 // 検査: 条件・生成・上限。K1〜K9 は geo/mats を渡した時だけ(parts_check.js の checkHouse)。
 validate(opts={}){
  const res=[];let m;
  try{m=this._make()}catch(e){return{pass:false,res:[{k:'生成',lvl:'ng',msg:e.message}],tris:null}}
  res.push({k:'条件',lvl:'ok',msg:'条件は作り手の決まりに合う'});
  const lim=this._def.limits;
  if(lim.maxTriangles!=null)res.push(m.triangles==null
   ?{k:'三角形の上限',lvl:'warn',msg:'作り手が三角形の数を返さないので確かめられない'}
   :{k:'三角形の上限',lvl:m.triangles<=lim.maxTriangles?'ok':'ng',
     msg:m.triangles+' / 上限 '+lim.maxTriangles});
  if(lim.maxMicros!=null)res.push({k:'作る速さ',lvl:this.makeMicros<=lim.maxMicros?'ok':'warn',
   msg:'約'+Math.round(this.makeMicros)+'マイクロ秒 / 目安 '+lim.maxMicros});
  let tris=m.triangles!=null?m.triangles:null;
  if(opts.geo&&opts.mats&&opts.checkHouse){
   const c=opts.checkHouse(this.placements(),opts.geo,opts.mats,this.recipe(),opts.checkOpts||{});
   res.push(...c.res);tris=c.tris}
  return{pass:!res.some(r=>r.lvl==='ng'),res,tris,makeMicros:this.makeMicros};
 }
 // 保存は要求だけ。中身は保存しない。
 toJSON(){return{...this.request}}
 static fromJSON(json){return new Part(typeof json==='string'?JSON.parse(json):json)}
 // 同じ要求かどうか(中身を作らずに比べられる)
 sameRequest(other){return JSON.stringify(this.request)===JSON.stringify(other.request||other)}
}

// 入れ子: 器の中に器。子は要求+置き場所(at:[x,y,z],ry:度)で並べる。
// 例: 家の上に旗 {kind:'group',children:[{request:{kind:'house',id:'f_yurt',seed:3}},
//      {request:{kind:'flag',culture:'jp',seed:42},at:[3.5,0,0],ry:30}]}
registerPartKind('group',{version:1,name:'組み合わせ(入れ子)',
 conditions:{children:{type:'array',required:true,
  check:v=>v.length&&v.every(c=>c&&c.request&&c.request.kind)?null:'子は {request:{kind,...},at:[x,y,z],ry:度} の並び'}},
 note:'器の中に器を入れる共通の形。家+旗、城+旗、街の区画など。',
 make(req){
  const placements=[],descs=[],sigs=[],photos=[],checks=[];let tris=0,trisKnown=true;
  for(const c of req.children){
   const child=new Part(c.request),[ax,ay,az]=c.at||[0,0,0],ry=(c.ry||0)*Math.PI/180;
   for(const it of child.placements()){
    const[x,z]=rotYp(it.x,it.z,ry);
    placements.push({...it,x:x+ax,y:it.y+ay,z:z+az,ry:(it.ry||0)+ry})}
   descs.push(child.describe());sigs.push(child.signature()+'@'+(c.at||[0,0,0]).join(',')+'/'+(c.ry||0));
   const cm=child.recipe().model||{};photos.push(...(cm.photos||[]));if(cm.checked)checks.push(cm.checked);
   const t=child.triangles();if(t==null)trisKnown=false;else tris+=t}
  return{placements,describe:descs.join(' + '),signature:'group|'+sigs.join('|'),
   triangles:trisKnown?tris:null,name:'組み合わせ',
   model:{arch:'器の入れ子',photos,checked:checks.length?checks.join(' / '):null}}}});
