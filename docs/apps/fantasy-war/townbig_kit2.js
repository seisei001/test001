// 街の大きな建物の部品 第2回: 信仰の系統・東アジアの族(寺。12-19・項目 m-townparts・仕様 parts_spec.html 0-17)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の FaithEast(親の基準クラス「物」の派生)。
// 段: 小=お堂(門・灯籠・お堂)・中=本堂と鐘楼(楼門・本堂・鐘楼・三重塔は無くてよい)・大=伽藍(南大門・回廊・金堂・塔・講堂・鐘楼)。
// 手本(大きさは文章の資料と私の見立て): 法隆寺の西院伽藍(回廊の中に金堂と五重塔が並ぶ・五重塔 約32m+相輪)、四天王寺(門・塔・金堂・講堂が一直線)、
//   薬師寺(金堂の前に東西の2つの塔)、中国の寺の大雄宝殿(重簷の寄棟)と塼塔(八角の煉瓦の塔)、朝鮮の寺の石塔(三層の石の塔)。
// 材料キー: 屋根=kawara・壁=plaster・柱=paint_red・組物=timber・基壇=stone_cut・扉=gate_plank・格子=shutter_lattice・相輪と鐘=brass。
//   文化で差し替える(townbig_mono.js の PAL_E。中国=赤い壁と緑の組物・朝鮮=赤茶の柱と緑の組物)。
// 原点: 建物の真ん中の地面・表=+Z・単位m。回廊の一間は長さの向きが Z。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {rect,roundA} from './townbig_tower.js';
const PI=Math.PI,Z=[0,0,1];
const quad=(B,k,a,b,c,d)=>{B.two(k,a,b,c);B.two(k,a,c,d)};
const RF='kawara',WL='plaster',PL='paint_red',BR='timber',BS='stone_cut',DOOR='gate_plank',LAT='shutter_lattice',GOLD='brass';

// ---- 屋根: 反りのある軒(各辺を3つに分け、四隅を lift だけ上げる)。種類 iri=入母屋・yose=寄棟・hogyo=宝形・kiri=切妻。棟は X の向き ----
// sx,sz=壁の外の幅と奥行き・ov=軒の出・pitch=上がり÷奥行きの半分・y=軒の高さ。返す値=棟の高さ(y から)
export function roof(B,sx,sz,{type='iri',ov=2,pitch=.75,lift=.5,y=0,gk=WL,k=RF}={}){
 const Ax=sx/2+ov,Az=sz/2+ov,Hr=Az*pitch,lo=lift*.6;
 const E=(sxn,szn)=>[[sxn*-Ax-0,lift,szn*(Az+lo)],[sxn*-Ax*.5,0,szn*Az],[sxn*Ax*.5,0,szn*Az],[sxn*Ax,lift,szn*(Az+lo)]];
 const P=p=>[p[0],p[1]+y,p[2]];
 if(type==='kiri'){for(const s of[1,-1]){const e=[[-Ax,lift*.4,s*Az],[Ax,lift*.4,s*Az]];quad(B,k,P(e[0]),P(e[1]),P([Ax,Hr,0]),P([-Ax,Hr,0]))}
  for(const s of[1,-1])plate(B,gk,[[-sz/2,0],[sz/2,0],[0,Hr-.15]],[s*(sx/2),y,0],Z,Y);box(B,k+'|0.6',2*Ax,.4,.5,0,y+Hr-.15,0,0,'b');return Hr}
 const rx=type==='hogyo'?0:Math.max(0,Ax-Az);
 if(type==='iri'){const g=.5,Hg=g*Hr,zg=Az*(1-g),xg=Math.max(Ax-Az*g,.5);
  for(const s of[1,-1]){const e=[[-Ax,lift,s*(Az+lo)],[-Ax*.5,0,s*Az],[Ax*.5,0,s*Az],[Ax,lift,s*(Az+lo)]],t=[[-xg,Hg,s*zg],[-xg*.5,Hg,s*zg],[xg*.5,Hg,s*zg],[xg,Hg,s*zg]];
   for(let i=0;i<3;i++)quad(B,k,P(e[i]),P(e[i+1]),P(t[i+1]),P(t[i]));quad(B,k,P(t[0]),P(t[3]),P([xg,Hr,0]),P([-xg,Hr,0]))}
  for(const s of[1,-1]){const e=[[s*(Ax+lo),lift,Az],[s*Ax,0,Az*.5],[s*Ax,0,-Az*.5],[s*(Ax+lo),lift,-Az]],t=[[s*xg,Hg,zg],[s*xg,Hg,zg*.5],[s*xg,Hg,-zg*.5],[s*xg,Hg,-zg]];
   for(let i=0;i<3;i++)quad(B,k,P(e[i]),P(e[i+1]),P(t[i+1]),P(t[i]));plate(B,gk,[[-zg,0],[zg,0],[0,Hr-Hg-.1]],[s*xg,y+Hg,0],Z,Y);
   box(B,k+'|0.55',.4,.9,.7,s*(xg+.1),y+Hr-.4,0,0,'b')}
  box(B,k+'|0.6',2*xg,.45,.55,0,y+Hr-.2,0,0,'b');return Hr}
 // 寄棟と宝形
 for(const s of[1,-1]){const e=[[-Ax,lift,s*(Az+lo)],[-Ax*.5,0,s*Az],[Ax*.5,0,s*Az],[Ax,lift,s*(Az+lo)]],t=[[-rx,Hr,0],[-rx*.5,Hr,0],[rx*.5,Hr,0],[rx,Hr,0]];
  for(let i=0;i<3;i++)quad(B,k,P(e[i]),P(e[i+1]),P(t[i+1]),P(t[i]))}
 for(const s of[1,-1]){const e=[[s*(Ax+lo),lift,Az],[s*Ax,0,Az*.5],[s*Ax,0,-Az*.5],[s*(Ax+lo),lift,-Az]],tp=[s*rx,Hr,0];
  for(let i=0;i<3;i++)B.two(k,P(e[i]),P(e[i+1]),P(tp))}
 if(rx>0){box(B,k+'|0.6',2*rx+.4,.45,.55,0,y+Hr-.2,0,0,'b');[-1,1].forEach(s=>box(B,k+'|0.55',.5,1,.5,s*(rx+.1),y+Hr-.3,0,0,'b'))}
 else{ring(B,GOLD,.25,.25,y+Hr-.3,y+Hr+.8,8);ring(B,GOLD,.5,0,y+Hr+.8,y+Hr+1.6,8)}
 return Hr}
