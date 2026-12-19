// 街の大きな建物の部品 第11回: 住まいの上・守り・学び・催し・中東と南アジアの族(屋敷・砦・学院・浴場と広場。12-19・項目 m-townparts・仕様 parts_spec.html 0-17-11)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の ManorMiddle・LearningMiddle・BarracksMiddle(中庭の院 CourtMiddle の派生)と SpectacleMiddle。
// 屋敷・学院・砦も「棟が中庭を囲み、表に門」の骨組みに載せ、主の建物と中庭の物を替える。学院は左右の棟の真ん中にイーワーン(4つのイーワーンの中庭)、
// 砦は表と奥が胸壁のある城壁、四隅に塔、奥に主塔。催しは中=浴場(ハマム。明かり取りの星の穴のある丸屋根の群れ)・大=広場(メイダーン。アーケードの店に囲まれた広い場と見物の高殿)。
// 文化(me=中東の石の町・mea=土の町・in=南アジア)ごとに部品を作る(塗り替えない)。形の道具は townbig_kit10.js。
// 手本(文章の資料・形の考え方だけ): ダマスカスの屋敷(縞の石のイーワーン)・オスマンのコナク・イランの砂漠の町の家(ターラールと風の塔)・ナジュドとイエメンの土の塔の家・ラージャスターンのハヴェリー/
//   イスファハーンとサマルカンドとカイロのマドラサ(4つのイーワーン)・ムガルのマドラサ/北アフリカのカスバ・イランの土の城(アルゲ・バム)・ラージプートの砦と門/
//   ダマスカスとイスタンブルのハマム・イスファハーンのナクシェ・ジャハーン広場とアーリー・カープー宮・ラージャスターンの宮の見物の窓(ジャロカ)。
// 原点: 部品の真ん中の地面・表=+Z・単位m。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {dome,minPencil,minMud,minMughal} from './townbig_kit3.js';
import {hipRoof} from './townbig_kit5.js';
import {MST,MCU,pa,rect,onZ,onX,crown,chhatri,badgir,range,portal,court,pool,cypress,palm,pegs,hallDome,hallKonak,hallTalar,hallQasr,hallDiwan,hallMahal,cornerTower} from './townbig_kit10.js';
const PI=Math.PI,TAU=2*PI,DK='dark',TM='timber',WT='water_tex';
const circ=(r,n=12)=>Array.from({length:n},(_,i)=>[r*Math.cos(TAU*i/n),r*Math.sin(TAU*i/n)]);
const CN=c=>MST[c].nm;
// ================= 住まいの上: 屋敷 =================
// ダマスカスの屋敷: 縞の石の2階の館と真ん中の高いイーワーン、上の格子窓
function houseDamas(B,w,d,big){const h=big?10:8.6;box(B,'ashlar_cream',w,h,d,0,0,0);for(let i=0;i<Math.round(h/1.2);i++)if(i%2)onZ(B,'roof_dark',d/2,1,0,i*1.2,rect(w,.6));
 onZ(B,'stone_cut',d/2+.01,1,0,0,pa(5.2,h*.8));onZ(B,DK,d/2+.03,1,0,0,pa(4.2,h*.72));const n=Math.round(w/3.4);for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n;if(Math.abs(x)<3.2)continue;onZ(B,'win_mashrabiya',d/2+.04,1,x,h*.55,rect(1.3,1.8));onZ(B,DK,d/2+.04,1,x,.4,pa(1.3,2.6))}
 crown(B,'me',w,d,h);dome(B,'roof_slate_grey',big?2.6:2.1,h+.45,{cz:-d/4,n:12})}
// 土の塔の家: 3階の土の館、窓のまわりの白い縁、鋸歯の胸壁、角の小さな塔
function houseTower(B,w,d,big){const h=big?13:11;box(B,'mud',w,h,d,0,0,0);const n=Math.round(w/2.8);
 for(let f=0;f<3;f++)for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n,y=1+f*3.6;onZ(B,'paint_white',d/2,1,x,y-.15,rect(1.3,1.6));onZ(B,'win_mea_mud',d/2+.02,1,x,y,rect(.9,1.2))}
 for(let f=1;f<3;f++)onZ(B,'paint_white',d/2,1,0,f*3.6-.4,rect(w,.25));onZ(B,'door_mea_palm',d/2+.02,1,0,0,rect(1.8,2.8));crown(B,'mea',w,d,h);
 box(B,'mud',3,2.6,3,w/2-1.5,h,-d/2+1.5);crown(B,'mea',3,3,h+2.6,w/2-1.5,-d/2+1.5)}
