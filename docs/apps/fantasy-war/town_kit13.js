// バリエーション追加の第13回(12-17 ユーザー指示「進めて」=店を除くと4軒の5文化の5軒目)。
// ギリシャ・日本・砂漠・ローマ・ロシアに、高さ・平面の変わる5軒目を足す。
// 実物の写真・資料を確認してから作った(各部品の注釈)。材料キーは共通の表(parts_common.js)のものだけ。
// 原点=地面の真ん中・表=+Z・単位m・格子1マス2m・階高2.6m。
import {box,rod,ring,plate,X,Y,archPts,part} from './fantasy_kit1.js';
// 切妻屋根(軒 y=0・棟はx向き・妻の三角つき)。town_kit6.js の gable と同じ作り
function gable(B,k,w,d,rise,ov,gk,y0=0){const a=w/2+ov,c=d/2+ov;
 const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
 q([-a,y0,c],[a,y0,c],[a,y0+rise,0],[-a,y0+rise,0]);q([a,y0,-c],[-a,y0,-c],[-a,y0+rise,0],[a,y0+rise,0]);
 if(gk)[-1,1].forEach(s=>plate(B,gk,[[-d/2,0],[d/2,0],[0,rise*.92]],[s*(w/2-.04),y0,0],[0,0,1],[0,1,0]));
 box(B,k,w+2*ov+.3,.24,.44,0,y0+rise-.06,0,0,'')}
// 胸壁(平屋根のふち)。y=屋根面
function parapet(B,k,w,d,y,h,t=.3){box(B,k,w,h,t,0,y,d/2-t/2);box(B,k,w,h,t,0,y,-d/2+t/2);
 box(B,k,t,h,d,w/2-t/2,y,0);box(B,k,t,h,d,-w/2+t/2,y,0)}
// 小さい窓(暗がり+まぐさ)。原点=下の真ん中、面は+z向き。ryで回す
function smallWin(B,k,w,h,x,y,z,ry=0){const c=Math.cos(ry),sn=Math.sin(ry);
 const q=(kk,x0,x1,y0,y1)=>{const P=(xx,yy)=>[x+xx*c,yy,z-xx*sn];
  B.two(kk,P(x0,y0),P(x1,y0),P(x1,y1));B.two(kk,P(x0,y0),P(x1,y1),P(x0,y1))};
 q('dark',-w/2,w/2,y,y+h);q(k,-w/2-.12,w/2+.12,y+h,y+h+.14)}

// ギリシャ: マニ半島の石の塔の家(キシメニア)。細く高い石の塔で開口は少なく、
// 防衛と暑さ避けを兼ねる。4階建てが普通で、外階段で上の階へ入る例もある
// (ヴァシアの塔の家の写真、ArchDaily のマニの塔の家の説明。石積み・小さい窓・平らな屋上)。
part('gr_tower','マニの石の塔の家','石積みの4階の塔・小さい窓・青い戸・胸壁の屋上','ギリシャの塔の家',B=>{
 box(B,'rubble',4.4,.5,4.4,0,0,0);
 box(B,'rubble',4.2,10.4,4.2,0,.5,0);
 [3.1,5.7,8.3].forEach(y=>box(B,'stone_cut',4.34,.2,4.34,0,y,0,0,''));
 box(B,'stone_cut',4.5,.24,4.5,0,10.9,0,0,'');
 parapet(B,'rubble',4.2,4.2,11.14,.55,.32);
 plate(B,'paint_blue',archPts(.95,1.95),[-.9,.5,2.14],X,Y);
 box(B,'stone_cut',1.3,.16,.3,-.9,.34,2.2,0,'');
 smallWin(B,'stone_cut',.55,.8,.95,2.2,2.12);smallWin(B,'stone_cut',.55,.8,-.95,4.8,2.12);
 smallWin(B,'stone_cut',.6,.9,.95,7.4,2.12);smallWin(B,'stone_cut',.6,.9,0,9.7,2.12);
 smallWin(B,'stone_cut',.55,.8,.9,4.8,-2.12,Math.PI);smallWin(B,'stone_cut',.6,.9,-.9,9.7,-2.12,Math.PI);
 smallWin(B,'stone_cut',.55,.8,2.12,7.4,0,Math.PI/2);smallWin(B,'stone_cut',.55,.8,-2.12,4.8,0,-Math.PI/2);
 smallWin(B,'stone_cut',.6,.9,2.12,9.7,.8,Math.PI/2);smallWin(B,'stone_cut',.6,.9,-2.12,9.7,-.8,-Math.PI/2)});