// 腰の屋根の輪(裳階・重層の下の屋根・塔の各重): 壁の線(hw,hd)から軒(ov 外)まで。y=軒の高さ・rise=壁までの上がり
function skirt(B,hw,hd,y,ov,rise,lift=.45,k=RF){const Ex=hw+ov,Ez=hd+ov,lo=lift*.6;
 for(const s of[1,-1]){const e=[[-Ex,lift,s*(Ez+lo)],[-Ex*.5,0,s*Ez],[Ex*.5,0,s*Ez],[Ex,lift,s*(Ez+lo)]],w=[[-hw,rise,s*hd],[-hw*.5,rise,s*hd],[hw*.5,rise,s*hd],[hw,rise,s*hd]];
  for(let i=0;i<3;i++)quad(B,k,[e[i][0],e[i][1]+y,e[i][2]],[e[i+1][0],e[i+1][1]+y,e[i+1][2]],[w[i+1][0],w[i+1][1]+y,w[i+1][2]],[w[i][0],w[i][1]+y,w[i][2]])}
 for(const s of[1,-1]){const e=[[s*(Ex+lo),lift,Ez],[s*Ex,0,Ez*.5],[s*Ex,0,-Ez*.5],[s*(Ex+lo),lift,-Ez]],w=[[s*hw,rise,hd],[s*hw,rise,hd*.5],[s*hw,rise,-hd*.5],[s*hw,rise,-hd]];
  for(let i=0;i<3;i++)quad(B,k,[e[i][0],e[i][1]+y,e[i][2]],[e[i+1][0],e[i+1][1]+y,e[i+1][2]],[w[i+1][0],w[i+1][1]+y,w[i+1][2]],[w[i][0],w[i][1]+y,w[i][2]])}}
// 柱の並び(外まわり)・壁の芯・組物の帯。nx,nz=間の数・b=1間の長さ・h=柱の高さ・y0=基壇の上
function frame(B,nx,nz,b,h,y0,{front='door',wall=WL}={}){const W=nx*b,D=nz*b;
 box(B,wall,W-.3,h,D-.3,0,y0,0);
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)if(i===0||i===nx||j===0||j===nz)box(B,PL,.42,h,.42,-W/2+i*b,y0,-D/2+j*b);
 box(B,BR,W+.5,.75,D+.5,0,y0+h,0);box(B,BR+'|0.8',W+1.1,.35,D+1.1,0,y0+h+.75,0);
 if(front)for(let i=0;i<nx;i++){const x=-W/2+b*(i+.5),c=Math.abs(i-(nx-1)/2)<1.01;plate(B,c&&front==='door'?DOOR:LAT,[[-b/2+.3,0],[b/2-.3,0],[b/2-.3,h-.4],[-b/2+.3,h-.4]],[x,y0,D/2-.1],X,Y)}
 return{W,D}}
function base(B,W,D,h=.9){box(B,BS,W,h,D,0,0,0);box(B,BS+'|0.85',1.8,h*.66,.9,0,0,D/2+.45)}

