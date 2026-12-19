// 街の大きな建物の部品 第12回: 政・交易・宿・異世界の族(光の評議の館・水晶の市と溶岩の鍛冶の市と木の市・白亜の宿と影の宿と森の宿。12-19・項目 m-townparts・仕様 parts_spec.html 0-17-12)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の CivicFantasy・TradeFantasy・InnFantasy(親の基準クラス「物」の派生)。
// 異世界の3つの文化は、第4回(光・影・森の神殿)と同じ建て方の言葉で作る(塗り替えない。役の名前に文化を入れる):
//   fant(白亜・光) = 白い切石と大理石の柱、青い屋根、水晶の頂。細い円い塔。整った中庭と池
//   dark(黒い石・影) = 黒い石の段の台と黒曜石の棘、溶岩の火と流れ、深紅の旗。四角くすぼまる塔
//   wood(木と石・森) = 大樹と茅と板の長い館と円い館、巨石の門(三石塔)、焚き火の輪。土と草の地面
// 手本(文章の資料・形の考え方だけ): 白亜=古代ギリシャのストア(柱廊の市)とブーレウテリオン(評議の館)・トロス/黒い石=メソポタミアのジッグラトと城門/
//   木と石=北欧のロングハウスと鉄器時代の円形の家・ストーンヘンジの三石塔。異世界らしさは水晶・溶岩・大樹で出す。
// 形の道具は townbig_kit4.js(木・水晶・柱・段の台・棘)。原点: 部品の真ん中の地面・表=+Z・単位m。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {dome} from './townbig_kit3.js';
import {tree,crys,col,stepsQ,spike,archP,roofZ,roofX,gableZ,gableX} from './townbig_kit4.js';
const PI=Math.PI,TAU=2*PI,Z=[0,0,1];
const rect=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
const onZ=(B,k,z,s,x,y,pts)=>plate(B,k,pts,[x,y,z+s*.04],X,Y),onX=(B,k,x,s,z,y,pts)=>plate(B,k,pts,[x+s*.04,y,z],Z,Y);
// 材料
export const FM={W:'ashlar_cream',M:'marble',R:'slate_blue',C:'ice',GL:'glass_fant_crystal',DF:'door_fant_crystal',PV:'flag_grey|1.25',
 S1:'stone_rough|0.5',OB:'obsidian',RD:'roof_dark',LV:'lava',BN:'plaster',IR:'iron',DK:'dark',FL:'flag_rough|0.5',BAN:'flag_crimson',
 BK:'bark',LF:'leaf',TH:'thatch',PL:'plank',TM:'timber',RS:'wall_mossy',GR:'lot_grass',PD:'road_dirt'};
const F=FM;
// ==================== 白亜(fant) ====================
// 館: 2段の大理石の台・白い壁・水晶の窓。屋根 gable=青い切妻と前の柱廊/dome=太鼓の上の青い丸屋根と頂の水晶/two=2階の切妻
export function fHall(B,w,d,h,type){const fl=stepsQ(B,F.M,w+2,d+2,2,.4,.5),n=Math.max(2,Math.round(w/3.2));box(B,F.W,w,h,d,0,fl,0);
 for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n;onZ(B,F.GL,d/2,1,x,fl+1.2,archP(1.2,Math.min(3.4,h*.45)));onZ(B,F.GL,-d/2,-1,x,fl+1.2,archP(1.2,Math.min(3.4,h*.45)));if(type==='two')onZ(B,F.GL,d/2,1,x,fl+h*.58,archP(1,2.2))}
 const m=Math.max(1,Math.round(d/3.4));for(let i=0;i<m;i++){const z=-d/2+d*(i+.5)/m;for(const s of[-1,1])onX(B,F.GL,s*w/2,s,z,fl+1.2,archP(1.1,Math.min(3,h*.4)))}
 onZ(B,F.DF,d/2+.01,1,0,fl,rect(1.8,3));const top=fl+h;
 if(type==='dome'){box(B,F.M,w+.4,.6,d+.4,0,top,0);const R=Math.min(w,d)*.32;ring(B,F.W,R+.3,R+.3,top+.6,top+2.2,20);dome(B,F.R,R,top+2.2,{n:20,fin:false});crys(B,0,top+2.2+R*.9,0,R*.14,R*.7);
  for(let i=0;i<4;i++){const x=-w*.3+w*.2*i;col(B,F.M,x,d/2+1.4,fl,h*.85,.3)}box(B,F.M,w*.7,.6,2.6,0,fl+h*.85,d/2+1.1);return}
 box(B,F.M,w+.4,.4,d+.4,0,top,0);roofX(B,F.R,d/2,top+.4,d*.32,-w/2-.3,w/2+.3,.5);for(const s of[-1,1])gableX(B,F.W,d/2,top+.4,d*.32,s*(w/2+.05));
 const pc=type==='two'?0:Math.max(4,Math.round(w/3.6));for(let i=0;i<pc;i++)col(B,F.M,-w*.36+w*.72*i/(pc-1),d/2+1.6,fl,h*.9,.3);
 if(pc){box(B,F.M,w*.8,.6,3,0,fl+h*.9,d/2+1.2);plate(B,F.W,[[-w*.4,0],[w*.4,0],[0,1.8]],[0,fl+h*.9+.6,d/2+2.71],X,Y)}}