// 色を塗ったハヴェリー: 3階の砂岩、張り出し窓の列、塗った板、屋上の小亭
function havelix(B,w,d,big){const h=big?13:11.4;box(B,'sandstone',w,h,d,0,0,0);const n=Math.round(w/2.6);
 for(let f=0;f<3;f++)for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n,y=.6+f*3.7;if(f===0){onZ(B,i===Math.floor(n/2)?'door_in_painted':'tapestry_peacock',d/2,1,x,y,rect(1.4,2.6));continue}
  box(B,'sandstone',1.6,1.5,.7,x,y,d/2+.35);onZ(B,'win_in_jharokha',d/2+.7,1,x,y+.15,rect(1.2,1.1));box(B,'marble',2,.2,1,x,y+1.5,d/2+.45)}
 onZ(B,'curtain_in_sari',d/2,1,0,3.1,rect(w*.9,.4));const t=crown(B,'in',w,d,h);for(const sx of[-1,0,1])chhatri(B,sx*(w/2-2),t,d/2-2,sx?1:1.4)}
const HOUSE={me:[['konak','木の上階の屋敷(コナク)','1階は切石、上の階は漆喰の張り出しと格子窓、赤い瓦の寄棟屋根','オスマンの町の屋敷(コナク)',(B,w,d,big)=>hallKonak(B,w,d,big)],['damas','縞の石の屋敷','黒と白の縞の石の館、真ん中の高いイーワーン、格子窓、奥の小さな丸屋根','ダマスカスとアレッポの屋敷',houseDamas]],
 mea:[['talar','柱の前廊の屋敷','土の館の前に木の柱の前廊(ターラール)、青緑の縁のイーワーン、屋根の風の塔','イランの砂漠の町の屋敷(カーシャーンとヤズド)',(B,w,d,big)=>hallTalar(B,w,d,big)],['tower','土の塔の家','3階の土の館、窓のまわりの白い縁、鋸歯の胸壁と角の小さな塔','ナジュドとイエメンの土の塔の家',houseTower]],
 in:[['mahal','張り出し窓の屋敷','砂岩の館、張り出し窓と大理石の庇、屋根の玉ねぎの丸屋根と小亭','ラージプートの屋敷',(B,w,d,big)=>hallMahal(B,w,d,big)],['haveli','色を塗ったハヴェリー','3階の砂岩、張り出し窓の列、孔雀の絵の板、屋上の小亭3つ','ラージャスターンのハヴェリー(シェカワティ)',havelix]]};
// 大の屋敷の庭(チャハル・バーグ): 十字の水路と4つの区画の芝と木
function garden(B,c,w,d){const s=MST[c];box(B,s.F,w,.05,d,0,0,0);for(const sx of[-1,1])for(const sz of[-1,1]){box(B,'grass_lawn',w/2-2,.08,d/2-2,sx*(w/4+.5),0,sz*(d/4+.5));const x=sx*(w/4+.5),z=sz*(d/4+.5);if(c==='mea')palm(B,x,z,6.5);else cypress(B,x,z,6.5)}
 box(B,c==='mea'?'mud':'marble',1.6,.3,d-1,0,0,0);box(B,WT,1,.02,d-1.4,0,.3,0);box(B,c==='mea'?'mud':'marble',w-1,.3,1.6,0,0,0);box(B,WT,w-1.4,.02,1,0,.3,0);ring(B,c==='mea'?'mud':'marble',1.8,1.8,0,.6,8,{ph:PI/8,cap:true})}
// ================= 学び: 学院(マドラサ) =================
// イーワーン(中庭に向く高いアーチの間)。幅 w・高さ h・奥行き d
function iwan(B,c,w,h,d){const s=MST[c],fr=c==='mea'?'tile_turq':s.T;box(B,s.W,w,h,d,0,0,0);onZ(B,fr,d/2,1,0,0,pa(w*.78,h*.88));onZ(B,DK,d/2+.02,1,0,0,pa(w*.6,h*.78));if(c==='mea')onZ(B,'tile_turq',d/2+.01,1,0,h-1.2,rect(w*.9,.8));
 const t=crown(B,c,w,d,h);if(c==='in')for(const sx of[-1,1])chhatri(B,sx*(w/2-1.2),t,d/2-1.2,.9)}
