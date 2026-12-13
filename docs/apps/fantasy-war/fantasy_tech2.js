// 異世界の家を、手本にした実在の家の作り方(建築技術)で作り直す(12-12・第2弾5種)。
// fantasy_parts.js の同じ id の部品を入れ替える。寸法は概説から読んだ目安(私の見立てを含む・未確認)。原点=地面の真ん中、表=+Z、単位m。
// 第2弾: キノコの家=南部アフリカのロンダベル / 木の上の家=パプアのコロワイの樹上住居 / 切り株の家=北欧の丸太小屋 /
//         岩をくり抜いた家=カッパドキアの岩窟住居 / 浮島の家=アルプスの高床の穀物小屋(ラカール)
import {KITDEF,DARK} from './house_lib.js';
import {add,qbox,rod,arch,circ,ringBlocks,K as K1} from './fantasy_tech.js';
const K={...K1,cap:0xb83a2c,capD:0x9a2e24,spot:0xf4efe6,plaster:0xe6d7bc,mud:0xb88a5c,ochre:0xc9772e,blue:0x3f6fa8,
 bark:0x5a4330,barkD:0x45331f,leaf:0x4f8a3c,leafD:0x3a6b2c,sago:0x9c7a4a,sagoD:0x7d5f38,log:0x8a6a44,logE:0xc9a878,
 tuff:0xd9c2a0,tuffD:0xc4a882,basalt:0x5c5650,rock:0x8a847b,rockD:0x6c675f,earth:0x6f9a48,larch:0x6b4426,larchD:0x4a2e18,lauze:0x7d7a74};