// 細い円い塔(半径 r・高さ h): 大理石の台・白い円柱・大理石の帯・青い円すい屋根・頂の水晶
export function fTower(B,r,h){box(B,F.M,2*r+.6,1,2*r+.6,0,0,0);ring(B,F.W,r,r*.9,1,h,12);ring(B,F.M,r*1.15,r*1.15,h,h+.5,12,{cap:true});ring(B,F.R,r*1.1,0,h+.5,h+.5+r*2.4,12);crys(B,0,h+.3+r*2.4,0,r*.22,r*1.2);
 for(let i=0;i<3;i++)onZ(B,F.GL,r*.95,1,0,h*(.35+.22*i),archP(.6,1.4))}
// 門: 2つの白い柱の塔と大理石の梁、上に水晶(幅 w・高さ h・奥行き1.8m)
export function fGate(B,w,h){for(const s of[-1,1]){box(B,F.W,2,h,1.8,s*(w/2-1),0,0);ring(B,F.R,1.3,0,h,h+2.4,4,{cx:s*(w/2-1),ph:PI/4});crys(B,s*(w/2-1),h+2.1,0,.25,1.2)}
 box(B,F.M,w-3.8,1.2,1.6,0,h-1.6,0);plate(B,F.M,[[-(w-4)/2,0],[(w-4)/2,0],[(w-4)/2,-1.1],[0,-.3],[-(w-4)/2,-1.1]],[0,h-1.6,.84],X,Y);crys(B,0,h-.4,0,.4,1.6)}
// 低い白い塀(長さ L)と大理石の笠と水晶の灯
export function fWall(B,L){box(B,F.W,L,1.8,.7,0,0,0);const n=Math.max(1,Math.round(L/5));for(let i=0;i<=n;i++){const x=-L/2+L*i/n;box(B,F.M,.9,.35,.9,x,1.8,0);if(i%2===0)crys(B,x,2.15,0,.18,.7)}}
export const fCourt=(B,w,d)=>box(B,F.PV,w,.08,d,0,0,0);
export function fPool(B,w,d){box(B,F.M,w,.6,d,0,0,0);box(B,'water_tex',w-.8,.02,d-.8,0,.6,0);box(B,F.M,1,.6,1,0,.6,0);crys(B,0,1.2,0,.35,1.6)}
// 柱廊(長さ L・奥行き d): 奥の白い壁・前の大理石の柱・青い片流れの屋根
export function fStoa(B,L,d){box(B,F.M,L,.3,d,0,0,0);box(B,F.W,L,4.6,.6,0,.3,-d/2+.3);const n=Math.round(L/3);for(let i=0;i<=n;i++)col(B,F.M,-L/2+.4+(L-.8)*i/n,d/2-.5,.3,4.4,.28);
 box(B,F.M,L,.5,d,0,4.7,0);plate(B,F.R,[[-L/2-.2,0],[L/2+.2,0],[L/2+.2,d+.6],[-L/2-.2,d+.6]],[0,5.2,d/2+.4],X,[0,.28,-1])}
// ==================== 黒い石(dark) ====================
// 段の館: 黒い石の段(tiers 段・1段 th)・黒曜石の戸口の枠・深紅の旗・頂の四隅の棘と火鉢
export function dHall(B,w,d,tiers,th){const top=stepsQ(B,F.S1,w,d,tiers,th,1.6);onZ(B,F.OB,d/2,1,0,0,archP(4.4,Math.min(th*.92,6)));onZ(B,F.DK,d/2+.02,1,0,0,archP(3,Math.min(th*.82,5.2)));
 for(const s of[-1,1])onZ(B,F.BAN,d/2,1,s*w*.3,th*.25,rect(1.4,th*.65));const tw=w-3.2*(tiers-1),td=d-3.2*(tiers-1);
 for(const sx of[-1,1])for(const sz of[-1,1])spike(B,F.OB,sx*(tw/2-.7),top,sz*(td/2-.7),.6,2.6);brazier(B,0,top,0,1)}
// 黒い高い館(切妻): 黒い石の壁と急な黒い屋根、溶岩の明かりの細い窓、妻の棘
export function dHallG(B,w,d,h){box(B,F.S1,w,h,d,0,0,0);const n=Math.max(2,Math.round(w/2.6));for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n;onZ(B,F.LV,d/2,1,x,1.4,archP(.7,h*.55));onZ(B,F.LV,-d/2,-1,x,1.4,archP(.7,h*.55))}
 onZ(B,F.OB,d/2+.01,1,0,0,archP(3,4.2));onZ(B,F.DK,d/2+.03,1,0,0,archP(2.2,3.6));roofX(B,F.RD,d/2,h,d*.75,-w/2-.3,w/2+.3,.5);for(const s of[-1,1]){gableX(B,F.S1,d/2,h,d*.75,s*(w/2+.02));spike(B,F.OB,s*(w/2-.3),h+d*.75-.4,0,.4,2.4)}}
