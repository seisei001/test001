// 城の部品キット 第2便(12-16・項目 c-castle と m-unity)。
// 12-16 ユーザー「城の部品を充実させて」への対応。第1便(castle_parts1.js)の140部品・11の建物に、
// 足りなかった6つの組を足す(第1便の部品と城の自動生成 castle_gen2/castle_build2 は変えない。足すだけ)。
//   H 外の守り   … D字の塔(裾広がり・段・胸壁・屋根)、外門の壁、丸い塔の根元の拍車、狭間の板戸、木の柵の門と見張り台、石畳
//   I 塔の付属   … 歩廊へ抜ける戸口の段(丸い塔・四角い塔)、見張り部屋、かがり火、巻き上げの腕木、塔の煙突、天守の外階段
//   J 丘と段差   … 土の丘(モット)と木の階段、丘の上の輪の天守(シェル・キープ)、岩、広い石段、土の坂、段の土台、坂の城壁の継ぎ
//   K 中庭の建物 … 台所・厩・兵舎・鍛冶場を組む壁(石の1階・木組みの2階)・妻・屋根・煙突・かまど・炉・小物
//   L 渡り廊下   … 木の渡り廊下の一間と端、石の脚、回廊(アーチの列の一間と端)
//   M 戦の道具   … 投石機(平衡錘)・投石機(ねじり)・大弓・油の大釜・石の山・矢の束・破城槌・木の盾
// 手本: 英語版 Wikipedia の本文(Motte-and-bailey castle・Shell keep・Barbican・D-shaped tower(Welsh castles)・
//   Trebuchet・Mangonel・Ballista・Battering ram・Mantlet・Timber framing・Undercroft・Cloister)で読んだ構法と寸法の目安。
//   写真は通信設定で開けないので見ていない。寸法は私の見立て(仮)。
// 約束は第1便と同じ: 単位m・+Y が上・表(城の外・建物の外)は +Z・外から見える面だけ・開口は奥を dark でふさぐ。
import {CK,CASTLE_BUILDINGS} from './castle_parts1.js';
import {box,rod,ring,plate,X,Y,part,addHouse} from './fantasy_kit1.js';
const {PI,TAU,LW,WT,SH,PT,PB,KH,RN,F,P,FZ,tri,quad,wallFace,reveal,fill,hole,prism,flatBottom,facet,side,disc,PH,
 MERLON,merlon,merW,corbels,ringWall,sqWall,quoins,pyramid,pick,roundTower,wallRun,hall}=CK;
const CC=()=>CK.cc();
const MX='城の部品: 外の守り(D字の塔・外門・柵)',MT='城の部品: 塔の付属',MJ='城の部品: 丘と段差',MV='城の部品: 中庭の建物',ML='城の部品: 渡り廊下と回廊',MM='城の部品: 戦の道具';
const two=(B,k,a,b,c,d)=>{B.two(k,a,b,c);B.two(k,a,c,d)};
// 12-16 厚みのある板(屋根板など): 表の四角 a,b,c,d(ref の反対へ向く)と、厚さ t の裏・4つの小口
const slab=(B,k,a,b,c,d,ref,t=.08,k2=k+'|0.6')=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n);n=n.map(x=>x/l);
 const m=[(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2];if((ref[0]-m[0])*n[0]+(ref[1]-m[1])*n[1]+(ref[2]-m[2])*n[2]>0)n=n.map(x=>-x);
 const o=p=>[p[0]-n[0]*t,p[1]-n[1]*t,p[2]-n[2]*t],A=o(a),Bq=o(b),C=o(c),D=o(d),mid=[m[0]-n[0]*t/2,m[1]-n[1]*t/2,m[2]-n[2]*t/2],out=[m[0]+n[0]*9,m[1]+n[1]*9,m[2]+n[2]*9];
 quad(B,k,a,b,c,d,mid);quad(B,k2,A,Bq,C,D,out);for(const [p,q,P2,Q] of[[a,b,A,Bq],[b,c,Bq,C],[c,d,C,D],[d,a,D,A]])quad(B,k2,p,q,Q,P2,mid)};
const fin=(B,x,y,z)=>{ring(B,'brass',.12,.18,y,y+.2,6,{cx:x,cz:z,cap:false});ring(B,'brass',.18,.02,y+.2,y+.9,6,{cx:x,cz:z})};
const door=(h)=>({...h,door:1});

// ==================== 多角形の筒の道具(D字の塔に使う) ====================
// pts=[x,z] の凸の多角形。辺ごとの枠(表=外向き)
function polyEdges(pts,y=0){const n=pts.length,c=pts.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]);
 return pts.map((a,i)=>{const b=pts[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];let nn=[dz/l,0,-dx/l];
  if(nn[0]*(m[0]-c[0])+nn[2]*(m[1]-c[1])<0)nn=[-nn[0],0,-nn[2]];return{f:F([m[0],y,m[1]],[dx/l,0,dz/l],Y,nn),hw:l/2,l,a,b}})}
// 内へ t だけ縮めた多角形(t<0 で外へ広げる)
function inset(pts,t){const E=polyEdges(pts),n=pts.length;return pts.map((p,i)=>{const e0=E[(i-1+n)%n],e1=E[i];
 const p0=[e0.a[0]-t*e0.f.n[0],e0.a[1]-t*e0.f.n[2]],d0=[e0.f.u[0],e0.f.u[2]],p1=[e1.a[0]-t*e1.f.n[0],e1.a[1]-t*e1.f.n[2]],d1=[e1.f.u[0],e1.f.u[2]];
 const den=d0[0]*d1[1]-d0[1]*d1[0];if(Math.abs(den)<1e-9)return p1;const s=((p1[0]-p0[0])*d1[1]-(p1[1]-p0[1])*d1[0])/den;return[p0[0]+d0[0]*s,p0[1]+d0[1]*s]})}
function polyWall(B,k,pts,y0,y1,holesOf=()=>[],d=.5){polyEdges(pts).forEach((e,i)=>{const H=holesOf(i,e);wallFace(B,k,e.f,-e.hw,e.hw,y0,y1,H);
 H.forEach(h=>h.door?(reveal(B,k+'|0.75',e.f,h,1.2,0,false),fill(B,'door_wood',e.f,h,-1.2)):hole(B,k+'|0.8',e.f,h,d))})}
// 胸壁(外の腰壁・内の面・上のふた・凸・床)。mer(i,e)=その辺の凸の位置の並び
function polyPar(B,pts,kind,mer=()=>[]){const hb=kind==='plain'?1.3:PB,E=polyEdges(pts),I=polyEdges(inset(pts,PT));
 E.forEach((e,i)=>{const g=I[i];wallFace(B,'stone_cut',e.f,-e.hw,e.hw,0,hb);wallFace(B,'stone_cut',g.f,-g.hw,g.hw,0,hb,[],0,-1);
  quad(B,'rubble',[e.a[0],hb,e.a[1]],[e.b[0],hb,e.b[1]],[g.b[0],hb,g.b[1]],[g.a[0],hb,g.a[1]],[(e.a[0]+g.b[0])/2,hb-1,(e.a[1]+g.b[1])/2]);
  if(kind!=='plain')for(const [u,w] of mer(i,e))merlon(B,e.f,u,kind,Math.min(w,merW(kind)),hb)});
 const ip=inset(pts,PT-.02),n=ip.length,c=ip.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]);
 for(let i=0;i<n;i++){const a=ip[i],b=ip[(i+1)%n];tri(B,'rubble|0.85',[c[0],0,c[1]],[a[0],0,a[1]],[b[0],0,b[1]],[c[0],-1,c[1]])}}
// 多角形の屋根(頂 apex=[x,z]・高さ h)。軒の裏(under=壁の外の多角形)も作る
function polyRoof(B,pts,h,apex,under=null){const E=polyEdges(pts);E.forEach((e,i)=>tri(B,i%2?'slate|0.92':'slate',[e.a[0],0,e.a[1]],[e.b[0],0,e.b[1]],[apex[0],h,apex[1]],[apex[0],-1,apex[1]]));
 if(under){const U=polyEdges(under);E.forEach((e,i)=>quad(B,'slate|0.7',[e.a[0],-.01,e.a[1]],[e.b[0],-.01,e.b[1]],[U[i].b[0],-.01,U[i].b[1]],[U[i].a[0],-.01,U[i].a[1]],[apex[0],5,apex[1]]))}
 fin(B,apex[0],h-.05,apex[1])}

// ==================== H 外の守り ====================
// D字の塔: 前(城の外・+Z)が半円、後ろ(中庭)が平ら。幅8m・出6m。原点=後ろの面の真ん中(城壁の内の面に合わせる)。
// 城壁(厚さ2m)の外へ4m出る。13世紀のウェールズの城の塔の型(正面は丸く矢を逸らし、中庭の側は平らで部屋を取りやすい)
const DP=(()=>{const p=[[-4,0],[4,0],[4,2]];for(let j=1;j<8;j++){const t=PI*j/8;p.push([4*Math.cos(t),2+4*Math.sin(t)])}p.push([-4,2]);return p})();
// 辺の番号: 0=後ろ・1=右の横(x=+4)・2〜9=前の半円・10=左の横(x=-4)
const SL=(u=0)=>[{u0:u-.07,u1:u+.07,v0:1.2,v1:2.8}];
part('ck_dt_batter','D字の塔の裾広がり','根元の斜めの石積み(高さ2m・前の半円で1m外へ)。後ろ(中庭)の面に低い戸口(幅1.2m)',MX,B=>{
 ring(B,'rubble',5,4,0,2,8,{cz:2,a0:0,a1:PI});for(const s of[-1,1])quad(B,'rubble',[s*5,0,2],[s*5,0,0],[s*4,2,0],[s*4,2,2],[0,1,1]);
 const f=F([0,0,0],X,Y,[0,0,-1]),D={u0:-.6,u1:.6,v0:0,vs:1.3,a:'r',door:1};wallFace(B,'rubble',f,-4,4,0,2,[D]);for(const s of[-1,1])tri(B,'rubble',[s*4,0,0],[s*5,0,0],[s*4,2,0],[0,1,5]);
 reveal(B,'rubble|0.75',f,D,1.2,0,false);fill(B,'door_wood',f,D,-1.2)});
