// 城を自動で組む(第2段): 試験。設計図から数を測り、手本の城と比べる。3Dの道具は使わない。
// 手本の値は、第1段の4つは資料で確かめた値。第2段の16は、12-12 に資料で確かめて出典を書いた(塔の家だけは型一般で単一の手本が無く「記憶・要確認」のまま)。
import {generate,TYPES,REAL,FANTASY} from './castle_gen2.js';
import {area,perimeter,obb} from './castle_gen.js';
import {REF as REF1,measure as measure1,compare as compare1} from './castle_test.js';

const MEM='記憶・要確認';
// 立地(島・火口・塔1本・地形に沿う町)で大きさが決まる型。規模を替えても大きさを変えない
export const FIXED=['island','mage','town','demon'];
// 手本(実在の城は形の考え方だけを学ぶ。名前・形を写すものではない)
// out: 測る囲い('wards'=郭だけ / 'town'=町の囲い / 'all'=郭と町を合わせた外形)
export const REF2={
 towerhouse:{name:'塔の家(スコットランド・アイルランドの小領主の型)',src:MEM+'(型一般で単一の手本が無い)',out:'wards',wards:1,towers:null,gates:1},
 edw:{name:'コンウィ城',src:'資料 12-12: 塔8・内と外の郭の2つ https://timelessplaces.app/en/castles-gwynedd',out:'wards',wards:2,towers:8},
 nor:{name:'ロンドン塔の白い塔の型(大きな四角い天守と囲い)',src:'資料 12-12: 白い塔は天守(1078-1100) https://collectioner.art/en/journal/oldest-and-biggest-castles-in-the-world',out:'wards',wards:1,keep:true},
 con:{name:'ボーマリス城',src:'資料 12-12: 同心円の囲い(内と外の2重) https://discovernorthwales.com/best-anglesey-castles/',out:'wards',wards:2},
 ridge:{name:'ブルクハウゼン城',src:'資料 12-12: 長さ1051m・郭6つ https://www.munich.travel/en/pois/lakes-mountains/burghausen',out:'wards',wards:6,len:1051},
 hirayama:{name:'姫路城',src:'資料 12-12: 大天守は外観5重(内部6階+地階) https://en.wikipedia.org/wiki/Himeji_Castle',out:'wards',tenshuFloors:5},
 monastery:{name:'マルボルク城',src:'資料 12-12: 高い城・中の城・低い城の3つ https://www.thepolandguide.com/history/malbork-castle/',out:'wards',wards:3},
 island:{name:'トラカイ島城',src:'資料 12-12: ガルヴェ湖の島・木の橋 https://en.wikipedia.org/wiki/Trakai_Island_Castle',out:'wards',bridge:true},
 palace:{name:'アルハンブラ',src:'資料 12-12: 台地は長さ約740m・幅約205m、城塞・宮殿・住区の3つ https://Madainproject.com/architecture_of_the_alhambra',out:'all',len:740,wid:205,parts:3},
 citadel:{name:'アレッポ城',src:'資料 12-12: 丘・石張りの斜面(グラシ)・深さ22mの堀 https://islamicart.museumwnf.org/database_item.php?id=monument;ISL;sy;Mon01;1;en',out:'wards',glacis:true,moat:true},
 towncastle:{name:'ジャイサルメール城',src:'資料 12-12: 長さ約460m・幅約230m・稜堡99 https://www.rajasthantourplanner.com/Monuments-Citywise/Jaisalmer-Fort.html',out:'all',len:460,wid:230},
 longwall:{name:'南漢山城',src:'資料 12-12: 尾根を一周する壁・大きな門4つ https://www.heritage.world/sites/namhansanseong/',out:'town',mainGates:4},
 grid:{name:'西安の城壁',src:'資料 12-12: 周り13.74km・主門4つ・張り出しの間隔120m https://en.wikipedia.org/wiki/City_wall_of_Xi%27an',out:'town',perimeter:13740,mainGates:4,spacing:120},
 hwaseong:{name:'水原華城',src:'資料 12-12: 周り5.74km・大きな門4つ・水門2つ https://en.wikipedia.org/wiki/Hwaseong_Fortress',out:'town',perimeter:5740,mainGates:4,waterGates:2},
 bam:{name:'アルゲ・バム',src:'資料 12-12: 広さ約18ha(180,000平方m)・町と岩の上の城塞 https://en.wikipedia.org/wiki/Bam_Citadel',out:'town',area:180000},
 star:{name:'パルマノーヴァ',src:'資料 12-12: 九角形・稜堡9・門3つ https://www.heritagedaily.com/2022/03/the-palmanova-star-fort/143256',out:'town',bastions:9,gates:3}};

