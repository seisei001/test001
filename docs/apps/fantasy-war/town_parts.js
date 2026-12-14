// 街の部品(12-12 追加): 異世界ものの城下町の定番(広場・噴水・市場・教会・ギルドほか)と、
// 城の文化(日本・中国・朝鮮・中東・インド・砂漠)に合わせた家。house_lib.js の部品の表(KITDEF)に足すので、
// 部品の一覧・まとめて描く仕組みはそのまま使える。寸法と色はすべて私の案(仮)。原点=地面の真ん中、表=+Z、単位m。
import {KITDEF,DARK} from './house_lib.js';

// ---- 色(文化ごと・仮) ----
const K={stone:0xb9b2a4,stoneD:0x8f897d,slate:0x55606a,wood:0x6b4a2e,woodD:0x3e2a1a,plaster:0xece6d6,red:0x9c3b2c,gold:0xc9a23a,water:0x4f8fbf,
 cloth1:0xc0453a,cloth2:0xe8dcc0,cloth3:0x3d6fa8,green:0x4d7a3a,
 jpWall:0xf1ece0,jpWood:0x4a3626,jpRoof:0x4b4f55,jpBase:0x2b2b2b,
 cnWall:0x9a9a96,cnRoof:0x5a5e60,cnRed:0xa3302a,
 krWall:0xeee7d8,krWood:0x7a5636,krRoof:0x4c5258,krStone:0xa8a093,
 meWall:0xd9c7a2,meWood:0x6a4528,meDome:0xe9e2d2,
 inWall:0xd8a86a,inTrim:0xf0d9b0,inWood:0x5c3a22,
 mud:0xb48a5c,mudD:0x9c7448};

// ---- 形の道具 ----
// 切妻屋根: 幅 w(x)・奥行 d(z)。棟は x の向き(along='x')か z の向き。y=軒の高さ、rise=棟までの高さ、ov=軒の出、妻の三角は壁の色
// 12-14: cx,cz=置く中心(省略で原点)。灯台の守人の家の屋根が原点(塔の側)にずれていたため足した
function gableR(b,w,d,y,rise,ov,col,wallCol,along='x',cx=0,cz=0){if(cx||cz){const b0=b;b={...b0,poly:(pts,c)=>b0.poly(pts.map(p=>[p[0]+cx,p[1],p[2]+cz]),c)}}
 if(along==='x'){const a=w/2+ov,c=d/2+ov;b.poly([[-a,y,c],[a,y,c],[a,y+rise,0],[-a,y+rise,0]],col);b.poly([[a,y,-c],[-a,y,-c],[-a,y+rise,0],[a,y+rise,0]],col);
  if(wallCol!=null)[-1,1].forEach(s=>b.poly([[s*w/2,y,-d/2],[s*w/2,y,d/2],[s*w/2,y+rise*(d/2)/(d/2+ov),0]],wallCol))}
 else{const a=d/2+ov,c=w/2+ov;b.poly([[c,y,-a],[c,y,a],[0,y+rise,a],[0,y+rise,-a]],col);b.poly([[-c,y,a],[-c,y,-a],[0,y+rise,-a],[0,y+rise,a]],col);
  if(wallCol!=null)[-1,1].forEach(s=>b.poly([[-w/2,y,s*d/2],[w/2,y,s*d/2],[0,y+rise*(w/2)/(w/2+ov),s*d/2]],wallCol))}}
// 寄棟(L=W なら四角錐)
// 12-14: cx,cz=置く中心(省略で原点)。教会の尖り屋根が塔でなく原点(身廊の上)に浮いていたため足した
function hipR(b,w,d,y,rise,ov,col,cx=0,cz=0){const a=w/2+ov,c=d/2+ov,r=Math.max(0,a-c),P=(x,yy,z)=>[x+cx,yy,z+cz];
 b.poly([P(-a,y,c),P(a,y,c),P(r,y+rise,0),P(-r,y+rise,0)],col);b.poly([P(a,y,-c),P(-a,y,-c),P(-r,y+rise,0),P(r,y+rise,0)],col);b.poly([P(-a,y,-c),P(-a,y,c),P(-r,y+rise,0)],col);b.poly([P(a,y,c),P(a,y,-c),P(r,y+rise,0)],col)}
// 反りのある寄棟(東アジア): 軒の先を持ち上げる。k=反りの高さ
function curvedHip(b,w,d,y,rise,ov,col,k=.45){const a=w/2+ov,c=d/2+ov,r=Math.max(0,a-c)+.3,m=.55;
 const P=(x,z,yy)=>[x,yy,z];
 // 下の段(反り)と上の段に分けた2段の面
 [[1,'z'],[-1,'z']].forEach(([s])=>{const z0=s*c,z1=s*c*m;b.poly([P(-a,z0,y+k),P(a,z0,y+k),P(a*m+r*(1-m),z1,y+rise*.45),P(-(a*m+r*(1-m)),z1,y+rise*.45)],col);
  b.poly([P(-(a*m+r*(1-m)),z1,y+rise*.45),P(a*m+r*(1-m),z1,y+rise*.45),P(r,0,y+rise),P(-r,0,y+rise)],col)});
 [1,-1].forEach(s=>{const x0=s*a,x1=s*(a*m+r*(1-m));b.poly([P(x0,-c,y+k),P(x0,c,y+k),P(x1,c*m,y+rise*.45),P(x1,-c*m,y+rise*.45)],col);b.poly([P(x1,-c*m,y+rise*.45),P(x1,c*m,y+rise*.45),P(s*r,0,y+rise)],col)});
 b.box(2*r+.2,.22,.3,0,y+rise+.05,0,col)}
// 箱の壁(厚みなしの中身の詰まった箱)
const blk=(b,w,h,d,x,z,col,y=0)=>b.box(w,h,d,x,y+h/2,z,col);
// 表の窓(暗い面+枠)
function fwin(b,x,y,w,h,z,frame){b.box(w,h,.05,x,y,z+.02,DARK);if(frame!=null){b.box(w+.16,.08,.08,x,y+h/2+.04,z+.04,frame);b.box(w+.16,.08,.08,x,y-h/2-.04,z+.04,frame)}}
// アーチの窓・戸(上が半円)
function arch(b,x,yb,w,h,z,col=DARK){const pts=[[-w/2,0],[w/2,0],[w/2,h-w/2]];for(let i=1;i<8;i++){const a=Math.PI*i/8;pts.push([w/2*Math.cos(a),h-w/2+w/2*Math.sin(a)])}pts.push([-w/2,h-w/2]);b.shape(pts,.05,col,x,yb,z+.05)}
// 胸壁(平屋根のふち)
function parapet(b,w,d,y,h,col,t=.25){b.box(w,h,t,0,y+h/2,d/2-t/2,col);b.box(w,h,t,0,y+h/2,-d/2+t/2,col);b.box(t,h,d,w/2-t/2,y+h/2,0,col);b.box(t,h,d,-w/2+t/2,y+h/2,0,col)}

// 前に作った家(12-12 追加): 12棟と世界の家の絵で作った家を、部品表の行の形に直したもの。
// 既に仕様の形にある物(ゲル=天幕の家、高床・水上=水上の高床の家、アラブ=中庭の家、教会・店・町家・中国の家・氷の宮殿・砦の塔)は重ねていない。
const K2={snow:0xf2f6f8,snowD:0xd7e4ec,log:0x8a6844,logD:0x6e5233,carved:0xe8e2d2,blue:0x2f5d8a,white:0xf6f3ec,
 terra:0xb06a48,thatch:0xb79c5e,thatchD:0x9a8049,turf:0x6c8f4a,turfD:0x55703a,incaStone:0x8f8a80,
 tibetWall:0xe6ddca,tibetBand:0x6e2f28,black:0x2b2622,redPillar:0xa3302a,templeWall:0xefe6d0,templeRoof:0x4b4f55,
 plank:0x7d5f3d,plankD:0x64492c,brickH:0x9b4a36,adobeBlue:0x2e6da8,pink:0xc45a7a};
// 丸屋根・雪のドーム(段を重ねる)。sy=高さの倍率
function dome(b,r,y0,col,sy=1,seg=12,st=5,x=0,z=0){for(let i=0;i<st;i++){const a0=Math.PI/2*i/st,a1=Math.PI/2*(i+1)/st,r0=r*Math.cos(a0),r1=Math.max(.02,r*Math.cos(a1)),h=r*sy*(Math.sin(a1)-Math.sin(a0));b.cyl(r1,r0,h,seg,x,y0+r*sy*Math.sin(a0)+h/2,z,col)}}

// ---- 部品 ----
// 行の形: [id, 名前, 役割, 作り方(b,R), 'civ'|'cult', 大きさ{w,d,h}(区画に収まるかを見る), 文化]
// ゲームの家の部品の勉強(12-12 夜): モジュラーキットは壁・床・屋根・ポーチ・仕上げ(雨戸・花箱・柵・門)と
// 小物(樽・荷箱・ベンチ・看板)で家を作る。ここでは小物と、共通の小部品(柵・ポーチ・煙突・花窓)を
// 組み合わせて完成させた見本の家を足す。
function fenceRun(b,x,z,len,ry=0,col=0xe8e2d2){const c=Math.cos(ry),s=Math.sin(ry),P=(lx,lz)=>[x+lx*c+lz*s,z-lx*s+lz*c];
 const n=Math.max(2,Math.round(len/.8));
 for(let i=0;i<=n;i++){const lx=-len/2+len*i/n,[px,pz]=P(lx,0);b.box(.13,1.05,.05,px,.52,pz,col,0,ry,0)}
 [.32,.78].forEach(y=>{const[px,pz]=P(0,-.05);b.box(len,.09,.04,px,y,pz,col,0,ry,0)});
 [-len/2,len/2].forEach(lx=>{const[px,pz]=P(lx,0);b.box(.17,1.2,.17,px,.6,pz,K.woodD,0,ry,0);b.cyl(.02,.14,.22,4,px,1.31,pz,K.woodD,Math.PI/4)})}
function porchUnit(b,x,z,w,col){b.box(w,.22,1.7,x,.11,z+.85,K.wood);
 [-1,1].forEach(s=>b.box(.16,2.5,.16,x+s*(w/2-.25),1.47,z+1.5,K.woodD));
 b.poly([[x-w/2-.3,2.95,z],[x+w/2+.3,2.95,z],[x+w/2+.3,2.62,z+1.85],[x-w/2-.3,2.62,z+1.85]],col);
 b.box(w*.5,.16,.5,x,.08,z+1.95,K.stone);b.box(w*.5,.16,.34,x,.24,z+1.78,K.stone)}
function chimneyUnit(b,x,y,z,col=K.stoneD){blk(b,.85,2.4,.85,x,z,col,y);b.box(1.05,.2,1.05,x,y+2.5,z,K.stone);
 [-.22,.22].forEach(dx=>b.cyl(.13,.17,.55,8,x+dx,y+2.85,z,0x9b4a36))}
function flowerWin(b,x,y,z,frame,shut){b.box(.95,1.15,.06,x,y,z+.03,DARK);b.box(.07,1.15,.07,x,y,z+.06,frame);
 [-1,1].forEach(s=>b.box(.42,1.15,.05,x+s*.72,y,z+.03,shut));
 b.box(1.15,.24,.3,x,y-.72,z+.16,K.wood);[-.3,.3].forEach(dx=>b.cyl(.14,.1,.2,6,x+dx,y-.52,z+.16,0xc45a7a))}
function barrel(b,x,z){b.cyl(.34,.38,.88,8,x,.44,z,K.wood);b.cyl(.4,.4,.09,8,x,.68,z,K.woodD);b.cyl(.39,.39,.09,8,x,.2,z,K.woodD)}
function crate(b,x,y,z,s,ry=0){b.box(s,s,s,x,y+s/2,z,K.plank,0,ry,0);
 b.box(s+.04,.1,s+.04,x,y+s-.05,z,K.woodD,0,ry,0);b.box(s+.04,.1,s+.04,x,y+.05,z,K.woodD,0,ry,0)}