part('ck_dt_seg','D字の塔(1段)','D字の石の筒(幅8m・出6m・高さ4m)',MX,B=>polyWall(B,'stone_cut',DP,0,SH));
part('ck_dt_slit','D字の塔(1段・矢狭間)','前の半円に十字の矢狭間2つと細い矢狭間2つ(左右そろえる)',MX,B=>polyWall(B,'stone_cut',DP,0,SH,i=>i===3||i===8?CK.slitH(0):i===5||i===6?SL():[]));
part('ck_dt_win','D字の塔(1段・窓)','後ろ(中庭)の面にアーチの窓2つ、前に細い矢狭間2つ',MX,B=>polyWall(B,'stone_cut',DP,0,SH,i=>i===0?[-2,2].map(u=>({u0:u-.4,u1:u+.4,v0:1.2,vs:2.3,a:'r'})):i===5||i===6?SL():[],.45));
part('ck_dt_wdoor','D字の塔(1段・歩廊の戸口)','両横の面に、城壁の歩廊へ出る戸口(幅1.1m)。この段の下の端を歩廊の床に合わせる',MX,B=>polyWall(B,'stone_cut',DP,0,SH,i=>i===1?[door({u0:-.85,u1:.25,v0:0,vs:1.65,a:'r'})]:i===10?[door({u0:-.25,u1:.85,v0:0,vs:1.65,a:'r'})]:i===5||i===6?SL():[]));
const dMer=(i,e)=>i===0?[]:i===1||i===10?[[0,1.0]]:[[0,.95]];
for(const k in MERLON)part('ck_dt_par_'+k,'D字の塔の歩廊と胸壁('+MERLON[k].n+')','塔の頂の床と胸壁。凸は前の半円の各面と両横(後ろは腰壁だけ)',MX,B=>polyPar(B,DP,k,dMer));
part('ck_dt_roof','D字の塔の屋根(胸壁の内)','胸壁の内に軒を置く、半円の向きの円すいに近い屋根(高さ4.6m)。頂に真鍮の飾り',MX,B=>polyRoof(B,inset(DP,PT+.05),4.6,[0,2]));
part('ck_dt_roof_x','D字の塔の屋根(壁の上に軒)','胸壁の無い塔の頂に、壁の外へ0.55m軒を出す屋根。軒の裏も作る',MX,B=>polyRoof(B,inset(DP,-.55),5.4,[0,2],DP));
// 外門の壁(張り出し門の先の門)。幅8m・厚さ2m・高さ6m・アーチの通り(幅3.6m)
const GA={u0:-1.8,u1:1.8,v0:0,vs:3.0,a:'r'};
part('ck_g_arch','外門の壁(アーチ)','張り出し門(バービカン)の先の門の壁(幅8m・厚さ2m・高さ6m)。アーチの通り・石畳・上の床。上に胸壁(城壁の一間)を2つ載せる',MX,B=>{const W=4;
 wallFace(B,'stone_cut',FZ(1),-W,W,0,6,[GA]);wallFace(B,'stone_cut',FZ(-1),-W,W,0,6,[GA],0,-1);reveal(B,'stone_cut|0.7',FZ(1),GA,2,0,false);
 quad(B,'cobble',[-1.8,.02,-1],[1.8,.02,-1],[1.8,.02,1],[-1.8,.02,1],[0,-1,0]);quad(B,'rubble|0.85',[-W,6,-1],[W,6,-1],[W,6,1],[-W,6,1],[0,5,0]);
 for(const s of[-1,1])two(B,'stone_cut|0.9',[s*W,0,-1],[s*W,0,1],[s*W,6,1],[s*W,6,-1]);quoins(B,W,0,6)});
// 拍車(スパー): 丸い塔の根元に付く三角すいの石の控え(高さ6m・前へ3m)。坑道掘りと破城槌を逸らす
for(const [R,tag,nm] of[[4,'rt4','大'],[3,'rt3','小']])part('ck_'+tag+'_spur','丸い塔('+nm+')の拍車','根元の表(+Z)に付く三角すいの石の控え(高さ6m・塔から3m前へ)',MX,B=>{
 const a=25*PI/180,L=[-R*Math.sin(a),0,R*Math.cos(a)],Rr=[R*Math.sin(a),0,R*Math.cos(a)],T=[0,0,R+3],A=[0,6,R*Math.cos(PI/RN)];tri(B,'rubble',L,T,A,[0,3,0]);tri(B,'rubble|0.92',T,Rr,A,[0,3,0])});
part('ck_w_shutter','狭間の板戸','胸壁の真ん中の狭間(凸の間)に吊る板の戸。上の軸で外へ30度開く(歩廊の一間の上に置く)',MX,B=>{const z=WT/2-PT/2,y=PB+.95;
 box(B,'timber',.84,.08,.08,0,y-.04,z,0,'');const t=PI/6,a=[0,y,z],b=[0,y-.85*Math.cos(t),z+.85*Math.sin(t)];
 plate(B,'plank',[[-.38,0],[.38,0],[.38,.85],[-.38,.85]],[0,b[1],b[2]],X,[0,Math.cos(t),-Math.sin(t)]);rod(B,'dark',[.3,y,z],[.3,b[1]+.15,b[2]+.06],.03,.03)});
part('ck_palisade_gate','木の柵の門','柵の一間(4m)の門。丸太の門柱2本(高さ3.6m)・まぐさ・板の扉2枚(横桟と斜めの筋かい)',MX,B=>{
 for(const s of[-1,1]){box(B,'bark',.36,3.6,.36,s*1.9,0,0,0,'b');ring(B,'bark|0.85',.22,.02,3.6,4.0,4,{cx:s*1.9,ph:PI/4})}box(B,'timber',4.2,.3,.3,0,3.2,0,0,'');
 for(const s of[-1,1]){for(let i=0;i<5;i++)box(B,i%2?'plank':'plank|0.9',.34,2.8,.08,s*(.2+i*.34),.1,.1,0,'');for(const y of[.5,2.4])box(B,'timber',1.7,.14,.1,s*.9,y,.19,0,'');
  rod(B,'timber|0.9',[s*.15,.6,.19],[s*1.65,2.4,.19],.12,.08)}});
part('ck_pal_tower','木の見張り台','柵の内に立つ見張り台(3m角・床の高さ6.5m)。丸太の柱4本・X の筋かい2段・板の手すり・草ぶきの四角すいの屋根',MX,B=>{const top=6.5,h=1.35;
 for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])box(B,sx*sz>0?'bark':'bark|0.9',.3,top+2.6,.3,sx*h,0,sz*h,0,'b');
 for(let i=0;i<4;i++){const f=side(h,i);for(const [y0,y1] of[[.4,3.2],[3.4,6.2]]){rod(B,'timber',P(f,-h,y0,.2),P(f,h,y1,.2),.12,.1);rod(B,'timber|0.85',P(f,h,y0,.2),P(f,-h,y1,.2),.12,.1)}}
 box(B,'plank',3.3,.15,3.3,0,top-.15,0,0,'');for(const s of[-1,1])box(B,'timber',.22,.22,3.3,s*.8,top-.37,0,0,'');
 for(let i=0;i<4;i++){const f=side(1.65,i,top);wallFace(B,'plank',f,-1.65,1.65,0,1.1);wallFace(B,'plank|0.75',f,-1.65,1.65,0,1.1,[],-.05,-1)}
 pyramid(B,'thatch',2.3,1.9,top+2.6);fin(B,0,top+4.45,0)});
part('ck_y_paving','石畳(4m角)','中庭や門の前の石畳の一枚(4m角・厚さ0.05m)',MX,B=>box(B,'cobble',4,.05,4,0,0,0,0,'b'));

// ==================== I 塔の付属 ====================
// 歩廊の戸口の段: 角の塔で、壁が来る2つの面(+Z と -X)に戸口(幅0.8m・高さ1.9m)。回して4つの角に使う
for(const [R,tag,nm] of[[4,'rt4','大'],[3,'rt3','小']]){
 part('ck_'+tag+'_wdoor','丸い塔('+nm+')(1段・歩廊の戸口)','城壁の歩廊へ出る戸口を2つ(表 +Z と左 -X の面)。角の塔の、壁が来る2面に合わせて回す',MT,B=>ringWall(B,'stone_cut',R,RN,0,SH,i=>i===0||i===4?[door({u0:-.4,u1:.4,v0:0,v1:1.9})]:i===10||i===14?SL():[]));
 part('ck_'+tag+'_watch','丸い塔('+nm+')の見張り部屋','塔の頂の胸壁の内に立つ小さな丸い部屋(高さ2.6m)。四方の窓・戸口・円すいの屋根',MT,B=>{const r=R>3?2.0:1.6,rc=r*Math.cos(PI/12)+.01;
  ring(B,'stone_cut',r,r,0,2.6,12,{ph:PH(12)});for(let i=0;i<4;i++){const t=PI*i/2;box(B,'dark',i===3?.7:.45,i===3?1.9:.6,.04,Math.cos(t)*rc,i===3?0:1.2,Math.sin(t)*rc,-t+PI/2,'')}
  ring(B,'slate',r+.4,.04,2.6,2.6+r*1.6,12,{ph:PH(12),ks:['slate','slate|0.9']});fin(B,0,2.55+r*1.6,0)})}
part('ck_st_sdoor','四角い塔(1段・横の戸口)','横(+X)の面に、渡り廊下や歩廊へ出る戸口(幅1.1m)。ほかの面に矢狭間',MT,B=>{
 sqWall(B,'stone_cut',4,0,SH,i=>i===1?[door({u0:-.55,u1:.55,v0:0,vs:1.65,a:'r'})]:CK.slitH(0));quoins(B,4,0,SH)});
part('ck_beacon','かがり火の籠','塔の頂の木の柱(1.6m)に載る鉄の籠と燃える炭。合図の火',MT,B=>{box(B,'timber',.2,1.6,.2,0,0,0,0,'b');ring(B,'dark',.3,.6,1.6,2.15,8,{two:true});
 ring(B,'lava',.5,.08,1.7,2.2,8,{});for(let i=0;i<4;i++){const t=PI/4+i*PI/2;rod(B,'dark',[0,1.2,0],[.45*Math.cos(t),1.75,.45*Math.sin(t)],.04,.04)}});
part('ck_hoist','巻き上げの腕木','胸壁の上から外へ出す木の腕(出2.8m)・支えの斜めの木・巻き胴・綱と鉄の鉤。石や水を引き上げる',MT,B=>{
 box(B,'timber',.25,2.6,.25,0,0,0,0,'b');rod(B,'timber|0.9',[0,2.47,-.12],[0,2.47,2.8],.22,.22);rod(B,'timber|0.8',[0,1.2,.12],[0,2.36,1.4],.14,.14);
 rod(B,'rope',[0,2.36,2.6],[0,.7,2.6],.06,.06);box(B,'dark',.25,.3,.25,0,.4,2.6,0,'');box(B,'timber|0.85',.2,.9,.2,-.6,0,-.8,0,'b');box(B,'timber|0.85',.2,.9,.2,.6,0,-.8,0,'b');
 ring(B,'timber|0.7',.2,.2,-.5,.5,8,{});});
part('ck_t_chimney','塔の煙突','塔の頂の床から立つ石の煙突(0.9m角・高さ2.4m)とかぶせ石・煙の口',MT,B=>{box(B,'stone_cut',.9,2.2,.9,0,0,0,0,'b');box(B,'rubble',1.15,.2,1.15,0,2.2,0,0,'');
 quad(B,'dark',[-.25,2.41,-.25],[.25,2.41,-.25],[.25,2.41,.25],[-.25,2.41,.25],[0,0,0])});
