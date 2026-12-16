// 城の部品キット 第3便(12-17・項目 c-castle と m-unity)。
// 12-17 ユーザー「1」(城を写真と見比べる)への対応。部品で組む城の建物22種を写真と見比べて、足りなかった物を足す
// (第1便・第2便の部品と組む決まり、城の自動生成 castle_gen2/castle_build2 は変えない。足すだけ)。
//   N 堀と水     … 水の堀(一間・角)、丸い塔(大)と門の建屋の水の中の根、石の橋(2つのアーチ)
//   O 翼棟       … 石の3階建ての翼棟(壁の一間・戸口の一間・屋根の一間・妻壁)
// 写真と見比べて分かった事(形と割合だけを見た。写真の絵は使わない):
//   ① 水の堀が無い(カルマル城・エーレブルー城・マルメヒュース城: 城壁と塔の根元が水から立つ。岸は石積み)
//   ② 丸い塔が細い(カルマル・エーレブルー・サンタンジェロ城・ゴンダールの城: 太く低い塔)→ 水城の角の塔は段を2つにして太く見せる
//   ③ 館が1階の礼拝堂のような箱だけ(エーレブルー・カルマル・フレデリクスボー: 窓の列がそろった3階建ての翼棟)→ 翼棟の部品
//   ④ 屋根の色が壁の石に近い(写真の屋根は濃いスレートか赤い瓦)→ 水城だけ写真集のスレートの絵(slate_bk_nail)を試す(既定の見た目は変えない)
//   ⑤ 堀に石の橋脚の橋(マルメヒュース)→ 石の橋
// 写真: ユーザーの iPhone の画面写し(城の画像検索。プロジェクトの uploads)と、ドライブの写真集(欧州の村と城の丘)。
// 約束は第1便と同じ: 単位m・+Y が上・表(城の外・建物の外)は +Z・外から見える面だけ・開口は奥を dark でふさぐ。
import {CK,CASTLE_BUILDINGS} from './castle_parts1.js';
import {box,ring,plate,X,Y,part,addHouse} from './fantasy_kit1.js';
const {PI,LW,WT,SH,KH,F,P,FZ,quad,wallFace,reveal,fill,hole,pick,roundTower,wallRun}=CK;
const CC=()=>CK.cc();
const MN='城の部品: 堀と水',MO='城の部品: 翼棟(石の3階建て)';
// 厚みのある板(屋根板): 表の四角 a,b,c,d(ref の反対へ向く)と、厚さ t の裏・4つの小口(第2便と同じ作り)
const slab=(B,k,a,b,c,d,ref,t=.12,k2=k+'|0.6')=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n);n=n.map(x=>x/l);
 const m=[(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2];if((ref[0]-m[0])*n[0]+(ref[1]-m[1])*n[1]+(ref[2]-m[2])*n[2]>0)n=n.map(x=>-x);
 const o=p=>[p[0]-n[0]*t,p[1]-n[1]*t,p[2]-n[2]*t],A=o(a),Bq=o(b),C=o(c),D=o(d),mid=[m[0]-n[0]*t/2,m[1]-n[1]*t/2,m[2]-n[2]*t/2],out=[m[0]+n[0]*9,m[1]+n[1]*9,m[2]+n[2]*9];
 quad(B,k,a,b,c,d,mid);quad(B,k2,A,Bq,C,D,out);for(const [p,q,P2,Q] of[[a,b,A,Bq],[b,c,Bq,C],[c,d,C,D],[d,a,D,A]])quad(B,k2,p,q,Q,P2,mid)};

// ==================== N 堀と水 ====================
// 堀の寸法: 城壁の裾広がりの足(壁の真ん中から2m外)から幅8m。水面は地面の1.2m下。岸は石積みで水の下0.4mまで見せる
const MW=8,WL=-1.2,BL=-1.6,GW=2.3;// 堀の幅・水面・岸の下の端・外の岸の上の草地の幅
// 外の岸(堀の外の縁): 石積みの面(城の方を向く)・地面と同じ高さの縁石・草地・草地の端の土
function outerBank(B,f,u0,u1){wallFace(B,'stone_cut',f,u0,u1,BL,0);
 const a=P(f,u0,0,0),b=P(f,u1,0,0),a1=P(f,u0,0,-.7),b1=P(f,u1,0,-.7),a2=P(f,u0,0,-.7-GW),b2=P(f,u1,0,-.7-GW);
 quad(B,'stone_cut|0.9',a,b,b1,a1,[a[0],-3,a[2]]);quad(B,'grass',a1,b1,b2,a2,[a1[0],-3,a1[2]]);
 const c=P(f,u0,-.4,-.7-GW),d=P(f,u1,-.4,-.7-GW);quad(B,'earth',a2,b2,d,c,P(f,(u0+u1)/2,-.2,0))}
