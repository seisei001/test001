// 街の大きな建物の部品 第4回: 信仰の系統・異世界の族(12-19・項目 m-townparts・仕様 parts_spec.html 0-17-4)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の FaithFantasy(親の基準クラス「物」の派生)。
// 異世界の3つの文化は建て方が根から違うので、文化ごとに形を分ける(塗り替えない):
//   白亜(fant) = 光の神殿: 白い切石と大理石の柱、水晶の頂。小=円堂の祠・中=周りに柱の並ぶ聖堂と光の塔・大=水晶の丸屋根の円堂と尖塔
//   黒い石(dark)= 影の神殿: 黒い石の段の台と黒曜石の方尖塔、溶岩の池、骨の門。小=方尖塔の祠か岩窟・中=3段の段の神殿・大=5段の大神殿か黒い大聖堂
//   木と石(wood)= 森の神殿: 聖なる木と立石の輪、茅と板の堂。小=聖樹と祠・中=石の輪の中の堂と聖樹・大=足場のある大樹と大きな堂と巨石の輪
// 手本(文章の資料・形の考え方だけ): 円堂=デルフォイのトロス・周柱の聖堂=パルテノン・段の神殿=ウルのジッグラト・方尖塔=エジプト・
//   立石の輪=ストーンヘンジ・長い堂=北欧のロングハウス・円い堂=鉄器時代の円形の家。異世界らしさは水晶・溶岩・骨・大樹で出す。
// 材料キー: 白亜 = ashlar_cream(壁)・marble(柱と台)・slate_blue(屋根)・ice(水晶)・glass_fant_crystal(窓)・door_fant_crystal(戸)
//           黒い石 = stone_rough を暗くした色(壁)・obsidian(方尖塔と棘)・roof_dark(屋根)・lava(溶岩)・plaster(骨)・iron(火鉢)・dark(戸口の暗がり)
//           木と石 = bark(幹と根)・leaf(葉)・thatch(茅)・plank(板)・timber(柱)・wall_mossy(苔むした立石)・road_dirt(道)
// 原点: 部品の真ん中の地面・表=+Z・単位m。front=原点から表の端までの長さ(組み方が使う。部品の表に書く)。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {dome} from './townbig_kit3.js';
const PI=Math.PI,TAU=2*PI,Z=[0,0,1];
const quad=(B,k,a,b,c,d)=>{B.two(k,a,b,c);B.two(k,a,c,d)};
const rect=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
const archP=(w,h,n=6)=>{const P=[[-w/2,0],[w/2,0],[w/2,h-w/2]];for(let i=1;i<n;i++){const a=PI*i/n;P.push([w/2*Math.cos(a),h-w/2+w/2*Math.sin(a)])}P.push([-w/2,h-w/2]);return P};
const onZ=(B,k,z,x,y,pts)=>plate(B,k,pts,[x,y,z],X,Y),onX=(B,k,x,z,y,pts)=>plate(B,k,pts,[x,y,z],Z,Y);
const roofZ=(B,k,hw,y0,rise,z0,z1,o=.4)=>[-1,1].forEach(s=>quad(B,k,[s*(hw+o),y0-o*rise/hw,z0],[s*(hw+o),y0-o*rise/hw,z1],[0,y0+rise,z1],[0,y0+rise,z0]));
const roofX=(B,k,hd,y0,rise,x0,x1,o=.4)=>[-1,1].forEach(s=>quad(B,k,[x0,y0-o*rise/hd,s*(hd+o)],[x1,y0-o*rise/hd,s*(hd+o)],[x1,y0+rise,0],[x0,y0+rise,0]));
const gableZ=(B,k,hw,y0,rise,z)=>plate(B,k,[[-hw,0],[hw,0],[0,rise]],[0,y0,z],X,Y);
const gableX=(B,k,hd,y0,rise,x)=>plate(B,k,[[-hd,0],[hd,0],[0,rise]],[x,y0,0],Z,Y);
// 材料
const W='ashlar_cream',M='marble',R='slate_blue',C='ice',GL='glass_fant_crystal',DF='door_fant_crystal',GD='brass';
const S1='stone_rough|0.5',OB='obsidian',RD='roof_dark',LV='lava',BN='plaster',IR='iron',DK='dark';
const BK='bark',LF='leaf',TH='thatch',PL='plank',TM='timber',RS='wall_mossy';
// 水晶(六角の柱と尖り)。y=付け根
const crys=(B,cx,y,cz,r,h,k=C)=>{ring(B,k+'|0.9',r,r*.92,y,y+h*.66,6,{cx,cz});ring(B,k,r*.92,0,y+h*.66,y+h,6,{cx,cz})};
// 柱(礎盤・柱身・柱頭)
const col=(B,k,x,z,y,h,r)=>{box(B,k,r*2.6,.3,r*2.6,x,y,z);ring(B,k,r,r*.88,y+.3,y+h-.4,10,{cx:x,cz:z});box(B,k,r*2.7,.4,r*2.7,x,y+h-.4,z)};
// 段の台(四角)。n段・1段の高さ h・1段ごとに s だけ縮む
const stepsQ=(B,k,w,d,n,h,s)=>{for(let i=0;i<n;i++)box(B,k,w-2*s*i,h,d-2*s*i,0,h*i,0);return n*h};
const stepsR=(B,k,r,n,h,s,o={})=>{for(let i=0;i<n;i++)ring(B,k,r-s*i,r-s*i,h*i,h*(i+1),o.n||20,{cap:true,cx:o.cx||0,cz:o.cz||0});return n*h};
// 一枚岩の棘(四角錐)
const spike=(B,k,x,y,z,r,h)=>ring(B,k,r,0,y,y+h,4,{cx:x,cz:z,ph:PI/4});