part('ck_kp_forestair','天守の外階段','高い戸口(床の高さ6m)へ上がる石の外階段。壁に沿う15段と、戸口の前の踊り場(2.4m×1.6m)と腰壁。原点=天守の表の面',MT,B=>{const n=15;
 for(let i=0;i<n;i++)box(B,i%2?'rubble':'rubble|0.92',.4,(i+1)*.4,1.3,-1.2-(n-i)*.4+.2,0,.95,0,'b'+(i<n-1?'px':''));
 box(B,'rubble|0.97',2.4,6,1.6,0,0,1.1,0,'b');box(B,'stone_cut',2.4,.9,.3,0,6,1.75,0,'b');box(B,'stone_cut',.3,.9,1.3,1.05,6,.95,0,'b')});

// ==================== J 丘と段差 ====================
// 土の丘(モット): 下の半径20m・上の半径10m・高さ8m。上は草
part('ck_motte','土の丘(モット)','土を盛った丘(下の半径20m・上の半径10m・高さ8m)。頂は平らな草地。上に輪の天守や木の塔を立てる',MJ,B=>{
 ring(B,'earth',20,10,0,8,24,{ks:['earth','earth|0.92']});disc(B,'grass',10,24,8,0)});
part('ck_motte_stair','丘の木の階段','丘の斜面を上がる木の階段(20段・幅1.4m)。斜めの側桁4組。原点=丘の裾、-Z へ上がる',MJ,B=>{const n=20;
 for(let i=0;i<n;i++)box(B,i%2?'plank':'plank|0.88',1.4,.08,.44,0,(i+1)*.4-.08,-(i+.5)*.5,0,'');
 for(let j=0;j<4;j++)for(const s of[-1,1])rod(B,j%2?'timber':'timber|0.9',[s*.76,j*2-.1,-j*2.5],[s*.76,j*2+1.9,-(j+1)*2.5],.12,.25);
 for(let j=0;j<=4;j+=2)for(const s of[-1,1])box(B,'timber|0.8',.1,1.0,.1,s*.76,j*2,-j*2.5,0,'b')});
// 輪の天守(シェル・キープ): 丘の頂を囲む石の輪(外の半径9m・厚さ1.2m・24角)。内は小屋の並ぶ中庭
const SR=9,SI=7.8,SN=24;
function shellWall(B,holes=()=>[]){ringWall(B,'stone_cut',SR,SN,0,SH,holes,.5);for(let i=0;i<SN;i++){const {f,hw}=facet(SI,SN,i,0),H=holes(i,hw);wallFace(B,'stone_cut',f,-hw,hw,0,SH,H,0,-1);H.forEach(h=>h.door&&fill(B,'door_wood|0.8',f,h,.01,-1))}}
part('ck_shell_seg','輪の天守(1段)','丘の頂を囲む石の輪(外の半径9m・厚さ1.2m・高さ4m・24角)。内の面も作る',MJ,B=>shellWall(B));
part('ck_shell_slit','輪の天守(1段・矢狭間)','輪の外に4つおきの矢狭間',MJ,B=>shellWall(B,i=>i%4===2?SL():[]));
part('ck_shell_door','輪の天守(1段・門)','表(+Z)の面にアーチの門(幅1.2m)。厚い戸の板。ほかに矢狭間',MJ,B=>shellWall(B,i=>i===0?[door({u0:-.6,u1:.6,v0:0,vs:1.8,a:'r'})]:i%4===2?SL():[]));
for(const k in MERLON)part('ck_shell_par_'+k,'輪の天守の歩廊と胸壁('+MERLON[k].n+')','輪の上の歩廊(輪の形の床)と外の胸壁。凸は1つおきの面',MJ,B=>{const hb=k==='plain'?1.3:PB;
 for(let i=0;i<SN;i++){const {f,hw,Rc}=facet(SR,SN,i,0),hi=(Rc-PT)*Math.tan(PI/SN),g=facet(SI,SN,i,0);wallFace(B,'stone_cut',f,-hw,hw,0,hb);
  wallFace(B,'stone_cut',F(P(f,0,0,-PT),f.u,Y,f.n),-hi,hi,0,hb,[],0,-1);quad(B,'rubble',P(f,-hi,hb,-PT),P(f,hi,hb,-PT),P(f,hw,hb,0),P(f,-hw,hb,0),P(f,0,hb-1,-.3));
  quad(B,'rubble|0.85',P(f,-hi,0,-PT),P(f,hi,0,-PT),P(g.f,g.hw,0,0),P(g.f,-g.hw,0,0),P(f,0,-1,-.3));
  if(k!=='plain'&&i%2===0)merlon(B,f,0,k,Math.min(merW(k),hw*1.6),hb)}});
// 岩(城の下の地面の岩場)
const rock=(B,s)=>{const H=[[1.7,0],[1.55,.7],[1.2,1.3],[.6,1.75],[.05,1.9]];for(let i=0;i<H.length-1;i++)ring(B,'rock',H[i][0]*s,H[i+1][0]*s,H[i][1]*s,H[i+1][1]*s,7,{ks:['rock','rock|0.88','rock|0.95']})};
part('ck_rock','岩','地面から出る丸みのある岩(半径1.7m・高さ1.9m)',MJ,B=>rock(B,1));
part('ck_rock_big','大きな岩','城の立つ岩場の大きな岩(半径4.3m・高さ4.8m)',MJ,B=>rock(B,2.5));
part('ck_steps_wide','広い石段(3段)','中庭の段差を上がる幅4mの石段(1段0.3m・踏み面0.5m)。上は0.9m',MJ,B=>{for(let i=0;i<3;i++)box(B,i%2?'rubble':'rubble|0.92',4,.3*(i+1),.5,0,0,.75-i*.5,0,'b')});
part('ck_ramp','土の坂','幅4m・長さ8mで2m上がる土の坂(-Z へ上がる)。上に石の道',MJ,B=>{prism(B,'earth',[[4,0],[-4,0],[-4,2]],F([0,0,0],[0,0,1],Y,[1,0,0]),-2,2,flatBottom);
 const t=Math.atan2(2,8);quad(B,'cobble',[-1.2,.03,4],[1.2,.03,4],[1.2,2.03,-4],[-1.2,2.03,-4],[0,-5,0])});
part('ck_earth_step','段の土台(土)','坂に立つ城の下の土の段(4m×8m・高さ2m・上は草)。積んで坂を作る',MJ,B=>{box(B,'earth',4,2,8,0,0,0,0,'bt');quad(B,'grass',[-2,2,-4],[2,2,-4],[2,2,4],[-2,2,4],[0,0,0])});
part('ck_tr_block','段の土台(石の土留め)','表(+Z)を石の土留めにした土の段(4m×4m・高さ2m)。上は草・かぶせ石',MJ,B=>{box(B,'earth',4,2,4,0,0,-2,0,'btf');wallFace(B,'rubble',FZ(0),-2,2,0,2);
 box(B,'stone_cut|0.9',4,.2,.5,0,2,-.15,0,'b');quad(B,'grass',[-2,2,-4],[2,2,-4],[2,2,-.4],[-2,2,-.4],[0,0,-2])});
// 坂の城壁: 一間ごとに2m上がる。上の一間の端の切り口と、歩廊の段
part('ck_w_end2','城壁の端(半段・2m)','坂で一段上がる城壁の、下の一間の歩廊の上に見える端の切り口(厚さ2m・高さ2m)',MJ,B=>two(B,'stone_cut',[0,0,-WT/2],[0,0,WT/2],[0,2,WT/2],[0,2,-WT/2]));
part('ck_w_walkstep','歩廊の段(2m上がる)','坂の城壁で、歩廊を次の一間へ2m上がる石の段(5段・幅1.4m)。原点=一間の端・歩廊の床。-X から +X へ上がる',MJ,B=>{
 for(let i=0;i<5;i++)box(B,i%2?'rubble':'rubble|0.92',.5,.4*(i+1),1.4,-2.25+i*.5,0,-WT/2+.7,0,'b'+(i<4?'px':''))});

// ==================== K 中庭の建物(台所・厩・兵舎・鍛冶場) ====================
// 一間4m・奥行き8m(壁の中心が ±4)。1階は石(高さ3.2m・厚さ0.8m)、2階は木組み(高さ2.8m)、屋根は45度。
// 壁の部品の原点=石の壁の厚みの真ん中・下の端。表(+Z)が外。木組みは石の外の面にそろえる(厚さ0.3m)
const SVH=3.2,TFH=2.8,SW=.4;
function svStone(B,H=[],d=.5){const f=FZ(SW);wallFace(B,'stone_cut',f,-LW/2,LW/2,0,SVH,H);wallFace(B,'stone_cut',FZ(-SW),-LW/2,LW/2,0,SVH,H,0,-1);
 H.forEach(h=>h.door?(reveal(B,'stone_cut|0.75',f,h,2*SW,0,false),fill(B,'door_wood',f,h,-.55)):hole(B,'stone_cut|0.8',f,h,d));quad(B,'rubble|0.9',[-LW/2,SVH,-SW],[LW/2,SVH,-SW],[LW/2,SVH,SW],[-LW/2,SVH,SW],[0,0,0])}
part('ck_sv_wall','建屋の石の壁(一間)','1階の石の壁(長さ4m・高さ3.2m・厚さ0.8m)',MV,B=>svStone(B));
part('ck_sv_door','建屋の石の壁(一間・戸口)','アーチの戸口(幅1.4m・高さ2.3m)',MV,B=>svStone(B,[door({u0:-.7,u1:.7,v0:0,vs:1.6,a:'r'})]));
part('ck_sv_wide','建屋の石の壁(一間・大戸)','荷車や馬の入る大戸(幅3m・高さ2.6m)。板の扉2枚(斜めの筋かい)と上の木のまぐさ',MV,B=>{const h={u0:-1.5,u1:1.5,v0:0,v1:2.6},f=FZ(SW);
 wallFace(B,'stone_cut',f,-LW/2,LW/2,0,SVH,[h]);wallFace(B,'stone_cut',FZ(-SW),-LW/2,LW/2,0,SVH,[h],0,-1);reveal(B,'stone_cut|0.75',f,h,2*SW,0,false);
 quad(B,'rubble|0.9',[-LW/2,SVH,-SW],[LW/2,SVH,-SW],[LW/2,SVH,SW],[-LW/2,SVH,SW],[0,0,0]);box(B,'timber',3.4,.3,.25,0,2.6,SW+.08,0,'');
 for(const s of[-1,1]){plate(B,'plank',[[0,0],[1.48,0],[1.48,2.58],[0,2.58]],[s>0?.01:-1.49,0,SW-.3],X,Y);box(B,'timber|0.85',1.4,.12,.06,s*.75,.4,SW-.24,0,'');box(B,'timber|0.85',1.4,.12,.06,s*.75,2.2,SW-.24,0,'');
  rod(B,'timber|0.9',[s*.1,.5,SW-.24],[s*1.4,2.15,SW-.24],.1,.06)}});
