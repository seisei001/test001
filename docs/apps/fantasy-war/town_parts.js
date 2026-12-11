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
function gableR(b,w,d,y,rise,ov,col,wallCol,along='x'){
 if(along==='x'){const a=w/2+ov,c=d/2+ov;b.poly([[-a,y,c],[a,y,c],[a,y+rise,0],[-a,y+rise,0]],col);b.poly([[a,y,-c],[-a,y,-c],[-a,y+rise,0],[a,y+rise,0]],col);
  if(wallCol!=null)[-1,1].forEach(s=>b.poly([[s*w/2,y,-d/2],[s*w/2,y,d/2],[s*w/2,y+rise*(d/2)/(d/2+ov),0]],wallCol))}
 else{const a=d/2+ov,c=w/2+ov;b.poly([[c,y,-a],[c,y,a],[0,y+rise,a],[0,y+rise,-a]],col);b.poly([[-c,y,a],[-c,y,-a],[0,y+rise,-a],[0,y+rise,a]],col);
  if(wallCol!=null)[-1,1].forEach(s=>b.poly([[-w/2,y,s*d/2],[w/2,y,s*d/2],[0,y+rise*(w/2)/(w/2+ov),s*d/2]],wallCol))}}
// 寄棟(L=W なら四角錐)
function hipR(b,w,d,y,rise,ov,col){const a=w/2+ov,c=d/2+ov,r=Math.max(0,a-c);
 b.poly([[-a,y,c],[a,y,c],[r,y+rise,0],[-r,y+rise,0]],col);b.poly([[a,y,-c],[-a,y,-c],[-r,y+rise,0],[r,y+rise,0]],col);b.poly([[-a,y,-c],[-a,y,c],[-r,y+rise,0]],col);b.poly([[a,y,c],[a,y,-c],[r,y+rise,0]],col)}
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

