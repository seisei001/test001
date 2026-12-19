// 街の大きな建物の部品 第13回: 住まいの上・守り・学び・催し・異世界の族(白亜の館と庭・黒い館・樹上の館/光の騎士の詰所・影の兵営・森の番所/
//   魔法の学院・黒の書庫・古木の学び舎/光の劇場・影の闘技の輪・祭りの輪。12-19・項目 m-townparts・仕様 parts_spec.html 0-17-13)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の ManorFantasy・BarracksFantasy・LearningFantasy・SpectacleFantasy(FantSeries の派生)。
// 建て方の言葉は第4回と第12回と同じ(白亜=白い切石と大理石と青い屋根と水晶・黒い石=段の台と黒曜石の棘と溶岩・木と石=大樹と茅と板と巨石)。
// 手本(文章の資料・形の考え方だけ): 白亜=ローマの別荘と庭・古代ギリシャの劇場(エピダウロス)・塔の天文台/黒い石=ゴシックの館・ジッグラト・ローマの闘技場の形/
//   木と石=樹上の家・ロングハウス・柵の砦(ログの柵)・ストーンヘンジの石の輪・夏至の祭りの柱。
// 形の道具は townbig_kit4.js と townbig_kit12.js。原点: 部品の真ん中の地面・表=+Z・単位m。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {dome} from './townbig_kit3.js';
import {tree,crys,col,stepsQ,stepsR,spike,archP,roofZ,roofX,gableZ,gableX} from './townbig_kit4.js';
import {FM,fHall,fTower,fGate,fWall,fCourt,fPool,fStoa,dHall,dHallG,dTower,brazier,dGate,dWall,dCourt,wLong,wRound,wGate,wFire,wHut,TREES} from './townbig_kit12.js';
const F=FM,PI=Math.PI,TAU=2*PI,Z=[0,0,1];
const rect=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
const onZ=(B,k,z,s,x,y,pts)=>plate(B,k,pts,[x,y,z+s*.04],X,Y),onX=(B,k,x,s,z,y,pts)=>plate(B,k,pts,[x+s*.04,y,z],Z,Y);
// ==================== 白亜 ====================
// 庭(芝・十字の大理石の道)
function fGarden(B,w,d){box(B,'grass_lawn',w,.05,d,0,0,0);box(B,F.PV,2,.07,d,0,0,0);box(B,F.PV,w,.07,2,0,0,0)}
// 守りの白い城壁(長さ L・高さ5m・厚さ1.2m)と大理石の胸壁
function fFort(B,L){box(B,F.W,L,5,1.2,0,0,0);const n=Math.max(2,Math.round(L/2.2));for(let i=0;i<n;i++)box(B,F.W,1,.8,1.2,-L/2+L*(i+.5)/n,5,0);for(let i=0;i<n;i+=2)onZ(B,'dark',.6,1,-L/2+L*(i+.5)/n,2.6,rect(.25,1.2))}
// 魔法の塔(半径 r・高さ h): 白い円い塔・2つの大理石の露台・上の水晶の窓の間と青い丸屋根・頂の水晶
function fWiz(B,r,h){box(B,F.M,2*r+1.2,1.2,2*r+1.2,0,0,0);ring(B,F.W,r,r*.92,1.2,h,16);for(const f of[.45,.75])ring(B,F.M,r*1.35,r*1.35,h*f,h*f+.45,16,{cap:true});
 for(let i=0;i<6;i++){const a=TAU*i/6,m=r*.93;plate(B,F.GL,archP(1,2.4),[m*Math.cos(a),h*.6,m*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}onZ(B,F.DF,r+.02,1,0,1.2,rect(1.6,2.8));
 ring(B,F.M,r*1.2,r*1.2,h,h+.6,16,{cap:true});ring(B,F.C+'|0.9',r*.9,r*.9,h+.6,h+3,16);dome(B,F.R,r,h+3,{n:16,fin:false});crys(B,0,h+3+r*.9,0,r*.18,r*1.3)}
// 劇場(半円の段・半径 R・段 n)と舞台の建物
function fTheater(B,R,n,big){const h=.55,s=(R-4)/n;for(let i=0;i<n;i++){const r=R-i*s;ring(B,F.M,r,r,i*h,(i+1)*h,20,{a0:0,a1:PI,two:true});ring(B,F.M,r,r-s,(i+1)*h,(i+1)*h,20,{a0:0,a1:PI,two:true})}
 ring(B,F.M,R,R,0,n*h,24,{a0:0,a1:PI,two:true});box(B,F.PV,8.4,.1,4,0,0,-.5);const sw=big?24:16;box(B,F.W,sw,big?8:6,2.4,0,0,-3.4);for(let i=0;i<(big?7:5);i++){const x=-sw/2+1+(sw-2)*i/((big?7:5)-1);col(B,F.M,x,-1.8,0,big?6.6:5,.28)}
 box(B,F.M,sw+.4,.5,3.2,0,big?8:6,-3);for(const x of[-sw/4,0,sw/4])onZ(B,F.DF,-2.2,1,x,0,rect(1.4,2.6));if(big)for(const s of[-1,1])crys(B,s*(sw/2-1),8.5,-3.4,.35,1.8)}
// ==================== 黒い石 ====================
// 黒い館: 高い黒い切妻の館と、角の細い尖り屋根の小塔
function dManor(B,w,d,h){dHallG(B,w,d,h);const x=w/2-1,z=d/2-1;ring(B,F.S1,1.3,1.3,0,h+3,8,{cx:x,cz:z});ring(B,F.RD,1.6,0,h+3,h+7.5,8,{cx:x,cz:z});spike(B,F.OB,x,h+7.3,z,.15,1.2)}
// 枯れ木(黒い幹と斜めの枝。葉は無い)
function deadTree(B,h=7){ring(B,F.BK+'|0.5',.35,.22,0,h*.55,8);ring(B,F.BK+'|0.5',.22,.08,h*.55,h,8);for(let i=0;i<5;i++){const a=TAU*i/5+.4,y=h*(.4+.1*i);rod(B,F.BK+'|0.5',[0,y,0],[2.2*Math.cos(a),y+1.6,2.2*Math.sin(a)],.1,.05)}for(let i=0;i<4;i++){const a=TAU*i/4;rod(B,F.BK+'|0.5',[.3*Math.cos(a),.4,.3*Math.sin(a)],[1.2*Math.cos(a),0,1.2*Math.sin(a)],.14,.14)}}
// 黒曜石の方尖塔(高さ h)
function obelisk(B,h){box(B,F.S1,2.4,1,2.4,0,0,0);ring(B,F.OB,1.1/Math.SQRT2*1.414,.7,1,h,4,{ph:PI/4});ring(B,F.OB,.7,0,h,h+1.2,4,{ph:PI/4});onZ(B,F.LV,.78,1,0,h*.55,rect(.25,1.6))}
// 闘技の輪(半径 R・段 n): 黒い段の観客席の輪・内の壁と棘・真ん中の砂と溶岩の穴
function dArena(B,R,n){const h=.9,s=(R-8)/n;ring(B,F.S1,R,R,0,n*h+1,24,{cap:false});for(let i=0;i<n;i++){const r=R-1-i*s;ring(B,F.S1,r,r,(n-i)*h-h,(n-i)*h,24,{two:true});ring(B,F.S1,r+s,r,(n-i)*h,(n-i)*h,24,{two:true})}
 ring(B,F.S1,R,R-1,n*h+1,n*h+1,24,{two:true});ring(B,F.S1,8,8,0,1.6,24,{two:true});for(let i=0;i<16;i++){const a=TAU*i/16;spike(B,F.OB,8*Math.cos(a),1.6,8*Math.sin(a),.3,1.4)}
 ring(B,'sand_damp',7.9,0,.05,.05,20);ring(B,F.LV,2.4,0,.08,.08,12);ring(B,F.OB,2.8,2.8,0,.4,12,{cap:false})}
// ==================== 木と石 ====================
// 樹上の館: 大樹・幹を囲む板の台(高さ7m)と手すり・台の上の円い小屋・はしご
function treeHouse(B,big){tree(B,big?TREES.L:TREES.M);const y=big?8:7,r=big?7:6;ring(B,F.PL,r,r,y,y+.4,16,{cap:true});for(let i=0;i<16;i++){const a=TAU*i/16;box(B,F.TM,.18,1,.18,r*Math.cos(a),y+.4,r*Math.sin(a))}
 for(let i=0;i<6;i++){const a=TAU*i/6+.3;rod(B,F.TM,[1.2*Math.cos(a),y-3,1.2*Math.sin(a)],[r*.8*Math.cos(a),y,r*.8*Math.sin(a)],.15,.15)}wHut(B,r*.55,0,2.2);
 for(const s of[-1,1]){const k=Math.ceil(y/2.6);for(let j=0;j<k;j++)rod(B,F.TM,[s*.4,j*y/k,r+.6-.6*j/k],[s*.4,(j+1)*y/k-.05,r+.6-.6*(j+1)/k],.09,.09)}for(let i=1;i<y;i++)box(B,F.TM,.9,.08,.08,0,i,r+.6-.6*i/y)}
// 吊り橋(長さ L・高さ y): 板の道・縄の手すり・両端の柱と斜めの支え
function bridge(B,L,y){box(B,F.PL,L,.2,1.2,0,y,0);for(const s of[-1,1])rod(B,'rope',[-L/2,y+1,s*.6],[L/2,y+1,s*.6],.11,.11);for(const e of[-1,1]){for(const s of[-1,1]){const k=Math.ceil(y/2.8);for(let j=0;j<k;j++)ring(B,F.TM,.18,.18,j*y/k,(j+1)*y/k-.05,6,{cx:e*L/2,cz:s*.6})}rod(B,F.TM,[e*L/2,0,-1.8],[e*L/2,y*.7,-.6],.12,.12);rod(B,F.TM,[e*L/2,0,1.8],[e*L/2,y*.7,.6],.12,.12)}}
// 柵(丸太の杭・長さ L・高さ2.8m)
function palisade(B,L){const n=Math.round(L/.5);for(let i=0;i<n;i++){const x=-L/2+L*(i+.5)/n;ring(B,F.TM,.24,.24,0,2.5,6,{cx:x});ring(B,F.TM,.24,0,2.5,2.8,6,{cx:x})}const m=Math.max(1,Math.round(L/2.5));for(let i=0;i<m;i++)box(B,F.TM,L/m-.05,.22,.22,-L/2+L*(i+.5)/m,1.8,-.32,0,'')}
// 見張りの台(高さ h): 4本の柱を3m未満で継ぎ、斜めの筋かい、上の板の台と茅の屋根
function watchTower(B,h){const k=Math.ceil(h/2.8);for(const x of[-1.4,1.4])for(const z of[-1.4,1.4])for(let j=0;j<k;j++)ring(B,F.TM,.18,.18,j*h/k,(j+1)*h/k-.05,6,{cx:x,cz:z});
 for(const s of[-1,1]){rod(B,F.TM,[-1.4,1,s*1.4],[1.4,h-1,s*1.4],.15,.15);rod(B,F.TM,[s*1.4,1,-1.4],[s*1.4,h-1,1.4],.15,.15)}box(B,F.PL,4,.3,4,0,h,0);for(let i=0;i<4;i++){const a=TAU*i/4+PI/4;box(B,F.TM,.12,1,.12,2*Math.cos(a),h+.3,2*Math.sin(a))}ring(B,F.TH,3.2,0,h+2.2,h+4,4,{ph:PI/4});for(const x of[-1.4,1.4])for(const z of[-1.4,1.4])box(B,F.TM,.14,1.9,.14,x,h+.3,z)}
// 立石の輪(半径 r・石 n)
function stones(B,r,n,h=3.6){for(let i=0;i<n;i++){const a=TAU*i/n;box(B,F.RS,1.2,h+(i%3)*.4,.8,r*Math.cos(a),0,r*Math.sin(a),-a+PI/2)}}
// 祭りの柱(高さ h): 3m未満で継いだ柱・花の輪・色の布の帯・斜めの支え
function maypole(B,h){const k=Math.ceil(h/2.8);for(let j=0;j<k;j++)ring(B,F.TM,.2,.18,j*h/k,(j+1)*h/k-.05,8);ring(B,F.LF,.9,.9,h-1,h-.6,12);const C=['cloth_a','cloth_b','cloth_c','cloth_d','cloth_e','cloth_a'];
 for(let i=0;i<6;i++){const a=TAU*i/6;rod(B,C[i],[0,h-.8,0],[4.5*Math.cos(a),.1,4.5*Math.sin(a)],.04,.04)}for(let i=0;i<3;i++){const a=TAU*i/3;rod(B,F.TM,[1.6*Math.cos(a),0,1.6*Math.sin(a)],[0,2.6,0],.1,.1)}}
// 布の天幕(4m角)
function tent(B,k){for(const x of[-1.8,1.8])for(const z of[-1.8,1.8])box(B,F.TM,.14,2,.14,x,0,z);ring(B,k,2.9,0,2,3.6,4,{ph:PI/4});ring(B,k,2.9,2.9,1.4,2,4,{ph:PI/4})}
// 木の観客席(長さ L・3段・高さ2.4m)
function stands(B,L){for(let i=0;i<3;i++)box(B,F.PL,L,.25,1.1,0,.8*(i+1)-.25,-1.1*i);for(let i=0;i<Math.round(L/2.5)+1;i++){const x=-L/2+L*i/Math.round(L/2.5);box(B,F.TM,.2,2.4,.2,x,0,-2.2);box(B,F.TM,.2,.8,.2,x,0,0);rod(B,F.TM,[x,.1,.2],[x,2.3,-2.2],.08,.08)}}
// ==================== 部品 ====================
const ids=[];const P=(id,nm,ds,md,fn)=>{part(id,nm,ds,md,fn);ids.push(id)};
// ---- 住まいの上 ----
P('mnF_fant_M_main_gable','白亜の館(切妻)','16×10mの白い館と2段の台、前の柱廊と破風、青い切妻屋根','ローマの別荘の館',B=>fHall(B,16,10,8,'gable'));
P('mnF_fant_M_main_dome','白亜の館(丸屋根)','16×10mの白い館と2段の台、前の柱4本、青い丸屋根と水晶','白亜の街の館',B=>fHall(B,16,10,8,'dome'));
P('mnF_fant_M_garden','白亜の館の庭(中)','22×14mの芝と十字の道','ローマの別荘の庭',B=>fGarden(B,22,14));
P('mnF_fant_pool','白亜の館の池','4×6mの大理石の池と水晶','別荘の庭の池',B=>fPool(B,4,6));
P('mnF_fant_tree','銀の葉の木','白い幹と銀色の葉の冠(径9m)','白亜の街の庭の木',B=>tree(B,{...TREES.S}));
P('mnF_fant_M_gate','白亜の館の門(中)','幅6m・高さ7mの白い柱の塔2つと梁','白亜の館の門',B=>fGate(B,6,7));
P('mnF_fant_wall7','白亜の館の塀(7m)','長さ7mの白い低い塀と水晶の灯','白亜の館の塀',B=>fWall(B,7));
P('mnF_fant_L_main','白亜の大きな館','22×14mの白い館と2段の台、柱4本、青い丸屋根と水晶','白亜の街の大きな館',B=>fHall(B,22,14,9,'dome'));
P('mnF_fant_L_main_gable','白亜の大きな館(切妻)','22×14mの白い館と柱廊と破風、青い切妻屋根','ローマの大きな別荘',B=>fHall(B,22,14,9,'gable'));
P('mnF_fant_L_garden','白亜の館の庭(大)','30×18mの芝と十字の道','ローマの別荘の大きな庭',B=>fGarden(B,30,18));
P('mnF_fant_L_pool','白亜の館の長い池','4×12mの大理石の長い池と水晶','別荘の庭の長い池',B=>fPool(B,4,12));
P('mnF_fant_L_gate','白亜の館の門(大)','幅8m・高さ9mの白い柱の塔2つと梁','白亜の館の門',B=>fGate(B,8,9));
P('mnF_fant_wall10','白亜の館の塀(10m)','長さ10mの白い低い塀と水晶の灯','白亜の館の塀',B=>fWall(B,10));
P('mnF_fant_tower','白亜の館の塔','半径1.8m・高さ16mの白い塔と青い円すい屋根','白亜の館の塔',B=>fTower(B,1.8,16));
P('mnF_dark_M_main_tall','黒い館(高い切妻と小塔)','14×10m・壁10mの黒い館、溶岩の明かりの窓、急な黒い屋根と角の尖り屋根の小塔','ゴシックの館',B=>dManor(B,14,10,10));
P('mnF_dark_M_main_step','黒い館(段)','14×10mの黒い石の2段の館、黒曜石の戸口と旗、棘と火鉢','黒い石の街の館',B=>dHall(B,14,10,2,4.5));
P('mnF_dark_M_ground','黒い館の庭(中)','20×12mの灰の地面','枯れた庭',B=>box(B,'ash',20,.05,12,0,0,0));
P('mnF_dark_tree','枯れ木','黒い幹と斜めの枝、葉の無い木(高さ7m)','黒い石の街の枯れ木',B=>deadTree(B,7));
P('mnF_dark_M_gate','黒い館の門(中)','幅6m・高さ7mの黒い控えの塔と黒曜石の梁と棘','黒い館の門',B=>dGate(B,6.6,7));
P('mnF_dark_wall6','黒い館の城壁(6m)','長さ6m・高さ4mの黒い壁と棘','黒い館の城壁',B=>dWall(B,6,4));
P('mnF_dark_L_main','黒い大きな館','20×14m・壁12mの黒い館と急な黒い屋根と角の小塔','ゴシックの大きな館',B=>dManor(B,20,14,12));
P('mnF_dark_L_main_step','黒い大きな館(3段)','20×14mの黒い石の3段の館、棘と火鉢','黒い石の街の大きな館',B=>dHall(B,20,14,3,4.5));
P('mnF_dark_L_ground','黒い館の庭(大)','28×20mの灰の地面','枯れた庭',B=>box(B,'ash',28,.05,20,0,0,0));
P('mnF_dark_L_gate','黒い館の門(大)','幅8m・高さ8mの黒い控えの塔と黒曜石の梁と棘','黒い館の門',B=>dGate(B,8,8));
P('mnF_dark_wall10','黒い館の城壁(10m)','長さ10m・高さ5mの黒い壁と棘','黒い館の城壁',B=>dWall(B,10,5));
P('mnF_dark_wall20','黒い館の城壁(20m)','長さ20m・高さ5mの黒い壁と棘','黒い館の城壁',B=>dWall(B,20,5));
P('mnF_dark_tower','黒い館の塔','4m角・高さ18mのすぼまる黒い塔と頂の火鉢','黒い館の塔',B=>dTower(B,4,18));
P('mnF_wood_M_tree','樹上の館(中)','大樹(径12m)と高さ7mの板の台と手すり、台の上の円い小屋、はしご','森の町の樹上の家',B=>treeHouse(B,false));
P('mnF_wood_M_round','地上の円い館','半径5mの板の壁の円い館と茅の屋根','森の町の家',B=>wRound(B,5));
P('mnF_wood_M_ground','樹上の館の地面(中)','24×26mの草の地面と畑','森の町の庭',B=>{box(B,F.GR,24,.05,26,0,0,0);for(let i=0;i<4;i++)box(B,'farm_soil',5,.08,.8,6.5,0,-10+i*1.4)});
P('mnF_wood_fire','樹上の館の焚き火','石の輪と火と丸太の三脚','森の町の火',B=>wFire(B));
P('mnF_wood_L_tree','樹上の館(大)','大きな大樹(径18m)と高さ8mの板の台と手すり、台の上の円い小屋','森の町の大きな樹上の家',B=>treeHouse(B,true));
P('mnF_wood_bridge','吊り橋','長さ6m・高さ8mの板の道と縄の手すり、両端の柱と斜めの支え','樹上の家の吊り橋',B=>bridge(B,6,8));
P('mnF_wood_L_long','地上の長い館','幅9m・長さ18mの長い館と茅の屋根','ロングハウス',B=>wLong(B,9,18));
P('mnF_wood_L_ground','樹上の館の地面(大)','36×36mの草の地面','森の町の庭',B=>box(B,F.GR,36,.05,36,0,0,0));
// ---- 守り ----
P('bkF_fant_M_wall9','光の詰所の城壁(9m)','長さ9m・高さ5mの白い城壁と胸壁','白亜の街の城壁',B=>fFort(B,9));
P('bkF_fant_M_wall26','光の詰所の城壁(26m)','長さ26m・高さ5mの白い城壁と胸壁','白亜の街の城壁',B=>fFort(B,26));
P('bkF_fant_tower','光の詰所の角の塔','半径2m・高さ14mの白い塔と青い円すい屋根','白亜の街の角の塔',B=>fTower(B,2,14));
P('bkF_fant_M_hall','光の騎士の兵舎(中)','16×8mの白い2階の兵舎と青い切妻屋根','白亜の街の兵舎',B=>fHall(B,16,8,8,'two'));
P('bkF_fant_M_yard','光の詰所の庭(中)','26×26mの敷石','白亜の街の練兵場',B=>fCourt(B,26,26));
P('bkF_fant_M_gate','光の詰所の門(中)','幅8m・高さ9mの白い柱の塔2つと梁','白亜の街の詰所の門',B=>fGate(B,8,9));
P('bkF_fant_L_wall13','光の詰所の城壁(13m)','長さ13m・高さ5mの白い城壁と胸壁','白亜の街の城壁',B=>fFort(B,13));
P('bkF_fant_L_wall36','光の詰所の城壁(36m)','長さ36m・高さ5mの白い城壁と胸壁','白亜の街の城壁',B=>fFort(B,36));
P('bkF_fant_L_hall','光の騎士の兵舎(大)','24×9mの白い2階の兵舎と青い切妻屋根','白亜の街の大きな兵舎',B=>fHall(B,24,9,8,'two'));
P('bkF_fant_L_yard','光の詰所の庭(大)','36×36mの敷石','白亜の街の練兵場',B=>fCourt(B,36,36));
P('bkF_fant_L_gate','光の詰所の門(大)','幅10m・高さ11mの白い柱の塔2つと梁','白亜の街の詰所の門',B=>fGate(B,10,11));
P('bkF_dark_M_wall9','影の兵営の城壁(9m)','長さ9m・高さ5mの黒い壁と棘','黒い石の街の城壁',B=>dWall(B,9,5));
P('bkF_dark_M_wall26','影の兵営の城壁(26m)','長さ26m・高さ5mの黒い壁と棘','黒い石の街の城壁',B=>dWall(B,26,5));
P('bkF_dark_tower','影の兵営の角の塔','4m角・高さ15mのすぼまる黒い塔と頂の火鉢','黒い石の街の角の塔',B=>dTower(B,4,15));
P('bkF_dark_M_hall','影の兵営の兵舎(中)','16×8m・壁6mの黒い兵舎と急な黒い屋根','黒い石の街の兵舎',B=>dHallG(B,16,8,6));
P('bkF_dark_M_yard','影の兵営の庭(中)','26×26mの黒い敷石と溶岩の流れ','黒い石の街の練兵場',B=>dCourt(B,26,26));
P('bkF_dark_M_gate','影の兵営の門(中)','幅8m・高さ9mの黒い控えの塔と黒曜石の梁','黒い石の街の兵営の門',B=>dGate(B,8,9));
P('bkF_dark_brazier','影の兵営の火鉢','鉄の脚と鉢と溶岩','黒い石の街の火鉢',B=>brazier(B,0,0,0,1.2));
P('bkF_dark_L_wall13','影の兵営の城壁(13m)','長さ13m・高さ6mの黒い壁と棘','黒い石の街の城壁',B=>dWall(B,13,6));
P('bkF_dark_L_wall36','影の兵営の城壁(36m)','長さ36m・高さ6mの黒い壁と棘','黒い石の街の城壁',B=>dWall(B,36,6));
P('bkF_dark_L_hall','影の兵営の兵舎(大)','24×9m・壁7mの黒い兵舎と急な黒い屋根','黒い石の街の大きな兵舎',B=>dHallG(B,24,9,7));
P('bkF_dark_L_yard','影の兵営の庭(大)','36×36mの黒い敷石と溶岩の流れ','黒い石の街の練兵場',B=>dCourt(B,36,36));
P('bkF_dark_L_gate','影の兵営の門(大)','幅10m・高さ11mの黒い控えの塔と黒曜石の梁','黒い石の街の兵営の門',B=>dGate(B,10,11));
P('bkF_dark_L_keep','影の兵営の主塔','6m角・高さ26mのすぼまる黒い塔と頂の火鉢','黒い石の街の主塔',B=>dTower(B,6,26));
P('bkF_wood_M_pal9','森の番所の柵(9m)','長さ9m・高さ2.8mの丸太の杭の柵','ログの柵の砦',B=>palisade(B,9));
P('bkF_wood_M_pal26','森の番所の柵(26m)','長さ26m・高さ2.8mの丸太の杭の柵','ログの柵の砦',B=>palisade(B,26));
P('bkF_wood_watch','見張りの台','高さ8mの4本の柱と筋かい、上の板の台と茅の屋根','森の町の見張りの台',B=>watchTower(B,8));
P('bkF_wood_M_hall','森の番所の長い館(中)','幅8m・長さ16mの長い館と茅の屋根','森の町の兵の長い館',B=>wLong(B,8,16));
P('bkF_wood_M_yard','森の番所の庭(中)','26×26mの土の庭','森の町の練兵場',B=>box(B,F.PD,26,.05,26,0,0,0));
P('bkF_wood_M_gate','森の番所の門(中)','幅6mの巨石の門','森の町の砦の門',B=>wGate(B,6));
P('bkF_wood_fire','森の番所の焚き火','石の輪と火と丸太の三脚','森の町の火',B=>wFire(B));
P('bkF_wood_L_pal13','森の番所の柵(13m)','長さ13mの丸太の杭の柵','ログの柵の砦',B=>palisade(B,13));
P('bkF_wood_L_pal36','森の番所の柵(36m)','長さ36mの丸太の杭の柵','ログの柵の砦',B=>palisade(B,36));
P('bkF_wood_L_hall','森の番所の長い館(大)','幅9m・長さ20mの長い館と茅の屋根','森の町の兵の長い館',B=>wLong(B,9,20));
P('bkF_wood_L_yard','森の番所の庭(大)','36×36mの土の庭','森の町の練兵場',B=>box(B,F.PD,36,.05,36,0,0,0));
P('bkF_wood_L_gate','森の番所の門(大)','幅8mの巨石の門','森の町の砦の門',B=>wGate(B,8));
// ---- 学び ----
P('lnF_fant_M_tower','魔法の塔(中)','半径4m・高さ24mの白い塔、2つの露台、水晶の窓の間と青い丸屋根と水晶','白亜の街の魔法の学院の塔(塔の天文台)',B=>fWiz(B,4,24));
P('lnF_fant_M_lib','魔法の学院の書庫(中)','12×8mの白い2階の書庫と青い切妻屋根','白亜の街の書庫',B=>fHall(B,12,8,8,'two'));
P('lnF_fant_M_court','魔法の学院の中庭(中)','22×12mの敷石','白亜の街の学院の中庭',B=>fCourt(B,22,12));
P('lnF_fant_pool','魔法の学院の池','4×6mの大理石の池と水晶','学院の池',B=>fPool(B,4,6));
P('lnF_fant_M_gate','魔法の学院の門(中)','幅8m・高さ9mの白い柱の塔2つと梁','学院の門',B=>fGate(B,8,9));
P('lnF_fant_wall7','魔法の学院の塀(7m)','長さ7mの白い低い塀','学院の塀',B=>fWall(B,7));
P('lnF_fant_L_tower','魔法の塔(大)','半径5m・高さ32mの白い塔、2つの露台、水晶の窓の間と青い丸屋根と水晶','白亜の街の大きな魔法の塔',B=>fWiz(B,5,32));
P('lnF_fant_L_lib','魔法の学院の書庫(大)','14×9mの白い2階の書庫と青い切妻屋根','白亜の街の大きな書庫',B=>fHall(B,14,9,8,'two'));
P('lnF_fant_L_court','魔法の学院の中庭(大)','30×16mの敷石','白亜の街の学院の中庭',B=>fCourt(B,30,16));
P('lnF_fant_L_gate','魔法の学院の門(大)','幅10m・高さ11mの白い柱の塔2つと梁','学院の門',B=>fGate(B,10,11));
P('lnF_fant_wall10','魔法の学院の塀(10m)','長さ10mの白い低い塀','学院の塀',B=>fWall(B,10));
P('lnF_dark_M_main','黒の書庫(3段)','16×14mの黒い石の3段の台の書庫、溶岩の明かり、棘と火鉢','ジッグラトの形の書庫',B=>dHall(B,16,14,3,3.6));
P('lnF_dark_obelisk','黒曜石の方尖塔','2.4m角の台と黒曜石の方尖塔(高さ12m)と溶岩の帯','黒い石の街の方尖塔',B=>obelisk(B,11));
P('lnF_dark_M_court','黒の書庫の前庭(中)','20×12mの黒い敷石と溶岩の流れ','黒い石の街の前庭',B=>dCourt(B,20,12));
P('lnF_dark_M_gate','黒の書庫の門(中)','幅8m・高さ8mの黒い控えの塔と黒曜石の梁','黒い石の街の門',B=>dGate(B,8,8));
P('lnF_dark_L_main','黒の大書庫(4段)','24×20mの黒い石の4段の台の大書庫、棘と火鉢','ジッグラトの形の大書庫',B=>dHall(B,24,20,4,3.6));
P('lnF_dark_L_court','黒の書庫の前庭(大)','28×16mの黒い敷石と溶岩の流れ','黒い石の街の前庭',B=>dCourt(B,28,16));
P('lnF_dark_L_gate','黒の書庫の門(大)','幅10m・高さ10mの黒い控えの塔と黒曜石の梁','黒い石の街の門',B=>dGate(B,10,10));
P('lnF_dark_L_tower','黒の書庫の塔','5m角・高さ22mのすぼまる黒い塔と頂の火鉢','黒い石の街の塔',B=>dTower(B,5,22));
P('lnF_wood_M_round','古木の学び舎(円い館)','半径6mの板の壁の円い館と茅の屋根','森の町の学び舎',B=>wRound(B,6));
P('lnF_wood_M_stones','学び舎の立石の輪(中)','半径7mに12本の苔むした立石','ストーンヘンジの石の輪',B=>stones(B,7,12));
P('lnF_wood_tree','学び舎の古木','太い幹と根と枝、丸い葉の冠(径12m)','森の町の古木',B=>tree(B,TREES.M));
P('lnF_wood_M_ground','学び舎の地面(中)','24×28mの草の地面','森の町の学び舎の庭',B=>box(B,F.GR,24,.05,28,0,0,0));
P('lnF_wood_L_stones','学び舎の立石の輪(大)','半径13mに20本の苔むした立石','ストーンヘンジの石の輪',B=>stones(B,13,20,4.2));
P('lnF_wood_L_tree','学び舎の大きな古木','大きな大樹(径18m)','森の町の古木',B=>tree(B,TREES.L));
P('lnF_wood_L_long','学び舎の長い館','幅9m・長さ18mの長い館と茅の屋根','森の町の学び舎',B=>wLong(B,9,18));
P('lnF_wood_L_ground','学び舎の地面(大)','36×44mの草の地面','森の町の学び舎の庭',B=>box(B,F.GR,36,.05,44,0,0,0));
// ---- 催し ----
P('spF_fant_M_theater','光の劇場(中)','半径13mの大理石の半円の段の客席と、柱の並ぶ舞台の建物(幅16m)','古代ギリシャの劇場(エピダウロス)',B=>fTheater(B,13,8,false));
P('spF_fant_M_plaza','光の劇場の前庭(中)','26×6mの敷石と水晶の灯','劇場の前庭',B=>{fCourt(B,26,6);for(const s of[-1,1])crys(B,s*9,0,0,.4,2)});
P('spF_fant_L_theater','光の大劇場','半径21mの大理石の半円の段の客席(14段)と、柱の並ぶ高い舞台の建物(幅24m)','古代ギリシャの大きな劇場',B=>fTheater(B,21,14,true));
P('spF_fant_L_tower','光の大劇場の塔','半径2m・高さ16mの白い塔と青い円すい屋根','白亜の街の劇場の塔',B=>fTower(B,2,16));
P('spF_fant_L_plaza','光の大劇場の前庭','44×6mの敷石と水晶の灯','劇場の前庭',B=>{fCourt(B,44,6);for(const s of[-1,1])crys(B,s*16,0,0,.45,2.4)});
P('spF_dark_M_arena','影の闘技の輪(中)','半径13mの黒い石の段の観客席の輪、内の壁と黒曜石の棘、砂と溶岩の穴','ローマの闘技場の形の影の闘技の輪',B=>dArena(B,13,4));
P('spF_dark_M_gate','影の闘技の輪の門(中)','幅8m・高さ9mの黒い控えの塔と黒曜石の梁と旗','闘技の輪の門',B=>dGate(B,8,9));
P('spF_dark_brazier','闘技の輪の火鉢','鉄の脚と鉢と溶岩','闘技の輪の火鉢',B=>brazier(B,0,0,0,1.2));
P('spF_dark_L_arena','影の闘技の輪(大)','半径21mの黒い石の8段の観客席の輪、内の壁と棘、砂と溶岩の穴','ローマの闘技場の形の大きな闘技の輪',B=>dArena(B,21,8));
P('spF_dark_L_gate','影の闘技の輪の門(大)','幅10m・高さ12mの黒い控えの塔と黒曜石の梁と旗','闘技の輪の門',B=>dGate(B,10,12));
P('spF_dark_L_tower','影の闘技の輪の塔','4m角・高さ18mのすぼまる黒い塔と頂の火鉢','闘技の輪の塔',B=>dTower(B,4,18));
P('spF_wood_M_ring','祭りの輪(中)','半径10mに16本の立石の輪','夏至の祭りの石の輪',B=>stones(B,10,16,3));
P('spF_wood_pole','祭りの柱','高さ10mの柱と花の輪と色の布の帯、足もとの斜めの支え','夏至の祭りの柱',B=>maypole(B,10));
P('spF_wood_fire','祭りの焚き火','石の輪と火と丸太の三脚','祭りの火',B=>wFire(B,2));
for(const [k,c] of [['a','cloth_a'],['b','cloth_c']])P('spF_wood_tent_'+k,'祭りの天幕('+(k==='a'?'赤':'青')+')','4m角の柱と布の四角錐の屋根','祭りの天幕',B=>tent(B,c));
P('spF_wood_M_ground','祭りの地面(中)','26×28mの草の地面','祭りの場',B=>box(B,F.GR,26,.05,28,0,0,0));
P('spF_wood_L_ring','祭りの輪(大)','半径16mに24本の立石の輪','夏至の祭りの大きな石の輪',B=>stones(B,16,24,3.4));
P('spF_wood_stands','木の観客席','長さ14m・3段・高さ2.4mの板の客席と筋かい','祭りの観客席',B=>stands(B,14));
P('spF_wood_L_ground','祭りの地面(大)','42×44mの草の地面','祭りの場',B=>box(B,F.GR,42,.05,44,0,0,0));
P('bkF_fant_L_side','光の騎士の兵舎(大・脇)','16×8mの白い2階の兵舎と青い切妻屋根','白亜の街の兵舎',B=>fHall(B,16,8,8,'two'));
P('lnF_fant_tree','学院の銀の葉の木','白い幹と銀色の葉の冠(径9m)','白亜の街の学院の木',B=>tree(B,{...TREES.S}));
P('lnF_wood_L_round','古木の学び舎(大・円い館)','半径6.5mの板の壁の円い館と茅の屋根','森の町の学び舎',B=>wRound(B,6.5));
P('spF_fant_M_plaza_b','光の劇場の前庭(中・池)','26×6mの敷石と真ん中の水晶の池','劇場の前庭',B=>{fCourt(B,26,6);box(B,F.M,6,.5,3,0,0,0);box(B,'water_tex',5.2,.02,2.2,0,.5,0);crys(B,0,.5,0,.35,1.6)});
P('spF_fant_L_plaza_b','光の大劇場の前庭(池)','44×6mの敷石と長い水晶の池','劇場の前庭',B=>{fCourt(B,44,6);box(B,F.M,14,.5,3,0,0,0);box(B,'water_tex',13.2,.02,2.2,0,.5,0);for(const x of[-4,0,4])crys(B,x,.5,0,.3,1.4)});
export const TOWNBIG_KIT13_IDS=Object.freeze(ids);