const within=(v,ref,tol=.2)=>Math.abs(v-ref)<=ref*tol;
const fmt=v=>typeof v==='number'?(Math.abs(v)>=1000?Math.round(v).toLocaleString('ja-JP'):Math.round(v*10)/10):v;
function outline(D,how){const P=[];if(how!=='town')for(const w of D.wards)P.push(...w.poly);if((how==='town'||how==='all')&&D.town)P.push(...D.town.poly);if(!P.length)for(const w of D.walls)P.push(w.a);return P}
function hull(P){const p=[...P].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
 for(const q of p){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}for(const q of p.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}return lo.slice(0,-1).concat(up.slice(0,-1))}
export function measure2(D,how){const H=hull(outline(D,how)),poly=how==='town'&&D.town?D.town.poly:H,b=obb(H);
 const mainG=D.gates.filter(g=>['main','town'].includes(g.kind)).length,walls=D.walls.filter(w=>w.enc===(how==='town'?'town':w.enc));
 const enc=how==='town'?'town':(D.wards.find(w=>w.ring===0)||D.wards[0]||{}).id,ring=D.towers.filter(t=>t.enc===enc).length+D.gates.filter(g=>g.enc===enc).length;
 const per=perimeter(poly);
 return{wards:D.wards.length,towers:D.towers.length,gates:D.gates.length,mainGates:mainG,waterGates:D.gates.filter(g=>g.kind==='water').length,len:b.len,wid:b.wid,area:area(poly),perimeter:per,spacing:ring>1?per/ring:null,
  keep:D.buildings.some(x=>x.kind==='keep'),tenshu:Math.max(0,...D.buildings.filter(x=>x.kind==='tenshu').map(x=>x.floors||0)),bridge:D.links.some(l=>/bridge/.test(l.kind)),
  glacis:D.works.some(w=>w.kind==='glacis'),moat:D.works.some(w=>w.kind==='moat'),bastions:D.town&&D.town.bastions?D.town.bastions.length:0,walls:walls.length}}