// ==== 6) キノコの家(手本: 南部アフリカのロンダベル=「太鼓の上に円錐」) ====
// 丸い壁(石や日干し煉瓦を積み、泥としっくいで塗る・裾に石の帯)・円錐の屋根は放射状の垂木の上に草を束ねて段に重ねて葺く(下の段に上の段がかぶさる)・
// 頂に草を束ねた飾り(またはつぼ)・軒は壁より大きく張り出し、柱で支える縁側(ストゥープ)・壁に幾何学の彩色(レソトのリテマ等)。
// 異世界らしさ=屋根の草を赤く染め、白い斑点を散らして、キノコの傘に見せた。目安: 径 約5m・壁 約2m・頂 約5.5m。
function rondavel(b){const R=2.6,Hw=2.1,Re=4.3,Hc=3.6;
 b.cyl(R+.15,R+.2,.35,20,0,.17,0,K.stone);b.cyl(R,R,Hw-.35,20,0,.35+(Hw-.35)/2,0,K.plaster);
 // 壁の彩色の帯(色を交互にした四角を2段)
 for(let i=0;i<24;i++){const t=2*Math.PI*(i+.5)/24;if(Math.abs(Math.atan2(Math.cos(t),Math.sin(t)))<.3)continue;const c=[Math.cos(t)*(R+.02),.9,Math.sin(t)*(R+.02)],tg=[-Math.sin(t),0,Math.cos(t)],nr=[Math.cos(t),0,Math.sin(t)];
  qbox(b,c,tg.map(x=>x*.22),[0,.16,0],nr.map(x=>x*.02),i%2?K.ochre:K.blue);qbox(b,add(c,[0,.32,0]),tg.map(x=>x*.1),[0,.12,0],nr.map(x=>x*.02),i%2?K.blue:K.ochre)}
 // 縁側の柱と、張り出す軒の下の垂木
 for(let i=0;i<10;i++){const t=2*Math.PI*(i+.25)/10;b.box(.16,Hw+.15,.16,Math.cos(t)*(Re-.5),(Hw+.15)/2,Math.sin(t)*(Re-.5),K.woodD)}
 b.cyl(Re-.3,Re-.3,.12,24,0,.06,0,K.stone);
 for(let i=0;i<24;i++){const t=2*Math.PI*i/24;rod(b,[Math.cos(t)*.2,Hw+Hc*.95,Math.sin(t)*.2],[Math.cos(t)*(Re+.1),Hw+.05,Math.sin(t)*(Re+.1)],.08,.08,K.wood)}
 // 草葺きの段: 下から上へ、少しずつ小さく、上の段が下の段にかぶさる(赤く染めた草)
 const rows=7;for(let k=0;k<rows;k++){const f0=k/rows,f1=(k+1.35)/rows;const r0=Re*(1-f0)+.15,r1=Math.max(.15,Re*(1-f1)),y0=Hw+.1+Hc*f0,y1=Hw+.1+Hc*Math.min(1,f1);
  b.cyl(r1,r0,y1-y0,24,0,(y0+y1)/2,0,k%2?K.capD:K.cap);b.cyl(r0+.02,r0+.05,.12,24,0,y0+.04,0,K.capD)}
 // 白い斑点(傘の上に置いた薄い円盤)
 const sp=[[.3,1.3],[1.3,.7],[2.4,1.0],[3.4,.6],[4.3,.9],[5.2,1.2],[.9,2.0],[2.0,2.2],[3.0,1.8],[4.0,2.3],[5.0,2.0],[5.9,1.6],[1.6,2.8],[3.6,2.9],[5.6,2.7]];
 for(const [t,f] of sp){const r=Re*(1-f/Hc*.95),y=Hw+.1+f*1.0;const tilt=Math.atan2(Hc,Re);const nr=[Math.cos(t)*Math.sin(tilt),Math.cos(tilt),Math.sin(t)*Math.sin(tilt)];
  const tg=[-Math.sin(t),0,Math.cos(t)],ax=[nr[1]*tg[2]-nr[2]*tg[1],nr[2]*tg[0]-nr[0]*tg[2],nr[0]*tg[1]-nr[1]*tg[0]];qbox(b,[Math.cos(t)*(r+.1),y+.16,Math.sin(t)*(r+.1)],tg.map(x=>x*.32),ax.map(x=>x*.26),nr.map(x=>x*.05),K.spot)}
 // 頂の飾り(草の束を縛る)・戸と窓
 b.cyl(.25,.4,.5,8,0,Hw+Hc+.2,0,K.capD);b.cyl(.08,.25,.6,6,0,Hw+Hc+.7,0,K.spot);
 const z=R+.03;b.box(1.0,1.75,.12,0,.35+.87,z,K.woodD);b.box(.8,1.6,.06,0,.35+.82,z+.05,K.wood);b.box(.06,.06,.08,.3,1.15,z+.1,K.gold);
 [[-1.6,1.3],[1.6,1.3]].forEach(([x,y])=>{const zz=Math.sqrt(R*R-x*x)+.02;b.box(.55,.5,.1,x,y,zz,K.woodD);b.box(.42,.38,.06,x,y,zz+.04,DARK)})}

