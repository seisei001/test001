// 街の大きな建物の部品 第7回: 学び(学寮と図書館・学院)と催し(浴場・芝居小屋・闘技場)・西の族(12-19・項目 m-townparts・仕様 parts_spec.html 0-17-7)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の LearningWest・SpectacleWest(親の基準クラス「物」の派生)。
// 0-17 の「学びと催し」を2つの系統に分けた: 学び(広場から一歩入った通り)と催し(街の外れの広い所)は立つ所と育ち方が違うため。どちらも中と大の段。
// 学びの様式: gothic(石・尖った窓・胸壁=オックスフォードの学寮)/classic(石・柱と破風・丸屋根=ルネサンスの図書館)/brick(煉瓦・段の妻と尖り屋根=北の煉瓦の大学)。
// 催し: 中=浴場(ローマの浴場の丸屋根の湯殿と左右の広間と前の柱廊)か芝居小屋(ロンドンのグローブ座の形の20角の木の小屋)/大=闘技場(ローマの円形闘技場を街の中規模に縮めた楕円)。
// 材料キー: 壁=stone_cut・飾り=stone_rough・屋根=slate(文化で塗り替える)・木骨=timber・漆喰=plaster・窓=glass・戸=door_wood・芝=grass・砂=road_dirt・茅=thatch。
// 原点: 部品の真ん中の地面・表=+Z・単位m。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {dome} from './townbig_kit3.js';
import {quad,rect,archP,pointed,circ,onZ,onX,roofZ,roofX,gableZ,gableX,hipRoof,crowZ,timberZ,timberX,winRowZ,winRowX,clockZ} from './townbig_kit5.js';
const PI=Math.PI,TAU=2*PI,Z=[0,0,1];
const W='stone_cut',TR='stone_rough',R='slate',TM='timber',PS='plaster',GL='glass',DR='door_wood',DK='dark',GD='brass',CB='cobble_square',GR='grass',MG='metal_green',TH='thatch',PL='plank';
const col=(B,k,x,z,y,h,r)=>{box(B,k,r*2.6,.3,r*2.6,x,y,z);ring(B,k,r,r*.88,y+.3,y+h-.4,10,{cx:x,cz:z});box(B,k,r*2.7,.4,r*2.7,x,y+h-.4,z)};
const merZ=(B,x0,x1,z,y)=>{const n=Math.max(2,Math.round((x1-x0)/1.2));for(let i=0;i<=n;i+=2)box(B,TR,.6,.8,.45,x0+(x1-x0)*i/n,y,z)};
const merX=(B,z0,z1,x,y)=>{const n=Math.max(2,Math.round((z1-z0)/1.2));for(let i=0;i<=n;i+=2)box(B,TR,.45,.8,.6,x,y,z0+(z1-z0)*i/n)};

// ==================== 学び ====================
// 棟(棟は X 向き・長さ w・奥行き d・2階)。sty で窓と屋根が変わる。tall=1階を通した高窓(図書館・食堂)
function range(B,{w,d,sty,tall=false}){const hw=w/2,hd=d/2,H=7;box(B,W,w,H,d,0,0,0);const k=Math.round(w/3.2);
 for(const s of[-1,1]){if(tall)winRowZ(B,s*hd,s,w-2,Math.round(w/4),1.2,1.5,4.8,{pt:sty!=='classic'});else{winRowZ(B,s*hd,s,w-2,k,1,1,1.8,{pt:sty==='gothic'});winRowZ(B,s*hd,s,w-2,k,4.3,1,1.8,{pt:sty==='gothic'})}}
 if(sty==='gothic'){box(B,TR,w+.2,.35,d+.2,0,H,0);merZ(B,-hw,hw,hd,H+.35);merZ(B,-hw,hw,-hd,H+.35);roofX(B,R,hd-.4,H+.2,2.6,-hw+.3,hw-.3,.1);for(const s of[-1,1])gableX(B,W,hd-.4,H+.2,2.6,s*(hw-.3))}
 else if(sty==='classic'){box(B,TR,w+.6,.6,d+.6,0,H,0);hipRoof(B,R,hd+.3,hw+.3,H+.6,2.4,0,'x')}
 else{roofX(B,R,hd,H,4.5,-hw+.3,hw-.3,.3);for(const s of[-1,1]){const x=s*(hw-.3);for(let i=0;i<5;i++){const ww=d*(1-(i+.5)/5)+.6;box(B,W,.6,4.5/5+.25,ww,x,H+4.5*i/5,0)}}}}
