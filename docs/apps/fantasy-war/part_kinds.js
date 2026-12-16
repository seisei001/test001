// 動的部品の作り手の登録(12-17)。使う側は part_container.js とこれを読む。
// 新しい種類を足す時は、ここに registerPartKind を1つ足す(設計は part_container.md)。
// 既存のクラス(家 house_build.js・城 castle_class.js・街 townpart_class.js)は
// それぞれの担当の持ち分なので、ここでは包める物だけ包み、他は依頼として文書に書く。
import {registerPartKind} from './part_container.js';
import {Flag,FLAG_CULTURES} from './flag_parts.js';
import {assemble,RULE_IDS,HOUSE_NAMES,partBag} from './fantasy_kit1.js';

const trisOf=L=>L.reduce((a,it)=>a+partBag(it.key).tris(),0);

// 旗(第1の作り手)。文化と種から一瞬で作る。意匠は flag_parts.js の文法。
registerPartKind('flag',{version:1,name:'旗',
 conditions:{
  culture:{type:'string',required:true,enum:FLAG_CULTURES,note:'文化コード(parts_common.js の CULTURES)'},
  seed:{type:'integer',default:1,note:'同じ種なら同じ旗。国の番号などから決める'}},
 limits:{maxTriangles:900,maxMicros:1000}, // 実測: 22文化×種2000で最大856三角形
 note:'世界地図の一番上の層に置く国の旗。原点は竿の根元、布は +X、表は +Z。',
 make(req){
  const f=new Flag(req.culture,req.seed),placements=f.placements();
  return{placements,describe:f.describe(),signature:'flag|'+f.signature(),
   triangles:trisOf(placements),name:f.name,recipe:f.recipe(),
   model:f.recipe().model}}});

// 家(組む決まりで組む家)。既存の assemble(id,seed) を包んだ物で、
// 「旗以外にも同じ器が使える」ことの実証と、街・地図からの注文口。
// 組み合わせ表の家(recipes/*.json)は読み込みが非同期なので、ここでは包まない
// (包むなら表を先に読み込んで渡す形が要る。part_container.md の依頼)。
registerPartKind('house',{version:1,name:'家(組む決まり)',
 conditions:{
  id:{type:'string',required:true,check:v=>RULE_IDS.includes(v)?null:'組む決まりが無い: '+v+'(kits.js を先に読むと town_kit の家も増える)',
   note:'組む決まりのある家の id(RULE_IDS。kits.js を先に読んだ分だけ増える)'},
  seed:{type:'integer',default:1,note:'同じ種なら同じ家'}},
 limits:{maxTriangles:20000,maxMicros:50000},
 note:'原点は地面の真ん中、表は +Z(家の部品の決まり)。',
 make(req){
  const o=assemble(req.id,req.seed),placements=o.L;
  const nm=HOUSE_NAMES[req.id];
  return{placements,describe:(nm?nm[0]:req.id)+' #'+req.seed,
   signature:'house|'+req.id+'|'+req.seed,triangles:trisOf(placements),
   name:nm?nm[0]:req.id}}});