// 日本: 曲り家の馬屋の翼棟。母屋に直角に突き出し、L字平面になる。馬屋は土間と一体で、
// 竈の暖気が馬を温める(遠野ふるさと村の南部曲り家の写真と説明。茅葺き・大きな引き戸・小さい窓)。
// 棟はx向き。表(+Z=長い側)は中庭を向き、直角に置く時はry=90で回す
part('jp_stable','曲り家の馬屋の翼棟','土壁と板の壁・茅の切妻・大きな引き戸・小さい窓','日本の曲り家',B=>{
 box(B,'stone_cut',6.3,.4,4.7,0,0,0);
 box(B,'plaster',6,2.6,4.4,0,.4,0);
 box(B,'plank',6.06,1.0,4.46,0,.4,0,0,'');
 for(let i=0;i<5;i++)box(B,'timber',.2,2.6,.12,-2.9+i*1.45,.4,2.24,0,'');
 box(B,'timber',6.16,.24,.16,0,2.76,2.25,0,'');
 box(B,'door_wood',1.9,2.05,.1,-1.2,.4,2.26,0,'');
 box(B,'timber',2.1,.16,.14,-1.2,2.48,2.28,0,'');
 smallWin(B,'timber',.7,.7,1.7,1.5,2.24);
 smallWin(B,'timber',.7,.7,-1.7,1.5,-2.24,Math.PI);smallWin(B,'timber',.7,.7,1.7,1.5,-2.24,Math.PI);
 smallWin(B,'timber',.7,.7,3.02,1.5,0,Math.PI/2);smallWin(B,'timber',.7,.7,-3.02,1.5,0,-Math.PI/2);
 gable(B,'thatch',6,4.4,2.3,.85,'plaster',3.0)});

// 砂漠: シバームの日干し煉瓦の塔状住居。5〜7階建てで、下の階は倉庫、住まいは上の階。
// 上の階は石灰で白く塗り、窓は小さく格子が入る(UNESCOのシバームの説明と写真)。
part('mea_tower','シバームの土の塔状住居','日干し煉瓦の4階・白い最上階・小さい窓の列・彫刻の戸','砂漠の塔状住居',B=>{
 box(B,'mud',6.4,.5,6.4,0,0,0);
 box(B,'mud',6,7.8,6,0,.5,0);
 box(B,'paint_white',6,2.6,6,0,8.3,0);
 [3.1,5.7,8.3].forEach(y=>box(B,'mud|0.88',6.16,.22,6.16,0,y,0,0,''));
 box(B,'paint_white',6.3,.24,6.3,0,10.9,0,0,'');
 parapet(B,'paint_white',6,6,11.14,.5,.32);
 box(B,'door_wood',1.15,2.25,.1,-1.6,.5,3.04,0,'');
 box(B,'timber',1.45,.2,.16,-1.6,2.78,3.06,0,'');
 for(let i=0;i<3;i++)box(B,'timber',.09,2.25,.05,-1.95+i*.35,.5,3.1,0,'');
 [1.8,4.4,7.0,9.6].forEach((y,f)=>{
  [-1.9,0,1.9].forEach(x=>{if(f===0&&x<0)return;smallWin(B,'timber',.6,.85,x,y,3.04)});
  [-1.9,1.9].forEach(x=>smallWin(B,'timber',.6,.85,x,y,-3.04,Math.PI));
  smallWin(B,'timber',.6,.85,3.04,y,0,Math.PI/2);smallWin(B,'timber',.6,.85,-3.04,y,0,-Math.PI/2)});
 for(let i=0;i<6;i++)box(B,'timber',.15,.15,.7,-2.5+i,10.35,3.15,0,'')});

