// 街の大きな建物の部品 第10回: 政・交易・宿・中東と南アジアの族(政庁・屋根つきの市場と商館・隊商宿。12-19・項目 m-townparts・仕様 parts_spec.html 0-17-10)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の CivicMiddle・TradeMiddle・InnMiddle(親の基準クラス「物」の派生)。
// 中東と南アジアの町の大きな建物は、どれも「部屋の棟が四方から中庭を囲み、表に高い門(ピシュターク)」の形をとる(役所のサライ・隊商宿・学院・屋敷)。
// そこで棟・門・中庭・池を部品にし、主の建物だけを系統ごとに替える。市場だけは「両側に店が並ぶ屋根つきの通り」で、一間4mで伸びる。
// 文化は形が根から違うので、部品を文化ごとに作る(塗り替えない。役の名前に文化を入れる):
//   me  = 中東の石の町(切石の壁・鉛の灰色の丸屋根・格子窓 mashrabiya。手本はダマスカスとアレッポとイスタンブルのハンとサライ)
//   mea = 土の町(日干し煉瓦の壁・鋸歯の胸壁・風の塔・椰子の戸。手本はイランの砂漠の町とアラビアと北アフリカの土の町)
//   in  = 南アジア(赤い砂岩の壁・白い大理石・小亭(チャトリ)・張り出し窓(ジャロカ)。手本はムガルとラージプートの町)
// 手本(文章の資料・形の考え方だけ): ダマスカスのアサド・パシャのハン・アレッポのスーク・イスタンブルのグランド・バザールとベデステン/
//   イスファハーンのバザールとティムチェ・ヤズドの風の塔・イランの隊商宿(キャラバンサライ)/チェヘル・ソトゥーンのターラール/
//   ファテープル・シークリーとアーグラのディーワーネ・アーム・ジャイプルとデリーのバザール(チャンドニー・チョーク)・ラージャスターンのハヴェリー。
// 原点: 部品の真ん中の地面・表=+Z・単位m。棟は表(+Z)が中庭、裏(-Z)が通り。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {dome} from './townbig_kit3.js';
import {hipRoof} from './townbig_kit5.js';
const PI=Math.PI,TAU=2*PI,Z=[0,0,1];
const DK='dark',GD='brass',WT='water_tex',LF='leaf',BK='bark',TM='timber';
// 文化の材料(壁・飾り・丸屋根・中庭の床・窓・戸)
export const MST={me:{W:'ashlar_cream',T:'stone_cut',D:'roof_slate_grey',F:'flag_grey',WN:'win_mashrabiya',DR:'door_me_studded',SG:['sign_me_spice','sign_me_lamp','sign_me_carpet'],RG:'rug_me_arch',nm:'中東の石の町'},
 mea:{W:'mud',T:'tapial',D:'mud',F:'earth',WN:'win_mea_mud',DR:'door_mea_palm',SG:['sign_mea_dates','sign_me_spice','rug_kilim'],RG:'rug_kilim',nm:'土の町'},
 in:{W:'sandstone',T:'marble',D:'marble',F:'flag_grey',WN:'win_in_jharokha',DR:'door_in_painted',SG:['sign_in_marigold','sign_in_brass','sign_in_sari'],RG:'curtain_in_sari',nm:'南アジア'}};
export const MCU=['me','mea','in'];
// 尖ったアーチ(2心)と四角
export const pa=(w,h)=>{const s=w*.8,P=[[-w/2,0],[w/2,0],[w/2,Math.max(0,h-s)]];for(let i=1;i<6;i++){const a=PI/2*i/6;P.push([w/2-w*(1-Math.cos(a))*.5,h-s+s*Math.sin(a)])}P.push([0,h]);for(let i=5;i>0;i--){const a=PI/2*i/6;P.push([-w/2+w*(1-Math.cos(a))*.5,h-s+s*Math.sin(a)])}P.push([-w/2,Math.max(0,h-s)]);return P};
export const rect=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
const circ=(r,n=12)=>Array.from({length:n},(_,i)=>[r*Math.cos(TAU*i/n),r*Math.sin(TAU*i/n)]);
export const onZ=(B,k,z,s,x,y,pts)=>plate(B,k,pts,[x,y,z+s*.04],X,Y),onX=(B,k,x,s,z,y,pts)=>plate(B,k,pts,[x+s*.04,y,z],Z,Y);
// 屋根の縁(文化の印): 石の町=蛇腹の板・土の町=鋸歯の胸壁・南アジア=庇(チャッジャ)と低い胸壁。(x,z) を真ん中に w×d・高さ y。上の高さを返す
export function crown(B,c,w,d,y,x=0,z=0){const s=MST[c];
 if(c==='me'){box(B,s.T,w+.3,.45,d+.3,x,y,z);return y+.45}
 if(c==='mea'){box(B,s.W,w,.45,d,x,y,z);const n=Math.max(2,Math.round(w/1.7)),m=Math.max(2,Math.round(d/1.7));
  for(let i=0;i<n;i++){const xx=x-w/2+(i+.5)*w/n;for(const sz of[-1,1])box(B,s.W,.6,.65,.45,xx,y+.45,z+sz*(d/2-.23))}
  for(let i=0;i<m;i++){const zz=z-d/2+(i+.5)*d/m;for(const sx of[-1,1])box(B,s.W,.45,.65,.6,x+sx*(w/2-.23),y+.45,zz)}return y+1.1}
 box(B,s.T,w+1.1,.16,d+1.1,x,y-.7,z);box(B,s.W,w,.6,d,x,y,z);return y+.6}
