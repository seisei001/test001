// hanok_l.js — 韓屋の L字(ㄱ字の家)を組む部品と、間取りの段の組み方(12-15 ユーザー「韓国は1」=屋根を分けた部品を作って L字を足す・m-unity)。
// 手本: 英語版ウィキペディア「Hanok」(本文)。中部地方の韓屋で最も多いのは L字の間取りで、北の四角(寒さ)と南の一列(風通し)の間の形。
//   板の床の広間(テチョン)と縁側(マル)を持つ。屋根は瓦。翼の向き(内の角を表の庭へ向ける)は本文に無く、私の見立て(ㄱ字の家は内の角に庭を抱く)。
// 仕様(私が決めた案。ユーザーの決定ではない):
//  ・韓屋の一列の家(town_kit1.js の hk_plinth/hk_frame/hk_roof)はそのまま残す。種1は今までの1軒。L字は種で出る(plan_kit.js の間取りの段)。
//  ・L字の家は 1間(カン)=2m の部品で組む: 基壇の1間・壁の1間・柱・桁の1間・縁側の1間。奥行きは主屋も翼も3間(6m)で同じ(棟の高さがそろい、角が素直につながる)。
//  ・屋根は同じ断面(軒の出1.1m・高さ2.2m・反り)の部品3つに分ける: 棟の1m(まっすぐの所)・寄棟の端・L字の角(外は隅棟、内は谷)。
//    主屋は5〜6間、翼は主屋の表から2〜3間前へ出す(角の部品が棟の真ん中から5mを占めるので、これより短いとつながらない)。
//  ・内の角は表の庭を向く。縁側と格子の紙戸は内側(主屋の表・翼の内の面)に、裏と翼の外の面には紙戸を少し。
// 原点=地面・表=+Z・単位m。寸法は town_kit1.js の韓屋(HK: 奥行き6m・基壇0.8m・壁2.6m)と同じ値。
import {box,part} from './fantasy_kit1.js';
const D=6,Y0=.8,H=2.6,E=D/2+1.1,RISE=2.2,P=3.1;// E=棟から軒先まで(軒の出1.1m)、P=寄棟の端の軒先から棟の端まで(壁から2m+軒の出1.1m)
const YE=Y0+H;// 軒の高さ
// 屋根の高さ: 軒先からの割合 f(0〜1)で決める。town_kit1.js の hipRoof2 と同じ反り(f の1.3乗・軒先を0.1m持ち上げる)
const ht=f=>YE+RISE*Math.pow(f,1.3)+(f===0?.1:0);
// 屋根の面: 軒の線 a→b と、上の線 ta→tb の間を3段に分ける(座標は [x,z])。上の線が1点に縮む所は三角形だけ作る
function face(B,a,b,ta,tb){const seg=3;
 for(let i=0;i<seg;i++){const f0=i/seg,f1=(i+1)/seg,P_=(p,t,f)=>[p[0]+(t[0]-p[0])*f,ht(f),p[1]+(t[1]-p[1])*f];
  const A=P_(a,ta,f0),Bp=P_(b,tb,f0),C=P_(b,tb,f1),Dd=P_(a,ta,f1);
  const tri=(p,q,r)=>{const u=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],v=[r[0]-p[0],r[1]-p[1],r[2]-p[2]];if(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-6)B.two('kawara',p,q,r)};
  tri(A,Bp,C);tri(A,C,Dd)}}
// 棟の瓦(長さ len・x の範囲 x0〜x1)。棟の上
const ridge=(B,x0,x1)=>box(B,'kawara',x1-x0,.22,.4,(x0+x1)/2,YE+RISE,0,0,'');
// 軒を受ける桁の上の板(壁の上。town_kit1.js の hk_roof の「桁の輪」と同じ。屋根がこれに載る)
const plate=(B,w,d,x,z)=>box(B,'timber',w,.14,d,x,YE,z,0,'b');

// ---- 屋根の部品 ----
part('hk_roof_run','反った瓦屋根の棟の1m','L字の韓屋の屋根の、まっすぐの所(長さ1m)。棟は x に沿う。表と裏の2面','韓屋',B=>{
 face(B,[-.5,E],[.5,E],[-.5,0],[.5,0]);face(B,[.5,-E],[-.5,-E],[.5,0],[-.5,0]);
 plate(B,1,D+.3,0,0);ridge(B,-.5,.5)});
part('hk_roof_hip','反った瓦屋根の寄棟の端','屋根の端。原点=棟の端。-x 側へ、表・裏の面と端の面が隅棟で会う。壁の端は x=-2','韓屋',B=>{
 face(B,[-P,E],[0,E],[0,0],[0,0]);face(B,[0,-E],[-P,-E],[0,0],[0,0]);face(B,[-P,-E],[-P,E],[0,0],[0,0]);
 plate(B,2.15,D+.3,-2.15/2,0);ridge(B,-.25,0);box(B,'kawara',.4,.5,.4,.1,YE+RISE,0,0,'')});