part('ck_sv_win','建屋の石の壁(一間・窓)','四角い窓(幅1m・高さ1m)と、外へ開いた板の雨戸2枚',MV,B=>{const h={u0:-.5,u1:.5,v0:1.2,v1:2.2};svStone(B,[h],.5);
 for(const s of[-1,1])plate(B,'plank|0.85',[[0,0],[.5,0],[.5,1],[0,1]],[s>0?.52:-1.02,1.2,SW+.03],X,Y)});
part('ck_sv_vent','建屋の石の壁(一間・風抜き)','細い縦の風抜き2つ(倉・厩)',MV,B=>svStone(B,[-1,1].map(u=>({u0:u-.08,u1:u+.08,v0:1.2,v1:2.6})),.5));
// 木組みの2階(柱・土台・桁・胴差し・筋かい、間は漆喰)
function svTF(B,W,H=[],door_=null){const z=SW-.15,f=FZ(SW-.02),g=FZ(SW-.3),HH=door_?[...H,door_]:H;
 wallFace(B,'plaster',f,-W/2,W/2,0,TFH,HH);wallFace(B,'plaster|0.9',g,-W/2,W/2,0,TFH,HH,0,-1);HH.forEach(h=>h===door_?(reveal(B,'timber|0.8',f,h,.28,0,false),fill(B,'door_wood',f,h,-.2)):(reveal(B,'timber|0.8',f,h,.28),fill(B,'glass',f,h,-.15)));
 box(B,'timber',W,.2,.32,0,0,z,0,'');box(B,'timber',W,.2,.32,0,TFH-.2,z,0,'');const m=Math.round(W/2),posts=[...Array(m+1)].map((_,j)=>-W/2+.1+j*(W-.2)/m);
 posts.forEach((u,j)=>box(B,j%2?'timber|0.9':'timber|0.93',.2,TFH-.4,.32,u,.2,z,0,'bt'));
 for(let j=0;j+1<posts.length;j++){const a=posts[j]+.1,b=posts[j+1]-.1,busy=HH.some(h=>h.u1>a&&h.u0<b);
  if(!busy){box(B,'timber|0.85',b-a,.16,.3,(a+b)/2,1.3,z,0,'');rod(B,'timber|0.95',[a,.25,z+.01],[a+(b-a)*.5,1.28,z+.01],.14,.28);rod(B,'timber|0.95',[b,.25,z+.01],[b-(b-a)*.5,1.28,z+.01],.14,.28)}
  else for(const h of HH){if(h.u1>a&&h.u0<b&&h.v0>.25)box(B,'timber|0.85',h.u1-h.u0+.2,.14,.3,(h.u0+h.u1)/2,h.v0-.14,z,0,'');if(h.u1>a&&h.u0<b)box(B,'timber|0.85',h.u1-h.u0+.2,.14,.3,(h.u0+h.u1)/2,h.v1!=null?h.v1:h.vs+.5,z,0,'')}}}
part('ck_sv_tf','建屋の木組みの2階(一間)','2階の木組みの壁(長さ4m・高さ2.8m)。土台と桁・柱3本・胴差し・斜めの筋かい・間は漆喰',MV,B=>svTF(B,LW));
part('ck_sv_tf_win','建屋の木組みの2階(一間・窓)','木組みの2階に窓2つ(幅0.8m・ガラス)',MV,B=>svTF(B,LW,[-1,1].map(u=>({u0:u-.4,u1:u+.4,v0:1.0,v1:2.1}))));
part('ck_sv_tf_door','建屋の木組みの2階(一間・戸口)','2階の戸口(幅1m・高さ2m)。外階段から入る',MV,B=>svTF(B,LW,[],{u0:-1.5,u1:-.5,v0:0,v1:2.05}));
// 妻の側(奥行き8m+壁の厚み=8.8m)
const EW=8+2*SW;
function svEnd(B,H=[]){const f=FZ(SW);wallFace(B,'stone_cut',f,-EW/2,EW/2,0,SVH,H);wallFace(B,'stone_cut',FZ(-SW),-EW/2+2*SW,EW/2-2*SW,0,SVH,H,0,-1);
 H.forEach(h=>h.door?(reveal(B,'stone_cut|0.75',f,h,2*SW,0,false),fill(B,'door_wood',f,h,-.55)):hole(B,'stone_cut|0.8',f,h,.5));
 for(const s of[-1,1])quad(B,'stone_cut|0.95',[s*EW/2,0,SW],[s*EW/2,0,-SW],[s*EW/2,SVH,-SW],[s*EW/2,SVH,SW],[0,1,0]);quad(B,'rubble|0.9',[-EW/2,SVH,-SW],[EW/2,SVH,-SW],[EW/2,SVH,SW],[-EW/2,SVH,SW],[0,0,0])}
part('ck_sv_end','建屋の妻の石の壁(窓)','妻の側の1階の石の壁(幅8.8m・高さ3.2m)。真ん中に小さな窓',MV,B=>svEnd(B,[{u0:-.4,u1:.4,v0:1.4,v1:2.3}]));
part('ck_sv_end_plain','建屋の妻の石の壁(窓なし)','妻の側の1階の石の壁(幅8.8m)。煙突やかまどを付ける側',MV,B=>svEnd(B));
part('ck_sv_end_door','建屋の妻の石の壁(戸口)','妻の側の1階の石の壁に戸口(幅1.4m)',MV,B=>svEnd(B,[door({u0:-.7,u1:.7,v0:0,vs:1.6,a:'r'})]));
part('ck_sv_end_tf','建屋の妻の木組み(2階)','妻の側の2階の木組み(幅8.8m・高さ2.8m)と窓',MV,B=>svTF(B,EW,[-1.4,1.4].map(u=>({u0:u-.4,u1:u+.4,v0:1.0,v1:2.1}))));
const GH=EW/2;// 45度の妻の高さ
part('ck_sv_gtri_s','建屋の妻の三角(石)','屋根の下の妻の三角(底8.8m・高さ4.4m・厚さ0.8m)と小さな丸い風抜き',MV,B=>{prism(B,'stone_cut',[[-EW/2,0],[EW/2,0],[0,GH]],F([0,0,0],X,Y,[0,0,1]),-SW,SW,flatBottom);
 const c=[];for(let i=0;i<8;i++){const a=TAU*i/8;c.push([.3*Math.cos(a),GH*.45+.3*Math.sin(a)])}plate(B,'dark',c,[0,0,SW+.01],X,Y)});
part('ck_sv_gtri_tf','建屋の妻の三角(木組み)','木組みの妻の三角(底8.8m・高さ4.4m)。真ん中の束・斜めの合掌・つなぎ梁・間は漆喰',MV,B=>{const z=SW-.15;
 plate(B,'plaster',[[-EW/2,0],[EW/2,0],[0,GH]],[0,0,SW-.03],X,Y);box(B,'timber',.22,GH-.2,.32,0,0,z,0,'b');box(B,'timber|0.85',EW*.5,.18,.3,0,GH*.5-.09,z,0,'');
 for(const s of[-1,1])rod(B,'timber|0.9',[s*EW/2,.05,z],[0,GH-.05,z],.2,.3);box(B,'timber|0.93',EW,.2,.32,0,0,z,0,'')});
// 屋根(45度・一間・原点=軒の高さの壁の上)
function svRoof(B,k,len,x0=-len/2,cap=false){const e=EW/2+.4,y0=-.4,x1=x0+len;
 for(const s of[-1,1])quad(B,k+'|0.7',[x0,y0,s*e],[x1,y0,s*e],[x1,y0-.08,s*e],[x0,y0-.08,s*e],[(x0+x1)/2,y0,0]); // 軒の小口
 if(cap)for(const s of[-1,1])quad(B,k+'|0.7',[x1,y0,s*e],[x1,GH,0],[x1,GH-.1,0],[x1,y0-.08,s*e],[x0,GH/2,0]); // 妻の出の小口
 quad(B,k,[x0,y0,e],[x1,y0,e],[x1,GH,0],[x0,GH,0],[(x0+x1)/2,0,0]);quad(B,k+'|0.95',[x1,y0,-e],[x0,y0,-e],[x0,GH,0],[x1,GH,0],[(x0+x1)/2,0,0]);
 for(const s of[-1,1])quad(B,k+'|0.6',[x0,y0-.02,s*e],[x1,y0-.02,s*e],[x1,-.02,s*EW/2],[x0,-.02,s*EW/2],[(x0+x1)/2,99,0]);
 for(const s of[-1,1])quad(B,'plank|0.55',[x0,y0-.08,s*e],[x1,y0-.08,s*e],[x1,GH-.1,0],[x0,GH-.1,0],[(x0+x1)/2,GH+5,0])} // 12-16 屋根の裏(妻の出や斜めの下から見える面)
part('ck_sv_roof_s','建屋の屋根(一間・石板)','45度の切妻の一間(石板)。棟の石',MV,B=>{svRoof(B,'slate',LW);box(B,'rubble|0.75',LW,.22,.32,0,GH-.1,0,0,'b')});
part('ck_sv_roof_t','建屋の屋根(一間・草ぶき)','45度の切妻の一間(草ぶき)。棟の押さえ',MV,B=>{svRoof(B,'thatch',LW);box(B,'thatch|0.8',LW,.35,.6,0,GH-.2,0,0,'b')});
for(const [k,m,nm] of[['s','slate','石板'],['t','thatch','草ぶき']])part('ck_sv_roof_'+k+'_edge','建屋の屋根の妻の出('+nm+')','妻の壁の外へ出る屋根の端(長さ1.2m)と破風の板。+X へ出る',MV,B=>{svRoof(B,m,1.2,0,true);
 for(const s of[-1,1])rod(B,'timber|0.8',[1.21,-.4,s*(EW/2+.4)],[1.21,GH,0],.06,.3)});
part('ck_sv_louvre','建屋の煙抜き','棟の上の小さな煙抜き(1m角・高さ1m)。板の羽根の隙間と小さな切妻',MV,B=>{for(let i=0;i<4;i++){const f=side(.5,i);wallFace(B,'plank',f,-.5,.5,0,.7,[{u0:-.35,u1:.35,v0:.2,v1:.55}]);fill(B,'dark',f,{u0:-.35,u1:.35,v0:.2,v1:.55},-.05)}
 for(const s of[-1,1])slab(B,'slate',[-.7,.7,s*.7],[.7,.7,s*.7],[.7,1.2,0],[-.7,1.2,0],[0,0,0],.06);for(const s of[-1,1])tri(B,'plank',[s*.5,.7,-.5],[s*.5,.7,.5],[s*.5,1.14,0],[0,.8,0]);box(B,'dark',.96,.7,.96,0,0,0,0,'b')});