// ---- 小: お堂(3間×3間・1間3m・柱3.4m)。屋根は入母屋・寄棟・宝形 ----
const S={b:3,h:3.4,bh:.9};
// 寄棟は棟が出るよう 3間×2間(9×6m)。入母屋と宝形は 3間×3間(9×9m)
for(const [t,n,nz] of [['iri','入母屋',3],['yose','寄棟',2],['hogyo','宝形',3]])
 part('fe_hall_S_'+t,'お堂('+n+'・3間×'+nz+'間)','小さな寺の本堂。石の基壇・朱の柱・白い壁・組物・'+n+'の瓦屋根(軒の出2m・四隅が反る)','東アジアの村の寺(日本の堂・中国の殿・朝鮮の法堂)',B=>{
  base(B,11,nz*S.b+2,S.bh);const {W,D}=frame(B,3,nz,S.b,S.h,S.bh);roof(B,W,D,{type:t,ov:2,pitch:t==='hogyo'?.85:.78,lift:.5,y:S.bh+S.h+1.1})});
// 門(小): 四脚門・棟門
part('fe_gate_S_shi','四脚門','主の柱2本と控えの柱4本・板の扉・切妻の瓦屋根(幅3.6m)','東アジアの寺の小さな門',B=>{
 box(B,BS,4.4,.3,3,0,0,0);[-1.5,1.5].forEach(x=>{box(B,PL,.4,3.2,.4,x,.3,0);[-1,1].forEach(z=>box(B,PL,.26,2.9,.26,x,.3,z*1))});
 box(B,BR,3.8,.5,2.6,0,3.5,0);[-1,1].forEach(s=>plate(B,DOOR,[[0,0],[1.4,0],[1.4,2.8],[0,2.8]],[s*1.45,.3,.05],[-s,0,0],Y));roof(B,3.4,2.2,{type:'kiri',ov:.9,pitch:.85,lift:.2,y:4})});
part('fe_gate_S_mune','棟門','柱2本の上に切妻の瓦屋根を載せた門(幅3m)','日本の寺の棟門',B=>{
 box(B,BS,3.6,.3,1.6,0,0,0);[-1.3,1.3].forEach(x=>box(B,PL,.42,3.3,.42,x,.3,0));box(B,BR,3.4,.5,.6,0,3.6,0);
 [-1,1].forEach(s=>plate(B,DOOR,[[0,0],[1.2,0],[1.2,2.9],[0,2.9]],[s*1.25,.3,.05],[-s,0,0],Y));roof(B,3,.8,{type:'kiri',ov:.8,pitch:1.1,lift:.15,y:4.1})});
part('fe_lantern','石灯籠','基礎・竿・火袋・笠・宝珠の石の灯籠(高さ2.4m)','東アジアの寺の灯籠',B=>{
 box(B,BS,.9,.25,.9,0,0,0);ring(B,BS,.18,.16,.25,1.2,8);box(B,BS,.7,.2,.7,0,1.2,0);box(B,BS,.5,.45,.5,0,1.4,0);
 plate(B,'roof_dark',[[-.15,0],[.15,0],[.15,.3],[-.15,.3]],[0,1.47,.26],X,Y);ring(B,BS,.6,.12,1.85,2.2,6);ring(B,BS,.12,0,2.2,2.45,8)});
part('fe_path8','石畳の参道(長さ8m)','門から堂へ通る幅1.8mの敷石の道','東アジアの寺の参道',B=>box(B,'flag_grey',1.8,.06,8,0,0,0));

// ---- 中: 本堂(5間×4間・1間3m・柱4.2m)。入母屋か、裳階つきの入母屋 ----
const M={b:3,h:4.2,bh:1.1};
part('fe_hall_M_iri','本堂(入母屋・5間×4間)','町の寺の本堂。高い石の基壇と石段・朱の柱・組物・入母屋の瓦屋根(軒の出2.6m)','日本の寺の本堂・朝鮮の大雄殿',B=>{
 base(B,18,15,M.bh);const {W,D}=frame(B,5,4,M.b,M.h,M.bh);roof(B,W,D,{type:'iri',ov:2.6,pitch:.8,lift:.7,y:M.bh+M.h+1.1})});
part('fe_hall_M_moko','本堂(裳階つき・5間×4間)','本堂の壁のまわりに裳階(腰の屋根)を回し、上に入母屋。2重に見える','日本の寺の裳階つきの堂・中国の重簷の殿',B=>{
 base(B,19,16,M.bh);const {W,D}=frame(B,5,4,M.b,M.h+2.4,M.bh);skirt(B,W/2,D/2,M.bh+M.h*.62,1.6,1.1,.35);roof(B,W,D,{type:'iri',ov:2.4,pitch:.78,lift:.7,y:M.bh+M.h+2.4+1.1})});
