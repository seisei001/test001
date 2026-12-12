// 城を自動で組む(第2段): 試験。設計図から数を測り、手本の城と比べる。3Dの道具は使わない。
// 手本の値は、第1段の4つは資料で確かめた値。第2段の16は記憶による値で「記憶・要確認」と書く(資料の頁を開いて確かめていない)。
import {generate,TYPES,REAL,FANTASY} from './castle_gen2.js';
import {area,perimeter,obb} from './castle_gen.js';
import {REF as REF1,measure as measure1,compare as compare1} from './castle_test.js';

const MEM='記憶・要確認';
// 立地(島・火口・塔1本・地形に沿う町)で大きさが決まる型。規模を替えても大きさを変えない
export const FIXED=['island','mage','town','demon'];
// 手本(実在の城は形の考え方だけを学ぶ。名前・形を写すものではない)
// out: 測る囲い('wards'=郭だけ / 'town'=町の囲い / 'all'=郭と町を合わせた外形)
export const REF2={
 towerhouse:{name:'塔の家(スコットランド・アイルランドの小領主の型)',src:MEM,out:'wards',wards:1,towers:null,gates:1},
 edw:{name:'コンウィ城',src:'英語版Wikipedia「Conwy Castle」(12-12 確認): 大きな塔8・内と外の郭の2つ',out:'wards',wards:2,towers:8},
 nor:{name:'ロンドン塔の白い塔の型(大きな四角い天守と囲い)',src:'英語版Wikipedia「White Tower (Tower of London)」(12-12 確認): 天守 36×32m。囲いが1つかは'+MEM,out:'wards',wards:1,keep:true},
 con:{name:'ボーマリス城',src:'英語版Wikipedia「Beaumaris Castle」(12-12 確認): 同心円の城(外の郭の中に内の郭)',out:'wards',wards:2},
 ridge:{name:'ブルクハウゼン城',src:'英語版Wikipedia「Burghausen Castle」(12-12 確認): 長さ1051m・主の城と外の庭5つ',out:'wards',wards:6,len:1050},
 hirayama:{name:'姫路城',src:'英語版Wikipedia「Himeji Castle」(12-12 確認): 丘の上の天守群・天守は外から見て5層。渦巻きの郭・城下町は'+MEM,out:'wards',tenshuFloors:5},
 monastery:{name:'マルボルク城',src:'英語版Wikipedia「Malbork Castle」(12-12 確認): 高い城・中の城・低い城の3つ',out:'wards',wards:3},
 island:{name:'トラカイ島城',src:'英語版Wikipedia「Trakai Island Castle」(12-12 確認): 湖の島・門の館へ渡る橋。橋の長さは'+MEM,out:'wards',bridge:true},
 palace:{name:'アルハンブラ',src:'英語版Wikipedia「Alhambra」(12-12 確認): 長さ約700〜740m・幅約200〜205m。3つに分かれることは'+MEM,out:'all',len:740,wid:205,parts:3},
 citadel:{name:'アレッポ城',src:'英語版Wikipedia「Citadel of Aleppo」(12-12 確認): 旧市街の中心の丘・斜面の石張り・深さ22m幅30mの堀',out:'wards',glacis:true,moat:true},
 towncastle:{name:'ジャイサルメール城',src:'英語版Wikipedia「Jaisalmer Fort」(12-12 確認): 長さ460m・幅230m・稜堡99',out:'all',len:460,wid:230},
 longwall:{name:'南漢山城',src:'英語版Wikipedia「Namhansanseong」(12-12 確認): 山の上・長さ12km。大きな門4つは'+MEM,out:'town',mainGates:4},
 grid:{name:'西安の城壁',src:'英語版Wikipedia「Fortifications of Xi\'an」(12-12 確認): 長さ13.74km・門4つ・張り出しの間隔120m',out:'town',perimeter:13700,mainGates:4,spacing:120},
 hwaseong:{name:'水原華城',src:'英語版Wikipedia「Hwaseong Fortress」(12-12 確認): 城壁5.74km・大きな門4つ・水門2つ',out:'town',perimeter:5740,mainGates:4,waterGates:2},
 bam:{name:'アルゲ・バム',src:'英語版Wikipedia「Arg-e Bam」(12-12 確認): 囲いの中 約18万平方m(約18ha)',out:'town',area:180000},
 star:{name:'パルマノーヴァ',src:'英語版Wikipedia「Palmanova」(12-12 確認): 稜堡9・門3つ',out:'town',bastions:9,gates:3}};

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