// 四角くすぼまる塔(辺 s・高さ h): 溶岩の細い窓・頂の棘と火鉢
export function dTower(B,s,h){ring(B,F.S1,s/Math.SQRT2,s*.72/Math.SQRT2,0,h,4,{ph:PI/4,cap:true});for(let i=0;i<4;i++)for(const sz of[-1,1]){const y=2+i*(h-4)/4,hw=(s-.28*s*y/h)/2;onZ(B,F.LV,sz*hw,sz,0,y,rect(.3,1.4))}
 const t=s*.72/2;for(const sx of[-1,1])for(const sz of[-1,1])spike(B,F.OB,sx*(t-.3),h,sz*(t-.3),.35,1.8);brazier(B,0,h,0,.8)}
// 火鉢(鉄の脚と鉢と溶岩)。k=大きさ
export function brazier(B,x,y,z,k=1){ring(B,F.IR,.22*k,.22*k,y,y+.9*k,6,{cx:x,cz:z});ring(B,F.IR,.3*k,.7*k,y+.9*k,y+1.4*k,8,{cx:x,cz:z});ring(B,F.LV,.62*k,.62*k,y+1.22*k,y+1.32*k,8,{cx:x,cz:z,cap:true})}
// 門: 黒い石の2つの控えの塔と黒曜石の梁と棘、深紅の旗(幅 w・高さ h・奥行き3m)
export function dGate(B,w,h){for(const s of[-1,1]){box(B,F.S1,2.6,h,3,s*(w/2-1.3),0,0);spike(B,F.OB,s*(w/2-1.3),h,0,1.1,3);onZ(B,F.BAN,1.5,1,s*(w/2-1.3),h*.3,rect(1.4,h*.5))}box(B,F.OB,w-5,1.4,1.8,0,h-1.4,0);
 for(let i=0;i<3;i++)spike(B,F.OB,-(w-6)/2+(w-6)*i/2,h,0,.35,1.4)}
// 黒い城壁(長さ L・高さ h)と棘の胸壁
export function dWall(B,L,h){box(B,F.S1,L,h,1.2,0,0,0);const n=Math.max(2,Math.round(L/2.5));for(let i=0;i<n;i++)spike(B,F.OB,-L/2+L*(i+.5)/n,h,0,.35,1.3)}
export function dCourt(B,w,d){box(B,F.FL,w,.06,d,0,0,0);box(B,F.OB,1.4,.12,d*.8,0,.06,0);box(B,F.LV,.8,.02,d*.8-.4,0,.18,0)}
// ==================== 木と石(wood) ====================
// 長い館(幅 w・長さ d。棟は z の向き): 苔むした石の土台・板の壁・茅の屋根・妻の交差した板と戸
export function wLong(B,w,d){box(B,F.RS,w,.5,d,0,0,0);box(B,F.PL,w-.4,2.2,d-.4,0,.5,0);const rise=w*.62;roofZ(B,F.TH,w/2,2.7,rise,-d/2-.5,d/2+.5,.9);for(const s of[-1,1])gableZ(B,F.PL,w/2-.2,2.7,rise,s*(d/2-.2));
 onZ(B,'door_wood',d/2-.2,1,0,.5,rect(1.6,2.1));for(const s of[-1,1])rod(B,F.TM,[s*.3,2.7+rise-.2,d/2+.3],[-s*1.6,2.7+rise+1.2,d/2+.3],.12,.12)}