// 小亭(チャトリ): 台・8本の柱・平たい屋根・白い玉ねぎの丸屋根
export function chhatri(B,x,y,z,r){box(B,'sandstone',2*r+.4,.3,2*r+.4,x,y,z);for(let i=0;i<8;i++){const a=TAU*i/8;box(B,'sandstone',.24,1.7,.24,x+r*Math.cos(a),y+.3,z+r*Math.sin(a))}
 ring(B,'sandstone',r+.4,r+.4,y+2,y+2.3,8,{cx:x,cz:z,cap:true});dome(B,'marble',r*.9,y+2.3,{cx:x,cz:z,kind:'onion',n:10})}
// 風の塔(バードギール): 土の四角い塔と、上の縦の吹き抜け
export function badgir(B,x,y,z,h,w=2.4){box(B,'mud',w,h,w,x,y,z);for(const s of[-1,1]){for(const o of[-.6,0,.6]){onZ(B,DK,z+s*w/2,s,x+o*w/2.4,y+h-2.4,rect(.28,2));onX(B,DK,x+s*w/2,s,z+o*w/2.4,y+h-2.4,rect(.28,2))}}box(B,'mud',w+.3,.3,w+.3,x,y+h,z)}
// 突き出た木の杭(土の町の壁の印)。z の面に一列
const pegs=(B,z,x0,x1,y,n)=>{for(let i=0;i<n;i++)box(B,TM,.16,.16,.9,x0+(x1-x0)*(i+.5)/n,y,z,0,'')};
// 棟(部屋の並び): 長さ L(x)・奥行き D(z)・階 st。表(+Z=中庭)に部屋ごとのアーチ、裏(-Z=通り)に小窓。上に縁。石の町は部屋ごとに小さな丸屋根(ハンの形)
export function range(B,c,L,D,st,{domes=false,big=false}={}){const s=MST[c],h=st*4+.8;box(B,s.W,L,h,D,0,0,0);const n=Math.max(1,Math.round(L/(big?5:4))),bw=L/n;
 for(let f=0;f<st;f++)for(let i=0;i<n;i++){const x=-L/2+(i+.5)*bw;onZ(B,DK,D/2,1,x,f*4+.3,pa(bw*(big&&f===0?.8:.64),big&&f===0?3.6:3.2));if(f===st-1)onZ(B,s.WN,-D/2,-1,x,f*4+1.8,rect(.9,1.3))}
 if(st===2)for(let i=0;i<n;i++)onZ(B,s.T,D/2,1,-L/2+(i+.5)*bw,3.85,rect(bw-.1,.32));if(c==='mea')pegs(B,-D/2-.4,-L/2,L/2,h-1.6,Math.max(2,Math.round(L/2.5)));
 const top=crown(B,c,L,D,h);if(domes)for(let i=0;i<n;i++)dome(B,s.D,Math.min(1.7,bw*.42),c==='me'?h+.45:h+.45,{cx:-L/2+(i+.5)*bw,n:10,fin:false});
 if(c==='in'&&L>14)for(const sx of[-1,1])chhatri(B,sx*(L/2-1.6),top,0,1)}
// 門(ピシュターク): 幅 w・高さ h・奥行き d。真ん中に奥まった尖ったアーチと戸。石の町=枠の飾りと小さな丸屋根・土の町=左右のすぼまる塔と鋸歯・南アジア=大理石の枠と上の小亭2つ
export function portal(B,c,w,h,d){const s=MST[c];
 if(c==='mea'){const tw=2.8,cw=w-2*tw;box(B,s.W,cw,h*.82,d,0,0,0);onZ(B,DK,d/2,1,0,0,pa(cw*.62,h*.6));onZ(B,s.DR,d/2+.02,1,0,0,rect(Math.min(2.6,cw*.4),2.9));pegs(B,d/2+.4,-cw/2,cw/2,h*.7,Math.round(cw/1.3));
  crown(B,c,cw,d,h*.82);for(const sx of[-1,1]){const x=sx*(w/2-tw/2);ring(B,s.W,tw/Math.SQRT2,tw*.55,0,h,4,{cx:x,ph:PI/4,cap:true});ring(B,s.W,tw*.62,tw*.62,h,h+.8,4,{cx:x,ph:PI/4,cap:true})}return}
 box(B,s.W,w,h,d,0,0,0);onZ(B,s.T,d/2,1,0,0,pa(w*.74,h*.84));onZ(B,DK,d/2+.02,1,0,0,pa(w*.56,h*.72));onZ(B,s.DR,d/2+.04,1,0,0,rect(Math.min(2.8,w*.3),3));const top=crown(B,c,w,d,h);
 if(c==='me')dome(B,s.D,Math.min(2.2,w*.22),top,{n:12});else for(const sx of[-1,1])chhatri(B,sx*(w/2-1.4),top,d/2-1.4,1.05)}
