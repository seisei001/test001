// 旗の部品と意匠の文法(12-17 ユーザー指示: 世界地図の一番上の層に置く各国の旗の3D。
// 文化圏ごとに基本の意匠があり、ランダムに様々な旗を作る。旗が必要な時にクラスを作って表す。
// コンストラクタは一瞬で、重い計算はしない)。
//
// ハブの概念との合わせ方(items.json / CLAUDE.md):
// - 六つの層の1つ目「世界」の層。世界地図は絵を下から上へ塗り重ねるが、街・城・特殊な地形は
//   絵に塗らずポリゴンの部品で置く(11-24)。旗も同じで、絵に塗らず部品として一番上に置く。
// - 部品の寄せ集め・形は骨組み、飾りは絵(g-polymethod)だが、旗の意匠そのものは平たい図形なので、
//   分け方(縞・十字・三角…)と紋章は形で作り、色は材料キーの差し替え(mat)で変える。
//   理由: 作業台の絵の貼り方は世界座標÷タイル寸法(house_build.js)なので、絵の紋章は
//   地図のどこに置くかでずれてしまう。形なら置き場所によらず正しく出る。絵も要らない。
// - 既存の国の旗をそのまま写さず、文化圏の意匠のパターン(分け方・紋章・色の組・竿頭)を模倣する。
//   旧項目 n-flag「国の見分けは紋章と旗の組み合わせ規則で出す案」(過去の棚)の続きに当たる。
// - 原点は竿の根元(地面の中心)。地図では国の中心の点に竿が立つ。布は +X へなびき、表は +Z。
//   家の部品の「原点=地面の真ん中」とは違い、旗は竿の位置が意味を持つので、そこを原点にした。
// - 格子: 竿の高さ4.2m、布2.4×1.6m。世界層では記号として読める大きさの目安。
//
// 使い方:
//   import {Flag} from './flag_parts.js';
//   const f=new Flag('jp', 42);        // 文化コードと種。同じ種なら同じ旗
//   f.placements();                    // 置いた部品の並び [{key,x,y,z,ry,mat}] (collect/checkHouse にそのまま渡せる)
//   f.recipe();                        // 組み合わせ表(JSON) の形
//   f.describe();                      // 「白地に赤い丸・竿頭は球」のような説明文
// コンストラクタは表から引くだけで、形は作らない(形は部品の表に一度だけ登録してある)。
// 実測の時間は verify_flag.mjs で測る。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {MATERIALS,CULTURES} from './parts_common.js';

// ---- 旗の色の材料キー(絵は貼らない。布の色そのもの) ----
// 共通の表 parts_common.js は統合の担当の持ち分なので、装飾部品(town_kit3.js)と同じく
// ここで足し、正式には共通の表へ移す依頼とする。
const FLAG_COLS={
 flag_red:['旗の赤',0xb03030],flag_crimson:['旗の深紅',0x7e1f2e],flag_white:['旗の白',0xf4f0e6],
 flag_black:['旗の黒',0x24221f],flag_gold:['旗の金',0xd9a441],flag_yellow:['旗の黄',0xe8c832],
 flag_blue:['旗の青',0x2a4a8a],flag_sky:['旗の空色',0x7ab0d8],flag_navy:['旗の紺',0x1e2e52],
 flag_green:['旗の緑',0x2a6a3a],flag_teal:['旗の青緑',0x1f7a72],flag_purple:['旗の紫',0x5e3a7a],
 flag_orange:['旗の橙',0xd86a20],flag_brown:['旗の茶',0x6e4a2a],flag_silver:['旗の銀',0xc8ccd2],
 flag_sand:['旗の砂色',0xd8bc84],flag_maroon:['旗のえんじ',0x6a2430],flag_pink:['旗の桃',0xe0a0b0]};
for(const k in FLAG_COLS)if(!MATERIALS[k])MATERIALS[k]={n:FLAG_COLS[k][0],tex:null,col:FLAG_COLS[k][1],tile:1};
// 布の分け方の仮のキー。置く時に mat で旗の色へ差し替える(組み合わせ表の mat の仕組み)
for(const [k,n] of [['cloth_a','布の地色'],['cloth_b','布の第二色'],['cloth_c','布の第三色'],['cloth_charge','紋章の色']])
 if(!MATERIALS[k])MATERIALS[k]={n,tex:null,col:0xcccccc,tile:1};

// ---- 布の形 ----
// 波打つ布。横12×縦6の格子で、竿から離れるほど波が大きくなる。分け方は格子の中心で決める。
// 横三角の模様を出さない作り(12-17 ユーザー指摘): 布の各区画(四角形)が平面になるよう、
// 奥行き z の縦方向の傾きを布の高さに比例させる。区画を斜めに割った2つの三角形が同じ面に
// なるので、面ごとの陰影で小さい横向き三角形の模様が布全面に出ることがない。
const FW=2.4,FH=1.6,FTOP=3.9,TILT=.1; // TILT=布の面の縦の傾き(zの変化÷高さ)
function cloth(B,shape,div){
 const NX=12,NY=6; // 格子は粗くして軽く(分け方の境界は保てる粗さ)
 const P=(i,j)=>{const u=i/NX,v=j/NY; // u=竿から先へ, v=上から下へ
  let x=u*FW;
  // 先へ行くほど布の高さを細くする(旗らしく)
  let h=FH*(1-.17*u);
  if(shape==='pennant')h=FH*(1-u*.92);
  if(shape==='swallow'&&u>.72){const t=(u-.72)/.28;h=FH*(1-.17*u)*(1-t*.55)}
  const y=FTOP-FH/2+(v-.5)*h-.1*u*u;
  const z=Math.sin(u*5.6)*.15*u+(v-.5)*h*TILT;
  return[x,y,z]};
 for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){
  const u=(i+.5)/NX,v=(j+.5)/NY,k=divKey(div,u,v);
  B.push(k,P(i,j),P(i,j+1),P(i+1,j+1));B.push(k,P(i,j),P(i+1,j+1),P(i+1,j))}}