// ==================== 白亜(fant)= 光の神殿 ====================
// 小: 円堂の祠(径12.8m・3段の台・柱12本・丸屋根・頂の水晶 高さ16m)
part('ft_S_tholos','光の祠(円堂)','径12.8mの3段の大理石の台、白い切石の円い堂と柱12本、青い屋根の丸屋根、頂に高い水晶(高さ16m)','デルフォイのトロス(円堂)',B=>{
 const fl=stepsR(B,M,6.4,3,.35,.5);ring(B,W,3.4,3.4,fl,fl+6,16);onZ(B,DF,3.36,0,fl,rect(1.6,2.8));
 for(let i=0;i<12;i++){const a=TAU*(i+.5)/12;col(B,M,4.8*Math.cos(a),4.8*Math.sin(a),fl,6,.32)}
 ring(B,M,5.3,5.3,fl+6,fl+6.7,24,{cap:true});dome(B,R,4.9,fl+6.7,{n:20,fin:false});crys(B,0,fl+6.7+4.5,0,.7,4)});
part('ft_S_spring','光の泉の祠(開いた円堂)','径12.8mの3段の台、柱8本と輪の梁だけの開いた円堂、真ん中の台に大きな水晶、梁の上に小さな水晶8つ(高さ9.5m)','デルフォイのトロス(屋根の無い形)',B=>{
 const fl=stepsR(B,M,6.4,3,.35,.5);for(let i=0;i<8;i++){const a=TAU*(i+.5)/8;col(B,M,4.6*Math.cos(a),4.6*Math.sin(a),fl,6,.32);crys(B,4.6*Math.cos(a),fl+6.7,4.6*Math.sin(a),.22,1.4)}
 ring(B,M,5.1,5.1,fl+6,fl+6.7,24,{cap:true});ring(B,M,4.2,4.2,fl+6,fl+6.7,24,{two:true});box(B,M,1.6,1.2,1.6,0,fl,0);crys(B,0,fl+1.2,0,1,6)});
part('ft_S_spire','光の尖塔(小)','3m角の台、八角の白い塔(高さ15m)、大理石の縁と青い尖り屋根、頂に水晶(高さ21.6m)','白亜の街の祠の脇の塔',B=>{
 box(B,M,3,1,3,0,0,0);ring(B,W,1.3,1.1,1,15,8,{ph:PI/8});ring(B,M,1.6,1.6,15,15.6,8,{cap:true,ph:PI/8});ring(B,R,1.4,0,15.6,19,8,{ph:PI/8});crys(B,0,18.6,0,.45,3)});
part('ft_lamp','水晶の灯','大理石の台と細い柱(高さ2.6m)、上に光る水晶','白亜の街の参道の灯',B=>{box(B,M,.5,.4,.5,0,0,0);ring(B,M,.15,.12,.4,2.6,6);crys(B,0,2.6,0,.25,.9)});
part('ft_path8','大理石の参道(8m)','幅3m・長さ8mの大理石の敷石','白亜の街の参道',B=>box(B,'pave_rect|1.1',3,.1,8,0,0,0));
// 中: 周りに柱の並ぶ聖堂(18×28m・前の段2つ)・後陣と水晶の高窓の聖堂
part('ft_M_peri','光の聖堂(周りに柱)','18×28mの大理石の台と前の段、白い堂(12×22m・壁9m)の周りに柱30本、低い切妻の青い屋根と破風、頂と角に水晶(高さ17m)','パルテノン(周柱式の神殿)',B=>{
 box(B,M,18,1.2,28,0,0,0);box(B,M,8,.8,.8,0,0,14.4);box(B,M,8,.4,.8,0,0,15.2);box(B,W,12,9,22,0,1.2,0);onZ(B,DF,11.04,0,1.2,rect(2.4,4.2));
 for(const s of[-1,1])for(let k=0;k<4;k++)onX(B,GL,s*6.04,-7.5+k*5,4,archP(1.4,3.6));
 for(let k=0;k<10;k++){const z=-12.6+k*2.8;col(B,M,-8.2,z,1.2,9,.4);col(B,M,8.2,z,1.2,9,.4)}
 for(let k=1;k<6;k++){const x=-8.2+k*16.4/6;col(B,M,x,12.6,1.2,9,.4);col(B,M,x,-12.6,1.2,9,.4)}
 box(B,M,17.4,1,27.4,0,10.2,0);roofZ(B,R,8.7,11.2,3.2,-13.7,13.7);gableZ(B,M,8.7,11.2,3.2,13.7);gableZ(B,M,8.7,11.2,3.2,-13.7);
 crys(B,0,14.3,13.7,.5,2.6);crys(B,0,14.3,-13.7,.5,2.6);for(const x of[-8.4,8.4])for(const z of[-13.4,13.4])crys(B,x,11.2,z,.3,1.6)});
