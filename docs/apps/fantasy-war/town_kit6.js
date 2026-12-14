// バリエーションの少ない家の部品を増やす第6回(12-15 ユーザー指示「お願いする」=前回の次の一手)。
// 監査(実測・12-15再取得): 組み合わせ表が0の文化は 日本jp(家4種)・中国cn(2)・中東me(2)・砂漠mea(4)・北欧ne(2)。
//   ほかの文化はすべて表あり。丸ごとの版は town_parts.js に残す。
// このファイル: 5文化に段1の部品49種と組む決まり5軒。変種の組み合わせ表は recipes/ に14軒。
// 原点=地面の真ん中(付属物は取り付け位置の真ん中)・表=+Z・単位m・格子1マス2m・階高2.6m・材料キーで塗る。
// 手本: 町家/農家/土蔵、四合院(灰煉瓦・月門・影壁)、中庭の家(マシュラビーヤ・イーワン・丸屋根)、
//       日干し煉瓦の家(風の塔バードギール・梁の木口・青い戸)、丸太の家(芝屋根・高床の倉スタッブール)とハンザの階段破風。
import {box,rod,ring,plate,X,Y,archPts,part,addHouse} from './fantasy_kit1.js';
import {GRID} from './parts_common.js';
const FL=GRID.floor,PL=GRID.plinth;
// 切妻屋根(軒 y=0・棟はx向き・妻の三角つき)
function gable(B,k,w,d,rise,ov,gk){const a=w/2+ov,c=d/2+ov;
 const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
 q([-a,0,c],[a,0,c],[a,rise,0],[-a,rise,0]);q([a,0,-c],[-a,0,-c],[-a,rise,0],[a,rise,0]);
 if(gk)[-1,1].forEach(s=>plate(B,gk,[[-d/2,0],[d/2,0],[0,rise*.92]],[s*(w/2-.04),0,0],[0,0,1],[0,1,0]));
 box(B,k,w+2*ov+.3,.24,.44,0,rise-.06,0,0,'')}
// 寄棟屋根(軒 y=0)
function hip(B,k,w,d,rise,ov,rl){const a=w/2+ov,c=d/2+ov;
 const q=(p1,p2,p3,p4)=>{B.two(k,p1,p2,p3);B.two(k,p1,p3,p4)};
 q([-a,0,c],[a,0,c],[rl/2,rise,0],[-rl/2,rise,0]);q([a,0,-c],[-a,0,-c],[-rl/2,rise,0],[rl/2,rise,0]);
 q([a,0,c],[a,0,-c],[rl/2,rise,0],[rl/2,rise,0]);q([-a,0,-c],[-a,0,c],[-rl/2,rise,0],[-rl/2,rise,0]);
 box(B,k,rl+.5,.22,.42,0,rise-.05,0,0,'')}
// 丸屋根(下の輪 y=0・半径r・高さh)
function dome(B,k,r,h,seg=12){const st=4;
 for(let i=0;i<st;i++){const a0=Math.PI/2*i/st,a1=Math.PI/2*(i+1)/st;
  ring(B,k,r*Math.cos(a0),Math.max(.03,r*Math.cos(a1)),h*Math.sin(a0),h*Math.sin(a1),seg,{cap:i===st-1})}}
// 胸壁(平屋根のふち)。y=屋根面
function parapet(B,k,w,d,y,h,t=.3){box(B,k,w,h,t,0,y,d/2-t/2);box(B,k,w,h,t,0,y,-d/2+t/2);
 box(B,k,t,h,d,w/2-t/2,y,0);box(B,k,t,h,d,-w/2+t/2,y,0)}
// 格子の窓(枠+縦横の桟+奥の暗がり)。原点=下の真ん中
function latticeWin(B,w,h,frame,back='dark'){box(B,frame,w+.16,h+.16,.09,0,-.08,0,0,'');
 box(B,back,w,h,.06,0,0,.03,0,'');
 const n=Math.max(2,Math.round(w/.34));
 for(let i=1;i<n;i++)box(B,frame,.055,h,.05,-w/2+w*i/n,0,.07,0,'');
 box(B,frame,w,.055,.05,0,h/2-.03,.07,0,'')}

// ================= 1) 日本 =================
// 構法: 木の軸組と土壁・瓦か茅の大きな屋根・縁側と障子(農家)、格子とのれん(町家)、白壁の土蔵。
const JP={w:8,d:6};
part('jp_body','土壁の本体(2階)','柱の見える土壁・低い2階。町家と農家の共通の体','日本の町家・農家',B=>{
 box(B,'stone_cut',JP.w+.3,PL,JP.d+.3,0,0,0);box(B,'plaster',JP.w,4.4,JP.d,0,PL,0);
 for(let i=0;i<5;i++)box(B,'timber',.2,4.4,.12,-JP.w/2+.1+i*(JP.w-.2)/4,PL,JP.d/2+.03,0,'');
 box(B,'timber',JP.w+.16,.24,.16,0,PL+2.55,JP.d/2+.04,0,'');
 box(B,'timber',JP.w+.16,.24,.16,0,PL+4.4-.24,JP.d/2+.04,0,'')});
