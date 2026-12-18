// castle_class.js — 城の建物のクラス(12-16・仕様 parts_spec.html 0-11 建物のクラス)。
// 家のクラス(house_build.js)と同じ口(id・name・cult・varies・make)を持つ。作業台は城を選んだ時(か部品タブを開いた時)にだけ、このファイルを読む。
// 中身(組み方)は前のまま: 城の部品で組む建物=castle_parts1.js・castle_parts2.js・castle_parts3.js・castle_parts4.js・castle_parts5.js・castle_parts6.js の組む決まり/城の生成の型=castle_gen2.js。
import {BuildingClass} from './house_build.js';
import {HOUSE_NAMES} from './fantasy_kit1.js';
import {toRecipe} from './recipe.js';
import {assembleCastle,CASTLE_BUILDINGS,castleCulture} from './castle_parts1.js';
import './castle_parts2.js';
import './castle_parts3.js';
import './castle_parts4.js';
import './castle_parts5.js';
import './castle_parts6.js';
import {CULTURES as CCUL,CULTURE_KEYS as CKEYS} from './castle_style.js';
import {generate as cGen,TYPES as CTYPES,makeTerrain} from './castle_gen2.js';
import {compare2,fantasyChecks} from './castle_test2.js';
export {CCUL,CKEYS,CTYPES};
const MODEL={arch:'中世の石の城(欧州の13世紀ごろの囲みの城を中心に)。言葉の説明(石落とし・張り出し小塔・木の張り出し・矢狭間・胸壁・門の建屋・天守・幕壁)を読んで形にした',photos:[],checked:null};
// ⑥ 城の部品で組む建物: 文化で胸壁の形・屋根・石の色が、種で段の数・矢狭間・頂の形などが変わる
class CastlePartClass extends BuildingClass{
 make(seed,o={}){const c=o.culture||'eu',A=assembleCastle(this.id,seed,c),cc=castleCulture(c);
  const rec=toRecipe(this.id,A.L,{name:this.name,culture:c,from:'城の部品(castle_parts1.js〜castle_parts6.js)を組む決まりで組んだ1つ(文化 '+CCUL[c].name+'・種'+seed+')',model:MODEL});
  rec.mats={...cc.mats};A.L.forEach((it,i)=>{const d={};for(const k in it.mat||{})if(it.mat[k]!==cc.mats[k])d[k]=it.mat[k];if(Object.keys(d).length)rec.parts[i].mat=d});// 12-17 部品ごとの材料の差し替え(水城の屋根の絵)も表に残す
  return{rec,src:'部品で組む城の建物(12-14)。部品はすべて段1(作業台の「部品」タブの「城の部品: …」)。文化で材料の色と胸壁・屋根の形、種で組み方が変わる'}}}
// ⑦ 城の生成の型(実在に学んだ型・異世界の型): 地形と城の設計を作り、城の画面(castle_view3d2.js)で見る。組み合わせ表ではなく、設計(D)と地形(T)を返す
class CastleGenClass extends BuildingClass{
 make(seed,o={}){const c=o.culture||'eu',T=makeTerrain(CTYPES[this.id].terrain,seed),D=cGen({type:this.id,seed,terrain:T,culture:c});return{D,T}}
 checks(D){const cr=compare2(this.id,D),fc=fantasyChecks(D);return{ref:cr.ref,rows:[...cr.rows.map(x=>({k:'手本との比べ: '+x.item,lvl:x.ok==null?'info':x.ok?'ok':'ng',msg:x.val+(x.ref!=null?'(手本 '+x.ref+')':'')})),...fc.map(x=>({k:'異世界の柱: '+x.item,lvl:x.ok==null?'info':x.ok?'ok':'ng',msg:String(x.val||'')}))]}}}
export const CASTLE_PARTS_CLASSES=CASTLE_BUILDINGS.map(id=>new CastlePartClass({id,m:'ckit',name:(HOUSE_NAMES[id]||[id])[0],cult:CKEYS}));
export const CASTLE_GEN_CLASSES=Object.keys(CTYPES).map(id=>new CastleGenClass({id,m:CTYPES[id].group,name:CTYPES[id].name,cult:CKEYS}));
export const CASTLE_CLS={};[...CASTLE_PARTS_CLASSES,...CASTLE_GEN_CLASSES].forEach(c=>CASTLE_CLS[c.id]=c);