part('ck_moat','水の堀(一間)','城壁の外の水の堀(長さ4m・幅8m)。城の側の岸は荒石の石積み、外の岸は切石の石積みと縁石と草地。水面は地面の1.2m下',MN,B=>{
 quad(B,'water',[-LW/2,WL,0],[LW/2,WL,0],[LW/2,WL,MW],[-LW/2,WL,MW],[0,-5,MW/2]);
 wallFace(B,'rubble',FZ(0),-LW/2,LW/2,BL,0);
 outerBank(B,F([0,0,MW],X,Y,[0,0,-1]),-LW/2,LW/2)});
part('ck_moat_corner','水の堀(角)','堀の角の8m四方の水と、外の岸の L 字の石積み・縁石・草地(草地の角の四角も)',MN,B=>{
 quad(B,'water',[0,WL,0],[MW,WL,0],[MW,WL,MW],[0,WL,MW],[MW/2,-5,MW/2]);
 outerBank(B,F([0,0,MW],X,Y,[0,0,-1]),0,MW+.7);outerBank(B,F([MW,0,0],[0,0,1],Y,[-1,0,0]),0,MW+.7);
 const e=MW+.7,g=e+GW;quad(B,'grass',[e,0,e],[g,0,e],[g,0,g],[e,0,g],[e,-3,e]);
 quad(B,'earth',[e,0,g],[g,0,g],[g,-.4,g],[e,-.4,g],[e+1,-.2,g-1]);quad(B,'earth',[g,0,e],[g,0,g],[g,-.4,g],[g,-.4,e],[g-1,-.2,e+1])});
part('ck_moat_footing_round','丸い塔(大)の水の中の根','角の丸い塔(大)の裾広がりの下から水の中へ続く荒石の根(半径5m・高さ1.6m)。塔が水から立つ',MN,B=>{
 ring(B,'rubble',5.0,4.9,BL,0,24)});
part('ck_moat_footing_gate','門の建屋の水の中の根','門の建屋の表(堀へ2m出る所)の下から水の中へ続く荒石の根(幅8.2m・出2.1m・高さ1.6m)',MN,B=>{
 box(B,'rubble',8.2,-BL,2.2,0,BL,1.05,0,'b')});
part('ck_moat_bridge','石の橋(堀に架ける)','門から堀の外の岸へ架ける石の橋(長さ6m・幅4.4m)。2つの半円アーチと真ん中の橋脚、石畳の路面、腰の高さの欄干',MN,B=>{
 const W=2.2,H=[{u0:.35,u1:2.65,v0:BL,vs:-1.3,a:'r'},{u0:3.35,u1:5.65,v0:BL,vs:-1.3,a:'r'}];
 for(const s of[1,-1]){const f=F([s*W,0,0],[0,0,1],Y,[s,0,0]);wallFace(B,'stone_cut',f,0,6,BL,0,H)}
 H.forEach(h=>reveal(B,'stone_cut|0.8',F([W,0,0],[0,0,1],Y,[1,0,0]),h,2*W,0,false));
 quad(B,'cobble',[-W,0,0],[W,0,0],[W,0,6],[-W,0,6],[0,-3,3]);
 for(const s of[1,-1])box(B,'stone_cut|0.9',.4,.9,6,s*(W-.2),0,3,0,'b')});

// ==================== O 翼棟(石の3階建て) ====================
// 壁の真ん中の線は奥行きの真ん中から WD。表の面はその 0.5m 外(館 ck_h_* と同じ置き方)。1階3.4m×3=10.2m
const WD=4.5,WH=10.2,EZ=WD+.5+.45,EY=WH-.4,RY=EY+EZ;// 軒の出・軒の高さ・棟の高さ(勾配45度)
const FLOORS=[3.4,6.8];
function wingWall(B,H){const f=FZ(.5);wallFace(B,'stone_cut',f,-LW/2,LW/2,0,WH,H);
 H.forEach(h=>h.door?(reveal(B,'stone_cut|0.75',f,h,.9,0,false),fill(B,'door_wood',f,h,-.9)):(hole(B,'stone_cut|0.8',f,h,.45),h.v0>.5&&box(B,'stone_cut|0.9',h.u1-h.u0+.3,.12,.22,(h.u0+h.u1)/2,h.v0-.12,.6,0,'')));
 quad(B,'rubble|0.9',[-LW/2,WH,-.5],[LW/2,WH,-.5],[LW/2,WH,.5],[-LW/2,WH,.5],[0,0,0]);
 for(const y of FLOORS)box(B,'stone_cut|0.9',LW,.18,.15,0,y,.57,0,'');box(B,'stone_cut|0.9',LW,.3,.35,0,WH-.3,.67,0,'')}