// ==== 7) 木の上の家(手本: パプアのコロワイの樹上住居) ====
// 大きな木の幹を柱にして、上を切った所に床を組む・まわりにも細い柱を何本も立てて支え、斜めの突っ張りで固める・
// 床は枝を並べてつるで縛る・壁はサゴヤシの葉柄(縦の筋)を並べる・屋根はサゴヤシの葉を重ねた低い切妻・
// 上り下りは刻みを入れた1本の長い棒(はしご)。目安: 床の高さ 8〜12m(実物は30m を超えるものも)・床 約5×7m。
// 異世界らしさ=幹を切らずに残し、屋根の上に葉を茂らせた。
function korowai(b){const Hf=8,W=4.6,D=5.6,Hw=1.6;
 // 主の幹と根の張り・上の葉
 b.cyl(.55,.95,Hf+4.5,10,0,(Hf+4.5)/2,0,K.bark);for(let i=0;i<5;i++){const t=2*Math.PI*i/5+.3;rod(b,[Math.cos(t)*.5,1.6,Math.sin(t)*.5],[Math.cos(t)*2.0,0,Math.sin(t)*2.0],.4,.3,K.barkD)}
 [[0,Hf+5.5,0,3.2],[1.4,Hf+4.8,.8,2.2],[-1.3,Hf+5.0,-.6,2.4],[.2,Hf+6.8,-.3,2.0]].forEach(([x,y,z,r],i)=>{b.cyl(r*.55,r,r*.8,9,x,y,z,i%2?K.leafD:K.leaf);b.cyl(r*.1,r*.55,r*.5,9,x,y+r*.65,z,i%2?K.leaf:K.leafD)});
 // まわりの細い柱と、斜めの突っ張り
 const posts=[[-W/2,-D/2],[W/2,-D/2],[-W/2,D/2],[W/2,D/2],[-W/2,0],[W/2,0]];
 posts.forEach(([x,z])=>{rod(b,[x*1.25,0,z*1.2],[x,Hf,z],.14,.14,K.woodD);rod(b,[x*.2,Hf*.45,z*.2],[x,Hf-.2,z],.08,.08,K.wood)});
 [[-W/2,-D/2,W/2,D/2],[W/2,-D/2,-W/2,D/2]].forEach(([a,c,d,e])=>rod(b,[a*1.2,Hf*.3,c*1.2],[d,Hf-.3,e],.07,.07,K.wood));
 // 床: 太い梁の上に枝を並べる
 [-D/2,0,D/2].forEach(z=>b.box(W+.6,.18,.18,0,Hf-.1,z,K.woodD));for(let i=0;i<16;i++){const x=-W/2-.2+i*(W+.4)/15;b.box(.12,.1,D+.5,x,Hf+.04,0,i%2?K.wood:K.log)}
 // 壁: サゴヤシの葉柄を縦に並べる(色を少しずつ変える)
 const wall=(ax,az,bx,bz)=>{const L=Math.hypot(bx-ax,bz-az),u=[(bx-ax)/L,0,(bz-az)/L],n=[-u[2],0,u[0]],m=Math.round(L/.14);
  for(let i=0;i<m;i++){const c=[ax+u[0]*(i+.5)*L/m,Hf+.1+Hw/2,az+u[2]*(i+.5)*L/m];qbox(b,c,u.map(x=>x*(L/m/2-.008)),[0,Hw/2,0],n.map(x=>x*.04),[K.sago,K.sagoD,K.sago,K.log][i%4])}
  [.15,Hw-.15].forEach(y=>qbox(b,[(ax+bx)/2+n[0]*.06,Hf+.1+y,(az+bz)/2+n[2]*.06],u.map(x=>x*L/2),[0,.04,0],n.map(x=>x*.03),K.rope))};
 wall(-W/2,D/2,W/2,D/2);wall(W/2,D/2,W/2,-D/2);wall(W/2,-D/2,-W/2,-D/2);wall(-W/2,-D/2,-W/2,D/2);
 b.box(.8,1.25,.1,-1.1,Hf+.75,D/2+.04,DARK);
 // 屋根: サゴヤシの葉を段に重ねた低い切妻(軒は深く垂れる)
 const yR=Hf+.1+Hw,rise=1.5,a=W/2+.8,c=D/2+.7;for(let k=0;k<5;k++){const f0=k/5,f1=(k+1)/5+.07;[-1,1].forEach(s=>b.poly([[s*a*(1-f0),yR-.35+rise*f0,c],[s*a*(1-f1),yR-.35+rise*f1,c],[s*a*(1-f1),yR-.35+rise*f1,-c],[s*a*(1-f0),yR-.35+rise*f0,-c]],k%2?K.attapD:K.attap))}
 [-1,1].forEach(s=>b.poly([[-W/2,yR,s*D/2],[W/2,yR,s*D/2],[0,yR+rise-.35,s*D/2]],K.sagoD));b.box(.2,.2,2*c,0,yR+rise-.33,0,K.attapD);
 // はしご: 刻みを入れた1本の長い棒・はしごを掛ける台
 const p0=[-1.1,0,D/2+4.2],p1=[-1.1,Hf+.05,D/2+.2];rod(b,p0,p1,.16,.16,K.wood);for(let i=1;i<14;i++){const t=i/14;b.box(.34,.05,.12,-1.1,Hf*t,p0[2]+(p1[2]-p0[2])*t,K.woodD)}
 b.box(1.4,.1,.8,-1.1,Hf-.02,D/2+.5,K.wood)}