// 中庭の床
export const court=(B,c,w,d)=>box(B,MST[c].F,w,.05,d,0,0,0);
// 池(文化で形が違う): 石の町=八角の水盤と噴水・土の町=四角い池と縁・南アジア=細長い池と噴水の列(チャハル・バーグの水路)
export function pool(B,c,big){const s=MST[c];
 if(c==='me'){const r=big?3.6:2.8;ring(B,'marble',r,r,0,.7,8,{ph:PI/8,cap:true});ring(B,WT,r-.3,r-.3,.7,.72,8,{ph:PI/8,cap:true});ring(B,'marble',.5,.35,.72,1.9,8);ring(B,'marble',1,1,1.9,2.1,8,{cap:true});return}
 if(c==='mea'){const w=big?7:5.5,d=big?9:5.5;box(B,s.W,w,.6,d,0,0,0);box(B,WT,w-.8,.02,d-.8,0,.6,0);return}
 const w=big?4:3,d=big?16:8;box(B,'marble',w,.5,d,0,0,0);box(B,WT,w-.6,.02,d-.6,0,.5,0);for(let i=0;i<(big?5:3);i++)ring(B,'marble',.18,.12,.5,1.1,6,{cz:-d/2+d*(i+.5)/(big?5:3)})}
// 木: 糸杉(石の町と南アジアの庭)・椰子(土の町)。幹は3m未満ずつ
export function cypress(B,x,z,h=7){ring(B,BK,.2,.2,0,1,6,{cx:x,cz:z});ring(B,LF,.9,.05,1,h,8,{cx:x,cz:z,cap:true})}
export function palm(B,x,z,h=7.5){const k=Math.ceil(h/2.6);for(let i=0;i<k;i++)ring(B,BK,.26-.02*i,.24-.02*i,i*h/k,(i+1)*h/k-.05,6,{cx:x+.15*i,cz:z});const tx=x+.15*(k-1);
 for(let j=0;j<8;j++){const a=TAU*j/8,ca=Math.cos(a),sa=Math.sin(a);B.two(LF,[tx,h,z],[tx+2.6*ca-.5*sa,h-1,z+2.6*sa+.5*ca],[tx+2.6*ca+.5*sa,h-1,z+2.6*sa-.5*ca])}}
const CN=c=>MST[c].nm;
// ================= 政: 政庁(サライ) =================
// 主の建物(謁見の間)。w×d の中に収める。表=+Z が中庭
function hallDome(B,c,w,d,big){const s=MST[c],h=big?11:9;box(B,s.W,w,h,d-3,0,0,-1.5);const pc=Math.round(w/3.4);
 box(B,s.T,w,.4,3,0,0,d/2-1.5);for(let i=0;i<=pc;i++)ring(B,'marble',big?.42:.34,big?.42:.34,.4,h-1.2,8,{cx:-w/2+.5+(w-1)*i/pc,cz:d/2-.5});box(B,s.W,w,1.2,3,0,h-1.2,d/2-1.5);
 for(let i=0;i<pc;i++)onZ(B,DK,d/2-3,1,-w/2+w*(i+.5)/pc,.4,pa(1.4,3.4));onZ(B,s.DR,d/2-3+.02,1,0,.4,rect(2.4,3.2));
 const top=crown(B,c,w,d,h);const R=Math.min(w,d)*(big?.27:.3);ring(B,s.W,R+.4,R+.4,top,top+1.6,16,{cz:-1.5});dome(B,s.D,R,top+1.6,{cz:-1.5,n:16});
 for(const sx of[-1,1])dome(B,s.D,big?2:1.6,top,{cx:sx*(w/2-2.4),cz:-d/2+2.6,n:10})}
function hallKonak(B,w,d,big){const h1=4.2,h2=big?8:7.6;box(B,'ashlar_cream',w,h1,d-1,0,0,-.5);box(B,'plaster',w,h2-h1,d,0,h1,0);
 const n=Math.round(w/2.4);for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n;onZ(B,'shutter_me_geo',d/2,1,x,h1+1,rect(1.1,1.7));onZ(B,DK,d/2-1,1,x,.6,pa(1.5,3))}
 box(B,TM,w+.2,.3,d+.2,0,h1-.3,0);box(B,'plaster',w*.4,h2-h1,1.4,0,h1,d/2+.7);for(let i=0;i<3;i++)onZ(B,'win_mashrabiya',d/2+1.4,1,-w*.13+w*.13*i,h1+1,rect(1.2,1.8));
 hipRoof(B,'tile_red',d/2,w/2,h2,big?3.6:3,.9,'x');onZ(B,'door_me_studded',d/2-1,1,0,0,rect(2.2,3))}
function hallTalar(B,w,d,big){const h=big?9:7.6,dp=big?6:5;box(B,'mud',w,h,d-dp,0,0,-dp/2);box(B,'plank',w,.5,dp,0,h-.5,d/2-dp/2);crown(B,'mea',w,d,h);
 const nx=big?6:4;for(const z of[d/2-.6,d/2-dp+.8])for(let i=0;i<nx;i++){const x=-w/2+1+(w-2)*i/(nx-1),k=Math.ceil((h-.5)/2.7);for(let j=0;j<k;j++)ring(B,TM,.32,.3,j*(h-.5)/k,(j+1)*(h-.5)/k-.06,8,{cx:x,cz:z});box(B,'paint_red',1,.4,1,x,h-.9,z)}
 onZ(B,'tile_turq',d/2-dp,1,0,.2,pa(w*.32,h*.8));onZ(B,DK,d/2-dp+.02,1,0,.2,pa(w*.24,h*.7));for(const sx of[-1,1])onZ(B,DK,d/2-dp,1,sx*w*.33,.2,pa(1.6,3.2));
 box(B,WT,w*.5,.02,2.6,0,0,d/2+.4);badgir(B,-w/2+2,h+1.1,-d/2+2,big?5:4)}