// 手本と比べる表
export function compare2(type,D){if(REF1[type])return compare1(type,D);const r=REF2[type];if(!r)return{type,name:TYPES[type].name,ref:'(異世界の城は手本なし)',src:'—',rows:[]};
 const m=measure2(D,r.out),rows=[],row=(item,val,ref,ok,how)=>rows.push({item,val,ref,ok,how});
 if(r.wards!=null)row('郭の数',m.wards,r.wards,m.wards===r.wards,'手本と同じ');
 if(r.parts!=null)row('大きな部分の数(郭と町)',m.wards+(D.town?1:0),r.parts,m.wards+(D.town?1:0)>=r.parts,'手本以上');
 if(r.towers!=null)row('塔の数',m.towers,r.towers,within(m.towers,r.towers,.25),'差2割5分以内');
 if(r.len!=null)row('長さ(外形を囲む長方形)',fmt(m.len)+'m',r.len+'m',within(m.len,r.len),'差2割以内');
 if(r.wid!=null)row('幅(外形を囲む長方形)',fmt(m.wid)+'m',r.wid+'m',within(m.wid,r.wid),'差2割以内');
 if(r.perimeter!=null)row('囲いの周りの長さ',fmt(m.perimeter)+'m',fmt(r.perimeter)+'m',within(m.perimeter,r.perimeter),'差2割以内');
 if(r.area!=null)row('囲いの中の広さ',fmt(m.area/1e4)+'ha',r.area/1e4+'ha',within(m.area,r.area),'差2割以内');
 if(r.spacing!=null)row('塔・張り出しの間隔',m.spacing==null?'-':fmt(m.spacing)+'m',r.spacing+'m',m.spacing!=null&&within(m.spacing,r.spacing),'差2割以内');
 if(r.mainGates!=null)row('大きな門の数',m.mainGates,r.mainGates,m.mainGates===r.mainGates,'手本と同じ');
 if(r.waterGates!=null)row('水門の数',m.waterGates,r.waterGates,m.waterGates===r.waterGates,'手本と同じ');
 if(r.gates!=null)row('門の数',m.gates,r.gates,m.gates===r.gates,'手本と同じ');
 if(r.bastions!=null)row('稜堡の数',m.bastions,r.bastions,m.bastions===r.bastions,'手本と同じ');
 if(r.keep)row('大きな四角い天守',m.keep?'ある':'ない','ある',m.keep,'ある');
 if(r.tenshuFloors)row('天守の階',m.tenshu,r.tenshuFloors+'以上',m.tenshu>=r.tenshuFloors,'手本以上');
 if(r.bridge)row('島へ渡る橋',m.bridge?'ある':'ない','ある',m.bridge,'ある');
 if(r.glacis)row('石張りの斜面',m.glacis?'ある':'ない','ある',m.glacis,'ある');
 if(r.moat)row('堀',m.moat?'ある':'ない','ある',m.moat,'ある');
 return{type,name:TYPES[type].name,ref:r.name,src:r.src,rows,m}}

// 種を何通りも替えて、合格の数を出す
export function sweep2(type,seeds=20){const rows={};for(let s=1;s<=seeds;s++){const c=compare2(type,generate({type,seed:s}));for(const r of c.rows){const k=r.item;rows[k]=rows[k]||{item:k,pass:0,n:0};if(r.ok!=null){rows[k].n++;if(r.ok)rows[k].pass++}}}return Object.values(rows)}

// 異世界の城の決め(柱ごとに、それらしい部品が出ているか)
export function fantasyChecks(D){const f=k=>D.features.filter(x=>x.kind===k).length,on=D.modsOn||[],out=[];
 if(on.includes('float'))out.push({item:'浮島: 城が地面から浮いている',ok:D.lift>0||D.wards.some(w=>w.air),val:'持ち上げ '+Math.round(D.lift||0)+'m・空の郭 '+D.wards.filter(w=>w.air).length});
 if(on.includes('float'))out.push({item:'浮島: 島の岩の下側がある',ok:f('island')>0,val:'島 '+f('island')});
 if(on.includes('tree'))out.push({item:'巨木: 幹と、幹を回る階段と、枝の床がある',ok:f('trunk')>0&&f('spiral')>0&&D.wards.some(w=>w.deck),val:'幹 '+f('trunk')+'・螺旋 '+f('spiral')+'・床 '+D.wards.filter(w=>w.deck).length});
 if(on.includes('creature'))out.push({item:'異生物: 門と塔の上に像がある',ok:f('creature')>=3,val:'像 '+f('creature')});
 if(on.includes('deform'))out.push({item:'異形: 形をゆがめる決めがある',ok:!!(D.mods&&D.mods.deform),val:D.mods&&D.mods.deform?D.mods.deform.kind:'なし'});
 if(on.includes('ruin'))out.push({item:'廃墟: 崩れた壁と壊れた塔と木',ok:D.walls.some(w=>w.gone)&&D.towers.some(t=>t.broken)&&f('tree')>0,val:'消えた壁 '+D.walls.filter(w=>w.gone).length+'・壊れた塔 '+D.towers.filter(t=>t.broken).length+'・木 '+f('tree')});
 if(on.includes('waterfall'))out.push({item:'滝がある',ok:f('waterfall')>0,val:'滝 '+f('waterfall')});
 if(on.includes('dome'))out.push({item:'結界の丸屋根がある',ok:f('dome')>0,val:'結界 '+f('dome')});
 if(on.includes('lava'))out.push({item:'溶岩の堀がある',ok:D.works.some(w=>w.kind==='moat'&&w.lava),val:D.works.some(w=>w.kind==='moat'&&w.lava)?'ある':'ない'});
 return out}

