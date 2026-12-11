// 異世界ものらしい家(12-12 追加): 今までの「壁と屋根の家」とは違う系統の、1軒まるごとの部品。
// 異世界ものの定番(キノコの家・木の上の家・浮島・水晶など)を、形・名前・デザインは他の作品から写さず、考え方だけ取り入れて作った。
// house_lib.js の部品の表(KITDEF)に足す。寸法と色はすべて私の案(仮)。原点=地面の真ん中、表=+Z、単位m。
import {KITDEF,DARK} from './house_lib.js';

const K={cap:0xc23b2f,spot:0xf4efe6,stem:0xeadfc8,wood:0x6b4a2e,woodD:0x3e2a1a,bark:0x5a4330,leaf:0x4f8a3c,leafD:0x3a6b2c,moss:0x6f9a48,
 earth:0x6c8f4a,soil:0x7a5a3a,stone:0x9d978c,stoneD:0x77726a,rock:0x8a847b,rockD:0x6c675f,crystal:0x8fd3f0,crystalD:0x5aa8d8,glowc:0xd7f2ff,
 shell:0xe9c9a6,shellD:0xc99b74,bone:0xe8e0cc,hide:0x9a7a55,thatch:0xb79c5e,water:0x4f8fbf,felt:0xe6dcc6,band:0xa8352c,band2:0x2f5d8a,
 ice:0xcfe8f5,iceD:0xa9cfe6,pumpkin:0xd9772b,pumpkinD:0xb85e1c,stalk:0x5b6b2e,roofP:0x3f3a5c,hull:0x5e4430,gold:0xc9a23a,glass:0x9ad0e8};

// ---- 形の道具 ----
const blk=(b,w,h,d,x,z,col,y=0)=>b.box(w,h,d,x,y+h/2,z,col);
// 丸屋根・球の上半分(段を重ねる)。sy=高さの倍率
function dome(b,r,y0,col,sy=1,seg=12,st=5,x=0,z=0){for(let i=0;i<st;i++){const a0=Math.PI/2*i/st,a1=Math.PI/2*(i+1)/st,r0=r*Math.cos(a0),r1=Math.max(.02,r*Math.cos(a1)),h=r*sy*(Math.sin(a1)-Math.sin(a0));b.cyl(r1,r0,h,seg,x,y0+r*sy*Math.sin(a0)+h/2,z,col)}}
// 球(上下の半分)
function ball(b,r,yc,col,sy=1,seg=12,st=4,x=0,z=0){dome(b,r,yc,col,sy,seg,st,x,z);for(let i=0;i<st;i++){const a0=Math.PI/2*i/st,a1=Math.PI/2*(i+1)/st,r0=r*Math.cos(a0),r1=Math.max(.02,r*Math.cos(a1)),h=r*sy*(Math.sin(a1)-Math.sin(a0));b.cyl(r0,r1,h,seg,x,yc-r*sy*Math.sin(a0)-h/2,z,col)}}
// 丸い戸・丸い窓(表の面に貼る)
function circ(b,x,yc,r,z,col=DARK,n=12,th=.06){const P=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n;P.push([r*Math.cos(a),r*Math.sin(a)])}b.shape(P,th,col,x,yc,z+th)}
function arch(b,x,yb,w,h,z,col=DARK){const P=[[-w/2,0],[w/2,0],[w/2,h-w/2]];for(let i=1;i<8;i++){const a=Math.PI*i/8;P.push([w/2*Math.cos(a),h-w/2+w/2*Math.sin(a)])}P.push([-w/2,h-w/2]);b.shape(P,.05,col,x,yb,z+.05)}
function gableR(b,w,d,y,rise,ov,col,wallCol){const a=w/2+ov,c=d/2+ov;b.poly([[-a,y,c],[a,y,c],[a,y+rise,0],[-a,y+rise,0]],col);b.poly([[a,y,-c],[-a,y,-c],[-a,y+rise,0],[a,y+rise,0]],col);
 if(wallCol!=null)[-1,1].forEach(s=>b.poly([[s*w/2,y,-d/2],[s*w/2,y,d/2],[s*w/2,y+rise*(d/2)/(d/2+ov),0]],wallCol))}