// 円い館(半径 r): 石の土台・板の壁・茅の円すい屋根・柱の戸口
export function wRound(B,r){ring(B,F.RS,r,r,0,.5,16,{cap:true});ring(B,F.PL,r*.95,r*.95,.5,3,16);ring(B,F.TH,r+.9,0,3-.5,3+r*1.05,16);box(B,F.TM,.3,2.4,.3,-.9,.5,r*.95+.3);box(B,F.TM,.3,2.4,.3,.9,.5,r*.95+.3);box(B,F.TM,2.4,.3,.4,0,2.9,r*.95+.3);onZ(B,'door_wood',r*.95,1,0,.5,rect(1.4,2.2))}
// 巨石の門(三石塔): 苔むした立石2本と上の横石
export function wGate(B,w){box(B,F.RS,1.4,4.6,1.2,-(w/2-.7),0,0);box(B,F.RS,1.4,4.6,1.2,w/2-.7,0,0);box(B,F.RS,w+.6,1,1.4,0,4.6,0)}
// 焚き火の輪: 石の輪・溶岩の火・丸太の三脚
export function wFire(B,r=1.6){for(let i=0;i<10;i++){const a=TAU*i/10;box(B,F.RS,.6,.5,.5,r*Math.cos(a),0,r*Math.sin(a),-a)}ring(B,F.LV,r*.6,r*.6,0,.15,10,{cap:true});for(let i=0;i<3;i++){const a=TAU*i/3;rod(B,F.TM,[r*.8*Math.cos(a),0,r*.8*Math.sin(a)],[0,2.2,0],.1,.1)}}
// 屋台(木の柱と茅の屋根・板の台と樽)。幅4m・奥行き3m・高さ4m。表=+Z
function wStall(B){for(const x of[-1.8,1.8])for(const z of[-1.3,1.3])box(B,F.TM,.25,2.4,.25,x,0,z);box(B,F.PL,3.8,.9,.7,0,0,1.1);roofZ(B,F.TH,2.2,2.4,1.4,-1.8,1.8,.3);for(const s of[-1,1])gableZ(B,F.PL,2.2,2.4,1.4,s*1.7);box(B,'barrel',.7,.9,.7,1.2,0,-.6)}
// ==================== 部品(政・交易・宿) ====================
const ids=[];const P=(id,nm,ds,md,fn)=>{part(id,nm,ds,md,fn);ids.push(id)};
// 異世界の木の部品(大きさ別。tree の葉の塊は [x,y,z,半径])
const TREES={S:{h:9,r:.9,blobs:[[0,10,0,4.2],[2.6,8.8,1,2.6],[-2.4,9,-1,2.6]]},M:{h:12,r:1.3,blobs:[[0,13,0,5.6],[3.6,11.4,1.4,3.4],[-3.4,11.6,-1.2,3.4],[0,12,-3.4,3]]},L:{h:16,r:2,br:5,blobs:[[0,17.5,0,7.4],[5,15,2,4.4],[-4.8,15.4,-1.8,4.4],[1,15.8,-5,4],[-1,15,5,3.8]]}};
// ---- 政 ----
P('cvF_fant_M_hall_dome','光の評議の館(丸屋根)','16×12mの白い館と2段の台、前の柱4本、太鼓の上の青い丸屋根と頂の水晶','古代ギリシャのブーレウテリオン(評議の館)とトロス',B=>fHall(B,16,12,8,'dome'));
P('cvF_fant_M_hall_gable','光の評議の館(切妻)','16×12mの白い館と2段の台、前の柱廊と三角の破風、青い切妻屋根','古代ギリシャのブーレウテリオン',B=>fHall(B,16,12,8,'gable'));
P('cvF_fant_tower_M','光の細い塔(中)','半径1.8m・高さ16mの白い円い塔と青い円すい屋根、頂の水晶','白亜の街の塔',B=>fTower(B,1.8,16));
P('cvF_fant_M_gate','光の門(中)','幅8m・高さ9mの白い柱の塔2つと大理石の梁、水晶','白亜の街の門',B=>fGate(B,8,9));
P('cvF_fant_M_court','光の前庭(中)','22×14mの大理石の敷石','白亜の街の前庭',B=>fCourt(B,22,14));
P('cvF_fant_pool_M','水晶の池(中)','4×6mの大理石の池と真ん中の水晶','白亜の街の池',B=>fPool(B,4,6));
P('cvF_fant_wall7','白い低い塀(7m)','長さ7m・高さ1.8mの白い塀と大理石の笠、水晶の灯','白亜の街の塀',B=>fWall(B,7));
P('cvF_fant_L_hall_dome','光の評議の殿(丸屋根)','24×16mの白い殿と2段の台、前の柱4本、大きな青い丸屋根と頂の水晶','白亜の街の大きな評議の殿',B=>fHall(B,24,16,10,'dome'));
P('cvF_fant_L_hall_gable','光の評議の殿(切妻)','24×16mの白い殿と2段の台、前の柱7本の柱廊と破風、青い切妻屋根','白亜の街の大きな評議の殿',B=>fHall(B,24,16,10,'gable'));
P('cvF_fant_tower_L','光の細い塔(大)','半径2.4m・高さ22mの白い円い塔と青い円すい屋根、頂の水晶','白亜の街の高い塔',B=>fTower(B,2.4,22));
P('cvF_fant_L_stoa','光の柱廊(18m)','長さ18m・奥行き5mの大理石の柱の柱廊と青い片流れの屋根','古代ギリシャのストア',B=>fStoa(B,18,5));
P('cvF_fant_L_court','光の前庭(大)','26×20mの大理石の敷石','白亜の街の前庭',B=>fCourt(B,26,20));
P('cvF_fant_pool_L','水晶の池(長い)','4×12mの大理石の長い池と真ん中の水晶','白亜の街の長い池',B=>fPool(B,4,12));
P('cvF_fant_L_gate','光の門(大)','幅10m・高さ12mの白い柱の塔2つと大理石の梁、水晶','白亜の街の大きな門',B=>fGate(B,10,12));
P('cvF_fant_wall8','白い低い塀(8m)','長さ8m・高さ1.8mの白い塀と水晶の灯','白亜の街の塀',B=>fWall(B,8));
P('cvF_dark_M_hall_step','影の評議の館(段)','16×12mの黒い石の2段の台の館、黒曜石の戸口と深紅の旗、頂の棘と火鉢','ジッグラトの形の影の館',B=>dHall(B,16,12,2,4.5));
P('cvF_dark_M_hall_gable','影の評議の館(黒い切妻)','16×12m・壁8mの黒い石の館、溶岩の明かりの細い窓、急な黒い屋根と妻の棘','黒い石の街の高い館',B=>dHallG(B,16,12,8));
P('cvF_dark_tower_M','影の塔(中)','4m角・高さ18mのすぼまる黒い塔、溶岩の細い窓、頂の棘と火鉢','黒い石の街の塔',B=>dTower(B,4,18));
P('cvF_dark_M_gate','影の門(中)','幅8m・高さ8mの黒い石の控えの塔2つと黒曜石の梁と棘、深紅の旗','黒い石の街の門',B=>dGate(B,8,8));
P('cvF_dark_M_court','影の前庭(中)','20×13mの黒い敷石と真ん中の溶岩の流れ','黒い石の街の前庭',B=>dCourt(B,20,13));
P('cvF_dark_brazier','溶岩の火鉢(大)','鉄の脚と鉢と溶岩(高さ1.7m)','黒い石の街の火鉢',B=>brazier(B,0,0,0,1.2));
P('cvF_dark_wall6','黒い城壁(6m)','長さ6m・高さ4mの黒い石の壁と棘の胸壁','黒い石の街の城壁',B=>dWall(B,6,4));
P('cvF_dark_L_hall_step','影の評議の殿(3段)','24×18mの黒い石の3段の台の殿、黒曜石の戸口と深紅の旗、頂の棘と火鉢','ジッグラトの形の影の殿',B=>dHall(B,24,18,3,4.5));
P('cvF_dark_L_hall_gable','影の評議の殿(黒い切妻)','24×18m・壁10mの黒い石の殿、溶岩の明かりの窓、急な黒い屋根と妻の棘','黒い石の街の大きな館',B=>dHallG(B,24,18,10));
P('cvF_dark_tower_L','影の塔(大)','5m角・高さ24mのすぼまる黒い塔、溶岩の窓、頂の棘と火鉢','黒い石の街の高い塔',B=>dTower(B,5,24));
P('cvF_dark_L_gate','影の門(大)','幅11m・高さ11mの黒い石の控えの塔と黒曜石の梁と棘、深紅の旗','黒い石の街の大きな門',B=>dGate(B,11,11));
P('cvF_dark_L_court','影の前庭(大)','30×23mの黒い敷石と真ん中の溶岩の流れ','黒い石の街の前庭',B=>dCourt(B,30,23));
P('cvF_dark_wall11','黒い城壁(11m)','長さ11m・高さ5mの黒い石の壁と棘','黒い石の街の城壁',B=>dWall(B,11,5));
P('cvF_dark_wall22','黒い城壁(22m)','長さ22m・高さ5mの黒い石の壁と棘','黒い石の街の城壁',B=>dWall(B,22,5));
P('cvF_wood_tree_M','長老の大樹(中)','太い幹と斜めの根と枝、丸い葉の冠(径12m・高さ18m)','森の町の長老の木',B=>tree(B,TREES.M));
P('cvF_wood_M_long','長老の長い館','幅9m・長さ22mの苔むした石の土台と板の壁、茅の屋根、妻の交差した板','北欧のロングハウス',B=>wLong(B,9,22));
P('cvF_wood_M_round','長老の円い館','半径6mの板の壁の円い館と茅の円すい屋根','鉄器時代の円形の家',B=>wRound(B,6));
P('cvF_wood_fire','焚き火の輪','石の輪と火と丸太の三脚(径3.6m)','森の町の集いの火',B=>wFire(B));
P('cvF_wood_gate6','巨石の門(6m)','苔むした立石2本と横石の三石塔(幅6m・高さ5.6m)','ストーンヘンジの三石塔',B=>wGate(B,6));
P('cvF_wood_M_ground','長老の館の地面(中)','22×26mの草の地面','森の町の広場',B=>box(B,F.GR,22,.05,26,0,0,0));
P('cvF_wood_tree_L','族長の大樹','太い幹と根と枝、大きな葉の冠(径18m・高さ25m)','森の町の族長の木(世界樹のような大樹)',B=>tree(B,TREES.L));
P('cvF_wood_L_long','族長の長い館','幅10m・長さ24mの苔むした石の土台と板の壁、茅の屋根','北欧の大きなロングハウス',B=>wLong(B,10,24));
P('cvF_wood_L_round','族長の円い集いの館','半径6.5mの板の壁の円い館と茅の円すい屋根','鉄器時代の大きな円形の家',B=>wRound(B,6.5));
P('cvF_wood_gate8','巨石の門(8m)','苔むした立石2本と横石の三石塔(幅8m)','ストーンヘンジの三石塔',B=>wGate(B,8));
P('cvF_wood_L_ground','族長の館の地面(大)','34×40mの草の地面','森の町の広場',B=>box(B,F.GR,34,.05,40,0,0,0));
// ---- 交易: 一間5m(通りの両側の店)。表の門と奥の館 ----
function fBay(B,t){fCourt(B,20,5);for(const s of[-1,1]){box(B,F.M,6,.3,5,s*7,0,0);box(B,F.W,.6,4.6,5,s*9.7,.3,0);for(const z of[-2.1,2.1])col(B,F.M,s*4.4,z,.3,4.4,.26);box(B,F.M,6,.5,5,s*7,4.7,0);
  box(B,F.M,3.6,.9,.8,s*6.2,.3,0);if(t==='a'){crys(B,s*6.8,1.2,-1,.25,1);crys(B,s*6,1.2,.8,.2,.8)}else plate(B,'awning_blue',rect(4.6,1.6),[s*4.2,3.8,0],[0,0,1],[s*.75,-.65,0])}}
