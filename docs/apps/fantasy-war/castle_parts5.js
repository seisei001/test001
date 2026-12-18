// 城の部品キット 第5便(12-19・項目 c-castle。ハブの記録では第6便)。
// 12-18 21:38 ユーザー「次は城の部品作りをどんどんしてよ」の続き。第4便(東アジア)に続けて、文化の形が
// まだ欧州の城のままだった3つの文化(ロシア・イスラーム・インド)の城の形を部品で足す。
//   S ロシアの城(クレムリン) … 赤煉瓦の城壁の一間(燕尾の胸壁)・端・四角い塔の胴(門のトンネルつきも)・
//                               上の段・八角の段・高い八角すいの屋根・低い四角すいの屋根・大聖堂の胴・ドラムと金のねぎ坊主
//   T イスラームの城塞         … 版築(タピアル)の城壁の一間(尖った胸壁)・端・四角い塔・曲がり入口の門の塔・
//                               丸屋根の部屋(クッバ)・丸屋根・中庭の池・中庭の回廊
//   U インドの砂岩の城         … 裾広がりの城壁の一間(丸い胸壁=カングラ)・端・丸い稜堡(ブルジ)・門(ポール)・
//                               チャトリ(柱と丸屋根の小亭)・ジャロカ(張り出し窓)・宮殿の胴・岩の台
// 寸法の手本(文章の資料。写真はこの作業場から開けない):
//   クレムリンの城壁 高さ5〜19m・厚さ3.5〜6.5m・上の歩廊2〜4.5m・燕尾の歯1,045個(高さ2〜2.5m・厚さ65〜75cm)
//   (en.wikipedia「Moscow Kremlin Wall」)→ 城壁は高さ12m・厚さ4.5m・歯は高さ2.3m・厚さ0.7m。
//   メヘランガル城の城壁 高さ最大36m・幅21m(en.wikipedia「Mehrangarh」)→ ここは岩の台8mの上に高さ12mの壁。
//   イスラームの城塞(マラガのアルカサバなど)は寸法の数字が資料に無い。壁10m・塔13mは私の見立て。
// 約束は第1便と同じ: 単位m・+Y が上・表(城の外・建物の外)は +Z・外から見える面だけ・開口は奥を dark でふさぐ。
// この便の部品も材料キーをじかに書く。文化の切り替え(stone_cut・rubble・slate の置き換え)は掛からない。
import {CK,CASTLE_BUILDINGS} from './castle_parts1.js';
import {box,rod,ring,plate,X,Y,part,addHouse} from './fantasy_kit1.js';
const {PI,TAU,F,P,FZ,quad,tri,wallFace,reveal,fill,hole,prism,facet,side,disc,PH,corbels,pyramid,finial}=CK;
const MS='城の部品: ロシアの城(クレムリン)',MT='城の部品: イスラームの城塞',MU='城の部品: インドの砂岩の城';
const put=(L,list,cx,cz,a,dy=0)=>{const c=Math.cos(a),s=Math.sin(a);list.forEach(it=>L.push({...it,x:cx+it.x*c+it.z*s,y:(it.y||0)+dy,z:cz-it.x*s+it.z*c,ry:(it.ry||0)+a}))};
const flatAt=y0=>(a,b)=>Math.abs(a[1]-y0)<1e-6&&Math.abs(b[1]-y0)<1e-6;
// 胸壁の凸(枠 f の u=cu、y0 から上、厚さ t。外の面が w=0)
const mer=(B,k,f,cu,y0,pts,t)=>prism(B,k,pts.map(p=>[p[0]+cu,p[1]+y0]),f,-t,0,flatAt(y0));
const swallowPts=(w,h,n)=>{const a=w/2;return[[-a,0],[a,0],[a,h],[0,h-n],[-a,h]]};
const pointPts=(w,h)=>{const a=w/2;return[[-a,0],[a,0],[a,h*.62],[0,h],[-a,h*.62]]};
const roundPts=(w,h)=>{const a=w/2,p=[[-a,0],[a,0]];for(let i=0;i<=6;i++){const t=PI*i/6;p.push([a*Math.cos(t),h-a+a*Math.sin(t)])}return p};
// 胸壁の腰(帯)。枠 f の u0..u1、高さ y0..y0+h、厚さ t(外の面 w=0)
const parBand=(B,k,f,u0,u1,y0,h,t)=>prism(B,k,[[u0,y0],[u1,y0],[u1,y0+h],[u0,y0+h]],f,-t,0,flatAt(y0));
// まっすぐな城壁の一間(長さ4m・外が +Z)。H=高さ、T=上の厚さ、bat=外の裾の出、kw=壁、kf=歩廊、
// mers(B,f,y)=胸壁、inner=内の低い胸壁の高さ(0で無し)
function bay(B,{kw,kf,H,T,bat=0,batIn=0,inner=.9,innerT=.4}){quad(B,kw,[-2,0,bat],[2,0,bat],[2,H,0],[-2,H,0],[0,H/2,-5]);
 quad(B,kw+'|0.9',[2,0,-T-batIn],[-2,0,-T-batIn],[-2,H,-T],[2,H,-T],[0,H/2,-T+5]);
 quad(B,kf,[-2,H,0],[2,H,0],[2,H,-T],[-2,H,-T],[0,H-3,-T/2]);
 if(inner)parBand(B,kw+'|0.92',FZ(-T+innerT),-2,2,H,inner,innerT)}
// 城壁の端の断面(台形の板。両面)
const bayEnd=(B,k,H,T,bat=0,batIn=0)=>plate(B,k,[[bat,0],[0,H],[-T,H],[-T-batIn,0]],[0,0,0],[0,0,1],Y);
// 小さな狭間(暗い細い板)を枠 f の (u,v) に
const slit=(B,f,u,v,w=.16,h=.9,d=.02)=>quad(B,'dark',P(f,u-w/2,v,d),P(f,u+w/2,v,d),P(f,u+w/2,v+h,d),P(f,u-w/2,v+h,d),P(f,u,v+h/2,-1));
// 四角い胴(半分の幅 hs、y0..y1)の4面。holesOf(i)=面 i の穴。面の材料 k
function sqBody(B,k,hs,y0,y1,holesOf=()=>[],d=.5,o={}){for(let i=0;i<4;i++){const f=side(hs,i),H=holesOf(i);wallFace(B,k,f,-hs,hs,y0,y1,H);
 H.forEach(h=>{if(h.open)reveal(B,o.rk||(k+'|0.8'),f,h,h.open,0,false);else hole(B,o.rk||(k+'|0.8'),f,h,d)})}}