// ==== 8) 切り株の家(手本: 北欧の丸太小屋) ====
// 皮をむいた丸太を横に積み、角は丸太の下面をえぐって(鞍形の切り欠き)直交する丸太にかぶせ、端を外へ突き出す・最下段の土台丸太は石の礎の上・
// 丸太の間の隙間に苔を詰める・屋根は板の上に白樺の皮を敷き、芝をのせる(芝が落ちないよう軒に押さえの木)・妻に破風板と、小さな窓。
// 異世界らしさ=巨大な切り株を1階にして、その上に丸太小屋を組んだ。目安: 小屋 約5×4m・丸太の径 約25cm。
function logcabin(b){const Rs=4.2,Hs=3.0,y0=Hs,W=5.2,D=4.4,lr=.14,nlog=20;
 // 切り株(樹皮の縦の筋・年輪の天面・根)
 const n=28;for(let i=0;i<n;i++){const t=2*Math.PI*(i+.5)/n,w=2*Math.PI*Rs/n;const tg=[-Math.sin(t),0,Math.cos(t)],nr=[Math.cos(t),0,Math.sin(t)];qbox(b,[Math.cos(t)*Rs,Hs/2,Math.sin(t)*Rs],tg.map(x=>x*(w/2+.03)),[0,Hs/2+(i%3)*.08,0],nr.map(x=>x*(.18+(i%2)*.06)),i%2?K.bark:K.barkD)}
 b.cyl(Rs-.05,Rs-.05,.12,28,0,Hs+.05,0,K.logE);[3.2,2.2,1.2].forEach((r,i)=>b.cyl(r,r,.03,24,0,Hs+.12+i*.005,0,i%2?K.logE:K.log));
 for(let i=0;i<7;i++){const t=2*Math.PI*i/7+.2;rod(b,[Math.cos(t)*(Rs-.2),1.4,Math.sin(t)*(Rs-.2)],[Math.cos(t)*(Rs+2.2),0,Math.sin(t)*(Rs+2.2)],.7,.45,K.barkD)}
 arch(b,0,0,1.1,2.1,Rs+.12,DARK);b.box(1.3,.12,.5,0,.06,Rs+.4,K.stone);[[-2.4,1.8],[2.4,1.8]].forEach(([x,y])=>{const z=Math.sqrt(Rs*Rs-x*x)+.12;circ(b,x,y,.35,z,DARK,10)});
 // 丸太小屋: 前後の壁の丸太と左右の壁の丸太を半段ずらして交互に積み、角で端を突き出す
 for(let k=0;k<nlog;k++){const y=y0+.2+k*lr*.95;const ex=.45;
  if(k%2===0){[-D/2,D/2].forEach(z=>{rod(b,[-W/2-ex,y,z],[W/2+ex,y,z],lr*2,lr*1.9,k%4?K.log:K.logE);b.cyl(lr,lr,.02,8,-W/2-ex,y,z,K.logE,0)})}
  else{[-W/2,W/2].forEach(x=>rod(b,[x,y,-D/2-ex],[x,y,D/2+ex],lr*2,lr*1.9,k%4===1?K.log:K.logE))}}
 const yt=y0+.2+nlog*lr*.95;
 // 苔を詰めた隙間(丸太と丸太の間の緑の細い帯)
 for(let k=2;k<nlog;k+=2)[-D/2,D/2].forEach(z=>b.box(W,.035,.04,0,y0+.2+k*lr*.95-lr*.95,z+(z>0?lr*.92:-lr*.92),K.earth));
 // 戸と窓(丸太を切り抜いた所に枠)
 b.box(.9,1.7,.08,-1.0,y0+1.1,D/2+.18,K.woodD);b.box(.75,1.55,.05,-1.0,y0+1.05,D/2+.22,K.wood);b.box(.6,.5,.08,1.2,y0+1.4,D/2+.18,K.woodD);b.box(.48,.38,.05,1.2,y0+1.4,D/2+.22,K.glass);
 // 妻(丸太を三角に積む)・屋根板の上に白樺の皮と芝・軒の押さえ木・破風板
 const rise=1.6,a=W/2+.7,c=D/2+.7;
 for(let k=0;k<6;k++){const f=k/6,y=yt+f*rise,hw=(W/2)*(1-f);[-D/2,D/2].forEach(z=>rod(b,[-hw,y,z],[hw,y,z],lr*2,lr*1.9,k%2?K.log:K.logE))}
 [-1,1].forEach(s=>{b.poly([[0,yt+rise+.15,c],[s*a,yt-.15,c],[s*a,yt-.15,-c],[0,yt+rise+.15,-c]],0xd8d2c4);b.poly([[0,yt+rise+.38,c],[s*a,yt+.08,c],[s*a,yt+.08,-c],[0,yt+rise+.38,-c]],K.earth);
  rod(b,[s*a,yt+.1,c],[s*a,yt+.1,-c],.18,.18,K.wood);[c+.02,-c-.02].forEach(z=>rod(b,[0,yt+rise+.3,z],[s*(a+.1),yt-.05,z],.25,.06,K.woodD))});
 b.cyl(.4,.6,.5,7,1.2,yt+rise+.35,-.5,K.earth);b.cyl(.15,.15,.6,6,-.9,yt+rise+.1,-.6,K.stone)}