part('ft_M_apse','光の聖堂(後陣と水晶の高窓)','幅14.8m・長さ27mの白い堂、側廊の低い屋根の上に水晶の高窓、半円の後陣と半丸屋根、前に水晶の丸窓と頂の水晶(高さ17.5m)','白亜の街の聖堂(初期の教会堂の形を水晶で)',B=>{
 box(B,W,14,8,20,0,0,2);box(B,W,10,4,20,0,8,2);for(const s of[-1,1]){quad(B,R,[s*7.4,7.8,-8],[s*7.4,7.8,12.2],[s*5,9.6,12.2],[s*5,9.6,-8]);for(let k=0;k<5;k++)onX(B,GL,s*5.04,-6+k*4,9.8,archP(1.4,1.8))}
 roofZ(B,R,5,12,3.5,-8,12.2);gableZ(B,W,5,12,3.5,12.04);ring(B,W,5,5,0,12,12,{cz:-8,a0:PI,a1:TAU});dome(B,R,5,12,{cz:-8,a0:PI,a1:TAU,fin:false,n:12});
 onZ(B,DF,12.06,0,0,rect(2.4,4));plate(B,GL,[...Array(12)].map((_,i)=>[1.3*Math.cos(TAU*i/12),9.5+1.3*Math.sin(TAU*i/12)]),[0,0,12.08],X,Y);crys(B,0,15.3,12,.5,2.4)});
part('ft_M_tower','光の塔(四角)','5m角の台に4m角の白い塔、開いた鐘の間の中に水晶、青い尖り屋根と頂の水晶(高さ36m)','白亜の街の聖堂の塔',B=>{
 box(B,M,5,2,5,0,0,0);box(B,W,4,20,4,0,2,0);box(B,M,4.6,.6,4.6,0,22,0);for(const x of[-1.6,1.6])for(const z of[-1.6,1.6])box(B,W,.8,5,.8,x,22.6,z);
 crys(B,0,22.6,0,.9,4.4);box(B,M,4.6,.6,4.6,0,27.6,0);ring(B,R,2.6,0,28.2,33.8,8,{ph:PI/8});crys(B,0,33.5,0,.4,2.6)});
part('ft_M_tower_round','光の塔(円い)','径5.2mの円い白い塔、上の方に水晶の帯、大理石の縁と青い円すい屋根、頂の水晶(高さ35m)','白亜の街の聖堂の塔(円塔)',B=>{
 ring(B,W,2.6,2.3,0,26,12);ring(B,C+'|0.9',2.42,2.42,21,23.5,12);ring(B,M,3,3,26,26.6,12,{cap:true});ring(B,R,2.7,0,26.6,32.2,12);crys(B,0,31.9,0,.4,3)});
part('ft_M_gate','光の門(中)','2本の白い塔門と大理石の梁(幅9.6m・高さ9.4m)、上に水晶(高さ12.4m)','白亜の街の聖域の門',B=>{
 for(const x of[-3.6,3.6]){box(B,W,2.4,8,2.4,x,0,0);crys(B,x,9.4,0,.3,1.4)}box(B,M,9.6,1.4,2.6,0,8,0);crys(B,0,9.4,0,.6,3)});