function hallQasr(B,w,d,big){const h=big?10:8.4;box(B,'mud',w,h,d,0,0,0);crown(B,'mea',w,d,h);for(const sx of[-1,1])for(const sz of[-1,1])ring(B,'mud',2.2,1.7,0,h+1.6,10,{cx:sx*(w/2-2.2),cz:sz*(d/2-2.2),cap:true});
 onZ(B,'tile_turq',d/2,1,0,0,pa(4.4,h*.78));onZ(B,DK,d/2+.02,1,0,0,pa(3.2,h*.66));onZ(B,'door_mea_palm',d/2+.04,1,0,0,rect(2.2,3));pegs(B,d/2+.4,-w/2+2,w/2-2,h-1.5,Math.round(w/1.4));
 for(let i=0;i<4;i++)onZ(B,'win_mea_mud',d/2,1,-w/2+3+i*(w-6)/3+(i>1?0:0),h*.55,rect(.9,1.2));badgir(B,-w*.25,h+1.1,-d*.15,big?5.5:4.4);badgir(B,w*.25,h+1.1,-d*.15,big?5.5:4.4)}
function hallDiwan(B,w,d,big){const h=big?8.4:7,pl=1.1;box(B,'sandstone',w+1,pl,d+1,0,0,0);box(B,'sandstone',w,h,1.2,0,pl,-d/2+.6);
 const nx=big?9:7,nz=big?3:2;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=-w/2+.6+(w-1.2)*i/(nx-1),z=d/2-.6-j*(d-2.4)/nz;box(B,'sandstone',.8,h-.9,.8,x,pl,z);box(B,'sandstone',1.3,.5,1.3,x,pl+h-1.4,z)}
 box(B,'sandstone',w,.9,d,0,pl+h-.9,0);for(let i=0;i<nx-1;i++)onZ(B,'sandstone',d/2,1,-w/2+.6+(w-1.2)*(i+.5)/(nx-1),pl+h-2.6,[[-1.1,1.7],[1.1,1.7],[1.1,0],[.9,.9],[0,1.3],[-.9,.9],[-1.1,0]]);
 const top=crown(B,'in',w,d,pl+h);for(const sx of[-1,1])for(const sz of[-1,1])chhatri(B,sx*(w/2-1.5),top,sz*(d/2-1.5),1.1);onZ(B,'marble',-d/2+1.2,1,0,pl,rect(3,3.6))}
function hallMahal(B,w,d,big){const h=big?10:8.4;box(B,'sandstone',w,h,d,0,0,0);const n=Math.round(w/3.2);
 for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n;onZ(B,DK,d/2,1,x,.3,pa(1.6,3.2));if(i%2===0){box(B,'sandstone',1.8,1.6,.8,x,4.6,d/2+.4);onZ(B,'win_in_jharokha',d/2+.8,1,x,4.8,rect(1.4,1.2));box(B,'marble',2.2,.25,1.2,x,6.2,d/2+.5)}else onZ(B,'win_in_jharokha',d/2,1,x,4.8,rect(1.1,1.4))}
 onZ(B,'marble',d/2,1,0,0,pa(3.6,6));onZ(B,'door_in_painted',d/2+.02,1,0,0,rect(2.2,3.2));const top=crown(B,'in',w,d,h);
 ring(B,'marble',3.4,3.4,top,top+1.4,16);dome(B,'marble',3.2,top+1.4,{kind:'onion',n:16});for(const sx of[-1,1])chhatri(B,sx*(w/2-1.6),top,d/2-1.6,1.1)}
const HALL={me:[['dome','丸屋根の謁見の間','前の柱廊と大理石の柱、窓のある太鼓の上の丸屋根と奥の小さな丸屋根2つ','オスマンとアラブの総督の館の謁見の間',hallDome],['konak','木の上階の館(コナク)','1階は切石、上の階は漆喰で張り出し(ジュンバ)と格子窓、赤い瓦の寄棟屋根','オスマンの町の役所の館(コナク)',(B,c,w,d,big)=>hallKonak(B,w,d,big)]],
 mea:[['talar','柱の前廊の広間(ターラール)','土の広間の前に背の高い木の柱の前廊と板の屋根、奥の青緑の縁のイーワーン、前の池、屋根の風の塔','ペルシャの宮のターラール(チェヘル・ソトゥーンの形)',(B,c,w,d,big)=>hallTalar(B,w,d,big)],['qasr','土の城館(カスル)','鋸歯の胸壁と四隅の丸い塔、青緑の縁の門、屋根の上の風の塔2つ','アラビアと砂漠の町の首長の館',(B,c,w,d,big)=>hallQasr(B,w,d,big)]],
 in:[['diwan','柱の広間(ディーワーネ・アーム)','赤い砂岩の基壇の上に柱の並ぶ開いた広間、波形のアーチ、四隅の小亭','ムガルの宮の謁見の広間(ファテープル・シークリーとアーグラ)',(B,c,w,d,big)=>hallDiwan(B,w,d,big)],['mahal','張り出し窓の宮(マハル)','赤い砂岩の館、張り出し窓(ジャロカ)と大理石の庇、屋根の白い玉ねぎの丸屋根と小亭','ラージプートの宮の館',(B,c,w,d,big)=>hallMahal(B,w,d,big)]]};