// 学院の講堂: 奥の高いイーワーンと、その奥の太鼓の上の丸屋根(石の町=鉛・土の町=青緑の尖った丸屋根・南アジア=白い玉ねぎ)
function madIwan(B,c,w,d,big){const s=MST[c],h=big?14:11.5,dh=big?10:8.4;box(B,s.W,w,dh,d,0,0,0);box(B,s.W,w*.6,h,4,0,0,d/2-2);const fr=c==='mea'?'tile_turq':s.T;
 onZ(B,fr,d/2,1,0,0,pa(w*.46,h*.86));onZ(B,DK,d/2+.02,1,0,0,pa(w*.34,h*.76));for(const sx of[-1,1])for(let f=0;f<2;f++)onZ(B,DK,d/2-4,1,sx*w*.4,.3+f*4,pa(1.6,3.2));
 crown(B,c,w*.6,4,h,0,d/2-2);const t=crown(B,c,w,d,dh),R=Math.min(w,d)*(big?.26:.28);ring(B,c==='mea'?'tile_turq':s.W,R+.4,R+.4,t,t+2,16,{cz:-d*.12});
 dome(B,c==='me'?s.D:c==='mea'?'tile_turq':'marble',R,t+2,{cz:-d*.12,kind:c==='me'?'half':c==='mea'?'point':'onion',n:16});if(c==='in')for(const sx of[-1,1])chhatri(B,sx*(w/2-1.6),t,-d/2+1.6,1)}
const MAIN={me:[['dome','学院の講堂(柱廊と丸屋根)','前の柱廊と大理石の柱、窓のある太鼓の上の鉛の丸屋根','オスマンのマドラサの講堂',(B,c,w,d,big)=>hallDome(B,c,w,d,big)],['iwan','学院の講堂(イーワーンと丸屋根)','奥の高いイーワーンと、その奥の鉛の丸屋根','カイロとダマスカスのマドラサ',madIwan]],
 mea:[['iwan','学院の講堂(青緑のイーワーンと丸屋根)','青緑の瓦の縁の高いイーワーンと、その奥の青緑の尖った丸屋根','イスファハーンとサマルカンドのマドラサ',madIwan],['mud','学院の講堂(土の丸屋根)','前の柱廊と土の丸屋根','砂漠の町のマドラサ',(B,c,w,d,big)=>hallDome(B,c,w,d,big)]],
 in:[['iwan','学院の講堂(大理石の枠と玉ねぎの丸屋根)','大理石の枠の高いイーワーンと、白い玉ねぎの丸屋根と小亭','ムガルのマドラサ',madIwan],['diwan','学院の講堂(柱の広間)','砂岩の基壇の上の柱の広間と四隅の小亭','ムガルの学びの広間',(B,c,w,d,big)=>hallDiwan(B,w,d,big)]]};
// ================= 守り: 砦 =================
// 城壁の一続き(表と奥): 長さ L・高さ h・厚さ d、胸壁と矢狭間
function wallSeg(B,c,L,h,d){const s=MST[c];box(B,s.W,L,h,d,0,0,0);const n=Math.max(2,Math.round(L/3));for(let i=0;i<n;i++){const x=-L/2+L*(i+.5)/n;onZ(B,DK,d/2,1,x,h*.55,rect(.25,1.3));onZ(B,DK,-d/2,-1,x,h*.55,rect(.25,1.3))}
 if(c==='mea')pegs(B,-d/2-.4,-L/2,L/2,h-1.6,Math.round(L/2.2));crown(B,c==='in'?'mea':c,L,d,h)}
// 砦の門: 真ん中のアーチと左右の塔(土の町は townbig_kit10 の門)
function fortGate(B,c,w,h,d){const s=MST[c];if(c==='mea'){portal(B,c,w,h,d);return}const tw=3.2,cw=w-2*tw;box(B,s.W,cw,h*.85,d,0,0,0);onZ(B,c==='in'?'marble':s.T,d/2,1,0,0,pa(cw*.66,h*.62));onZ(B,DK,d/2+.02,1,0,0,pa(cw*.5,h*.55));onZ(B,s.DR,d/2+.04,1,0,0,rect(cw*.36,3.2));
 crown(B,c==='in'?'mea':c,cw,d,h*.85);for(const sx of[-1,1]){const x=sx*(w/2-tw/2);if(c==='me'){box(B,s.W,tw,h,tw+.6,x,0,.3);crown(B,'me',tw,tw+.6,h,x,.3);for(let i=0;i<3;i++)box(B,s.W,.7,.8,.5,x-1+i,h+.45,.3+tw/2+.05)}
  else{ring(B,'sandstone',tw/2+.2,tw/2,0,h,8,{cx:x,cz:.4,ph:PI/8,cap:true});chhatri(B,x,h,.4,1.1)}}
 if(c==='in')for(let i=0;i<5;i++)box(B,'iron',.12,.12,.6,-1.6+i*.8,2.6,d/2+.3,0,'')}
