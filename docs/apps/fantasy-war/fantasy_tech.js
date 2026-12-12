// 異世界の家を、手本にした実在の家の作り方(建築技術)で作り直す(12-12・第1弾5種)。
// fantasy_parts.js の同じ id の部品を入れ替える。寸法は概説から読んだ目安(私の見立てを含む・未確認)。原点=地面の真ん中、表=+Z、単位m。
// 第1弾: 氷の館=イヌイットのイグルー / 天幕の家=モンゴルのゲル / 土に埋もれた家=アイスランドの芝の家 /
//         巻き貝の家=イタリアのトゥルッリ / 水上の高床の家=マレーの杭上の家
import {KITDEF,DARK} from './house_lib.js';
import './fantasy_parts.js';

// ---- 形の道具 ----
const v3=(x,y,z)=>[x,y,z],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
// 向きつきの箱: 中心 c、半分の長さの3つの軸 ex,ey,ez(互いに直交でなくてよい)
function qbox(b,c,ex,ey,ez,col){const P=(i,j,k)=>add(add(add(c,ex,i),ey,j),ez,k);
 const F=[[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]];
 for(const f of F)b.poly(f.map(q=>P(...q)),col)}
// 2点を結ぶ棒(断面 w×t)。up は断面の向きの手がかり
function rod(b,a,c,w,t,col,up=[0,1,0]){const d=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],L=Math.hypot(...d)||1,u=d.map(x=>x/L);
 let s=[u[1]*up[2]-u[2]*up[1],u[2]*up[0]-u[0]*up[2],u[0]*up[1]-u[1]*up[0]];let sl=Math.hypot(...s);if(sl<1e-4){s=[1,0,0];sl=1}s=s.map(x=>x/sl);const n=[u[1]*s[2]-u[2]*s[1],u[2]*s[0]-u[0]*s[2],u[0]*s[1]-u[1]*s[0]];
 qbox(b,[(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2],u.map(x=>x*L/2),s.map(x=>x*w/2),n.map(x=>x*t/2),col)}
function arch(b,x,yb,w,h,z,col=DARK){const P=[[-w/2,0],[w/2,0],[w/2,h-w/2]];for(let i=1;i<8;i++){const a=Math.PI*i/8;P.push([w/2*Math.cos(a),h-w/2+w/2*Math.sin(a)])}P.push([-w/2,h-w/2]);b.shape(P,.05,col,x,yb,z+.05)}
function circ(b,x,yc,r,z,col=DARK,n=12,th=.06){const P=[];for(let i=0;i<n;i++){const a=2*Math.PI*i/n;P.push([r*Math.cos(a),r*Math.sin(a)])}b.shape(P,th,col,x,yc,z+th)}
// 回転体の面の上に、ブロックを輪に並べる(輪 k の中心半径 r・高さ y・面の傾き tilt)。blockW=輪の向きの長さの目安
function ringBlocks(b,cx,cz,r,y,hh,dep,tilt,blockW,col,phase=0,cols=null){const n=Math.max(3,Math.round(2*Math.PI*r/blockW)),w=2*Math.PI*r/n;
 for(let i=0;i<n;i++){const t=phase+2*Math.PI*(i+.5)/n,rad=[Math.cos(t),0,Math.sin(t)],tan=[-Math.sin(t),0,Math.cos(t)];
  // 面の向き: 外向き rad を上へ tilt だけ起こす
  const nrm=[rad[0]*Math.cos(tilt),Math.sin(tilt),rad[2]*Math.cos(tilt)],up=[-rad[0]*Math.sin(tilt),Math.cos(tilt),-rad[2]*Math.sin(tilt)];
  qbox(b,[cx+rad[0]*r,y,cz+rad[2]*r],tan.map(x=>x*(w/2-.02)),up.map(x=>x*(hh/2-.015)),nrm.map(x=>x*dep/2),cols?cols[i%cols.length]:col)}}