// 分け方: (u,v) の位置の色キー。a=地 b=第二色 c=第三色
function divKey(div,u,v){
 switch(div){
  case 'solid':return 'cloth_a';
  case 'h2':return v<.5?'cloth_a':'cloth_b';
  case 'h3':return v<1/3?'cloth_a':v<2/3?'cloth_b':'cloth_c';
  case 'v2':return u<.5?'cloth_a':'cloth_b';
  case 'v3':return u<1/3?'cloth_a':u<2/3?'cloth_b':'cloth_c';
  case 'cross':return (Math.abs(u-.5)<.09||Math.abs(v-.5)<.14)?'cloth_b':'cloth_a';
  case 'nordic':return (Math.abs(u-.32)<.08||Math.abs(v-.5)<.13)?'cloth_b':'cloth_a';
  case 'saltire':return Math.abs(v-(u*2/3))<.11||Math.abs(v-(1-u*2/3))<.11?'cloth_b':'cloth_a';
  case 'canton':return (u<.42&&v<.5)?'cloth_b':'cloth_a';
  case 'diag':return v>u*.85+.08?'cloth_b':'cloth_a';
  case 'triangle':return u<.34*(1-Math.abs(v-.5)*2)?'cloth_b':'cloth_a';
  case 'border':return (u<.1||u>.92||v<.13||v>.87)?'cloth_b':'cloth_a';
  case 'quarter':return (u<.5)===(v<.5)?'cloth_a':'cloth_b';
  case 'h5':return ['cloth_a','cloth_b','cloth_c','cloth_b','cloth_a'][Math.min(4,Math.floor(v*5))];
  case 'v5':return ['cloth_a','cloth_b','cloth_c','cloth_b','cloth_a'][Math.min(4,Math.floor(u*5))];
  default:return 'cloth_a'}}
const DIVS={solid:'単色',h2:'横二色',h3:'横三色',v2:'縦二色',v3:'縦三色',cross:'十字',nordic:'北欧十字',
 saltire:'斜め十字',canton:'隅の区画',diag:'斜め分け',triangle:'竿側の三角',border:'縁取り',quarter:'四分割',h5:'横五縞',v5:'縦五縞'};
for(const d in DIVS)part('fg_cloth_'+d,'旗の布・'+DIVS[d],'波打つ布(2.4×1.6m)。色は mat で差し替える','旗の分け方',B=>cloth(B,'rect',d));
// 形の違いは、よく使う分け方だけ用意する(部品を増やしすぎない)
for(const d of ['solid','h2','h3','h5','triangle','border'])
 part('fg_swallow_'+d,'燕尾の旗の布・'+DIVS[d],'先が二つに割れた布','燕尾旗',B=>cloth(B,'swallow',d));
for(const d of ['solid','h2','triangle'])
 part('fg_pennant_'+d,'三角の小旗・'+DIVS[d],'先へ細る三角の布','三角旗',B=>cloth(B,'pennant',d));
// 縦の旗(のぼり・垂れ幕): 横棒から垂らす。原点は竿の根元、布は竿の右に垂れる
function vertical(B,div){const NX=3,NY=8,W=.95,H=2.7,TOP=3.75;
 const P=(i,j)=>{const u=i/NX,v=j/NY;return[.12+u*W,TOP-v*H,Math.sin(v*4.2)*.07*v+(u-.5)*W*TILT]}; // 区画が平面=横三角の陰影が出ない
 for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){const k=divKey(div,(i+.5)/NX,(j+.5)/NY);
  B.push(k,P(i,j),P(i,j+1),P(i+1,j+1));B.push(k,P(i,j),P(i+1,j+1),P(i+1,j))}}
for(const d of ['solid','border','h3','h5'])
 part('fg_vertical_'+d,'縦の旗・'+DIVS[d],'横棒から垂らす縦長の布','のぼり・垂れ幕',B=>vertical(B,d));
// 吹き流し: 長く細く、先が二つに割れて鋭い(絵の検証で格好良さの要素だった形)
function streamer(B,div){const NX=14,NY=4,W=3.4,H=1.05;
 const P=(i,j)=>{const u=i/NX,v=j/NY;
  let h=H*(1-u*.72);
  if(u>.78)h+=(u-.78)*1.1; // 先の割れ(上下へ広がる)
  const y=FTOP-.35+(v-.5)*h-.22*u*u;
  return[u*W,y,Math.sin(u*7)*.17*u+(v-.5)*h*TILT]}; // 区画が平面=横三角の陰影が出ない
 for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){const k=divKey(div,(i+.5)/NX,(j+.5)/NY);
  B.push(k,P(i,j),P(i,j+1),P(i+1,j+1));B.push(k,P(i,j),P(i+1,j+1),P(i+1,j))}}
for(const d of ['solid','diag','h2'])
 part('fg_streamer_'+d,'吹き流し・'+DIVS[d],'長く細い鋭い布(3.4m)','吹き流し',B=>streamer(B,d));
part('fg_fringe','旗の房飾り','縦の旗の下の金の房','旗の副要素',B=>{
 for(let i=0;i<9;i++){const x=.16+i*.1;plate(B,'brass',[[x,1.08],[x+.05,1.08],[x+.025,.82]],[0,0,0],X,Y)}});

// ---- 竿と竿頭 ----
const POLE_H=4.2;
function poleBase(B){rod(B,'timber',[0,0,0],[0,POLE_H,0],.17,.17);
 ring(B,'rubble',.42,.3,0,.28,8,{cap:true}); // 根元の石
 box(B,'brass',.2,.09,.2,0,FTOP+.02,0,0,'')} // 布の上端の留め金