// L字の角。原点=主屋の棟と翼の棟の交わる点。主屋は -x から来て、翼は +z(表)へ出る。
// 外の角(裏の端)は隅棟、内の角(表の庭の側)は谷。主屋の棟は x=-5 まで、翼の棟は z=+5 まで受け持つ(1m の棟の部品とつなぐため)
function corner(B,m){const q=([x,z])=>[m*x,z];// m=-1 で左右を反転(翼が主屋の左の端に付く家)
 const F=(a,b,ta,tb)=>m>0?face(B,q(a),q(b),q(ta),q(tb)):face(B,q(b),q(a),q(tb),q(ta));
 F([-5,E],[-E,E],[-5,0],[0,0]);// 主屋の表の面(内の角の谷まで)
 F([E,-E],[-5,-E],[0,0],[-5,0]);// 主屋の裏の面(外の角の隅棟まで)
 F([-E,E],[-E,5],[0,0],[0,5]);// 翼の内の面(谷から)
 F([E,5],[E,-E],[0,5],[0,0]);// 翼の外の面(隅棟から)
 plate(B,5+(D+.3)/2,D+.3,m*(-5+(5+(D+.3)/2)/2),0);plate(B,D+.3,5-(D+.3)/2,0,(5+(D+.3)/2)/2);// 主屋の側(棟の x=-5 まで)と翼の側(z=+5 まで)の壁の上
 ridge(B,m>0?-5:0,m>0?0:5);
 box(B,'kawara',.4,.22,5,0,YE+RISE,2.5,0,'')}
part('hk_roof_corner_r','反った瓦屋根の L字の角(翼が右)','主屋の右の端から表へ翼が出る角。外の角は隅棟、内の角(表の庭の側)は谷','韓屋',B=>corner(B,1));
part('hk_roof_corner_l','反った瓦屋根の L字の角(翼が左)','主屋の左の端から表へ翼が出る角。hk_roof_corner_r を左右に返した形','韓屋',B=>corner(B,-1));

// ---- 基壇・壁・柱・桁・縁側の部品(1間=2m) ----
part('hk_plinth_bay','石の基壇の1間','基壇の2m分。石積みの台と上の切り石。奥行き6.8m(壁の外へ0.4m)。x に沿って並べる','韓屋',B=>{
 box(B,'rubble',2,Y0,D+.8,0,0,0);box(B,'stone_cut',2,.12,D+1,0,Y0-.12,0,0,'')});
part('hk_plinth_end','石の基壇の端','基壇の妻の側の0.4m(切り石は0.5m)。原点=壁の線、+x へ出る','韓屋',B=>{
 box(B,'rubble',.4,Y0,D+.8,.2,0,0);box(B,'stone_cut',.5,.12,D+1,.25,Y0-.12,0,0,'')});
part('hk_steps','基壇の石段','表の3段の石段。原点=基壇の表の縁','韓屋',B=>{
 for(let i=0;i<3;i++)box(B,'stone_cut',2.2,.27,.45,0,i*.27,.15+(2-i)*.4)});
part('hk_wall_bay','白い土壁の1間','壁の2m分(奥行き6m・高さ2.6m)。柱と桁は別の部品','韓屋',B=>box(B,'plaster',2,H,D,0,Y0,0));
part('hk_post','柱','軸組の柱(0.24m角・2.6m)。壁の角と1間ごと','韓屋',B=>box(B,'timber',.24,H,.24,0,Y0,0,0,'b'));
part('hk_beam','桁の1間','柱の上の桁(2m)。x に沿う','韓屋',B=>box(B,'timber',2,.28,.3,0,Y0+H-.28,0,0,''));
part('hk_beam_knot','桁の出会い','外の角で2本の桁が出会う所','韓屋',B=>box(B,'timber',.3,.28,.3,0,Y0+H-.28,0,0,''));
part('hk_maru_bay','板の縁側の1間','縁側(マル)の床の2m分(壁から1.1m)。原点=壁の線、+z へ出る','韓屋',B=>box(B,'plank',2,.14,1.1,0,Y0-.14,.55,0,''));
part('hk_maru_post','縁側の柱','縁側の外の縁の細い柱(軒を受ける)','韓屋',B=>box(B,'timber',.16,H,.16,0,Y0,0,0,'b'));