function dBay(B,t){dCourt(B,18,5);for(const s of[-1,1]){box(B,F.S1,5,3.6,4.6,s*6.5,0,0);onX(B,F.DK,s*4,-s,0,0,archP(2.6,2.8));box(B,F.S1,1,3,1,s*8,3.6,-1.4);ring(B,F.LV,.3,.3,6.6,6.7,6,{cx:s*8,cz:-1.4,cap:true});
  if(t==='a'){box(B,F.IR,.6,.7,1,s*3.2,0,1.2);box(B,F.IR,.9,.2,.4,s*3.2,.7,1.2);onX(B,F.LV,s*4,-s,0,.1,rect(2,.6))}else{for(let i=0;i<3;i++)spike(B,F.OB,s*3.6,0,-1.6+i*1.6,.25,1.2);onX(B,F.BAN,s*4,-s,-1.6,1.6,rect(1,1.6))}}}
function wBay(B,t){box(B,F.PD,8,.05,5,0,0,0);for(const s of[-1,1])box(B,F.GR,5,.05,5,s*6.5,0,0);
 if(t==='a'){for(const s of[-1,1]){const x=s*6.5;for(const xx of[-1.8,1.8])for(const z of[-1.3,1.3])box(B,F.TM,.25,2.4,.25,x+xx,0,z);box(B,F.PL,.7,.9,3.8,x-s*1.1,0,0);roofX(B,F.TH,1.8,2.4,1.4,x-2.2,x+2.2,.3);for(const e of[-1,1])gableX(B,F.PL,1.7,2.4,1.4,x+e*2.1);box(B,'barrel',.7,.9,.7,x+s*1,0,-.8)}}
 else{for(const s of[-1,1]){wHut(B,s*6.5,0,2.1);box(B,F.PL,1.6,.8,.6,s*3.8,0,0)}}}