const FINIALS={
 spear:['槍の穂先',B=>{plate(B,'brass',[[0,.62],[.13,.18],[.05,0],[-.05,0],[-.13,.18]],[0,POLE_H,0],X,Y)}],
 ball:['球',B=>{ring(B,'brass',.02,.17,POLE_H,POLE_H+.17,8,{});ring(B,'brass',.17,.02,POLE_H+.17,POLE_H+.34,8,{cap:true})}],
 cross:['十字',B=>{box(B,'brass',.07,.55,.07,0,POLE_H,0,0,'');box(B,'brass',.34,.07,.07,0,POLE_H+.3,0,0,'')}],
 crescent:['三日月',B=>{const P=[];for(let i=0;i<=10;i++){const a=Math.PI*(.75+1.5*i/10);P.push([.3*Math.cos(a),.3+.3*Math.sin(a)])}
   for(let i=10;i>=0;i--){const a=Math.PI*(.75+1.5*i/10);P.push([.13+.24*Math.cos(a),.3+.24*Math.sin(a)])}
   plate(B,'brass',P,[0,POLE_H+.05,0],X,Y)}],
 flame:['炎',B=>{plate(B,'brass',[[0,.68],[.16,.3],[.1,.05],[.2,-.02],[0,.14],[-.2,-.02],[-.1,.05],[-.16,.3]],[0,POLE_H,0],X,Y)}],
 tuft:['馬の尾の房',B=>{ring(B,'dark',.3,.1,POLE_H-.55,POLE_H+.1,9,{});ring(B,'brass',.13,.13,POLE_H+.08,POLE_H+.2,8,{cap:true})}],
 disc:['円盤',B=>{const P=[];for(let i=0;i<12;i++){const a=i/12*Math.PI*2;P.push([.3*Math.cos(a),.3+.3*Math.sin(a)])}
   plate(B,'brass',P,[0,POLE_H,0],X,Y)}],
 trident:['三つ叉',B=>{[-.18,0,.18].forEach((x,i)=>{rod(B,'brass',[x,POLE_H,0],[x,POLE_H+(i===1?.62:.48),0],.05,.05);
   plate(B,'brass',[[0,.2],[.07,0],[-.07,0]],[x,POLE_H+(i===1?.62:.48),0],X,Y)});
   box(B,'brass',.44,.06,.06,0,POLE_H+.02,0,0,'')}],
 fleur:['百合',B=>{plate(B,'brass',[[0,.66],[.1,.34],[.3,.44],[.2,.14],[.34,.1],[.12,-.02],[-.12,-.02],[-.34,.1],[-.2,.14],[-.3,.44],[-.1,.34]],[0,POLE_H,0],X,Y)}],
 ring:['輪',B=>{const P=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2;P.push([.3*Math.cos(a),.3+.3*Math.sin(a)])}
   const Q=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2;Q.push([.19*Math.cos(a),.3+.19*Math.sin(a)])}
   for(let i=0;i<14;i++){B.two('brass',[P[i][0],POLE_H+P[i][1],0],[P[(i+1)%14][0],POLE_H+P[(i+1)%14][1],0],[Q[(i+1)%14][0],POLE_H+Q[(i+1)%14][1],0]),
    B.two('brass',[P[i][0],POLE_H+P[i][1],0],[Q[(i+1)%14][0],POLE_H+Q[(i+1)%14][1],0],[Q[i][0],POLE_H+Q[i][1],0])}}]};
part('fg_crossbar','旗の横棒','縦の旗を吊る横棒(竿の上部)','のぼりの横棒',B=>{
 rod(B,'timber',[-.05,3.82,0],[1.25,3.82,0],.07,.07);box(B,'brass',.09,.09,.09,1.25,3.78,0,0,'')});
for(const f in FINIALS)part('fg_pole_'+f,'旗竿・'+FINIALS[f][0],'竿(4.2m)と竿頭・根元の石','旗竿の竿頭',B=>{poleBase(B);FINIALS[f][1](B)});