// 四角の上の平らな床
const sqFloor=(B,k,hs,y)=>quad(B,k,[-hs,y,-hs],[hs,y,-hs],[hs,y,hs],[-hs,y,hs],[0,y-1,0]);
// 四角い塔の上の胸壁(4辺)。n=1辺の凸の数
function sqCrown(B,k,hs,y,pb,t,n,pts){for(let i=0;i<4;i++){const f=side(hs,i,0);parBand(B,k,f,-hs,hs,y,pb,t);
 for(let j=0;j<n;j++)mer(B,k,f,-hs+(2*hs/n)*(j+.5),y+pb,pts,t)}}
// 輪(n 角・半径 R)の上の胸壁
function ringCrown(B,k,R,n,y,pb,t,pts,every=1){for(let i=0;i<n;i++){const {f,hw,Rc}=facet(R,n,i,0),hi=(Rc-t)*Math.tan(PI/n);
 wallFace(B,k,f,-hw,hw,y,y+pb);wallFace(B,k+'|0.9',F(P(f,0,0,-t),f.u,Y,f.n),-hi,hi,y,y+pb,[],0,-1);
 quad(B,k+'|0.85',P(f,-hi,y+pb,-t),P(f,hi,y+pb,-t),P(f,hw,y+pb,0),P(f,-hw,y+pb,0),P(f,0,y+pb-1,-.3));
 if(i%every===0)mer(B,k,f,0,y+pb,pts,t)}}
// ねぎ坊主の丸屋根(半径 R、材料 k)。上に十字の飾り(cross=true)
function onion(B,k,R,cross=true,n=12){const rows=6,r=t=>R*(1+.3*Math.sin(t*2))*Math.cos(t),h=t=>R*1.4*Math.sin(t);
 for(let i=0;i<rows;i++){const a0=PI/2*i/rows,a1=PI/2*(i+1)/rows;ring(B,k,r(a0),Math.max(r(a1),.06),h(a0),h(a1),n,{ks:[k,k+'|0.9']})}
 const top=R*1.4;ring(B,k,.12,.12,top-.05,top+.35,6,{cap:true});
 if(cross){rod(B,k,[0,top+.3,0],[0,top+2.1,0],.1,.1);rod(B,k,[-.55,top+1.55,0],[.55,top+1.55,0],.08,.08);rod(B,k,[-.35,top+.85,-.2],[.35,top+1.05,.2],.07,.07)}}
// 丸屋根(半球に近い・材料 k)
function dome(B,k,R,n=12,rise=.9,y0=0){const rows=5;for(let i=0;i<rows;i++){const a0=PI/2*i/rows,a1=PI/2*(i+1)/rows;
 ring(B,k,R*Math.cos(a0),Math.max(R*Math.cos(a1),.05),y0+R*rise*Math.sin(a0),y0+R*rise*Math.sin(a1),n,{ks:[k,k+'|0.92']})}}

// ==================== S ロシアの城(クレムリン) ====================
// 城壁: 高さ12m・厚さ4.5m・裾は垂直。白い石の腰帯。外の縁に燕尾の歯(高さ2.3m・幅1.5m・厚さ0.7m)、内は低い胸壁
const RH=12,RT=4.5,RPB=.9,RMT=.7,RMP=swallowPts(1.5,1.4,.55);
part('ck_ru_wall','クレムリンの城壁(一間)','赤煉瓦の城壁(長さ4m・高さ12m・厚さ4.5m)。白い石の腰帯、上は歩廊、外の縁に燕尾の歯2つ(狭間つき)、内に低い胸壁',MS,B=>{
 bay(B,{kw:'brick_red',kf:'brick_red|0.7',H:RH,T:RT});box(B,'plaster',4,.9,.3,0,0,.05,0,'b');
 const f=FZ(0);parBand(B,'brick_red',f,-2,2,RH,RPB,RMT);for(const u of[-1,1]){mer(B,'brick_red',f,u,RH+RPB,RMP,RMT);slit(B,f,u,RH+RPB+.15,.14,.6)}});
part('ck_ru_wall_end','クレムリンの城壁の端','城壁の端の断面(長方形の板・両面)と白い腰帯の端',MS,B=>{bayEnd(B,'brick_red|0.88',RH,RT);plate(B,'brick_red|0.8',[[0,RH],[0,RH+RPB],[-RMT,RH+RPB],[-RMT,RH]],[0,0,0],[0,0,1],Y)});
// 四角い塔の胴: 12m角・高さ16m。白い腰帯と軒の帯、2段の細い窓、上に石落としの持ち送りと燕尾の歯(1辺4つ)
const RTH=16,RTS=6;
function ruTowerBody(B,gate){sqBody(B,'brick_red',RTS,0,RTH,i=>{const H=[{u0:-.35,u1:.35,v0:6,vs:7.4,a:'r'},{u0:-.35,u1:.35,v0:11,vs:12.4,a:'r'}];
  if(gate&&(i===0||i===2))H.unshift({u0:-2.2,u1:2.2,v0:0,vs:4.6,a:'r',open:i===0?2*RTS:0.01});return H});
 for(let i=0;i<4;i++){const f=side(RTS,i);const c=P(f,0,0,.15);box(B,'plaster',2*RTS+.6,.9,.3,c[0],0,c[2],i%2?PI/2:0,'b');
  const c2=P(f,0,0,.2);box(B,'plaster',2*RTS+.8,.5,.4,c2[0],RTH-1.4,c2[2],i%2?PI/2:0,'');corbels(B,'brick_red|0.85',f,[-4.5,-1.5,1.5,4.5],RTH-2.6,.5,.45)}
 if(gate){const f=side(RTS,0);// 門の白い枠と時計
  const fo=F(P(f,0,0,.04),f.u,Y,f.n);wallFace(B,'plaster',fo,-2.9,2.9,0,7.4,[{u0:-2.2,u1:2.2,v0:0,vs:4.6,a:'r'}]);
  for(const s of[-1,1])quad(B,'plaster|0.85',P(f,s*2.9,0,0),P(f,s*2.9,0,.04),P(f,s*2.9,7.4,.04),P(f,s*2.9,7.4,0),P(f,0,3,-1));quad(B,'plaster|0.85',P(f,-2.9,7.4,.04),P(f,2.9,7.4,.04),P(f,2.9,7.4,0),P(f,-2.9,7.4,0),P(f,0,6,-1));
  plate(B,'plaster',Array.from({length:12},(_,i)=>[1.5*Math.cos(TAU*i/12),9.6+1.5*Math.sin(TAU*i/12)]),P(f,0,0,.02),f.u,Y);plate(B,'dark',Array.from({length:12},(_,i)=>[1.2*Math.cos(TAU*i/12),9.6+1.2*Math.sin(TAU*i/12)]),P(f,0,0,.035),f.u,Y);
  plate(B,'brass',Array.from({length:12},(_,i)=>[.9*Math.cos(TAU*i/12),9.6+.9*Math.sin(TAU*i/12)]),P(f,0,0,.05),f.u,Y);rod(B,'dark',P(f,0,9.6,.08),P(f,0,10.3,.08),.08,.04);rod(B,'dark',P(f,0,9.6,.08),P(f,.5,9.6,.08),.08,.04)}
 sqFloor(B,'brick_red|0.7',RTS,RTH);sqCrown(B,'brick_red',RTS,RTH,RPB,RMT,4,RMP)}