const K={snow:0xf2f6f8,snowS:0xdde8ef,ice:0xbfe3f2,felt:0xeee8da,felt2:0xd9cfbb,rope:0x7a5a3a,doorO:0xd2691e,doorR:0xa83228,lattice:0xb08a55,crown:0x9a6a3a,
 turf:0x6f7a3c,turfD:0x5a5a32,turfB:0x7a6342,grass:0x6f9a48,stone:0x8f8a80,stoneD:0x6f6a62,boardR:0x8c2f24,boardW:0xf0ece2,tar:0x2e2a26,glass:0x9ad0e8,
 lime:0xf3f1ea,slab:0x8e8c86,slabD:0x77756f,wood:0x7a5536,woodD:0x4a3220,attap:0xa88c5a,attapD:0x8c7246,bamboo:0xc9ad72,water:0x4f8fbf,gold:0xc9a23a};

// ==== 1) 氷の館(手本: イヌイットのイグルー) ====
// 雪の塊を少しずつ内へ傾けて螺旋状に積む・頂に要の塊と煙出し・入口は床より低いトンネル(冷気をためる)・入口の上に透明な氷の窓。
// 大きなイグルーは、主の丸屋根と小さな丸屋根をトンネルでつなぐ。寸法の目安: 主の内径 約4m・高さ 約2.5m・塊 約60×40×20cm。
function igloo(b){const dome=(cx,cz,R,H)=>{const rows=Math.round(H/.38);for(let k=0;k<rows;k++){const p0=k/rows*Math.PI/2*.94,p1=(k+1)/rows*Math.PI/2*.94,pm=(p0+p1)/2,r=R*Math.cos(pm)+.1,y=H*Math.sin(pm),
   seg=Math.hypot(R*(Math.cos(p0)-Math.cos(p1)),H*(Math.sin(p1)-Math.sin(p0))),tilt=Math.atan2(R*Math.sin(pm),H*Math.cos(pm));
   ringBlocks(b,cx,cz,r,y,seg,.24,tilt,.62,K.snow,k*.37,[K.snow,K.snow,K.snowS])}
  b.cyl(.45,.6,.3,8,cx,H*Math.sin(Math.PI/2*.94)+.08,cz,K.snowS);b.cyl(.12,.12,.33,6,cx,H*Math.sin(Math.PI/2*.94)+.1,cz,DARK)};
 dome(0,0,2.3,2.6);dome(-3.4,-1.2,1.4,1.7);dome(3.2,-1.6,1.3,1.5);
 // つなぎのトンネル(主と小さな丸屋根)と入口のトンネル(床より下がる)
 const tunnel=(a,c,R,col)=>{const d=[c[0]-a[0],0,c[2]-a[2]],L=Math.hypot(d[0],d[2]),u=[d[0]/L,0,d[2]/L],s=[-u[2],0,u[0]],n=Math.max(2,Math.round(L/.6));
  for(let i=0;i<n;i++){const m=add(a,u,(i+.5)*L/n);for(let j=0;j<5;j++){const t=Math.PI*(j+.5)/5,pos=add(add(m,s,Math.cos(t)*R),[0,1,0],Math.sin(t)*R),nr=[s[0]*Math.cos(t),Math.sin(t),s[2]*Math.cos(t)],tg=[-s[0]*Math.sin(t),Math.cos(t),-s[2]*Math.sin(t)];
   qbox(b,pos,u.map(x=>x*(L/n/2-.02)),tg.map(x=>x*(Math.PI*R/5/2-.02)),nr.map(x=>x*.11),col)}}};
 tunnel([-2.2,0,-.8],[-2.3,0,-1.0],.7,K.snow);tunnel([-1.8,0,-.6],[-2.4,0,-1.0],.75,K.snow);tunnel([1.9,0,-.9],[2.4,0,-1.3],.75,K.snow);
 tunnel([0,-.35,2.0],[0,-.35,4.6],.85,K.snow);b.box(1.3,.9,.08,0,.05,4.62,DARK);
 // 入口の上の氷の窓・まわりの雪の土手・寝床の台(入口から見える分)
 b.box(.7,.5,.12,0,1.75,2.05,K.ice,-.35,0,0);b.cyl(3.4,3.6,.25,16,0,.12,0,K.snowS);b.cyl(.8,.8,.04,8,0,1.0,2.3,DARK)}