// ---- 紋章(平たい図形。原点=中心、大きさ約0.9m、色は mat で差し替える) ----
const poly=(B,pts,k='cloth_charge')=>plate(B,k,pts,[0,0,0],X,Y);
const discPts=(r,n=14,cx=0,cy=0)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return[cx+r*Math.cos(a),cy+r*Math.sin(a)]});
const starPts=(r,n,inner=.45)=>Array.from({length:n*2},(_,i)=>{const a=Math.PI/2+i*Math.PI/n,rr=i%2?r*inner:r;return[rr*Math.cos(a),rr*Math.sin(a)]});
const CHARGES={
 sun:['太陽',B=>poly(B,starPts(.46,12,.62))],
 moon:['三日月',B=>{const P=[];for(let i=0;i<=12;i++){const a=Math.PI*(.72+1.56*i/12);P.push([.44*Math.cos(a),.44*Math.sin(a)])}
   for(let i=12;i>=0;i--){const a=Math.PI*(.72+1.56*i/12);P.push([.2+.36*Math.cos(a),.36*Math.sin(a)])}poly(B,P)}],
 star:['星',B=>poly(B,starPts(.46,5))],
 star8:['八芒星',B=>poly(B,starPts(.46,8,.55))],
 cross:['十字',B=>poly(B,[[-.14,.46],[.14,.46],[.14,.14],[.42,.14],[.42,-.14],[.14,-.14],[.14,-.46],[-.14,-.46],[-.14,-.14],[-.42,-.14],[-.42,.14],[-.14,.14]])],
 diamond:['菱形',B=>poly(B,[[0,.48],[.36,0],[0,-.48],[-.36,0]])],
 disc:['丸',B=>poly(B,discPts(.42))],
 taegeuk:['太極',B=>{const A=[],C=[];for(let i=0;i<=12;i++){const a=Math.PI*i/12;A.push([.42*Math.cos(a),.42*Math.sin(a)])}
   for(let i=0;i<=12;i++){const a=Math.PI*i/12;A.push([-.21+.21*Math.cos(a),-.21*Math.sin(a)])}
   for(let i=0;i<=12;i++){const a=Math.PI+Math.PI*i/12;C.push([.42*Math.cos(a),.42*Math.sin(a)])}
   for(let i=0;i<=12;i++){const a=Math.PI*i/12;C.push([.21-.21*Math.cos(a),.21*Math.sin(a)])}
   poly(B,A);poly(B,C,'cloth_b')}],
 tree:['木',B=>{poly(B,[[-.06,-.46],[.06,-.46],[.05,-.1],[.3,-.1],[.12,.08],[.34,.08],[0,.48],[-.34,.08],[-.12,.08],[-.3,-.1],[-.05,-.1]])}],
 mountain:['山',B=>poly(B,[[-.48,-.34],[-.16,.3],[0,.08],[.18,.42],[.48,-.34]])],
 wave:['波',B=>{for(let r=0;r<3;r++){const P=[];for(let i=0;i<=8;i++){const x=-.46+.92*i/8;P.push([x,.24-r*.24+.09*Math.sin(i/8*Math.PI*3)])}
   for(let i=8;i>=0;i--){const x=-.46+.92*i/8;P.push([x,.13-r*.24+.09*Math.sin(i/8*Math.PI*3)])}poly(B,P)}}],
 bird:['鳥',B=>poly(B,[[.5,.18],[.34,.2],[.44,.02],[.3,.02],[.4,-.16],[.24,-.12],[.3,-.34],[.14,-.2],[.12,-.46],[.02,-.28],[-.08,-.46],[-.1,-.2],[-.3,-.34],[-.24,-.12],[-.4,-.16],[-.3,.02],[-.44,.02],[-.34,.2],[-.5,.18],[-.36,.34],[-.18,.3],[-.06,.48],[.06,.48],[.18,.3],[.36,.34]])],
 beast:['獣',B=>poly(B,[[.34,.5],[.46,.42],[.36,.3],[.48,.22],[.3,.16],[.36,-.02],[.2,-.06],[.26,-.3],[.12,-.24],[.08,-.48],[-.06,-.4],[-.14,-.48],[-.2,-.26],[-.38,-.34],[-.3,-.12],[-.46,-.14],[-.34,.04],[-.44,.16],[-.26,.18],[-.3,.38],[-.14,.3],[-.08,.48],[.04,.34],[.12,.5],[.2,.36]])],
 dragon:['竜',B=>{const P=[];for(let i=0;i<=14;i++){const t=i/14,x=-.48+.96*t,y=.38*Math.sin(t*Math.PI*1.7-.4)+.12*(1-t);P.push([x,y+.11*(1-t*.5)])}
   P.push([.52,.34],[.4,.16],[.5,.02],[.34,-.02]);
   for(let i=14;i>=0;i--){const t=i/14,x=-.48+.96*t,y=.38*Math.sin(t*Math.PI*1.7-.4)+.12*(1-t);P.push([x,y-.11*(1-t*.5)])}
   poly(B,P);poly(B,[[.3,.34],[.44,.5],[.46,.3],[.34,.22]]);poly(B,[[-.48,.02],[-.6,-.14],[-.4,-.16]])}],
 ship:['船',B=>{poly(B,[[-.48,-.18],[.48,-.18],[.34,-.42],[-.34,-.42]]);
   poly(B,[[.02,-.12],[.02,.44],[.34,-.12]]);poly(B,[[-.06,-.12],[-.06,.34],[-.3,-.12]])}],
 sword:['剣',B=>poly(B,[[0,.5],[.07,.34],[.07,-.06],[.3,-.06],[.3,-.16],[.06,-.16],[.06,-.34],[.12,-.44],[-.12,-.44],[-.06,-.34],[-.06,-.16],[-.3,-.16],[-.3,-.06],[-.07,-.06],[-.07,.34]])],
 flower:['花',B=>{for(let i=0;i<5;i++){const a=Math.PI/2+i*Math.PI*2/5;poly(B,discPts(.2,6,.26*Math.cos(a),.26*Math.sin(a)))}poly(B,discPts(.14,8),'cloth_b')}],
 knot:['結び目',B=>{const s=.3,w=.09;[[0,s],[s,0],[0,-s],[-s,0]].forEach(([x,y])=>box(B,'cloth_charge',w*2.4,w*2.4,.02,x,y,0,Math.PI/4,''));
   box(B,'cloth_charge',s*2,w,.02,0,s,0,0,'');box(B,'cloth_charge',s*2,w,.02,0,-s,0,0,'');
   box(B,'cloth_charge',w,s*2,.02,-s,0,0,0,'');box(B,'cloth_charge',w,s*2,.02,s,0,0,0,'');poly(B,starPts(.16,4,.4))}],
 flame:['炎',B=>poly(B,[[0,.5],[.2,.14],[.34,.24],[.26,-.2],[.1,-.44],[-.1,-.44],[-.26,-.2],[-.34,.24],[-.2,.14]])],
 koru:['渦巻き',B=>{const P=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI*3.4,r=.46*(1-i/24*.78);P.push([r*Math.cos(a),r*Math.sin(a)])}
   for(let i=24;i>=0;i--){const a=i/24*Math.PI*3.4,r=.46*(1-i/24*.78)-.11;P.push([r*Math.cos(a),r*Math.sin(a)])}poly(B,P)}],
 wheel:['輪',B=>{const P=discPts(.44,16),Q=discPts(.34,16);
   for(let i=0;i<16;i++){B.two('cloth_charge',[P[i][0],P[i][1],0],[P[(i+1)%16][0],P[(i+1)%16][1],0],[Q[(i+1)%16][0],Q[(i+1)%16][1],0]);
    B.two('cloth_charge',[P[i][0],P[i][1],0],[Q[(i+1)%16][0],Q[(i+1)%16][1],0],[Q[i][0],Q[i][1],0])}
   for(let i=0;i<8;i++){const a=i/8*Math.PI*2,px=-Math.sin(a)*.025,py=Math.cos(a)*.025;
    poly(B,[[px,py],[.34*Math.cos(a)+px,.34*Math.sin(a)+py],[.34*Math.cos(a)-px,.34*Math.sin(a)-py],[-px,-py]])}
   poly(B,discPts(.1,10))}]};