// 門(中): 楼門(2階)・八脚門(1階)
part('fe_gate_M_ro','楼門(2階・3間×2間)','下の階は真ん中が通り抜け・上の階に縁と高欄・入母屋の瓦屋根','日本の寺の楼門・中国の山門',B=>{
 box(B,BS,9.4,.4,5.4,0,0,0);const W=8.4,D=4.4;
 for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(B,PL,.45,4,.45,-W/2+i*2.8,.4,-D/2+j*2.2);
 box(B,BR,W+.6,.6,D+.6,0,4.4,0);skirt(B,W/2,D/2,4.4,1.4,.9,.3);box(B,'plank',W+1.4,.2,D+1.4,0,5.4,0);
 box(B,WL,W-1.2,3,D-1.2,0,5.6,0);[-1,1].forEach(s=>box(B,PL,.3,.9,.3,s*(W/2+.55),5.6,D/2+.55));box(B,BR,W+1.2,.12,.12,0,6.4,D/2+.62);
 box(B,BR,W-.4,.7,D-.4,0,8.6,0);roof(B,W-1.2,D-1.2,{type:'iri',ov:2,pitch:.78,lift:.6,y:9.6});
 [-1,1].forEach(s=>plate(B,DOOR,[[0,0],[1.3,0],[1.3,3.4],[0,3.4]],[s*1.35,.4,.05],[-s,0,0],Y))});
part('fe_gate_M_hak','八脚門(1階・3間×2間)','柱8本の控えのある門・真ん中が通り抜け・入母屋の瓦屋根','日本と朝鮮の寺の門',B=>{
 box(B,BS,9.4,.4,5.4,0,0,0);const W=8.4,D=4.4;for(let i=0;i<4;i++)for(let j=0;j<3;j++)box(B,PL,.45,4.2,.45,-W/2+i*2.8,.4,-D/2+j*2.2);
 [-1,1].forEach(s=>box(B,WL,2.6,4,.25,s*2.8,.4,0));box(B,BR,W+.6,.7,D+.6,0,4.6,0);roof(B,W,D,{type:'iri',ov:2,pitch:.8,lift:.55,y:5.5});
 [-1,1].forEach(s=>plate(B,DOOR,[[0,0],[1.3,0],[1.3,3.6],[0,3.6]],[s*1.35,.4,.05],[-s,0,0],Y))});
// 鐘楼: 袴腰(下が裾広がりの板の壁)・吹き放し(柱だけ)
function bell(B,y){ring(B,GOLD,.55,.75,y-1.6,y,12);ring(B,GOLD,.55,0,y,y+.35,12);box(B,BR,.2,.6,.2,0,y+.3,0)}
part('fe_bell_M_hak','鐘楼(袴腰)','裾の広がった袴腰の上に、吹き放しの鐘の間と入母屋の屋根。梵鐘(径1.5m)','日本の寺の鐘楼',B=>{
 box(B,BS,6,.5,6,0,0,0);quad(B,WL,[-2.7,.5,2.7],[2.7,.5,2.7],[2.1,4.2,2.1],[-2.1,4.2,2.1]);quad(B,WL,[-2.7,.5,-2.7],[2.7,.5,-2.7],[2.1,4.2,-2.1],[-2.1,4.2,-2.1]);
 quad(B,WL,[2.7,.5,-2.7],[2.7,.5,2.7],[2.1,4.2,2.1],[2.1,4.2,-2.1]);quad(B,WL,[-2.7,.5,-2.7],[-2.7,.5,2.7],[-2.1,4.2,2.1],[-2.1,4.2,-2.1]);
 box(B,'plank',5.4,.25,5.4,0,4.2,0);[-1,1].forEach(a=>[-1,1].forEach(b=>box(B,PL,.35,3,.35,a*2,4.45,b*2)));box(B,BR,4.8,.6,4.8,0,7.45,0);bell(B,7.2);
 roof(B,4.2,4.2,{type:'iri',ov:1.8,pitch:.85,lift:.45,y:8.05})});
part('fe_bell_M_open','鐘楼(吹き放し)','4本の柱だけで鐘を吊る鐘の堂と入母屋の屋根','中国・朝鮮・日本の寺の鐘閣',B=>{
 box(B,BS,6,.7,6,0,0,0);[-1,1].forEach(a=>[-1,1].forEach(b=>box(B,PL,.4,4.2,.4,a*2,.7,b*2)));box(B,BR,4.8,.6,4.8,0,4.9,0);bell(B,4.7);
 [-1,1].forEach(s=>box(B,BR,4.4,.12,.12,0,1.4,s*2));[-1,1].forEach(s=>box(B,BR,.12,.12,4.4,s*2,1.4,0));roof(B,4.2,4.2,{type:'iri',ov:1.8,pitch:.85,lift:.45,y:5.5})});