for(const [two_,nm,h] of[[false,'平屋',SVH],[true,'2階建て',SVH+TFH]])part('ck_sv_chimney'+(two_?'2':''),'建屋の煙突('+nm+')','妻の壁の外に付く暖炉の胸と、棟の上へ出る煙突。原点=妻の壁の表',MV,B=>{const top=h+GH+1.0;
 box(B,'stone_cut|0.96',1.6,h+1.2,.7,0,0,.35,0,'bk');box(B,'stone_cut|0.96',1.0,top-h-1.2,.8,0,h+1.2,.4,0,'b');box(B,'rubble',1.25,.22,1.05,0,top,.4,0,'');
 quad(B,'dark',[-.3,top+.23,.15],[.3,top+.23,.15],[.3,top+.23,.65],[-.3,top+.23,.65],[0,0,.4])});
part('ck_sv_oven','パンのかまど','壁の外に付く石の台と、れんがの丸いかまど(半径1.2m)。前に焚き口',MV,B=>{box(B,'rubble',2.6,.9,2.4,0,0,1.2,0,'b');
 const R=1.15;for(let i=0;i<4;i++){const a0=PI/2*i/4,a1=PI/2*(i+1)/4;ring(B,'brick_red',R*Math.cos(a0),R*Math.cos(a1),.9+R*Math.sin(a0),.9+R*Math.sin(a1),10,{cz:1.2,ks:['brick_red','brick_red|0.9']})}
 box(B,'dark',.6,.5,.04,0,.95,1.2+R+.0,0,'')});
part('ck_sv_forge','鍛冶の炉','石の炉(1.6m×1.2m・高さ0.9m)と燃える炭・上の石の覆いと細い煙突・金床の台',MV,B=>{box(B,'rubble',1.6,.9,1.2,0,0,0,0,'b');box(B,'lava',1.0,.08,.7,0,.9,0,0,'b');
 pyramid(B,'stone_cut|0.9',.9,1.0,1.9);box(B,'stone_cut|0.9',.5,1.6,.5,0,2.9,0,0,'b');for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])box(B,'stone_cut',.2,1.0,.2,sx*.7,.9,sz*.5,0,'b');
 box(B,'bark',.5,.6,.5,1.6,0,.6,0,'b');box(B,'dark',.6,.22,.25,1.6,.6,.6,0,'b')});
part('ck_sv_lean','差し掛けの小屋(一間)','壁に差し掛ける開いた小屋(長さ4m・奥行き3m)。前の柱・筋かい・板屋根。原点=壁の面、-Z へ出る',MV,B=>{const d=3;
 for(const x of[-1.9,1.9]){box(B,'timber',.2,2.4,.2,x,0,-d+.1,0,'b');rod(B,'timber|0.9',[x,1.7,-d+.1],[x,2.35,-d+.9],.12,.12)}box(B,'timber|0.85',LW,.2,.2,0,2.4,-d+.1,0,'');
 slab(B,'plank',[-LW/2,3.3,0],[LW/2,3.3,0],[LW/2,2.55,-d-.3],[-LW/2,2.55,-d-.3],[0,0,-1.5]);
 for(const x of[-1.5,0,1.5])rod(B,'timber|0.8',[x,3.25,0],[x,2.5,-d-.2],.12,.12)});
part('ck_sv_trough','水の桶(長い)','厩の前の木の水桶(2m×0.6m・高さ0.7m)と水',MV,B=>{box(B,'plank',2,.6,.6,0,.1,0,0,'');quad(B,'glass',[-.94,.705,-.24],[.94,.705,-.24],[.94,.705,.24],[-.94,.705,.24],[0,0,0]);
 for(const s of[-1,1])box(B,'timber',.15,.12,.7,s*.8,0,0,0,'b')});
part('ck_sv_hay','干し草の山','円い干し草の山(半径1.5m・高さ2.8m)',MV,B=>{ring(B,'thatch',1.3,1.6,0,1.1,10,{ks:['thatch','thatch|0.9']});ring(B,'thatch',1.6,.1,1.1,2.8,10,{ks:['thatch|0.95','thatch|0.85']})});
part('ck_sv_barrels','樽3つ','木の樽3つ(高さ0.9m)と真鍮の箍',MV,B=>{for(const [x,z] of[[-.45,0],[.45,0],[0,.75]]){ring(B,'timber|0.8',.32,.38,0,.45,10,{cx:x,cz:z});ring(B,'timber|0.8',.38,.32,.45,.9,10,{cx:x,cz:z,cap:true,capk:'plank'});
 ring(B,'brass',.375,.38,.38,.48,10,{cx:x,cz:z})}});
part('ck_sv_woodpile','薪の山','2本の杭の間に積んだ丸太の薪(長さ2m・4段)',MV,B=>{let n=0;for(let row=0;row<4;row++){const c=4-row;for(let i=0;i<c;i++){const x=(i-(c-1)/2)*.26,y=.13+row*.22;
 rod(B,n++%2?'bark':'bark|0.88',[x,y,-1],[x,y,1],.24,.24)}}for(const s of[-1,1])box(B,'timber',.12,1.1,.12,s*.65,0,0,0,'b')});
part('ck_sv_hitch','馬つなぎの横木','馬をつなぐ横木(長さ3m)と柱2本',MV,B=>{for(const s of[-1,1])box(B,'timber',.18,1.1,.18,s*1.35,0,0,0,'b');rod(B,'timber|0.85',[-1.5,1.0,0],[1.5,1.0,0],.12,.12)});
part('ck_sv_stair_ext','建屋の外階段','壁に沿って2階の戸口(高さ3.2m)へ上がる石の階段(8段)と踊り場(1.4m角)。原点=壁の表、+X へ上がる',MV,B=>{const n=8;
 for(let i=0;i<n;i++)box(B,i%2?'rubble':'rubble|0.92',.4,(i+1)*.4,1.2,-3.4+i*.4,0,.6,0,'b'+(i<n-1?'px':''));box(B,'rubble|0.97',1.4,SVH,1.2,-.5,0,.6,0,'b');
 box(B,'stone_cut',1.4,.8,.2,-.5,SVH,1.1,0,'b')});
part('ck_sv_cart','荷車','2輪の荷車(荷台1.6m×2.6m・車輪の半径0.6m)と引き棒',MV,B=>{box(B,'plank',1.6,.12,2.6,0,.72,0,0,'');for(const s of[-1,1])box(B,'plank|0.85',.08,.4,2.6,s*.76,.84,0,0,'');
 box(B,'plank|0.85',1.6,.4,.08,0,.84,-1.26,0,'');rod(B,'timber',[-.95,.6,0],[.95,.6,0],.1,.1);
 for(const s of[-1,1]){const c=[];for(let i=0;i<12;i++){const a=TAU*i/12;c.push([.6*Math.cos(a),.6*Math.sin(a)])}plate(B,'timber|0.8',c,[s*.92,.6,0],[0,0,1],Y);ring(B,'dark',.12,.12,-.1,.1,6,{})}
 for(const s of[-1,1])rod(B,'timber|0.9',[s*.5,.75,1.2],[s*.4,.5,3.2],.1,.1)});
// 物の置き場所の上の小さい道具(第1便の柵や小屋と同じ置き方)
const put=(L,list,cx,cz,a,y0=0)=>{const c=Math.cos(a),s=Math.sin(a);list.forEach(it=>L.push({...it,x:cx+it.x*c+it.z*s,y:(it.y||0)+y0,z:cz-it.x*s+it.z*c,ry:(it.ry||0)+a}))};
// 建屋を組む: n 間・2階(two)・屋根(s/t)・前と後ろの壁の種類・両妻の種類。返り値=長さ
function svBuild(T,{n=3,two=false,roof='s',front=[],back=[],tfFront=[],endL='end',endR='end',chim=0}={}){const W=n*LW,EH=two?SVH+TFH:SVH;
 for(let i=0;i<n;i++){const u=-W/2+LW/2+i*LW;T.push({key:'ck_sv_'+(front[i]||'wall'),x:u,y:0,z:4,ry:0},{key:'ck_sv_'+(back[i]||'vent'),x:u,y:0,z:-4,ry:PI});
  if(two)T.push({key:'ck_sv_'+(tfFront[i]||(i%2?'tf':'tf_win')),x:u,y:SVH,z:4,ry:0},{key:'ck_sv_'+(i%2?'tf_win':'tf'),x:u,y:SVH,z:-4,ry:PI});
  T.push({key:'ck_sv_roof_'+roof,x:u,y:EH,z:0,ry:0})}
 for(const s of[-1,1]){const ex=s*(W/2+SW);T.push({key:'ck_sv_'+(s<0?endL:endR),x:ex,y:0,z:0,ry:s*PI/2});if(two)T.push({key:'ck_sv_end_tf',x:ex,y:SVH,z:0,ry:s*PI/2});
  T.push({key:'ck_sv_gtri_'+(two?'tf':'s'),x:ex,y:EH,z:0,ry:s*PI/2},{key:'ck_sv_roof_'+roof+'_edge',x:s*W/2,y:EH,z:0,ry:s>0?0:PI})}
 if(chim)T.push({key:'ck_sv_chimney'+(two?'2':''),x:chim*(W/2+2*SW),y:0,z:0,ry:chim*PI/2});return W}

// ==================== L 渡り廊下と回廊 ====================
// 木の渡り廊下の一間(長さ4m・幅2.4m・原点=床の高さ・X の向き)。柱は -X の端だけ(次の一間と重ねない)
function galBay(B){box(B,'plank',LW,.12,2.4,0,-.12,0,0,'');for(const s of[-1,1])box(B,'timber',LW,.3,.3,0,-.42,s*1.05,0,'');
 for(const s of[-1,1]){box(B,'timber|0.9',.22,2.4,.22,-1.89,0,s*1.09,0,'b');box(B,'timber',LW,.2,.22,0,2.4,s*1.09,0,'');box(B,'timber|0.85',LW,.1,.12,0,.9,s*1.13,0,'');
  plate(B,'plank|0.85',[[-LW/2,0],[LW/2,0],[LW/2,.85],[-LW/2,.85]],[0,0,s*1.15],X,Y);rod(B,'timber|0.95',[-1.78,1.7,s*1.09],[-.9,2.4,s*1.09],.12,.12);rod(B,'timber|0.95',[1.78+.22,1.7,s*1.09],[.9,2.4,s*1.09],.12,.12)}
 for(const s of[-1,1])quad(B,'slate',[-LW/2,2.5,s*1.55],[LW/2,2.5,s*1.55],[LW/2,3.5,0],[-LW/2,3.5,0],[0,0,0]);for(const s of[-1,1])quad(B,'plank|0.6',[-LW/2,2.48,s*1.55],[LW/2,2.48,s*1.55],[LW/2,3.48,0],[-LW/2,3.48,0],[0,99,0])}