part('jp_body_low','土壁の本体(平屋)','農家の平屋。縁側と障子を受ける','日本の農家',B=>{
 box(B,'stone_cut',JP.w+.3,PL,JP.d+.3,0,0,0);box(B,'plaster',JP.w,FL,JP.d,0,PL,0);
 for(let i=0;i<5;i++)box(B,'timber',.2,FL,.12,-JP.w/2+.1+i*(JP.w-.2)/4,PL,JP.d/2+.03,0,'');
 box(B,'timber',JP.w+.16,.24,.16,0,PL+FL-.24,JP.d/2+.04,0,'')});
part('jp_roof_tile','瓦の切妻','町家の瓦屋根と棟瓦・妻の白壁','日本の町家',B=>gable(B,'kawara',JP.w,JP.d,1.9,.75,'plaster'));
part('jp_roof_thatch','茅の切妻','農家の急な茅葺きと棟の押さえ','日本の農家',B=>{
 gable(B,'thatch',JP.w,JP.d,3.0,.95,'plaster');
 box(B,'thatch|0.8',JP.w+1.5,.34,.5,0,2.82,0,0,'');
 [-1,1].forEach(s=>box(B,'thatch|0.85',JP.w+1.3,.3,.42,0,-.05,s*(JP.d/2+.8),0,''))});
part('jp_engawa','縁側(3マス)','板の縁側・柱・踏み石。部屋と庭の間','日本の農家',B=>{
 box(B,'plank',6,.16,1.15,0,.34,.58,0,'');
 for(let i=0;i<4;i++)box(B,'timber',.15,.36,.15,-2.7+i*1.8,0,1.02,0,'b');
 for(let i=0;i<4;i++)box(B,'timber',.15,2.15,.15,-2.7+i*1.8,.5,1.02,0,'');
 box(B,'timber',6.1,.16,.16,0,2.58,1.02,0,'');
 box(B,'stone_cut',1.5,.18,.55,0,0,1.45)});
part('jp_shoji','障子(2枚)','紙の障子と木の桟。光を通す壁','日本の農家',B=>{
 [-.82,.82].forEach(x=>{box(B,'timber',1.6,2.15,.08,x,0,0,0,'');
  box(B,'felt',1.42,1.97,.05,x,.09,.035,0,'');
  for(let i=1;i<4;i++)box(B,'timber',.045,1.97,.04,x-.71+1.42*i/4,.09,.07,0,'');
  [.62,1.28].forEach(y=>box(B,'timber',1.42,.045,.04,x,y,.07,0,''))})});
part('jp_lattice','町家の格子','通りに面する細い木格子と下の板','日本の町家',B=>{
 box(B,'timber',3.4,2.3,.09,0,0,0,0,'');box(B,'dark',3.16,1.62,.06,0,.56,.035,0,'');
 for(let i=0;i<11;i++)box(B,'timber',.06,1.62,.05,-1.5+i*.3,.56,.075,0,'');
 box(B,'plank',3.16,.48,.05,0,.04,.06,0,'')});
part('jp_noren','のれん','店先の藍ののれんと竿','日本の町家',B=>{
 rod(B,'timber',[-1.05,0,0],[1.05,0,0],.07,.07,'');
 [-.66,0,.66].forEach((x,i)=>{box(B,'paint_blue',.6,.95,.045,x,-1.0,0,0,'');
  if(i===1)box(B,'paint_white',.3,.3,.03,x,-.62,.035,0,'')})});
part('jp_door','引き戸','木の引き戸と敷居・踏み石','日本の町家・農家',B=>{
 box(B,'timber',1.5,2.25,.1,0,0,0,0,'');box(B,'door_wood',1.28,2.08,.07,0,0,.045,0,'');
 box(B,'timber',.06,2.08,.05,0,0,.09,0,'');box(B,'stone_cut',1.7,.15,.6,0,0,.34)});
part('jp_kura','土蔵','白壁・黒い腰・小さい窓の蔵。火事から守る倉','日本の土蔵',B=>{
 box(B,'roof_dark',4.1,1.15,4.1,0,0,0);box(B,'plaster',4,3.1,4,0,1.15,0);
 box(B,'roof_dark',1.15,1.95,.12,0,0,2.04,0,'');box(B,'dark',.62,.55,.07,0,3.15,2.03,0,'');
 box(B,'timber',.82,.12,.1,0,3.72,2.05,0,'');
 const q=(p1,p2,p3,p4)=>{B.two('kawara',p1,p2,p3);B.two('kawara',p1,p3,p4)};
 q([-2.55,4.25,2.55],[2.55,4.25,2.55],[2.55,5.95,0],[-2.55,5.95,0]);
 q([2.55,4.25,-2.55],[-2.55,4.25,-2.55],[-2.55,5.95,0],[2.55,5.95,0]);
 [-1,1].forEach(s=>plate(B,'plaster',[[-2,0],[2,0],[0,1.55]],[s*1.96,4.25,0],[0,0,1],[0,1,0]));
 box(B,'kawara',5.4,.26,.44,0,5.9,0,0,'')});
part('jp_fence','竹垣(2マス)','庭の竹の垣根と柱','日本の農家',B=>{
 box(B,'weave',4,1.25,.09,0,.12,0,0,'');
 [-1.95,0,1.95].forEach(x=>box(B,'timber',.14,1.55,.14,x,0,0,0,'b'));
 [.42,1.12].forEach(y=>box(B,'timber',4.05,.08,.07,0,y,.07,0,''))});