// 時計の塔・風の塔・太鼓の楼(大の政庁の印)
function towerCivic(B,c){const s=MST[c];
 if(c==='me'){box(B,s.W,4,16,4,0,0,0);box(B,s.T,4.6,.5,4.6,0,16,0);for(const sz of[-1,1])plate(B,'paint_white',circ(1.2),[0,13.4,sz*2.04],[sz,0,0],Y);for(const sx of[-1,1])plate(B,'paint_white',circ(1.2),[sx*2.04,13.4,0],[0,0,-sx],Y);
  for(let i=0;i<4;i++){const a=TAU*i/4+PI/4;box(B,s.W,.5,2.6,.5,1.6*Math.cos(a),16.5,1.6*Math.sin(a))}box(B,s.W,4,.4,4,0,19.1,0);dome(B,s.D,1.8,19.5,{n:12});onZ(B,s.DR,2,1,0,0,rect(1.2,2.4));return}
 if(c==='mea'){badgir(B,0,0,0,15,4.2);box(B,'mud',5,2,5,0,0,0);onZ(B,'door_mea_palm',2.5,1,0,0,rect(1.4,2.4));return}
 box(B,'sandstone',5,9,5,0,0,0);onZ(B,DK,2.5,1,0,0,pa(2,4));box(B,'sandstone',4,4,4,0,9,0);for(const sx of[-1,1])onZ(B,'win_in_jharokha',2,1,sx*.9,10,rect(1,1.4));const t=crown(B,'in',4,4,13);chhatri(B,0,t,0,1.6)}
// ================= 交易: 屋根つきの市場(バザール)と商館 =================
// 市場の一間(幅14m・奥行き4m): 左右の店(奥行き4.5m)と真ん中の通り(幅5m)。型 a/b で通りの屋根が違う
function shopFront(B,c,x,sgn,k){const s=MST[c],z=0;onX(B,DK,x,sgn,z,0,rect(2.6,2.6));onX(B,s.SG[k%3],x,sgn,z,2.8,rect(1.8,.6))}
function bay(B,c,t){const s=MST[c],h=c==='in'?7.6:4.6;for(const sx of[-1,1]){box(B,s.W,4.5,h,4,sx*4.75,0,0);shopFront(B,c,sx*2.5,-sx,sx<0?0:1)}box(B,s.F,5,.05,4,0,0,0);
 if(c==='me'){for(const sx of[-1,1])box(B,s.T,4.6,.4,4.1,sx*4.75,h,0);if(t==='a'){box(B,s.W,5,1,.6,0,h-.2,1.7);box(B,s.W,5,1,.6,0,h-.2,-1.7);box(B,s.W,5,.5,4,0,h+.8,0);dome(B,s.D,2,h+1.3,{n:12,fin:false});ring(B,'glass',.35,.35,h+3.1,h+3.2,8,{cap:true})}
  else{for(const sx of[-1,1])B.two(s.D,[sx*2.5,h+.4,-2],[0,h+2.2,-2],[0,h+2.2,2]),B.two(s.D,[sx*2.5,h+.4,-2],[0,h+2.2,2],[sx*2.5,h+.4,2]);box(B,s.W,5,1.8,.4,0,h+.4,1.8);onZ(B,'glass',2,1,0,h+.9,circ(.4,8).map(p=>[p[0],p[1]+.45]))}return}
 if(c==='mea'){crown(B,c,4.5,4,h,-4.75,0);crown(B,c,4.5,4,h,4.75,0);if(t==='a'){box(B,s.W,5,1.2,4,0,h,0);dome(B,s.W,2.1,h+1.2,{n:12,fin:false});ring(B,'tile_turq',.5,.5,h+3.1,h+3.2,8,{cap:true})}
  else{for(let i=0;i<4;i++)box(B,TM,5.4,.2,.2,0,h+.2,-1.5+i,0,'');plate(B,'weave',rect(5.4,4),[0,h+.38,2],X,[0,0,-1])}return}
 for(const sx of[-1,1]){box(B,'sandstone',4.6,.2,4.2,sx*4.75,3.6,0);onX(B,'win_in_jharokha',sx*2.5,-sx,0,4.4,rect(1.6,1.6));crown(B,c,4.5,4,h,sx*4.75,0)}
 if(t==='a'){for(const sx of[-1,1])plate(B,'awning_in_marigold',rect(4,1.8),[sx*2.5,3.3,0],[0,0,1],[-sx*.8,-.6,0])}else{plate(B,'cloth_a',rect(5,4),[0,h+.3,2],X,[0,-.05,-1]);for(const sx of[-1,1])for(const sz of[-1,1])box(B,TM,.12,1.2,.12,sx*2.4,h-.9,sz*1.8)}}