// 主塔(型 a/b)
function keep(B,c,t,big){const s=MST[c],k=big?1.25:1;
 if(c==='me'){if(t==='a'){box(B,s.W,8*k,14*k,8*k,0,0,0);for(const sx of[-1,1])for(let i=0;i<4;i++){box(B,s.T,.5,.5,.8,-3*k+i*2*k,13*k-1,sx*(4*k+.3));box(B,s.T,.8,.5,.5,sx*(4*k+.3),13*k-1,-3*k+i*2*k)}
   for(const sz of[-1,1])for(let f=0;f<3;f++)onZ(B,DK,sz*4*k,sz,0,3+f*3.6*k,rect(.3,1.4));onZ(B,s.DR,4*k,1,0,0,rect(1.4,2.6));crown(B,c,8.6*k,8.6*k,14*k)}
  else{ring(B,s.W,4.4*k,4*k,0,15*k,14,{cap:true});ring(B,s.T,4.7*k,4.7*k,15*k,15.5*k,14,{cap:true});for(let i=0;i<10;i++){const a=TAU*i/10;box(B,s.W,.8,.9,.6,4.3*k*Math.cos(a),15.5*k,4.3*k*Math.sin(a),-a)}onZ(B,s.DR,4.05*k,1,0,0,rect(1.4,2.6))}return}
 if(c==='mea'){if(t==='a'){ring(B,'mud',5.6*k,3.6*k,0,15*k,4,{ph:PI/4,cap:true});for(let f=0;f<3;f++)for(const sz of[-1,1]){const r=(5.6-2*(3+f*3.6)/15)*k/Math.SQRT2;onZ(B,DK,sz*r,sz,0,3+f*3.6*k,[[-.9,0],[.9,0],[0,1.4]]);onZ(B,'paint_white',sz*r,sz,0,2.4+f*3.6*k,rect(2.4,.2))}
   const r2=3.6*k/Math.SQRT2;for(const sx of[-1,1])for(const sz of[-1,1])ring(B,'mud',.9,.5,15*k,16.6*k,4,{cx:sx*r2*.85,cz:sz*r2*.85,ph:PI/4,cap:true})}
  else{box(B,'mud',8*k,12*k,8*k,0,0,0);crown(B,'mea',8*k,8*k,12*k);badgir(B,-1.6,12*k+1.1,-1.6,4,2.4);for(let f=0;f<2;f++)onZ(B,'win_mea_mud',4*k,1,0,4+f*4,rect(.9,1.2));onZ(B,'door_mea_palm',4*k,1,0,0,rect(1.4,2.6))}return}
 if(t==='a'){box(B,'sandstone',9*k,11*k,9*k,0,0,0);for(const sx of[-1,1])for(const sz of[-1,1])ring(B,'sandstone',2*k,1.8*k,0,12*k,8,{cx:sx*4.5*k,cz:sz*4.5*k,ph:PI/8,cap:true});const t2=crown(B,'in',9*k,9*k,11*k);chhatri(B,0,t2,0,1.8);for(const sx of[-1,1])for(const sz of[-1,1])chhatri(B,sx*4.5*k,12*k,sz*4.5*k,1)}
 else{ring(B,'sandstone',4.8*k,4.4*k,0,13*k,12,{cap:true});ring(B,'marble',5.2*k,5.2*k,13*k,13.4*k,12,{cap:true});box(B,'sandstone',4.4,3,4.4,0,13.4*k,0);onZ(B,'win_in_jharokha',2.2,1,0,13.6*k,rect(1.6,1.6));const t2=crown(B,'in',4.4,4.4,13.4*k+3);chhatri(B,0,t2,0,1.6)}}