function logZ(b,x,y,z,len,r,col,endCol){const P=[];for(let i=0;i<6;i++){const a=2*Math.PI*i/6;P.push([r*Math.cos(a),r*Math.sin(a)])}
 // 12-14: shape は z から奥(-z)へ厚みを伸ばすので、丸太の本体は z+len/2 から置く(前は丸太が1本分奥にずれ、木口の板が宙に浮いていた)
 b.shape(P,len,col,x,y,z+len/2);if(endCol!=null)b.shape(P.map(p=>[p[0]*.82,p[1]*.82]),.04,endCol,x,y,z+len/2+.04)}
const ROWS=[
 // 異世界ものの城下町の定番
 ['fountain','噴水','広場の真ん中(異世界の町の定番)',b=>{b.cyl(3.2,3.4,.7,8,0,.35,0,K.stone);b.cyl(2.8,2.8,.08,8,0,.66,0,K.water);b.cyl(.35,.45,2.2,8,0,1.8,0,K.stone);b.cyl(1.2,.5,.4,8,0,2.9,0,K.stone);b.cyl(1.05,1.05,.06,8,0,3.08,0,K.water);b.cyl(.15,.22,1.0,6,0,3.5,0,K.stone);b.cyl(.35,.12,.5,6,0,4.1,0,K.water)},'civ',{w:6.8,d:6.8,h:4.4}],
 ['stall','市場の屋台','広場のまわり(縞の布の屋根)',b=>{b.box(2.8,.9,1.2,0,.45,.2,K.wood);[[-1.4,-.8],[1.4,-.8],[-1.4,.9],[1.4,.9]].forEach(([x,z])=>b.box(.1,2.4,.1,x,1.2,z,K.woodD));
  for(let i=0;i<6;i++){const x0=-1.6+i*.533,x1=x0+.533;b.poly([[x0,2.4,1.25],[x1,2.4,1.25],[x1,2.75,-1.1],[x0,2.75,-1.1]],i%2?K.cloth2:K.cloth1)}
  [[-.9,.95],[0,.95],[.9,.95]].forEach(([x,y],i)=>b.box(.6,.25,.45,x,y+.12,.2,[K.green,K.red,K.gold][i]));b.box(.6,.5,.5,-1.0,.25,1.2,K.woodD)},'civ',{w:3.4,d:2.6,h:2.8}],
 ['church','教会','広場に面する(鐘の塔と尖り屋根・バラ窓)',(b,_R,P={})=>{const w=8*(P.sw??1),d=16*(P.sd??1),h=9,zt=-2+d/2+.6,zf=zt+2.5;// 塔は身廊の表に半分かかる(12-14: 大きさを変えても塔と表がずれないよう身廊の表から測る)
  blk(b,w,h,d,0,-2,K.stone);gableR(b,w,d,h,4.2,.4,K.slate,K.stone,'z');
  blk(b,5,16,5,0,zt,K.stone);hipR(b,5,5,16,7,.25,K.slate,0,zt);b.cyl(.08,.08,1.6,4,0,23.8,zt,K.gold);b.box(.9,.08,.08,0,23.9,zt,K.gold);
  arch(b,0,0,1.8,3.4,zf);b.box(1.6,1.6,.1,0,10.5,zf+.02,0x5a6f8a,0,0,Math.PI/4);b.box(.08,1.9,.12,0,10.5,zf+.06,K.stoneD);b.box(1.9,.08,.12,0,10.5,zf+.06,K.stoneD);
  for(let i=0;i<4;i++)[-1,1].forEach(s=>{b.box(.06,3,1.0,s*(w/2+.02),5,-2-d/2+2+i*(d-5.2)/3,DARK)});[-1,1].forEach(s=>b.box(.4,1.2,.4,s*2.3,16.6,zf-.25,K.stoneD));arch(b,0,12.5,1.0,2.0,zf)},'civ',{w:8,d:21,h:23.8}],
 ['guild','冒険者ギルド','広場に面する(大戸・剣と盾の吊り看板・依頼の掲示板)',(b,_R,P={})=>{const w=12*(P.sw??1),d=10*(P.sd??1);blk(b,w,.5,d,0,0,K.stoneD);blk(b,w,3.4,d,0,0,K.stone,.5);blk(b,w+.4,3,d+.4,0,0,K.plaster,3.9);blk(b,w+.4,.2,d+.4,0,0,K.woodD,3.9);
  for(let i=0;i<7;i++){b.box(.16,3,.08,-w/2-.1+i*(w+.2)/6,5.4,d/2+.22,K.woodD);b.bar(-w/2+i*2,4.0,-w/2+i*2+1.6,6.8,.12,d/2+.23,K.woodD)}
  gableR(b,w+.4,d+.4,6.9,4.4,.5,K.red,K.plaster,'x');[-1,1].forEach(s=>b.box(1.2,2.2,1.2,s*3.5,10.2,0,K.slate));
  [-1,1].forEach(a=>b.box(1.05,2.6,.08,a*.55,1.8,d/2+.05,K.wood));b.box(2.6,.25,.15,0,3.25,d/2+.08,K.woodD);
  [-4,4].forEach(x=>fwin(b,x,2.2,1.2,1.4,d/2,K.woodD));[-4.5,-1.5,1.5,4.5].forEach(x=>fwin(b,x,5.5,1.0,1.3,d/2+.2,K.woodD));
  b.box(.1,.1,1.4,3.0,3.6,d/2+.7,K.woodD);b.box(1.0,.08,.08,3.0,3.6,d/2+1.3,K.woodD);[-.45,.45].forEach(o=>b.box(.03,.13,.03,3.0+o,3.5,d/2+1.3,K.woodD));/* 12-14 看板を腕木から吊る鎖(宙に浮いていた) */b.box(1.1,.8,.06,3.0,3.05,d/2+1.3,K.wood);b.box(.12,.7,.07,3.0,3.05,d/2+1.35,0xc8c8c8);b.box(.5,.12,.07,3.0,3.2,d/2+1.35,0xc8c8c8);
  b.box(1.8,1.2,.1,-2.6,1.9,d/2+.1,K.wood);[[-3.1,2.1],[-2.5,1.7],[-2.0,2.2]].forEach(([x,y])=>b.box(.35,.45,.02,x,y,d/2+.17,K.cloth2))},'civ',{w:12.4,d:11.4,h:12.2}],
 ['clocktower','時計塔','広場の角か町の真ん中(時を告げる)',b=>{blk(b,4.4,1,4.4,0,0,K.stoneD);blk(b,4,15,4,0,0,K.stone,1);[0,1,2,3].forEach(i=>{const a=i*Math.PI/2,s=Math.sin(a),c=Math.cos(a),x=s*2.03,z=c*2.03;b.box(2.2,2.2,.08,x,12.4,z,K.plaster,0,a,0);b.box(.1,.9,.1,x+c*.0+s*.05,12.75,z+c*.05,DARK,0,a,0);b.box(.7,.1,.1,x+s*.05+c*.3,12.4,z+c*.05-s*.3,DARK,0,a,0)});
  blk(b,4.6,.4,4.6,0,0,K.stoneD,13.6);hipR(b,4.2,4.2,16,5,.3,K.slate);b.cyl(.06,.06,1.2,4,0,21.6,0,K.gold);arch(b,0,1,1.2,2.3,2)},'civ',{w:4.6,d:4.6,h:22}],
 ['well2','町の井戸','通りの角・広場(屋根つき)',b=>{b.cyl(1.0,1.05,.9,10,0,.45,0,K.stone);b.cyl(.8,.8,.05,10,0,.88,0,0x2a3a48);[-1,1].forEach(s=>b.box(.14,2.3,.14,s*.95,1.15,0,K.woodD));b.box(2.2,.12,.12,0,2.0,0,K.woodD);gableR(b,1.9,1.6,2.25,.7,.2,K.red,null,'x');b.cyl(.15,.15,.3,6,0,1.4,0,K.wood)},'civ',{w:2.6,d:2.6,h:3}],
 ['smithy','鍛冶屋','町の外れ・門の近く(表が開いた作業場と炉の煙突)',(b,_R,P={})=>{const w=7*(P.sw??1),d=6*(P.sd??1);blk(b,w,3.2,.3,0,-d/2+.15,K.stone);[-1,1].forEach(s=>blk(b,.3,3.2,d,s*(w/2-.15),0,K.stone));gableR(b,w,d,3.2,2.2,.5,K.slate,K.stone,'x');
  [-1.2,1.2].forEach(x=>b.box(.2,3.2,.2,x,1.6,d/2-.1,K.woodD));blk(b,1.6,1.1,1.4,-1.8,-1.6,K.stoneD);b.box(1.1,.08,.9,-1.8,1.12,-1.6,0xd9641e);blk(b,.9,7,.9,-1.8,-2.4,K.stoneD);b.box(.5,.25,.25,1.3,.675,.6,0x333336);b.box(.3,.55,.3,1.3,.275,.6,K.woodD)/* 12-14 金床と台が地面から浮いていた */},'civ',{w:7,d:6,h:7}],
 ['questboard','依頼の掲示板','ギルドの前・広場(貼り紙の板)',b=>{[-1,1].forEach(s=>b.box(.15,2.4,.15,s*1.1,1.2,0,K.woodD));b.box(2.4,1.3,.08,0,1.6,0,K.wood);gableR(b,2.6,.5,2.4,.35,.1,K.red,null,'x');
  [[-.8,1.9],[-.2,1.7],[.5,1.95],[.8,1.45],[-.5,1.3],[.1,1.25]].forEach(([x,y],i)=>b.box(.38,.48,.02,x,y,.05,i%3?K.cloth2:0xe6d39a))},'civ',{w:2.6,d:.6,h:2.8}],
 ['statue','英雄の像','広場(台座の上の像)',b=>{blk(b,2,1.4,2,0,0,K.stone);blk(b,1.6,.3,1.6,0,0,K.stoneD,1.4);b.cyl(.28,.32,1.2,8,0,2.3,0,0x7c8a7a);b.cyl(.2,.2,.32,8,0,3.05,0,0x7c8a7a);b.box(.12,1.6,.08,.4,2.7,0,0x9aa7a0,0,0,.3);b.box(.5,.7,.12,-.35,2.3,.15,0x7c8a7a)},'civ',{w:2,d:2,h:3.6}],
 ['lamp','街灯','通りと広場(夜は灯る・魔法の灯りの見立て)',b=>{b.cyl(.06,.09,3.2,6,0,1.6,0,0x2e2e31);b.box(.5,.08,.08,.2,3.1,0,0x2e2e31);b.cyl(.16,.2,.4,6,.42,2.85,0,0xf3d48a);b.cyl(.22,.05,.15,6,.42,3.12,0,0x2e2e31)},'civ',{w:.8,d:.4,h:3.3}],
 ['windmill','風車','村の外れの丘(粉ひき)',b=>{b.cyl(2.2,3.0,8,10,0,4,0,K.plaster);b.cyl(2.5,.2,2.6,10,0,9.3,0,K.slate);b.box(.3,.3,.8,0,8.2,2.9,K.woodD);[0,1,2,3].forEach(i=>{const a=i*Math.PI/2+Math.PI/4;b.box(.35,7,.08,Math.sin(a)*3.4,8.2+Math.cos(a)*3.4,3.3,K.wood,0,0,-a);b.box(1.2,5.5,.04,Math.sin(a)*3.6+Math.cos(a)*.6,8.2+Math.cos(a)*3.6-Math.sin(a)*.6,3.32,K.cloth2,0,0,-a)});arch(b,0,0,1,2.1,2.75)},'civ',{w:7,d:6,h:12}],
 ['gatehouse','衛兵の詰所','町の門の内側(小さな石の番小屋)',b=>{blk(b,4,3,4,0,0,K.stone);parapet(b,4,4,3,.9,K.stone,.3);[-1,0,1].forEach(i=>b.box(.5,.5,.3,i*1.4,4.15,1.85,K.stone));arch(b,0,0,1.0,2.1,2);fwin(b,1.3,1.7,.35,.8,2,null)},'civ',{w:4,d:4,h:4.4}],
 // 城の文化に合わせた家
 ['jp_machiya','町家(日本)','平山城の城下町の家(格子・瓦・2階は低い)',(b,_R,P={})=>{const w=6*(P.sw??1),d=11*(P.sd??1);blk(b,w,.3,d,0,0,K.jpBase);blk(b,w,3.0,d,0,0,K.jpWall,.3);blk(b,w,2.2,d-1.2,0,-.6,K.jpWall,3.3);
  b.box(w,3,.1,0,1.8,d/2+.05,K.jpWood);for(let i=0;i<22;i++)b.box(.06,2.1,.08,-w/2+.3+i*.25,1.55,d/2+.12,K.jpWood);b.box(1.1,1.0,.05,1.6,2.25,d/2+.16,0x2f4a6a);
  gableR(b,w,1.6,3.3,.5,.1,K.jpRoof,null,'x');b.box(w+.2,.15,1.2,0,3.35,d/2-.1,K.jpRoof);for(let i=0;i<8;i++)b.box(.06,.8,.06,-w/2+.5+i*.7,4.3,d/2-1.18,K.jpWood);
  b.box(w,.8,.05,0,4.3,d/2-1.21,0xd9d2c0);gableR(b,w,d-1.2,5.5,1.7,.6,K.jpRoof,K.jpWall,'x');b.box(w+1.4,.3,.3,0,7.25,-.6,K.jpBase)},'cult',{w:6.2,d:11.6,h:7.4},'jp'],
 ['jp_kura','土蔵(日本)','城下町の蔵(白壁・黒い腰・小さな窓)',(b,_R,P={})=>{const w=5*(P.sw??1),d=7*(P.sd??1);blk(b,w,1.3,d,0,0,0x2e2e30);blk(b,w,4.2,d,0,0,K.jpWall,1.3);fwin(b,0,4.2,.8,.7,d/2,K.jpBase);b.box(1.3,2.2,.15,0,1.1,d/2+.08,0x2e2e30);gableR(b,w,d,5.5,1.8,.5,K.jpRoof,K.jpWall,'z');b.box(.4,.3,d+1.2,0,7.35,0,K.jpBase)},'cult',{w:5.6,d:8,h:7.5},'jp'],
 ['cn_house','煉瓦の家(中国)','格子の城壁都市の家(灰色の煉瓦・反った屋根・赤い戸)',(b,_R,P={})=>{const w=7*(P.sw??1),d=9*(P.sd??1);blk(b,w,.4,d,0,0,K.stoneD);blk(b,w,3.6,d,0,0,K.cnWall,.4);[-1,1].forEach(s=>b.box(.25,3.6,.25,s*(w/2-.1),2.2,d/2+.05,K.cnRed));
  b.box(1.4,2.4,.1,0,1.6,d/2+.05,K.cnRed);b.box(.08,.08,.03,-.2,1.7,d/2+.12,K.gold);b.box(.08,.08,.03,.2,1.7,d/2+.12,K.gold);[-2.3,2.3].forEach(x=>{b.box(1.4,1.2,.05,x,2.4,d/2+.03,DARK);for(let i=0;i<4;i++)b.box(.05,1.2,.06,x-.5+i*.33,2.4,d/2+.06,K.cnRed)});
  blk(b,w+.3,.62,d+.3,0,0,K.cnRed,3.99);/* 12-14 屋根が壁から0.45m浮いていた: 軒を支える組物の帯 */curvedHip(b,w,d,4.0,2.4,.8,K.cnRoof,.45)},'cult',{w:8.6,d:10.6,h:6.6},'cn'],
 ['kr_hanok','韓屋(朝鮮)','手本=韓屋・長い壁の山の要塞・町と要塞の一体型の家(石の基壇・木の軸組・反った屋根)',(b,_R,P={})=>{const w=8*(P.sw??1),d=6*(P.sd??1);blk(b,w+1,.8,d+1,0,0,K.krStone);blk(b,w,2.8,d,0,0,K.krWall,.8);
  for(let i=0;i<5;i++)b.box(.22,2.8,.22,-w/2+i*w/4,2.2,d/2+.02,K.krWood);b.box(w,.22,.22,0,3.5,d/2+.02,K.krWood);[-3,-1,1,3].forEach(x=>{b.box(1.5,1.8,.04,x,1.95,d/2+.05,0xe8e1cf);for(let i=0;i<4;i++)b.box(.04,1.8,.06,x-.6+i*.4,1.95,d/2+.08,K.krWood)});
  curvedHip(b,w,d,3.6,2.6,1.1,K.krRoof,.55)},'cult',{w:10.4,d:8.8,h:6.2},'kr'],
 ['me_court','中庭の家(中東)','宮殿と城塞・町の中の城塞の家(平屋根・胸壁・木の出窓)',(b,_R,P={})=>{const w=8*(P.sw??1),d=10*(P.sd??1);blk(b,w,6,d,0,0,K.meWall);parapet(b,w,d,6,.6,K.meWall,.3);b.box(w-.6,.08,d-.6,0,5.95,0,0xc9b48c);
  arch(b,0,0,1.3,2.4,d/2);[-2.5,2.5].forEach(x=>fwin(b,x,1.8,.5,.7,d/2,null));blk(b,2.4,1.8,.8,2,d/2+.4,K.meWood,3.2);for(let i=0;i<6;i++)b.box(.05,1.5,.06,1.0+i*.4,4.1,d/2+.82,0x4a301a);b.box(2.6,.15,1.0,2,5.05,d/2+.45,K.meWood);
  blk(b,2.2,1.6,2.2,-2.6,-2.4,K.meWall,6);b.box(2.2,.1,2.2,-2.6,7.65,-2.4,0xc9b48c)},'cult',{w:8,d:10.9,h:7.7},'me'],
 ['me_dome','丸屋根の家(中東)','中東の町の家・小さな礼拝所(丸屋根)',(b,_R,P={})=>{const w=7*(P.sw??1),d=7*(P.sd??1);blk(b,w,4.6,d,0,0,K.meWall);parapet(b,w,d,4.6,.5,K.meWall,.3);b.cyl(2.2,2.4,.8,12,0,5.0,0,K.meWall);
  for(let i=0;i<4;i++){const y0=5.4+i*.55,r0=2.2*Math.cos(i*Math.PI/8),r1=2.2*Math.cos((i+1)*Math.PI/8);b.cyl(r1,r0,.55,12,0,y0+.275,0,K.meDome)}b.cyl(.05,.05,.8,4,0,8.0,0,K.gold);arch(b,0,0,1.2,2.3,d/2);[-2.2,2.2].forEach(x=>arch(b,x,1.4,.5,1.1,d/2))},'cult',{w:7,d:7,h:8.4},'me'],
 ['in_haveli','ハヴェリ(インド)','手本=ラージャスターンのハヴェリ・城の中に町の家(砂岩・張り出したバルコニー・屋上の小さなあずまや)',(b,_R,P={})=>{const w=7*(P.sw??1),d=10*(P.sd??1);blk(b,w,8.4,d,0,0,K.inWall);parapet(b,w,d,8.4,.7,K.inWall,.3);[2.8,5.6].forEach(y=>b.box(w+.2,.18,.25,0,y,d/2+.1,K.inTrim));
  arch(b,0,0,1.4,2.6,d/2);[-1.8,1.8].forEach(x=>{blk(b,1.6,1.6,.9,x,d/2+.45,K.inTrim,3.4);b.box(1.2,1.0,.05,x,4.3,d/2+.92,DARK);hipR(b,1.6,.9,5.0,.4,.15,K.inTrim);arch(b,x,6.0,.6,1.3,d/2)});
  [[-2.6,-3.4],[2.6,-3.4]].forEach(([x,z])=>{[-1,1].forEach(s=>[-1,1].forEach(t=>b.box(.12,1.3,.12,x+s*.6,9.75,z+t*.6,K.inTrim)));b.cyl(.95,.95,.15,8,x,10.45,z,K.inTrim);b.cyl(.1,.85,.8,8,x,10.9,z,K.inTrim)})},'cult',{w:7.4,d:9.2,h:11.5},'in'],
 ['mea_mud','日干し煉瓦の家(砂漠)','日干し煉瓦の城塞都市の家(角の丸い土の箱・突き出た梁)',(b,_R,P={})=>{const w=7*(P.sw??1),d=9*(P.sd??1);blk(b,w,4.4,d,0,0,K.mud);blk(b,w-.3,.5,d-.3,0,0,K.mud,4.4);parapet(b,w,d,4.6,.5,K.mud,.35);
  for(let i=0;i<6;i++)b.box(.12,.12,.7,-w/2+.6+i*1.15,3.9,d/2+.2,K.woodD);b.box(1.0,2.0,.1,-1.5,1.0,d/2+.03,K.woodD);[1.0,2.6].forEach(x=>fwin(b,x,2.2,.45,.6,d/2,null));blk(b,2.6,1.8,2.6,1.8,-2.6,K.mudD,4.6)},'cult',{w:7,d:9.4,h:6.4},'mea'],
 ['mea_wind','風の塔の家(砂漠)','砂漠の町の大きな家(屋上の風を取りこむ塔)',(b,_R,P={})=>{const w=8*(P.sw??1),d=10*(P.sd??1);blk(b,w,5.2,d,0,0,K.mud);parapet(b,w,d,5.2,.6,K.mud,.35);blk(b,2.2,5.5,2.2,-2.2,-2.6,K.mudD,5.2);for(let i=0;i<4;i++)[-1,1].forEach(s=>b.box(.35,2.5,.1,-2.2-.8+i*.53,9.0,-2.6+s*1.12,DARK));
  b.box(2.4,.25,2.4,-2.2,10.85,-2.6,K.mud);arch(b,1.0,0,1.2,2.3,d/2);[-2.4].forEach(x=>fwin(b,x,2.4,.5,.7,d/2,null))},'cult',{w:8,d:10,h:11},'mea'],
 // 前に作った家
 ['temple','東洋の寺','町のランドマーク(朱の柱・二重の反り屋根・石の基壇)',(b,_R,P={})=>{const w=10*(P.sw??1),d=8*(P.sd??1);blk(b,12,1,10,0,0,K.stoneD);blk(b,11.4,.25,9.4,0,0,K.stone,1);
  [0,1,2].forEach(i=>b.box(4,.34,.5,0,.17+i*.34,5.1-i*.45,K.stone));blk(b,w,3.6,d,0,-.4,K2.templeWall,1.25);
  for(let i=0;i<6;i++)b.cyl(.22,.24,3.6,6,-w/2+.4+i*(w-.8)/5,3.05,d/2+.15,K2.redPillar);b.box(w+.4,.35,.3,0,4.95,d/2+.15,K2.redPillar);
  [-2.6,0,2.6].forEach(x=>{b.box(1.9,2.9,.08,x,2.75,d/2-.38,DARK);for(let i=0;i<5;i++)b.box(.06,2.9,.05,x-.8+i*.4,2.75,d/2-.32,K2.redPillar)});
  blk(b,w+.4,.62,d+.6,0,-.25,K2.redPillar,5.1);/* 12-14 屋根が浮いていた: 組物の帯(下の屋根) */curvedHip(b,w+1.6,d+1.6,5.1,1.5,1.0,K2.templeRoof,.5);blk(b,7.6,1.5,5.6,0,-.4,K2.templeWall,6.0);
  for(let i=0;i<5;i++)b.cyl(.18,.2,1.5,6,-3.4+i*1.7,6.75,2.75,K2.redPillar);
  blk(b,8.0,.68,6.0,0,-.4,K2.redPillar,7.5);/* 12-14 組物の帯(上の屋根) */curvedHip(b,8.6,6.6,7.5,2.6,1.1,K2.templeRoof,.55);b.box(3.4,.35,.4,0,10.3,-.4,K2.templeRoof);/* 12-14 棟の飾りが棟から浮いていたので下げる */[-1,1].forEach(s=>b.box(.35,.7,.35,s*1.7,10.5,-.4,K2.templeRoof))},'civ',{w:13.6,d:11.7,h:11}],
 ['storehouse','木の倉庫','町の倉庫(板壁・荷揚げ梁と吊り荷)',(b,_R,P={})=>{const w=8*(P.sw??1),d=7*(P.sd??1);blk(b,w,.8,d,0,0,K.stoneD);blk(b,w,4.6,d,0,0,K2.plank,.8);
  for(let i=0;i<9;i++)b.box(.07,4.6,.05,-w/2+.5+i*.875,3.1,d/2+.02,K2.plankD);
  [-1,1].forEach(s=>{for(let i=0;i<7;i++)b.box(.05,4.6,.07,s*(w/2+.02),3.1,-d/2+.5+i*1.0,K2.plankD)});
  b.box(2.6,3.2,.12,-1.6,2.4,d/2+.06,K2.plankD);b.box(2.6,.18,.14,-1.6,3.6,d/2+.08,K.woodD);b.box(2.6,.18,.14,-1.6,1.2,d/2+.08,K.woodD);
  fwin(b,2.2,3.4,.9,.9,d/2,K.woodD);gableR(b,w,d,5.4,2.6,.6,K.slate,K2.plank,'z');
  b.box(1.2,1.4,.1,0,6.3,d/2+.06,K2.plankD);b.box(.22,.22,1.6,0,7.6,d/2+.6,K.woodD);b.box(.05,1.1,.05,0,7.0,d/2+1.25,0x333333);b.box(.7,.7,.7,0,6.15,d/2+1.25,K.wood)},'civ',{w:9.2,d:9.2,h:8.1}],
 ['adobe','青い戸のアドベの家','砂漠の町の家(平屋根・角の塔・青い戸)',(b,_R,P={})=>{const w=8*(P.sw??1),d=8*(P.sd??1);blk(b,w,4.6,d,0,0,K.mud);parapet(b,w,d,4.6,.6,K.mud,.35);b.box(w-.7,.1,d-.7,0,4.62,0,K.mudD);
  blk(b,3.4,2.2,3.4,-1.8,-1.8,K.mud,4.6);b.box(3.7,.18,3.7,-1.8,6.9,-1.8,K.mudD);
  b.cyl(1.3,1.45,7.2,8,3.2,3.6,3.2,K.mud);b.cyl(1.5,1.5,.35,8,3.2,7.35,3.2,K.mudD);b.cyl(.85,1.2,1.0,8,3.2,8.0,3.2,K2.adobeBlue);
  for(let i=0;i<6;i++)b.box(.16,.16,.7,-w/2+.7+i*1.15,4.15,d/2+.25,K.woodD);
  b.box(1.2,2.3,.1,-1.8,1.15,d/2+.04,K2.adobeBlue);b.box(1.5,.18,.14,-1.8,2.4,d/2+.06,K.woodD);
  fwin(b,1.2,2.6,.7,.9,d/2,K2.adobeBlue);b.box(.35,.8,.08,3.2,5.6,4.52,DARK)},'cult',{w:9,d:9,h:8.6},'mea'],
 ['izba','イズバ(ロシア)','手本=ロシアの丸太イズバ・丸太の家(彫刻の窓枠・急な板屋根)',(b,_R,P={})=>{const w=7*(P.sw??1),d=6*(P.sd??1);blk(b,w,.5,d,0,0,K.stoneD);blk(b,w,3.4,d,0,0,K2.log,.5);
  for(let i=0;i<7;i++){const y=.75+i*.48;b.box(w,.06,.04,0,y,d/2+.02,K2.logD);b.box(w,.06,.04,0,y,-d/2-.02,K2.logD)}
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{for(let i=0;i<5;i++)b.cyl(.17,.17,.6,6,sx*(w/2+.08),.85+i*.68,sz*(d/2+.08),i%2?K2.log:K2.logD)});
  [-.2,2.1].forEach(x=>{b.box(1.0,1.25,.06,x,2.3,d/2+.04,DARK);b.box(1.24,.16,.1,x,3.0,d/2+.06,K2.carved);b.box(1.24,.14,.12,x,1.6,d/2+.07,K2.carved);[-1,1].forEach(s=>b.box(.14,1.4,.09,x+s*.57,2.3,d/2+.05,K2.carved))});
  b.box(1.05,2.1,.1,-2.4,1.55,d/2+.05,K.woodD);b.box(1.35,.16,.14,-2.4,2.68,d/2+.07,K2.carved);
  [-1,1].forEach(s=>b.box(.13,2.5,.13,-2.4+s*.85,1.25,d/2+1.0,K2.logD));b.box(2.1,.1,1.5,-2.4,2.85,d/2+.55,K2.plankD,.42);
  gableR(b,w,d,3.9,2.4,.7,K2.plankD,K2.log,'x');b.box(w+1.0,.22,.4,0,6.35,0,K2.plankD);blk(b,.7,1.6,.7,1.9,0,K2.brickH,5.6)},'cult',{w:8.6,d:9.0,h:7.0},'ru'],
 ['farm_jp','日本の農家','農村の家(急な茅葺き・縁側・障子)',(b,_R,P={})=>{const w=9*(P.sw??1),d=6.5*(P.sd??1);blk(b,w,.4,d,0,0,K.jpBase);blk(b,w,2.9,d,0,0,K.jpWall,.4);
  b.box(w,.18,1.1,0,.45,d/2+.55,K.jpWood);for(let i=0;i<6;i++)b.box(.14,2.6,.14,-w/2+.4+i*(w-.8)/5,1.7,d/2+1.0,K.jpWood);
  [-3,-1,1,3].forEach(x=>{b.box(1.7,2.1,.06,x,1.75,d/2+.04,0xe9e2cf);for(let i=0;i<4;i++)b.box(.05,2.1,.05,x-.64+i*.43,1.75,d/2+.08,K.jpWood);b.box(1.7,.05,.05,x,1.75,d/2+.08,K.jpWood)});
  gableR(b,w,d,3.3,3.4,.9,K2.thatch,K.jpWall,'x');
  b.box(w+1.8,.35,.3,0,3.35,d/2+.85,K2.thatchD);b.box(w+1.8,.35,.3,0,3.35,-d/2-.85,K2.thatchD);b.box(w+1.2,.4,.7,0,6.85,0,K2.thatchD)},'cult',{w:10.8,d:8.6,h:7.1},'jp'],
 ['greek','ギリシャの家','手本=キクラデスの白い家・白壁の家(青い戸と丸屋根・屋上の日よけ棚)',(b,_R,P={})=>{const w=7*(P.sw??1),d=7*(P.sd??1);blk(b,w,3.4,d,0,0,K2.white);parapet(b,w,d,3.4,.45,K2.white,.3);b.box(w-.6,.08,d-.6,0,3.42,0,0xd8d2c4);
  b.cyl(1.15,1.25,.7,9,-1.9,3.75,-1.6,K2.white);dome(b,1.15,4.1,K2.blue,.95,12,5,-1.9,-1.6);b.cyl(.05,.05,.7,4,-1.9,5.45,-1.6,K.gold);
  [[.6,1.2],[3.1,1.2],[.6,3.0],[3.1,3.0]].forEach(([x,z])=>b.box(.12,1.9,.12,x,4.35,z,K.wood));
  for(let i=0;i<5;i++)b.box(3.0,.08,.14,1.85,5.35,1.1+i*.5,K.wood);
  arch(b,-1.6,0,1.1,2.3,d/2,K2.blue);fwin(b,1.4,2.0,.9,1.2,d/2,K2.blue);[-1,1].forEach(s=>b.box(.45,1.25,.05,1.4+s*.72,2.0,d/2+.05,K2.blue));
  fwin(b,-1.6,2.9,.6,.7,d/2,K2.blue);
  [[-2.6,2.6,3.6],[-2.3,3.1,3.55],[-2.85,3.2,3.5]].forEach(([x,y,z])=>b.cyl(.42,.42,.5,7,x,y,z,K2.pink));
  for(let i=0;i<6;i++)b.box(.9,.28*(i+1),.55,w/2+.45,.14*(i+1),2.6-i*.55,K2.white)},'cult',{w:7.6,d:6.4,h:7.6},'gr'],
 ['tibet','チベットの家','手本=チベットの石の家・台形の石壁・黒い窓枠・屋上の旗',(b,_R,P={})=>{const w=8*(P.sw??1),d=7*(P.sd??1);blk(b,w,.7,d,0,0,K.stoneD);
  blk(b,w,2.2,d,0,0,K2.tibetWall,.7);blk(b,w-.5,2.2,d-.5,0,0,K2.tibetWall,2.9);blk(b,w-.9,1.9,d-.9,0,0,K2.tibetWall,5.1);
  b.box(w-.7,.55,d-.7,0,7.25,0,K2.tibetBand);b.box(w-.5,.18,d-.5,0,7.6,0,0x8a7a5e);
  [[-2.4,1.9],[2.4,1.9],[-2.2,4.1],[0,4.1],[2.2,4.1],[-1.6,6.0],[1.6,6.0]].forEach(([x,y])=>{const z=d/2-(y>5?.45:y>2.9?.25:0);b.box(1.0,1.15,.07,x,y,z+.03,K2.black);b.box(.78,.95,.08,x,y,z+.05,DARK);b.box(1.2,.16,.09,x,y+.62,z+.04,K2.black)});
  b.box(1.2,2.1,.1,0,1.75,d/2+.05,K.woodD);b.box(1.5,.2,.14,0,2.9,d/2+.06,K2.black);
  b.cyl(.05,.06,2.6,6,2.8,8.9,-2.2,K.woodD);[0x3d6fa8,0xe8dcc0,0xc0453a,0x4d7a3a,0xd9b44a].forEach((c,i)=>b.box(.36,.42,.03,2.8,9.85-i*.48,-1.95,c))},'cult',{w:8.4,d:7.4,h:8.7},'tb'],
 ['hanseatic','ハンザの家','煉瓦の商家(階段状の破風・荷揚げ梁)',(b,_R,P={})=>{const w=6*(P.sw??1),d=10*(P.sd??1);blk(b,w,7.5,d,0,0,K2.brickH);
  for(let i=0;i<5;i++){const gw=w-i*1.05;b.box(gw,.95,.5,0,7.975+i*.95,d/2-.25,K2.brickH);b.box(gw+.15,.14,.6,0,8.45+i*.95,d/2-.25,K.plaster)}
  b.box(.5,.8,.5,0,12.6,d/2-.25,K2.brickH);
  gableR(b,w,d-.5,7.5,3.6,.3,K.slate,null,'z');b.poly([[-w/2,7.5,-d/2],[w/2,7.5,-d/2],[0,11.1,-d/2]],K2.brickH);
  [2.2,4.4,6.4].forEach(y=>[-1.7,1.7].forEach(x=>fwin(b,x,y,.85,1.3,d/2,K.plaster)));
  arch(b,0,0,1.3,2.5,d/2,K.woodD);[4.4,6.4].forEach(y=>b.box(.95,1.2,.08,0,y,d/2+.04,K.woodD));
  b.box(.2,.2,1.6,0,11.3,d/2+.55,K.woodD);b.box(.04,.9,.04,0,10.8,d/2+1.25,0x333333)},'cult',{w:6.6,d:11.4,h:13.1},'ne'],
 ['roman','ローマの家','手本=ローマのドムス。中庭の家(内向きの瓦屋根・店先)',(b,_R,P={})=>{const w=10*(P.sw??1),d=12*(P.sd??1);blk(b,w,.4,d,0,0,K.stoneD);blk(b,w,3.8,d,0,0,0xe3d5b8,.4);
  const y0=4.2,y1=5.6,ow=3.2,od=4.4,a=w/2+.3,c=d/2+.3;
  b.poly([[-a,y0,c],[a,y0,c],[ow/2,y1,od/2],[-ow/2,y1,od/2]],K2.terra);b.poly([[a,y0,-c],[-a,y0,-c],[-ow/2,y1,-od/2],[ow/2,y1,-od/2]],K2.terra);
  b.poly([[-a,y0,-c],[-a,y0,c],[-ow/2,y1,od/2],[-ow/2,y1,-od/2]],K2.terra);b.poly([[a,y0,c],[a,y0,-c],[ow/2,y1,-od/2],[ow/2,y1,od/2]],K2.terra);
  b.box(ow+.6,.1,od+.6,0,4.05,0,0xcbb894);b.box(1.8,.35,2.6,0,4.25,0,K.stoneD);b.box(1.5,.06,2.3,0,4.45,0,K.water);
  b.box(3.0,2.6,.1,-2.6,1.7,d/2+.04,DARK);b.box(3.0,.9,.5,-2.6,.85,d/2+.25,K.stone);
  b.box(1.3,2.6,.1,2.4,1.7,d/2+.04,K.woodD);b.box(1.6,.2,.16,2.4,3.1,d/2+.06,K.stone);
  [-4,4].forEach(x=>fwin(b,x,3.2,.6,.7,d/2,null))},'cult',{w:10.6,d:12.9,h:5.7},'rm'],
 ['inca','インカの家','手本=インカの石の家。石積みの家(台形の戸・急な茅葺き)',(b,_R,P={})=>{const w=6*(P.sw??1),d=8*(P.sd??1);blk(b,w,3.0,d,0,0,K2.incaStone);
  [0.75,1.5,2.25].forEach(y=>{b.box(w,.07,.04,0,y,d/2+.02,K.stoneD);b.box(w,.07,.04,0,y,-d/2-.02,K.stoneD);[-1,1].forEach(s=>b.box(.04,.07,d,s*(w/2+.02),y,0,K.stoneD))});
  b.shape([[-.75,0],[.75,0],[.6,2.05],[-.6,2.05]],.05,K.stoneD,0,0,d/2+.03);b.shape([[-.55,0],[.55,0],[.42,1.9],[-.42,1.9]],.08,DARK,0,0,d/2+.06);
  [-1.9,1.9].forEach(x=>b.shape([[-.3,0],[.3,0],[.24,.8],[-.24,.8]],.06,DARK,x,1.5,d/2+.05));
  gableR(b,w,d,3.0,2.9,.8,K2.thatch,null,'z');
  b.poly([[-w/2+.2,3.0,d/2-.5],[w/2-.2,3.0,d/2-.5],[0,5.55,d/2-.5]],K2.incaStone);b.poly([[w/2-.2,3.0,-d/2+.5],[-w/2+.2,3.0,-d/2+.5],[0,5.55,-d/2+.5]],K2.incaStone);
  b.box(.45,.35,d+1.4,0,5.95,0,K2.thatchD)},'cult',{w:7.7,d:9.9,h:6.3},'an'],
 ['africa','アフリカの家','手本=サヘルの丸い土の家。丸い土壁の家(円錐の茅葺き)',b=>{b.cyl(2.5,2.65,2.6,10,0,1.3,0,K.mud);b.cyl(2.68,2.68,.35,10,0,2.45,0,K.mudD);
  b.cyl(.15,3.5,2.7,10,0,3.95,0,K2.thatch);b.cyl(.3,.3,.5,8,0,5.45,0,K2.thatchD);
  b.box(.95,1.85,.1,0,.93,2.58,K.woodD);b.box(1.25,.16,.14,0,1.95,2.6,K.wood);
  [[-1.9,1.75],[1.9,1.75]].forEach(([x,z])=>b.box(.55,.65,.08,x,1.7,z,DARK,0,Math.atan2(x,z),0))},'cult',{w:12.4,d:7.2,h:5.9},'af'],
 ['nordic','北欧の家','丸太の家(草の屋根)',(b,_R,P={})=>{const w=8*(P.sw??1),d=6*(P.sd??1);blk(b,w,.6,d,0,0,K.stoneD);blk(b,w,2.6,d,0,0,K2.logD,.6);
  for(let i=0;i<5;i++)b.box(w,.06,.04,0,.95+i*.5,d/2+.02,DARK);/* 12-14 丸太の継ぎ目の影の線(材ではない)。木の色だと細すぎる材と見なされていた */
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{for(let i=0;i<4;i++)b.cyl(.16,.16,.55,6,sx*(w/2+.07),1.05+i*.62,sz*(d/2+.07),K2.log)});
  gableR(b,w,d,3.2,1.9,.7,K2.turf,K2.logD,'x');
  b.box(w+1.4,.32,.34,0,3.28,d/2+.62,K2.turfD);b.box(w+1.4,.32,.34,0,3.28,-d/2-.62,K2.turfD);b.box(w+.8,.3,.8,0,5.2,0,K2.turfD);
  b.box(1.05,2.0,.1,-2.2,1.6,d/2+.05,K.woodD);[0,2.2].forEach(x=>fwin(b,x,2.1,.85,.95,d/2,K.plaster));
  blk(b,.65,1.5,.65,2.6,0,K.stoneD,4.3)},'cult',{w:9.4,d:7.6,h:5.9},'ne'],
 // 家の部品を増やす(12-12 夜・ユーザー指示)
 ['tavern','酒場','広場や通りに面する(吊り看板・樽・暖かい窓明かり)',(b,_R,P={})=>{const w=9*(P.sw??1),d=7*(P.sd??1);blk(b,w,.5,d,0,0,K.stoneD);blk(b,w,2.9,d,0,0,K.stone,.5);
  blk(b,w+.5,2.7,d+.5,0,0,K.plaster,3.4);b.box(w+.5,.22,d+.5,0,3.45,0,K.woodD);
  for(let i=0;i<6;i++)b.box(.18,2.7,.08,-w/2-.15+i*(w+.5)/5,4.75,d/2+.28,K.woodD);
  gableR(b,w+.5,d+.5,6.1,3.4,.6,K.red,K.plaster,'x');blk(b,.8,2.2,.8,3.2,0,K.stoneD,7.6);
  b.box(1.3,2.3,.1,-2.6,1.65,d/2+.05,K.woodD);b.box(1.7,.25,.3,-2.6,2.95,d/2+.1,K.woodD);
  [[.2],[2.6]].forEach(([x])=>{b.box(1.3,1.2,.06,x,1.9,d/2+.04,0xf3c96a);b.box(.08,1.2,.08,x,1.9,d/2+.06,K.woodD);b.box(1.3,.08,.08,x,1.9,d/2+.06,K.woodD)});
  [-3.4,-.6,2.2].forEach(x=>{b.box(1.0,1.1,.06,x,4.9,d/2+.28,0xf3c96a);b.box(.07,1.1,.08,x,4.9,d/2+.3,K.woodD)});
  b.box(.1,.1,1.5,1.4,3.9,d/2+.75,K.woodD);b.box(.08,.7,.08,1.4,3.5,d/2+1.45,K.woodD);
  b.box(.75,.85,.07,1.4,2.95,d/2+1.45,K.wood);b.cyl(.2,.16,.42,8,1.4,2.95,d/2+1.52,0xd9a441);
  [[-4.1,d/2+.55],[-3.45,d/2+.6],[4.0,d/2+.55]].forEach(([x,z])=>barrel(b,x,z))/* 12-14 樽が地面から0.5m浮いていたので、地面に置く樽にした */},'civ',{w:10.7,d:9.6,h:9.8}],
 ['watermill','水車小屋','川のほとり(大きな水車・水路)',(b,_R,P={})=>{const w=7*(P.sw??1),d=6*(P.sd??1);blk(b,w,.6,d,0,0,K.stoneD);blk(b,w,3.0,d,0,0,K.stone,.6);
  blk(b,w,2.4,d,0,0,K.plaster,3.6);for(let i=0;i<5;i++)b.box(.16,2.4,.08,-w/2+.4+i*(w-.8)/4,4.8,d/2+.04,K.woodD);
  gableR(b,w,d,6.0,2.8,.55,K.slate,K.plaster,'x');blk(b,.7,1.8,.7,-2.6,0,K.stoneD,7.2);
  b.box(1.1,2.1,.1,-1.8,1.65,d/2+.05,K.woodD);[1.2,2.8].forEach(x=>fwin(b,x,2.2,.8,.95,d/2,K.woodD));
  fwin(b,0,4.9,.85,.95,d/2,K.woodD);
  const cx=w/2+.55,cy=2.6,cz=.4,R=2.3;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;b.box(.16,2*R,.14,cx,cy,cz,K.woodD,a,0,0)}
  for(let i=0;i<12;i++){const a=i*Math.PI/6;b.box(.85,.5,.1,cx,cy+Math.cos(a)*R,cz+Math.sin(a)*R,K.plank,a,0,0)}/* 12-14 羽根が輻(や)の先から外れて浮いていた: 12本の輻の先に1枚ずつ */
  b.cyl(.3,.3,1.3,8,cx,cy,cz,K.woodD);b.box(.18,2.8,.18,cx+.45,1.4,cz-1.6,K.woodD);b.box(.18,2.8,.18,cx+.45,1.4,cz+1.6,K.woodD);
  b.box(1.5,.18,4.6,cx+.1,.25,cz,K.wood);b.box(1.3,.1,4.4,cx+.1,.38,cz,K.water)},'civ',{w:9.6,d:7.2,h:9.0}],
 ['barn','納屋','村の外れ・農場(赤い壁・大きな扉・サイロ)',(b,_R,P={})=>{const w=8*(P.sw??1),d=11*(P.sd??1),h=3.6;blk(b,w,h,d,0,0,0x9c3b2c);
  for(let i=0;i<9;i++)b.box(.07,h,.05,-w/2+.5+i*(w-1)/8,h/2,d/2+.03,0x84311f);
  const a=w/2+.5;[-1,1].forEach(s=>{b.poly([[s*a,h,d/2+.4],[s*a,h,-d/2-.4],[s*1.9,h+2.2,-d/2-.4],[s*1.9,h+2.2,d/2+.4]],K.slate);
   b.poly([[s*1.9,h+2.2,d/2+.4],[s*1.9,h+2.2,-d/2-.4],[0,h+3.3,-d/2-.4],[0,h+3.3,d/2+.4]],K.slate)});
  [-1,1].forEach(s=>b.poly([[-w/2,h,s*d/2],[w/2,h,s*d/2],[1.9,h+2.2,s*d/2],[-1.9,h+2.2,s*d/2]],0x9c3b2c));
  [-1,1].forEach(s=>b.poly([[-1.9,h+2.2,s*d/2],[1.9,h+2.2,s*d/2],[0,h+3.3,s*d/2]],0x9c3b2c));
  [-1.15,1.15].forEach(x=>{b.box(2.2,3.1,.1,x,1.55,d/2+.06,K.wood);b.bar(x-1.0,.15,x+1.0,2.95,.16,d/2+.13,K.plaster);b.bar(x-1.0,2.95,x+1.0,.15,.16,d/2+.13,K.plaster);
   b.box(2.2,.16,.06,x,3.05,d/2+.12,K.plaster);b.box(2.2,.16,.06,x,.12,d/2+.12,K.plaster)});
  b.box(1.3,1.5,.1,0,4.6,d/2+.06,K.wood);b.bar(-.6,3.9,.6,5.3,.13,d/2+.13,K.plaster);b.bar(-.6,5.3,.6,3.9,.13,d/2+.13,K.plaster);
  fwin(b,0,6.1,.7,.7,d/2,K.plaster);
  b.cyl(1.5,1.5,8.6,10,w/2+2.1,4.3,-2.5,0xcac2b2);dome(b,1.55,8.6,K.slate,.75,10,4,w/2+2.1,-2.5);
  for(let i=0;i<4;i++)b.cyl(1.53,1.53,.12,10,w/2+2.1,1.6+i*1.9,-2.5,0xa89f8d)},'civ',{w:12.4,d:12,h:10.2}],
 ['lighthouse','灯台','港・岬(赤白の縞・守人の家)',b=>{blk(b,5.5,2.8,4.5,2.6,-.6,K.plaster);gableR(b,5.5,4.5,2.8,1.7,.4,K.red,K.plaster,'x',2.6,-.6);
  b.box(.95,1.9,.1,1.6,.95,1.68,K.woodD);fwin(b,3.6,1.7,.8,.9,1.65,K.woodD);blk(b,.6,1.4,.6,4.2,-.6,K.stoneD,3.9);
  const tx=-2.2,tz=-.6;let y=0;const bands=[[2.05,K2.white],[1.9,0xb03a2e],[1.75,K2.white],[1.6,0xb03a2e],[1.45,K2.white]];
  bands.forEach(([r,c])=>{b.cyl(r-.12,r,2.9,12,tx,y+1.45,tz,c);y+=2.9});
  b.cyl(1.75,1.75,.35,12,tx,y+.17,tz,K.stoneD);
  for(let i=0;i<10;i++){const a=i*Math.PI/5;b.box(.07,.8,.07,tx+Math.sin(a)*1.68,y+.75,tz+Math.cos(a)*1.68,K2.black)}
  b.cyl(1.72,1.72,.07,12,tx,y+1.15,tz,K2.black);
  b.cyl(1.05,1.05,1.5,8,tx,y+1.1,tz,0xf3c96a);b.cyl(.15,1.35,1.3,8,tx,y+2.5,tz,K.slate);b.cyl(.06,.06,.9,6,tx,y+3.5,tz,K.gold);
  b.box(.8,1.7,.1,tx,.85,tz+2.0,K.woodD);[4.4,8.7,11.6].forEach(yy=>b.box(.5,.8,.08,tx,yy,tz+1.62,DARK))},'civ',{w:11.4,d:6.4,h:19.4}],
 ['magicshop','魔法の店','町の路地(紫の屋根・星の看板・薬瓶の窓)',(b,_R,P={})=>{const w=6.5*(P.sw??1),d=6*(P.sd??1);blk(b,w,.5,d,0,0,K.stoneD);blk(b,w,3.1,d,0,0,0xe6ddca,.5);
  blk(b,w-.4,2.5,d-.4,.25,0,0xdfd2ba,3.6);b.box(w-.4,.2,d-.4,.25,3.65,0,K.woodD);
  gableR(b,w-.4,d-.4,6.1,3.6,.7,0x5a4a8a,0xdfd2ba,'z');blk(b,.65,2.0,.65,-2.0,-1.4,K.stoneD,7.4);
  b.cyl(.28,.34,.7,8,-2.0,9.7,-1.4,0x9ad0e8);
  arch(b,-1.9,0,1.15,2.5,d/2,0x4a3a6e);
  b.box(2.2,1.5,.07,1.5,1.95,d/2+.04,0x2e3a4a);b.box(2.35,.14,.12,1.5,2.76,d/2+.06,K.woodD);b.box(2.35,.14,.12,1.5,1.14,d/2+.06,K.woodD);
  [[.85,0x4fae62],[1.5,0xc45a7a],[2.15,0x4f8fbf]].forEach(([x,c])=>{b.cyl(.17,.21,.55,8,x,1.55,d/2+.14,c);b.cyl(.07,.07,.22,6,x,1.93,d/2+.14,c)});
  b.cyl(.55,.55,.08,12,.25,5.0,d/2-.16,0xf3c96a);b.box(.09,1.0,.06,.25,5.0,d/2-.1,K.woodD);b.box(1.0,.09,.06,.25,5.0,d/2-.1,K.woodD);
  b.box(.09,.09,1.65,2.9,3.9,d/2+.575,K.woodD);/* 12-14 腕木が2階の壁(0.2m奥)に届かず浮いていたので差し込む */b.box(.07,.6,.07,2.9,3.55,d/2+1.35,K.woodD);
  const star=[];for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.34:.8;star.push([r*Math.cos(a),r*Math.sin(a)])}
  b.shape(star,.09,K.gold,2.9,2.45,d/2+1.32)},'civ',{w:7.6,d:7.9,h:10.1}],
 ['gassho','合掌造り(日本)','雪国の村(急な茅葺きが地面近くまで)',(b,_R,P={})=>{const w=8*(P.sw??1),d=11*(P.sd??1);blk(b,w,.4,d,0,0,K.stoneD);blk(b,w,2.6,d,0,0,K.jpWood,.4);
  for(let i=0;i<7;i++)b.box(.14,2.6,.06,-w/2+.6+i*(w-1.2)/6,1.7,d/2+.03,K.woodD);
  b.box(1.2,2.0,.1,0,1.4,d/2+.05,0x2e2118);[-2.6,2.6].forEach(x=>b.box(1.4,1.1,.06,x,1.8,d/2+.04,0xe8e1cf));
  const a=w/2+1.1;[-1,1].forEach(s=>b.poly([[s*a,1.5,d/2+.7],[s*a,1.5,-d/2-.7],[0,8.6,-d/2-.7],[0,8.6,d/2+.7]],K2.thatch));
  [-1,1].forEach(s=>{b.poly([[-w/2,3.0,s*d/2],[w/2,3.0,s*d/2],[0,8.35,s*d/2]],K.jpWood);
   [[-1.6,4.3],[1.6,4.3],[0,5.9]].forEach(([x,y])=>b.box(.85,.95,.07,x,y,s*(d/2+.04),0xe8e1cf));
   b.box(w+.4,.22,.18,0,3.05,s*(d/2+.35),K2.thatchD)});
  b.box(.55,.5,d+1.6,0,8.75,0,K2.thatchD);
  for(let i=0;i<6;i++)b.box(1.3,.14,.3,0,8.95,-d/2+.8+i*(d-1.6)/5,K.woodD)},'cult',{w:10.4,d:12.6,h:9.1},'jp'],
 ['tulou','土楼(中国)','山あいの村(丸い土の壁の集合住宅)',b=>{const R=7.2;
  b.cyl(R-.5,R,7.6,18,0,3.8,0,0xb8a37e);/* 12-14 土を突き固めた壁(版築)の色。前は茅と同じ色で藁の輪に見えた */
  for(let i=0;i<24;i++){const a0=i*Math.PI/12,a1=(i+1)*Math.PI/12;
   b.poly([[Math.sin(a0)*(R+.35),7.45,Math.cos(a0)*(R+.35)],[Math.sin(a1)*(R+.35),7.45,Math.cos(a1)*(R+.35)],
    [Math.sin(a1)*(R-2.4),9.15,Math.cos(a1)*(R-2.4)],[Math.sin(a0)*(R-2.4),9.15,Math.cos(a0)*(R-2.4)]],K.cnRoof)}
  b.cyl(R-2.6,R-2.6,.25,18,0,6.9,0,0x8a6f4d);b.cyl(R-2.75,R-2.75,1.1,18,0,6.35,0,0xa8895f);
  b.cyl(1.6,1.6,.3,9,0,7.05,0,K.stoneD);
  for(let i=0;i<20;i++){const a=i*Math.PI/10;if(Math.abs(Math.sin(a))<.2&&Math.cos(a)>0)continue;
   [5.6,6.9].forEach((y,ri)=>{if(i%2)return;b.box(.55,.75,.09,Math.sin(a)*(R-.28-(y-5.6)*.13),y,Math.cos(a)*(R-.28-(y-5.6)*.13),DARK,0,a,0)})}
  blk(b,2.6,3.2,1.0,0,R-.4,K.stoneD);arch(b,0,0,1.5,2.7,R+.12,K.woodD);
  b.box(3.0,.3,1.3,0,3.35,R-.35,K.cnRoof);[-.45,.45].forEach(x=>b.cyl(.11,.11,.12,8,x,1.5,R+.2,K.gold))},'cult',{w:15.2,d:15.6,h:9.2},'cn'],
 ['tongkonan','トンコナン(インドネシア)','手本=トラジャのトンコナン。高床の家(舟の形の大きな屋根)',(b,_R,P={})=>{const w=5*(P.sw??1),d=8*(P.sd??1);
  [[-1,-1],[1,-1],[-1,1],[1,1],[-1,0],[1,0]].forEach(([sx,sz])=>b.box(.3,2.2,.3,sx*(w/2-.4),1.1,sz*(d/2-.6),K.woodD));
  blk(b,w,.35,d,0,0,K.wood,2.2);blk(b,w,2.3,d,0,0,0x8a4a34,2.55);
  b.box(w-.6,1.9,.08,0,3.7,d/2+.04,0xa3302a);b.box(w-1.4,1.3,.06,0,3.7,d/2+.09,K2.black);b.box(.7,.7,.06,0,3.7,d/2+.13,K.gold,0,0,Math.PI/4);
  b.box(.95,1.8,.1,-1.4,3.45,d/2+.06,K.woodD);
  const seg=9;for(let i=0;i<seg;i++){const z0=-d/2-1.6+(d+3.2)*i/seg,z1=-d/2-1.6+(d+3.2)*(i+1)/seg;
   const y0=7.0+2.6*Math.pow(Math.abs(z0)/(d/2+1.6),2.6),y1=7.0+2.6*Math.pow(Math.abs(z1)/(d/2+1.6),2.6);
   [-1,1].forEach(s=>b.poly([[s*(w/2+1.0),4.7,z0],[s*(w/2+1.0),4.7,z1],[0,y1,z1],[0,y0,z0]],K2.thatchD));
   b.box(.5,.35,z1-z0+.05,0,(y0+y1)/2+.1,(z0+z1)/2,K2.black)}
  [-1,1].forEach(s=>{b.poly([[-w/2,4.85,s*d/2],[w/2,4.85,s*d/2],[0,6.9,s*d/2]],0x8a4a34);
   b.box(.22,2.6,.22,0,8.6,s*(d/2+1.35),K.woodD,s*.5,0,0)});
  b.box(1.6,.16,1.1,0,2.35,d/2+.75,K.wood);for(let i=0;i<4;i++)b.box(1.3,.12,.3,0,.5+i*.55,d/2+1.15-i*.28,K.woodD)},'cult',{w:7.2,d:12.4,h:10.6},'id'],
 ['chalet','シャレー(アルプス)','山の村(広い軒・木のバルコニー)',(b,_R,P={})=>{const w=9*(P.sw??1),d=7*(P.sd??1);blk(b,w,2.6,d,0,0,K.stone);blk(b,w,2.6,d,0,0,K2.plank,2.6);blk(b,w,2.2,d,0,0,K2.plankD,5.2);
  for(let i=0;i<8;i++)b.box(.09,4.8,.05,-w/2+.6+i*(w-1.2)/7,5.0,d/2+.03,K.woodD);
  gableR(b,w,d,7.4,2.0,1.5,K2.plankD,K2.plank,'x');b.box(w+3.2,.28,.5,0,9.55,0,K.woodD);
  [2.6,5.2].forEach(y=>{b.box(w+.7,.18,1.15,0,y+.05,d/2+.55,K.wood);
   for(let i=0;i<9;i++)b.box(.08,.85,.08,-w/2+.2+i*(w-.4)/8,y+.55,d/2+1.05,K.woodD);
   b.box(w+.7,.1,.1,0,y+1.0,d/2+1.05,K.woodD)});
  b.box(1.15,2.1,.1,-2.8,1.05,d/2+.05,K.woodD);
  [[.4,1.5],[2.9,1.5],[-2.8,3.9],[.4,3.9],[2.9,3.9],[-1.6,6.3],[1.6,6.3]].forEach(([x,y])=>{fwin(b,x,y,.85,.95,d/2,K.plaster);
   b.box(1.05,.22,.3,x,y-.62,d/2+.18,0xc45a7a)});
  blk(b,.7,1.9,.7,3.1,0,K.stoneD,8.2)},'cult',{w:12.4,d:10.0,h:10.2},'alp'],
 ['bhutan','ブータンの家','ヒマラヤの村(白壁・赤い帯・彫刻の窓)',(b,_R,P={})=>{const w=8*(P.sw??1),d=7*(P.sd??1);
  b.poly([[-w/2-.4,0,d/2+.3],[w/2+.4,0,d/2+.3],[w/2,5.2,d/2],[-w/2,5.2,d/2]],K2.white);
  b.poly([[w/2+.4,0,-d/2-.3],[-w/2-.4,0,-d/2-.3],[-w/2,5.2,-d/2],[w/2,5.2,-d/2]],K2.white);
  [-1,1].forEach(s=>b.poly([[s*(w/2+.4),0,-d/2-.3],[s*(w/2+.4),0,d/2+.3],[s*w/2,5.2,d/2],[s*w/2,5.2,-d/2]],0xe9e2d2));
  blk(b,w+.3,1.0,d+.3,0,0,0x7a2e24,5.2);
  for(let i=0;i<7;i++)b.box(.8,.7,.07,-w/2+.7+i*(w-1.4)/6,5.7,d/2+.19,0xd98a3a);
  hipR(b,w+.6,d+.6,6.7,1.6,1.1,K2.plankD);b.box(w+1.2,.28,d+1.2,0,6.56,0,K.woodD);
  /* 12-14 屋根が浮いていた: 赤い帯の上から軒桁まで短い柱で支える(ブータンの家の屋根裏の開いた層) */for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,-1],[0,1],[-1,0],[1,0]])b.box(.22,.26,.22,x*(w/2+.05),6.32,z*(d/2+.05),K.woodD);
  b.box(1.1,2.1,.1,0,1.05,d/2+.36,0x8a4a1e);
  [-2.7,2.7].forEach(x=>{b.box(1.15,1.25,.08,x,3.6,d/2+.16,0x8a4a1e);b.box(.85,.95,.06,x,3.6,d/2+.21,DARK);b.box(1.35,.18,.14,x,4.32,d/2+.18,0xd98a3a)});
  [-2.7,2.7].forEach(x=>b.box(.7,.8,.07,x,1.9,d/2+.3,DARK))},'cult',{w:11.2,d:9.8,h:8.4},'bt'],
 ['shibam','シバムの高層の家(砂漠)','泥煉瓦の高層住宅(白く塗った最上階)',b=>{let w=6.4,d=6.4,y=0;
  for(let i=0;i<5;i++){blk(b,w,2.9,d,0,0,i===4?K2.white:K.mud,y);
   b.box(w+.12,.16,d+.12,0,y+2.9,0,K.mudD);
   [-1.6,0,1.6].forEach(x=>{if(i>0||x!==0)b.box(.55,.85,.08,x*(w/6.4),y+1.8,d/2+.04,DARK)});
   [-1.6,1.6].forEach(z=>b.box(.08,.85,.55,w/2+.04,y+1.8,z*(d/6.4),DARK));
   y+=2.9;w-=.45;d-=.45}
  parapet(b,w+.45,d+.45,y,.75,K2.white,.3);
  for(let i=0;i<5;i++)b.box(.45,.4,.28,-w/2+.4+i*(w-.8)/4,y+.95,d/2+.08,K2.white);
  b.box(1.05,2.1,.1,0,1.05,3.24,K.woodD);b.box(1.5,.25,.4,0,2.3,3.3,K.mudD)},'cult',{w:7.2,d:7.2,h:16.2},'mea'],
 ['maori','マオリの集会所(オセアニア)','手本=マオリのファレ。村の集会所(彫刻の破風・前庭のポーチ)',(b,_R,P={})=>{const w=7*(P.sw??1),d=10*(P.sd??1);blk(b,w,.4,d,0,0,K.stoneD);blk(b,w,2.9,d,0,0,0x9a6a42,.4);
  for(let i=0;i<6;i++)b.box(.12,2.9,.06,-w/2+.6+i*(w-1.2)/5,1.85,d/2+.03,K.woodD);
  gableR(b,w,d,3.3,3.1,.7,K2.thatchD,null,'z');
  [-1,1].forEach(s=>b.poly([[-w/2,3.3,s*d/2],[w/2,3.3,s*d/2],[0,6.25,s*d/2]],0x8a4a34));
  b.box(.4,.45,d+1.8,0,6.55,0,0xa3302a);
  [-1,1].forEach(s=>{b.bar(s*(w/2+.55),3.15,0,6.6,.34,d/2+.55,0xa3302a);b.bar(s*(w/2+.55),3.15,0,6.6,.34,-d/2-.55,0xa3302a)});
  b.box(.5,1.15,.18,0,7.35,d/2+.7,0xa3302a);b.cyl(.3,.3,.16,8,0,8.15,d/2+.7,K2.black);
  b.box(w+.6,.16,2.2,0,3.05,d/2+1.05,K2.thatchD);
  [-2.9,2.9].forEach(x=>{b.box(.34,3.05,.34,x,1.52,d/2+1.95,0xa3302a);b.box(.55,.8,.4,x,2.5,d/2+1.95,K2.black)});
  b.box(1.25,2.15,.1,0,1.48,d/2+.06,K.woodD);
  [-2.3,2.3].forEach(x=>{for(let i=0;i<3;i++)for(let j=0;j<3;j++)b.box(.42,.42,.05,x-.45+i*.45,1.35+j*.45,d/2+.05,(i+j)%2?0xd9c9a0:0x7a3a2a)});
  b.box(2.2,.18,1.0,0,.09,d/2+.8,K.stone)},'cult',{w:8.7,d:13.6,h:8.7},'oc'],
 // ゲームの部品の勉強で足した小物と見本の家(12-12 夜)
 ['fence','柵と門','家の前庭(白い柵・門・石の小道)',b=>{fenceRun(b,-2.6,0,3.6);fenceRun(b,2.6,0,3.6);
  [-.75,.75].forEach(x=>{b.box(.2,1.35,.2,x,.67,0,K.woodD);b.cyl(.03,.17,.26,4,x,1.48,0,K.woodD,Math.PI/4)});
  for(let i=0;i<4;i++)b.box(.11,.95,.05,-.55+i*.37,.5,.06,0xe8e2d2);
  b.box(1.35,.09,.04,0,.78,.02,0xe8e2d2);b.box(1.35,.09,.04,0,.3,.02,0xe8e2d2);
  fenceRun(b,-4.4,-1.8,3.6,Math.PI/2);fenceRun(b,4.4,-1.8,3.6,Math.PI/2);
  for(let i=0;i<4;i++)b.cyl(.42,.46,.09,7,(i%2?.14:-.14),.05,.9+i*.85,K.stone)},'civ',{w:9.2,d:7.6,h:1.7}],
 ['woodpile','薪置き場','家の脇・冬支度(積んだ丸太と斧と切り株)',b=>{[-1.7,1.7].forEach(x=>b.box(.16,1.9,.16,x,.95,-.55,K.woodD));
  b.poly([[-2.1,2.15,-1.0],[2.1,2.15,-1.0],[2.1,1.85,.75],[-2.1,1.85,.75]],K2.plankD);
  for(let r=0;r<4;r++)for(let i=0;i<6-r;i++){const x=-1.15+i*.46+r*.23,y=.24+r*.4;
   logZ(b,x,y,0,1.15,.2,K2.log,0xd9c9a0)}
  b.cyl(.42,.48,.55,9,2.35,.28,.7,K2.logD);b.cyl(.4,.4,.06,9,2.35,.58,.7,0xd9c9a0);
  b.box(.07,1.0,.07,2.5,1.0,.7,K.wood,0,0,.5);b.box(.3,.22,.06,2.28,.62,.7,0x8f8a80,0,0,.5);
  [[-2.3,.8],[-1.95,1.05]].forEach(([x,z])=>logZ(b,x,.17,z,1.0,.17,K2.log,0xd9c9a0))},'civ',{w:6.2,d:3.4,h:2.3}],
 ['crates','荷箱と樽','店先・倉庫の前(積み荷)',b=>{crate(b,-1.1,0,-.4,1.1,.12);crate(b,-1.0,1.1,-.35,.85,-.18);crate(b,.15,0,-.5,.95,-.08);
  crate(b,1.25,0,.35,.8,.3);barrel(b,1.15,-.75);barrel(b,1.95,-.25);barrel(b,-2.05,.45);
  b.box(1.0,.55,.7,.1,.28,.75,0xb59a72,0,.2,0);b.box(1.02,.12,.72,.1,.58,.75,K.woodD,0,.2,0);
  b.cyl(.3,.36,.75,9,-.75,.38,.85,0xc9b48c)},'civ',{w:5.2,d:2.6,h:2.1}],
 ['cart','荷車','村の道・農場(大きな車輪・干し草)',b=>{b.box(2.6,.16,1.7,0,1.05,0,K.plank);
  [-1,1].forEach(s=>{b.box(2.6,.55,.09,0,1.4,s*.82,K2.plankD);
   for(let i=0;i<5;i++)b.box(.11,.55,.06,-1.15+i*.58,1.4,s*.88,K.woodD)});
  [-1.28,1.28].forEach(x=>b.box(.09,.55,1.7,x,1.4,0,K2.plankD));
  [-1,1].forEach(s=>{const cz=s*.95;for(let i=0;i<4;i++){const a=i*Math.PI/4;
    b.box(.12,1.9,.1,0,.95,cz,K.woodD,0,0,a)}
   for(let i=0;i<10;i++){const a=i*Math.PI/5;b.box(.34,.16,.09,Math.sin(a)*.92,.95+Math.cos(a)*.92,cz,K.wood,0,0,-a)}
   b.cyl(.2,.2,.22,9,0,.95,cz,K.woodD)});
  b.cyl(.09,.09,2.0,7,0,.95,0,K.woodD);
  [-1,1].forEach(s=>b.box(1.9,.11,.11,2.1,.62,s*.55,K.woodD,0,s*.1,-.32));
  b.cyl(.75,1.05,.75,8,-.4,1.75,0,0xd9b95e);b.cyl(.5,.8,.6,8,.65,1.7,.15,0xc9a94e);
  b.box(.12,.95,.12,-1.05,.48,.6,K.woodD,0,0,.18)},'civ',{w:6.4,d:2.4,h:2.3}],
 ['garden','家庭菜園','家の裏・村の畑(畝・野菜・かかし)',b=>{b.box(6.4,.18,4.4,0,.09,0,0x6e5233);
  for(let r=0;r<4;r++){const z=-1.65+r*1.1;b.box(5.8,.3,.62,0,.3,z,0x7d5f3d);
   for(let i=0;i<6;i++){const x=-2.4+i*.96;
    if(r===1)b.cyl(.2,.26,.42,6,x,.62,z,0xe07b2e);
    else if(r===3)b.cyl(.24,.3,.4,6,x,.6,z,0x8fae4a);
    else b.cyl(.14,.3,.9,6,x,.75,z,r?0x5d8a42:0x6c9a4a)}}
  b.box(.11,2.1,.11,2.95,1.05,-1.9,K.woodD);b.box(1.15,.09,.09,2.95,1.62,-1.9,K.woodD);
  b.box(.62,.85,.3,2.95,1.25,-1.9,0x7a8aa8);b.cyl(.24,.24,.3,9,2.95,1.95,-1.9,0xd9c9a0);
  b.cyl(.45,.14,.3,8,2.95,2.22,-1.9,0xd9b95e);
  fenceRun(b,0,2.55,6.4,0,K2.plank)},'civ',{w:7.0,d:5.6,h:2.5}],
 ['signpost','道しるべ','村の辻(行き先の板・ランタン)',b=>{b.box(.2,3.1,.2,0,1.55,0,K.woodD);
  b.cyl(.5,.62,.35,9,0,.17,0,K.stoneD);b.cyl(.03,.2,.34,4,0,3.27,0,K.woodD,Math.PI/4);
  [[2.75,.5,K.plank],[2.3,-.7,K2.plank],[1.85,.25,0xb59a72]].forEach(([y,ry,c])=>{
   const dx=Math.cos(ry),dz=-Math.sin(ry);
   b.box(1.7,.34,.07,dx*.75,y,dz*.75,c,0,ry,0);
   b.box(.34,.34,.07,dx*1.72,y,dz*1.72,c,0,ry+Math.PI/4,0)});
  b.box(.07,.07,.85,0,2.95,.45,K.woodD);b.box(.3,.42,.3,0,2.55,.82,0xf3c96a);b.cyl(.26,.08,.18,4,0,2.85,.82,K2.black,Math.PI/4)},'civ',{w:3.8,d:2.2,h:3.5}],
 ['doghouse','犬小屋','庭の隅(小さな家・水入れ・骨)',(b,_R,P={})=>{const w=1.7*(P.sw??1),d=2.0*(P.sd??1);blk(b,w,1.15,d,0,0,0x9c5a3c);
  for(let i=0;i<4;i++)b.box(.06,1.15,.04,-w/2+.25+i*.4,.57,d/2+.02,K.woodD);
  gableR(b,w,d,1.15,.75,.28,K.red,0x9c5a3c,'z');b.box(.24,.2,d+.7,0,1.95,0,K.woodD);
  arch(b,0,0,.72,1.0,d/2,K2.black);b.box(1.0,.14,.5,0,.07,d/2+.3,K.wood);
  b.cyl(.34,.26,.2,8,1.25,.1,1.15,0x4f8fbf);b.cyl(.3,.3,.05,8,1.25,.2,1.15,K.water);
  b.box(.55,.11,.16,-1.25,.06,1.2,0xf0ece2,0,.5,0);
  [[-1.5,1.08],[-1.0,1.32]].forEach(([x,z])=>b.cyl(.11,.11,.12,7,x,.07,z,0xf0ece2))},'civ',{w:3.4,d:3.2,h:2.1}],
 ['cottage_a','見本の家A','村の家(漆喰・赤い屋根・ポーチと柵)',(b,_R,P={})=>{const w=7*(P.sw??1),d=6*(P.sd??1);blk(b,w,.45,d,0,-.6,K.stoneD);blk(b,w,2.9,d,0,-.6,K.plaster,.45);
  gableR(b,w,d,3.35,2.7,.55,K.red,K.plaster,'x');chimneyUnit(b,2.4,4.6,-.6);
  b.box(1.15,2.15,.1,-1.6,1.52,2.45,K.wood);b.cyl(.06,.06,.1,7,-1.15,1.5,2.52,K.gold);
  porchUnit(b,-1.6,2.4,2.6,K.red);
  flowerWin(b,1.7,2.0,2.4,K.plaster,0x4d7a3a);flowerWin(b,0,4.35,2.42,K.plaster,0x4d7a3a);
  [-3.53,3.53].forEach(x=>b.box(.06,.95,.85,x,2.1,-.6,DARK));
  fenceRun(b,-3.1,5.6,3.4);fenceRun(b,3.1,5.6,3.4);
  [-1.15,1.15].forEach(x=>b.box(.18,1.3,.18,x,.65,5.6,K.woodD));
  for(let i=0;i<3;i++)b.cyl(.4,.44,.09,7,-1.6+(i%2?.12:-.12),.05,4.35+i*.62,K.stone)},'civ',{w:9.8,d:10.0,h:7.7}],
 ['cottage_b','見本の家B','村の家(石と木骨・屋根窓・薪置き場)',(b,_R,P={})=>{const w=7.5*(P.sw??1),d=6*(P.sd??1);blk(b,w,2.7,d,0,-.6,K.stone);blk(b,w+.4,2.5,d+.4,0,-.6,K.plaster,2.7);
  for(let i=0;i<6;i++)b.box(.17,2.5,.08,-w/2-.1+i*(w+.4)/5,3.95,2.64,K.woodD);
  b.box(w+.4,.2,d+.4,0,2.78,-.6,K.woodD);
  gableR(b,w+.4,d+.4,5.2,3.0,.6,K.slate,K.plaster,'x');chimneyUnit(b,-2.7,6.2,-.6,K.stone);
  b.box(1.2,2.2,.1,0,1.1,2.45,K.woodD);porchUnit(b,0,2.4,2.8,K.slate);
  flowerWin(b,-2.5,1.75,2.4,K.woodD,0x9c3b2c);flowerWin(b,2.5,1.75,2.4,K.woodD,0x9c3b2c);
  [-2.2,2.2].forEach(x=>flowerWin(b,x,4.15,2.6,K.woodD,0x9c3b2c));
  blk(b,1.3,1.25,1.1,0,1.55,K.plaster,5.55);gableR(b,1.3,1.1,6.8,.75,.22,K.slate,K.plaster,'z');
  b.box(.7,.85,.06,0,6.15,2.13,DARK);
  for(let r=0;r<3;r++)for(let i=0;i<4-r;i++)logZ(b,4.35,.19+r*.31,-1.75+i*.44+r*.22,1.0,.19,K2.log,0xd9c9a0);/* 12-14 上の段の丸太が下の段に載っていなかった(段の高さ0.38→0.31) */
  barrel(b,-3.3,2.9)},'civ',{w:10.2,d:8.6,h:9.6}],
 ['cottage_c','見本の家C','町の家(丸い塔つき・青い屋根)',(b,_R,P={})=>{const w=6.5*(P.sw??1),d=6*(P.sd??1);blk(b,w,.45,d,-.8,-.5,K.stoneD);blk(b,w,5.4,d,-.8,-.5,0xead9b8,.45);
  gableR(b,w,d,5.85,2.9,.55,0x3d6fa8,0xead9b8,'x');chimneyUnit(b,-3.2,6.6,-.5);
  b.cyl(1.55,1.7,7.6,10,2.9,3.8,1.6,0xead9b8);b.cyl(1.78,1.78,.3,10,2.9,7.05,1.6,K.stoneD);
  b.cyl(.12,2.05,2.6,10,2.9,8.5,1.6,0x3d6fa8);b.cyl(.05,.05,.8,6,2.9,10.1,1.6,K.gold);
  [2.6,4.6,6.4].forEach(y=>b.box(.55,.85,.08,2.9,y,3.28,DARK));
  b.box(1.15,2.2,.1,-2.2,1.55,2.55,0x2f5d8a);porchUnit(b,-2.2,2.5,2.6,0x3d6fa8);
  flowerWin(b,.2,2.1,2.5,K.plaster,0x3d6fa8);flowerWin(b,-2.2,4.5,2.5,K.plaster,0x3d6fa8);flowerWin(b,.2,4.5,2.5,K.plaster,0x3d6fa8);
  b.cyl(.5,.5,.08,10,-1.0,6.9,2.55,0xf3c96a)},'civ',{w:10.4,d:8.8,h:10.6}],
 ['farmhouse','農家と庭','村の農家(畑・荷車・柵つき)',(b,_R,P={})=>{const w=9*(P.sw??1),d=6*(P.sd??1);blk(b,w,.45,d,0,-1.6,K.stoneD);blk(b,w,2.9,d,0,-1.6,0xf0e2c4,.45);
  gableR(b,w,d,3.35,2.8,.6,K2.thatch,0xf0e2c4,'x');chimneyUnit(b,3.3,4.5,-1.6,K.stone);
  b.box(1.2,2.15,.1,0,1.52,1.45,K.wood);porchUnit(b,0,1.4,3.0,K2.thatchD);
  flowerWin(b,-2.9,2.0,1.4,K.plaster,0xc45a7a);flowerWin(b,2.9,2.0,1.4,K.plaster,0xc45a7a);
  b.box(5.6,.16,2.6,-1.9,.08,4.6,0x6e5233);
  for(let r=0;r<2;r++)for(let i=0;i<6;i++){const x=-4.3+i*.95,z=4.05+r*1.1;
   b.cyl(.13,.28,.8,6,x,.55,z,r?0x8fae4a:0x5d8a42)}
  fenceRun(b,-1.9,6.25,5.8,0,K2.plank);
  b.box(2.3,.15,1.5,3.6,.95,4.3,K.plank);b.box(.12,.12,1.95,3.6,.85,4.3,K.woodD);/* 12-14 荷台が車輪から浮いていた: 車軸 */
  [-1,1].forEach(s=>{for(let i=0;i<4;i++){const a=i*Math.PI/4;b.box(.11,1.7,.09,3.6,.85,4.3+s*.85,K.woodD,0,0,a)}});
  b.cyl(.65,.95,.65,8,3.5,1.55,4.3,0xd9b95e);
  barrel(b,-4.9,2.2)},'civ',{w:11.0,d:12.4,h:7.6}],
 ['shophouse','店つきの家','町の通り(縞の日よけ・看板・荷箱)',(b,_R,P={})=>{const w=8*(P.sw??1),d=6.5*(P.sd??1);blk(b,w,.45,d,0,-.7,K.stoneD);blk(b,w,3.0,d,0,-.7,K.stone,.45);
  blk(b,w,2.7,d,0,-.7,0xe8dcc0,3.45);b.box(w,.2,d,0,3.52,-.7,K.woodD);
  gableR(b,w,d,6.15,2.7,.55,0x7a4a8a,0xe8dcc0,'x');chimneyUnit(b,2.9,6.9,-.7);
  b.box(1.15,2.25,.1,-2.9,1.57,2.6,K.woodD);
  b.box(3.4,1.7,.07,.9,1.95,2.58,0x2e3a4a);b.box(3.55,.14,.12,.9,2.87,2.6,K.woodD);
  [[-.2,0x4fae62],[.9,0xc45a7a],[2.0,0x4f8fbf]].forEach(([x,c])=>{b.cyl(.16,.2,.5,8,x,1.45,2.68,c);b.cyl(.07,.07,.2,6,x,1.8,2.68,c)});
  for(let i=0;i<7;i++){const x0=-1.15+i*.59,x1=x0+.59;
   b.poly([[x0,3.35,2.55],[x1,3.35,2.55],[x1,2.95,3.95],[x0,2.95,3.95]],i%2?K.cloth2:0x7a4a8a)}
  [-2.9,-.2,2.5].forEach(x=>flowerWin(b,x,4.85,2.55,K.plaster,0x7a4a8a));
  const zf=-.7+d/2;b.box(.09,.09,1.3,-3.6,3.7,zf+.65,K.woodD);b.box(.8,.08,.08,-3.6,3.7,zf+1.25,K.woodD);[-.35,.35].forEach(o=>b.box(.03,.17,.03,-3.6+o,3.58,zf+1.25,K.woodD));/* 12-14 看板を腕木から吊る鎖・表から測る */b.box(.85,.7,.07,-3.6,3.15,zf+1.25,K.wood);
  b.cyl(.2,.16,.4,8,-3.6,3.15,zf+1.32,0xd9a441);
  crate(b,3.3,0,3.1,.95,.15);crate(b,3.25,.95,3.05,.75,-.1);barrel(b,2.35,3.35)},'civ',{w:9.4,d:9.0,h:10.0}]];