function bazPortal(B,c){const s=MST[c],h=c==='in'?11:9.5;box(B,s.W,14,h,4,0,0,0);onZ(B,s.T,2,1,0,0,pa(6,h*.82));onZ(B,DK,2.02,1,0,0,pa(4.6,h*.72));
 for(const sx of[-1,1])onZ(B,s.SG[2],2,1,sx*4.6,3,rect(2,1));if(c==='mea')pegs(B,2.4,-6,6,h-1.6,9);const top=crown(B,c,14,4,h);if(c==='me')dome(B,s.D,1.7,top,{n:12});if(c==='in')for(const sx of[-1,1])chhatri(B,sx*5.4,top,0,1.05);if(c==='mea')badgir(B,4.6,top,0,3.2,2)}
// 商館(幅30m・奥行き18m)
function bedesten(B,c){const s=MST[c];
 if(c==='me'){box(B,s.W,30,9,18,0,0,0);crown(B,c,30,18,9);for(const sx of[-1,0,1])for(const sz of[-1,1]){box(B,s.W,8.6,.8,8.6,sx*9.6,9.45,sz*4.5);dome(B,s.D,3.8,10.25,{cx:sx*9.6,cz:sz*4.5,n:14})}
  onZ(B,s.T,9,1,0,0,pa(4.4,6.4));onZ(B,DK,9.02,1,0,0,pa(3.4,5.6));onZ(B,s.DR,9.04,1,0,0,rect(2.4,3));for(const sx of[-1,1])onX(B,DK,sx*15,sx,0,0,pa(3,5));for(let i=0;i<8;i++)for(const sz of[-1,1])onZ(B,'glass',sz*9,sz,-12.6+i*3.6,6.6,pa(.8,1.4));return}
 if(c==='mea'){box(B,s.W,30,8,18,0,0,0);crown(B,c,30,18,8);box(B,s.W,13,2.6,13,0,8,0);ring(B,s.W,6.4,6.4,10.6,11.6,16);dome(B,s.W,6.2,11.6,{kind:'point',n:16,fin:false});ring(B,'tile_turq',1,1,19.3,19.6,10,{cap:true});
  for(const sx of[-1,1])for(const sz of[-1,1])dome(B,s.W,2.4,9.1,{cx:sx*11,cz:sz*5,n:10,fin:false});onZ(B,'tile_turq',9,1,0,0,pa(5.6,7.2));onZ(B,DK,9.02,1,0,0,pa(4.2,6.2));onZ(B,s.DR,9.04,1,0,0,rect(2.4,3));pegs(B,9.4,-14,14,6.4,18);return}
 box(B,'sandstone',30,9,18,0,0,0);for(let f=0;f<2;f++)for(let i=0;i<9;i++)onZ(B,DK,9,1,-13.3+i*3.32,.4+f*4.5,[[-1.2,0],[1.2,0],[1.2,2.4],[.8,3],[.3,3.2],[0,3.6],[-.3,3.2],[-.8,3],[-1.2,2.4]]);box(B,'marble',30.6,.2,18.6,0,4.3,0);
 const t=crown(B,c,30,18,9);ring(B,'marble',4.2,4.2,t,t+1.6,16);dome(B,'marble',4,t+1.6,{kind:'onion',n:16});for(const sx of[-1,1])for(const sz of[-1,1])chhatri(B,sx*12.6,t,sz*6.6,1.2)}
// ================= 宿: 隊商宿(ハン・キャラバンサライ) =================
// 中庭の真ん中の物(型 a/b)
function kiosk(B,c,t){const s=MST[c];
 if(c==='me'){if(t==='a'){box(B,s.W,5,3.6,5,0,0,0);for(const sx of[-1,1]){onZ(B,DK,sx*2.5,sx,0,0,pa(2.4,3.2));onX(B,DK,sx*2.5,sx,0,0,pa(2.4,3.2))}box(B,s.W,3.6,3,3.6,0,3.6,0);onZ(B,s.DR,1.8,1,0,3.6,rect(1,2));box(B,s.T,4,.3,4,0,6.6,0);dome(B,s.D,1.6,6.9,{n:12});
   for(let i=0;i<4;i++)box(B,s.T,1.2,(i+1)*.9,.9,3.1,0,1.35-i*.9)}else{ring(B,'marble',2.9,2.9,0,.8,8,{ph:PI/8,cap:true});ring(B,WT,2.6,2.6,.8,.82,8,{ph:PI/8,cap:true});for(let i=0;i<8;i++){const a=PI/8+TAU*i/8;box(B,'marble',.3,3,.3,2.6*Math.cos(a),.8,2.6*Math.sin(a))}ring(B,s.W,3.1,3.1,3.8,4.3,8,{ph:PI/8,cap:true});dome(B,s.D,2.6,4.3,{n:12})}return}
 if(c==='mea'){if(t==='a'){ring(B,'mud',1.3,1.3,0,.9,10,{cap:true});ring(B,WT,1,1,.9,.92,10,{cap:true});for(const sx of[-1,1])box(B,TM,.25,2.6,.25,sx*1.3,.9,0);box(B,TM,3,.25,.25,0,3.5,0);box(B,'mud',3.4,.6,1,0,0,2.4);box(B,WT,3,.02,.6,0,.6,2.4)}
  else{box(B,'mud',5.5,.5,5.5,0,0,0);box(B,WT,4.7,.02,4.7,0,.5,0);palm(B,-2.2,-2.2,7);palm(B,2.2,2.2,8)}return}
 if(t==='a'){box(B,'marble',6,.8,6,0,0,0);for(let i=0;i<4;i++)for(let j=0;j<4;j++){if(i>0&&i<3&&j>0&&j<3)continue;box(B,'marble',.4,3,.4,-2.5+i*5/3,.8,-2.5+j*5/3)}box(B,'marble',6.4,.5,6.4,0,3.8,0);for(const sx of[-1,1])for(const sz of[-1,1])chhatri(B,sx*2.2,4.3,sz*2.2,.7);dome(B,'marble',1.5,4.3,{kind:'onion',n:12})}
 else{box(B,'sandstone',7,.4,7,0,0,0);box(B,'sandstone',5.6,.4,5.6,0,.4,0);box(B,WT,4.2,.02,4.2,0,.8,0);for(const sx of[-1,1])for(const sz of[-1,1])chhatri(B,sx*3,.4,sz*3,.55)}}