function well(B,c){const s=MST[c];ring(B,s.W,1.4,1.4,0,1,10,{cap:true});ring(B,WT,1.1,1.1,1,1.02,10,{cap:true});for(const sx of[-1,1])box(B,TM,.25,2.4,.25,sx*1.4,1,0);box(B,TM,3.2,.25,.25,0,3.4,0);box(B,s.W,3.6,.7,1,0,0,2.6);box(B,WT,3.2,.02,.6,0,.7,2.6)}
// ================= 催し: 浴場(ハマム)と広場(メイダーン) =================
// 星の明かり取りのある丸屋根(R)
function starDome(B,c,R,y,cx,cz){const s=MST[c];dome(B,c==='me'?s.D:c==='mea'?'mud':'marble',R,y,{cx,cz,n:14,fin:false,kind:c==='in'?'onion':'half'});for(let i=0;i<8;i++){const a=TAU*i/8,rr=R*.55,yy=y+R*.95*Math.sin(Math.acos(.55))+.02;ring(B,'glass',.14,.14,yy,yy+.08,6,{cx:cx+rr*Math.cos(a),cz:cz+rr*Math.sin(a),cap:true})}}
// 浴場(幅14m・奥行き24m): 型 a=大きな冷の間と2つの温の間と熱の間・型 b=冷の間と、3つの丸屋根の熱の間
function hammam(B,c,t){const s=MST[c],hh=c==='in'?6:5.2;box(B,s.W,8,8.6,3,0,0,10.5);onZ(B,c==='mea'?'tile_turq':s.T,12,1,0,0,pa(5,7.2));onZ(B,DK,12.02,1,0,0,pa(3.8,6.4));onZ(B,s.DR,12.04,1,0,0,rect(1.8,2.8));crown(B,c,8,3,8.6,0,10.5);
 if(t==='a'){box(B,s.W,14,hh+1,12,0,0,3);crown(B,c,14,12,hh+1,0,3);ring(B,s.W,5.6,5.6,hh+1.4,hh+2.6,16,{cz:3});starDome(B,c,5.4,hh+2.6,0,3);box(B,s.W,12,hh,9,0,0,-7.5);crown(B,c,12,9,hh,0,-7.5);
  for(const sx of[-1,1])starDome(B,c,2.5,hh+.4,sx*3.2,-5.4);starDome(B,c,3.2,hh+.4,0,-9.4)}
 else{box(B,s.W,12,hh+1,10,0,0,4);crown(B,c,12,10,hh+1,0,4);ring(B,s.W,4.6,4.6,hh+1.4,hh+2.4,16,{cz:4});starDome(B,c,4.4,hh+2.4,0,4);box(B,s.W,14,hh,13,0,0,-5.5);crown(B,c,14,13,hh,0,-5.5);
  for(const sx of[-1,0,1])starDome(B,c,sx?2.6:3.4,hh+.4,sx*4.6,-5.5)}
 if(c==='mea')badgir(B,5.5,hh+1.1,-10,3.4,2);if(c==='in')for(const sx of[-1,1])chhatri(B,sx*5.6,hh+.6,-10.6,.9)}
function plazaS(B,c){const s=MST[c];box(B,s.F,20,.05,7,0,0,0);ring(B,'marble',1.6,1.6,.05,.7,8,{ph:PI/8,cap:true});ring(B,WT,1.35,1.35,.7,.72,8,{ph:PI/8,cap:true});for(const sx of[-1,1]){box(B,s.W,3.6,.5,.7,sx*6.5,.05,-2.4);c==='mea'?palm(B,sx*7,1.6,6):cypress(B,sx*8.6,1.6,5.5)}}
// 見物の高殿(広場の奥・幅14m・奥行き10m)
function pavilion(B,c){const s=MST[c];
 if(c==='me'){box(B,s.W,14,6,10,0,0,0);for(let i=0;i<4;i++)onZ(B,DK,5,1,-5.25+i*3.5,0,pa(2.4,4.4));box(B,s.T,14.6,.4,10.6,0,6,0);box(B,'plaster',12,5.4,8,0,6.4,0);for(let i=0;i<5;i++)onZ(B,'win_mashrabiya',4,1,-4.8+i*2.4,7.6,rect(1.4,2.4));
  for(let i=0;i<4;i++)onX(B,'win_mashrabiya',i<2?6:-6,i<2?1:-1,i%2?1.8:-1.8,7.6,rect(1.4,2.4));hipRoof(B,'roof_slate_grey',4,6,11.8,3,1.2,'x');return}
 if(c==='mea'){box(B,'mud',14,12,7,0,0,-1.5);onZ(B,'tile_turq',2,1,0,0,pa(4.6,7.6));onZ(B,DK,2.02,1,0,0,pa(3.4,6.8));onZ(B,'door_mea_palm',2.04,1,0,0,rect(1.8,2.8));box(B,'mud',14,12,3,0,0,3.5);box(B,'plank',14,.4,10,0,12,0);
  for(let i=0;i<5;i++)for(const z of[4.4,-.4]){const x=-6+i*3,k=3;for(let j=0;j<k;j++)ring(B,TM,.3,.28,12.4+j*2.2,12.4+(j+1)*2.2-.06,8,{cx:x,cz:z});box(B,'paint_red',.9,.35,.9,x,18.6,z)}
  box(B,'plank',14.4,.5,6,0,19,2);box(B,'mud',14,6.4,4,0,12.4,-3);crown(B,'mea',14,4,18.8,0,-3);onZ(B,'tile_turq',-1,1,0,12.8,pa(3,4.6));return}
 box(B,'sandstone',14,7,10,0,0,0);for(let i=0;i<5;i++)onZ(B,DK,5,1,-5.6+i*2.8,0,pa(1.8,3.6));box(B,'sandstone',5,3.6,1.6,0,7,5.8);onZ(B,'win_in_jharokha',6.6,1,0,7.3,rect(4,2.6));box(B,'marble',6,.3,2.4,0,10.6,5.8);dome(B,'marble',2.4,10.9,{cz:5.4,kind:'onion',n:12});
 box(B,'sandstone',12,5,8,0,7,-.5);for(let i=0;i<4;i++)onZ(B,'win_in_jharokha',3.5,1,i<2?-4.6+i*1.6:1.4+(i-2)*1.6+1.6,8.2,rect(1.1,1.4));const t=crown(B,'in',12,8,12,0,-.5);for(const sx of[-1,1])for(const sz of[-1,1])chhatri(B,sx*4.6,t,-.5+sz*2.6,1.2);chhatri(B,0,t,-.5,1.8)}