// ---- 塔 ----(12-19 23:06 の「塔をもっと洗練させて」で作り直し。形の手本は法隆寺・醍醐寺の五重塔、仏国寺の釈迦塔、中国の宋の八角の塼塔)
// 相輪(露盤・伏鉢・請花・9つの輪・水煙・竜車・宝珠)。y=付け根。返す値=先の高さ
function sorin(B,y,s=1){box(B,GOLD+'|0.8',1.3*s,.5*s,1.3*s,0,y,0);ring(B,GOLD,.62*s,.5*s,y+.5*s,y+.75*s,12,{cap:true});ring(B,GOLD,.5*s,.18*s,y+.75*s,y+1.05*s,12);ring(B,GOLD,.2*s,.6*s,y+1.05*s,y+1.35*s,12,{cap:true});
 const sh=y+1.35*s;ring(B,GOLD,.09*s,.09*s,sh,sh+7.2*s,8);for(let r=0;r<9;r++){const rr=(.62-.025*r)*s,yy=sh+.25*s+r*.5*s;ring(B,GOLD,rr,rr,yy,yy+.13*s,14,{cap:true});ring(B,GOLD,rr,rr,yy+.13*s,yy,14,{cap:true})}
 const ys=sh+4.9*s;for(let i=0;i<4;i++){const a=PI/4*i;plate(B,GOLD,[[-.15,0],[.15,0],[.55,.5],[.35,.9],[.5,1.3],[.12,1.1],[0,1.5],[-.12,1.1],[-.5,1.3],[-.35,.9],[-.55,.5]].map(([u,v])=>[u*s,v*s]),[0,ys,0],[Math.cos(a),0,Math.sin(a)],Y)}
 ring(B,GOLD,.12*s,.26*s,ys+1.55*s,ys+1.8*s,10);ring(B,GOLD,.26*s,.12*s,ys+1.8*s,ys+2.05*s,10);ring(B,GOLD,.1*s,.24*s,ys+2.1*s,ys+2.35*s,10);ring(B,GOLD,.24*s,0,ys+2.35*s,ys+2.75*s,10);return ys+2.75*s}
// 木の塔(三重・五重): 重ごとに細る身舎(朱の柱・白壁・中の間の扉・脇の間の連子窓)・3段の組物の帯と斗・軒裏の垂木の色・反った腰の屋根・四隅の風鐸・
// 2重目から上の縁と高欄・最上重は宝形の屋根と相輪。逓減(上の重の幅)は初重の 0.66。重の高さは軒の出に比べて低く、屋根が重なって見える
function pagoda(B,n,s0,body){box(B,BS,s0+3.2,.5,s0+3.2,0,0,0);box(B,BS,s0+2.4,.7,s0+2.4,0,.5,0);for(const f of[[0,1],[1,0],[0,-1],[-1,0]])box(B,BS+'|0.85',1.6,.8,.9,f[0]*(s0/2+1.6),0,f[1]*(s0/2+1.6),f[0]?Math.PI/2:0);
 let y=1.2;for(let i=0;i<n;i++){const s=s0*(1-.34*i/(n-1)),hw=s/2,bh=i?body*.68:body,ov=s*.36+1.1,rise=ov*.42,top=i===n-1;
  if(i){box(B,'plank',s+1.5,.18,s+1.5,0,y-.05,0);for(const [dx,dz] of[[0,1],[1,0],[0,-1],[-1,0]]){const r=hw+.65,m=Math.round((s+1.3)/.9);
    for(let j=0;j<=m;j++){const u=-r+2*r*j/m;box(B,PL,.12,.75,.12,dx?dx*r:u,y+.13,dz?dz*r:u)}box(B,PL,dx?.12:2*r+.12,.1,dz?.12:2*r+.12,dx*r,y+.85,dz*r)}}
  box(B,WL,s,bh,s,0,y,0);const nb=3,b=s/nb;
  for(const [dx,dz] of[[0,1],[1,0],[0,-1],[-1,0]]){for(let j=0;j<=nb;j++){const u=-hw+b*j;box(B,PL,.36,bh,.36,dx?dx*(hw-.05):u,y,dz?dz*(hw-.05):u)}
   const P=(u,yy)=>[dx?dx*(hw+.04):u,yy,dz?dz*(hw+.04):u],ux=dx?Z:X;
   plate(B,i?DOOR+'|0.85':DOOR,rect(b-.5,bh-.5),P(0,y+.1),ux,Y);
   for(const sg of[-1,1])plate(B,LAT,rect(b-.7,bh*.55),P(sg*b,y+bh*.3),ux,Y)}
  box(B,PL,s+.2,.3,s+.2,0,y+bh-.3,0);
  // 組物: 3段の帯(外へ出る)と、柱の上の斗
  let yb=y+bh;[[.5,.32],[1.1,.32],[1.8,.3]].forEach(([o,t],k)=>{box(B,BR,s+o,t,s+o,0,yb,0);
   for(const [dx,dz] of[[0,1],[1,0],[0,-1],[-1,0]])for(let j=0;j<=nb;j++){const u=-hw+b*j,r=hw+o/2-.05;box(B,BR+'|0.75',.34,.22,.34,dx?dx*r:u,yb+t,dz?dz*r:u)}yb+=t+.22});
  skirt(B,hw+.9,hw+.9,yb-.1,ov-.9,rise*.2,.5,BR+'|0.6');skirt(B,hw,hw,yb,ov,rise,.55);
  const Ex=hw+ov+.3,ly=yb+.55;for(const a of[-1,1])for(const c of[-1,1]){ring(B,GOLD,.05,.05,ly-.5,ly-.05,4,{cx:a*Ex,cz:c*Ex});ring(B,GOLD,.08,.2,ly-.95,ly-.5,8,{cx:a*Ex,cz:c*Ex})}
  if(!top){y=yb+rise;continue}
  const yr=yb+rise;ring(B,RF,hw*Math.SQRT2+.15,0,yr-.05,yr+hw*.9,4,{ph:PI/4});for(const a of[-1,1])for(const c of[-1,1]){rod(B,RF+'|0.6',[a*(hw+ov),yb+.6,c*(hw+ov)],[a*hw,yr+.05,c*hw],.3,.25);rod(B,RF+'|0.6',[a*hw,yr+.05,c*hw],[0,yr+hw*.9,0],.3,.25)}
  return sorin(B,yr+hw*.9-.2,s0/7*1.05)}}