// ==== 2) 天幕の家(手本: モンゴルのゲル) ====
// 伸び縮みする格子の壁(ハナ)・戸の枠(南向き・彩色)・壁の上から頂の輪(トーノ)へ放射状の屋根の棒(オニ)・頂の輪を支える2本の柱(バガナ)・
// 壁と屋根に重ねたフェルトと白い覆い・壁を締める3本の帯の綱・屋根を押さえる綱。夏は裾のフェルトを巻き上げ、格子が見える。目安: 直径 約6m・壁 約1.5m・頂 約2.6m。
function ger(b){const R=3,Hw=1.5,Hc=2.65,rc=.75,up=.38;
 // 床の台と、巻き上げた裾から見える格子(斜めに交差する細い木)
 b.cyl(R+.1,R+.15,.12,24,0,.06,0,K.woodD);
 const n=56;for(let i=0;i<n;i++){const t=2*Math.PI*i/n,t2=2*Math.PI*(i+1.5)/n;if(Math.abs(Math.atan2(Math.cos(t),Math.sin(t)))<.16)continue;
  rod(b,[Math.cos(t)*R,.12,Math.sin(t)*R],[Math.cos(t2)*R,up+.05,Math.sin(t2)*R],.035,.03,K.lattice);rod(b,[Math.cos(t2)*R,.12,Math.sin(t2)*R],[Math.cos(t)*R,up+.05,Math.sin(t)*R],.035,.03,K.lattice)}
 // 壁のフェルトと巻き上げた裾・3本の帯の綱
 b.cyl(R+.04,R+.04,Hw-up,24,0,up+(Hw-up)/2,0,K.felt);b.cyl(R+.1,R+.1,.14,24,0,up+.05,0,K.felt2);[.62,.98,1.32].forEach(y=>b.cyl(R+.07,R+.07,.05,24,0,y,0,K.rope));
 // 屋根の覆い(低い円錐)と軒の垂れ・頂の輪と放射状の棒(輪の中に見える)・屋根の押さえ綱
 b.cyl(rc+.12,R+.2,Hc-Hw,24,0,Hw+(Hc-Hw)/2,0,K.felt);b.cyl(R+.22,R+.22,.18,24,0,Hw-.02,0,K.felt2);
 b.cyl(rc+.1,rc+.1,.14,16,0,Hc+.02,0,K.crown);for(let i=0;i<8;i++){const t=Math.PI*i/8;rod(b,[Math.cos(t)*rc,Hc+.05,Math.sin(t)*rc],[-Math.cos(t)*rc,Hc+.05,-Math.sin(t)*rc],.05,.04,K.crown)}
 b.box(1.3,.05,1.0,0,Hc+.2,-.55,K.felt2,-.25,0,0);
 for(let i=0;i<4;i++){const t=Math.PI/4+Math.PI/2*i;rod(b,[Math.cos(t)*(rc+.15),Hc+.06,Math.sin(t)*(rc+.15)],[Math.cos(t)*(R+.25),Hw+.02,Math.sin(t)*(R+.25)],.05,.03,K.rope)}
 // 戸(南=表)の枠と彩色の板・敷居
 const z=R+.06;b.box(1.0,1.35,.12,0,.12+.67,z,K.doorO);b.box(.7,1.1,.05,0,.75,z+.07,K.doorR);[.45,.95].forEach(y=>b.box(.5,.08,.03,0,y,z+.1,K.gold));b.box(1.1,.08,.3,0,.08,z+.1,K.woodD);b.box(1.0,.25,.2,0,1.62,z,K.felt2)}