// ================= 2) 中国 =================
// 構法: 灰煉瓦の壁と赤い柱・反った灰瓦の屋根・中庭を囲む(四合院)。月門・影壁・石獅子が変化をつける。
const CN={w:8,d:6};
part('cn_body','灰煉瓦の本体','灰色の煉瓦・赤い柱と梁・石の土台','中国の四合院',B=>{
 box(B,'stone_cut',CN.w+.35,PL,CN.d+.35,0,0,0);box(B,'brick_grey',CN.w,3.3,CN.d,0,PL,0);
 [-1,1].forEach(s=>box(B,'timber_red',.3,3.3,.3,s*(CN.w/2-.12),PL,CN.d/2+.05,0,''));
 [-2,0,2].forEach(x=>box(B,'timber_red',.24,3.3,.2,x,PL,CN.d/2+.04,0,''));
 box(B,'timber_red',CN.w+.25,.3,.3,0,PL+3.3-.3,CN.d/2+.06,0,'')});
part('cn_roof','反った灰瓦の寄棟','軒先の反りと組物の帯・棟瓦','中国の四合院',B=>{
 box(B,'timber_red',CN.w+.35,.42,CN.d+.35,0,-.42,0);
 hip(B,'slate',CN.w,CN.d,2.1,.95,3.2);
 [-1,1].forEach(s=>[-1,1].forEach(t=>rod(B,'slate|0.85',[s*(CN.w/2+.55),.12,t*(CN.d/2+.55)],[s*(CN.w/2+1.05),.62,t*(CN.d/2+1.05)],.2,.16,'')))});
part('cn_door','赤い両開き戸','朱の戸・真鍮の環・石の敷居','中国の四合院',B=>{
 box(B,'timber_red',1.85,2.5,.12,0,0,0,0,'');
 [-.42,.42].forEach(x=>{box(B,'paint_red',.78,2.32,.08,x,0,.05,0,'');
  box(B,'brass',.13,.13,.06,x*.45,1.12,.12,0,'')});
 box(B,'stone_cut',2.1,.16,.65,0,0,.36)});
part('cn_window','格子の窓','赤い枠の木格子。紙を貼る窓','中国の四合院',B=>latticeWin(B,1.5,1.35,'timber_red','felt'));
part('cn_moongate','月門','中庭と中庭をつなぐ丸い門の壁','中国の四合院・庭',B=>{
 box(B,'brick_grey',1.15,2.9,.4,-1.85,0,0);box(B,'brick_grey',1.15,2.9,.4,1.85,0,0);
 box(B,'brick_grey',4.85,.75,.4,0,2.9,0);box(B,'brick_grey',4.85,.32,.42,0,0,0);
 const n=14,R=1.28;for(let i=0;i<n;i++){const a0=Math.PI*2*i/n,a1=Math.PI*2*(i+1)/n;
  rod(B,'stone_cut',[R*Math.cos(a0),1.62+R*Math.sin(a0),0],[R*Math.cos(a1),1.62+R*Math.sin(a1),0],.3,.46,'')}
 box(B,'slate',5.15,.16,.72,0,3.65,0,0,'');box(B,'stone_cut',2.2,.14,.9,0,0,.15)});
part('cn_screen','影壁','門の内側で視線と風を止める壁・瓦の笠','中国の四合院',B=>{
 box(B,'brick_grey',3.6,2.45,.38,0,0,0);box(B,'plaster',2.7,1.65,.07,0,.42,.21,0,'');
 box(B,'paint_red',1.1,1.1,.05,0,.68,.26,0,'');box(B,'brass',.5,.5,.04,0,.98,.3,0,'');
 box(B,'slate',3.95,.18,.75,0,2.45,0,0,'');box(B,'stone_cut',3.8,.3,.6,0,0,0)});
part('cn_wall','中庭の塀(2マス)','灰煉瓦の塀と瓦の笠','中国の四合院',B=>{
 box(B,'brick_grey',4,1.95,.36,0,0,0);box(B,'slate',4.25,.16,.68,0,1.95,0,0,'');
 box(B,'stone_cut',4.1,.32,.5,0,0,0)});
part('cn_wing','脇の棟(廂房)','中庭の横の小さい棟。灰煉瓦と灰瓦','中国の四合院',B=>{
 box(B,'stone_cut',4.3,PL,5.3,0,0,0);box(B,'brick_grey',4,2.75,5,0,PL,0);
 box(B,'paint_red',.95,1.95,.09,-.95,PL,2.53,0,'');
 box(B,'timber_red',1.26,1.2,.09,.95,PL+.95,2.53,0,'');box(B,'felt',1.08,1.02,.06,.95,PL+1.04,2.58,0,'');
 [-.36,0,.36].forEach(dx=>box(B,'timber_red',.055,1.02,.05,.95+dx,PL+1.04,2.63,0,''));
 const q=(p1,p2,p3,p4)=>{B.two('slate',p1,p2,p3);B.two('slate',p1,p3,p4)};
 q([-2.6,PL+2.75,3.1],[2.6,PL+2.75,3.1],[2.6,PL+4.45,0],[-2.6,PL+4.45,0]);
 q([2.6,PL+2.75,-3.1],[-2.6,PL+2.75,-3.1],[-2.6,PL+4.45,0],[2.6,PL+4.45,0]);
 [-1,1].forEach(s=>plate(B,'brick_grey',[[-2.5,0],[2.5,0],[0,1.55]],[s*1.96,PL+2.75,0],[0,0,1],[0,1,0]));
 box(B,'slate',5.5,.24,.42,0,PL+4.4,0,0,'')});