// ---- L字の家の組み方(間取りの段から呼ぶ) ----
// r=乱数。主屋 nW 間(5〜6)、翼は表へ nL 間(2〜3)、翼の側 s(右=+1・左=-1)、縁側(4分の3)、煙突(5分の3)。
// 戻り値の cz: 家の真ん中を原点へ寄せる量(z)
export function hkPlan(r){const nW=5+Math.floor(r()*2),nL=2+Math.floor(r()*2),s=r()<.5?1:-1,maru=r()<.75,chim=r()<.6;
 const hx=nW,zf=D/2+2*nL,xc=s*(hx-D/2),L=[],R90=Math.PI/2,put=(key,x,y,z,ry=0)=>L.push({key,x,y,z,ry});
 // 基壇・壁: 主屋は x に沿って nW 間、翼は主屋の表(z=3)から前へ nL 間
 for(let i=0;i<nW;i++){const x=-hx+1+2*i;put('hk_plinth_bay',x,0,0);put('hk_wall_bay',x,0,0)}
 for(let j=0;j<nL;j++){const z=D/2+1+2*j;put('hk_plinth_bay',xc,0,z,R90);put('hk_wall_bay',xc,0,z,R90)}
 put('hk_plinth_end',hx,0,0);put('hk_plinth_end',-hx,0,0,Math.PI);put('hk_plinth_end',xc,0,zf,-R90);
 // 外の輪(壁の線)。表=+Z。角を順にたどり、柱を1間ごと、桁を1間ずつ置く
 const ring=s>0?[[-hx,-D/2],[hx,-D/2],[hx,zf],[hx-D,zf],[hx-D,D/2],[-hx,D/2]]:[[-hx,-D/2],[hx,-D/2],[hx,D/2],[-hx+D,D/2],[-hx+D,zf],[-hx,zf]];
 const posts=[];
 ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,nx=uz,nz=-ux;// 左回りの輪の外向き
  for(let k=0;k<len/2;k++){const mx=a[0]+ux*(2*k+1),mz=a[1]+uz*(2*k+1);put('hk_beam',mx+nx*.02,0,mz+nz*.02,Math.atan2(-uz,ux))}
  for(let k=0;k<=len/2;k++){const px=a[0]+ux*2*k+nx*.02,pz=a[1]+uz*2*k+nz*.02;if(!posts.some(p=>Math.hypot(p[0]-px,p[1]-pz)<.2)){posts.push([px,pz]);put('hk_post',px,0,pz)}}
  // 外の角(凸の角)に桁の出会い
  const c=ring[(i+2)%ring.length],l2=Math.hypot(c[0]-b[0],c[1]-b[1]),vx=(c[0]-b[0])/l2,vz=(c[1]-b[1])/l2;if(ux*vz-uz*vx>0)put('hk_beam_knot',b[0]+(nx+vz)*.02,0,b[1]+(nz-vx)*.02)});
 // 屋根: 空いた端に寄棟の端、棟の1m、L字の角、翼の棟の1m、翼の先に寄棟の端
 const xe=-s*hx;// 翼の無い端の壁
 put('hk_roof_hip',xe+s*2,0,0,s>0?0:Math.PI);
 for(let x=xe+s*2;s>0?x<xc-5-1e-6:x>xc+5+1e-6;x+=s)put('hk_roof_run',x+s*.5,0,0);
 put(s>0?'hk_roof_corner_r':'hk_roof_corner_l',xc,0,0);
 for(let z=5;z<zf+1.1-P-1e-6;z++)put('hk_roof_run',xc,0,z+.5,-R90);
 put('hk_roof_hip',xc,0,zf+1.1-P,R90);
 // 内の側(表の庭): 縁側と格子の紙戸。主屋の表は翼の無い側の間、翼は内の面
 const free=[];for(let i=0;i<nW-3;i++)free.push(xe+s*(1+2*i));
 free.forEach(x=>put('hk_lattice',x,Y0+.15,D/2+.06));
 const xi=xc-s*D/2;// 翼の内の面
 for(let j=0;j<nL;j++)put('hk_lattice',xi-s*.06,Y0+.15,D/2+1+2*j,-s*R90);
 if(maru){free.forEach(x=>put('hk_maru_bay',x,0,D/2));for(let j=0;j<nL;j++)put('hk_maru_bay',xi,0,D/2+1+2*j,-s*R90);
  // 縁側の柱: 主屋の表の縁(z=D/2+1.0)と翼の内の縁、内の角
  const zm=D/2+1.0,xm=xi-s*1.0;for(let i=0;i<nW-3;i++)put('hk_maru_post',xe+s*2*i,0,zm);put('hk_maru_post',xm,0,zm);
  for(let j=1;j<=nL;j++)put('hk_maru_post',xm,0,D/2+2*j)}
 else put('hk_steps',(xe+xi)/2,0,D/2+.4);
 // 裏と翼の外の面・翼の先: 紙戸を少し
 [-hx+3,hx-3].forEach(x=>put('hk_lattice',x,Y0+.15,-D/2-.06,Math.PI));// 裏の2間目(柱を避けて間の真ん中)
 for(let j=0;j<nL;j++)put('hk_lattice',xc+s*(D/2+.06),Y0+.15,D/2+1+2*j,s*R90);
 put('hk_lattice',xc,Y0+.15,zf+.06);
 if(chim)put('hk_chimney',xe-s*.7,0,-D/2+.6);
 return{L,cz:nL,plan:'L',size:{nW,nL,s}}}