// ==== 3) 土に埋もれた家(手本: アイスランドの芝の家・切妻を並べる型) ====
// 石の土台・芝を切った塊を積む厚い壁(長い帯を横に置く段と、くさび形を斜めに並べて矢筈模様にする段を交互に)・中は木の骨組み・
// 表は板張りの妻を3つ並べ、窓と戸・屋根は木の上に芝をのせて草が生える。異世界らしさ=真ん中の戸を丸くした。目安: 1棟の幅 約4.5m・奥行 約9m・壁の厚さ 約1.5m。
function turf(b){const Wb=4.4,Dp=8,Hw=1.9,nb=3,W=Wb*nb,ov=.0;
 // 石の土台
 b.box(W+3,.35,Dp+2.4,0,.17,-.2,K.stoneD);
 // 芝の壁(左右と裏): 段ごとに 横の帯 / 斜めの塊(向きを段ごとに逆に) を交互に
 const course=(ax,az,bx,bz,y,kind,flip)=>{const L=Math.hypot(bx-ax,bz-az),u=[(bx-ax)/L,0,(bz-az)/L],n=[-u[2],0,u[0]],m=Math.round(L/(kind?.55:1.4));
  for(let i=0;i<m;i++){const c=[ax+u[0]*(i+.5)*L/m,y,az+u[2]*(i+.5)*L/m];
   if(kind){const a=flip?.6:-.6,tg=[u[0]*Math.cos(a),Math.sin(a),u[2]*Math.cos(a)],uy=[-u[0]*Math.sin(a),Math.cos(a),-u[2]*Math.sin(a)];qbox(b,c,tg.map(x=>x*.3),uy.map(x=>x*.1),n.map(x=>x*.75),i%3?K.turfB:K.turfD)}
   else qbox(b,c,u.map(x=>x*(L/m/2-.03)),[0,.07,0],n.map(x=>x*.75),i%2?K.turf:K.turfD)}};
 const walls=[[-W/2-.75,Dp/2,-W/2-.75,-Dp/2-.75],[-W/2-.75,-Dp/2-.75,W/2+.75,-Dp/2-.75],[W/2+.75,-Dp/2-.75,W/2+.75,Dp/2]];
 let y=.42;for(let k=0;y<Hw;k++){const kind=k%3!==0,h=kind?.27:.15;walls.forEach(w=>course(...w,y+h/2,kind,(k>>1)%2));y+=h}
 // 屋根: 各棟の切妻に芝(厚み)と草・棟と棟の間の谷
 for(let i=0;i<nb;i++){const cx=-W/2+Wb*(i+.5),a=Wb/2+.5,c=Dp/2+.6,rise=2.0,y0=Hw;
  b.poly([[cx-a,y0,c],[cx,y0+rise,c],[cx,y0+rise,-c-.9],[cx-a,y0,-c-.9]],K.grass);b.poly([[cx,y0+rise,c],[cx+a,y0,c],[cx+a,y0,-c-.9],[cx,y0+rise,-c-.9]],K.grass);
  b.box(.25,.25,Dp+2.4,cx,y0+rise-.05,-.45,K.turf);
  // 表の妻(板張り): 赤い縦板・白い縁・窓・戸
  const z=Dp/2+.02;b.poly([[cx-Wb/2,.35,z],[cx+Wb/2,.35,z],[cx+Wb/2,Hw,z],[cx,Hw+rise*.95,z],[cx-Wb/2,Hw,z]],K.boardR);
  for(let k=0;k<9;k++){const x=cx-Wb/2+.25+k*(Wb-.5)/8;b.box(.05,Hw+rise*(1-Math.abs(x-cx)/(Wb/2))-.45,.04,x,(Hw+rise*(1-Math.abs(x-cx)/(Wb/2)))/2+.15,z+.03,K.tar)}
  rod(b,[cx-Wb/2-.1,Hw-.05,z+.06],[cx,Hw+rise+.02,z+.06],.18,.06,K.boardW);rod(b,[cx+Wb/2+.1,Hw-.05,z+.06],[cx,Hw+rise+.02,z+.06],.18,.06,K.boardW);
  b.box(.7,.7,.06,cx+(i===1?0:.9),Hw+.55,z+.04,K.boardW);b.box(.55,.55,.07,cx+(i===1?0:.9),Hw+.55,z+.06,K.glass);b.box(.04,.55,.08,cx+(i===1?0:.9),Hw+.55,z+.09,K.boardW);
  if(i===1){circ(b,cx,.95,.62,z+.02,0x2f5a3a,16,.08);circ(b,cx,.95,.08,z+.1,K.gold,8,.05)}else{b.box(.85,1.5,.07,cx-.8,1.1,z+.04,K.tar);b.box(.95,.08,.08,cx-.8,1.88,z+.06,K.boardW)}}}