part('cn_lion','石獅子','門前の石の獅子と台','中国の四合院',B=>{
 box(B,'stone_cut',.95,.55,.95,0,0,0);box(B,'granite',.62,.72,1.05,0,.55,-.05);
 ring(B,'granite',.34,.3,1.12,1.62,9,{cz:.28,cap:true});
 box(B,'granite',.5,.34,.4,0,1.28,.52,0,'');
 [-1,1].forEach(s=>box(B,'granite',.2,.62,.2,s*.24,.55,.42,0,''))});

// ================= 3) 中東 =================
// 構法: 砂岩・漆喰の厚い壁と平屋根・胸壁、中庭に面するイーワン、木格子の出窓マシュラビーヤ、丸屋根。
const ME={w:8,d:6};
part('me_body','砂岩の本体(2階)','厚い壁・平屋根と胸壁・帯の飾り','中東の中庭の家',B=>{
 box(B,'sandstone',ME.w,5.2,ME.d,0,0,0);
 box(B,'plaster_ochre',ME.w+.18,.3,ME.d+.18,0,2.55,0,0,'');
 box(B,'earth',ME.w-.5,.12,ME.d-.5,0,5.2,0,0,'');
 parapet(B,'sandstone',ME.w,ME.d,5.2,.62,.32)});
part('me_dome','丸屋根','円筒の台の上の白い丸屋根と真鍮の尖り','中東の丸屋根の家',B=>{
 ring(B,'sandstone',1.95,1.85,0,.75,14,{});
 for(let i=0;i<3;i++)box(B,'dark',.42,.5,.08,Math.sin(i*2.1)*1.9,.14,Math.cos(i*2.1)*1.9,0,'');
 // dome は原点基準なので y をずらして描く
 const g0={};for(const k in B.g)g0[k]=B.g[k].length;
 dome(B,'marble',1.9,1.95,14);
 for(const k in B.g){const a=B.g[k];for(let i=g0[k]||0;i<a.length;i+=3)a[i+1]+=.72}
 box(B,'brass',.09,.85,.09,0,2.55,0,0,'');ring(B,'brass',.2,.05,2.95,3.3,8,{})});
part('me_mashrabiya','マシュラビーヤ','木格子の張り出し窓。持ち送りで受ける','中東の中庭の家',B=>{
 [-.85,0,.85].forEach(x=>rod(B,'timber',[x,-.8,-.05],[x,-.08,.78],.17,.17,''));
 box(B,'timber',2.5,.16,1.0,0,-.08,.45,0,'');
 box(B,'plank',2.5,1.85,.9,0,.08,.42);
 box(B,'dark',2.2,1.45,.06,0,.3,.9,0,'');
 for(let i=0;i<7;i++)box(B,'timber',.06,1.45,.05,-1.02+i*.34,.3,.95,0,'');
 [.72,1.18].forEach(y=>box(B,'timber',2.2,.06,.05,0,y,.95,0,''));
 box(B,'timber',2.75,.16,1.15,0,1.93,.44,0,'')});
part('me_arch_door','アーチの戸','石の枠と重い木の戸・踏み石','中東の中庭の家',B=>{
 box(B,'sandstone',1.9,2.85,.16,0,0,0,0,'');
 plate(B,'door_wood',archPts(1.35,2.5),[0,0,.1],X,Y);
 box(B,'timber',.07,2.1,.05,0,0,.14,0,'');
 [-.32,.32].forEach(x=>box(B,'brass',.12,.12,.06,x,1.15,.15,0,''));
 box(B,'stone_cut',2.1,.16,.65,0,0,.36)});
part('me_arch_win','アーチの窓','石の枠のアーチ窓と格子','中東の中庭の家',B=>{
 box(B,'sandstone',1.05,1.75,.12,0,-.1,0,0,'');
 plate(B,'dark',archPts(.78,1.5),[0,0,.08],X,Y);
 [-.2,.2].forEach(x=>box(B,'timber',.05,1.25,.04,x,0,.12,0,''));
 box(B,'sandstone',1.2,.14,.2,0,-.24,.04,0,'')});
part('me_iwan','イーワン','中庭に開くアーチの広間。両脇の壁と上の帯','中東の中庭の家',B=>{
 [-1,1].forEach(s=>box(B,'sandstone',.65,3.5,2.2,s*1.95,0,0));
 box(B,'sandstone',4.55,1.05,2.2,0,3.5,0);
 plate(B,'plaster_ochre',archPts(3.3,3.55),[0,0,1.12],X,Y);
 plate(B,'dark',archPts(2.75,3.15),[0,0,1.16],X,Y);
 box(B,'earth',4.55,.14,2.5,0,0,.1,0,'');
 parapet(B,'sandstone',4.55,2.2,4.55,.45,.28)});
