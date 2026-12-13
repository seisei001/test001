// 家の組み合わせ表(レシピ)の読み書き(12-14・項目 m-unity。仕様 parts_spec.html 0-2)。three は使わない。
// 決定(items.json m-partspec 12-14 02:17 ユーザー): 家1軒はコードで書かず「部品の組み合わせ表(データ)」にする。今ある組む決まりは、組み合わせ表を作る道具として残す。
// 形: {id,name,culture,model:{arch,photos,checked},mats:{元のキー:差し替えるキー},parts:[{p:部品id か [選び],at:[x,y,z],ry:度,rx:度,mat:{..},name,gap}]}
const D=Math.PI/180,r3=v=>Math.round(v*1000)/1000;
// 組む決まりで組んだ1軒(assemble の L)を組み合わせ表にする(書き出し)
export function toRecipe(id,L,info={}){return{id,name:info.name||id,culture:info.culture||null,from:info.from||null,
 model:info.model||{arch:null,photos:[],checked:null},mats:{},
 parts:L.map(it=>{const o={p:it.key,at:[r3(it.x),r3(it.y),r3(it.z)]};if(it.ry)o.ry=r3(it.ry/D);if(it.rx)o.rx=r3(it.rx/D);return o})}}
// 組み合わせ表から、置いた部品の並び(L)を作る。pick={番号:選んだ順}、選びが無い所は種で選ぶ
export function fromRecipe(rec,seed=1,pick={}){let s=(seed*2654435761)>>>0;const r=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
 return rec.parts.map((q,i)=>{let key=q.p;if(Array.isArray(key))key=key[pick[i]!=null?pick[i]%key.length:Math.floor(r()*key.length)];
  return{key,x:q.at[0],y:q.at[1],z:q.at[2],ry:(q.ry||0)*D,rx:(q.rx||0)*D,mat:Object.assign({},rec.mats||{},q.mat||{}),gap:!!q.gap,name:q.name||null}})}
// 組み合わせ表の選び(部品が2つ以上並ぶ所)の一覧
export const choicesOf=rec=>rec.parts.map((q,i)=>Array.isArray(q.p)?{i,name:q.name||('選び'+(i+1)),opts:q.p}:null).filter(Boolean);