part('ck_gal_wood','木の渡り廊下(一間)','塔と塔の間に架ける屋根つきの木の廊下の一間(長さ4m・幅2.4m)。床と下の梁・柱・手すりの板・方杖・切妻の板屋根',ML,B=>galBay(B));
part('ck_gal_end','木の渡り廊下の端','廊下の +X の端の柱2本・方杖と、屋根の妻の板(三角)',ML,B=>{for(const s of[-1,1])box(B,'timber|0.9',.22,2.4,.22,-.11,0,s*1.09,0,'b');
 plate(B,'plank|0.8',[[-1.55,2.5],[1.55,2.5],[0,3.5]],[0,0,0],[0,0,1],Y)});
part('ck_gal_pier','渡り廊下の石の脚','廊下を支える石の脚(1.2m角・高さ5.58m)と上の持ち送りの石。床の高さ6mの廊下の梁の下に合う',ML,B=>{box(B,'stone_cut',1.2,5.3,1.2,0,0,0,0,'b');box(B,'rubble|0.9',1.2,.28,2.4,0,5.3,0,0,'b')});
// 回廊(クロイスター)の一間: アーチ2つの列(表 +Z)・敷石・片流れの屋根・奥の壁(奥行き3m)
const AR=[-1,1].map(u=>({u0:u-.7,u1:u+.7,v0:.5,vs:2.2,a:'r'}));
part('ck_arc_bay','回廊の一間','中庭を囲む屋根つきの廊下の一間(長さ4m・奥行き3m)。表は丸いアーチ2つ(腰の石の上)・奥の壁・敷石・片流れの屋根と天井の板',ML,B=>{const f=FZ(0);
 wallFace(B,'stone_cut',f,-LW/2,LW/2,0,4,AR);wallFace(B,'stone_cut',FZ(-.5),-LW/2,LW/2,0,4,AR,0,-1);AR.forEach(h=>reveal(B,'stone_cut|0.8',f,h,.5));
 wallFace(B,'stone_cut|0.95',FZ(-3),-LW/2,LW/2,0,5.5);wallFace(B,'stone_cut|0.95',FZ(-3.3),-LW/2,LW/2,0,5.5,[],0,-1);box(B,'cobble',LW,.04,2.5,0,0,-1.75,0,'b');
 slab(B,'slate',[-LW/2,3.85,.45],[LW/2,3.85,.45],[LW/2,5.6,-3.45],[-LW/2,5.6,-3.45],[0,0,-1],.08,'plank|0.6');quad(B,'rubble|0.9',[-LW/2,5.5,-3],[LW/2,5.5,-3],[LW/2,5.5,-3.3],[-LW/2,5.5,-3.3],[0,0,-3.15]);quad(B,'plank|0.7',[-LW/2,4,-.5],[LW/2,4,-.5],[LW/2,4,-3],[-LW/2,4,-3],[0,9,-1.5])});
part('ck_arc_end','回廊の端','回廊の +X の端の壁(奥行き3.3m・奥の壁の厚みまで)。アーチの口1つ・屋根の妻の三角',ML,B=>{const f=F([0,0,-1.5],[0,0,-1],Y,[1,0,0]),A={u0:-.7,u1:.7,v0:.5,vs:2.2,a:'r'};
 wallFace(B,'stone_cut',f,-1.5,1.8,0,4,[A]);wallFace(B,'stone_cut',F([-.5,0,-1.5],[0,0,-1],Y,[1,0,0]),-1.5,1.8,0,4,[A],0,-1);reveal(B,'stone_cut|0.8',f,A,.5);
 prism(B,'stone_cut',[[-1.5,4],[1.8,4],[1.8,5.55],[1.5,5.55]],f,-.5,0,flatBottom2(4))});
function flatBottom2(y){return(a,b)=>Math.abs(a[1]-y)<1e-6&&Math.abs(b[1]-y)<1e-6}

// ==================== M 戦の道具 ====================
part('ck_trebuchet','投石機(平衡錘)','重りで腕を振る大きな投石機。土台の木(長さ6m)・A字の脚2組・軸・腕(長さ10m)・重りの箱・投げ縄',MM,B=>{
 for(const s of[-1,1])box(B,s>0?'timber':'timber|0.92',.35,.35,6,s*.95,0,0,0,'');for(const z of[-2.6,0,2.6])box(B,'timber|0.85',2.4,.3,.3,0,.35,z,0,'');
 for(const s of[-1,1]){rod(B,'timber',[s*.95,.35,-2.4],[s*.95,4.5,0],.3,.3);rod(B,'timber|0.9',[s*.95,.35,2.4],[s*.95,4.5,0],.3,.3);rod(B,'timber|0.8',[s*.95,1.6,-1.6],[s*.95,1.6,1.6],.2,.2)}
 rod(B,'dark',[-1.2,4.5,0],[1.2,4.5,0],.18,.18);rod(B,'timber|0.95',[0,5.36,1.69],[0,1.0,-6.9],.35,.35);
 for(const s of[-1,1])rod(B,'rope',[s*.35,5.3,1.69],[s*.35,4.8,1.69],.05,.05);box(B,'plank',1.2,1.1,1.2,0,3.7,1.69,0,'');box(B,'rubble',1.1,.1,1.1,0,4.8,1.69,0,'');
 rod(B,'rope',[0,1.0,-6.9],[0,.2,-5.4],.05,.05);box(B,'rope',.5,.15,.4,0,.05,-5.3,0,'')});
part('ck_mangonel','投石機(ねじり)','綱の束のねじりで腕を跳ね上げる投石機。四角い木の枠(3m×1.8m)・綱の束・匙の付いた腕・止めの横木',MM,B=>{
 for(const s of[-1,1])box(B,s>0?'timber':'timber|0.92',.3,.3,3,s*.75,0,0,0,'');for(const z of[-1.35,1.35])box(B,'timber|0.85',1.8,.3,.3,0,.3,z,0,'');
 for(const s of[-1,1]){box(B,'timber|0.8',.25,1.6,.25,s*.75,.3,-.2,0,'b');rod(B,'timber|0.9',[s*.75,.6,-1.3],[s*.75,1.7,-.3],.18,.18)}box(B,'timber',1.75,.25,.3,0,1.9,-.2,0,'');
 rod(B,'rope',[-.6,.75,.6],[.6,.75,.6],.3,.3);rod(B,'timber|0.95',[0,.75,.6],[0,1.9,-1.2],.2,.2);
 ring(B,'timber|0.7',.35,.2,1.9,2.1,8,{cz:-1.3,two:true})});
part('ck_ballista','大弓(バリスタ)','台に載る大きな弩。三脚の台・矢の溝の台木・左右の腕・弦・大きな矢',MM,B=>{for(let i=0;i<3;i++){const t=PI/2+TAU*i/3;rod(B,'timber|0.85',[0,1.1,0],[Math.cos(t)*.9,0,Math.sin(t)*.9],.12,.12)}
 rod(B,'timber',[0,1.2,-1.0],[0,1.35,1.0],.25,.2);for(const s of[-1,1])rod(B,'timber|0.9',[s*.15,1.35,.8],[s*1.1,1.35,.4],.1,.1);
 for(const s of[-1,1])rod(B,'rope',[s*1.1,1.35,.4],[0,1.42,-.6],.05,.05);rod(B,'timber|0.95',[0,1.46,-.6],[0,1.48,1.3],.05,.05);ring(B,'dark',.05,.0,1.43,1.53,4,{cz:1.35})});
part('ck_cauldron','油の大釜','石落としの上で煮る鉄の大釜(半径0.5m)と三脚・下の火',MM,B=>{for(let i=0;i<3;i++){const t=PI/2+TAU*i/3;rod(B,'dark',[0,1.6,0],[Math.cos(t)*.75,0,Math.sin(t)*.75],.06,.06)}
 ring(B,'dark',.35,.5,.45,.75,10,{});ring(B,'dark',.5,.48,.75,1.05,10,{});disc(B,'dark',.47,10,1.0,0);ring(B,'dark|0.6',.48,.48,.85,1.05,10,{two:true});rod(B,'dark',[0,1.6,0],[0,1.05,0],.03,.03);ring(B,'lava',.4,.05,0,.4,6,{})});
part('ck_stonepile','投げる石の山','投石機や石落としで使う丸い石の山(12個)',MM,B=>{let n=0;const st=(x,y,z,r)=>{const k=n++%2?'rubble':'rubble|0.85';ring(B,k,r*.7,r,y,y+r*.5,6,{cx:x,cz:z});ring(B,k,r,r*.7,y+r*.5,y+r,6,{cx:x,cz:z,cap:true})};
 for(const [x,z] of[[-.6,-.6],[0,-.6],[.6,-.6],[-.6,0],[0,0],[.6,0],[-.3,.6],[.3,.6]])st(x,0,z,.28);for(const [x,z] of[[-.3,-.3],[.3,-.3],[0,.3]])st(x,.5,z,.28);st(0,1.0,0,.28)});
part('ck_arrows','矢の束','矢を差した樽2つ(矢羽は白)',MM,B=>{for(const x of[-.4,.4]){ring(B,'timber|0.8',.3,.3,0,.7,8,{cx:x,cap:true,capk:'dark'});
 for(let i=0;i<7;i++){const a=TAU*i/7,r=i?.16:0,px=x+r*Math.cos(a),pz=r*Math.sin(a);rod(B,'timber|0.95',[px,.6,pz],[px+.05*Math.cos(a),1.5,pz+.05*Math.sin(a)],.025,.025);box(B,'paint_white',.02,.14,.08,px+.05*Math.cos(a),1.32,pz+.05*Math.sin(a),-a,'')}}});
part('ck_ram','破城槌(屋根つき)','車輪4つの台に屋根をかけ、中に丸太の槌を綱で吊る(長さ5m)。屋根は濡れた皮の代わりに板',MM,B=>{
 for(const s of[-1,1]){box(B,s>0?'timber':'timber|0.92',.3,.3,5,s*1.1,.35,0,0,'');for(const z of[-2.2,2.2]){const c=[];for(let i=0;i<10;i++){const a=TAU*i/10;c.push([.45*Math.cos(a),.45*Math.sin(a)])}plate(B,'timber|0.75',c,[s*1.32,.45,z],[0,0,1],Y)}}
 for(const s of[-1,1])for(const z of[-2.3,0,2.3])box(B,'timber|0.85',.2,2.0,.2,s*1.1,.65,z,0,'b');for(const s of[-1,1])rod(B,'timber|0.9',[s*1.1,.75,-2.2],[s*1.1,2.55,-.1],.14,.14);
 box(B,'timber',2.4,.2,.2,0,2.65,-2.3,0,'');box(B,'timber',2.4,.2,.2,0,2.65,2.3,0,'');box(B,'timber|0.8',.2,.2,5,0,3.55,0,0,'');
 for(const s of[-1,1])slab(B,'plank',[s*1.45,2.6,-2.7],[s*1.45,2.6,2.7],[0,3.9,2.7],[0,3.9,-2.7],[0,2,0]);
 rod(B,'bark',[0,1.5,-2.9],[0,1.5,2.4],.4,.4);box(B,'dark',.5,.5,.3,0,1.25,-3.05,0,'');for(const z of[-1.2,1.2])rod(B,'rope',[0,1.7,z],[0,3.55,z],.05,.05)});