part('me_fountain','中庭の噴水','八角の水盤と柱・水の面','中東の中庭の家',B=>{
 ring(B,'marble',1.35,1.25,0,.62,8,{});
 ring(B,'glass',1.12,1.12,.5,.6,8,{cap:true});
 box(B,'marble',.3,1.15,.3,0,.5,0);ring(B,'marble',.55,.42,1.6,1.82,8,{cap:true});
 box(B,'brass',.08,.4,.08,0,1.82,0,0,'')});
part('me_pergola','屋上の日よけ棚','柱と梁の棚・つるの葉','中東の中庭の家',B=>{
 [-1,1].forEach(s=>[-1,1].forEach(t=>box(B,'timber',.15,2.1,.15,s*1.7,0,t*.95,0,'b')));
 for(let i=0;i<5;i++)box(B,'timber',.11,.11,2.5,-1.7+i*.85,2.1,0,0,'');
 [-1,1].forEach(t=>box(B,'timber',3.8,.13,.13,0,1.98,t*.95,0,''));
 [[-1.1,.4],[.2,-.5],[1.15,.45]].forEach(([x,z])=>box(B,'leaf',1.25,.3,1.05,x,2.22,z,0,''))});
part('me_wall_gate','中庭の壁と門','砂岩の壁・アーチの門・胸壁の笠','中東の中庭の家',B=>{
 box(B,'sandstone',1.6,2.6,.42,-1.9,0,0);box(B,'sandstone',1.6,2.6,.42,1.9,0,0);
 box(B,'sandstone',5.4,.7,.42,0,2.6,0);
 plate(B,'door_wood',archPts(1.5,2.45),[0,0,.1],X,Y);
 box(B,'sandstone',5.55,.18,.62,0,3.3,0,0,'')});

// ================= 4) 砂漠(日干し煉瓦) =================
// 構法: 土の厚い壁と平屋根、梁の木口が表に出る、風の塔(バードギール)、青い戸、小さい深い窓、なつめ椰子。
const MA={w:8,d:6};
part('mea_body','日干し煉瓦の本体','土の壁・平屋根と胸壁・梁の木口の列','砂漠の日干し煉瓦の家',B=>{
 box(B,'mud',MA.w,4.6,MA.d,0,0,0);
 box(B,'mud|0.9',MA.w-.4,.14,MA.d-.4,0,4.6,0,0,'');
 parapet(B,'mud',MA.w,MA.d,4.6,.55,.35);
 for(let i=0;i<6;i++)box(B,'timber',.15,.15,.75,-MA.w/2+.75+i*(MA.w-1.5)/5,3.95,MA.d/2+.18,0,'')});
part('mea_windtower','風の塔','屋上の塔。四方に開く口で風を取りこむ','砂漠の風の塔の家',B=>{
 box(B,'mud',2.1,4.3,2.1,0,0,0);
 for(let i=0;i<3;i++){const x=-.62+i*.62;
  box(B,'dark',.36,2.3,.09,x,1.65,1.06,0,'');box(B,'dark',.36,2.3,.09,x,1.65,-1.06,0,'');
  box(B,'dark',.09,2.3,.36,1.06,1.65,x,0,'');box(B,'dark',.09,2.3,.36,-1.06,1.65,x,0,'')}
 box(B,'mud|0.92',2.45,.28,2.45,0,4.3,0,0,'');
 box(B,'timber',.14,.14,2.9,0,4.02,0,0,'')});
part('mea_dome','土の丸屋根','日干し煉瓦の丸屋根と小さい尖り','砂漠の日干し煉瓦の家',B=>{
 ring(B,'mud',1.7,1.62,0,.55,12,{});
 const g0={};for(const k in B.g)g0[k]=B.g[k].length;
 dome(B,'mud|0.96',1.68,1.7,12);
 for(const k in B.g){const a=B.g[k];for(let i=g0[k]||0;i<a.length;i+=3)a[i+1]+=.52}
 box(B,'timber',.09,.6,.09,0,2.1,0,0,'')});
part('mea_door_blue','青い戸','青く塗った戸・木のまぐさ・踏み石','砂漠のアドベの家',B=>{
 box(B,'timber',1.55,2.4,.12,0,0,0,0,'');box(B,'paint_blue',1.28,2.22,.08,0,0,.05,0,'');
 box(B,'timber',1.75,.18,.18,0,2.4,.05,0,'');box(B,'brass',.11,.11,.06,.42,1.1,.12,0,'');
 box(B,'stone_cut',1.75,.15,.6,0,0,.34)});
part('mea_window','小さい深い窓','厚い壁の小窓と青い雨戸','砂漠の日干し煉瓦の家',B=>{
 box(B,'mud|0.88',1.0,1.15,.14,0,-.08,0,0,'');box(B,'dark',.58,.82,.07,0,.08,.06,0,'');
 [-1,1].forEach(s=>box(B,'paint_blue',.34,.92,.05,s*.52,.03,.07,0,''));
 box(B,'timber',1.15,.12,.16,0,1.08,.05,0,'')});
part('mea_annex','低い土の増築','横の低い棟・平屋根・梁の木口','砂漠の日干し煉瓦の家',B=>{
 box(B,'mud',4,3.0,4.4,0,0,0);parapet(B,'mud',4,4.4,3.0,.45,.32);
 box(B,'door_wood',.95,1.9,.09,-.9,0,2.23,0,'');box(B,'dark',.55,.7,.07,.95,1.55,2.23,0,'');
 for(let i=0;i<3;i++)box(B,'timber',.14,.14,.65,-1.3+i*1.3,2.55,2.35,0,'')});