// ==== 4) 巻き貝の家(手本: イタリア・プーリアのトゥルッリ) ====
// 石を積んだ白い壁(厚さ 約1m)の上に、平たい石灰岩の板(キアンカレッレ)を、段ごとに少しずつ内へずらして円錐に積む(持ち送り)。
// 頂に飾りの石(ピナコロ)・円錐に白で描く印・小さな戸と窓・煙突。いくつもの円錐を寄せて1軒にする。
// 異世界らしさ=段ごとに中心をずらして螺旋にねじれ、巻き貝に見えるようにした。目安: 部屋の径 約3〜4m・壁 約2.2m・円錐の頂 約6m。
function trullo(b){const cone=(cx,cz,R,Hw,Hc,twist,big)=>{
  b.cyl(R,R+.08,Hw,16,cx,Hw/2,cz,K.lime);b.cyl(R+.12,R+.12,.18,16,cx,Hw+.05,cz,K.lime);
  const rows=big?13:9;for(let k=0;k<rows;k++){const f=k/rows,r=(R+.05)*(1-f*.92),y=Hw+.14+Hc*f*.98,ox=Math.cos(k*.55)*twist*f,oz=Math.sin(k*.55)*twist*f;
   ringBlocks(b,cx+ox,cz+oz,r,y+Hc/rows/2,Hc/rows*1.05,.16,Math.atan2(Hc,R)*.95,.42,K.slab,k*.7,[K.slab,K.slabD,K.slab])}
  const top=Hw+.14+Hc*.98,tx=cx+Math.cos(rows*.55)*twist,tz=cz+Math.sin(rows*.55)*twist;
  b.cyl(.28,.35,.3,8,tx,top+.15,tz,K.lime);b.cyl(.12,.2,.35,8,tx,top+.45,tz,K.lime);b.cyl(.22,.05,.4,8,tx,top+.8,tz,K.lime)};
 cone(0,0,2.2,2.3,4.0,.55,true);cone(3.2,-.9,1.5,2.0,2.8,.35,false);cone(-2.9,-1.2,1.3,1.9,2.4,.3,false);
 // 壁でつなぐ・戸(アーチ)・窓・円錐に白の印・煙突
 b.box(2.4,2.0,1.6,1.7,1.0,-.4,K.lime);b.box(2.0,1.9,1.4,-1.6,.95,-.6,K.lime);
 arch(b,0,0,.95,2.0,2.2);b.box(1.1,.15,.35,0,.07,2.45,K.stone);b.box(.4,.5,.06,1.2,1.4,1.85,DARK);b.box(.35,.45,.06,3.2,1.2,.6,DARK);
 const P=[];for(let i=0;i<7;i++){const a=Math.PI*2*i/7;P.push([.25*Math.cos(a)*(i%2?1:.45),.25*Math.sin(a)*(i%2?1:.45)])}b.shape(P,.04,0xfafafa,0,4.0,1.25);
 b.box(.55,1.3,.55,2.0,3.0,-1.6,K.lime);b.box(.65,.12,.65,2.0,3.7,-1.6,K.slabD)}