// 紋章は大きく(布の高さの約7割)、縁取り(フィンブリエーション)つきの版も用意する(12-17 改善)。
// 形を作り直さず、元の紋章の三角形を集めて拡大する。縁取りは一回り大きい同じ形を cloth_c で後ろに置く。
function chargeScaled(fn,s,rimS,rot=0){return B=>{
 const cap={g:{},push(k,a,b,c){(this.g[k]||(this.g[k]=[])).push(...a,...b,...c)},
  two(k,a,b,c){this.push(k,a,b,c);this.push(k,a,c,b)}};
 fn(cap);
 const cs=Math.cos(rot),sn=Math.sin(rot),R=(x,y,z)=>[(x*cs-y*sn),x*sn+y*cs,z];
 const emit=(sc,z,remap)=>{for(const k in cap.g){const a=cap.g[k];
  for(let i=0;i<a.length;i+=9)B.push(remap?remap(k):k,
   R(a[i]*sc,a[i+1]*sc,a[i+2]*sc+z),R(a[i+3]*sc,a[i+4]*sc,a[i+5]*sc+z),R(a[i+6]*sc,a[i+7]*sc,a[i+8]*sc+z))}};
 if(rimS)emit(rimS,-.016,()=>'cloth_c');
 emit(s,0,null)}}
const SMALL_OK=['star','sun','moon','disc','diamond','cross','flower','tree','bird','ship','star8','flame'];
for(const c in CHARGES){
 part('fg_charge_'+c,'紋章・'+CHARGES[c][0],'布に付ける平たい紋章(約1.15m)','旗の紋章',chargeScaled(CHARGES[c][1],1.25,0));
 part('fg_charge_'+c+'_rim','紋章・'+CHARGES[c][0]+'(縁取り)','縁取りつきの紋章。縁の色は cloth_c で差し替える','旗の紋章',chargeScaled(CHARGES[c][1],1.25,1.42));
 part('fg_charge_'+c+'_hero','大紋章・'+CHARGES[c][0],'布いっぱいの単色シルエット紋章(約1.45m)','旗の紋章',chargeScaled(CHARGES[c][1],1.55,0));
 part('fg_charge_'+c+'_diag','斜めの大紋章・'+CHARGES[c][0],'斜めに走る単色シルエット紋章','旗の紋章',chargeScaled(CHARGES[c][1],1.45,0,-.3));
 if(SMALL_OK.includes(c)){
  part('fg_charge_'+c+'_s','小さい紋章・'+CHARGES[c][0],'隅の区画や双子用(約0.55m)','旗の紋章',chargeScaled(CHARGES[c][1],.6,0));
  part('fg_charge_'+c+'_s_rim','小さい紋章・'+CHARGES[c][0]+'(縁取り)','縁取りつきの小さい紋章','旗の紋章',chargeScaled(CHARGES[c][1],.6,.72))}}
// 副要素の部品(12-17 改善: 細部で国を分ける)
part('fg_canton','隅の区画の板','竿側上の区画。色は cloth_b で差し替える','旗の副要素',B=>{
 const NX=7,NY=4;const P=(i,j)=>{const u=i/NX*.42,v=j/NY*.5,h=FH*(1-.17*u);
  return[u*FW,FTOP-FH/2+(v-.5)*h-.1*u*u,Math.sin(u*5.6)*.15*u+(v-.5)*h*TILT+.05]}; // 布と同じ面+少し前
 for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){B.push('cloth_b',P(i,j),P(i,j+1),P(i+1,j+1));B.push('cloth_b',P(i,j),P(i+1,j+1),P(i+1,j))}});
part('fg_stars3','小さい星3つ','副要素の星の列。色は cloth_charge','旗の副要素',B=>{
 for(const dx of[-.42,0,.42])plate(B,'cloth_charge',starPts(.15,5),[dx,0,0],X,Y)});
part('fg_frame','内側の縁取り','副要素の二重の縁。色は cloth_b','旗の副要素',B=>{
 const w=.07,x0=.22,x1=FW-.22,y0=FTOP-FH+.2,y1=FTOP-.2;
 box(B,'cloth_b',x1-x0,w,.02,(x0+x1)/2,y1-.14,0,0,'');box(B,'cloth_b',x1-x0,w,.02,(x0+x1)/2,y0-.02,0,0,'');
 box(B,'cloth_b',w,y1-y0,.02,x0,y0,0,0,'');box(B,'cloth_b',w,y1-y0,.02,x1,y0,0,0,'')});