part('mea_wall','土の塀(2マス)','中庭を囲む土の塀と梁の木口','砂漠の日干し煉瓦の家',B=>{
 box(B,'mud',4,1.9,.45,0,0,0);box(B,'mud|0.9',4.15,.2,.62,0,1.9,0,0,'');
 for(let i=0;i<3;i++)box(B,'timber',.13,.13,.6,-1.35+i*1.35,1.5,.3,0,'')});
part('mea_stair','外の土の階段','屋上へ上がる土の階段と手すり壁','砂漠の日干し煉瓦の家',B=>{
 for(let i=0;i<8;i++)box(B,'mud',1.15,.32*(i+1),.48,0,0,-1.68+i*.48);
 box(B,'mud|0.92',.24,1.0,4.3,.72,.9,0)});
part('mea_palm','なつめ椰子','中庭の椰子。幹と葉の冠','砂漠の中庭',B=>{
 let p=[0,0,0];for(let i=0;i<5;i++){const q=[.16*Math.sin(i*.7),1.05*(i+1),.1*i];
  rod(B,'bark',p,q,.34-i*.03,.34-i*.03,'');p=q}
 for(let i=0;i<8;i++){const a=Math.PI*2*i/8;
  rod(B,'leaf',p,[p[0]+1.6*Math.cos(a),p[1]+.8,p[2]+1.6*Math.sin(a)],.24,.14,'');
  rod(B,'leaf|0.85',[p[0]+1.6*Math.cos(a),p[1]+.8,p[2]+1.6*Math.sin(a)],
   [p[0]+2.35*Math.cos(a),p[1]+.1,p[2]+2.35*Math.sin(a)],.19,.11,'');
  box(B,'leaf|0.92',.85,.16,.5,p[0]+1.55*Math.cos(a),p[1]+.72,p[2]+1.55*Math.sin(a),-a,'')}
 ring(B,'paint_orange',.3,.24,p[1]-.55,p[1]-.15,8,{cx:p[0],cz:p[2],cap:true})});

// ================= 5) 北欧 =================
// 構法: 横に組んだ丸太・草の屋根(芝)、柱の玄関、赤い戸と白い窓枠、高床の倉(スタッブール)、
//       ハンザの煉瓦の家は階段状の破風と荷揚げ梁。
const NE={w:8,d:6};
part('ne_logbody','丸太の本体','横に組んだ丸太の壁・角の木口・石の土台','北欧の丸太の家',B=>{
 box(B,'rubble',NE.w+.35,.55,NE.d+.35,0,0,0);box(B,'bark',NE.w,2.75,NE.d,0,.55,0);
 for(let i=0;i<5;i++){const y=.95+i*.52;
  box(B,'bark|0.78',NE.w,.15,.1,0,y,NE.d/2+.02,0,'');box(B,'bark|0.78',NE.w,.15,.1,0,y,-NE.d/2-.02,0,'')}
 [-1,1].forEach(s=>[-1,1].forEach(t=>{for(let i=0;i<4;i++)
  ring(B,i%2?'plank':'bark|0.85',.19,.19,.72+i*.66,1.18+i*.66,6,{cx:s*(NE.w/2+.06),cz:t*(NE.d/2+.06)})}))});
part('ne_turfroof','草の切妻','芝をのせた屋根・軒の土の巻き・板の妻','北欧の丸太の家',B=>{
 gable(B,'grass',NE.w,NE.d,2.05,.8,'plank');
 [-1,1].forEach(s=>box(B,'earth',NE.w+1.75,.34,.46,0,-.08,s*(NE.d/2+.72),0,''));
 box(B,'earth|0.9',NE.w+1.9,.3,.62,0,1.92,0,0,'')});
part('ne_porch','柱の玄関','柱と小さい切妻の玄関・板の床','北欧の丸太の家',B=>{
 box(B,'plank',2.3,.16,1.5,0,.28,.72,0,'');
 [-1,1].forEach(s=>{box(B,'timber',.19,2.25,.19,s*.95,.44,1.32,0,'');
  rod(B,'timber',[s*.95,2.15,1.32],[s*.45,2.62,.75],.12,.12,'')});
 const q=(p1,p2,p3,p4)=>{B.two('plank|0.8',p1,p2,p3);B.two('plank|0.8',p1,p3,p4)};
 q([-1.45,2.72,1.75],[0,3.55,1.75],[0,3.55,-.25],[-1.45,2.72,-.25]);
 q([0,3.55,1.75],[1.45,2.72,1.75],[1.45,2.72,-.25],[0,3.55,-.25]);
 plate(B,'plank',[[-1.15,2.72],[1.15,2.72],[0,3.45]],[0,0,1.45],X,Y);
 box(B,'paint_red',.16,.5,.16,0,3.5,1.45,0,'');
 box(B,'stone_cut',1.3,.2,.55,0,0,1.72)});
part('ne_door','赤い戸','赤く塗った戸と白い枠','北欧の丸太の家',B=>{
 box(B,'paint_white',1.35,2.3,.1,0,0,0,0,'');box(B,'paint_red',1.1,2.12,.08,0,0,.045,0,'');
 box(B,'brass',.1,.1,.06,.36,1.05,.11,0,'');box(B,'stone_cut',1.55,.15,.55,0,0,.32)});