// ==== 5) 水上の高床の家(手本: マレーの杭上の家) ====
// 石の礎(ウンパック)の上に柱を立て、床を高く上げる・床は母屋(ルマ・イブ)と、一段低い表の縁側(スランビ)・はしご段(タンガ)で縁側へ・
// 壁は板と竹の網代(クラライ)・床まで届く背の高い窓に格子の手すり・急な切妻のヤシの葉葺き(アタップ)を段に重ねる・妻は通気の格子と飾りの破風板。
// 異世界らしさ=湖の上に柱を立てる。目安: 床の高さ 約2m・母屋 約6×8m・屋根の勾配 約45度より急。
function stilt(b){const Hf=2.1,W=6,D=7,Hs=1.75,Dv=3,ws=2.5;
 // 水面の柱・礎・床の梁
 for(const x of[-W/2+.2,-W/6,W/6,W/2-.2])for(const z of[-D/2+.2,0,D/2-.2,D/2+Dv-.2]){const top=z>D/2?Hs:Hf;b.box(.3,.35,.3,x,.17,z,K.stone);b.box(.18,top-.35,.18,x,.35+(top-.35)/2,z,K.woodD)}
 b.box(W+.2,.2,D+.2,0,Hf-.1,0,K.wood);b.box(W+.2,.18,Dv,0,Hs-.09,D/2+Dv/2,K.wood);
 // 母屋の壁: 下は縦板、上の帯は網代(市松)・背の高い窓とよろい戸と手すり
 const wall=(ax,az,bx,bz)=>{const L=Math.hypot(bx-ax,bz-az),u=[(bx-ax)/L,0,(bz-az)/L],n=[-u[2],0,u[0]],m=Math.round(L/.18);
  b.poly([[ax,Hf,az],[bx,Hf,bz],[bx,Hf+ws,bz],[ax,Hf+ws,az]],K.wood);for(let i=0;i<m;i+=2){const c=[ax+u[0]*(i+.5)*L/m,Hf+1.0,az+u[2]*(i+.5)*L/m];qbox(b,add(c,n,-.03),u.map(x=>x*.03),[0,1.0,0],n.map(x=>x*.015),K.woodD)}
  for(let i=0;i<Math.round(L/.3);i++)for(let j=0;j<3;j++){const c=[ax+u[0]*(i+.5)*L/Math.round(L/.3),Hf+ws-.55+j*.18,az+u[2]*(i+.5)*L/Math.round(L/.3)];if((i+j)%2)qbox(b,add(c,n,-.03),u.map(x=>x*.14),[0,.08,0],n.map(x=>x*.015),K.bamboo)}};
 wall(-W/2,D/2,W/2,D/2);wall(W/2,D/2,W/2,-D/2);wall(W/2,-D/2,-W/2,-D/2);wall(-W/2,-D/2,-W/2,D/2);
 [-1.6,1.6].forEach(x=>{b.box(.9,1.7,.06,x,Hf+.95,D/2+.04,DARK);for(let i=0;i<5;i++)b.box(.05,.5,.05,x-.36+i*.18,Hf+.3,D/2+.08,K.woodD);b.box(.95,.06,.06,x,Hf+.56,D/2+.08,K.woodD);[-1,1].forEach(s=>b.box(.42,1.7,.04,x+s*.7,Hf+.95,D/2+.1,K.wood))});
 // 縁側の手すりと、はしご段
 for(let i=0;i<=12;i++){const x=-W/2+.1+i*(W-.2)/12;b.box(.06,.8,.06,x,Hs+.4,D/2+Dv-.05,K.woodD)}b.box(W,.08,.08,0,Hs+.8,D/2+Dv-.05,K.woodD);
 const s0=[1.6,0,D/2+Dv+1.6],s1=[1.6,Hs,D/2+Dv];[-.45,.45].forEach(o=>rod(b,add(s0,[o,0,0]),add(s1,[o,0,0]),.09,.09,K.woodD));for(let i=1;i<7;i++){const t=i/7;b.box(.85,.06,.22,1.6,Hs*t,s0[2]+(s1[2]-s0[2])*t,K.wood)}
 // 屋根: 急な切妻をヤシの葉葺きの段で重ねる・妻の通気の格子と飾りの破風板・縁側の低い屋根
 const yR=Hf+ws,rise=3.6,a=W/2+.8,c=D/2+.7;for(let k=0;k<4;k++){const f0=k/4,f1=(k+1)/4+.06;[-1,1].forEach(s=>b.poly([[s*a*(1-f0),yR+rise*f0,c],[s*a*(1-f1),yR+rise*f1,c],[s*a*(1-f1),yR+rise*f1,-c],[s*a*(1-f0),yR+rise*f0,-c]],k%2?K.attapD:K.attap))}
 [-1,1].forEach(s=>{const z=s*(D/2+.5);b.poly([[-W/2,yR,z],[W/2,yR,z],[0,yR+rise*.92,z]],K.wood);for(let i=0;i<9;i++){const x=-1.2+i*.3;b.box(.05,1.2-Math.abs(x)*.6,.05,x,yR+rise*.45,z+s*.04,K.woodD)}
  rod(b,[-a,yR-.05,z+s*.15],[0,yR+rise+.1,z+s*.15],.22,.06,K.woodD);rod(b,[a,yR-.05,z+s*.15],[0,yR+rise+.1,z+s*.15],.22,.06,K.woodD);[-1,1].forEach(t=>rod(b,[t*a,yR-.05,z+s*.15],[t*(a+.35),yR+.45,z+s*.15],.12,.06,K.woodD))});
 b.box(.2,.2,2*c+.4,0,yR+rise+.02,0,K.woodD);
 const yv=Hs+2.1;[-1,1].forEach(s=>b.poly([[s*(W/2+.5),yv-.4,D/2+Dv+.4],[0,yv+.9,D/2+Dv+.4],[0,yv+.9,D/2+.2],[s*(W/2+.5),yv-.4,D/2+.2]],K.attap));
 [-W/2+.2,W/2-.2].forEach(x=>b.box(.14,yv-Hs,.14,x,Hs+(yv-Hs)/2,D/2+Dv-.1,K.woodD))}