// ==== 9) 岩をくり抜いた家(手本: トルコ・カッパドキアの岩窟住居) ====
// 火山灰が固まった柔らかい凝灰岩の塔(「妖精の煙突」。頂に硬い玄武岩の帽子がのる)を、内側へ掘って部屋にする・
// 戸と窓は岩を刻んで開け、まわりを白く塗る・上の部屋へは岩に刻んだ段・鳩の巣の穴が列に並ぶ(糞を畑の肥料にした)・
// 下の入口には、切り出した石を積んだ表の壁とアーチの戸を足す。目安: 塔の高さ 8〜15m。
function cappadocia(b){
 const chimney=(cx,cz,R,H,cap)=>{const rows=8;for(let k=0;k<rows;k++){const f0=k/rows,f1=(k+1)/rows,r0=R*(1-f0*.72),r1=R*(1-f1*.72);b.cyl(r1,r0,H/rows,14,cx,H*(f0+f1)/2,cz,k%2?K.tuff:K.tuffD)}
  b.cyl(R*.24,R*.3,.5,10,cx,H+.2,cz,K.tuffD);b.cyl(cap*.8,cap*.95,.7,10,cx,H+.75,cz,K.basalt);b.cyl(cap*.3,cap*.8,.6,10,cx,H+1.4,cz,K.basalt)};
 chimney(0,-.6,3.2,8.5,1.4);chimney(3.6,-1.4,2.0,6.0,1.0);chimney(-3.4,-1.2,2.2,5.2,1.1);
 // 刻んだ窓と戸(白い縁取り)・鳩の巣の穴の列
 const fz=(R,cx,cz,y,H,x)=>cz+Math.sqrt(Math.max(.01,(R*(1-y/H*.72))**2-(x-cx)**2));
 [[0,3.2,8.5,-.6,[[-.8,4.2],[.9,4.6],[0,6.2]]],[3.6,2.0,6.0,-1.4,[[3.6,3.2]]],[-3.4,2.2,5.2,-1.2,[[-3.4,2.6]]]].forEach(([cx,R,H,cz,ws])=>ws.forEach(([x,y])=>{const z=fz(R,cx,cz,y,H,x);arch(b,x,y-.45,.75,1.0,z-.02,0xfaf6ee);arch(b,x,y-.4,.55,.85,z+.02,DARK)}));
 for(let j=0;j<2;j++)for(let i=0;i<5;i++){const x=-1.0+i*.5,y=5.4+j*.45,z=fz(3.2,0,-.6,y,8.5,x);b.box(.3,.3,.06,x,y,z-.01,0xfaf6ee);b.box(.16,.18,.06,x,y,z+.02,DARK)}
 // 岩に刻んだ段(外の階段)
 for(let i=0;i<9;i++){const t=-.2+i*.12,r=3.2*(1-(1+i*.33)/8.5*.72)+.3;b.box(.7,.25,.6,Math.sin(t)*r+2.0,.9+i*.36,Math.cos(t)*r-1.6,K.tuffD)}
 // 下の表の壁: 切り出した石を互い違いに積む・アーチの戸・小窓
 const W=4.2,Hm=2.8,zf=2.6;for(let k=0;k<7;k++){const y=k*.4;let x=-W/2;let i=0;while(x<W/2-.01){const w=Math.min(W/2-x,(i+k)%2?.7:.5);b.box(w-.03,.37,.6,x+w/2,y+.2,zf,(i+k)%3?K.tuff:0xcdb594);x+=w;i++}}
 b.box(W+.2,.25,.7,0,Hm+.12,zf,K.tuffD);arch(b,0,0,1.0,2.1,zf+.3,K.woodD);arch(b,0,0,.8,1.95,zf+.34,DARK);
 [-1.4,1.4].forEach(x=>b.box(.45,.55,.06,x,1.7,zf+.31,DARK));b.box(W-.2,Hm,2.5,0,Hm/2,zf-1.4,K.tuff)}