// ---- 文化ごとの意匠の文法 ----
// shapes: 布の形 / divs: 分け方 / palettes: 色の組 [地,第二色,第三色,紋章] / charges: 紋章 / finials: 竿頭
// 出典の目安は各文化の旗・軍旗・紋章の伝統(実在の国旗の写しではない)。note に根拠を短く書く。
const F=(...a)=>a.map(c=>'flag_'+c);
export const FLAG_GRAMMAR={
 eu:{shapes:['rect','swallow'],divs:['cross','saltire','quarter','border','canton','solid'],
  palettes:[F('red','white','gold','gold'),F('blue','white','red','white'),F('black','gold','red','gold'),F('white','red','blue','red')],
  charges:['beast','bird','cross','ship','star'],finials:['spear','ball','fleur'],
  note:'中世ヨーロッパの紋章学。十字・斜め十字・四分割と獣・鷲の紋章、燕尾の軍旗'},
 eub:{shapes:['rect'],divs:['v3','h3','canton','h2'],
  palettes:[F('red','white','blue','white'),F('black','red','gold','black'),F('blue','white','red','gold'),F('white','blue','red','blue')],
  charges:['ship','star','tree','key' in CHARGES?'key':'diamond'],finials:['ball','spear'],
  note:'煉瓦の欧州(ハンザ・低地・ドイツ圏)。三色旗と港町の船・星'},
 ru:{shapes:['rect','swallow'],divs:['h3','solid','canton','border'],
  palettes:[F('white','blue','red','gold'),F('red','gold','black','gold'),F('blue','white','gold','white')],
  charges:['bird','beast','star','sun'],finials:['cross','spear','ball'],
  note:'スラヴの三色(白・青・赤)と双頭の鷲・熊、教会の十字の竿頭'},
 jp:{shapes:['rect','vertical'],divs:['solid','border','h3'],
  palettes:[F('white','red','navy','red'),F('navy','white','red','white'),F('black','gold','white','gold'),F('white','navy','red','navy')],
  charges:['disc','bird','flower','wave','mountain'],finials:['ball','spear'],
  note:'日の丸の丸、家紋の簡潔な紋、のぼり(縦の旗)。色は白・赤・紺・黒と金'},
 cn:{shapes:['rect','swallow','vertical','streamer'],divs:['solid','border','triangle','canton'],
  palettes:[F('red','gold','black','gold'),F('yellow','black','red','black'),F('blue','white','red','white'),F('green','gold','red','gold')],
  charges:['dragon','sun','wave','mountain','flame'],finials:['flame','spear','tuft'],
  note:'竜旗・五色の軍旗・炎の竿頭。赤と金、黄と黒'},
 kr:{shapes:['rect','vertical'],divs:['solid','border'],
  palettes:[F('white','red','blue','red'),F('blue','white','red','white'),F('white','black','red','blue')],
  charges:['taegeuk','disc','mountain','flower'],finials:['flame','ball'],
  note:'太極と四卦の考え方、五色。白地に赤と青'},
 me:{shapes:['rect','swallow','pennant','streamer'],divs:['h3','solid','triangle','v2'],
  palettes:[F('green','white','black','white'),F('black','white','green','red'),F('red','white','green','white'),F('white','green','gold','green')],
  charges:['moon','star','sword','star8'],finials:['crescent','tuft','spear'],
  note:'汎アラブ色(赤・白・黒・緑)と三日月・星、アラム(金属の竿頭)とトゥグ(馬の尾)'},
 mea:{shapes:['rect','pennant','streamer'],divs:['solid','h2','triangle','border'],
  palettes:[F('sand','brown','white','brown'),F('orange','white','brown','white'),F('green','white','sand','white'),F('white','orange','teal','orange')],
  charges:['sun','mountain','moon','diamond'],finials:['crescent','tuft','spear'],
  note:'砂漠の隊商とオアシス。砂・土・白と太陽、トゥグの房'},
 in:{shapes:['rect','pennant','vertical'],divs:['h3','solid','border','triangle'],
  palettes:[F('orange','white','green','navy'),F('red','gold','white','gold'),F('green','gold','orange','gold'),F('white','orange','red','orange')],
  charges:['wheel','flower','bird','beast','sun'],finials:['disc','flame','spear'],
  note:'サフラン・白・緑の三色と法輪、蓮・孔雀・虎。三角の寺の旗'},
 fant:{shapes:['rect','swallow','vertical'],divs:['border','solid','canton','diag'],
  palettes:[F('white','sky','silver','sky'),F('sky','white','gold','white'),F('white','gold','sky','gold')],
  charges:['star','tree','diamond','bird','moon'],finials:['ring','disc','ball'],
  note:'白亜の異世界。白と空色と銀、星と水晶と白い木'},
 dark:{shapes:['rect','swallow','streamer'],divs:['solid','saltire','diag','border'],
  palettes:[F('black','purple','red','silver'),F('black','red','silver','red'),F('purple','black','silver','silver')],
  charges:['moon','flame','diamond','bird','star8'],finials:['flame','spear','ring'],
  note:'黒い石の異世界。黒と紫と赤、三日月と炎'},
 wood:{shapes:['rect','vertical'],divs:['solid','border','h2'],
  palettes:[F('green','brown','sand','sand'),F('brown','green','white','white'),F('sand','green','brown','green')],
  charges:['tree','flower','bird','mountain'],finials:['tuft','ball','spear'],
  note:'木と石の異世界。森の緑と茶と生成り、木と花'},
 gr:{shapes:['rect'],divs:['canton','cross','h3','solid'],
  palettes:[F('blue','white','gold','white'),F('white','blue','gold','blue')],
  charges:['cross','ship','tree','sun'],finials:['spear','disc'],
  note:'青と白の縞と十字、船とオリーブと太陽'},
 tb:{shapes:['rect','vertical'],divs:['solid','border','h3'],
  palettes:[F('red','blue','yellow','white'),F('maroon','gold','white','gold'),F('blue','white','red','white'),F('yellow','red','green','red')],
  charges:['sun','mountain','knot','flame'],finials:['flame','disc','tuft'],
  note:'祈りの旗の五色(青・白・赤・緑・黄)と雪山・結び目・炎'},
 ne:{shapes:['rect','swallow','streamer'],divs:['nordic','solid','canton'],
  palettes:[F('red','white','blue','white'),F('blue','gold','white','gold'),F('blue','white','red','white'),F('white','blue','red','blue')],
  charges:['ship','bird','tree','star'],finials:['spear','ball'],
  note:'北欧十字(竿側に寄った十字)と船・カラス'},
 rm:{shapes:['rect','vertical'],divs:['solid','border','canton'],
  palettes:[F('red','gold','purple','gold'),F('purple','gold','red','gold'),F('white','red','gold','red')],
  charges:['bird','beast','tree','star8'],finials:['spear','disc','ball'],
  note:'ローマの赤と金、鷲と狼と月桂樹。縦の軍旗(ウェクシルム)の考え方'},
 an:{shapes:['rect'],divs:['h3','triangle','solid','border'],
  palettes:[F('red','yellow','green','white'),F('orange','red','purple','white'),F('green','yellow','red','yellow')],
  charges:['sun','mountain','bird','diamond'],finials:['disc','spear'],
  note:'アンデスの虹の縞(ウィパラの多色)と太陽・山・コンドル'},
 af:{shapes:['rect'],divs:['h3','triangle','diag','solid'],
  palettes:[F('green','gold','red','black'),F('red','black','green','gold'),F('black','red','gold','gold'),F('gold','green','red','black')],
  charges:['star','tree','sun','beast'],finials:['spear','tuft'],
  note:'汎アフリカ色(緑・金・赤、黒)と星・バオバブ・獣'},
 id:{shapes:['rect','pennant','streamer'],divs:['h2','solid','border','triangle'],
  palettes:[F('red','white','gold','gold'),F('green','gold','white','gold'),F('white','red','black','red')],
  charges:['bird','ship','wave','mountain','sun'],finials:['flame','spear'],
  note:'赤と白の二色、ガルーダと船と波と火山'},
 alp:{shapes:['rect'],divs:['cross','h2','solid','border'],
  palettes:[F('red','white','blue','white'),F('blue','white','red','white'),F('white','red','green','red')],
  charges:['cross','mountain','tree','star'],finials:['cross','ball'],
  note:'アルプスの十字と山、赤と白・青と白'},
 bt:{shapes:['rect','vertical'],divs:['diag','solid','border'],
  palettes:[F('orange','yellow','white','white'),F('maroon','gold','orange','gold'),F('yellow','orange','maroon','white')],
  charges:['dragon','knot','flame','mountain'],finials:['flame','disc'],
  note:'ブータンの橙と黄の斜め分けと竜、祈りの旗の縦の形'},
 oc:{shapes:['rect','pennant','streamer'],divs:['canton','solid','triangle','diag'],
  palettes:[F('red','black','white','white'),F('blue','white','red','white'),F('teal','sand','white','white'),F('black','red','gold','gold')],
  charges:['koru','star','wave','ship','bird'],finials:['spear','tuft'],
  note:'オセアニアの渦巻き(コル)・南十字の星・波と舟、赤・黒・白'}};