part('ck_mantlet','木の盾(マントレット)','弓兵が身を隠す板の盾(幅2.4m・高さ2m)。のぞき窓2つと後ろの支え棒2本',MM,B=>{box(B,'plank',2.4,1.3,.08,0,0,-.03,0,'');box(B,'plank|0.92',2.4,.5,.08,0,1.5,-.03,0,'');for(const [x0,x1,k] of[[-1.2,-.72,'plank|0.96'],[-.48,.48,'plank|0.9'],[.72,1.2,'plank|0.96']])box(B,k,x1-x0,.2,.08,(x0+x1)/2,1.3,-.03,0,'tb');for(const x of[-.6,.6])box(B,'dark',.24,.2,.02,x,1.3,-.06,0,'tb');for(const s of[-1,1])rod(B,'timber',[s*.8,1.7,-.08],[s*.8,0,-1.2],.1,.1);
 for(const y of[.3,1.75])box(B,'timber|0.85',2.4,.12,.06,0,y,-.09,0,'')});

// ==================== 部品で組む建物(第2便) ====================
const T_=(L,key,x,y,z,ry=0)=>L.push({key,x,y,z,ry});
// D字の塔を1本(原点=後ろの面の真ん中・回し ry)。返り値=頂の高さ
function dTower(L,r,{x=0,z=0,ry=0,walk=10}={}){const c=CC(),T=[];T.push({key:'ck_dt_batter',x:0,y:0,z:0});let y=2;
 const segs=[];while(y+SH<=walk)segs.push(y),y+=SH;segs.forEach((yy,i)=>T.push({key:'ck_dt_'+(i===segs.length-1?'win':'slit'),x:0,y:yy,z:0}));
 T.push({key:'ck_dt_wdoor',x:0,y,z:0});y+=SH;
 if(c.over)T.push({key:'ck_dt_roof_x',x:0,y,z:0});else{T.push({key:'ck_dt_par_'+c.merlon,x:0,y,z:0});if(c.roofR&&r()<.6)T.push({key:'ck_dt_roof',x:0,y,z:0});else T.push({key:'ck_flag',x:0,y,z:1.2})}
 put(L,T,x,z,ry);return y}
addHouse('cb_tower_d','D字の塔と城壁(部品で組む)','D字の塔: 裾広がり(中庭の低い戸口)・矢狭間と窓の段・歩廊へ抜ける戸口の段・胸壁と屋根。両側に城壁2間ずつ(歩廊が塔の戸口につながる)',r=>{const L=[],c=CC();
 const top=c.over?'par':pick(r,['par','par','machi']);wallRun(L,r,{n:6,exclude:[2,3],top,batter:true,stair:0,ends:true});const y=dTower(L,r,{x:0,z:-WT/2});
 if(top==='par'&&r()<.6)T_(L,'ck_w_shutter',-6,10,0);return{L,size:{w:28,d:16,h:y+8}}});
addHouse('cb_barbican','張り出し門(部品で組む)','張り出し門(バービカン): 門の建屋の前に、両側の城壁(3間ずつ)で囲んだ通りと外門の壁・両脇の小さな丸い塔・扉と落とし格子・石畳',r=>{const L=[],c=CC();
 T_(L,'ck_g_block',0,0,0);T_(L,'ck_portcullis',0,0,3.5);T_(L,'ck_g_doors',0,0,1.6);T_(L,'ck_st_slit',0,6,0);
 T_(L,c.over?'ck_st_roof_'+c.roofS:'ck_st_par_'+c.merlon,0,10,0);
 for(const s of[-1,1])wallRun(L,r,{x:s*4,z:10,ry:s*PI/2,n:3,h:1,top:'par',batter:true,ends:true});
 T_(L,'ck_g_arch',0,0,17);for(const x of[-2,2])T_(L,'ck_w_par_'+c.merlon,x,6,17);T_(L,'ck_g_doors',0,0,16.3);T_(L,'ck_portcullis',0,0,17.6);
 for(let z=6;z<=14;z+=4)T_(L,'ck_y_paving',0,0,z);
 const Tw=[];roundTower(Tw,r,{tag:'rt3',n:2,batter:true});for(const s of[-1,1])Tw.forEach(it=>L.push({...it,x:it.x+s*6.2,z:it.z+17.8}));
 for(const s of[-1,1])L.push({key:'ck_rt3_spur',x:s*6.2,y:0,z:17.8,ry:s*.5});return{L,size:{w:20,d:28,h:16},cz:8}});
addHouse('cb_wall_slope','坂の城壁(部品で組む)','坂を上る城壁: 一間ごとに2m上がる土の段・壁の2段・帯石・胸壁・次の一間へ上がる歩廊の段・上の一間の端の切り口',r=>{const L=[],c=CC(),n=3+Math.floor(r()*3),top='par'; // 12-16 張り出し回廊は段ごとに端の中が見えるので、坂の壁は胸壁だけ
 for(let i=0;i<n;i++){const x=-n*LW/2+LW/2+i*LW,b=2*i;for(let j=0;j<i;j++)T_(L,'ck_earth_step',x,2*j,0);
  const R=[];wallRun(R,r,{n:1,h:2,top,batter:false});R.forEach(it=>L.push({...it,x:it.x+x,y:it.y+b}));
  if(i<n-1)T_(L,'ck_w_walkstep',x+LW/2,b+8,0);if(i>0){T_(L,'ck_w_end2',x-LW/2,b+6,0);if(top!=='machi'&&top!=='hoard')T_(L,'ck_w_end_top',x-LW/2,b+8,0)}}
 const xe=n*LW/2,be=2*(n-1),et=top!=='machi'&&top!=='hoard';T_(L,'ck_w_end',-xe,0,0);T_(L,'ck_w_end',-xe,4,0);if(et)T_(L,'ck_w_end_top',-xe,8,0);T_(L,'ck_w_end',xe,be,0);T_(L,'ck_w_end',xe,be+4,0);if(et)T_(L,'ck_w_end_top',xe,be+8,0);
 return{L,size:{w:n*LW+4,d:10,h:2*n+12}}});
addHouse('cb_motte','土の丘と輪の天守(部品で組む)','土の丘(モット): 丘・頂を囲む輪の天守(門・矢狭間・胸壁)・中の小屋・丘の木の階段・裾を囲む木の柵(門と見張り台)',r=>{const L=[],c=CC();
 T_(L,'ck_motte',0,0,0);T_(L,'ck_shell_door',0,8,0);T_(L,'ck_shell_slit',0,12,0);T_(L,'ck_shell_par_'+c.merlon,0,16,0);T_(L,'ck_motte_stair',0,0,20);
 for(const th of[PI*.8,PI*1.15,PI*1.5])if(r()<.8)L.push({key:'ck_shed',x:7.45*Math.cos(th),y:8,z:7.45*Math.sin(th),ry:PI/2-th});
 if(r()<.6)T_(L,'ck_well',2,8,-1);
 const N=36,R=2/Math.sin(PI/N);for(let i=0;i<N;i++){const th=PI/2+TAU*i/N,x=R*Math.cos(th),z=R*Math.sin(th),ry=PI/2-th;
  if(i===0)L.push({key:'ck_palisade_gate',x,y:0,z,ry});else if(i===9||i===27)L.push({key:'ck_palisade',x,y:0,z,ry},{key:'ck_pal_tower',x:x*.92,y:0,z:z*.92,ry});else L.push({key:'ck_palisade',x,y:0,z,ry})}
 return{L,size:{w:2*R+4,d:2*R+4,h:24}}});
addHouse('cb_kitchen','台所(部品で組む)','台所: 石の平屋2〜3間・戸口と窓・棟の煙抜き・妻の煙突・外のパンのかまど・樽と薪',r=>{const L=[],T=[],n=2+Math.floor(r()*2);
 const W=svBuild(T,{n,front:['door','win','win'],back:['vent','vent','vent'],endL:'end_plain',endR:'end',chim:-1});T.push({key:'ck_sv_louvre',x:0,y:SVH+GH-.15,z:0,ry:0});
 T.push({key:'ck_sv_oven',x:W/2+2*SW,y:0,z:-1.5,ry:PI/2},{key:'ck_sv_barrels',x:W/2-1,y:0,z:6.2,ry:0},{key:'ck_sv_woodpile',x:-W/2+1.5,y:0,z:6.2,ry:PI/2});put(L,T,0,0,0);
 return{L,size:{w:W+8,d:16,h:SVH+GH+3}}});
addHouse('cb_stable','厩(部品で組む)','厩: 石の平屋3〜4間・大戸と風抜き・草ぶきの屋根・干し草の山・水の桶・馬つなぎ・荷車',r=>{const L=[],T=[],n=3+Math.floor(r()*2);
 const W=svBuild(T,{n,roof:'t',front:[...Array(n)].map((_,i)=>i%2?'vent':'wide'),back:[...Array(n)].map(()=> 'vent'),endL:'end_door',endR:'end'});
 T.push({key:'ck_sv_hay',x:W/2+4,y:0,z:-2,ry:0},{key:'ck_sv_trough',x:-W/2+LW*1.5,y:0,z:5.6,ry:0},{key:'ck_sv_hitch',x:W/2-LW*.5,y:0,z:6.4,ry:0});if(r()<.7)T.push({key:'ck_sv_cart',x:-W/2-4,y:0,z:3.4,ry:.4});
 put(L,T,0,0,0);return{L,size:{w:W+10,d:18,h:SVH+GH+2}}});
addHouse('cb_barracks','兵舎(部品で組む)','兵舎: 石の1階と木組みの2階・3〜4間・外階段で2階の戸口へ・木組みの妻・煙突',r=>{const L=[],T=[],n=3+Math.floor(r()*2);
 const W=svBuild(T,{n,two:true,front:['win','door','wall','win'],tfFront:['tf_door','tf_win','tf','tf_win'],chim:1,endL:'end',endR:'end_plain'});
 T.push({key:'ck_sv_stair_ext',x:-W/2+LW/2-.5,y:0,z:4+SW,ry:0});put(L,T,0,0,0);return{L,size:{w:W+6,d:14,h:SVH+TFH+GH+2}}});
addHouse('cb_smithy','鍛冶場(部品で組む)','鍛冶場: 石の平屋2間・戸口と大戸・妻の煙突・差し掛けの小屋の下の炉と金床・薪の山・水の桶',r=>{const L=[],T=[],n=2;
 const W=svBuild(T,{n,front:['door','wide'],back:['vent','win'],endL:'end_plain',endR:'end',chim:-1});
 T.push({key:'ck_sv_lean',x:W/2+2*SW,y:0,z:0,ry:-PI/2},{key:'ck_sv_forge',x:W/2+2*SW+1.6,y:0,z:-.8,ry:0},{key:'ck_sv_trough',x:W/2+2*SW+1.5,y:0,z:1.4,ry:0},{key:'ck_sv_woodpile',x:-W/2-2,y:0,z:5.6,ry:0});
 put(L,T,0,0,0);return{L,size:{w:W+12,d:16,h:SVH+GH+3}}});