// ==== 10) 浮島の家(手本: スイス・イタリアのアルプスの高床の穀物小屋=ラカール) ====
// 下は石積みの台・その上に木の柱(短い束)を立て、柱の頭に平たい丸い石の円盤をのせて、その上に小屋をのせる(ネズミが登れない)・
// 小屋は角材を横に積んで角を組む(校倉に似た組み方)・屋根は厚い石の板(ロゼ)を重ねて葺いた切妻・妻に小さな戸と木の階段。
// 異世界らしさ=全体を空に浮かぶ岩の島にのせた(岩の下はとがる)。目安: 小屋 約4×4m・台 約1m・石の円盤 径 約60cm。
function raccard(b){const y=7,W=4.2,D=4.6;
 // 浮かぶ岩(下へとがる・段のついた塊)と上の草地
 [[4.6,3.8,1.2,K.rock],[3.8,2.6,1.8,K.rockD],[2.6,1.2,2.2,K.rock],[1.2,.2,2.4,K.rockD]].reduce((yy,[r0,r1,h,c])=>{b.cyl(r0,r1,h,10,0,yy-h/2,0,c);return yy-h},y);
 b.cyl(2.0,.3,3,8,2.6,y-2.5,1.2,K.rockD);b.cyl(4.7,4.6,.45,12,0,y+.22,0,K.earth);
 // 石積みの台
 const yb=y+.45;for(let k=0;k<3;k++){let x=-W/2-.2,i=0;while(x<W/2+.2-.01){const w=Math.min(W/2+.2-x,(i+k)%2?.8:.55);[-D/2-.2,D/2+.2].forEach(z=>b.box(w-.03,.3,.5,x+w/2,yb+.15+k*.32,z,(i+k)%3?K.stone:K.stoneD));x+=w;i++}}
 b.box(W+.4,.95,D,0,yb+.48,0,K.stoneD);
 // 束の柱と、柱の頭の石の円盤
 const yp=yb+.97;for(const x of[-W/2+.3,0,W/2-.3])for(const z of[-D/2+.3,D/2-.3]){b.box(.28,.55,.28,x,yp+.27,z,K.larchD);b.cyl(.42,.36,.14,12,x,yp+.62,z,K.lauze)}
 // 小屋: 角材を横に積み、角で組む(端を少し出す)
 const yc=yp+.69,lh=.24,nl=9;for(let k=0;k<nl;k++){const yy=yc+lh/2+k*lh;[-D/2,D/2].forEach(z=>b.box(W+(k%2?.35:.0),lh-.02,.22,0,yy,z,k%2?K.larch:K.larchD));[-W/2,W/2].forEach(x=>b.box(.22,lh-.02,D+(k%2?0:.35),x,yy,0,k%2?K.larchD:K.larch))}
 const yt=yc+nl*lh;b.box(.9,1.5,.06,0,yc+.8,D/2+.13,K.woodD);b.box(.1,.1,.08,.3,yc+.9,D/2+.17,K.gold);
 // 木の階段(台の外から戸へ)
 for(let i=0;i<5;i++)b.box(1.0,.08,.3,0,yb+.2+i*.32,D/2+1.6-i*.28,K.larch);[-.5,.5].forEach(o=>rod(b,[o,yb,D/2+1.8],[o,yc,D/2+.25],.08,.12,K.larchD));
 // 屋根: 厚い石の板を、軒から棟へ段に重ねる(板ごとに色と大きさを少し変える)
 const rise=1.5,a=W/2+.6,c=D/2+.6,rows=5;
 [-1,1].forEach(s=>{for(let k=0;k<rows;k++){const f=(k+.5)/rows,x=s*a*(1-f),yy=yt+rise*f+.08,cols=6;for(let j=0;j<cols;j++){const z=-c+(j+.5+(k%2)*.3)*2*c/cols;if(z>c)continue;
   const tl=Math.atan2(rise,a);qbox(b,[x,yy,Math.min(z,c-.2)],[-s*Math.cos(tl)*a/rows*.62,Math.sin(tl)*a/rows*.62,0],[0,0,c/cols*.98],[s*Math.sin(tl)*.09,Math.cos(tl)*.09,0],(j+k)%3?K.lauze:K.slabD)}}});
 [-D/2,D/2].forEach(z=>b.poly([[-W/2,yt,z],[W/2,yt,z],[0,yt+rise-.1,z]],K.larch));b.box(.25,.18,2*c,0,yt+rise+.12,0,K.slabD)}