part('fe_pag5','五重塔(木)','初重 7m角(逓減 0.66)・各重の縁と高欄・3段の組物・反った腰の屋根と風鐸・相輪(全体 約34m)','日本の寺の五重塔(法隆寺・醍醐寺を街の中規模に)',B=>pagoda(B,5,7,3));
part('fe_pag3','三重塔(木)','初重 5.6m角・縁と高欄・組物・風鐸・相輪(全体 約24m)','日本の寺の三重塔',B=>pagoda(B,3,5.6,2.6));
// 石塔: 2段の基壇(角と中の柱の浮き彫り・上の縁の石)・三層の身の石(角の柱)・下が5段の受けの屋根の石(四隅が少し反る)・相輪
part('fe_pag_stone3','三層の石塔','2段の基壇(柱の浮き彫り)・三層の身の石・下が段になった屋根の石・相輪(高さ 約9m)','朝鮮の寺の石塔(仏国寺の釈迦塔の形)',B=>{
 const K='stone_cut',KR='stone_cut|0.86',pil=(s,y,h,mid)=>{for(const [dx,dz] of[[0,1],[1,0],[0,-1],[-1,0]])for(const u of mid?[-1,0,1]:[-1,1]){const r=s/2;box(B,KR,dx?.1:.28,h,dz?.1:.28,dx?dx*(r+.03):u*(r-.2),y,dz?dz*(r+.03):u*(r-.2))}};
 box(B,K,4.8,.35,4.8,0,0,0);box(B,K,4.4,.9,4.4,0,.35,0);pil(4.4,.35,.9,true);box(B,K,4.6,.25,4.6,0,1.25,0);
 box(B,K,3.3,1.3,3.3,0,1.5,0);pil(3.3,1.5,1.3,true);box(B,K,3.5,.25,3.5,0,2.8,0);box(B,K,2.6,.15,2.6,0,3.05,0);let y=3.2,s=2.2;
 for(let i=0;i<3;i++){const h=i?.85:1.3;box(B,K,s,h,s,0,y,0);pil(s,y,h,false);y+=h;
  for(let k=0;k<5;k++)box(B,KR,s+.15+k*.22,.1,s+.15+k*.22,0,y+k*.1,0);y+=.5;const R=s+1.5;
  box(B,K,R,.16,R,0,y,0);ring(B,K,R/2*Math.SQRT2,s*.36*Math.SQRT2,y+.16,y+.5,4,{ph:PI/4});for(const a of[-1,1])for(const c of[-1,1])box(B,K,.4,.12,.4,a*(R/2-.1),y+.16,c*(R/2-.1));
  y+=.5;box(B,K,s*.72,.12,s*.72,0,y,0);y+=.12;s*=.8}
 box(B,K,.8,.3,.8,0,y,0);ring(B,K,.36,.3,y+.3,y+.55,10,{cap:true});ring(B,K,.1,.1,y+.55,y+2,8);for(let r=0;r<3;r++)ring(B,K,.28-.03*r,.28-.03*r,y+.8+r*.35,y+.95+r*.35,10,{cap:true});ring(B,K,.2,0,y+2,y+2.4,8)});