// 広場の地面(46×66m): 型 a=ポロの場(両端のゴールの柱)・型 b=市の日(布の屋根の屋台の列)
function maidan(B,c,t){box(B,c==='mea'?'earth':'gravel',46,.05,66,0,0,0);
 if(t==='a'){for(const sz of[-1,1])for(const sx of[-1,1])box(B,c==='in'?'sandstone':'stone_cut',.7,3,.7,sx*3,0,sz*30);return}
 const CL=['cloth_a','cloth_b','cloth_c','cloth_d','cloth_e'];let k=0;for(const sx of[-1,1])for(const xx of[11,17])for(let i=0;i<6;i++){const x=sx*xx,z=-25+i*10;for(const ox of[-1.4,1.4])for(const oz of[-1.4,1.4])box(B,TM,.12,2.2,.12,x+ox,0,z+oz);
  plate(B,CL[k++%5],rect(3.4,3.4),[x,2.4,z+1.7],[1,0,0],[0,.2,-1]);box(B,'barrel',.6,.8,.6,x+.8,0,z-.5)}}
function maidanPool(B,c){box(B,c==='mea'?'mud':'marble',6,.6,24,0,0,0);box(B,WT,5.2,.02,23.2,0,.6,0);for(let i=0;i<4;i++)ring(B,'marble',.2,.14,.6,1.4,6,{cz:-9+i*6})}
// ================= 部品の登録(文化ごと) =================
const ids=[];const P=(id,nm,ds,md,fn)=>{part(id,nm,ds,md,fn);ids.push(id)};
// 屋敷: 中 26×32m(棟5m・2階・主屋16×10m)/大 36×46m(棟6m・2階・主屋24×14m・中庭は十字の水路の庭)
// 学院: 中 28×34m(棟5m・2階・左右の棟は2つに分けて真ん中にイーワーン)/大 38×48m(棟6m・門の左右に塔)
// 砦: 中 30×34m(表と奥の城壁・左右の兵の棟・奥に主塔・四隅の塔)/大 40×46m
const MD={mn:{M:{gw:6,gh:9,gd:5,fl:10,sl:27,r:5,hw:16,hd:10,cw:16,cd:17},L:{gw:8,gh:11,gd:6,fl:14,sl:40,r:6,hw:24,hd:14,cw:24,cd:26}},
 ln:{M:{gw:8,gh:13,gd:6,fl:10,sg:11,iw:7,r:5,hw:18,hd:12,cw:18,cd:17},L:{gw:10,gh:16,gd:7,fl:14,sg:16.5,iw:9,r:6,hw:26,hd:14,cw:26,cd:28}},
 bk:{M:{gw:10,gh:10,gd:6,fl:10,sl:28,bl:30,r:5,cw:20,cd:28},L:{gw:12,gh:12,gd:7,fl:14,sl:40,bl:40,r:6,cw:28,cd:36}}};