// 決まりそのものの試験(重いので、ページでは押したときだけ回す)
export function ruleTests2(types=Object.keys(TYPES)){const out=[],J=x=>JSON.stringify(x);
 for(const t of types){const a=J(generate({type:t,seed:7})),b=J(generate({type:t,seed:7}));out.push({item:TYPES[t].name+': 同じ種で2回作って同じ設計図',ok:a===b,val:a===b?'同じ':'違う'})}
 for(const t of types){const a=generate({type:t,seed:7}),b=generate({type:t,seed:8}),sa=J([a.towers.map(x=>x.pos),a.gates.map(x=>x.pos),a.walls.length]),sb=J([b.towers.map(x=>x.pos),b.gates.map(x=>x.pos),b.walls.length]);out.push({item:TYPES[t].name+': 種を替えると塔か門の位置が変わる',ok:sa!==sb,val:sa!==sb?'変わる':'同じ'})}
 for(const t of types){const sc=['small','mid','large'].map(s=>generate({type:t,scale:s,seed:7})),sz=sc.map(D=>{let L=0;for(const w of D.walls)L+=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);return L});
  if(FIXED.includes(t)){out.push({item:TYPES[t].name+': 立地で大きさが決まる型なので、規模を替えても同じ大きさ',ok:Math.abs(sz[2]-sz[0])<1,val:sz.map(v=>Math.round(v)+'m').join(' → ')});continue}
  const ok=sz[2]>sz[0]*1.1||sc[2].wards.length>sc[0].wards.length;out.push({item:TYPES[t].name+': 規模を上げると壁が長くなるか郭が増える',ok,val:sz.map(v=>Math.round(v)+'m').join(' → ')})}
 // 文化を替えると、平面は同じで部品(見た目)だけ替わる
 for(const t of['nor','summit','grid']){const a=generate({type:t,seed:3}),b=generate({type:t,seed:3,culture:'jp'}),pa=J([a.walls.map(w=>w.a),a.towers.map(x=>x.pos)]),pb=J([b.walls.map(w=>w.a),b.towers.map(x=>x.pos)]);
  out.push({item:TYPES[t].name+': 文化を日本に替えても平面は同じ',ok:pa===pb&&b.culture==='jp',val:(pa===pb?'平面は同じ':'平面が違う')+'・文化 '+a.culture+'→'+b.culture})}
 // 柱を足すと設計図が変わる
 for(const[t,m]of[['nor',{float:true}],['summit',{tree:true}],['con',{creature:true}],['edw',{deform:'twist'}],['nor',{ruin:true}]]){const a=J(generate({type:t,seed:3})),b=J(generate({type:t,seed:3,mods:m}));out.push({item:TYPES[t].name+'に柱「'+Object.keys(m)[0]+'」を足すと変わる',ok:a!==b,val:a!==b?'変わる':'同じ'})}
 // 異世界の城の決め
 for(const t of FANTASY){const D=generate({type:t,seed:7});for(const x of fantasyChecks(D))out.push({...x,item:TYPES[t].name+': '+x.item})}
 return out}
export {REAL,FANTASY};