// 表に足す(同じ id があれば入れ替え)
for(const r of ROWS){const i=KITDEF.findIndex(k=>k[0]===r[0]);const row=[r[0],r[1],r[2],(b,R)=>r[3](b,R),r[4]];if(i>=0)KITDEF[i]=row;else KITDEF.push(row)}
export const TOWNPARTS=ROWS.map(r=>({id:r[0],name:r[1],kind:r[4],size:r[5],culture:r[6]||null}));
export const SIZE=Object.fromEntries(ROWS.map(r=>[r[0],r[5]]));
// 城の文化 → その文化の家
export const CULT_HOUSES={jp:['jp_machiya','jp_machiya','jp_kura','farm_jp','gassho'],cn:['cn_house','tulou'],kr:['kr_hanok'],me:['me_court','me_court','me_dome'],in:['in_haveli'],mea:['mea_mud','mea_mud','mea_wind','adobe','shibam'],ru:['izba'],gr:['greek'],tb:['tibet'],ne:['hanseatic','nordic'],rm:['roman'],an:['inca'],af:['africa'],id:['tongkonan'],alp:['chalet'],bt:['bhutan'],oc:['maori']};
export const CULT_NAME={jp:'日本',cn:'中国',kr:'朝鮮',me:'中東',in:'インド',mea:'砂漠(日干し煉瓦)',ru:'ロシア',gr:'ギリシャ',tb:'チベット',ne:'北欧',rm:'ローマ',an:'アンデス',af:'アフリカ',id:'インドネシア',alp:'アルプス',bt:'ブータン',oc:'オセアニア'};

// 12-14 ユーザー「戻せないものを弾く 戻せるものは戻す やってみて」(m-unity): 丸ごとの建物を部品に分けて、データから組めるようにする。
// 作り方の関数を、描かずに「形の道具の呼び出し(箱・面・円柱など)」の並びとして書き出す。1つの呼び出しが1つの部品になる。
// P={sw,sd}(倍率)を渡すと幅と奥行きを変えて組める(作り方が const w,d で書かれている建物だけ)。
export const WHOLE_SIZED=ROWS.filter(r=>/\(b,_R,P=\{\}\)=>\{const w=[\d.]+\*\(P\.sw/.test(String(r[3]))).map(r=>r[0]);
export function wholeTrace(id,P={}){const r=ROWS.find(x=>x[0]===id);if(!r)return null;const out=[];
 const rec={};for(const m of ['box','bar','tri','shape','poly','cyl','raw'])rec[m]=(...a)=>{out.push([m,a]);return rec};
 r[3](rec,null,P);return out}