// ローマ: ヴィラの角の塔(リザリート)。正面の両角に塔状の張り出しを置き、間に柱廊を通す形が
// ライン地方のヴィラに多い(フラウエンタール・ホルストゥムのヴィラの説明。2階建て・瓦屋根・漆喰の壁)。
part('rm_tower','ヴィラの角の塔','漆喰の2階の塔・煉瓦の帯・瓦の寄棟・小さい窓','ローマのヴィラ',B=>{
 box(B,'rubble',3.9,.4,3.9,0,0,0);
 box(B,'plaster_ochre',3.6,7.0,3.6,0,.4,0);
 [2.9,5.5].forEach(y=>box(B,'brick_red',3.78,.26,3.78,0,y,0,0,''));
 box(B,'stone_cut',3.9,.24,3.9,0,7.4,0,0,'');
 const q=(p1,p2,p3,p4)=>{B.two('tile_red',p1,p2,p3);B.two('tile_red',p1,p3,p4)};
 q([-2.25,7.64,2.25],[2.25,7.64,2.25],[.8,9.5,0],[-.8,9.5,0]);
 q([2.25,7.64,-2.25],[-2.25,7.64,-2.25],[-.8,9.5,0],[.8,9.5,0]);
 q([2.25,7.64,2.25],[2.25,7.64,-2.25],[.8,9.5,0],[.8,9.5,0]);
 q([-2.25,7.64,-2.25],[-2.25,7.64,2.25],[-.8,9.5,0],[-.8,9.5,0]);
 box(B,'tile_red',2.1,.22,.42,0,9.42,0,0,'');
 plate(B,'door_wood',archPts(.95,1.95),[0,.4,1.84],X,Y);
 [3.6,6.2].forEach(y=>{smallWin(B,'stone_cut',.7,1.0,0,y,1.84);
  smallWin(B,'stone_cut',.7,1.0,0,y,-1.84,Math.PI);
  smallWin(B,'stone_cut',.7,1.0,1.84,y,0,Math.PI/2);
  smallWin(B,'stone_cut',.7,1.0,-1.84,y,0,-Math.PI/2)})});

// ロシア: 2棟のイズバをつなぐ玄関棟セーニ。暖房のない土間で、道具や食料を置き、
// 夏は寝室にもなる。北では住居と納屋を1つの屋根の下にまとめる形が発達した
// (イズバの構造の説明。丸太の壁・板の切妻・小さい窓)。
part('iz_seni','玄関棟セーニ','丸太の壁・板の切妻・戸と小さい窓(2棟をつなぐ)','イズバ',B=>{
 box(B,'rubble',3.7,.5,4.7,0,0,0);
 box(B,'timber|1.1',3.4,2.5,4.4,0,.5,0);
 for(let i=0;i<4;i++){const y=.5+i*.625;
  box(B,i%2?'timber|1.3':'timber|1.5',3.52,.58,.1,0,y,2.23,0,'');
  box(B,i%2?'timber|1.3':'timber|1.5',3.52,.58,.1,0,y,-2.23,0,'')}
 box(B,'door_wood',.95,1.85,.09,0,.5,2.3,0,'');
 box(B,'paint_white',1.2,.16,.12,0,2.38,2.32,0,'');
 smallWin(B,'paint_white',.55,.6,1.05,1.7,2.28);
 smallWin(B,'paint_white',.55,.6,-1.05,1.7,-2.28,Math.PI);
 const y=3.0,rise=1.5;
 [-1,1].forEach(s=>{const A=[-2.25,y,s*2.8],Bp=[2.25,y,s*2.8],Cc=[2.25,y+rise,0],D=[-2.25,y+rise,0];
  B.two('plank|0.8',A,Bp,Cc);B.two('plank|0.8',A,Cc,D)});
 [-1,1].forEach(s=>plate(B,'plank',[[-2.2,0],[2.2,0],[0,rise*.92]],[s*1.66,y,0],[0,0,1],[0,1,0]));
 box(B,'timber',4.8,.2,.34,0,y+rise-.05,0,0,'')});

export const TOWN_KIT13_IDS=['gr_tower','jp_stable','mea_tower','rm_tower','iz_seni'];