// 八角の塼塔: 石の基壇・層ごとに細る煉瓦の身(角の柱・4面の扉の龕・4面の連子の偽窓)・3段の持ち送りの軒(煉瓦の斗)と短い瓦の軒・頂の八角の瓦屋根と金の宝珠
part('fe_pag_brick','八角の塼塔(七層)','八角の煉瓦の塔・角の柱・扉の龕と偽の窓・持ち送りの軒と短い瓦の軒・頂に宝珠(高さ 約40m)','中国の寺の塼塔(宋の八角塔・小雁塔などの形を街の中規模に)',B=>{
 ring(B,BS,6.4,6.4,0,.6,8,{ph:PI/8,cap:true});ring(B,BS+'|0.85',5.6,5.6,.6,1.6,8,{ph:PI/8,cap:true});let y=1.6,r=4.6;const BG='brick_grey';
 for(let i=0;i<7;i++){const h=i?3.6:5.6,ap=r*Math.cos(PI/8);ring(B,BG,r,r*.98,y,y+h,8,{ph:PI/8});
  for(let k=0;k<8;k++){const a=PI/4*k,va=a+PI/8,n=[Math.cos(a),0,Math.sin(a)],t=[-Math.sin(a),0,Math.cos(a)],c=w=>[n[0]*(ap+w),0,n[2]*(ap+w)];
   rod(B,BG+'|0.85',[r*Math.cos(va),y,r*Math.sin(va)],[r*Math.cos(va),y+h,r*Math.sin(va)],.4,.4);
   if(k%2===0){plate(B,BG+'|0.7',roundA(1.4,Math.min(2.6,h*.62)),[c(.03)[0],y+h*.18,c(.03)[2]],t,Y);plate(B,'roof_dark',roundA(1,Math.min(2.3,h*.55)),[c(.06)[0],y+h*.2,c(.06)[2]],t,Y)}
   else plate(B,LAT,rect(1.1,Math.min(1.3,h*.36)),[c(.04)[0],y+h*.34,c(.04)[2]],t,Y)}
  y+=h;for(let k=0;k<3;k++){ring(B,BG+'|0.8',r+.25+k*.28,r+.25+k*.28,y+k*.22,y+k*.22+.22,8,{ph:PI/8,cap:true})}
  ring(B,RF,r+1.35,r*.92,y+.66,y+1.2,8,{ph:PI/8});y+=1.2;r*=.9}
 ring(B,BG,r,r,y,y+.8,8,{ph:PI/8});ring(B,RF,r+.9,.25,y+.8,y+3.2,8,{ph:PI/8});ring(B,GOLD,.15,.15,y+3.2,y+5.4,8);
 for(const [a,b,c] of[[.2,.55,0],[.55,.3,.35],[.3,.45,.7],[.45,0,1.05]])ring(B,GOLD,a,b,y+5.4+c,y+5.75+c,10);ring(B,GOLD,.08,0,y+6.8,y+7.6,6)});

// ---- 大: 金堂・講堂・南大門・回廊 ----
const L={b:3.2,h:4.8,bh:1.4};
part('fe_hall_L_moko','金堂(裳階つき・5間×4間)','伽藍の中心の堂。高い基壇・裳階・入母屋の大屋根(軒の出3m)','日本の寺の金堂(法隆寺金堂の形を街の中規模に)',B=>{
 base(B,21,18,L.bh);const {W,D}=frame(B,5,4,L.b,L.h+3,L.bh);skirt(B,W/2,D/2,L.bh+L.h*.6,2,1.2,.4);
 roof(B,W,D,{type:'iri',ov:3,pitch:.82,lift:.9,y:L.bh+L.h+3+1.1})});
part('fe_hall_L_jyu','大雄宝殿(重簷の寄棟・7間×4間)','2重の軒の寄棟の大屋根。下の軒は裳階、上は寄棟で棟の両端に鴟尾','中国と朝鮮の寺の大雄宝殿',B=>{
 base(B,27,18,L.bh);const {W,D}=frame(B,7,4,L.b,L.h+3.2,L.bh);skirt(B,W/2,D/2,L.bh+L.h*.62,2.2,1.2,.6);
 const y=L.bh+L.h+3.2+1.1,Hr=roof(B,W,D,{type:'yose',ov:2.8,pitch:.7,lift:1.1,y});
 [-1,1].forEach(s=>{const x=s*(W/2+2.8-(D/2+2.8)+.2);rod(B,RF+'|0.5',[x,y+Hr-.2,0],[x+s*.6,y+Hr+1.2,0],.5,.5)})});
part('fe_hall_L_kodo','講堂(7間×4間・1重)','金堂の奥の大きな堂。低い基壇・入母屋の屋根(幅22m)','東アジアの寺の講堂',B=>{
 base(B,25,16,1.1);const {W,D}=frame(B,7,4,3.2,4.6,1.1);roof(B,W,D,{type:'iri',ov:2.6,pitch:.78,lift:.7,y:1.1+4.6+1.1})});