addHouse('cb_gallery','渡り廊下と回廊(部品で組む)','2本の四角い塔を高さ6mの木の渡り廊下(3間)でつなぐ。石の脚・横の戸口の段・下の回廊(アーチ3間)',r=>{const L=[],c=CC();
 for(const s of[-1,1]){const T=[];T.push({key:'ck_st_batter',x:0,y:0,z:0},{key:'ck_st_door',x:0,y:2,z:0,ry:PI},{key:'ck_st_sdoor',x:0,y:6,z:0},{key:'ck_st_win',x:0,y:10,z:0});
  if(c.over)T.push({key:'ck_st_roof_'+c.roofS,x:0,y:14,z:0});else{T.push({key:'ck_st_par_'+c.merlon,x:0,y:14,z:0});if(c.roofS)T.push({key:'ck_st_roof_'+c.roofS,x:0,y:14,z:0});else T.push({key:'ck_flag',x:0,y:14,z:0})}
  put(L,T,s*10,0,s<0?0:PI)}
 for(const x of[-4,0,4])T_(L,'ck_gal_wood',x,6,0);T_(L,'ck_gal_end',6,6,0);for(const x of[-2,2])T_(L,'ck_gal_pier',x,0,0);
 for(const x of[-4,0,4])T_(L,'ck_arc_bay',x,0,-1.4);T_(L,'ck_arc_end',6,0,-1.4);L.push({key:'ck_arc_end',x:-6,y:0,z:-4.7,ry:PI});
 return{L,size:{w:30,d:14,h:26}}});
addHouse('cb_siege_yard','戦の道具の置き場(部品で組む)','城の中の戦の道具の置き場: 投石機(平衡錘)・投石機(ねじり)・大弓2つ・破城槌・木の盾・石の山・矢の束・油の大釜',r=>{const L=[];
 T_(L,'ck_trebuchet',0,0,0);T_(L,'ck_mangonel',6,0,-2,-.3);T_(L,'ck_ballista',-5,0,3,.5);T_(L,'ck_ballista',-5,0,-3,.2);T_(L,'ck_ram',8,0,6,PI/2);
 for(const x of[-2,1,4])T_(L,'ck_mantlet',x,0,7,0);T_(L,'ck_stonepile',3,0,-5);T_(L,'ck_stonepile',-2,0,-6);T_(L,'ck_arrows',-8,0,0);T_(L,'ck_cauldron',8,0,-6);
 return{L,size:{w:24,d:20,h:8}}});
// 2つの郭の城: 奥の郭(第1便の小さな城と同じ並び)の前に、外の郭(城壁・D字の塔・角の塔・門の建屋と張り出し門・台所・厩・兵舎・鍛冶場)
addHouse('cb_castle2','2つの郭の城(部品だけで組む)','奥の郭(40m角・天守・館・礼拝堂・井戸)と、その前の外の郭(40m×36m)。外の郭は両横にD字の塔・前の角に丸い塔・門の建屋と張り出し門・台所・厩・兵舎・鍛冶場。塔の歩廊の戸口で壁がつながる',r=>{
 const L=[],c=CC(),E=20,F2=60,top=c.over?'par':pick(r,['par','par','machi']); // 奥の郭: 第1便の小さな城(cb_castle)の決まりをそのまま使う(角の塔は歩廊の戸口の段に差し替える)
 for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])cornerTower(L,r,sx*(E-.08),sz*(E-.08),sx,sz,sz>0); // 外の郭の壁が来る前の角は、張り出し回廊(マチコレーション)にしない(壁の狭間と0.3m空くため)
 wallRun(L,r,{x:0,z:E,ry:0,n:8,top,exclude:[3,4],batter:true});wallRun(L,r,{x:0,z:-E,ry:PI,n:8,top,batter:true,garde:5,stair:0});
 wallRun(L,r,{x:E,z:0,ry:PI/2,n:8,top,batter:true,post:r()<.5});wallRun(L,r,{x:-E,z:0,ry:-PI/2,n:8,top,batter:true});
 T_(L,'ck_g_block',0,0,E);T_(L,'ck_portcullis',0,0,E+3.5);T_(L,'ck_g_doors',0,0,E+1.6);T_(L,'ck_st_slit',0,6,E);T_(L,c.over?'ck_st_roof_'+c.roofS:'ck_st_par_'+c.merlon,0,10,E);
 const KZ=-E+10.2;let y=0;T_(L,'ck_kp_batter',0,0,KZ);y=2;for(let i=0;i<3;i++){T_(L,'ck_kp_'+['slit','door','win'][i],0,y,KZ);y+=SH}
 if(c.over)T_(L,'ck_kp_roof_'+c.roofS,0,y,KZ);else{T_(L,'ck_kp_par_'+c.merlon,0,y,KZ);T_(L,'ck_kp_roof',0,y,KZ);for(const [sx,sz] of[[1,1],[-1,1],[1,-1],[-1,-1]])T_(L,'ck_kp_turret',sx*(KH-.5),y,KZ+sz*(KH-.5))}
 T_(L,'ck_kp_forestair',0,0,KZ+KH);
 const hb=[];hall(hb,r,{n:3});hb.push({key:'ck_h_chimney',x:-4,y:0,z:-5.5,ry:PI});put(L,hb,E-WT/2-5.5,7.5,-PI/2);
 const cb=[];hall(cb,r,{n:2,chapel:true});cb.push({key:'ck_h_gable',x:3.5,y:0,z:0,ry:PI/2},{key:'ck_c_apse',x:4,y:0,z:0,ry:PI/2},{key:'ck_c_bellcote',x:-4,y:CK.HW+CK.GR-.45,z:0,ry:PI/2});put(L,cb,-E+WT/2+5.5,7,-PI/2);
 T_(L,'ck_well',0,0,9);
 // 外の郭: 両横の城壁(8間・真ん中にD字の塔)・前の城壁(門の2間を抜く)・前の角の塔
 for(const s of[-1,1]){wallRun(L,r,{x:s*E,z:(E+F2)/2,ry:s*PI/2,n:10,top,batter:true,exclude:[4,5]});dTower(L,r,{x:s*(E-WT/2),z:(E+F2)/2,ry:s*PI/2})}
 for(const sx of[-1,1])cornerTower(L,r,sx*(E-.08),F2-.08,sx,1);
 wallRun(L,r,{x:0,z:F2,ry:0,n:8,top,exclude:[3,4],batter:true,stair:1});
 T_(L,'ck_g_block',0,0,F2);T_(L,'ck_portcullis',0,0,F2+3.5);T_(L,'ck_g_doors',0,0,F2+1.6);T_(L,'ck_st_slit',0,6,F2);T_(L,c.over?'ck_st_roof_'+c.roofS:'ck_st_par_'+c.merlon,0,10,F2);
 // 張り出し門(門の前へ)
 for(const s of[-1,1])wallRun(L,r,{x:s*4,z:F2+10,ry:s*PI/2,n:3,h:1,top:'par',batter:true});T_(L,'ck_g_arch',0,0,F2+17);for(const x of[-2,2])T_(L,'ck_w_par_'+c.merlon,x,6,F2+17);
 T_(L,'ck_g_doors',0,0,F2+16.3);T_(L,'ck_drawbridge',0,0,F2+18);const Tw=[];roundTower(Tw,r,{tag:'rt3',n:2,batter:true});for(const s of[-1,1])Tw.forEach(it=>L.push({...it,x:it.x+s*6.2,z:it.z+F2+17.8}));
 // 外の郭の建屋(両横の壁から離して並べる)
 const k1=[];svBuild(k1,{n:2,front:['door','win'],back:['vent','vent'],endL:'end_plain',endR:'end',chim:-1});k1.push({key:'ck_sv_louvre',x:0,y:SVH+GH-.15,z:0,ry:0});put(L,k1,-10,30,0);
 const s1=[];svBuild(s1,{n:3,roof:'t',front:['wide','vent','wide'],back:['vent','vent','vent'],endL:'end_door',endR:'end'});s1.push({key:'ck_sv_trough',x:-2,y:0,z:5.6,ry:0},{key:'ck_sv_hay',x:0,y:0,z:8.2,ry:0});put(L,s1,9,30,0);
 const b1=[];svBuild(b1,{n:3,two:true,front:['win','door','win'],tfFront:['tf_door','tf_win','tf'],chim:1,endL:'end',endR:'end_plain'});b1.push({key:'ck_sv_stair_ext',x:-6+2-.5,y:0,z:4+SW,ry:0});put(L,b1,10,47,PI);
 const m1=[];svBuild(m1,{n:2,front:['door','wide'],back:['vent','win'],endL:'end_plain',endR:'end',chim:-1});put(L,m1,-10,47,PI);
 T_(L,'ck_well',0,0,40);T_(L,'ck_stonepile',-4,0,56);T_(L,'ck_sv_cart',4,0,38,.3);
 return{L,size:{w:2*E+14,d:F2+E+24,h:30},cz:(F2-E)/2+8}});
// 角の丸い塔(大)。壁の来る2つの面に歩廊の戸口の段(高さ10m)。sx,sz=どの角か
function cornerTower(L,r,x,z,sx,sz,noMachi=false){const c=CC(),ry=sx>0?(sz>0?-PI/2:0):(sz>0?PI:PI/2),T=[];T.push({key:'ck_rt4_batter',x:0,y:0,z:0},{key:'ck_rt4_slit',x:0,y:2,z:0},{key:'ck_rt4_win',x:0,y:6,z:0},{key:'ck_rt4_wdoor',x:0,y:10,z:0});
 if(c.over)T.push({key:'ck_rt4_roof_cone_x',x:0,y:14,z:0});else{const t=pick(r,noMachi?['par','par','watch']:['par','par','machi','watch']);T.push({key:t==='machi'?'ck_rt4_machi':'ck_rt4_par_'+c.merlon,x:0,y:14,z:0});
  if(t==='watch')T.push({key:'ck_rt4_watch',x:0,y:14,z:0});else if(c.roofR)T.push({key:'ck_rt4_roof_'+c.roofR,x:0,y:14,z:0});else T.push({key:'ck_beacon',x:0,y:14,z:0})}
 put(L,T,x,z,ry)}
for(const id of['cb_castle2','cb_tower_d','cb_barbican','cb_wall_slope','cb_motte','cb_kitchen','cb_stable','cb_barracks','cb_smithy','cb_gallery','cb_siege_yard'])CASTLE_BUILDINGS.push(id);
export const CASTLE2_BUILDINGS=['cb_castle2','cb_tower_d','cb_barbican','cb_wall_slope','cb_motte','cb_kitchen','cb_stable','cb_barracks','cb_smithy','cb_gallery','cb_siege_yard'];