// ---- 表の入れ替え ----
const NEW={f_ice:['氷の館','雪の村(手本=イヌイットのイグルー: 雪の塊を螺旋に積む丸屋根・つないだ小さな丸屋根・床より低い入口のトンネル・氷の窓)',igloo,{w:9,d:11,h:3.1}],
 f_yurt:['天幕の家','草原の村(手本=モンゴルのゲル: 格子の壁・放射状の屋根の棒・頂の輪・フェルトと帯の綱・彩色の戸。裾を巻き上げて格子が見える)',ger,{w:6.6,d:6.8,h:3}],
 f_burrow:['土に埋もれた家','丘の村(手本=アイスランドの芝の家: 石の土台・芝の塊を矢筈に積む厚い壁・板張りの妻を3つ並べる・草の屋根。真ん中の戸だけ丸い)',turf,{w:16,d:11,h:4}],
 f_shell:['巻き貝の家','乾いた丘の村(手本=プーリアのトゥルッリ: 白い石の壁に平たい石の板を持ち送りで円錐に積む・頂の飾り石・白い印。段ごとにねじれて巻き貝のよう)',trullo,{w:10,d:7,h:7}],
 f_stilt:['水上の高床の家','湖と川の村(手本=マレーの杭上の家: 石の礎と柱・母屋と低い縁側・はしご段・網代の壁と背の高い窓・急なヤシの葉葺きと妻の格子)',stilt,{w:8,d:13.5,h:9}]};
export const TECH={};
for(const id in NEW){const [name,role,fn,size]=NEW[id];const row=[id,name,role,(b)=>fn(b),'fant'];const i=KITDEF.findIndex(k=>k[0]===id);if(i>=0)KITDEF[i]=row;else KITDEF.push(row);TECH[id]=size}
// 丸ごとの版(12-12 試作7)は辞書として残す。部品に分けた版(fantasy_kit1.js)が同じ id の行を置き換えた後も、ここから呼べる
export const OLD1={f_ice:igloo,f_yurt:ger,f_burrow:turf,f_shell:trullo,f_stilt:stilt};
// 第2弾・第3弾(fantasy_tech2.js / fantasy_tech3.js)で使う形の道具
export {add,qbox,rod,arch,circ,ringBlocks,K};