part('fe_gate_L_nan','南大門(重層・5間×2間)','5間の大きな門。下の屋根と上の階の入母屋の大屋根(高さ 約18m)','日本と中国の寺の南大門・山門(東大寺南大門の形を街の中規模に)',B=>{
 box(B,BS,17,.6,8.4,0,0,0);const W=15,D=6;for(let i=0;i<6;i++)for(let j=0;j<3;j++)box(B,PL,.6,6,.6,-W/2+i*3,.6,-D/2+j*3);
 box(B,BR,W+.8,.8,D+.8,0,6.6,0);skirt(B,W/2,D/2,6.6,2.4,1.3,.5);box(B,WL,W-2,3.6,D-1.6,0,8.4,0);box(B,BR,W-1.4,.8,D-1,0,12,0);
 roof(B,W-2,D-1.6,{type:'iri',ov:2.8,pitch:.8,lift:.8,y:12.8});[-1,1].forEach(s=>plate(B,DOOR,[[0,0],[1.4,0],[1.4,5],[0,5]],[s*1.45,.6,.05],[-s,0,0],Y))});
part('fe_gate_L_tri','山門(1重・5間×2間・3つの通り)','5間の門・真ん中と両脇の3つの通り・寄棟の屋根','中国の寺の山門',B=>{
 box(B,BS,17,.6,8.4,0,0,0);const W=15,D=6;box(B,WL,W,6,D-.6,0,.6,0);
 for(const x of[-6,0,6]){plate(B,'roof_dark',[[-1.3,0],[1.3,0],[1.3,3.6],[0,4.6],[-1.3,3.6]],[x,.6,D/2-.25],X,Y);plate(B,'roof_dark',[[-1.3,0],[1.3,0],[1.3,3.6],[0,4.6],[-1.3,3.6]],[x,.6,-D/2+.25],X,Y)}
 for(let i=0;i<6;i++)box(B,PL,.6,6,.6,-W/2+i*3,.6,D/2);box(B,BR,W+.8,.8,D+.8,0,6.6,0);roof(B,W,D,{type:'yose',ov:2.4,pitch:.7,lift:.9,y:7.4})});
// 回廊の一間(長さ4m・幅4m・長さの向きは Z)。外側(-X)は格子窓の壁、内側(+X)は柱だけ。切妻の屋根
part('fe_cor4','回廊の一間(長さ4m)','外側は連子窓の白い壁、内側は吹き放しの柱。切妻の瓦屋根','東アジアの寺の回廊',B=>{
 box(B,BS,4.4,.45,4,0,0,0);box(B,WL,.3,3.2,4,-2,.45,0);plate(B,LAT,[[-1.4,0],[1.4,0],[1.4,1.2],[-1.4,1.2]],[-2.17,1.6,0],Z,Y);
 [-2,2].forEach(x=>box(B,PL,.34,3.2,.34,x,.45,-2+.17));box(B,BR,4.6,.4,4,0,3.65,0);
 [-1,1].forEach(s=>quad(B,RF,[s*3.2,3.75,-2],[s*3.2,3.75,2],[0,5.6,2],[0,5.6,-2]));box(B,RF+'|0.6',.45,.35,4,0,5.5,0)});
part('fe_cor_corner','回廊の角(4m角)','回廊の折れ目の4m角。宝形の瓦屋根','東アジアの寺の回廊の角',B=>{
 box(B,BS,4.4,.45,4.4,0,0,0);[-2,2].forEach(a=>[-2,2].forEach(b=>box(B,PL,.34,3.2,.34,a,.45,b)));box(B,BR,4.6,.4,4.6,0,3.65,0);
 roof(B,4,4,{type:'hogyo',ov:1.2,pitch:.9,lift:.3,y:4.05})});
part('fe_court','伽藍の中庭(白い砂利・36×32m)','回廊の中に敷く白い砂利','東アジアの寺の中庭',B=>box(B,'gravel',36,.05,32,0,0,0));
export const TOWNBIG_KIT2_IDS=Object.freeze(['fe_hall_S_iri','fe_hall_S_yose','fe_hall_S_hogyo','fe_gate_S_shi','fe_gate_S_mune','fe_lantern','fe_path8',
 'fe_hall_M_iri','fe_hall_M_moko','fe_gate_M_ro','fe_gate_M_hak','fe_bell_M_hak','fe_bell_M_open','fe_pag5','fe_pag3','fe_pag_stone3','fe_pag_brick',
 'fe_hall_L_moko','fe_hall_L_jyu','fe_hall_L_kodo','fe_gate_L_nan','fe_gate_L_tri','fe_cor4','fe_cor_corner','fe_court']);
export {skirt,frame,base};