for(const c of MCU){const n=CN(c);
 for(const st of['M','L']){const big=st==='L',sz=big?'大':'中';let D=MD.mn[st];
  P(`mnM_${c}_${st}_gate`,`屋敷の門(${n}・${sz})`,`幅${D.gw}m・高さ${D.gh}mの門、奥まった尖ったアーチと戸`,`${n}の屋敷の門`,B=>portal(B,c,D.gw,D.gh,D.gd));
  P(`mnM_${c}_${st}_front`,`屋敷の表の棟(${n}・${sz})`,`長さ${D.fl}m・奥行き${D.r}mの2階の棟`,`${n}の屋敷の表の棟`,B=>range(B,c,D.fl,D.r,2));
  P(`mnM_${c}_${st}_side`,`屋敷の脇の棟(${n}・${sz})`,`長さ${D.sl}m・奥行き${D.r}mの2階の棟`,`${n}の屋敷の脇の棟`,B=>range(B,c,D.sl,D.r,2));
  for(const [k,nm,ds,md,fn] of HOUSE[c]){const DD=D;P(`mnM_${c}_${st}_main_${k}`,`${nm}(${sz})`,`${DD.hw}×${DD.hd}m の${ds}`,md,B=>fn(B,DD.hw,DD.hd,big))}
  {const DD=D;P(`mnM_${c}_${st}_court`,`屋敷の中庭(${n}・${sz})`,big?`${DD.cw}×${DD.cd}mの十字の水路の庭と4本の木`:`${DD.cw}×${DD.cd}mの敷石か土の中庭`,big?'チャハル・バーグの庭':'屋敷の中庭',B=>big?garden(B,c,DD.cw,DD.cd):court(B,c,DD.cw,DD.cd))}
  D=MD.ln[st];{const DD=D;
  P(`lnM_${c}_${st}_gate`,`学院の門(${n}・${sz})`,`幅${DD.gw}m・高さ${DD.gh}mの高い門`,`${n}のマドラサの門`,B=>portal(B,c,DD.gw,DD.gh,DD.gd));
  P(`lnM_${c}_${st}_front`,`学院の表の棟(${n}・${sz})`,`長さ${DD.fl}m・奥行き${DD.r}mの2階の学生の部屋`,`${n}のマドラサの部屋`,B=>range(B,c,DD.fl,DD.r,2));
  P(`lnM_${c}_${st}_side`,`学院の脇の棟(${n}・${sz})`,`長さ${DD.sg}m・奥行き${DD.r}mの2階の学生の部屋`,`${n}のマドラサの部屋`,B=>range(B,c,DD.sg,DD.r,2));
  P(`lnM_${c}_${st}_iwan`,`学院の脇のイーワーン(${n}・${sz})`,`幅${DD.iw}m・高さ${big?12:10}mの中庭に向く高いアーチの間`,`${n}のマドラサの4つのイーワーン`,B=>iwan(B,c,DD.iw,big?12:10,DD.r));
  for(const [k,nm,ds,md,fn] of MAIN[c])P(`lnM_${c}_${st}_main_${k}`,`${nm}(${sz})`,`${DD.hw}×${DD.hd}m、${ds}`,md,B=>fn(B,c,DD.hw,DD.hd,big));
  P(`lnM_${c}_${st}_court`,`学院の中庭(${n}・${sz})`,`${DD.cw}×${DD.cd}mの中庭`,'マドラサの中庭',B=>court(B,c,DD.cw,DD.cd))}
  D=MD.bk[st];{const DD=D;
  P(`bkM_${c}_${st}_gate`,`砦の門(${n}・${sz})`,`幅${DD.gw}m・高さ${DD.gh}mの門と左右の塔`,`${n}の砦の門`,B=>fortGate(B,c,DD.gw,DD.gh,DD.gd));
  P(`bkM_${c}_${st}_front`,`砦の表の城壁(${n}・${sz})`,`長さ${DD.fl}m・高さ${big?10:8.5}m・厚さ3mの城壁、胸壁と矢狭間`,`${n}の砦の城壁`,B=>wallSeg(B,c,DD.fl,big?10:8.5,3));
  P(`bkM_${c}_${st}_side`,`砦の兵の棟(${n}・${sz})`,`長さ${DD.sl}m・奥行き${DD.r}mの1階の兵の部屋`,`${n}の砦の兵舎`,B=>range(B,c,DD.sl,DD.r,1));
  P(`bkM_${c}_${st}_back`,`砦の奥の城壁(${n}・${sz})`,`長さ${DD.bl}m・高さ${big?10:8.5}m・厚さ3mの城壁`,`${n}の砦の城壁`,B=>wallSeg(B,c,DD.bl,big?10:8.5,3));
  for(const t of['a','b'])P(`bkM_${c}_${st}_keep_${t}`,`砦の主塔(${n}・${sz}・${{me:{a:'四角',b:'丸'},mea:{a:'すぼまる土の塔',b:'風の塔のある四角'},in:{a:'四隅の稜堡と小亭',b:'丸い塔と見張りの間'}}[c][t]})`,{me:{a:'切石の四角い主塔と胸壁の持ち送り',b:'切石の丸い主塔と胸壁'},mea:{a:'すぼまる四角い土の塔と三角の窓と白い帯、四隅の小さな塔',b:'四角い土の塔と鋸歯の胸壁と風の塔'},in:{a:'砂岩の四角い主塔と四隅の丸い稜堡、頂の小亭',b:'砂岩の丸い塔と上の張り出し窓の見張りの間と小亭'}}[c][t],`${n}の砦の主塔`,B=>keep(B,c,t,big));
  P(`bkM_${c}_${st}_yard`,`砦の練兵場(${n}・${sz})`,`${DD.cw}×${DD.cd}mの土の庭`,'砦の練兵場',B=>box(B,'lot_dirt',DD.cw,.05,DD.cd,0,0,0))}
  P(st==='M'?`spM_${c}_M_hammam_a`:`spM_${c}_L_ground_a`,st==='M'?`浴場(${n}・大きな冷の間)`:`広場の地面(${n}・ポロの場)`,st==='M'?'幅14m・奥行き24m、表の門、星の明かり取りのある大きな丸屋根の冷の間、奥の温の間と熱の間の丸屋根':'46×66mの地面と両端のポロのゴールの柱',st==='M'?`${n}の町のハマム`:'イスファハーンのナクシェ・ジャハーン広場のポロ',B=>st==='M'?hammam(B,c,'a'):maidan(B,c,'a'));
  P(st==='M'?`spM_${c}_M_hammam_b`:`spM_${c}_L_ground_b`,st==='M'?`浴場(${n}・3つの丸屋根の熱の間)`:`広場の地面(${n}・市の日)`,st==='M'?'幅14m・奥行き24m、表の門、丸屋根の冷の間と3つの丸屋根の熱の間':'46×66mの地面と布の屋根の屋台24の列',st==='M'?`${n}の町のハマム`:'広場の市の日',B=>st==='M'?hammam(B,c,'b'):maidan(B,c,'b'))}
 P(`mnM_${c}_pool`,`屋敷の池(${n})`,c==='me'?'八角の水盤と噴水':c==='mea'?'四角い池と土の縁':'細長い池と噴水の列','屋敷の中庭の池',B=>pool(B,c,false));
 P(`lnM_${c}_pool`,`学院の中庭の池(${n})`,c==='me'?'八角の水盤と噴水':c==='mea'?'四角い池と土の縁':'細長い池と噴水の列','マドラサの中庭の池',B=>pool(B,c,false));
 P(`lnM_${c}_L_minaret`,`学院の塔(${n})`,c==='me'?'細い丸い塔(高さ30m)':c==='mea'?'すぼまる土の塔(高さ22m)':'砂岩の八角の塔と小亭(高さ28m)',c==='me'?'オスマンのマドラサのミナレット':c==='mea'?'砂漠の町のミナレット':'ムガルのミナレット',B=>c==='me'?minPencil(B,30):c==='mea'?minMud(B,22):minMughal(B,28));
 P(`bkM_${c}_tower`,`砦の角の塔(${n})`,'径5m・高さ10mの丸い塔と胸壁',`${n}の砦の角の塔`,B=>cornerTower(B,c));
 P(`bkM_${c}_well`,`砦の井戸(${n})`,'丸い井戸と木の釣瓶の枠、水桶','砦の井戸',B=>well(B,c));
 P(`spM_${c}_M_plaza`,`浴場の前の広場(${n})`,'20×7mの敷石と小さな水盤、腰掛けと木2本','浴場の前の広場',B=>plazaS(B,c));
 P(`spM_${c}_L_arc`,`広場のアーケードの店(${n}・長い棟)`,'長さ74m・奥行き4mの1階の店のアーケード','ナクシェ・ジャハーン広場のアーケード',B=>range(B,c,74,4,1,{domes:c==='me'}));
 P(`spM_${c}_L_front`,`広場のアーケードの店(${n}・表)`,'長さ18m・奥行き4mの1階の店のアーケード','広場のアーケード',B=>range(B,c,18,4,1,{domes:c==='me'}));
 P(`spM_${c}_L_back`,`広場のアーケードの店(${n}・奥)`,'長さ16m・奥行き4mの1階の店のアーケード','広場のアーケード',B=>range(B,c,16,4,1,{domes:c==='me'}));
 P(`spM_${c}_L_gate`,`広場の門(${n})`,'幅10m・高さ13mの門','広場の門(ケイサリーエの門)',B=>portal(B,c,10,13,6));
 P(`spM_${c}_L_pavilion`,c==='me'?'見物の高殿(キョシュク)':c==='mea'?'見物の高殿(アーリー・カープー)':'見物の窓の殿(ジャロカ)',c==='me'?'14×10m、石の1階のアーチ、上の漆喰の格子窓の間と大きな軒の鉛の寄棟屋根':c==='mea'?'14×10mの土の高い館、青緑の門、上の木の柱のターラールと板の屋根':'14×10mの砂岩の2階の殿、大きな張り出し窓と白い丸屋根、屋上の小亭5つ',c==='me'?'イスタンブルのアライ・キョシュク':c==='mea'?'イスファハーンのアーリー・カープー宮':'ムガルとラージプートの宮の見物の窓',B=>pavilion(B,c));
 P(`spM_${c}_L_pool`,`広場の池(${n})`,'6×24mの長い池と噴水4つ','広場の真ん中の池',B=>maidanPool(B,c))}
export const TOWNBIG_KIT11_IDS=Object.freeze(ids);