// 丸ごとの版は辞書として残す(fantasy_kit2.js が同じ id の行を部品化した版に置き換えた後も、ここから呼べる・12-13)
export const OLD2={f_mushroom:rondavel,f_treehouse:korowai,f_stump:logcabin,f_rockcut:cappadocia,f_floating:raccard};
const NEW={f_mushroom:['キノコの家','森の村(手本=南部アフリカのロンダベル: 塗り壁の丸い太鼓・裾の石・彩色の帯・柱で支える深い軒・草を段に重ねて葺く円錐。草を赤く染め白い斑点でキノコの傘に)',rondavel,{w:9,d:9,h:7}],
 f_treehouse:['木の上の家','森の村(手本=パプアのコロワイの樹上住居: 大木の幹と細い柱と突っ張り・枝を並べた床・サゴヤシの葉柄の壁・葉を重ねた低い切妻・刻みを入れた1本のはしご)',korowai,{w:8,d:12,h:16}],
 f_stump:['切り株の家','森の村(手本=北欧の丸太小屋: 鞍形に切り欠いて角を組む丸太・隙間の苔・白樺の皮と芝の屋根と押さえ木・破風板。巨大な切り株を1階に)',logcabin,{w:13,d:13,h:7.5}],
 f_rockcut:['岩をくり抜いた家','岩山の村(手本=カッパドキアの岩窟住居: 玄武岩の帽子をのせた凝灰岩の塔を掘る・白く縁取った刻みの窓・鳩の巣の穴・岩の段・切石の表の壁とアーチの戸)',cappadocia,{w:11,d:8,h:11}],
 f_floating:['浮島の家','空の村(手本=アルプスの高床の穀物小屋ラカール: 石積みの台・束の柱の頭に丸い石の円盤・角材を組んだ小屋・厚い石の板の屋根。空に浮かぶ岩の島の上)',raccard,{w:9.4,d:9.4,h:13}]};
export const TECH2={};
for(const id in NEW){const [name,role,fn,size]=NEW[id];const row=[id,name,role,(b)=>fn(b),'fant'];const i=KITDEF.findIndex(k=>k[0]===id);if(i>=0)KITDEF[i]=row;else KITDEF.push(row);TECH2[id]=size}