part('ne_window','白い枠の窓','白い窓枠・ガラス・赤い雨戸','北欧の丸太の家',B=>{
 box(B,'paint_white',1.15,1.3,.09,0,-.08,0,0,'');box(B,'glass',.92,1.08,.06,0,.03,.04,0,'');
 box(B,'paint_white',.06,1.08,.05,0,.03,.08,0,'');box(B,'paint_white',.92,.06,.05,0,.55,.08,0,'');
 [-1,1].forEach(s=>box(B,'paint_red',.4,1.22,.05,s*.82,-.02,.03,0,''))});
part('ne_chimney','石の煙突','棟の脇の石の煙突と笠','北欧の丸太の家',B=>{
 box(B,'rubble',.72,1.95,.72,0,0,0);box(B,'stone_cut',.92,.16,.92,0,1.95,0,0,'');
 box(B,'dark',.42,.24,.42,0,2.11,0,0,'')});
part('ne_stabbur','高床の倉','柱の上の板の倉・草の屋根・外の階段(スタッブール)','北欧の高床の倉',B=>{
 [-1,1].forEach(s=>[-1,1].forEach(t=>box(B,'timber',.24,1.25,.24,s*1.35,0,t*1.15,0,'b')));
 box(B,'plank',3.5,.18,3.1,0,1.25,0,0,'');box(B,'plank',3.3,2.15,2.9,0,1.43,0);
 box(B,'door_wood',.9,1.75,.08,0,1.55,1.48,0,'');
 [-1,1].forEach(s=>box(B,'timber',.18,2.15,.18,s*1.58,1.43,1.38,0,''));
 const q=(p1,p2,p3,p4)=>{B.two('grass',p1,p2,p3);B.two('grass',p1,p3,p4)};
 q([-2.15,3.58,2.0],[2.15,3.58,2.0],[2.15,4.85,0],[-2.15,4.85,0]);
 q([2.15,3.58,-2.0],[-2.15,3.58,-2.0],[-2.15,4.85,0],[2.15,4.85,0]);
 [-1,1].forEach(s=>plate(B,'plank',[[-1.45,0],[1.45,0],[0,1.18]],[s*1.61,3.58,0],[0,0,1],[0,1,0]));
 box(B,'earth',4.55,.26,.5,0,4.78,0,0,'');
 for(let i=0;i<5;i++)box(B,'plank',1.05,.13,.4,0,.3*i,2.55-i*.34,0,'')});
part('ne_fence','丸太の柵(2マス)','横木の柵と柱','北欧の丸太の家',B=>{
 [-1.9,0,1.9].forEach(x=>box(B,'timber',.17,1.25,.17,x,0,0,0,'b'));
 [.45,.92].forEach(y=>rod(B,'bark',[-2.05,y,0],[2.05,y,0],.13,.13,''))});
part('ne_brickbody','煉瓦の本体(3階)','ハンザの商家の赤煉瓦・白い帯・窓の列','ハンザの家',B=>{
 box(B,'brick_red',6,7.2,7,0,0,0);
 [2.35,4.75].forEach(y=>box(B,'plaster',6.16,.2,7.16,0,y,0,0,''));
 [1.25,3.65,6.0].forEach(y=>[-1.8,1.8].forEach(x=>{
  box(B,'plaster',.95,1.35,.09,x,y-.68,3.52,0,'');box(B,'dark',.74,1.14,.06,x,y-.58,3.57,0,'')}));
 plate(B,'door_wood',archPts(1.35,2.5),[0,0,3.56],X,Y);
 box(B,'stone_cut',1.7,.16,.6,0,0,3.8)});
part('ne_stepgable','階段状の破風','段々に上がる破風・白い笠・荷揚げ梁','ハンザの家',B=>{
 for(let i=0;i<5;i++){const w=6-i*1.08;
  box(B,'brick_red',w,.92,.55,0,i*.92,0);box(B,'plaster',w+.18,.14,.68,0,i*.92+.92,0,0,'')}
 box(B,'brick_red',.55,.75,.55,0,5.3,0);
 [1.35,3.2].forEach(y=>{box(B,'plaster',.8,1.05,.08,0,y,.3,0,'');box(B,'dark',.6,.86,.06,0,y+.1,.35,0,'')});
 box(B,'timber',.2,.2,1.7,0,4.55,.85,0,'');
 rod(B,'rope',[0,4.5,1.62],[0,3.7,1.62],.05,.05,'');
 box(B,'plank',.55,.55,.55,0,3.12,1.62,0,'')});

part('ne_brickroof','煉瓦の家の切妻','階段破風の後ろのスレート屋根','ハンザの家',B=>gable(B,'slate',6,7,2.7,.35,'brick_red'));