const winRow=(u=0)=>[{u0:u-.45,u1:u+.45,v0:1.1,v1:2.5},{u0:u-.55,u1:u+.55,v0:4.2,v1:6.1},{u0:u-.55,u1:u+.55,v0:7.6,v1:9.4}];
part('ck_wing_wall','翼棟の壁(一間・3階の窓)','石の3階建ての翼棟の壁(幅4m・高さ10.2m)。各階に縦長の窓と窓台、階ごとの帯石、上の軒の蛇腹',MO,B=>wingWall(B,winRow()));
part('ck_wing_door','翼棟の壁(一間・戸口)','1階に半円アーチの戸口(幅1.5m)、2階と3階に窓',MO,B=>wingWall(B,[{u0:-.75,u1:.75,v0:0,vs:2.1,a:'r',door:1},...winRow().slice(1)]));
part('ck_wing_roof','翼棟の屋根(一間)','勾配45度の切妻屋根の一間(幅4m)。軒は壁から0.45m出る。棟に棟包み',MO,B=>{
 for(const s of[1,-1])slab(B,'slate',[-LW/2,EY,s*EZ],[LW/2,EY,s*EZ],[LW/2,RY,0],[-LW/2,RY,0],[0,EY-3,0]);
 box(B,'slate|0.8',LW,.2,.35,0,RY-.08,0,0,'')});
part('ck_wing_gable','翼棟の妻壁','翼棟の端の妻壁(幅10m)。各階に2つの窓、帯石、三角の壁と屋根裏の小窓',MO,B=>{const W=WD+.5,f=FZ(.5),H=[...winRow(-2.2),...winRow(2.2)];
 wallFace(B,'stone_cut',f,-W,W,0,WH,H);H.forEach(h=>{hole(B,'stone_cut|0.8',f,h,.45);box(B,'stone_cut|0.9',h.u1-h.u0+.3,.12,.22,(h.u0+h.u1)/2,h.v0-.12,.6,0,'')});
 for(const y of FLOORS)for(const sx of[-1,1])box(B,'stone_cut|0.9',W-.02,.18,.15,sx*(W/2+.01),y,.57,0,'');// 帯石は2つに分けて積む(一本石にしない)
 plate(B,'stone_cut',[[-W,WH],[W,WH],[0,RY-.06]],[0,0,.5],X,Y);plate(B,'dark',[[-.4,WH+1.3],[.4,WH+1.3],[.4,WH+2.5],[-.4,WH+2.5]],[0,0,.52],X,Y)});
// 翼棟を並べる(真ん中 x,z・一間の数 n)。表は +Z。戸口は真ん中の一間
function wing(L,{x=0,z=0,n=4}={}){const W=n*LW,d=Math.floor(n/2);
 for(let i=0;i<n;i++){const u=x-W/2+LW/2+i*LW;L.push({key:i===d?'ck_wing_door':'ck_wing_wall',x:u,y:0,z:z+WD,ry:0},{key:'ck_wing_wall',x:u,y:0,z:z-WD,ry:PI},{key:'ck_wing_roof',x:u,y:0,z,ry:0})}
 L.push({key:'ck_wing_gable',x:x-W/2+.5,y:0,z,ry:-PI/2},{key:'ck_wing_gable',x:x+W/2-.5,y:0,z,ry:PI/2});return W}
const put=(L,list,cx,cz,a)=>{const c=Math.cos(a),s=Math.sin(a);list.forEach(it=>L.push({...it,x:cx+it.x*c+it.z*s,z:cz-it.x*s+it.z*c,ry:(it.ry||0)+a}))};