// ---- 旗のクラス ----
// 種から引くだけ。形は作らない。同じ文化・同じ種なら必ず同じ旗になる。
// 12-17 改善: 紋章学の対比の規則(金属色=白・黄・金・銀・砂色 と 色 を重ね、
// 同じ側どうしを重ねない)、紋章は必ず付ける(何も無い旗を出さない)、
// 副要素(隅の区画・星の列・内側の縁・双子の紋章・五縞)で細部を分ける。
function rng(seed){let s=(seed*2654435761)>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);
 t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
const METAL=new Set(['flag_white','flag_silver','flag_gold','flag_yellow','flag_sand']);
const tinct=k=>METAL.has(k)?'metal':'colour';
// 文化の色の組に出てくる色の中から、against と対比する色を選ぶ(文化の色の範囲を出ない)
function contrastColour(pool,against,r,avoid){
 if(tinct(against)!==tinct(avoid||against)&&avoid!==against)return avoid;
 const cand=pool.filter(k=>tinct(k)!==tinct(against)&&k!==against);
 if(cand.length)return cand[Math.floor(r()*cand.length)];
 return tinct(against)==='metal'?'flag_red':'flag_white'}
// 副要素の候補(文化ごと)。canton=隅の区画に小さい紋章、stars=星の列、frame=内側の縁、twin=双子の紋章
const STRIPE5=new Set(['an','af','in','me','tb','eub','ru','gr','id']); // 五縞が似合う文化
const EXTRAS={
 eu:['canton','frame','twin'],eub:['canton','stars'],ru:['frame','stars'],jp:['frame'],
 cn:['frame','canton'],kr:['frame'],me:['stars','canton'],mea:['frame','stars'],
 in:['stars','frame'],fant:['stars','frame'],dark:['frame','stars'],wood:['frame'],
 gr:['canton','stars'],tb:['frame','stars'],ne:['canton'],rm:['frame','twin'],
 an:['stars','frame'],af:['stars','canton'],id:['canton','stars'],alp:['frame'],
 bt:['frame'],oc:['stars','canton']};