part('ft_M_pool','映しの池(中)','6×10mの大理石の縁の池','白亜の街の聖堂の前の池',B=>{box(B,M,6,.45,.5,0,0,4.75);box(B,M,6,.45,.5,0,0,-4.75);box(B,M,.5,.45,9,-2.75,0,0);box(B,M,.5,.45,9,2.75,0,0);box(B,'water',5,.3,9,0,0,0)});
// 大: 水晶の丸屋根の円堂・大理石の丸屋根と8本の小塔の円堂・前の柱廊・尖塔2種・池・門・敷石
const rot=(B,dk)=>{ring(B,M,13,13,0,1.5,24,{cap:true});ring(B,W,11,11,1.5,15,24);for(let i=0;i<12;i++){const a=TAU*(i+.5)/12,m=11*Math.cos(PI/24)+.04;plate(B,GL,archP(1.8,5),[m*Math.cos(a),4,m*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}
 onZ(B,DF,10.98,0,1.5,rect(3,5.4));ring(B,M,11.6,11.6,15,16,24,{cap:true});ring(B,W,9.5,9.5,16,18,24);return dome(B,dk,9.3,18,{n:24,fin:false})};
part('ft_L_rot_crys','光の大円堂(水晶の丸屋根)','径26mの大理石の台、径22mの白い円堂(壁13.5m)と水晶の窓12、太鼓の上に水晶の丸屋根(径18.6m)、頂の灯と大きな水晶(高さ34.6m)','パンテオンの円堂を水晶の丸屋根で',B=>{
 const t=rot(B,C+'|0.85');ring(B,M,1.8,1.8,t-.2,t+1.8,8);crys(B,0,t+1.8,0,1.1,6)});
part('ft_L_rot_star','光の大円堂(星の小塔)','径26mの大理石の台、径22mの白い円堂、青い屋根の丸屋根の縁に水晶をいただく小塔8本、頂に水晶の灯(高さ36m)','パンテオンの円堂に星形の小塔',B=>{
 const t=rot(B,R);for(let i=0;i<8;i++){const a=TAU*i/8,x=10.6*Math.cos(a),z=10.6*Math.sin(a);ring(B,W,.9,.9,16,20,6,{cx:x,cz:z,cap:true});crys(B,x,20,z,.5,2.6)}
 ring(B,M,2.4,2.4,t-.2,t+1.2,8,{cap:true});crys(B,0,t+1.2,0,1.6,8)});
part('ft_L_portico','光の大神殿の柱廊','22×9mの大理石の台と前の段、2列の柱14本(高さ11m)、破風と青い屋根、頂の水晶(高さ20.4m)','パンテオンの前の柱廊',B=>{
 box(B,M,22,1.5,9,0,0,0);box(B,M,14,1,1,0,0,5);box(B,M,14,.5,1,0,0,6);
 for(let k=0;k<8;k++)col(B,M,-10.5+k*3,3.5,1.5,11,.55);for(const x of[-10.5,-4.5,4.5,10.5]){col(B,M,x,-2.5,1.5,11,.55)}col(B,M,-7.5,-2.5,1.5,11,.55);col(B,M,7.5,-2.5,1.5,11,.55);
 box(B,M,22,1.4,9,0,12.5,0);roofZ(B,R,11,13.9,3.5,-4.5,4.5,.3);gableZ(B,M,11,13.9,3.5,4.5);gableZ(B,M,11,13.9,3.5,-4.5);crys(B,0,17.3,4.5,.6,3)});
part('ft_L_spire_slim','光の尖塔(細い・大)','5m角の台、八角の白い塔(高さ34m)と大理石の露台、上の細い塔と青い尖り屋根、頂の水晶(高さ46.6m)','白亜の街の大神殿の尖塔',B=>{
 box(B,M,5,3,5,0,0,0);ring(B,W,1.9,1.5,3,34,8,{ph:PI/8});ring(B,M,2.4,2.4,34,34.8,8,{cap:true,ph:PI/8});ring(B,W,1.3,1.2,34.8,39,8,{ph:PI/8});ring(B,R,1.5,0,39,44,8,{ph:PI/8});crys(B,0,43.6,0,.5,3)});
part('ft_L_spire_tier','光の尖塔(段の塔・大)','5m角から2m角へ4段に細くなる白い塔、段ごとの角に水晶、青い四角錐の屋根と頂の水晶(高さ44.6m)','白亜の街の大神殿の尖塔(段の塔)',B=>{
 const T=[[5,10],[4,10],[3,10],[2,6]];let y=0;for(const [w,h] of T){box(B,W,w,h,w,0,y,0);y+=h;if(w>2)for(const x of[-1,1])for(const z of[-1,1])crys(B,x*(w/2-.3),y,z*(w/2-.3),.22,1.2)}
 ring(B,R,1.6,0,36,42,4,{ph:PI/4});crys(B,0,41.6,0,.4,3)});
part('ft_L_pool','映しの池(大)','8×16mの大理石の縁の池','白亜の街の大神殿の前の池',B=>{box(B,M,8,.5,.6,0,0,7.7);box(B,M,8,.5,.6,0,0,-7.7);box(B,M,.6,.5,14.8,-3.7,0,0);box(B,M,.6,.5,14.8,3.7,0,0);box(B,'water',6.8,.32,14.8,0,0,0)});
part('ft_L_gate','光の大門','2本の白い塔門(4m角・高さ14m)と大理石の梁、上に大きな水晶(幅16m・高さ22m)','白亜の街の聖域の大門',B=>{
 for(const x of[-6,6]){box(B,W,4,14,4,x,0,0);crys(B,x,17,0,.4,2)}box(B,M,16,3,4,0,14,0);crys(B,0,17,0,1,5)});
part('ft_L_court','大理石の中庭(大)','34×56mの大理石の敷石','白亜の街の大神殿の聖域',B=>box(B,'pave_rect|1.1',34,.06,56,0,0,0));

// ==================== 黒い石(dark)= 影の神殿 ====================
part('dk_S_obel','影の祠(方尖塔)','12m角の3段の黒い石の台、黒曜石の小さな堂と黒い四角錐の屋根、前に黒曜石の方尖塔2本(高さ12.8m)','エジプトの方尖塔と小さな祠',B=>{
 const fl=stepsQ(B,S1,12,12,3,.6,1);box(B,OB,5,4.5,5,0,fl,-1);ring(B,RD,3.8,0,fl+4.5,fl+6.5,4,{ph:PI/4,cz:-1});onZ(B,DK,1.54,0,fl,rect(1.4,2.6));
 for(const x of[-2.8,2.8]){ring(B,OB,.8,.45,fl,12,4,{ph:PI/4,cx:x,cz:2.8});ring(B,GD,.45,0,12,12.8,4,{ph:PI/4,cx:x,cz:2.8})}});
part('dk_S_cave','影の祠(岩窟)','径14mの黒い岩山を彫った祠、柱2本の暗い戸口、頂に黒曜石の棘3本(高さ10m)','カッパドキアとペトラの岩窟',B=>{
 ring(B,S1,7,4,0,7,9,{ph:.3,cap:true});box(B,S1,8,7,1.2,0,0,5.2);onZ(B,DK,5.84,0,0,archP(2.4,3.6));for(const x of[-2.1,2.1])box(B,OB,.8,4.2,.8,x,0,6.2);
 box(B,OB,5.6,.6,1.4,0,4.2,6);spike(B,OB,-2,7,1,.7,2.6);spike(B,OB,2,7,1,.7,2.6);spike(B,OB,0,7,-1,.9,3)});
part('dk_brazier','溶岩の火鉢','鉄の脚と鉢、中に赤い溶岩(高さ1.5m)','影の神殿の火鉢',B=>{ring(B,IR,.25,.25,0,1,6);ring(B,IR,.3,.7,1,1.5,8);ring(B,LV,.62,.62,1.3,1.42,8,{cap:true})});
part('dk_path8','黒い石の参道(8m)','幅3m・長さ8mの黒い平石の敷石','影の神殿の参道',B=>box(B,'flag_rough|0.55',3,.1,8,0,0,0));
// 中: 3段の段の神殿・黒い堂(控え壁の棘)
part('dk_M_zig','影の神殿(3段の段の神殿)','24m角から3段に縮む黒い石の段の台(高さ12m)、表の大階段、上に黒曜石の堂と黒い屋根、段の角に棘(高さ19.5m)','ウルのジッグラト',B=>{
 const top=stepsQ(B,S1,24,24,3,4,3);for(let i=0;i<12;i++)box(B,S1,4,i+1,.5,0,0,12.25-.5*i);box(B,OB,7,5,7,0,top,-1);ring(B,RD,5.2,0,top+5,top+7.5,4,{ph:PI/4,cz:-1});onZ(B,DK,2.54,0,top,rect(1.8,3.2));
 for(let i=0;i<3;i++){const h=12-3*i;for(const x of[-1,1])for(const z of[-1,1])spike(B,OB,x*(h-.6),4*(i+1),z*(h-.6),.45,2.2)}});
part('dk_M_hall','影の神殿(棘の堂)','18×24mの黒い石の堂(壁10m)、両側の控え壁の上に黒曜石の棘、急な黒い屋根(高さ18m)、表に暗い大戸','黒い石の街の堂(ゴシックの控え壁を棘で)',B=>{
 box(B,S1,16,10,24,0,0,0);roofZ(B,RD,8,10,8,-12,12);gableZ(B,S1,8,10,8,12);onZ(B,DK,12.04,0,0,archP(3,5.4));
 for(const s of[-1,1])for(let k=0;k<6;k++){const z=-10+k*4;box(B,S1,1,11,1.6,s*8.5,0,z);spike(B,OB,s*8.5,11,z,.6,3)}spike(B,OB,0,18,12,.6,3)});
part('dk_M_obel','黒曜石の方尖塔(中)','3m角の台に黒曜石の方尖塔、頂に金の四角錐(高さ18m)','エジプトの方尖塔',B=>{box(B,S1,3,1.5,3,0,0,0);ring(B,OB,1.1,.6,1.5,16.5,4,{ph:PI/4});ring(B,GD,.6,0,16.5,18,4,{ph:PI/4})});
part('dk_M_gate','骨の門(中)','黒い石の柱2本に獣の肋骨のアーチと頭骨(幅7.6m・高さ10m)','黒い石の街の聖域の門(マンモスの骨の住居の牙のアーチを大きく)',B=>{
 for(const x of[-3,3])box(B,S1,1.6,6,1.6,x,0,0);for(const s of[-1,1]){let p=[s*3,6,0];for(let i=1;i<=5;i++){const a=PI/2*i/5,q=[s*3*Math.cos(a),6+3.4*Math.sin(a),0];rod(B,BN,p,q,.55,.55);p=q}}
 box(B,BN,1,.8,1.1,0,9.2,0)});
part('dk_M_basin','溶岩の池(中)','径6.4mの黒い石の縁の円い池、中に赤い溶岩','影の神殿の前の池',B=>{ring(B,S1,3.2,3.2,0,.6,12);ring(B,S1,2.9,2.9,0,.6,12,{two:true});ring(B,LV,2.9,2.9,.3,.45,12,{cap:true})});
// 大: 5段の大神殿・黒い大聖堂・棘の塔・骨の大門・溶岩の池・敷石
part('dk_L_zig','影の大神殿(5段)','40m角から5段に縮む黒い石の段の台(高さ25m)、表の大階段、上に黒曜石の堂と黒い屋根と棘の頂、段の角に棘(高さ40m)','ウルのジッグラトとテオティワカンの太陽のピラミッド',B=>{
 const top=stepsQ(B,S1,40,40,5,5,3.5);for(let i=0;i<25;i++)box(B,S1,5,i+1,.56,0,0,20.28-.55*i);box(B,OB,9,7,9,0,top,-1);ring(B,RD,6.5,0,top+7,top+11,4,{ph:PI/4,cz:-1});spike(B,OB,0,top+10.6,-1,.7,4.4);
 onZ(B,DK,3.54,0,top,rect(2.4,4));for(let i=0;i<5;i++){const h=20-3.5*i;for(const x of[-1,1])for(const z of[-1,1])spike(B,OB,x*(h-.7),5*(i+1),z*(h-.7),.55,2.6)}});
part('dk_L_cath','影の大聖堂','20×40mの黒い石の堂(壁16m)と急な黒い屋根、両側の控え壁と棘、表に2本の塔と黒曜石の尖り(高さ40m)','黒い石の街の大聖堂(ゴシックの形を棘と黒曜石で)',B=>{
 box(B,S1,20,16,40,0,0,0);roofZ(B,RD,10,16,10,-20,14);gableZ(B,S1,10,16,10,14);onZ(B,DK,20.04,0,0,archP(4,7.5));box(B,S1,8,16,6,0,0,17);
 for(const x of[-7,7]){box(B,S1,6,30,6,x,0,17);ring(B,OB,3.6,0,30,40,4,{ph:PI/4,cx:x,cz:17})}
 for(const s of[-1,1])for(let k=0;k<8;k++){const z=-17+k*4;box(B,S1,1.4,17,2,s*10.7,0,z);spike(B,OB,s*10.7,17,z,.7,3.4)}});
part('dk_L_tower','棘の塔(大)','5m角の黒い石の塔(高さ22m)と黒曜石の縁、上に黒曜石の大きな棘(高さ32m)','黒い石の街の聖域の塔',B=>{box(B,S1,5,22,5,0,0,0);box(B,OB,5.6,1,5.6,0,22,0);spike(B,OB,0,23,0,3.2,9)});
part('dk_L_gate','骨の大門','黒い石の柱2本(3m角・高さ10m)に巨獣の牙のアーチと頭骨(幅14m・高さ16m)','黒い石の街の聖域の大門',B=>{
 for(const x of[-5.5,5.5])box(B,S1,3,10,3,x,0,0);for(const s of[-1,1]){let p=[s*5.5,10,0];for(let i=1;i<=6;i++){const a=PI/2*i/6,q=[s*5.5*Math.cos(a),10+5*Math.sin(a),0];rod(B,BN,p,q,.9,.9);p=q}}
 box(B,BN,1.8,1.3,2,0,14.4,0)});
part('dk_L_basin','溶岩の池(大)','10m角の黒い石の縁の四角い池、中に赤い溶岩','影の大神殿の前の池',B=>{box(B,S1,10,.7,.7,0,0,4.65);box(B,S1,10,.7,.7,0,0,-4.65);box(B,S1,.7,.7,8.6,-4.65,0,0);box(B,S1,.7,.7,8.6,4.65,0,0);box(B,LV,8.6,.5,8.6,0,0,0)});
part('dk_L_court','黒い石の中庭(大)','48×58mの黒い平石の敷石','影の大神殿の聖域',B=>box(B,'flag_rough|0.55',48,.06,58,0,0,0));

// ==================== 木と石(wood)= 森の神殿 ====================
// 木: 幹(根元が広がる)・斜めの根と枝(筋かいの役)・葉の塊。y=0 が地面
function tree(B,{h,r,blobs,roots=5,br=4}){ring(B,BK,r*1.35,r,0,h*.3,10);ring(B,BK,r,r*.62,h*.3,h,10);
 for(let i=0;i<roots;i++){const a=TAU*(i+.3)/roots;rod(B,BK,[r*.9*Math.cos(a),h*.12,r*.9*Math.sin(a)],[r*2.4*Math.cos(a),0,r*2.4*Math.sin(a)],r*.45,r*.45)}
 for(let i=0;i<br;i++){const a=TAU*(i+.6)/br,y=h*(.62+.08*(i%3));rod(B,BK,[0,y,0],[r*4.2*Math.cos(a),y+h*.22,r*4.2*Math.sin(a)],r*.38,r*.38)}
 for(const [cx,cy,cz,R0] of blobs){ring(B,LF,R0*.55,R0,cy-R0*.55,cy,10,{cx,cz});ring(B,LF,R0,R0*.6,cy,cy+R0*.5,10,{cx,cz});ring(B,LF,R0*.6,0,cy+R0*.5,cy+R0*.85,10,{cx,cz})}}
// 小: 聖樹(樫の形・高い形)・茅の祠・巨石の祠・石の輪・土の道
part('wd_S_oak','聖樹(樫)','根元が広がる太い幹(径2.4m)と斜めの根と枝、丸く広い葉の冠(径13m・高さ16m)','森の村の聖なる樫',B=>tree(B,{h:11,r:1.2,blobs:[[0,12,0,5.5],[3.6,10.5,1.5,3.4],[-3.4,10.8,-1.2,3.4],[0,11,-3.5,3]]}));
part('wd_S_ash','聖樹(高いとねりこ)','まっすぐな高い幹(径1.8m)と細い枝、縦に重なる葉の冠(径9m・高さ19m)','北欧神話の世界樹(とねりこ)',B=>tree(B,{h:15,r:.9,br:5,blobs:[[0,16,0,3.6],[0,12.5,0,4.4],[2.2,10.5,.8,2.4],[-2,10.8,-1,2.4]]}));
part('wd_S_shrine','森の祠(茅)','3.4m角の漆喰と柱の小さな祠、茅の四角錐の屋根(高さ4.8m)','森の村の祠',B=>{box(B,'plaster',3,2.4,3,0,0,0);for(const x of[-1.5,1.5])for(const z of[-1.5,1.5])box(B,TM,.3,2.4,.3,x,0,z);ring(B,TH,2.8,0,2.4,4.8,4,{ph:PI/4});onZ(B,'door_wood',1.54,0,0,rect(1,1.9))});
part('wd_S_dolmen','森の祠(巨石の机)','立石3本の上に平らな大石を載せた巨石の祠(3.6×2.6m・高さ2.8m)','ドルメン(支石墓)',B=>{box(B,RS,.8,2.2,1.6,-1.3,0,0);box(B,RS,.8,2.2,1.6,1.3,0,0);box(B,RS,2,2.2,.6,0,0,-.9);box(B,RS,3.6,.6,2.6,0,2.2,0)});
part('wd_S_ring','立石の輪(小)','径14.4mの輪に並ぶ立石10本(高さ1.4〜2.2m)','小さな立石の輪(ストーン・サークル)',B=>{for(let i=0;i<10;i++){const a=TAU*i/10,h=1.4+.8*((i*7)%5)/4;box(B,RS,.9,h,.6,7.2*Math.cos(a),0,7.2*Math.sin(a),PI/2-a)}});
part('wd_path6','森の土の道(6m)','幅2.4m・長さ6mの土の道','森の村の参道',B=>box(B,'road_dirt',2.4,.08,6,0,0,0));
// 中: 円い堂・長い堂・聖樹(大きい)・立石の輪・木の門
part('wd_M_round','森の堂(円い)','径14.6mの石の基礎に板壁の円い堂(壁3m)、茅の円すい屋根(高さ12.6m)、柱と梁の戸口','鉄器時代の円形の家(ラウンドハウス)を大きく',B=>{
 ring(B,RS,7.3,7.3,0,.6,16,{cap:true});ring(B,PL,7,7,.6,3.4,16);ring(B,TH,8.2,.7,3.2,12,16);ring(B,TH,.7,0,12,12.6,8);
 const z=7*Math.cos(PI/16)+.05;for(const x of[-1,1])box(B,TM,.35,2.6,.35,x,.6,z+.15);box(B,TM,2.4,.35,.4,0,3.2,z+.15);onZ(B,DK,z+.02,0,.6,rect(1.7,2.5))});
part('wd_M_long','森の堂(長い)','22×10mの板壁の長い堂(壁3m)、茅の切妻屋根と破風の上で交差する彫った板、長い面の真ん中に戸口(高さ10.5m)','北欧のロングハウス',B=>{
 box(B,PL,21,3,9,0,0,0);roofX(B,TH,4.5,3,6,-11,11,.5);for(const s of[-1,1]){gableX(B,PL,4.5,3,6,s*10.5);rod(B,TM,[s*10.6,7.2,-1.6],[s*10.6,10.4,1.4],.3,.3);rod(B,TM,[s*10.6,7.2,1.6],[s*10.6,10.4,-1.4],.3,.3)}
 for(const x of[-1.1,1.1])box(B,TM,.35,2.7,.35,x,0,4.7);box(B,TM,2.6,.35,.4,0,2.7,4.7);onZ(B,DK,4.52,0,0,rect(1.8,2.6))});
part('wd_M_tree','聖樹(大きな樫)','太い幹(径3.6m)と斜めの根と枝、広い葉の冠(径19m・高さ25m)','森の町の聖なる樫',B=>tree(B,{h:17,r:1.8,roots:6,br:5,blobs:[[0,18,0,8],[5,15.5,2,5],[-5,15.8,-2,5],[0,16,-5,4.5],[1,16,5,4]]}));
part('wd_M_stones','立石の輪(中)','径30mの輪に並ぶ立石14本(高さ2.6〜3.4m)、表の真ん中は空けて通り道','立石の輪(エーヴベリーの形)',B=>{for(let i=0;i<14;i++){const a=TAU*i/14,h=2.6+.8*((i*5)%7)/6;box(B,RS,1.2,h,.8,15*Math.cos(a),0,15*Math.sin(a),PI/2-a)}});
part('wd_M_gate','森の門(彫った柱)','彫った木の柱2本(高さ6m)と梁、柱の脇の斜めの支え(幅6m)','森の町の聖域の門(北欧の彫った柱)',B=>{
 for(const s of[-1,1]){box(B,TM,.6,6,.6,s*2.6,0,0);rod(B,TM,[s*2.6,4.2,0],[s*3.8,0,0],.3,.3);box(B,PL,.8,.6,.8,s*2.6,6,0)}box(B,TM,6.4,.6,.7,0,5.2,0)});
// 大: 足場のある大樹・支柱根の大樹(ガジュマル)・大きな長い堂・大きな円い堂・巨石の輪・巨石の門
part('wd_L_great','大樹(足場つき)','根元の径8mの大樹(高さ34m)と太い根と枝、2段の板の足場(高さ12m・22m)と斜めの支え、幹を巻く板の段、広い葉の冠(径30m・高さ48m)','北欧神話の世界樹(とねりこ)',B=>{
 tree(B,{h:34,r:3.2,roots:8,br:6,blobs:[[0,38,0,12],[9,32,3,8],[-9,32.5,-3,8],[0,33,-9,7],[2,33,9,7]]});
 for(const [y,r] of [[12,7.2],[22,6]]){ring(B,PL,r,r,y,y+.4,12,{cap:true});ring(B,TM,r,r,y+.4,y+1.3,12,{two:true});for(let i=0;i<6;i++){const a=TAU*i/6;rod(B,TM,[3.1*Math.cos(a),y-4.5,3.1*Math.sin(a)],[(r-.4)*Math.cos(a),y,(r-.4)*Math.sin(a)],.3,.3)}}
 for(let i=0;i<24;i++){const a=TAU*i/16;box(B,PL,1.6,.25,.8,4.6*Math.cos(a),i*.5,4.6*Math.sin(a),PI/2-a)}});
part('wd_L_banyan','大樹(支柱根)','太い幹(径6.4m)と、枝から下りて地に刺さる支柱の根8本、平たく広い葉の冠(径34m・高さ40m)','ガジュマル(バンヤン)の大樹',B=>{
 tree(B,{h:28,r:3.2,roots:6,br:8,blobs:[[0,31,0,11],[10,28,0,8],[-10,28,0,8],[0,28.5,10,8],[0,28.5,-10,8]]});
 for(let i=0;i<8;i++){const a=TAU*(i+.5)/8,x=11*Math.cos(a),z=11*Math.sin(a);ring(B,BK,.7,.45,0,22,8,{cx:x,cz:z})}});
part('wd_L_long','森の大堂(長い)','26×14mの板壁の長い堂(壁4m)、茅の切妻屋根と交差する彫った板、長い面の戸口2つ(高さ14.5m)','北欧の王の館(ロングハウス)',B=>{
 box(B,PL,25,4,13,0,0,0);roofX(B,TH,6.5,4,9,-13,13,.6);for(const s of[-1,1]){gableX(B,PL,6.5,4,9,s*12.5);rod(B,TM,[s*12.6,11.2,-2],[s*12.6,14.6,1.6],.35,.35);rod(B,TM,[s*12.6,11.2,2],[s*12.6,14.6,-1.6],.35,.35)}
 for(const dx of[-6,6]){for(const x of[-1.2,1.2])box(B,TM,.4,2.9,.4,dx+x,0,6.7);box(B,TM,2.8,.4,.45,dx,2.9,6.7);onZ(B,DK,6.52,dx,0,rect(2,2.8))}});
part('wd_L_round','森の大堂(円い)','径22.6mの石の基礎に板壁の円い堂(壁4m)、茅の円すい屋根(高さ16.6m)、柱と梁の戸口','鉄器時代の大きな円形の家',B=>{
 ring(B,RS,11.3,11.3,0,.7,20,{cap:true});ring(B,PL,11,11,.7,4.4,20);ring(B,TH,12.4,1,4.1,16,20);ring(B,TH,1,0,16,16.6,8);
 const z=11*Math.cos(PI/20)+.05;for(const x of[-1.3,1.3])box(B,TM,.4,2.9,.4,x,.7,z+.2);box(B,TM,3,.4,.45,0,3.6,z+.2);onZ(B,DK,z+.02,0,.7,rect(2.2,2.8))});
part('wd_L_stones','巨石の輪(大)','径48mの輪に並ぶ巨石の門(立石2本と横石)10組(高さ6.2m)、表の真ん中の1組が通り道','ストーンヘンジ(サーセン石の輪)',B=>{
 for(let i=0;i<10;i++){const a=TAU*(i+.5)/10,ry=PI/2-a,c=Math.cos(a),s=Math.sin(a),tx=-s,tz=c;for(const o of[-1.4,1.4])box(B,RS,1.6,5,1.2,24*c+tx*o,0,24*s+tz*o,ry);box(B,RS,4.6,1.2,1.4,24*c,5,24*s,ry)}});
part('wd_L_gate','巨石の大門','立石2本(2m角・高さ7m)に大きな横石を載せた門、渦の彫り(幅10m・高さ8.4m)','ストーンヘンジの大きな三石塔',B=>{
 for(const x of[-3.6,3.6])box(B,RS,2,7,1.6,x,0,0);box(B,RS,10,1.4,1.8,0,7,0);for(const x of[-3.6,3.6])plate(B,'wall_mossy',[...Array(8)].map((_,i)=>[.6*Math.cos(TAU*i/8),4.6+.6*Math.sin(TAU*i/8)]),[x,0,.82],X,Y)});

// 次の回の部品(異世界の族の政から催し)が使う形の道具
export {tree,crys,col,stepsQ,stepsR,spike,archP,roofZ,roofX,gableZ,gableX};
export const TOWNBIG_KIT4_IDS=['ft_S_tholos','ft_S_spring','ft_S_spire','ft_lamp','ft_path8','ft_M_peri','ft_M_apse','ft_M_tower','ft_M_tower_round','ft_M_gate','ft_M_pool',
 'ft_L_rot_crys','ft_L_rot_star','ft_L_portico','ft_L_spire_slim','ft_L_spire_tier','ft_L_pool','ft_L_gate','ft_L_court',
 'dk_S_obel','dk_S_cave','dk_brazier','dk_path8','dk_M_zig','dk_M_hall','dk_M_obel','dk_M_gate','dk_M_basin','dk_L_zig','dk_L_cath','dk_L_tower','dk_L_gate','dk_L_basin','dk_L_court',
 'wd_S_oak','wd_S_ash','wd_S_shrine','wd_S_dolmen','wd_S_ring','wd_path6','wd_M_round','wd_M_long','wd_M_tree','wd_M_stones','wd_M_gate','wd_L_great','wd_L_banyan','wd_L_long','wd_L_round','wd_L_stones','wd_L_gate'];