part('ck_ru_tower','クレムリンの塔の胴','赤煉瓦の四角い塔の胴(12m角・高さ16m)。白い腰帯と軒の帯、2段のアーチの細い窓、石落としの持ち送り、上に燕尾の歯',MS,B=>ruTowerBody(B,false));
part('ck_ru_tower_gate','クレムリンの門の塔の胴','門の塔の胴(12m角・高さ16m)。表から裏へ抜ける半円アーチのトンネル(幅4.4m)、白い枠と金の時計',MS,B=>ruTowerBody(B,true));
// 上の段: 8m角・高さ6m。角に白い付け柱、各面にアーチの窓、白い軒
part('ck_ru_tier','クレムリンの塔の上の段','8m角・高さ6mの赤煉瓦の段。角に白い付け柱、各面に半円アーチの窓、白い軒、上は平ら',MS,B=>{
 sqBody(B,'brick_red',4,0,6,()=>[{u0:-.8,u1:.8,v0:2,vs:3.6,a:'r'}],.4);for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])box(B,'plaster',.5,6,.5,sx*3.9,0,sz*3.9,0,'b');
 for(let i=0;i<4;i++){const c=P(side(4,i),0,0,.15);box(B,'plaster',8.6,.4,.4,c[0],5.6,c[2],i%2?PI/2:0,'')}sqFloor(B,'brick_red|0.7',4,6)});
// 八角の段: 半径3.6m・高さ5m。各面にアーチの開口、白い軒の輪
part('ck_ru_oct','クレムリンの塔の八角の段','八角の赤煉瓦の段(半径3.6m・高さ5m)。8つの面に半円アーチの開口、白い軒の輪',MS,B=>{
 for(let i=0;i<8;i++){const {f}=facet(3.6,8,i,0);const h={u0:-.55,u1:.55,v0:1.6,vs:3.2,a:'r'};wallFace(B,'brick_red',f,-facet(3.6,8,i).hw,facet(3.6,8,i).hw,0,5,[h]);hole(B,'brick_red|0.8',f,h,.4)}
 ring(B,'plaster',3.85,3.85,4.6,5,8,{ph:PH(8),cap:true,capk:'brick_red|0.7'})});
// 高い八角すいの屋根: 下の半径3.9m・高さ14m。緑の銅板、4つの小さな屋根窓、金の頂の飾り
part('ck_ru_tent','クレムリンの高い八角すいの屋根','八角すいの屋根(下の半径3.9m・高さ14m・緑の銅板)。4つの小さな屋根窓と金の頂の飾り',MS,B=>{const R=3.9,h=14;
 ring(B,'metal_green',R,.12,0,h,8,{ph:PH(8),ks:['metal_green','metal_green|0.9']});
 for(let i=0;i<8;i+=2){const {f}=facet(1,8,i,0),y=3.2,rr=R*(1-y/h)*Math.cos(PI/8);const c=P(f,0,0,rr-1);box(B,'plaster',.9,1.2,1.3,c[0],y,c[2],Math.atan2(f.n[0],f.n[2]),'b');
  const g=F(P(f,0,0,rr-.35),f.u,Y,f.n);quad(B,'dark',P(g,-.25,y+.2,.01),P(g,.25,y+.2,.01),P(g,.25,y+.9,.01),P(g,-.25,y+.9,.01),P(g,0,y+.5,-1));
  plate(B,'metal_green|0.85',[[-.55,y+1.2],[.55,y+1.2],[0,y+1.85]],P(g,0,0,.01),f.u,Y)}
 finial(B,h-.05)});
part('ck_ru_tent_low','クレムリンの低い四角すいの屋根','四角すいの屋根(9m角・高さ9m・緑の銅板)と金の頂の飾り。隅の塔と途中の塔に',MS,B=>{pyramid(B,'metal_green',4.5,9,0,.12);finial(B,8.95)});
// 大聖堂: 14m角・高さ12m の白い胴、各面3つの半円の破風(ザコマールィ)、2段のアーチの窓、緑の低い屋根
part('ck_ru_cath','大聖堂の胴','白い石の大聖堂の胴(14m角・高さ12m)。各面3つの区切りに2段の窓と上の半円の破風、緑の低い四角すいの屋根、西に戸口',MS,B=>{const hs=7,bw=14/3;
 sqBody(B,'plaster',hs,0,12,i=>{const H=[];for(let j=0;j<3;j++){const u=-hs+bw*(j+.5);H.push({u0:u-.45,u1:u+.45,v0:3,vs:4.6,a:'r'},{u0:u-.4,u1:u+.4,v0:8,vs:9.4,a:'r'})}
  if(i===0){H.splice(2,1);H.push({u0:-1.2,u1:1.2,v0:0,vs:2.6,a:'r',door:true})}return H},.5);
 for(let i=0;i<4;i++){const f=side(hs,i);for(let j=0;j<3;j++){const u=-hs+bw*(j+.5),r=bw/2;
   plate(B,'plaster',[[u-r,12],[u+r,12],...Array.from({length:7},(_,k)=>[u+r*Math.cos(PI*(k+1)/8),12+r*Math.sin(PI*(k+1)/8)])],P(f,0,0,0),f.u,Y)}
  for(const u of[-hs+bw,hs-bw]){const c=P(f,u,0,.1);box(B,'plaster|0.9',.4,12,.25,c[0],0,c[2],i%2?PI/2:0,'b')}}
 pyramid(B,'metal_green',hs+.1,3.2,12,.2)});
part('ck_ru_drum','大聖堂の小さなドラム','円い白いドラム(半径1.6m・高さ4m)。6つの細い窓と上の金の帯',MS,B=>{ring(B,'plaster',1.6,1.6,0,4,12,{ks:['plaster','plaster|0.93']});
 for(let i=0;i<6;i++){const {f}=facet(1.6,6,i,0);slit(B,F(P(f,0,0,.05),f.u,Y,f.n),0,1.2,.22,1.6,0)}ring(B,'brass',1.68,1.68,3.7,4,12,{cap:true})});