// ---- 部品 ----
// 行の形: [id, 名前, 役割, 作り方(b,R), 'civ'|'cult', 大きさ{w,d,h}(区画に収まるかを見る), 文化]
const ROWS=[
 // 異世界ものの城下町の定番
 ['fountain','噴水','広場の真ん中(異世界の町の定番)',b=>{b.cyl(3.2,3.4,.7,8,0,.35,0,K.stone);b.cyl(2.8,2.8,.08,8,0,.66,0,K.water);b.cyl(.35,.45,2.2,8,0,1.8,0,K.stone);b.cyl(1.2,.5,.4,8,0,2.9,0,K.stone);b.cyl(1.05,1.05,.06,8,0,3.08,0,K.water);b.cyl(.15,.22,1.0,6,0,3.5,0,K.stone);b.cyl(.35,.12,.5,6,0,4.1,0,K.water)},'civ',{w:6.8,d:6.8,h:4.4}],
 ['stall','市場の屋台','広場のまわり(縞の布の屋根)',b=>{b.box(2.8,.9,1.2,0,.45,.2,K.wood);[[-1.4,-.8],[1.4,-.8],[-1.4,.9],[1.4,.9]].forEach(([x,z])=>b.box(.1,2.4,.1,x,1.2,z,K.woodD));
  for(let i=0;i<6;i++){const x0=-1.6+i*.533,x1=x0+.533;b.poly([[x0,2.4,1.25],[x1,2.4,1.25],[x1,2.75,-1.1],[x0,2.75,-1.1]],i%2?K.cloth2:K.cloth1)}
  [[-.9,.95],[0,.95],[.9,.95]].forEach(([x,y],i)=>b.box(.6,.25,.45,x,y+.12,.2,[K.green,K.red,K.gold][i]));b.box(.6,.5,.5,-1.0,.25,1.2,K.woodD)},'civ',{w:3.4,d:2.6,h:2.8}],
 ['church','教会','広場に面する(鐘の塔と尖り屋根・バラ窓)',b=>{const w=8,d=16,h=9;blk(b,w,h,d,0,-2,K.stone);gableR(b,w,d,h,4.2,.4,K.slate,K.stone,'z');
  blk(b,5,16,5,0,6.6,K.stone);hipR(b,5,5,16,7,.25,K.slate);b.cyl(.08,.08,1.6,4,0,23.8,6.6,K.gold);b.box(.9,.08,.08,0,23.9,6.6,K.gold);
  arch(b,0,0,1.8,3.4,9.1);b.box(1.6,1.6,.1,0,10.5,9.12,0x5a6f8a,0,0,Math.PI/4);b.box(.08,1.9,.12,0,10.5,9.16,K.stoneD);b.box(1.9,.08,.12,0,10.5,9.16,K.stoneD);
  for(let i=0;i<4;i++)[-1,1].forEach(s=>{b.box(.06,3,1.0,s*(w/2+.02),5,-8+i*3.6,DARK)});[-1,1].forEach(s=>b.box(.4,1.2,.4,s*2.5,16.6,9.1-.2,K.stoneD));arch(b,0,12.5,1.0,2.0,9.1)},'civ',{w:8,d:21,h:23.8}],
 ['guild','冒険者ギルド','広場に面する(大戸・剣と盾の吊り看板・依頼の掲示板)',b=>{const w=12,d=10;blk(b,w,.5,d,0,0,K.stoneD);blk(b,w,3.4,d,0,0,K.stone,.5);blk(b,w+.4,3,d+.4,0,0,K.plaster,3.9);blk(b,w+.4,.2,d+.4,0,0,K.woodD,3.9);
  for(let i=0;i<7;i++){b.box(.16,3,.08,-w/2-.1+i*(w+.2)/6,5.4,d/2+.22,K.woodD);b.bar(-w/2+i*2,4.0,-w/2+i*2+1.6,6.8,.12,d/2+.23,K.woodD)}
  gableR(b,w+.4,d+.4,6.9,4.4,.5,K.red,K.plaster,'x');[-1,1].forEach(s=>b.box(1.2,2.2,1.2,s*3.5,10.2,0,K.slate));
  [-1,1].forEach(a=>b.box(1.05,2.6,.08,a*.55,1.8,d/2+.05,K.wood));b.box(2.6,.25,.15,0,3.25,d/2+.08,K.woodD);
  [-4,4].forEach(x=>fwin(b,x,2.2,1.2,1.4,d/2,K.woodD));[-4.5,-1.5,1.5,4.5].forEach(x=>fwin(b,x,5.5,1.0,1.3,d/2+.2,K.woodD));
  b.box(.1,.1,1.4,3.0,3.6,d/2+.7,K.woodD);b.box(1.1,.8,.06,3.0,3.05,d/2+1.3,K.wood);b.box(.12,.7,.07,3.0,3.05,d/2+1.35,0xc8c8c8);b.box(.5,.12,.07,3.0,3.2,d/2+1.35,0xc8c8c8);
  b.box(1.8,1.2,.1,-2.6,1.9,d/2+.1,K.wood);[[-3.1,2.1],[-2.5,1.7],[-2.0,2.2]].forEach(([x,y])=>b.box(.35,.45,.02,x,y,d/2+.17,K.cloth2))},'civ',{w:12.4,d:11.4,h:12.2}],
 ['clocktower','時計塔','広場の角か町の真ん中(時を告げる)',b=>{blk(b,4.4,1,4.4,0,0,K.stoneD);blk(b,4,15,4,0,0,K.stone,1);[0,1,2,3].forEach(i=>{const a=i*Math.PI/2,s=Math.sin(a),c=Math.cos(a),x=s*2.03,z=c*2.03;b.box(2.2,2.2,.08,x,12.4,z,K.plaster,0,a,0);b.box(.1,.9,.1,x+c*.0+s*.05,12.75,z+c*.05,DARK,0,a,0);b.box(.7,.1,.1,x+s*.05+c*.3,12.4,z+c*.05-s*.3,DARK,0,a,0)});
  blk(b,4.6,.4,4.6,0,0,K.stoneD,13.6);hipR(b,4.2,4.2,16,5,.3,K.slate);b.cyl(.06,.06,1.2,4,0,21.6,0,K.gold);arch(b,0,1,1.2,2.3,2)},'civ',{w:4.6,d:4.6,h:22}],
 ['well2','町の井戸','通りの角・広場(屋根つき)',b=>{b.cyl(1.0,1.05,.9,10,0,.45,0,K.stone);b.cyl(.8,.8,.05,10,0,.88,0,0x2a3a48);[-1,1].forEach(s=>b.box(.14,2.3,.14,s*.95,1.15,0,K.woodD));b.box(2.2,.12,.12,0,2.0,0,K.woodD);gableR(b,1.9,1.6,2.25,.7,.2,K.red,null,'x');b.cyl(.15,.15,.3,6,0,1.4,0,K.wood)},'civ',{w:2.6,d:2.6,h:3}],
 ['smithy','鍛冶屋','町の外れ・門の近く(表が開いた作業場と炉の煙突)',b=>{const w=7,d=6;blk(b,w,3.2,.3,0,-d/2+.15,K.stone);[-1,1].forEach(s=>blk(b,.3,3.2,d,s*(w/2-.15),0,K.stone));gableR(b,w,d,3.2,2.2,.5,K.slate,K.stone,'x');
  [-1.2,1.2].forEach(x=>b.box(.2,3.2,.2,x,1.6,d/2-.1,K.woodD));blk(b,1.6,1.1,1.4,-1.8,-1.6,K.stoneD);b.box(1.1,.08,.9,-1.8,1.12,-1.6,0xd9641e);blk(b,.9,7,.9,-1.8,-2.4,K.stoneD);b.box(.5,.25,.25,1.3,.8,.6,0x333336);b.box(.3,.55,.3,1.3,.35,.6,K.woodD)},'civ',{w:7,d:6,h:7}],
 ['questboard','依頼の掲示板','ギルドの前・広場(貼り紙の板)',b=>{[-1,1].forEach(s=>b.box(.15,2.4,.15,s*1.1,1.2,0,K.woodD));b.box(2.4,1.3,.08,0,1.6,0,K.wood);gableR(b,2.6,.5,2.4,.35,.1,K.red,null,'x');
  [[-.8,1.9],[-.2,1.7],[.5,1.95],[.8,1.45],[-.5,1.3],[.1,1.25]].forEach(([x,y],i)=>b.box(.38,.48,.02,x,y,.05,i%3?K.cloth2:0xe6d39a))},'civ',{w:2.6,d:.6,h:2.8}],
 ['statue','英雄の像','広場(台座の上の像)',b=>{blk(b,2,1.4,2,0,0,K.stone);blk(b,1.6,.3,1.6,0,0,K.stoneD,1.4);b.cyl(.28,.32,1.2,8,0,2.3,0,0x7c8a7a);b.cyl(.2,.2,.32,8,0,3.05,0,0x7c8a7a);b.box(.12,1.6,.08,.4,2.7,0,0x9aa7a0,0,0,.3);b.box(.5,.7,.12,-.35,2.3,.15,0x7c8a7a)},'civ',{w:2,d:2,h:3.6}],
 ['lamp','街灯','通りと広場(夜は灯る・魔法の灯りの見立て)',b=>{b.cyl(.06,.09,3.2,6,0,1.6,0,0x2e2e31);b.box(.5,.08,.08,.2,3.1,0,0x2e2e31);b.cyl(.16,.2,.4,6,.42,2.85,0,0xf3d48a);b.cyl(.22,.05,.15,6,.42,3.12,0,0x2e2e31)},'civ',{w:.8,d:.4,h:3.3}],
 ['windmill','風車','村の外れの丘(粉ひき)',b=>{b.cyl(2.2,3.0,8,10,0,4,0,K.plaster);b.cyl(2.5,.2,2.6,10,0,9.3,0,K.slate);b.box(.3,.3,.8,0,8.2,2.9,K.woodD);[0,1,2,3].forEach(i=>{const a=i*Math.PI/2+Math.PI/4;b.box(.35,7,.08,Math.sin(a)*3.4,8.2+Math.cos(a)*3.4,3.3,K.wood,0,0,-a);b.box(1.2,5.5,.04,Math.sin(a)*3.6+Math.cos(a)*.6,8.2+Math.cos(a)*3.6-Math.sin(a)*.6,3.32,K.cloth2,0,0,-a)});arch(b,0,0,1,2.1,2.75)},'civ',{w:7,d:6,h:12}],
 ['gatehouse','衛兵の詰所','町の門の内側(小さな石の番小屋)',b=>{blk(b,4,3,4,0,0,K.stone);parapet(b,4,4,3,.9,K.stone,.3);[-1,0,1].forEach(i=>b.box(.5,.5,.3,i*1.4,4.15,1.85,K.stone));arch(b,0,0,1.0,2.1,2);fwin(b,1.3,1.7,.35,.8,2,null)},'civ',{w:4,d:4,h:4.4}],
 // 城の文化に合わせた家
 ['jp_machiya','町家(日本)','平山城の城下町の家(格子・瓦・2階は低い)',b=>{const w=6,d=11;blk(b,w,.3,d,0,0,K.jpBase);blk(b,w,3.0,d,0,0,K.jpWall,.3);blk(b,w,2.2,d-1.2,0,-.6,K.jpWall,3.3);
  b.box(w,3,.1,0,1.8,d/2+.05,K.jpWood);for(let i=0;i<22;i++)b.box(.06,2.1,.08,-w/2+.3+i*.25,1.55,d/2+.12,K.jpWood);b.box(1.1,1.0,.05,1.6,2.25,d/2+.16,0x2f4a6a);
  gableR(b,w,1.6,3.3,.5,.1,K.jpRoof,null,'x');b.box(w+.2,.15,1.2,0,3.35,d/2-.1,K.jpRoof);for(let i=0;i<8;i++)b.box(.06,.8,.06,-w/2+.5+i*.7,4.3,d/2-1.18,K.jpWood);
  b.box(w,.8,.05,0,4.3,d/2-1.21,0xd9d2c0);gableR(b,w,d-1.2,5.5,1.7,.6,K.jpRoof,K.jpWall,'x');b.box(w+1.4,.3,.3,0,7.25,-.6,K.jpBase)},'cult',{w:6.2,d:11.6,h:7.4},'jp'],
 ['jp_kura','土蔵(日本)','城下町の蔵(白壁・黒い腰・小さな窓)',b=>{const w=5,d=7;blk(b,w,1.3,d,0,0,0x2e2e30);blk(b,w,4.2,d,0,0,K.jpWall,1.3);fwin(b,0,4.2,.8,.7,d/2,K.jpBase);b.box(1.3,2.2,.15,0,1.1,d/2+.08,0x2e2e30);gableR(b,w,d,5.5,1.8,.5,K.jpRoof,K.jpWall,'z');b.box(.4,.3,d+1.2,0,7.35,0,K.jpBase)},'cult',{w:5.6,d:8,h:7.5},'jp'],
 ['cn_house','煉瓦の家(中国)','格子の城壁都市の家(灰色の煉瓦・反った屋根・赤い戸)',b=>{const w=7,d=9;blk(b,w,.4,d,0,0,K.stoneD);blk(b,w,3.6,d,0,0,K.cnWall,.4);[-1,1].forEach(s=>b.box(.25,3.6,.25,s*(w/2-.1),2.2,d/2+.05,K.cnRed));
  b.box(1.4,2.4,.1,0,1.6,d/2+.05,K.cnRed);b.box(.08,.08,.03,-.2,1.7,d/2+.12,K.gold);b.box(.08,.08,.03,.2,1.7,d/2+.12,K.gold);[-2.3,2.3].forEach(x=>{b.box(1.4,1.2,.05,x,2.4,d/2+.03,DARK);for(let i=0;i<4;i++)b.box(.05,1.2,.06,x-.5+i*.33,2.4,d/2+.06,K.cnRed)});
  curvedHip(b,w,d,4.0,2.4,.8,K.cnRoof,.45)},'cult',{w:8.6,d:10.6,h:6.6},'cn'],
 ['kr_hanok','韓屋(朝鮮)','長い壁の山の要塞・町と要塞の一体型の家(石の基壇・木の軸組・反った屋根)',b=>{const w=8,d=6;blk(b,w+1,.8,d+1,0,0,K.krStone);blk(b,w,2.8,d,0,0,K.krWall,.8);
  for(let i=0;i<5;i++)b.box(.22,2.8,.22,-w/2+i*w/4,2.2,d/2+.02,K.krWood);b.box(w,.22,.22,0,3.5,d/2+.02,K.krWood);[-3,-1,1,3].forEach(x=>{b.box(1.5,1.8,.04,x,1.95,d/2+.05,0xe8e1cf);for(let i=0;i<4;i++)b.box(.04,1.8,.06,x-.6+i*.4,1.95,d/2+.08,K.krWood)});
  curvedHip(b,w,d,3.6,2.6,1.1,K.krRoof,.55)},'cult',{w:10.2,d:8.2,h:6.4},'kr'],
 ['me_court','中庭の家(中東)','宮殿と城塞・町の中の城塞の家(平屋根・胸壁・木の出窓)',b=>{const w=8,d=10;blk(b,w,6,d,0,0,K.meWall);parapet(b,w,d,6,.6,K.meWall,.3);b.box(w-.6,.08,d-.6,0,5.95,0,0xc9b48c);
  arch(b,0,0,1.3,2.4,d/2);[-2.5,2.5].forEach(x=>fwin(b,x,1.8,.5,.7,d/2,null));blk(b,2.4,1.8,.8,2,d/2+.4,K.meWood,3.2);for(let i=0;i<6;i++)b.box(.05,1.5,.06,1.0+i*.4,4.1,d/2+.82,0x4a301a);b.box(2.6,.15,1.0,2,5.05,d/2+.45,K.meWood);
  blk(b,2.2,1.6,2.2,-2.6,-2.4,K.meWall,6);b.box(2.2,.1,2.2,-2.6,7.65,-2.4,0xc9b48c)},'cult',{w:8,d:10.9,h:7.7},'me'],
 ['me_dome','丸屋根の家(中東)','中東の町の家・小さな礼拝所(丸屋根)',b=>{const w=7,d=7;blk(b,w,4.6,d,0,0,K.meWall);parapet(b,w,d,4.6,.5,K.meWall,.3);b.cyl(2.2,2.4,.8,12,0,5.0,0,K.meWall);
  for(let i=0;i<4;i++){const y0=5.4+i*.55,r0=2.2*Math.cos(i*Math.PI/8),r1=2.2*Math.cos((i+1)*Math.PI/8);b.cyl(r1,r0,.55,12,0,y0+.275,0,K.meDome)}b.cyl(.05,.05,.8,4,0,8.0,0,K.gold);arch(b,0,0,1.2,2.3,d/2);[-2.2,2.2].forEach(x=>arch(b,x,1.4,.5,1.1,d/2))},'cult',{w:7,d:7,h:8.4},'me'],
 ['in_haveli','ハヴェリ(インド)','城の中に町の家(砂岩・張り出したバルコニー・屋上の小さなあずまや)',b=>{const w=7,d=10;blk(b,w,8.4,d,0,0,K.inWall);parapet(b,w,d,8.4,.7,K.inWall,.3);[2.8,5.6].forEach(y=>b.box(w+.2,.18,.25,0,y,d/2+.1,K.inTrim));
  arch(b,0,0,1.4,2.6,d/2);[-1.8,1.8].forEach(x=>{blk(b,1.6,1.6,.9,x,d/2+.45,K.inTrim,3.4);b.box(1.2,1.0,.05,x,4.3,d/2+.92,DARK);hipR(b,1.6,.9,5.0,.4,.15,K.inTrim);arch(b,x,6.0,.6,1.3,d/2)});
  [[-2.6,-3.4],[2.6,-3.4]].forEach(([x,z])=>{[-1,1].forEach(s=>[-1,1].forEach(t=>b.box(.12,1.3,.12,x+s*.6,9.75,z+t*.6,K.inTrim)));b.cyl(.95,.95,.15,8,x,10.45,z,K.inTrim);b.cyl(.1,.85,.8,8,x,10.9,z,K.inTrim)})},'cult',{w:7.2,d:10.9,h:11.3},'in'],
 ['mea_mud','日干し煉瓦の家(砂漠)','日干し煉瓦の城塞都市の家(角の丸い土の箱・突き出た梁)',b=>{const w=7,d=9;blk(b,w,4.4,d,0,0,K.mud);blk(b,w-.3,.5,d-.3,0,0,K.mud,4.4);parapet(b,w,d,4.6,.5,K.mud,.35);
  for(let i=0;i<6;i++)b.box(.12,.12,.7,-w/2+.6+i*1.15,3.9,d/2+.2,K.woodD);b.box(1.0,2.0,.1,-1.5,1.0,d/2+.03,K.woodD);[1.0,2.6].forEach(x=>fwin(b,x,2.2,.45,.6,d/2,null));blk(b,2.6,1.8,2.6,1.8,-2.6,K.mudD,4.6)},'cult',{w:7,d:9.4,h:6.4},'mea'],
 ['mea_wind','風の塔の家(砂漠)','砂漠の町の大きな家(屋上の風を取りこむ塔)',b=>{const w=8,d=10;blk(b,w,5.2,d,0,0,K.mud);parapet(b,w,d,5.2,.6,K.mud,.35);blk(b,2.2,5.5,2.2,-2.2,-2.6,K.mudD,5.2);for(let i=0;i<4;i++)[-1,1].forEach(s=>b.box(.35,2.5,.1,-2.2-.8+i*.53,9.0,-2.6+s*1.12,DARK));
  b.box(2.4,.25,2.4,-2.2,10.85,-2.6,K.mud);arch(b,1.0,0,1.2,2.3,d/2);[-2.4].forEach(x=>fwin(b,x,2.4,.5,.7,d/2,null))},'cult',{w:8,d:10,h:11},'mea']];
// 表に足す(同じ id があれば入れ替え)
for(const r of ROWS){const i=KITDEF.findIndex(k=>k[0]===r[0]);const row=[r[0],r[1],r[2],(b,R)=>r[3](b,R),r[4]];if(i>=0)KITDEF[i]=row;else KITDEF.push(row)}
export const TOWNPARTS=ROWS.map(r=>({id:r[0],name:r[1],kind:r[4],size:r[5],culture:r[6]||null}));
export const SIZE=Object.fromEntries(ROWS.map(r=>[r[0],r[5]]));
// 城の文化 → その文化の家
export const CULT_HOUSES={jp:['jp_machiya','jp_machiya','jp_kura'],cn:['cn_house'],kr:['kr_hanok'],me:['me_court','me_court','me_dome'],in:['in_haveli'],mea:['mea_mud','mea_mud','mea_wind']};
export const CULT_NAME={jp:'日本',cn:'中国',kr:'朝鮮',me:'中東',in:'インド',mea:'砂漠(日干し煉瓦)'};