function hut(b,w,d,h,y,col,roof,rise=1.6){blk(b,w,h,d,0,0,col,y);gableR(b,w,d,y+h,rise,.4,roof,col);arch(b,0,y,.9,1.9,d/2);b.box(.7,.7,.05,w/2-.9,y+1.5,d/2+.03,DARK)}
// はしご(z の面に立てる)
function ladder(b,x,z,y0,y1,col){[-.25,.25].forEach(s=>b.box(.08,y1-y0,.08,x+s,(y0+y1)/2,z,col));for(let y=y0+.35;y<y1;y+=.4)b.box(.5,.06,.06,x,y,z,col)}

const ROWS=[
 ['f_mushroom','キノコの家','森の村(白い柄の家に赤い傘の屋根)',b=>{b.cyl(2.2,2.6,4.6,12,0,2.3,0,K.stem);dome(b,4.6,4.4,K.cap,.62,14,5);b.cyl(4.6,3.6,.35,14,0,4.25,0,K.stem);
  [[1.6,6.6,2.2],[-2.1,6.2,1.9],[0,7.1,-1.6],[2.6,5.9,-1.3],[-1.0,7.0,0.4],[-2.9,5.6,-1.6]].forEach(([x,y,z])=>b.box(.75,.18,.75,x,y,z,K.spot));
  arch(b,0,0,1.1,2.1,2.45);circ(b,-1.3,2.9,.38,2.3,K.glass);circ(b,1.35,3.2,.32,2.28,K.glass);b.cyl(.25,.3,1.6,6,1.8,7.6,-1,K.stoneD);[-.8,0,.8].forEach(x=>b.box(.5,.12,.4,x,.06,3.0+Math.abs(x)*.2,K.stone))},'fant',{w:9.4,d:9.4,h:8.4}],
 ['f_treehouse','木の上の家','森の村(大きな木の幹の上の小屋とはしご)',b=>{b.cyl(1.0,1.5,13,10,0,6.5,0,K.bark);[[0,1],[2.1,.6],[4.2,-.7]].forEach(([a,dy])=>b.box(5,.5,.5,Math.cos(a)*2.3,9.5+dy,Math.sin(a)*2.3,K.bark,0,-a,.35));
  b.cyl(4,4,.35,12,0,7.8,0,K.wood);for(let i=0;i<12;i++){const a=2*Math.PI*i/12;b.box(.1,1,.1,Math.cos(a)*3.9,8.45,Math.sin(a)*3.9,K.woodD)}
  hut(b,3.6,3.2,2.4,8,K.wood,K.thatch,1.5);ladder(b,1.6,1.6,0,7.9,K.woodD);ball(b,4.8,14,K.leaf,.6,12,3);ball(b,2.8,12.2,K.leafD,.6,10,3,3.2,-1.5);ball(b,2.6,13.4,K.leafD,.6,10,3,-3,1)},'fant',{w:9.6,d:9.6,h:17}],
 ['f_stump','切り株の家','森の村(巨大な切り株をくり抜いた家・根が張る)',b=>{b.cyl(4,4.6,5,14,0,2.5,0,K.bark);b.cyl(4,4,.1,14,0,5.02,0,0xb99566);for(let i=0;i<7;i++){const a=2*Math.PI*i/7+.2;b.box(3.2,.9,.9,Math.cos(a)*5,.35,Math.sin(a)*5,K.bark,0,-a,-.18)}
  arch(b,0,0,1.2,2.2,4.45);circ(b,-2.2,2.8,.4,3.95,K.glass);circ(b,2.2,3.1,.4,3.95,K.glass);dome(b,2.2,5.05,K.moss,.35,10,3,-1.2,-.8);b.cyl(.3,.35,2.2,6,1.6,6.1,-1.4,K.stoneD);b.box(1.6,.2,.6,0,2.4,4.7,K.woodD)},'fant',{w:12,d:12,h:7.2}],
 ['f_burrow','土に埋もれた家','丘の村(草の丘に丸い戸と丸い窓)',b=>{dome(b,6,0,K.earth,.5,16,5);blk(b,7,2.7,.6,0,4.9,K.stone);b.box(7.4,.25,.9,0,2.8,4.9,K.stoneD);circ(b,0,1.35,1.1,5.22,0x2f5a3a,16,.08);circ(b,0,1.35,.12,5.3,K.gold,8,.08);
  circ(b,-2.3,1.6,.55,5.22,K.glass,12);circ(b,2.3,1.6,.55,5.22,K.glass,12);b.cyl(.25,.3,1.6,6,-1.8,3.4,-1,K.stoneD);[-1,1].forEach(s=>b.box(.4,.5,.4,s*3.6,.25,5.6,K.leafD))},'fant',{w:12,d:12,h:3.4}],
 ['f_rockcut','岩をくり抜いた家','岩山の村(岩の面に彫った柱と戸)',b=>{blk(b,10,9,7,0,-.5,K.rock);blk(b,6,3,5,2.5,-1,K.rockD,9);blk(b,4,2,4,-3,0,K.rockD,9);b.box(10.6,1.2,7.6,0,.6,-.5,K.rockD);
  blk(b,7,5.5,.3,0,3.1,K.stone);[-3,-1,1,3].forEach(x=>b.cyl(.28,.3,4.8,8,x,3.3,3.35,K.stone));gableR(b,7.4,.6,5.5,1.2,.1,K.stone,null);arch(b,0,0,1.4,3.0,3.25);[-2,2].forEach(x=>b.box(.8,1.2,.05,x,2.4,3.3,DARK));
  [0,1,2].forEach(i=>b.box(3-i*.4,.2,.5,0,.1+i*.2,4.3-i*.4,K.stoneD))},'fant',{w:10.6,d:8.4,h:12}],
 ['f_floating','浮島の家','空の村(浮かぶ岩の上の小屋。岩の下はとがる)',b=>{const y=7;b.cyl(4.4,.3,6,10,0,y-3,0,K.rock);b.cyl(4.6,4.4,.6,10,0,y+.3,0,K.earth);b.cyl(2.2,.4,2.6,8,2,y-4.6,1,K.rockD);
  hut(b,4,3.4,2.6,y+.6,0xe8dfcc,0x8a3c2c,1.6);ball(b,1.3,y+1.6,K.leaf,.8,8,3,-2.8,-1.6);[0,2,4].forEach(i=>{const a=i;b.box(.12,.12,1.6,Math.cos(a)*4.4,y+.4,Math.sin(a)*4.4,K.gold,0,-a,0)})},'fant',{w:9.2,d:9.2,h:12.6}],
 ['f_crystal','水晶の家','魔法の町(光る水晶の柱の束を住まいにする)',b=>{b.cyl(3.6,4,.6,6,0,.3,0,K.stoneD);
  [[0,0,1.8,10],[2.2,1,1,6],[-2.3,.6,1.1,7],[.8,-2.2,1,5.5],[-1.2,-2,.9,6.5],[2.6,-1.4,.7,4]].forEach(([x,z,r,h],i)=>{b.cyl(r,r,h,6,x,.6+h/2,z,i%2?K.crystal:K.crystalD);b.cyl(.05,r,r*1.4,6,x,.6+h+r*.7,z,i%2?K.crystal:K.crystalD)});
  arch(b,0,.6,1.0,2.0,1.8,0x1e3550);b.box(1.6,.2,.5,0,.7,2.3,K.glowc)},'fant',{w:8,d:8,h:13.4}],
 ['f_shell','巻き貝の家','水辺の村(大きな巻き貝の殻を家にする)',b=>{for(let i=0;i<7;i++){const r=3.6*Math.pow(.8,i),y=i*1.15,ox=Math.cos(i*1.1)*.5,oz=Math.sin(i*1.1)*.5;b.cyl(r*.82,r,1.25,14,ox,y+.62,oz,i%2?K.shell:K.shellD)}
  b.cyl(.06,.5,.9,10,Math.cos(7.7)*.5,8.5,Math.sin(7.7)*.5,K.shellD);arch(b,0,0,1.3,2.3,3.35,0x4a2e22);b.box(1.9,.25,.25,0,2.4,3.5,K.shellD);circ(b,1.7,2.6,.35,3.1,K.glass);circ(b,-1.6,2.4,.32,3.15,K.glass)},'fant',{w:7.4,d:7.4,h:9}],
 ['f_bone','獣の骨の家','荒れ地の村(大きな獣の肋骨に皮を張り、頭の骨が入口)',b=>{const L=9;for(let i=0;i<6;i++){const z=-L/2+i*L/5;[-1,1].forEach(s=>{b.box(.32,3,.32,s*2.4,1.5,z,K.bone,0,0,-s*.2);b.box(.3,2.4,.3,s*1.3,3.7,z,K.bone,0,0,-s*.75)})}
  b.poly([[-2.7,.3,-L/2],[-2.7,.3,L/2],[-1.0,4.4,L/2],[-1.0,4.4,-L/2]],K.hide);b.poly([[2.7,.3,L/2],[2.7,.3,-L/2],[1.0,4.4,-L/2],[1.0,4.4,L/2]],K.hide);b.poly([[-1.05,4.35,-L/2],[-1.05,4.35,L/2],[1.05,4.35,L/2],[1.05,4.35,-L/2]],K.hide);
  b.box(4,3.2,2.6,0,1.9,L/2+1.1,K.bone);b.box(3.4,1.2,2.4,0,.6,L/2+2.0,K.bone);[-1,1].forEach(s=>{b.box(.9,.7,.1,s*.95,2.6,L/2+2.42,DARK);b.box(.3,2.4,.3,s*1.5,.9,L/2+2.8,K.bone,.5,0,s*.3)});arch(b,0,0,1.2,1.7,L/2+2.4,DARK)},'fant',{w:6,d:13,h:5}],
 ['f_stilt','水上の高床の家','湖と川の村(杭の上の家・はしご・茅葺き)',b=>{for(const x of[-2.2,0,2.2])for(const z of[-1.8,0,1.8])b.box(.22,2.8,.22,x,1.4,z,K.woodD);b.box(6,.3,5,0,2.85,0,K.wood);b.box(6,.3,1.6,0,2.85,3.2,K.wood);
  blk(b,4.6,2.4,3.8,0,-.3,0xb38e5e,3);(function(){const y=5.4,a=3.0,c=2.6;b.poly([[-a,y,c],[a,y,c],[1.2,y+2.2,0],[-1.2,y+2.2,0]],K.thatch);b.poly([[a,y,-c-.6],[-a,y,-c-.6],[-1.2,y+2.2,0],[1.2,y+2.2,0]],K.thatch);b.poly([[-a,y,-c-.6],[-a,y,c],[-1.2,y+2.2,0]],K.thatch);b.poly([[a,y,c],[a,y,-c-.6],[1.2,y+2.2,0]],K.thatch)})();
  arch(b,0,3,.9,1.8,1.6);ladder(b,2.2,4.0,0,2.9,K.woodD);b.box(.3,.2,2.4,-2.5,.15,4.2,K.hull)},'fant',{w:6.4,d:8.6,h:7.7}],
 ['f_boat','逆さ舟の家','海辺の村(古い船を逆さにして屋根にする)',b=>{const L=10,W=4.6;blk(b,W-.4,1.6,L-1,0,0,K.stone);const n=8;for(let i=0;i<n;i++){const z0=-L/2+i*L/n,z1=z0+L/n,w0=W/2*Math.sin(Math.PI*(i)/n)+.3,w1=W/2*Math.sin(Math.PI*(i+1)/n)+.3,h0=1.6+1.8*Math.sin(Math.PI*i/n)*.6+1.2,h1=1.6+1.8*Math.sin(Math.PI*(i+1)/n)*.6+1.2;
   [-1,1].forEach(s=>b.poly([[s*w0,1.5,z0],[s*w1,1.5,z1],[0,h1,z1],[0,h0,z0]],K.hull))}b.box(.25,.25,L,0,3.5,0,K.woodD);arch(b,0,0,1.0,1.9,(L-1)/2,K.woodD);b.box(.8,.6,.05,1.4,1.1,(L-1)/2+.03,DARK);b.cyl(.2,.25,1.4,6,-1,3.4,-2,K.stoneD)},'fant',{w:5.4,d:10.4,h:4.2}],
 ['f_yurt','天幕の家','草原の村(丸い壁にとんがり屋根・色の帯)',b=>{b.cyl(3.2,3.2,2.2,14,0,1.1,0,K.felt);b.cyl(3.21,3.21,.3,14,0,1.6,0,K.band);b.cyl(.4,3.5,1.6,14,0,3.0,0,K.felt);b.cyl(.42,3.52,.2,14,0,2.3,0,K.band2);b.cyl(.35,.45,.3,8,0,3.95,0,K.woodD);
  b.box(1.1,1.8,.1,0,.9,3.2,K.band);b.box(1.3,.12,.15,0,1.85,3.22,K.gold)},'fant',{w:7,d:7,h:4.1}],
 ['f_crooked','曲がった魔女の塔','魔法の町のはずれ(階ごとにねじれて傾く細い塔ととんがり帽子の屋根)',b=>{let x=0,z=0,y=0,a=0;for(let i=0;i<5;i++){const w=3.2-i*.25;b.box(w,2.4,w,x,y+1.2,z,i%2?0x7d6f8f:0x8a7c9a,0,a,0);if(i>0)b.box(.5,.6,.05,x+Math.sin(a)*(w/2+.02),y+1.3,z+Math.cos(a)*(w/2+.02),0xe8c870,0,a,0);y+=2.4;x+=.22;z-=.12;a+=.18}
  b.cyl(2.2,2.2,.2,10,x,y+.1,z,K.roofP);for(let i=0;i<4;i++)b.cyl(1.7-i*.4,2.0-i*.4,1.3,10,x+i*.35,y+.2+i*1.3+.65,z-i*.15,K.roofP);arch(b,0,0,1.0,1.9,1.62)},'fant',{w:4.4,d:4.4,h:17.8}],
 ['f_ice','氷の館','雪の村(氷の塊を積んだ丸屋根とトンネルの入口)',b=>{dome(b,4,0,K.ice,.75,14,5);for(let i=1;i<5;i++)b.cyl(4*Math.cos(Math.PI/2*i/5)+.02,4*Math.cos(Math.PI/2*i/5)+.02,.06,14,0,4*.75*Math.sin(Math.PI/2*i/5),0,K.iceD);
  blk(b,2.2,1.9,2.4,0,4.4,K.ice);dome(b,1.1,1.9,K.ice,.4,8,2,0,4.4);arch(b,0,0,1.0,1.6,5.6,0x2a3a50);b.cyl(.06,.06,1.2,4,1.2,3.4,0,K.iceD)},'fant',{w:8,d:11,h:3.4}],
 ['f_pumpkin','かぼちゃの家','収穫の村(大きなかぼちゃをくり抜いた家・茎の煙突)',b=>{for(let k=0;k<8;k++){const a=2*Math.PI*k/8;ball(b,2.3,2.6,k%2?K.pumpkin:K.pumpkinD,.95,8,3,Math.cos(a)*1.6,Math.sin(a)*1.6)}ball(b,2.6,2.6,K.pumpkin,.95,12,4);
  b.cyl(.35,.5,1.4,6,0,5.6,0,K.stalk);b.box(2,.1,1,1.1,5.2,.3,K.leaf,0,.4,.2);arch(b,0,0,1.0,1.8,3.75,0x3b2412);circ(b,-1.5,2.8,.38,3.45,0xf3d48a);circ(b,1.5,2.8,.38,3.45,0xf3d48a)},'fant',{w:8.4,d:8.4,h:6.4}]];
for(const r of ROWS){const i=KITDEF.findIndex(k=>k[0]===r[0]);const row=[r[0],r[1],r[2],(b,R)=>r[3](b,R),r[4]];if(i>=0)KITDEF[i]=row;else KITDEF.push(row)}
export const FPARTS=ROWS.map(r=>({id:r[0],name:r[1],size:r[5]}));
export const FSIZE=Object.fromEntries(ROWS.map(r=>[r[0],r[5]]));