// ================= 組む決まり(5文化の基本の家) =================
const RULES={
 jp_town:r=>{const L=[{key:'jp_body',x:0,y:0,z:0},{key:'jp_roof_tile',x:0,y:PL+4.4,z:0},
   {key:'jp_lattice',x:-1.9,y:PL,z:JP.d/2+.02},{key:'jp_door',x:2.35,y:PL,z:JP.d/2+.02},
   {key:'jp_noren',x:2.35,y:PL+2.62,z:JP.d/2+.22}];
  if(r()<.55)L.push({key:'jp_kura',x:JP.w/2+2.6,y:0,z:-.7});
  if(r()<.5){L.push({key:'jp_fence',x:-2,y:0,z:JP.d/2+2.5});L.push({key:'jp_fence',x:2,y:0,z:JP.d/2+2.5})}
  return{L,size:{w:14,d:10,h:7.2}}},
 cn_court:r=>{const L=[{key:'cn_body',x:0,y:0,z:0},{key:'cn_roof',x:0,y:PL+3.72,z:0},
   {key:'cn_door',x:0,y:PL,z:CN.d/2+.02},
   {key:'cn_window',x:-2.75,y:PL+1.25,z:CN.d/2+.05},{key:'cn_window',x:2.75,y:PL+1.25,z:CN.d/2+.05}];
  if(r()<.55)L.push({key:'cn_wing',x:CN.w/2+2.5,y:0,z:-.4});
  if(r()<.5){L.push({key:'cn_wall',x:-2.7,y:0,z:CN.d/2+2.6});L.push({key:'cn_moongate',x:2.0,y:0,z:CN.d/2+2.6})}
  if(r()<.45)L.push({key:'cn_lion',x:-1.9,y:0,z:CN.d/2+.55});
  return{L,size:{w:15,d:11,h:6.6}}},
 me_house:r=>{const L=[{key:'me_body',x:0,y:0,z:0},
   {key:'me_arch_door',x:-2.3,y:0,z:ME.d/2+.02},
   {key:'me_mashrabiya',x:1.7,y:3.0,z:ME.d/2+.02},
   {key:'me_arch_win',x:-2.3,y:3.35,z:ME.d/2+.04},{key:'me_arch_win',x:2.9,y:1.15,z:ME.d/2+.04}];
  if(r()<.6)L.push({key:'me_dome',x:-1.9,y:5.28,z:-1.2});
  if(r()<.5)L.push({key:'me_fountain',x:1.6,y:0,z:ME.d/2+2.3});
  if(r()<.45)L.push({key:'me_pergola',x:2.1,y:5.28,z:-1.1});
  return{L,size:{w:11,d:11,h:9.2}}},
 mea_house:r=>{const L=[{key:'mea_body',x:0,y:0,z:0},
   {key:'mea_door_blue',x:-2.2,y:0,z:MA.d/2+.02},
   {key:'mea_window',x:.6,y:1.7,z:MA.d/2+.05},{key:'mea_window',x:2.8,y:1.7,z:MA.d/2+.05}];
  const t=r();if(t<.45)L.push({key:'mea_windtower',x:-2.3,y:4.55,z:-1.3});
  else if(t<.8)L.push({key:'mea_dome',x:-1.9,y:4.62,z:-1.1});
  if(r()<.5)L.push({key:'mea_annex',x:MA.w/2+2.0,y:0,z:-.6});
  if(r()<.5)L.push({key:'mea_palm',x:3.1,y:0,z:MA.d/2+2.2});
  return{L,size:{w:15,d:11,h:9.4}}},
 ne_house:r=>{const L=[{key:'ne_logbody',x:0,y:0,z:0},{key:'ne_turfroof',x:0,y:3.3,z:0},
   {key:'ne_porch',x:-2.2,y:0,z:NE.d/2-.05},{key:'ne_door',x:-2.2,y:.5,z:NE.d/2+.03},
   {key:'ne_window',x:.7,y:1.55,z:NE.d/2+.05},{key:'ne_window',x:2.9,y:1.55,z:NE.d/2+.05},
   {key:'ne_chimney',x:2.5,y:4.35,z:0}];
  if(r()<.55)L.push({key:'ne_stabbur',x:NE.w/2+2.6,y:0,z:-.5,ry:Math.PI/2});
  if(r()<.5){L.push({key:'ne_fence',x:-2,y:0,z:NE.d/2+2.6});L.push({key:'ne_fence',x:2,y:0,z:NE.d/2+2.6})}
  return{L,size:{w:15,d:10.5,h:6.6}}},
};
const NAMES={jp_town:['町家(部品)','日本の町家(手本=京町家。部品11種を決まりで組む: 土壁の本体・瓦の切妻・格子・のれん・土蔵・竹垣)'],
 cn_court:['四合院の家(部品)','中国の四合院(手本=北京の四合院。部品9種: 灰煉瓦・反った灰瓦・赤い戸・格子の窓・月門・影壁・脇の棟・石獅子)'],
 me_house:['中庭の家(部品)','中東の中庭の家(部品9種: 砂岩の本体・丸屋根・マシュラビーヤ・アーチの戸と窓・イーワン・噴水・日よけ棚)'],
 mea_house:['日干し煉瓦の家(部品)','砂漠の日干し煉瓦の家(部品9種: 土の本体・風の塔・土の丸屋根・青い戸・小さい窓・増築・土の塀・外階段・椰子)'],
 ne_house:['丸太の家(部品)','北欧の丸太の家(部品11種: 丸太の本体・草の切妻・柱の玄関・赤い戸・白い窓・高床の倉・柵・ハンザの煉瓦と階段破風)']};
for(const id in NAMES)addHouse(id,NAMES[id][0],NAMES[id][1],RULES[id]);
export const TOWN_KIT6_IDS=Object.keys(NAMES);