// 角の塔(大の隊商宿)
function cornerTower(B,c){const s=MST[c];if(c==='in'){ring(B,'sandstone',2.6,2.3,0,10,8,{ph:PI/8,cap:true});const t=crown(B,c,3.4,3.4,10);chhatri(B,0,t,0,1.2);return}
 ring(B,s.W,2.6,c==='mea'?2:2.4,0,10,12,{cap:true});if(c==='me'){ring(B,s.T,2.8,2.8,10,10.5,12,{cap:true});for(let i=0;i<8;i++){const a=TAU*i/8;box(B,s.W,.7,.8,.5,2.4*Math.cos(a),10.5,2.4*Math.sin(a),-a)}}
 else{ring(B,s.W,2.1,2.1,10,10.5,12,{cap:true});for(let i=0;i<8;i++){const a=TAU*i/8;box(B,s.W,.6,.8,.5,1.9*Math.cos(a),10.5,1.9*Math.sin(a),-a)}}}
// 厩の棟(大の隊商宿の左右の棟の別の型): 1階は大きなアーチの厩と飼い葉桶、2階は客の部屋
function stableRange(B,c,L,D){const s=MST[c],h=8.8;box(B,s.W,L,h,D,0,0,0);const n=Math.round(L/6);for(let i=0;i<n;i++){const x=-L/2+L*(i+.5)/n;onZ(B,DK,D/2,1,x,0,pa(4.4,4));box(B,'plank',2.6,.7,.6,x,0,D/2+.4);onZ(B,DK,D/2,1,x-1.4,4.6,pa(1.1,2.4));onZ(B,DK,D/2,1,x+1.4,4.6,pa(1.1,2.4))}
 for(let i=0;i<n;i++)onZ(B,s.T,D/2,1,-L/2+L*(i+.5)/n,4.2,rect(L/n-.1,.3));crown(B,c,L,D,h)}
// ================= 部品の登録(文化ごと) =================
const ids=[];const P=(id,nm,ds,md,fn)=>{part(id,nm,ds,md,fn);ids.push(id)};
const DIM={cv:{M:{gw:8,gh:11,gd:6,fl:10,sl:29,r:5,st:1,hw:18,hd:12,cw:18,cd:17},L:{gw:10,gh:14,gd:7,fl:14,sl:42,r:6,st:2,hw:26,hd:14,cw:26,cd:28}},
 in:{M:{gw:8,gh:12,gd:7,fl:12,sl:26,bl:20,r:6,cw:20,cd:20},L:{gw:10,gh:14,gd:8,fl:16,sl:36,bl:30,r:6,cw:30,cd:30}}};