part('ck_ru_drum_big','大聖堂の大きなドラム','円い白いドラム(半径2.2m・高さ5m)。8つの細い窓と上の金の帯',MS,B=>{ring(B,'plaster',2.2,2.2,0,5,16,{ks:['plaster','plaster|0.93']});
 for(let i=0;i<8;i++){const {f}=facet(2.2,8,i,0);slit(B,F(P(f,0,0,.08),f.u,Y,f.n),0,1.5,.25,2,0)}ring(B,'brass',2.28,2.28,4.7,5,16,{cap:true})});
part('ck_ru_onion','金のねぎ坊主(小)','金色のねぎ坊主の丸屋根(半径1.8m)と十字',MS,B=>onion(B,'brass',1.8));
part('ck_ru_onion_big','金のねぎ坊主(大)','金色のねぎ坊主の丸屋根(半径2.5m)と十字',MS,B=>onion(B,'brass',2.5));

// ==================== T イスラームの城塞 ====================
// 版築(タピアル)の城壁: 高さ10m・厚さ3m・外の裾0.3m。外の縁に尖った胸壁(幅1.2m・高さ1.5m・厚さ0.6m)、内に低い胸壁
const MH2=10,MT2=3,MPB=1,MMT=.6,MMP=pointPts(1.2,1.5);
const mudLines=(B,f,u0,u1,H,step=1.1)=>{for(let y=step;y<H-.5;y+=step)quad(B,'tapial|0.86',P(f,u0,y,.015),P(f,u1,y,.015),P(f,u1,y+.07,.015),P(f,u0,y+.07,.015),P(f,(u0+u1)/2,y,-1))};
part('ck_me_wall','イスラームの城壁(一間)','版築の城壁(長さ4m・高さ10m・厚さ3m)。型枠の筋、上は歩廊、外の縁に尖った胸壁2つ、内に低い胸壁',MT,B=>{
 bay(B,{kw:'tapial',kf:'tapial|0.72',H:MH2,T:MT2,bat:.3});const f=FZ(0);mudLines(B,F([0,0,.02],X,Y,[0,0,1]),-2,2,MH2);
 parBand(B,'tapial',f,-2,2,MH2,MPB,MMT);for(const u of[-1,1])mer(B,'tapial',f,u,MH2+MPB,MMP,MMT)});
part('ck_me_wall_end','イスラームの城壁の端','城壁の端の断面(台形の板・両面)と胸壁の腰の端',MT,B=>{bayEnd(B,'tapial|0.88',MH2,MT2,.3);plate(B,'tapial|0.8',[[0,MH2],[0,MH2+MPB],[-MMT,MH2+MPB],[-MMT,MH2]],[0,0,0],[0,0,1],Y)});
// 四角い塔: 8m角・高さ13m。型枠の筋、細い狭間、上に煉瓦の飾り帯と尖った胸壁(1辺4つ)
part('ck_me_tower','イスラームの四角い塔','版築の四角い塔(8m角・高さ13m)。型枠の筋、2段の細い狭間、上に煉瓦の飾り帯と尖った胸壁',MT,B=>{const hs=4,H=13;
 sqBody(B,'tapial',hs,0,H,()=>[{u0:-.15,u1:.15,v0:5,v1:6.2},{u0:-.15,u1:.15,v0:9,v1:10.2}],.4);
 for(let i=0;i<4;i++){mudLines(B,side(hs,i),-hs,hs,H-.8);const c=P(side(hs,i),0,0,.06);box(B,'brick_red',2*hs+.12,.5,.12,c[0],H-.8,c[2],i%2?PI/2:0,'')}
 sqFloor(B,'tapial|0.72',hs,H);sqCrown(B,'tapial',hs,H,MPB,MMT,4,MMP)});
// 曲がり入口の門の塔: 12m角・高さ13m。表は閉じ、外に出た所の横(-X)と内(-Z)に馬蹄形のアーチ、煉瓦の枠(アルフィス)
const horse=(u,v,w=3.6,vs=3.2)=>({u0:u-w/2,u1:u+w/2,v0:v,vs,a:'r'});
function alfiz(B,f,u,w,top){const a=w/2+.6,t=.32;for(const [x0,x1,y0,y1] of[[u-a,u-a+t,0,top],[u+a-t,u+a,0,top],[u-a,u+a,top-t,top]])quad(B,'brick_red',P(f,x0,y0,.03),P(f,x1,y0,.03),P(f,x1,y1,.03),P(f,x0,y1,.03),P(f,(x0+x1)/2,(y0+y1)/2,-1));
 for(let i=0;i<9;i++){const t0=PI*i/9,t1=PI*(i+1)/9,r=w/2,r2=w/2+.35,c=[u,3.2];quad(B,i%2?'brick_red':'plaster',P(f,c[0]+r*Math.cos(t0),c[1]+r*Math.sin(t0),.025),P(f,c[0]+r2*Math.cos(t0),c[1]+r2*Math.sin(t0),.025),P(f,c[0]+r2*Math.cos(t1),c[1]+r2*Math.sin(t1),.025),P(f,c[0]+r*Math.cos(t1),c[1]+r*Math.sin(t1),.025),P(f,u,3,-1))}}
part('ck_me_gate','曲がり入口の門の塔','版築の門の塔(12m角・高さ13m)。表は閉じ、外に出た横の面(-X)と内の面(-Z)に馬蹄形のアーチと煉瓦の枠(アルフィス)、上に尖った胸壁',MT,B=>{const hs=6,H=13;
 sqBody(B,'tapial',hs,0,H,i=>i===3?[horse(3,0)]:i===2?[horse(0,0)]:[{u0:-.15,u1:.15,v0:7,v1:8.2}],1.6);
 alfiz(B,side(hs,3),3,3.6,7.2);alfiz(B,side(hs,2),0,3.6,7.2);
 for(let i=0;i<4;i++){if(i!==3&&i!==2)mudLines(B,side(hs,i),-hs,hs,H-.8);const c=P(side(hs,i),0,0,.06);box(B,'brick_red',2*hs+.12,.5,.12,c[0],H-.8,c[2],i%2?PI/2:0,'')}
 for(const i of[2,3])fill(B,'door_wood',side(hs,i),horse(i===3?3:0,0),-1.55);
 sqFloor(B,'tapial|0.72',hs,H);sqCrown(B,'tapial',hs,H,MPB,MMT,5,MMP)});