addHouse('cb_wing','翼棟(部品で組む・石の3階建て)','石の3階建ての翼棟: 一間3〜6・各階の窓の列・帯石・半円アーチの戸口・妻壁2つ・勾配45度の屋根。半分の建物は表の角に階段の丸い塔(小)',r=>{
 const L=[],n=3+Math.floor(r()*4),W=wing(L,{n});
 if(r()<.5){const T=[];roundTower(T,r,{tag:'rt3',n:3,batter:false});put(L,T,W/2-.8,WD+1.2,0)}
 return{L,size:{w:W+4,d:2*(WD+.5)+6,h:RY+4}}});

// 水城: 40m角の城(各面8間)を水の堀で囲む。角の塔は太く低い丸い塔(大・段2)、奥と右の壁沿いに石の3階建ての翼棟、
// 門は跳ね橋か石の橋。欧州の文化(屋根が slate の文化)では屋根に写真集のスレートの絵を貼る(この建物だけ)
addHouse('cb_moat_castle','水城(堀で囲む城・部品で組む)','40m角の城壁(各面8間)と角の太く低い丸い塔4本を幅8mの水の堀で囲む。門の建屋は跳ね橋か石の橋で外の岸へ。奥と右の壁沿いに石の3階建ての翼棟、中庭に井戸と小屋',r=>{
 const L=[],c=CC(),E=20,top=c.over?'par':pick(r,['par','par','machi']);
 for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])roundTower(L,r,{x:sx*(E-.08),z:sz*(E-.08),tag:'rt4',n:2,batter:true});
 wallRun(L,r,{x:0,z:E,ry:0,n:8,top,exclude:[3,4],batter:true});wallRun(L,r,{x:0,z:-E,ry:PI,n:8,top,batter:true});
 wallRun(L,r,{x:E,z:0,ry:PI/2,n:8,top,batter:true});wallRun(L,r,{x:-E,z:0,ry:-PI/2,n:8,top,batter:true});
 // 門(第1便の小さな城と同じ置き方)。橋は跳ね橋か石の橋
 L.push({key:'ck_g_block',x:0,y:0,z:E,ry:0},{key:'ck_portcullis',x:0,y:0,z:E+3.5,ry:0},{key:'ck_g_doors',x:0,y:0,z:E+1.6,ry:0},{key:r()<.5?'ck_drawbridge':'ck_moat_bridge',x:0,y:0,z:E+4,ry:0},{key:'ck_st_slit',x:0,y:6,z:E,ry:0});
 L.push({key:c.over?'ck_st_roof_'+c.roofS:(top==='machi'?'ck_st_machi':'ck_st_par_'+c.merlon),x:0,y:10,z:E,ry:0});
 // 翼棟: 奥の壁沿い(6間・表は中庭へ)と右の壁沿い(4間)。裏の壁は城壁の内の面に付ける
 const zb=-E+WT/2+WD+.5;const A=[];wing(A,{n:6});put(L,A,0,zb,0);
 const Bw=[];wing(Bw,{n:4});put(L,Bw,E-WT/2-WD-.5,2,-PI/2);
 L.push({key:'ck_well',x:-6,y:0,z:4,ry:0});for(const x of[-12,-8,8,12])if(r()<.7)L.push({key:'ck_shed',x,y:0,z:E-WT/2,ry:0});
 // 堀: 内の縁は壁の真ん中から2m外(裾広がりの足)、幅8m。各面11間と角4つ。角の塔と門の建屋の下に水の中の根
 const IN=E+2;
 for(const [a,cx,cz] of[[0,0,IN],[PI,0,-IN],[PI/2,IN,0],[-PI/2,-IN,0]])for(let i=0;i<11;i++){const u=-20+i*LW,co=Math.cos(a),s=Math.sin(a);L.push({key:'ck_moat',x:cx+u*co,y:0,z:cz-u*s,ry:a})}
 for(const [sx,sz,a] of[[1,1,0],[1,-1,PI/2],[-1,-1,PI],[-1,1,-PI/2]]){L.push({key:'ck_moat_corner',x:sx*IN,y:0,z:sz*IN,ry:a},{key:'ck_moat_footing_round',x:sx*(E-.08),y:0,z:sz*(E-.08),ry:0})}
 L.push({key:'ck_moat_footing_gate',x:0,y:0,z:IN,ry:0});
 if(c.mats.slate==='slate')L.forEach(it=>it.mat={slate:'slate_bk_nail'});
 const R=IN+MW+.7+GW;return{L,size:{w:2*R,d:2*R,h:30}}});

export const CASTLE3_BUILDINGS=['cb_moat_castle','cb_wing'];
for(const id of CASTLE3_BUILDINGS)CASTLE_BUILDINGS.push(id);