for(const c of MCU){const n=CN(c);
 for(const st of['M','L']){const D=DIM.cv[st],big=st==='L',sz=big?'大':'中';
  P(`cvM_${c}_${st}_gate`,`政庁の門(${n}・${sz})`,`幅${D.gw}m・高さ${D.gh}mの門、奥まった尖ったアーチと戸`,`${n}の役所の門`,B=>portal(B,c,D.gw,D.gh,D.gd));
  P(`cvM_${c}_${st}_front`,`政庁の表の棟(${n}・${sz})`,`長さ${D.fl}m・奥行き${D.r}mの${D.st}階の部屋の棟、中庭へのアーチ`,`${n}のサライの表の棟`,B=>range(B,c,D.fl,D.r,D.st,{domes:c==='me'&&!big}));
  P(`cvM_${c}_${st}_side`,`政庁の脇の棟(${n}・${sz})`,`長さ${D.sl}m・奥行き${D.r}mの${D.st}階の部屋の棟、中庭へのアーチ`,`${n}のサライの脇の棟`,B=>range(B,c,D.sl,D.r,D.st,{domes:c==='me'&&!big}));
  for(const [k,nm,ds,md,fn] of HALL[c])P(`cvM_${c}_${st}_hall_${k}`,`${nm}(${sz})`,`${D.hw}×${D.hd}m の${ds}`,md,B=>fn(B,c,D.hw,D.hd,big));
  P(`cvM_${c}_${st}_court`,`政庁の中庭(${n}・${sz})`,`${D.cw}×${D.cd}mの敷石か土の中庭`,'中庭',B=>court(B,c,D.cw,D.cd));
  P(`cvM_${c}_${st}_pool`,`中庭の池(${n}・${sz})`,c==='me'?'八角の水盤と噴水':c==='mea'?'四角い池と土の縁':'細長い池と噴水の列','中庭の池と噴水',B=>pool(B,c,big))}
 P(`cvM_${c}_L_tower`,c==='me'?'時計の塔':c==='mea'?'風の塔':'太鼓の楼',c==='me'?'4m角・高さ16mの石の塔、4つの文字盤、上の柱の小亭と丸屋根':c==='mea'?'4m角・高さ15mの土の風の塔と、上の縦の吹き抜け':'5m角の砂岩の塔、上の張り出し窓と頂の小亭',c==='me'?'オスマンの町の時計の塔':c==='mea'?'ヤズドの風の塔':'ムガルの太鼓の楼(ナウバット・ハーナ)',B=>towerCivic(B,c));
 P(`twM_${c}_portal`,`市場の門(${n})`,'幅14m・奥行き4mの門、通りへの高い尖ったアーチと看板',`${n}の市場の入口`,B=>bazPortal(B,c));
 for(const t of['a','b'])P(`twM_${c}_bay_${t}`,`市場の一間(${n}・${t==='a'?'丸屋根':c==='mea'?'葦の屋根':c==='in'?'布の日よけ':'切妻の鉛の屋根'})`,`幅14m・奥行き4m、左右の店と看板、真ん中の通り(幅5m)と${t==='a'?(c==='in'?'張り出しの日よけ':'明かり取りのある丸屋根'):(c==='mea'?'木の梁と葦の屋根':c==='in'?'張った布':'明かり取りの窓のある鉛の屋根')}`,`${n}のバザール`,B=>bay(B,c,t));
 P(`twM_${c}_L_hall`,c==='me'?'商館(ベデステン)':c==='mea'?'丸屋根の商館(ティムチェ)':'2階の商館(カトラ)','幅30m・奥行き18m、'+(c==='me'?'6つの鉛の丸屋根と四方の門':c==='mea'?'真ん中の大きな尖った丸屋根と青緑の明かり取り、四隅の小さな丸屋根':'2階の波形のアーチ、白い玉ねぎの丸屋根と小亭4つ'),c==='me'?'イスタンブルとブルサのベデステン':c==='mea'?'イスファハーンのバザールのティムチェ':'デリーとアーグラの商人の館',B=>bedesten(B,c));
 for(const st of['M','L']){const D=DIM.in[st],big=st==='L',sz=big?'大':'中';
  P(`inM_${c}_${st}_gate`,`隊商宿の門(${n}・${sz})`,`幅${D.gw}m・高さ${D.gh}mの門、ラクダの通れる高い尖ったアーチと戸`,`${n}の隊商宿の門`,B=>portal(B,c,D.gw,D.gh,D.gd));
  P(`inM_${c}_${st}_front`,`隊商宿の表の棟(${n}・${sz})`,`長さ${D.fl}m・奥行き${D.r}mの2階の部屋の棟、中庭へのアーチ`,`${n}の隊商宿の表の棟`,B=>range(B,c,D.fl,D.r,2,{domes:c==='me'}));
  P(`inM_${c}_${st}_side`,`隊商宿の脇の棟(${n}・${sz})`,`長さ${D.sl}m・奥行き${D.r}mの2階の部屋の棟`,`${n}の隊商宿の部屋の棟`,B=>range(B,c,D.sl,D.r,2,{domes:c==='me'}));
  P(`inM_${c}_${st}_back`,`隊商宿の奥の棟(${n}・${sz})`,`長さ${D.bl}m・奥行き${D.r}mの2階の部屋の棟`,`${n}の隊商宿の部屋の棟`,B=>range(B,c,D.bl,D.r,2,{domes:c==='me',big:true}));
  P(`inM_${c}_${st}_court`,`隊商宿の中庭(${n}・${sz})`,`${D.cw}×${D.cd}mの中庭`,'中庭',B=>court(B,c,D.cw,D.cd))}
 for(const t of['a','b'])P(`inM_${c}_kiosk_${t}`,`中庭の${{me:{a:'小さな礼拝所',b:'泉の亭'},mea:{a:'井戸と水桶',b:'椰子と池'},in:{a:'柱の亭(バーラーダリー)',b:'段の池'}}[c][t]}`,{me:{a:'アーチの台の上の丸屋根の小さな礼拝所(5m角)',b:'八角の水盤と8本の柱の丸屋根の亭'},mea:{a:'土の井戸と木の釣瓶の枠、水桶',b:'四角い池と椰子2本'},in:{a:'大理石の台の上の12本の柱と小亭',b:'段のある池と四隅の小亭'}}[c][t],`${n}の隊商宿の中庭`,B=>kiosk(B,c,t));
 P(`inM_${c}_L_tower`,`隊商宿の角の塔(${n})`,'径5m・高さ10mの丸い塔と胸壁',`${n}の隊商宿の角の塔`,B=>cornerTower(B,c));
 P(`inM_${c}_L_stable`,`厩の棟(${n})`,'長さ36m・奥行き6m、1階の大きなアーチの厩と飼い葉桶、2階の客の部屋',`${n}の隊商宿の厩`,B=>stableRange(B,c,36,6))}
// 次の回の部品(屋敷・砦・学院・浴場)が使う形の道具
export {pegs,hallDome,hallKonak,hallTalar,hallQasr,hallDiwan,hallMahal,kiosk,cornerTower};
export const TOWNBIG_KIT10_IDS=Object.freeze(ids);