// 丸屋根の部屋(クッバ): 7m角・高さ6m の白い胴、馬蹄形の窓と戸口、上に八角のドラム
part('ck_me_qubba','丸屋根の部屋(クッバ)','白い漆喰の四角い部屋(7m角・高さ6m)。表に馬蹄形の戸口、ほかの面に窓、上に煉瓦の帯と八角のドラム(高さ1.4m)',MT,B=>{const hs=3.5;
 sqBody(B,'plaster',hs,0,6,i=>i===0?[{...horse(0,0,1.8,1.9),door:true}]:[horse(0,2.2,1,3.2)],.4);fill(B,'door_wood',side(hs,0),horse(0,0,1.8,1.9),-.4);
 for(let i=0;i<4;i++){const c=P(side(hs,i),0,0,.06);box(B,'brick_red',2*hs+.12,.35,.12,c[0],5.6,c[2],i%2?PI/2:0,'')}
 sqFloor(B,'plaster|0.8',hs,6);ring(B,'plaster|0.95',3.1,3.1,6,7.4,8,{ph:PH(8)})});
part('ck_me_dome','白い丸屋根','白い漆喰の丸屋根(半径3.1m)と金の頂の飾り。クッバの上に',MT,B=>{dome(B,'plaster',3.1,16,.95);finial(B,3.1*.95-.05)});
// 中庭の池: 16×4m の水面と大理石の縁
part('ck_me_pool','中庭の池','中庭の長い池(16×4m)。大理石の縁(幅0.6m・高さ0.3m)と水面',MT,B=>{const a=8,b=2,e=.6,h=.3;
 quad(B,'water',[-a,h-.12,-b],[a,h-.12,-b],[a,h-.12,b],[-a,h-.12,b],[0,-1,0]);
 for(const [x0,x1,z0,z1] of[[-a-e,a+e,b,b+e],[-a-e,a+e,-b-e,-b],[-a-e,-a,-b,b],[a,a+e,-b,b]])box(B,'marble',x1-x0,h,z1-z0,(x0+x1)/2,0,(z0+z1)/2,0,'b')});
// 中庭の回廊: 幅12m・奥行き3m・高さ5m。表に3つの尖頭アーチ(大理石の細い柱)、裏は壁、赤い瓦の片流れ屋根
part('ck_me_portico','中庭の回廊','中庭に向く回廊(幅12m・奥行き3m・高さ5m)。表に3つの尖頭アーチと大理石の細い柱、裏は白い壁、赤い瓦の片流れ屋根',MT,B=>{const w=6,d=3,H=5;
 const f=FZ(0),A=[-4,0,4].map(u=>({u0:u-1.6,u1:u+1.6,v0:0,vs:2.6,a:'p'}));wallFace(B,'plaster',f,-w,w,0,H,A);A.forEach(h=>reveal(B,'plaster|0.8',f,h,.4,0,false));
 for(const u of[-2,2])box(B,'marble',.3,2.6,.3,u,0,-.2,0,'b');
 quad(B,'plaster|0.85',[w,0,-d],[-w,0,-d],[-w,H,-d],[w,H,-d],[0,H/2,0]);for(const s of[-1,1])quad(B,'plaster|0.9',[s*w,0,0],[s*w,0,-d],[s*w,H,-d],[s*w,H,0],[0,H/2,-d/2]);
 quad(B,'plaster|0.75',[-w,H-2,-.4],[w,H-2,-.4],[w,H-2,-d],[-w,H-2,-d],[0,H,-d/2]);
 quad(B,'tile_red',[-w-.3,H,.6],[w+.3,H,.6],[w+.3,H+1.2,-d-.1],[-w-.3,H+1.2,-d-.1],[0,0,-d/2]);
 quad(B,'tile_red|0.6',[w+.3,H,.6],[-w-.3,H,.6],[-w-.3,H+1.2,-d-.1],[w+.3,H+1.2,-d-.1],[0,H+5,-d/2])});

// ==================== U インドの砂岩の城 ====================
// 城壁: 高さ12m・上の厚さ6m・外の裾1.5m。外の縁に丸い胸壁(カングラ。幅1.1m・高さ1.4m・厚さ0.6m)、内に低い胸壁
const IH2=12,IT=6,IB=1.5,IPB=.9,IMT=.6,IMP=roundPts(1.1,1.4);
part('ck_in_wall','インドの城壁(一間)','砂岩の城壁(長さ4m・高さ12m・上の厚さ6m・外の裾1.5m)。上は歩廊、外の縁に丸い胸壁(カングラ)2つと狭間、内に低い胸壁',MU,B=>{
 bay(B,{kw:'sandstone',kf:'sandstone|0.72',H:IH2,T:IT,bat:IB});const f=FZ(0);parBand(B,'sandstone',f,-2,2,IH2,IPB,IMT);
 for(const u of[-1,1])mer(B,'sandstone',f,u,IH2+IPB,IMP,IMT);slit(B,f,0,IH2+.15,.16,.5)});
part('ck_in_wall_end','インドの城壁の端','城壁の端の断面(台形の板・両面)と胸壁の腰の端',MU,B=>{bayEnd(B,'sandstone|0.88',IH2,IT,IB);plate(B,'sandstone|0.8',[[0,IH2],[0,IH2+IPB],[-IMT,IH2+IPB],[-IMT,IH2]],[0,0,0],[0,0,1],Y)});
// 丸い稜堡(ブルジ): 上の半径7m・下8.5m・高さ12m。2段の狭間、上に丸い胸壁の輪、床
part('ck_in_burj','インドの丸い稜堡(ブルジ)','砂岩の丸い稜堡(上の半径7m・下の半径8.5m・高さ12m・20角)。2段の狭間、上に丸い胸壁の輪と床',MU,B=>{const R=7,n=20;
 ring(B,'sandstone',R+1.5,R,0,IH2,n,{ph:PH(n),ks:['sandstone','sandstone|0.94']});
 for(let i=0;i<n;i+=2){const {f,Rc}=facet(R,n,i,0);for(const v of[5,9]){const rr=Rc+1.5*(1-v/IH2)+.04;slit(B,F([f.n[0]*rr,0,f.n[2]*rr],f.u,Y,f.n),0,v,.18,1.0,0)}}
 ringCrown(B,'sandstone',R,n,IH2,IPB,IMT,IMP);disc(B,'sandstone|0.72',R-IMT+.02,n,IH2,PH(n))});