// 中: 学寮と図書館(本館 24×12m・高窓の図書館の棟と頂の小塔)
function college(B,sty){range(B,{w:24,d:12,sty,tall:true});onZ(B,TR,6,1,0,0,sty==='classic'?archP(2.6,3.6):pointed(2.6,3.8));onZ(B,DR,6.02,1,0,0,rect(1.8,2.8));
 if(sty==='classic'){box(B,W,10,.6,3,0,0,7.5);for(let i=0;i<4;i++)col(B,W,-3.9+i*2.6,8.4,.6,6.4,.36);box(B,TR,10.4,.8,3.2,0,7,7.5);gableZ(B,W,5.2,7.8,2,9.1);ring(B,W,2.4,2.4,9.6,11.2,12);const t=dome(B,MG,2.3,11.2,{n:12,fin:false});ring(B,GD,.08,.08,t-.1,t+1,6);return}
 const y=sty==='gothic'?9.8:11.5;box(B,W,2.6,2.6,2.6,0,y-.4,0);for(const f of[-1,1]){onZ(B,DK,f*1.3,f,0,y,pointed(.8,1.6));onX(B,DK,f*1.3,f,0,y,pointed(.8,1.6))}ring(B,R,1.9,0,y+2.2,y+6,8,{ph:PI/8});ring(B,GD,.07,.07,y+5.8,y+6.8,6)}
// 中の前の塀と門・奥の庭
function frontWall(B,{w,sty}){const seg=(w-5)/2;for(const s of[-1,1])box(B,W,seg,3,.7,s*(w/2-seg/2),0,0);box(B,W,5,5,1.2,0,0,0);onZ(B,DK,.6,1,0,0,sty==='classic'?archP(2.8,3.6):pointed(2.8,3.8));onZ(B,DK,-.6,-1,0,0,sty==='classic'?archP(2.8,3.6):pointed(2.8,3.8));
 if(sty==='gothic')merZ(B,-2.5,2.5,0,5);else if(sty==='brick')crowZ(B,W,2.5,5,2.5,0,4,.9);else{box(B,TR,5.4,.5,1.4,0,5,0);gableZ(B,W,2.7,5.5,1.2,.7)}}