function wHut(B,x,z,r){ring(B,F.RS,r,r,0,.4,12,{cx:x,cz:z,cap:true});ring(B,F.PL,r*.95,r*.95,.4,2.4,12,{cx:x,cz:z});ring(B,F.TH,r+.6,0,2.1,2.1+r*1.1,12,{cx:x,cz:z});if(x)onX(B,'door_wood',x-Math.sign(x)*r*.95,-Math.sign(x),z,.4,rect(1.1,1.9));else onZ(B,'door_wood',z+r*.95,1,x,.4,rect(1.1,1.9))}
const BAYN={fant:{a:'水晶の店',b:'青い日よけの店'},dark:{a:'鍛冶の店(鉄床と溶岩の炉)',b:'黒曜石の店(棘と旗)'},wood:{a:'茅の屋台と樽',b:'円い小屋の店'}};
for(const c of['fant','dark','wood'])for(const t of['a','b'])P(`twF_${c}_bay_${t}`,`市の一間(${c==='fant'?'光':c==='dark'?'影':'森'}・${BAYN[c][t]})`,`奥行き5m、通りの両側の${BAYN[c][t]}`,c==='fant'?'古代ギリシャのストアの店':c==='dark'?'鍛冶の町の通り':'森の町の市',B=>c==='fant'?fBay(B,t):c==='dark'?dBay(B,t):wBay(B,t));
P('twF_fant_front','水晶の市の門(表)','幅20mの白い塀と真ん中の門(幅8m)','白亜の街の市の門',B=>{fGate(B,8,8);for(const s of[-1,1])box(B,F.W,6,1.8,.7,s*7,0,0)});
P('twF_fant_M_back','水晶の市の館(奥)','16×8mの白い2階の館と2段の台、青い切妻屋根','白亜の街の市の館',B=>fHall(B,16,8,8,'two'));
P('twF_fant_L_front','水晶の市の門(大・表)','幅26mの白い塀と真ん中の門(幅10m)','白亜の街の大きな市の門',B=>{fGate(B,10,10);for(const s of[-1,1])box(B,F.W,8,1.8,.7,s*9,0,0)});
P('twF_fant_L_back','水晶の取引所(奥)','26×14mの白い殿と2段の台、柱4本、青い丸屋根と頂の水晶','白亜の街の取引所',B=>fHall(B,26,14,9,'dome'));
P('twF_dark_front','鍛冶の市の門(表)','幅18mの黒い城壁と真ん中の門(幅8m)','黒い石の街の市の門',B=>{dGate(B,8,8);for(const s of[-1,1]){box(B,F.S1,5,4,1.2,s*6.5,0,0);for(let i=0;i<2;i++)spike(B,F.OB,s*(4.6+i*2.5),4,0,.35,1.3)}});
P('twF_dark_M_back','鍛冶の市の塔(奥)','4m角・高さ18mのすぼまる黒い塔と、足もとの18×6mの黒い蔵','黒い石の街の鍛冶の組合の塔',B=>{box(B,F.S1,18,4,6,0,0,0);for(let i=0;i<5;i++)spike(B,F.OB,-8+i*4,4,2.6,.35,1.3);onZ(B,F.DK,3,1,0,0,archP(2.6,3.2));ring(B,F.S1,4/Math.SQRT2,2.9/Math.SQRT2,4,18,4,{ph:PI/4,cap:true});brazier(B,0,18,0,.8)});
P('twF_dark_L_front','鍛冶の市の門(大・表)','幅26mの黒い城壁と真ん中の門(幅10m)','黒い石の街の大きな市の門',B=>{dGate(B,10,10);for(const s of[-1,1]){box(B,F.S1,8,5,1.2,s*9,0,0);for(let i=0;i<3;i++)spike(B,F.OB,s*(6+i*2.5),5,0,.35,1.3)}});
P('twF_dark_L_back','溶岩の取引所(奥)','24×14mの黒い石の2段の台の殿と棘と火鉢','黒い石の街の取引所',B=>dHall(B,24,14,2,5));
P('twF_wood_front','木の市の門(表)','幅18mの巨石の門(幅6m)と左右の低い石の垣','森の町の市の入口',B=>{wGate(B,6);for(const s of[-1,1])for(let i=0;i<5;i++)box(B,F.RS,1,1.1+(i%2)*.3,.9,s*(4.2+i*1.1),0,0)});
P('twF_wood_M_back','木の市の蔵(奥)','長さ18m・幅8mの横向きの長い館(茅の屋根)','森の町の蔵',B=>{box(B,F.RS,18,.5,8,0,0,0);box(B,F.PL,17.6,2.2,7.6,0,.5,0);roofX(B,F.TH,4,2.7,4.4,-9.5,9.5,.9);for(const s of[-1,1])gableX(B,F.PL,3.8,2.7,4.4,s*8.8);onZ(B,'door_wood',3.8,1,0,.5,rect(2.4,2.1))});
P('twF_wood_L_front','木の市の門(大・表)','幅26mの巨石の門(幅8m)と左右の低い石の垣','森の町の大きな市の入口',B=>{wGate(B,8);for(const s of[-1,1])for(let i=0;i<7;i++)box(B,F.RS,1,1.1+(i%2)*.3,.9,s*(5.2+i*1.1),0,0)});
P('twF_wood_L_back','市の大樹と輪の台(奥)','大樹(径14m)と根元を囲む板の輪の台(径20m)','森の町の市の大樹',B=>{tree(B,TREES.M);ring(B,F.PL,10,10,0,.5,20,{cap:true});ring(B,F.PL,3.2,3.2,.5,.52,12,{cap:true})});
// ---- 宿 ----
function fStable(B,w,d){box(B,F.W,w,4.4,d,0,0,0);const n=Math.round(w/3.4);for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n;onZ(B,'dark',d/2,1,x,0,archP(2.4,3.6));box(B,F.M,1.4,.6,.6,x,0,d/2+.3)}box(B,F.M,w+.3,.4,d+.3,0,4.4,0);roofX(B,F.R,d/2,4.8,d*.3,-w/2-.2,w/2+.2,.4);for(const s of[-1,1])gableX(B,F.W,d/2,4.8,d*.3,s*(w/2+.02))}
function dStable(B,w,d){box(B,F.S1,w,4,d,0,0,0);const n=Math.round(w/3.4);for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n;onZ(B,F.DK,d/2,1,x,0,archP(2.2,3.2));box(B,F.IR,1.2,.5,.5,x,0,d/2+.3)}roofX(B,F.RD,d/2,4,d*.5,-w/2-.2,w/2+.2,.4);for(const s of[-1,1])gableX(B,F.S1,d/2,4,d*.5,s*(w/2+.02))}
P('inF_fant_M_main','白亜の宿の館(中)','14×10mの白い2階の館と2段の台、水晶の窓、青い切妻屋根','白亜の街の宿',B=>fHall(B,14,10,9,'two'));
P('inF_fant_M_court','白亜の宿の中庭(中)','20×9mの大理石の敷石','白亜の街の宿の中庭',B=>fCourt(B,20,9));
P('inF_fant_M_stable','白亜の宿の厩(中)','14×6mの白い厩、アーチの戸口と飼い葉桶、青い切妻屋根','白亜の街の厩',B=>fStable(B,14,6));
P('inF_fant_tower','白亜の宿の塔','半径1.6m・高さ14mの白い円い塔と青い円すい屋根','白亜の街の宿の塔',B=>fTower(B,1.6,14));
P('inF_fant_wall18','白い低い塀(18m)','長さ18m・高さ1.8mの白い塀と水晶の灯','白亜の街の塀',B=>fWall(B,18));
P('inF_fant_L_main','白亜の宿の館(大)','22×12mの白い2階の館と2段の台、青い切妻屋根','白亜の街の大きな宿',B=>fHall(B,22,12,9,'two'));
P('inF_fant_L_court','白亜の宿の中庭(大)','28×14mの大理石の敷石','白亜の街の宿の中庭',B=>fCourt(B,28,14));
P('inF_fant_L_wing','白亜の宿の客の棟','14×8mの白い2階の棟と青い切妻屋根','白亜の街の宿の客の棟',B=>fHall(B,14,8,8,'two'));
P('inF_fant_L_stable','白亜の宿の厩(大)','20×7mの白い厩とアーチの戸口と飼い葉桶','白亜の街の厩',B=>fStable(B,20,7));
P('inF_dark_M_main','影の宿の館(中)','14×10m・壁8mの黒い石の館、溶岩の明かりの窓、急な黒い屋根と棘','黒い石の街の宿',B=>dHallG(B,14,10,8));
P('inF_dark_M_court','影の宿の中庭(中)','20×9mの黒い敷石と溶岩の流れ','黒い石の街の宿の中庭',B=>dCourt(B,20,9));
P('inF_dark_M_stable','影の宿の厩(中)','14×6mの黒い厩と鉄の飼い葉桶、黒い屋根','黒い石の街の厩',B=>dStable(B,14,6));
P('inF_dark_tower','影の宿の塔','3.6m角・高さ15mのすぼまる黒い塔と頂の火鉢','黒い石の街の宿の見張りの塔',B=>dTower(B,3.6,15));
P('inF_dark_wall18','黒い城壁(18m)','長さ18m・高さ4mの黒い石の壁と棘','黒い石の街の宿の塀',B=>dWall(B,18,4));
P('inF_dark_L_main','影の宿の館(大)','22×12m・壁9mの黒い石の館と急な黒い屋根','黒い石の街の大きな宿',B=>dHallG(B,22,12,9));
P('inF_dark_L_court','影の宿の中庭(大)','28×14mの黒い敷石と溶岩の流れ','黒い石の街の宿の中庭',B=>dCourt(B,28,14));
P('inF_dark_L_wing','影の宿の客の棟','14×8m・壁7mの黒い石の棟と急な黒い屋根','黒い石の街の宿の客の棟',B=>dHallG(B,14,8,7));
P('inF_dark_L_stable','影の宿の厩(大)','20×7mの黒い厩と鉄の飼い葉桶','黒い石の街の厩',B=>dStable(B,20,7));
P('inF_wood_M_main','森の宿の円い館(中)','半径6mの板の壁の円い館と茅の円すい屋根','森の町の宿',B=>wRound(B,6));
P('inF_wood_hut','森の宿の小屋','半径2.6mの板の壁の小さな円い小屋と茅の屋根','森の町の宿の客の小屋',B=>wHut(B,0,0,2.6));
P('inF_wood_M_ground','森の宿の地面(中)','22×24mの草の地面と土の道','森の町の宿の庭',B=>{box(B,F.GR,22,.05,24,0,0,0);box(B,F.PD,3,.02,10,0,.05,7)});
P('inF_wood_L_main','森の宿の長い館(大)','幅10m・長さ20mの板の壁と茅の屋根の長い館','森の町の大きな宿(ロングハウス)',B=>wLong(B,10,20));
P('inF_wood_L_ground','森の宿の地面(大)','32×34mの草の地面と土の道','森の町の宿の庭',B=>{box(B,F.GR,32,.05,34,0,0,0);box(B,F.PD,3,.02,8,0,.05,13)});
P('inF_wood_fire','森の宿の焚き火','石の輪と火と丸太の三脚(径3.6m)','森の町の宿の火',B=>wFire(B));
P('inF_wood_tree','森の宿の木','太い幹と根と枝、丸い葉の冠(径9m)','森の町の木',B=>tree(B,TREES.S));
// 次の回の部品(異世界の屋敷・守り・学び・催し)が使う形の道具
export {wHut,TREES};
export const TOWNBIG_KIT12_IDS=Object.freeze(ids);