// チャトリ: 3.4m角の台、4本の柱、軒の張り出し(チャッジャ)、丸屋根と頂の飾り
part('ck_in_chhatri','チャトリ(柱と丸屋根の小亭)','砂岩のチャトリ(台3.4m角・柱4本・高さ2.4m・軒の張り出し・丸屋根の半径1.5m・頂の飾り)。城壁や宮殿の屋上に',MU,B=>{
 box(B,'sandstone|0.85',3.4,.4,3.4,0,0,0,0,'b');for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])box(B,'sandstone',.3,2.4,.3,sx*1.35,.4,sz*1.35,0,'');
 box(B,'sandstone|0.9',3.2,.3,3.2,0,2.8,0,0,'');for(let i=0;i<4;i++){const f=side(1.6,i,0);quad(B,'sandstone|0.8',P(f,-1.6,3.1,0),P(f,1.6,3.1,0),P(f,2.2,2.65,.6),P(f,-2.2,2.65,.6),P(f,0,4,-1))}
 ring(B,'sandstone|0.95',1.5,1.5,3.1,3.5,12,{});dome(B,'sandstone',1.5,12,1.0,3.5);finial(B,4.95)});
part('ck_in_jharokha','ジャロカ(張り出し窓)','壁から1m張り出す砂岩の窓(幅2.4m)。下に3段の持ち送り、表と横に3つの尖頭の開口、上に弓なりの屋根(バングラ)',MU,B=>{const w=1.2,d=1.0,y0=0,H=2.2;
 for(const u of[-.8,.8])for(let i=0;i<3;i++)box(B,'sandstone|0.85',.3,.35,(i+1)*d/3,u,-1.05+i*.35,(i+1)*d/6,0,'');
 box(B,'sandstone|0.9',2*w+.2,.25,d+.1,0,y0,d/2,0,'b');
 const f=FZ(d),A=[-.75,0,.75].map(u=>({u0:u-.3,u1:u+.3,v0:.6,vs:1.4,a:'p'}));wallFace(B,'sandstone',f,-w,w,y0,H,A);A.forEach(h=>fill(B,'dark',f,h,-.15));
 for(const s of[-1,1]){const g=F([s*w,0,d/2],[0,0,-s],Y,[s,0,0]);const h={u0:-.25,u1:.25,v0:.6,vs:1.4,a:'p'};wallFace(B,'sandstone|0.92',g,-d/2,d/2,y0,H,[h]);fill(B,'dark',g,h,-.15)}
 const N=6,yr=x=>H+.55-.35*(x/w)*(x/w);for(let i=0;i<N;i++){const x0=-w-.25+(2*w+.5)*i/N,x1=-w-.25+(2*w+.5)*(i+1)/N;
  quad(B,'sandstone|0.88',[x0,yr(x0)-.12,d+.35],[x1,yr(x1)-.12,d+.35],[x1,yr(x1)+.4,d/2],[x0,yr(x0)+.4,d/2],[(x0+x1)/2,0,d/2]);
  quad(B,'sandstone|0.8',[x1,yr(x1)-.12,-.05],[x0,yr(x0)-.12,-.05],[x0,yr(x0)+.4,d/2],[x1,yr(x1)+.4,d/2],[(x0+x1)/2,0,d/2])}
 for(const s of[-1,1]){const x=s*(w+.25);quad(B,'sandstone|0.75',[x,yr(x)-.12,-.05],[x,yr(x)-.12,d+.35],[x,yr(x)+.4,d/2],[x,yr(x)+.4,d/2],[0,yr(x),d/2])}});
// 門(ポール): 幅16m・奥行き10m・高さ16m の砂岩の塊。表から裏へ抜ける尖頭アーチ(幅5m)、上に丸い胸壁
part('ck_in_pol','門(ポール)','砂岩の門の塊(幅16m・奥行き10m・高さ16m)。表から裏へ抜ける尖頭アーチ(幅5m・高さ約10m)、門の戸に鉄の鋲、上に丸い胸壁',MU,B=>{const w=8,d=10,H=16;
 const A={u0:-2.5,u1:2.5,v0:0,vs:6,a:'p'};wallFace(B,'sandstone',FZ(0),-w,w,0,H,[A]);reveal(B,'sandstone|0.8',FZ(0),A,d,0,false);
 wallFace(B,'sandstone|0.92',F([0,0,-d],[-1,0,0],Y,[0,0,-1]),-w,w,0,H,[A]);
 for(const s of[-1,1])quad(B,'sandstone|0.9',[s*w,0,0],[s*w,0,-d],[s*w,H,-d],[s*w,H,0],[0,H/2,-d/2]);
 quad(B,'sandstone|0.72',[-w,H,0],[w,H,0],[w,H,-d],[-w,H,-d],[0,H-3,-d/2]);
 for(const s of[-1,1]){const x=s*1.25,z=-d/2;box(B,'door_wood',2.3,9.6,.25,x+s*1.1,0,z-.12-s*0,s>0?.7:-.7,'b');}
 for(let i=0;i<3;i++)for(const s of[-1,1])box(B,'dark',.12,.12,.3,s*.9,2+i*1.6,-d/2+.9,0,'');
 const f=FZ(0);parBand(B,'sandstone',f,-w,w,H,IPB,IMT);for(let j=0;j<8;j++)mer(B,'sandstone',f,-w+1+2*j,H+IPB,IMP,IMT);
 const fb=F([0,0,-d],[-1,0,0],Y,[0,0,-1]);parBand(B,'sandstone',fb,-w,w,H,.8,.4)});
// 宮殿の胴: 20×10m・高さ10m。2段の小さなアーチの窓、上に低い丸い胸壁、平らな屋上
part('ck_in_palace','宮殿の胴','砂岩の宮殿の胴(20×10m・高さ10m)。表に2段のアーチの窓、裏と横に窓、上に低い丸い胸壁の帯と平らな屋上',MU,B=>{const w=10,d=5,H=10;
 const win=v=>[-8,-4,0,4,8].map(u=>({u0:u-.5,u1:u+.5,v0:v,vs:v+1.1,a:'p'}));
 for(const [f,hw,Hs] of[[FZ(d),w,[...win(2),...win(6)]],[F([0,0,-d],[-1,0,0],Y,[0,0,-1]),w,win(6)],[F([w,0,0],[0,0,-1],Y,[1,0,0]),d,[{u0:-.5,u1:.5,v0:6,vs:7.1,a:'p'}]],[F([-w,0,0],[0,0,1],Y,[-1,0,0]),d,[{u0:-.5,u1:.5,v0:6,vs:7.1,a:'p'}]]]){
  wallFace(B,'sandstone',f,-hw,hw,0,H,Hs);Hs.forEach(h=>hole(B,'sandstone|0.8',f,h,.4))}
 quad(B,'sandstone|0.72',[-w,H,-d],[w,H,-d],[w,H,d],[-w,H,d],[0,H-1,0]);
 for(const [f,hw] of[[FZ(d),w],[F([0,0,-d],[-1,0,0],Y,[0,0,-1]),w],[F([w,0,0],[0,0,-1],Y,[1,0,0]),d],[F([-w,0,0],[0,0,1],Y,[-1,0,0]),d]]){parBand(B,'sandstone',f,-hw,hw,H,.5,.35);for(let u=-hw+.75;u<hw;u+=1.5)mer(B,'sandstone',f,u,H+.5,roundPts(.7,.8),.35)}
 quad(B,'sandstone|0.85',[-w,4.6,d+.02],[w,4.6,d+.02],[w,4.9,d+.02],[-w,4.9,d+.02],[0,4.7,0])});