// 大: 学院(中庭を4つの棟が囲む)。表の棟の真ん中に門の塔(様式ごと)
function gateTower(B,sty){if(sty==='gothic'){box(B,W,8,24,8,0,0,0);for(const y of[8,16])box(B,TR,8.3,.3,8.3,0,y,0);onZ(B,DK,4,1,0,0,pointed(3.4,5));onZ(B,DK,-4,-1,0,0,pointed(3.4,5));clockZ(B,4,1,18,1.4);
  ring(B,W,3.6,3.6,24,30,8,{ph:PI/8});for(let i=0;i<8;i++){const a=TAU*(i+.5)/8,m=3.6*Math.cos(PI/8)+.04;plate(B,GL,pointed(1,3),[m*Math.cos(a),25.5,m*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}
  for(const x of[-1,1])for(const z of[-1,1]){ring(B,W,.8,.8,20,30,8,{cx:x*3.6,cz:z*3.6});ring(B,R,1,0,30,32.5,8,{cx:x*3.6,cz:z*3.6})}const t=dome(B,R,3.6,30,{kind:'onion',n:12,fin:false});ring(B,GD,.08,.08,t-.1,t+1.2,6);return}
 if(sty==='classic'){box(B,W,10,13,8,0,0,0);box(B,TR,10.3,.5,8.3,0,13,0);onZ(B,DK,4,1,0,0,archP(3.4,5));onZ(B,DK,-4,-1,0,0,archP(3.4,5));for(let i=0;i<4;i++)col(B,W,-3.9+i*2.6,4.6,0,10,.45);gableZ(B,W,5.1,13.5,2.2,4.1);
  ring(B,W,3.6,3.6,13.5,17,16);for(let i=0;i<8;i++){const a=TAU*(i+.5)/8,m=3.6*Math.cos(PI/16)+.04;plate(B,GL,archP(1.1,2.2),[m*Math.cos(a),14.2,m*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}
  ring(B,TR,3.9,3.9,17,17.4,16,{cap:true});const t=dome(B,MG,3.6,17.4,{n:16,fin:false});ring(B,W,.8,.8,t-.2,t+1.6,8);ring(B,MG,1,0,t+1.6,t+3,8);return}
 box(B,W,7,22,7,0,0,0);for(const y of[7.5,15])box(B,TR,7.3,.3,7.3,0,y,0);onZ(B,DK,3.5,1,0,0,pointed(3.2,4.8));onZ(B,DK,-3.5,-1,0,0,pointed(3.2,4.8));clockZ(B,3.5,1,17.5,1.2);
 for(const s of[-1,1]){crowZ(B,W,3.5,22,4,s*3.2,4,.6)}roofZ(B,R,3.5,22,4,-3.2,3.2,.2);ring(B,R,1.6,0,26,34,8,{ph:PI/8});ring(B,GD,.07,.07,33.8,35,6)}
part('ln_M_main_gothic','学寮と図書館(ゴシック)','24×12mの石の2階建て、尖った高窓の図書館、胸壁と頂の小塔(高さ16.6m)','オックスフォードの学寮と図書館',B=>college(B,'gothic'));
part('ln_M_main_classic','学寮と図書館(柱と丸屋根)','24×12mの石の2階建て、高窓の図書館、前の柱廊と破風と緑青の丸屋根(高さ15m)','ルネサンスの図書館',B=>college(B,'classic'));
part('ln_M_main_brick','学寮と図書館(煉瓦)','24×12mの煉瓦の2階建て、尖った高窓の図書館、段の妻と頂の小塔(高さ18.3m)','北ドイツの煉瓦の大学',B=>college(B,'brick'));
for(const s of['gothic','classic','brick'])part('ln_M_gate_'+s,'学寮の表の塀と門('+{gothic:'ゴシック',classic:'柱と破風',brick:'煉瓦'}[s]+')','24m幅・高さ3mの塀、真ん中に門(幅5m・高さ5m)','学寮の表門',B=>frontWall(B,{w:24,sty:s}));
part('ln_M_garden','学寮の奥の庭','24×9mの芝と石の道と日時計','学寮の庭',B=>{box(B,GR,24,.05,9,0,0,0);box(B,'road_dirt',2,.07,9,0,0,0);ring(B,TR,.6,.6,0,.9,8,{cap:true});ring(B,GD,.5,.5,.9,1,8,{cap:true})});
for(const s of['gothic','classic','brick']){const nm={gothic:'ゴシック',classic:'柱と丸屋根',brick:'煉瓦'}[s];
 part('ln_L_tower_'+s,'学院の門の塔('+nm+')',{gothic:'8m角の石の門の塔、時計と八角の上の段と角の小塔、玉ねぎの頂(高さ35.5m)',classic:'10×8mの柱の門、破風と窓のある太鼓と緑青の丸屋根(高さ29m)',brick:'7m角の煉瓦の門の塔、時計と段の妻と細い尖り屋根(高さ35m)'}[s],{gothic:'オックスフォードのクライスト・チャーチの門の塔',classic:'ルネサンスの学院の門',brick:'北ドイツの煉瓦の大学の塔'}[s],B=>gateTower(B,s));
 part('ln_L_front_'+s,'学院の表の棟('+nm+')','11m幅・奥行き6mの2階建ての棟(門の塔の左右)','学院の表の棟',B=>range(B,{w:11,d:6,sty:s}));
 part('ln_L_side_'+s,'学院の左右の棟('+nm+')','長さ26m・奥行き6mの2階建ての学生の棟(+X が中庭)','学院の中庭の棟',B=>{const P={};range({two(k,a,b,c){B.two(k,[a[2],a[1],-a[0]],[b[2],b[1],-b[0]],[c[2],c[1],-c[0]])},push(k,a,b,c,r){B.push(k,[a[2],a[1],-a[0]],[b[2],b[1],-b[0]],[c[2],c[1],-c[0]],r?[r[2],r[1],-r[0]]:r)},g:B.g},{w:26,d:6,sty:s})});
 part('ln_L_hall_'+s,'学院の奥の図書館と食堂('+nm+')','30×8mの高窓の棟、図書館と食堂(高さ10〜12m)','学院の図書館と食堂(ホール)',B=>range(B,{w:30,d:8,sty:s,tall:true}))}
part('ln_L_court','学院の中庭','18×26mの芝と十字の石の道、真ん中の像の台','学院の中庭(クアドラングル)',B=>{box(B,GR,18,.05,26,0,0,0);box(B,'road_dirt',2.4,.07,26,0,0,0);box(B,'road_dirt',18,.07,2.4,0,0,0);box(B,TR,2,1.2,2,0,0,0);ring(B,W,.5,.4,1.2,3.4,8);ring(B,GD,.6,0,3.4,4.2,8)});

// ==================== 催し ====================
// 中: 浴場(湯殿の丸屋根・左右の広間・前の柱廊)
part('sp_M_baths','浴場','24×28mの石の浴場、真ん中の14m角の湯殿と太鼓の上の丸屋根、左右の切妻の広間、前の柱廊と破風(高さ18.5m)','ローマの浴場(テルマエ)を街の中規模に',B=>{
 box(B,W,14,9,14,0,0,-2);ring(B,W,6.6,6.6,9,10.6,16);for(let i=0;i<8;i++){const a=TAU*(i+.5)/8,m=6.6*Math.cos(PI/16)+.04;plate(B,GL,archP(1.4,1.2),[m*Math.cos(a),9.2,m*Math.sin(a)-2],[-Math.sin(a),0,Math.cos(a)],Y)}dome(B,R,6.4,10.6,{cz:-2,n:16,fin:false});
 for(const s of[-1,1]){box(B,W,5,7,18,s*9.5,0,-2);roofZ(B,R,2.5,7,2.2,-11,7,.3);for(const k of[-1,1])gableZ(B,W,2.5,7,2.2,k*9);for(let i=0;i<4;i++)onX(B,GL,s*12,s,-8+i*4,2,archP(1.4,3.4))}
 box(B,W,14,.8,5,0,0,7.5);for(let i=0;i<6;i++)col(B,W,-6+i*2.4,9.4,.8,7,.4);box(B,TR,14.4,.9,5.2,0,7.8,7.5);roofZ(B,R,7.2,8.7,2.4,5,10.1,.2);gableZ(B,W,7.2,8.7,2.4,10.1);onZ(B,DR,5,1,0,.8,rect(2.4,2.9));onZ(B,DK,5,1,0,.8,archP(3.6,5))});
// 中: 芝居小屋(20角の木の小屋・3段の回廊・茅の屋根の輪・舞台の屋根と旗)
part('sp_M_playhouse','芝居小屋(木の円い小屋)','径25mの20角の木骨と漆喰の小屋(3階・高さ10m)、茅の屋根の輪、中の土間、舞台の屋根と旗(高さ17m)','ロンドンのグローブ座',B=>{
 const n=20,R0=12.5,Ri=8.5,H=10;ring(B,PS,R0,R0,0,H,n);ring(B,PS,Ri,Ri,0,H,n,{two:true});ring(B,TH,R0+.6,Ri+.8,H,H+3.4,n,{two:true});
 for(let i=0;i<n;i++){const a=TAU*i/n;for(const r of[R0+.05,Ri-.05]){const p0=[r*Math.cos(a),0,r*Math.sin(a)];rod(B,TM,[p0[0],0,p0[2]],[p0[0],2.9,p0[2]],.2,.2);rod(B,TM,[p0[0],3.45,p0[2]],[p0[0],6.35,p0[2]],.2,.2);rod(B,TM,[p0[0],6.95,p0[2]],[p0[0],9.85,p0[2]],.2,.2)}
  const b=TAU*(i+.5)/n,m=R0*Math.cos(PI/n)+.06;for(const y of[3.3,6.7])rod(B,TM,[R0*Math.cos(a),y,R0*Math.sin(a)],[R0*Math.cos(a+TAU/n)*.999,y,R0*Math.sin(a+TAU/n)*.999],.2,.2)}
 box(B,'road_dirt',2*Ri*.95,.06,2*Ri*.95,0,0,0);box(B,PL,8,1.4,5,0,0,-6);box(B,PS,10,12,3,0,0,-9.6);roofZ(B,TH,5,12,3,-11.2,-3.5,.3);gableZ(B,PS,5,12,3,-3.5);for(const x of[-2.6,2.6])ring(B,'paint_red',.25,.25,1.4,12,8,{cx:x,cz:-4});
 rod(B,TM,[0,15,-9.6],[0,19,-9.6],.15,.15);plate(B,'flag_silver',rect(1.4,.9),[.75,18,-9.6],X,Y);onZ(B,DR,R0*Math.cos(PI/n),1,0,0,rect(2,2.6))});
part('sp_M_plaza','催しの前の広場(中)','24×4mの敷石','浴場と芝居小屋の前の広場',B=>box(B,CB,24,.08,4,0,0,0));
// 大: 円形闘技場(楕円・外のアーケード2段か3段・中の階段席・砂の闘技の場)。a,b=外の楕円の半径
function ell(B,k,a0,b0,a1,b1,y0,y1,n,o={}){for(let i=0;i<n;i++){const t0=TAU*i/n,t1=TAU*(i+1)/n,P=(a,b,y,t)=>[a*Math.cos(t),y,b*Math.sin(t)];const q=[P(a0,b0,y0,t0),P(a0,b0,y0,t1),P(a1,b1,y1,t1),P(a1,b1,y1,t0)];if(o.two){quad(B,k,...q)}else{B.push(k,q[0],q[1],q[2],[0,(y0+y1)/2,0]);B.push(k,q[0],q[2],q[3],[0,(y0+y1)/2,0])}}}
function amph(B,tiers){const A=27,Bb=35,n=40,th=[6,5,5].slice(0,tiers),H=th.reduce((s,v)=>s+v,0)+1.6,ai=12,bi=19;
 let y=0;for(let k=0;k<tiers;k++){ell(B,W,A,Bb,A,Bb,y,y+th[k],n);for(let i=0;i<n;i++){const t=TAU*(i+.5)/n,x=A*Math.cos(t)*Math.cos(PI/n),z=Bb*Math.sin(t)*Math.cos(PI/n),tx=-A*Math.sin(t),tz=Bb*Math.cos(t),L=Math.hypot(tx,tz),nx=Bb*Math.cos(t),nz=A*Math.sin(t),Ln=Math.hypot(nx,nz);
   plate(B,k===0&&(i===n/4-1||i===n/4||i===3*n/4-1||i===3*n/4)?DR:DK,archP(2.6,th[k]-1.4),[x+nx/Ln*.06,y+.3,z+nz/Ln*.06],[tx/L,0,tz/L],Y)}
  y+=th[k];ell(B,TR,A+.3,Bb+.3,A+.3,Bb+.3,y-.35,y,n)}
 ell(B,W,A,Bb,A,Bb,y,H,n);ell(B,TR,A,Bb,A-.8,Bb-.8,H,H,n,{two:true});
 ell(B,TR,A-.8,Bb-.8,ai+1.2,bi+1.2,H-.6,3.2,n,{two:true});for(let s=1;s<6;s++){const f=s/6,a=A-.8-(A-.8-ai-1.2)*f,b=Bb-.8-(Bb-.8-bi-1.2)*f,yy=H-.6-(H-3.8)*f;ell(B,W,a,b,a,b,yy,yy+.35,n,{two:true})}
 ell(B,W,ai+1.2,bi+1.2,ai,bi,3.2,3.2,n,{two:true});ell(B,W,ai,bi,ai,bi,0,3.2,n,{two:true});ell(B,'road_dirt',0,0,ai,bi,.05,.05,n,{two:true})}
part('sp_L_amph3','円形闘技場(3段のアーケード)','外の楕円 54×70m・高さ17.6mの石の円形闘技場、外に3段のアーケード、中の階段席と砂の闘技の場(22×38m)','ローマのコロッセウムを街の中規模に縮めた形',B=>amph(B,3));
part('sp_L_amph2','円形闘技場(2段のアーケード)','外の楕円 54×70m・高さ12.6mの石の円形闘技場、外に2段のアーケード、中の階段席と砂の闘技の場','ニームとアルルの円形闘技場',B=>amph(B,2));
part('sp_L_gate_arch','闘技場の大門(アーチ)','幅10m・奥行き4mの石の大門、破風と上の像の台(高さ11m)','円形闘技場の両端の大門',B=>{box(B,W,10,8,4,0,0,0);onZ(B,DK,2,1,0,0,archP(4,6));onZ(B,DK,-2,-1,0,0,archP(4,6));box(B,TR,10.4,.6,4.4,0,8,0);gableZ(B,W,5.2,8.6,2,2.2);box(B,TR,1.4,1.6,1.4,0,10.6-.2,0)});
part('sp_L_gate_tower','闘技場の大門(2本の塔)','幅12m・奥行き4mの石の大門、左右の四角い小塔と胸壁(高さ13m)','中世に城にされた闘技場の門(アルル)',B=>{box(B,W,6,8,4,0,0,0);onZ(B,DK,2,1,0,0,archP(3.6,6));onZ(B,DK,-2,-1,0,0,archP(3.6,6));for(const s of[-1,1]){box(B,W,3,12,4,s*4.5,0,0);merZ(B,s*4.5-1.5,s*4.5+1.5,2,12);merZ(B,s*4.5-1.5,s*4.5+1.5,-2,12)}merZ(B,-3,3,2,8)});
const masts=(B,y0)=>{const A=26.6,Bb=34.6,n=24;for(let i=0;i<n;i++){const t=TAU*(i+.5)/n,x=A*Math.cos(t),z=Bb*Math.sin(t);box(B,TM,.3,2.9,.3,x,y0,z);box(B,TM,.24,2.9,.24,x,y0+2.9,z);rod(B,TM,[x,y0+5.4,z],[x*.93,y0+4.3,z*.93],.14,.14);rod(B,'rope',[x,y0+5.6,z],[x*.85,y0+4.2,z*.88],.1,.1)}};
part('sp_L_masts3','闘技場の帆柱(3段の闘技場の上)','3段の闘技場の上の縁(高さ17.6m)に立つ木の柱24本(高さ5.8m)と綱','コロッセウムの日よけ(ウェラリウム)の柱',B=>masts(B,17.6));
part('sp_L_masts2','闘技場の帆柱(2段の闘技場の上)','2段の闘技場の上の縁(高さ12.6m)に立つ木の柱24本(高さ5.8m)と綱','コロッセウムの日よけ(ウェラリウム)の柱',B=>masts(B,12.6));
part('sp_L_ground','闘技場のまわりの敷石','60×80mの石畳','円形闘技場のまわりの広場',B=>box(B,CB,60,.06,80,0,0,0));

export const TOWNBIG_KIT7_IDS=['ln_M_main_gothic','ln_M_main_classic','ln_M_main_brick','ln_M_gate_gothic','ln_M_gate_classic','ln_M_gate_brick','ln_M_garden',
 ...['gothic','classic','brick'].flatMap(s=>['ln_L_tower_'+s,'ln_L_front_'+s,'ln_L_side_'+s,'ln_L_hall_'+s]),'ln_L_court',
 'sp_M_baths','sp_M_playhouse','sp_M_plaza','sp_L_amph3','sp_L_amph2','sp_L_gate_arch','sp_L_gate_tower','sp_L_masts3','sp_L_masts2','sp_L_ground'];
