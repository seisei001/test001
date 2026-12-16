// kit_json.js — 外のAIが作って届いた部品(parts_in/)を、部品の表に足す(12-17・仕様 parts_spec.html 10章)。
// 届いた3Dのファイル(GLB・OBJ)は、mapstyle/tools/intake_part.mjs が「材料キーごとの三角形」の JSON に直して parts_in/ に置く。
// ここは parts_in/index.json に書かれた JSON を読み、1つずつ part() で登録するだけ。作業台と街は kits.js からこれを読む。
// 置き場が無い・壊れている時は何も足さない(作業台と街は止めない)。
import {part,Bag} from './fantasy_kit1.js';
const base=new URL('./parts_in/',import.meta.url);
async function getJSON(u){if(typeof fetch!=='function')return null;try{const r=await fetch(u);return r.ok?await r.json():null}catch(e){return null}}
export const JSON_KITS=[];
const idx=await getJSON(new URL('index.json',base));
for(const f of (idx&&idx.kits)||[]){
 const kit=await getJSON(new URL(f,base));if(!kit||!Array.isArray(kit.parts))continue;
 JSON_KITS.push({file:f,kit:kit.kit,by:kit.by||'',n:kit.parts.length});
 for(const p of kit.parts){if(!p.id||!p.tris)continue;
  part(p.id,p.name||p.id,(p.role||'')+(kit.by?'・作: '+kit.by:''),p.model||kit.kit||'届いた部品',B=>{for(const k in p.tris)(B.g[k]||(B.g[k]=[])).push(...p.tris[k])})}}