// 岩の台: 幅64m・奥行き48m・高さ8m の岩の丘の上の平ら。裾広がり4m
part('ck_in_rock','城の岩の台','城の下の岩の台(上の面64×48m・高さ8m・裾4m)。斜めの岩肌と平らな上の面。表の真ん中に門への坂(幅8m)',MU,B=>{const a=32,b=24,H=8,s=4,g=4;
 const k='sandstone|0.62';
 quad(B,k,[-a-s,0,b+s],[-g,0,b+s],[-g,H,b],[-a,H,b],[0,H/2,0]);quad(B,k,[g,0,b+s],[a+s,0,b+s],[a,H,b],[g,H,b],[0,H/2,0]);
 quad(B,k+'5',[a+s,0,-b-s],[-a-s,0,-b-s],[-a,H,-b],[a,H,-b],[0,H/2,0]);
 for(const sx of[-1,1])quad(B,k+'5',[sx*(a+s),0,sx>0?b+s:-b-s],[sx*(a+s),0,sx>0?-b-s:b+s],[sx*a,H,sx>0?-b:b],[sx*a,H,sx>0?b:-b],[0,H/2,0]);
 quad(B,'earth',[-a,H,-b],[a,H,-b],[a,H,b],[-a,H,b],[0,H-1,0]);
 // 坂: 表の切れ目を地面から上へ
 quad(B,'flag_rough',[-g,0,b+s+14],[g,0,b+s+14],[g,H,b],[-g,H,b],[0,H+5,b+s+5]);
 for(const sx of[-1,1])quad(B,k,[sx*g,0,b+s],[sx*g,0,b+s+14],[sx*g,H,b],[sx*g,H,b],[-sx*3,H/2,b+s])});

// ==================== 組む建物 ====================
// クレムリンの塔を組む(門の塔か、隅・途中の塔)。返り値は L に足した
function ruTower(L,r,{x=0,z=0,a=0,gate=false,tall=true}){const T=[{key:gate?'ck_ru_tower_gate':'ck_ru_tower',x:0,y:0,z:0,ry:0},{key:'ck_ru_tier',x:0,y:RTH,z:0,ry:0}];
 if(tall){const two=r()<.5;let y=RTH+6;if(two){T.push({key:'ck_ru_tier',x:0,y,z:0,ry:0});y+=6}T.push({key:'ck_ru_oct',x:0,y,z:0,ry:0},{key:'ck_ru_tent',x:0,y:y+5,z:0,ry:0})}
 else T.push({key:'ck_ru_tent_low',x:0,y:RTH+6,z:0,ry:0});put(L,T,x,z,a)}
// 城壁を区間 [s0,s1](局所の x)に一間4mで並べる。端は ends で閉じる
function runBays(L,key,{s0,s1,z,a=0,end=null,cx=0,cz=0}){const T=[],n=Math.round((s1-s0)/4);for(let i=0;i<n;i++)T.push({key,x:s0+2+4*i,y:0,z,ry:0});
 if(end){T.push({key:end,x:s0,y:0,z,ry:0},{key:end,x:s1,y:0,z,ry:0})}put(L,T,cx,cz,a)}
addHouse('cb_ru_tower','クレムリンの門の塔(部品で組む)','赤煉瓦の門の塔(12m角・高さ16mの胴にトンネルと時計、上の段1〜2つ・八角の段・高さ14mの緑の八角すいの屋根)。両脇に燕尾の歯の城壁3〜5間',r=>{
 const L=[],k=3+Math.floor(r()*3);ruTower(L,r,{gate:true});for(const s of[1,-1])runBays(L,'ck_ru_wall',{s0:s>0?5:-5-4*k,s1:s>0?5+4*k:-5,z:1});
 L.push({key:'ck_ru_wall_end',x:5+4*k,y:0,z:1,ry:0},{key:'ck_ru_wall_end',x:-5-4*k,y:0,z:1,ry:0});return{L,size:{w:2*(5+4*k)+4,d:14,h:RTH+12+5+15}}});
addHouse('cb_ru_wall','クレムリンの城壁と塔(部品で組む)','燕尾の歯の赤煉瓦の城壁を一間4mで並べ、真ん中に途中の塔(胴・上の段・低い四角すいの屋根)。両端に端',r=>{
 const L=[],k=4+Math.floor(r()*3);ruTower(L,r,{tall:false});for(const s of[1,-1])runBays(L,'ck_ru_wall',{s0:s>0?5:-5-4*k,s1:s>0?5+4*k:-5,z:1});
 L.push({key:'ck_ru_wall_end',x:5+4*k,y:0,z:1,ry:0},{key:'ck_ru_wall_end',x:-5-4*k,y:0,z:1,ry:0});return{L,size:{w:2*(5+4*k)+4,d:14,h:RTH+6+10}}});
addHouse('cb_ru_kremlin','クレムリン(部品で組む)','60m角を燕尾の歯の城壁で囲み、角に塔4つ、表の真ん中に高い門の塔、横の真ん中に途中の塔、中に白い大聖堂と5つの金のねぎ坊主',r=>{
 const L=[],E=30,W=31;
 for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])ruTower(L,r,{x:sx*E,z:sz*E,tall:r()<.35});
 ruTower(L,r,{x:0,z:W-2.25,gate:true});
 const side=r()<.5;if(side)for(const s of[1,-1])ruTower(L,r,{x:s*(W-2.25),z:0,a:s*PI/2,tall:false});
 // 表(門の両脇)・裏・横
 for(const s of[1,-1])runBays(L,'ck_ru_wall',{s0:s>0?5:-24,s1:s>0?24:-5,z:W});
 runBays(L,'ck_ru_wall',{s0:-24,s1:24,z:W,a:PI});
 for(const s of[1,-1]){if(side){runBays(L,'ck_ru_wall',{s0:-24,s1:-5,z:W,a:s*PI/2});runBays(L,'ck_ru_wall',{s0:5,s1:24,z:W,a:s*PI/2})}else runBays(L,'ck_ru_wall',{s0:-24,s1:24,z:W,a:s*PI/2})}
 // 大聖堂
 const cz=-6;L.push({key:'ck_ru_cath',x:0,y:0,z:cz,ry:0},{key:'ck_ru_drum_big',x:0,y:12,z:cz,ry:0},{key:'ck_ru_onion_big',x:0,y:17,z:cz,ry:0});
 for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])L.push({key:'ck_ru_drum',x:sx*4,y:12,z:cz+sz*4,ry:0},{key:'ck_ru_onion',x:sx*4,y:16,z:cz+sz*4,ry:0});
 return{L,size:{w:2*E+14,d:2*E+14,h:RTH+12+5+15}}});