const vertFringe=f=>f.shape==='vertical'&&(f.culture==='rm'||f.culture==='eu'||f.culture==='cn');
export class Flag{
 constructor(culture,seed=1){
  const g=FLAG_GRAMMAR[culture];if(!g)throw new Error('文化が無い: '+culture);
  this.culture=culture;this.seed=seed;this.grammar=g;
  const r=rng(seed*97+culture.length*131+culture.charCodeAt(0));
  const pick=a=>a[Math.floor(r()*a.length)];
  const wpick=a=>{let t=0;const w=a.map((_,i)=>Math.max(1,4-i));w.forEach(x=>t+=x);let x=r()*t;for(let i=0;i<a.length;i++){x-=w[i];if(x<0)return a[i]}return a[0]}; // 表の先頭ほど文化らしい形
  this.shape=wpick(g.shapes);
  // 五縞は三色の文化に副要素として足す
  let divs0=g.divs.slice();
  if(divs0.includes('h3')&&STRIPE5.has(culture))divs0.push('h5');
  if(divs0.includes('v3'))divs0.push('v5');
  const divs=divs0.filter(d=>this.shape==='rect'||CLOTH_OK[this.shape].includes(d));
  this.division=wpick(divs.length?divs:['solid']);
  const pool=g._pool||(g._pool=[...new Set(g.palettes.flat())]); // 文化の色の一覧は一度だけ作る
  let[a,b,c,ch]=pick(g.palettes);
  // 対比の規則: 隣り合う分け方の色、紋章と地の色は、金属色と色の組み合わせにする
  if(this.division!=='solid')b=contrastColour(pool,a,r,b);
  if(['h3','v3','h5','v5'].includes(this.division))c=contrastColour(pool,b,r,c);
  this.charge=pick(g.charges);           // 紋章は必ず付ける
  this.chargePos=this.division==='canton'?'canton':(r()<.15?'hoist':'center');
  // 構図の型(絵の検証から: 大きく・斜めに・端で切れる紋章が格好良さの源)
  const cr=r();
  const HERO_OK=['bird','beast','dragon','sun','moon','koru','disc','taegeuk','tree','ship','flame','wave','mountain'];
  this.comp=(this.shape==='vertical'||this.shape==='pennant'||this.shape==='streamer'||this.chargePos!=='center'||!HERO_OK.includes(this.charge))?'center'
   :cr<.45?'hero':cr<.65?'diag':cr<.8?'crop':'center';
  // 副要素(縦・三角の旗には付けない。隅の区画の分け方と重ねない)
  this.extra=null;
  if((this.shape==='rect'||this.shape==='swallow')&&this.comp==='center'){
   if(r()<.5){const cand=(EXTRAS[culture]||['frame']).filter(e=>
     !(e==='canton'&&(this.division==='canton'||this.chargePos!=='center'))&&
     !(e==='twin'&&!SMALL_OK.includes(this.charge))&&
     !(e==='frame'&&this.division==='border'));
    if(cand.length)this.extra=pick(cand)}}
  if(this.extra==='frame'&&this.division==='solid')b=contrastColour(pool,a,r,b);
  const behind=this.chargePos==='canton'||this.extra==='canton'?b:a;
  ch=contrastColour(pool,behind,r,ch);
  // 縁取りの色: 紋章と対比し、地とも違う色を文化の色から選ぶ
  const rimCand=pool.filter(k=>tinct(k)!==tinct(ch)&&k!==behind);
  this.rim=rimCand.length?rimCand[Math.floor(r()*rimCand.length)]
   :(tinct(ch)==='metal'?'flag_black':'flag_white');
  this.palette=[a,b,c,ch];
  this.finial=pick(g.finials);
  this.name=(CULTURES[culture]?CULTURES[culture].n:culture)+'の旗 #'+seed;
 }
 clothId(){return 'fg_'+(this.shape==='rect'?'cloth':this.shape)+'_'+this.division}
 // 見分けの署名。分け方・色・紋章が同じ旗は「似ている」とみなす
 signature(){return[this.division,this.palette.join(),this.charge,this.comp].join('|')}
 placements(){
  const[a,b,c,ch]=this.palette;
  const L=[{key:'fg_pole_'+this.finial,x:0,y:0,z:0,ry:0},
           {key:this.clothId(),x:0,y:0,z:0,ry:0,mat:{cloth_a:a,cloth_b:b,cloth_c:c}}];
  if(this.shape==='vertical')L.push({key:'fg_crossbar',x:0,y:0,z:0,ry:0});
  const waveZ=x=>Math.sin(x/FW*5.6)*.15*(x/FW)+.05;
  const chargeMat={cloth_charge:ch,cloth_b:b,cloth_c:this.rim};
  if(this.extra==='canton'){
   L.push({key:'fg_canton',x:0,y:0,z:0,ry:0,mat:{cloth_b:b}});
   const cc=SMALL_OK.includes(this.charge)?this.charge:'star';
   L.push({key:'fg_charge_'+cc+'_s_rim',x:.5,y:3.48,z:waveZ(.5),ry:0,mat:chargeMat});
  }else if(this.extra==='twin'){
   for(const x of[.82,1.68])L.push({key:'fg_charge_'+this.charge+'_s_rim',x,y:3.08,z:waveZ(x),ry:0,mat:chargeMat});
  }else{
   const vert=this.shape==='vertical',penn=this.shape==='pennant',strm=this.shape==='streamer';
   const small=vert||penn||strm||this.chargePos!=='center';
   const id='fg_charge_'+this.charge+(this.comp==='hero'?'_hero':this.comp==='diag'?'_diag'
     :this.comp==='crop'?'_hero':small?(SMALL_OK.includes(this.charge)?'_s_rim':'_rim'):'_rim');
   const pos=this.chargePos==='canton'?[.52,3.5]:this.chargePos==='hoist'?[.55,3.08]:vert?[.6,2.7]
     :strm?[.62,3.55]:this.comp==='crop'?[1.88,3.12]:this.comp==='diag'?[1.3,3.1]:[1.25,3.08];
   L.push({key:id,x:pos[0],y:pos[1],z:vert?.06:waveZ(Math.min(pos[0],FW)),ry:0,mat:chargeMat})}
  if(vertFringe(this))L.push({key:'fg_fringe',x:0,y:0,z:.03,ry:0});
  if(this.extra==='stars')L.push({key:'fg_stars3',x:1.25,y:3.66,z:waveZ(1.25),ry:0,mat:{cloth_charge:ch}});
  if(this.extra==='frame')L.push({key:'fg_frame',x:0,y:0,z:.04,ry:0,mat:{cloth_b:b}});
  return L}
 recipe(){
  const L=this.placements();
  return{id:'flag_'+this.culture+'_'+this.seed,name:this.name,culture:this.culture,
   from:'旗のクラス flag_parts.js(文化の意匠の文法+種)',
   model:{arch:this.grammar.note,
    photos:['旗の意匠の伝統: '+this.grammar.note+'(実在の国旗の写しではない)'],
    checked:'12-17 対比の規則・大きい紋章と縁取り・副要素を入れて描画で確認。竿4.2m・布2.4×1.6mは世界層の記号としての目安'},
   mats:{},parts:L.map(it=>{const o={p:it.key,at:[it.x,it.y,it.z]};if(it.mat)o.mat=it.mat;return o})}}
 describe(){
  const[a,b,c,ch]=this.palette,n=k=>MATERIALS[k].n.replace('旗の','');
  return n(a)+'地・'+DIVS[this.division]+'・'+n(ch)+'の'+CHARGES[this.charge][0]
   +(this.extra?'・'+{canton:'隅の区画',stars:'星の列',frame:'内側の縁',twin:'双子'}[this.extra]:'')
   +(this.comp&&this.comp!=='center'?'・'+{hero:'大紋章',diag:'斜めの大紋章',crop:'端で切れる紋章'}[this.comp]:'')+'・竿頭は'+FINIALS[this.finial][0]+(this.shape!=='rect'?'・'+{swallow:'燕尾',pennant:'三角',vertical:'縦の旗',streamer:'吹き流し'}[this.shape]:'')}
 // 国の集まりに旗を割り当てる。似た旗(分け方・色・紋章が同じ)が出たら種を決定的にずらす。
 // list は [{culture,seed}] か [[culture,seed],…]。戻りは Flag の並び(種がずれたものは seed が変わる)。
 static assign(list){
  const seen=new Set(),out=[];
  for(const it of list){
   const culture=Array.isArray(it)?it[0]:it.culture;
   let seed=Array.isArray(it)?it[1]:it.seed;
   let f=new Flag(culture,seed),tries=0;
   while(seen.has(f.signature())&&tries<500){seed+=7919;f=new Flag(culture,seed);tries++}
   seen.add(f.signature());out.push(f)}
  return out}
}
// 国の集まりそのものを持つ形。flags が割り当て済みの旗の並び。
export class FlagSet{
 constructor(list){this.flags=Flag.assign(list)}
 get length(){return this.flags.length}}
const CLOTH_OK={swallow:['solid','h2','h3','h5','triangle','border'],
 pennant:['solid','h2','triangle'],vertical:['solid','border','h3','h5'],streamer:['solid','diag','h2']};
export const FLAG_CULTURES=Object.keys(FLAG_GRAMMAR);