// イスラームの城塞
addHouse('cb_me_gate','曲がり入口の門と城壁(部品で組む)','版築の曲がり入口の門の塔(横から入って内へ抜ける)。両脇に尖った胸壁の城壁、途中に四角い塔',r=>{
 const L=[{key:'ck_me_gate',x:0,y:0,z:3,ry:0}],k=2+Math.floor(r()*2);
 for(const s of[1,-1]){runBays(L,'ck_me_wall',{s0:s>0?6:-6-4*k,s1:s>0?6+4*k:-6,z:0});const tx=s*(6+4*k+4);L.push({key:'ck_me_tower',x:tx,y:0,z:-1.5,ry:0});
  runBays(L,'ck_me_wall',{s0:s>0?6+4*k+8:-6-4*k-16,s1:s>0?6+4*k+16:-6-4*k-8,z:0});L.push({key:'ck_me_wall_end',x:s*(6+4*k+16),y:0,z:0,ry:0})}
 return{L,size:{w:2*(6+4*k+16)+4,d:16,h:15}}});
addHouse('cb_me_alcazaba','アルカサバ(イスラームの城塞・部品で組む)','52×40mを版築の城壁で囲み、角に四角い塔4つ、表に曲がり入口の門、中に長い池・両側の回廊・奥の丸屋根の部屋',r=>{
 const L=[],FZW=18,SX=24;
 for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])L.push({key:'ck_me_tower',x:sx*26,y:0,z:sz*20,ry:0});
 L.push({key:'ck_me_gate',x:0,y:0,z:FZW,ry:0});
 runBays(L,'ck_me_wall',{s0:6,s1:22,z:FZW});runBays(L,'ck_me_wall',{s0:-22,s1:-6,z:FZW});runBays(L,'ck_me_wall',{s0:-22,s1:22,z:FZW,a:PI});
 for(const s of[1,-1])runBays(L,'ck_me_wall',{s0:-16,s1:16,z:SX,a:s*PI/2});
 L.push({key:'ck_me_pool',x:0,y:0,z:1,ry:0},{key:'ck_me_qubba',x:0,y:0,z:-9,ry:0},{key:'ck_me_dome',x:0,y:7.4,z:-9,ry:0});
 const por=r()<.7;if(por)for(const s of[1,-1])L.push({key:'ck_me_portico',x:s*13,y:0,z:1,ry:-s*PI/2});
 return{L,size:{w:62,d:50,h:16}}});
// インドの砂岩の城
addHouse('cb_in_pol','インドの門(ポール)と稜堡(部品で組む)','砂岩の門(幅16m・高さ16m・尖頭アーチ)の両脇に丸い稜堡、外へ城壁(丸い胸壁)。門の上にチャトリ2つ、アーチの上にジャロカ',r=>{
 const L=[{key:'ck_in_pol',x:0,y:0,z:2,ry:0}],k=2+Math.floor(r()*3);
 for(const s of[1,-1]){L.push({key:'ck_in_burj',x:s*13,y:0,z:0,ry:0});runBays(L,'ck_in_wall',{s0:s>0?18:-18-4*k,s1:s>0?18+4*k:-18,z:0});L.push({key:'ck_in_wall_end',x:s*(18+4*k),y:0,z:0,ry:0})}
 for(const s of[1,-1])L.push({key:'ck_in_chhatri',x:s*5.5,y:16,z:-3,ry:0});
 if(r()<.8)L.push({key:'ck_in_jharokha',x:0,y:12,z:2,ry:0});
 return{L,size:{w:2*(18+4*k)+4,d:22,h:22}}});
addHouse('cb_in_fort','インドの岩山の城(部品で組む)','岩の台(64×48m・高さ8m)の上を丸い稜堡と砂岩の城壁で囲み、表に門(ポール)、奥に宮殿の胴(ジャロカとチャトリ)',r=>{
 const L=[{key:'ck_in_rock',x:0,y:0,z:0,ry:0}],Y0=8,a=28,b=20;
 const T=[];for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])T.push({key:'ck_in_burj',x:sx*a,y:0,z:sz*b,ry:0});
 T.push({key:'ck_in_pol',x:0,y:0,z:b+2,ry:0});
 // 表: 門の脇から稜堡まで / 裏 / 横(稜堡の中から中へ差し込む)
 runBays(T,'ck_in_wall',{s0:8,s1:24,z:b});runBays(T,'ck_in_wall',{s0:-24,s1:-8,z:b});runBays(T,'ck_in_wall',{s0:-24,s1:24,z:b,a:PI});
 for(const s of[1,-1])runBays(T,'ck_in_wall',{s0:-16,s1:16,z:a,a:s*PI/2});
 const mid=r()<.6;if(mid)T.push({key:'ck_in_burj',x:0,y:0,z:-b,ry:0});
 T.push({key:'ck_in_palace',x:-6,y:0,z:-8,ry:0});const nj=2+Math.floor(r()*2);for(let i=0;i<nj;i++)T.push({key:'ck_in_jharokha',x:-6-6+6*i,y:6,z:-3,ry:0});
 T.push({key:'ck_in_chhatri',x:-14,y:10,z:-11,ry:0},{key:'ck_in_chhatri',x:2,y:10,z:-11,ry:0});
 for(const s of[1,-1])T.push({key:'ck_in_chhatri',x:s*5.5,y:16,z:b+2-3,ry:0});
 T.forEach(it=>L.push({...it,y:(it.y||0)+Y0}));return{L,size:{w:84,d:70,h:Y0+22}}});

export const CASTLE5_BUILDINGS=['cb_ru_tower','cb_ru_wall','cb_ru_kremlin','cb_me_gate','cb_me_alcazaba','cb_in_pol','cb_in_fort'];
for(const id of CASTLE5_BUILDINGS)CASTLE_BUILDINGS.push(id);
