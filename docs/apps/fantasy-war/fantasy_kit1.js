// 異世界の家を「本物の構法 → 段1の部品 → 組む決まり」で作り直す(12-12・部品化の第1回・5種)。
// 統合仕様 parts_spec.html 8章「B 家の部品化」に沿う。決定(items.json g-house・m-partspec 12-12): 部品化されていない家はどんどん部品化/
// 共通の格子=1マス2m・階高2.6m/材料キーで塗る/部品はなるべく軽く・既存は捨てない。
// 前の丸ごとの版(fantasy_tech.js の igloo・ger・turf・trullo・stilt)は消さず、fantasy_tech.js の OLD1 から呼べる(辞書)。
// 原点=地面の真ん中・表(入口)=+Z・単位m。寸法は英語版Wikipedia の概説から読んだ目安と私の見立て(arch_db a80〜a84 に記録)。
import {KITDEF} from './house_lib.js';
import './fantasy_tech.js';
import {GRID,MATERIALS} from './parts_common.js';

const C=GRID.cell,FL=GRID.floor,PL=GRID.plinth,TAU=Math.PI*2;
// ---- 材料キー ----
// 12-13: 足りなかった10キー(雪・氷・フェルト・綱・網代・塗り3色・真鍮・ガラス)を共通の表に移した(m-collect の絵)。LOCAL は表に無いキーの置き場として残す(いまは空)。
export const LOCAL={};
// 「キー|明るさ」で、同じ材料の塊ごとの色目のばらつき(11-28 の決定: 色目は大きくは変えない)を表す。絵を貼る時は | の前だけを読む。
export function colorOf(k){const [key,sh]=k.split('|'),m=MATERIALS[key],c=m?m.col:LOCAL[key];if(c==null)throw new Error('材料キーが無い: '+key);
 if(!sh)return c;const f=+sh;return (Math.min(255,((c>>16)&255)*f)<<16)|(Math.min(255,((c>>8)&255)*f)<<8)|Math.min(255,(c&255)*f)}

// ---- 形の道具(三角形を材料キーごとに集める。軽さのため、面の向きは基準点から外向きにそろえ、隠れる底は作らない) ----
class Bag{constructor(){this.g={}}
 push(k,a,b,c,ref){if(ref){const n=cross(sub(b,a),sub(c,a)),m=[(a[0]+b[0]+c[0])/3-ref[0],(a[1]+b[1]+c[1])/3-ref[1],(a[2]+b[2]+c[2])/3-ref[2]];if(dot(n,m)<0){const t=b;b=c;c=t}}
  (this.g[k]||(this.g[k]=[])).push(...a,...b,...c)}
 two(k,a,b,c){this.push(k,a,b,c);this.push(k,a,c,b)}
 tris(){let n=0;for(const k in this.g)n+=this.g[k].length/9;return n}}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
const rotY=(p,ry)=>{if(!ry)return p;const c=Math.cos(ry),s=Math.sin(ry);return[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c]};
// 向きつきの箱(中心 c・半分の長さの軸 ex,ey,ez)。skip に 'b'(底)などを入れると、その面を作らない
function obox(B,k,c,ex,ey,ez,skip=''){const P=(i,j,l)=>add(add(add(c,ex,i),ey,j),ez,l);
 const F={px:[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]],nx:[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],t:[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]],b:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],f:[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],k:[[-1,-1,-1],[-1,1,-1],[1,1,-1],[1,-1,-1]]};
 for(const f in F){if(skip.includes(f))continue;const q=F[f].map(v=>P(...v));B.push(k,q[0],q[1],q[2],c);B.push(k,q[0],q[2],q[3],c)}}
// 軸に沿った箱(y は底の高さ)。ry=縦軸まわりの回し
function box(B,k,w,h,d,x,y,z,ry=0,skip='b'){const ex=rotY([w/2,0,0],ry),ez=rotY([0,0,d/2],ry);obox(B,k,[x,y+h/2,z],ex,[0,h/2,0],ez,skip)}
// 2点を結ぶ棒(断面 w×t)
function rod(B,k,a,c,w,t,skip='',up=[0,1,0]){const u=nrm(sub(c,a));let s=cross(u,up);if(Math.hypot(...s)<1e-4)s=[1,0,0];s=nrm(s);const n=cross(s,u);
 obox(B,k,[(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2],u.map(x=>x*Math.hypot(...sub(c,a))/2),s.map(x=>x*w/2),n.map(x=>x*t/2),skip)}
// 円すい台(輪の帯)。ks=分割ごとの材料キーの並び(塊の色目)、ox/oz=上の輪の中心のずれ、a0/a1=円弧だけ作る、cap=上のふた
function ring(B,k,r0,r1,y0,y1,n,o={}){const cx=o.cx||0,cz=o.cz||0,ox=o.ox||0,oz=o.oz||0,a0=o.a0||0,a1=o.a1==null?TAU:o.a1,ph=o.ph||0,ref=[cx+ox/2,(y0+y1)/2-(o.dref||0),cz+oz/2];
 const P=(r,y,a,dx,dz)=>[cx+dx+r*Math.cos(a+ph),y,cz+dz+r*Math.sin(a+ph)];
 for(let i=0;i<n;i++){const t0=a0+(a1-a0)*i/n,t1=a0+(a1-a0)*(i+1)/n,kk=o.ks?o.ks[i%o.ks.length]:k,b0=P(r0,y0,t0,0,0),b1=P(r0,y0,t1,0,0),u0=P(r1,y1,t0,ox,oz),u1=P(r1,y1,t1,ox,oz);
  if(o.two){B.two(kk,b0,u0,u1);B.two(kk,b0,u1,b1)}else{B.push(kk,b0,u0,u1,ref);B.push(kk,b0,u1,b1,ref)}
  if(o.cap&&r1>1e-3){B.push(o.capk||kk,[cx+ox,y1,cz+oz],u0,u1,[cx+ox,y1-1,cz+oz])}}}
// 平たい板(多角形・凸か星形。表と裏の両方を作る)。pts は面の上の [横,縦]、面の中心 c・横の向き ux・縦の向き uy
function plate(B,k,pts,c,ux,uy){const P=q=>add(add(c,ux,q[0]),uy,q[1]),m=[0,0];pts.forEach(q=>{m[0]+=q[0]/pts.length;m[1]+=q[1]/pts.length});
 for(let i=0;i<pts.length;i++)B.two(k,P(m),P(pts[i]),P(pts[(i+1)%pts.length]))}
const archPts=(w,h,n=6)=>{const P=[[-w/2,0],[w/2,0],[w/2,h-w/2]];for(let i=1;i<n;i++){const a=Math.PI*i/n;P.push([w/2*Math.cos(a),h-w/2+w/2*Math.sin(a)])}P.push([-w/2,h-w/2]);return P};
const X=[1,0,0],Y=[0,1,0];

// ==================== 段1の部品(本物の構法から切り出した一番小さな単位) ====================
const PARTS={};
// 段1の部品を1つ足す(部品の表 KITDEF にも、その場で行を足す。第2回以降のファイルからも呼ぶ)
const part=(id,name,role,model,fn)=>{PARTS[id]={id,name,role,model,fn};const row=[id,name,role+'(手本: '+model+')',b=>emit(b,partBag(id)),'fkit'];const i=KITDEF.findIndex(k=>k[0]===id);if(i>=0)KITDEF[i]=row;else KITDEF.push(row)};

// ---- 1) イヌイットのイグルー(arch_db a80) ----
// 構法: 固めた雪の塊を内へ傾けて螺旋に積む・頂に要の塊・入口は床より低いトンネル(冷気だまり)・明かり取りに真水の氷の板・
//       大きな家は小さなイグルーをトンネルでつなぐ。塊の目地は絵の仕事にし、形は「段の帯」と「塊ごとの色目」だけで表す(軽さ)。
const iglDome=(nc)=>B=>{const R=nc*C/2,H=nc===1?1.5:2.5,rows=nc===1?4:6,seg=nc===1?9:12;
 for(let i=0;i<rows;i++){const p0=i/rows*Math.PI/2*.92,p1=(i+1)/rows*Math.PI/2*.92;
  ring(B,'snow',R*Math.cos(p0),R*Math.cos(p1),H*Math.sin(p0),H*Math.sin(p1),seg,{ph:i*.45,ks:['snow','snow|0.93','snow','snow|0.97'],cap:i===rows-1,capk:'snow|0.9'})}
 const top=H*Math.sin(Math.PI/2*.92);box(B,'dark',.16,.08,.16,0,top,0)};
part('ig_dome2','雪の丸屋根(2マス)','主の部屋。塊を内へ傾け螺旋に積む(径4m・高さ2.5m)','イグルー',iglDome(2));
part('ig_dome1','雪の丸屋根(1マス)','物置・小部屋(径2m・高さ1.5m)','イグルー',iglDome(1));
part('ig_tunnel','雪のトンネル(1マス)','入口。床より低くして冷気をためる(長さ2m)','イグルー',B=>{// 横倒しの半円の筒(表と裏)
 const n=5,R=.8;for(let i=0;i<n;i++){const t0=Math.PI*i/n,t1=Math.PI*(i+1)/n,P=(t,z)=>[R*Math.cos(t),R*Math.sin(t)-.3,z];
  const k=i%2?'snow':'snow|0.94';B.two(k,P(t0,-1),P(t1,-1),P(t1,1));B.two(k,P(t0,-1),P(t1,1),P(t0,1))}
 plate(B,'dark',archPts(1.0,.95),[0,-.3,1.02],X,Y)});
part('ig_link','つなぎのトンネル(半マス)','部屋どうしをつなぐ(長さ1m)','イグルー',B=>{const n=4,R=.7;for(let i=0;i<n;i++){const t0=Math.PI*i/n,t1=Math.PI*(i+1)/n,P=(t,z)=>[R*Math.cos(t),R*Math.sin(t),z];
 B.two('snow|0.96',P(t0,-.5),P(t1,-.5),P(t1,.5));B.two('snow|0.96',P(t0,-.5),P(t1,.5),P(t0,.5))}});
part('ig_window','氷の窓','入口の上の明かり取り(真水の氷の板)','イグルー',B=>{obox(B,'ice',[0,0,0],[.36,0,0],[0,.26,-.08],[0,.04,.06],'')});
part('ig_bank','雪の土手','主の部屋のまわりに寄せた雪','イグルー',B=>ring(B,'snow|0.9',2.7,2.05,0,.3,12,{}));

// ---- 2) モンゴルのゲル(arch_db a55) ----
// 構法: 伸び縮みする格子の壁(ハナ)を何枚か輪にし、戸の枠をはさむ・壁の上を張りの帯で締める・まっすぐな屋根の棒(オニ)を
//       頂の輪(トーノ)へ放射状にかけ、輪は2本の柱(バガナ)で支える・フェルトを重ね、白い覆いと綱で押さえる。夏は裾を巻き上げる。
const GER={3:{k:5},4:{k:6}};const Hw=1.5,HC=2.6,HEM=.38,DOOR=.36;// DOOR=戸の枠が占める角度の半分(ラジアン)
const gerArc=n=>{const k=GER[n].k;return (TAU-2*DOOR)/k};
part('ge_khana3','格子の壁ハナ(径3マス用)','壁の1枚。格子・巻き上げた裾・フェルト・張りの帯3本','ゲル',B=>khana(B,3));
part('ge_khana4','格子の壁ハナ(径4マス用)','同上(径8mのゲル)','ゲル',B=>khana(B,4));
function khana(B,n){const R=n*C/2,da=gerArc(n),a0=-da/2,a1=da/2,seg=3;
 ring(B,'felt',R+.04,R+.04,HEM,Hw,seg,{a0,a1});ring(B,'felt|0.9',R+.1,R+.1,HEM-.08,HEM+.08,seg,{a0,a1});
 [.62,.98,1.32].forEach(y=>ring(B,'rope',R+.07,R+.07,y-.025,y+.025,seg,{a0,a1}));
 const m=7;for(let i=0;i<m;i++){const t=a0+da*(i+.5)/m,t2=t+da/m*.9,P=(a,y)=>[R*Math.cos(a),y,R*Math.sin(a)];// 裾から見える格子(斜めに交差)
  rod(B,'timber|1.6',P(t,.05),P(t2,HEM-.05),.035,.03,'');rod(B,'timber|1.6',P(t2,.05),P(t,HEM-.05),.035,.03,'')}}
for(const n of[3,4]){const R=n*C/2;
 part('ge_door'+n,'戸の枠と彩色の戸(径'+n+'マス用)','南(表)に1つ。枠・2枚の戸・敷居・上のフェルト','ゲル',B=>{const z=R+.04;
  box(B,'paint_orange',1.0,1.35,.12,0,.12,z,0,'');box(B,'paint_red',.7,1.1,.04,0,.2,z+.07,0,'');[.45,.95].forEach(y=>box(B,'brass',.5,.07,.02,0,y,z+.1,0,''));box(B,'timber',1.1,.08,.3,0,0,z+.1);box(B,'felt|0.9',1.0,.22,.2,0,1.47,z,0,'')});
 part('ge_roof'+n,'屋根の覆いと頂の輪(径'+n+'マス用)','フェルトの低い円すい・軒の垂れ・頂の輪と放射の棒・押さえの綱4本','ゲル',B=>{const rc=.75;
  ring(B,'felt',R+.2,rc+.12,Hw,HC,16,{});ring(B,'felt|0.9',R+.22,R+.22,Hw-.12,Hw+.06,16,{});
  ring(B,'timber|1.3',rc+.1,rc+.1,HC-.05,HC+.08,10,{cap:false});for(let i=0;i<4;i++){const t=Math.PI*i/4;rod(B,'timber|1.3',[Math.cos(t)*rc,HC+.06,Math.sin(t)*rc],[-Math.cos(t)*rc,HC+.06,-Math.sin(t)*rc],.05,.04)}
  obox(B,'felt|0.9',[0,HC+.16,-.45],[.65,0,0],[0,.03,0],[0,.12,.5],'');// 頂の輪の覆い(半分めくる)
  for(let i=0;i<4;i++){const t=Math.PI/4+Math.PI/2*i;rod(B,'rope',[Math.cos(t)*(rc+.15),HC+.03,Math.sin(t)*(rc+.15)],[Math.cos(t)*(R+.24),Hw+.02,Math.sin(t)*(R+.24)],.05,.03,'b')}});
 part('ge_floor'+n,'床の台(径'+n+'マス用)','板の床。ゲルを置く低い台','ゲル',B=>ring(B,'plank',R+.15,R+.1,0,.12,14,{cap:true}));}

// ---- 3) アイスランドの芝の家・板の妻の型 burstabær(arch_db a81) ----
// 構法: 平たい石の土台の上に木の骨組みを立て、芝を切った塊を積んで重さを受ける・塊は横に長い帯の段と、斜めに並べる矢筈の段を交互に・
//       屋根は木の上に芝をのせる・18世紀後半から、表に板張りの妻(ガフル)を並べる型が広まった・外に見える木は戸口と妻だけ。
// 格子: 妻1つ=2マス(4m)、奥行き=マス、芝の壁は厚さ1m で外の面を格子の線にそろえる。
const TW1=1.0;
part('tf_wall','芝の壁(1マス)','横と裏の壁。石の土台・帯の段と矢筈の段を交互に積む(長さ2m・厚さ1m)','芝の家',B=>{
 box(B,'rubble',C,PL,TW1,0,0,0,0,'b');let y=PL,i=0;const seq=[[.32,0],[.34,1],[.18,0],[.34,1],[.18,0],[.36,1],[.2,0]];
 for(const [h,herr] of seq){if(!herr)box(B,i%4?'earth':'earth|0.88',C,h,TW1,0,y,0,0,'bk');
  else{const m=4,a=(i>>1)%2?.6:-.6;for(let j=0;j<m;j++){const c=[-C/2+C*(j+.5)/m,y+h/2,TW1/2-.25],ux=[Math.cos(a)*C/m/2*1.05,Math.sin(a)*C/m/2*1.05,0],uy=[-Math.sin(a)*h/2*.85,Math.cos(a)*h/2*.85,0];
   obox(B,j%2?'earth|0.93':'earth|0.82',c,ux,uy,[0,0,.25],'k')}box(B,'earth|0.75',C,h,TW1-.5,0,y,-.25,0,'bftk')}y+=h;i++}
 box(B,'grass',C,.12,TW1+.1,0,y,0,0,'b')});
part('tf_corner','芝の壁の角','壁の外の角(1m角)','芝の家',B=>{box(B,'rubble',TW1,PL,TW1,0,0,0);box(B,'earth|0.9',TW1,FL-PL,TW1,0,PL,0);box(B,'grass',TW1+.1,.12,TW1+.1,0,FL,0)});
const gRise=2.1;
part('tf_roof','芝の屋根(妻2マス×奥1マス)','木の上に芝をのせた切妻の一間。棟の芝・草','芝の家',B=>{const a=C+.1,y0=FL,d=C/2,s=Math.atan2(gRise,C),th=.3;
 [-1,1].forEach(sd=>{const c=[sd*a/2,y0+gRise*(1-a/(2*C))+th/2,0];// 斜めの芝の板
  obox(B,'grass',c,[sd*a/2,-gRise/2*(a/C),0],nrm([sd*Math.sin(s),Math.cos(s),0]).map(x=>x*th/2),[0,0,d],'')});box(B,'earth|0.85',.3,.25,C,0,y0+gRise-.15,0,0,'')});
const gable=(kind)=>B=>{const W=2*C,z=0,top=FL+gRise*.95;
 plate(B,'paint_red',[[-W/2,PL],[W/2,PL],[W/2,FL],[0,top],[-W/2,FL]],[0,0,z],X,Y);
 for(let i=0;i<5;i++){const x=-W/2+.4+i*(W-.8)/4,h=FL+gRise*(1-Math.abs(x)/(W/2))-PL-.25;box(B,'paint_red|0.7',.06,h,.04,x,PL+.05,z+.03,0,'b')}
 rod(B,'paint_white',[-W/2-.15,FL-.1,z+.06],[0,top+.08,z+.06],.2,.06);rod(B,'paint_white',[W/2+.15,FL-.1,z+.06],[0,top+.08,z+.06],.2,.06);
 const win=x=>{box(B,'paint_white',.72,.72,.06,x,FL+.15,z+.04,0,'');box(B,'glass',.56,.56,.04,x,FL+.23,z+.07,0,'')};
 if(kind==='w'){win(0);win(-1.1+0.0);}
 if(kind==='d'){win(.9);box(B,'door_wood',.85,1.5,.07,-.7,PL,z+.04,0,'');box(B,'paint_white',.97,.09,.08,-.7,PL+1.5,z+.06,0,'')}
 if(kind==='r'){win(0);const P=[];for(let i=0;i<10;i++){const a=TAU*i/10;P.push([.6*Math.cos(a),.6*Math.sin(a)])}plate(B,'door_wood|0.8',P,[0,1.0,z+.05],X,Y);box(B,'brass',.12,.12,.04,.25,.95,z+.08,0,'')}};
part('tf_gable_w','板の妻・窓(2マス)','表の妻。赤い縦板・白い破風板・窓','芝の家',gable('w'));
part('tf_gable_d','板の妻・戸(2マス)','表の妻。戸口(外に見える数少ない木)','芝の家',gable('d'));
part('tf_gable_r','板の妻・丸い戸(2マス)','表の妻。異世界らしさの丸い戸','芝の家',gable('r'));

// ---- 4) プーリアのトゥルッリ(arch_db a82) ----
// 構法: 岩盤に直に、モルタルを使わない石積みの厚い壁(0.8〜2.7m・高さ1.6〜2m・外へ3〜5%の勾配)を積み、石灰で白く塗る・
//       屋根は2枚の皮: 内は石灰岩の迫り石を持ち送りで円すいに積み要石で閉じ、外は外へ少し傾けた石灰岩の板(キアンカレッレ)で雨を切る・
//       頂に砂岩の飾り石(円盤・球・円すいなど。石工の印)・円すいに白い印・3〜5室をまとめる時は四角い間取り。暖炉と高い煙突。
// 格子: 1室=2×2マス(4m角)。異世界らしさ=主の円すいだけ段ごとに中心をずらし、巻き貝のようにねじる。
const TRH=2.0;
part('tr_room','白い石積みの室(2×2マス)','1室の厚い壁。外へ少し勾配・上の縁','トゥルッリ',B=>{const h=C;// 半分の幅
 ring(B,'plaster',h*Math.SQRT2*1.0,h*Math.SQRT2*.965,0,TRH,4,{ph:Math.PI/4,cap:true,capk:'plaster|0.92'});ring(B,'plaster|0.95',h*Math.SQRT2*.98,h*Math.SQRT2*.98,TRH,TRH+.15,4,{ph:Math.PI/4,cap:true})});
const cone=(H,tw)=>B=>{const R=C*.98,rows=H>3.5?10:8,y0=TRH+.15;
 for(let i=0;i<rows;i++){const f0=i/rows,f1=(i+1)/rows,r0=R*(1-f0*.9)+.06,r1=R*(1-f1*.9),ox0=Math.cos(i*.6)*tw*f0,oz0=Math.sin(i*.6)*tw*f0,ox1=Math.cos((i+1)*.6)*tw*f1,oz1=Math.sin((i+1)*.6)*tw*f1;
  ring(B,'slate',r0,r1,y0+H*f0,y0+H*f1,12,{cx:ox0,cz:oz0,ox:ox1-ox0,oz:oz1-oz0,ph:i*.26,ks:['slate','slate|0.88','slate|0.95'],cap:i===rows-1})}};
part('tr_cone','石の板の円すい(2×2マス)','屋根。石灰岩の板を持ち送りで積む(高さ3.4m)','トゥルッリ',cone(3.4,0));
part('tr_cone_tw','ねじれた石の板の円すい(2×2マス)','主の部屋の屋根(高さ4.2m)。段ごとに中心をずらし巻き貝のように','トゥルッリ',cone(4.2,.5));
const PIN={disk:B=>{ring(B,'sandstone',.22,.28,0,.28,8,{cap:true});ring(B,'sandstone',.1,.1,.28,.5,6,{cap:true});ring(B,'sandstone',.3,.3,.5,.58,8,{cap:true})},
 ball:B=>{ring(B,'sandstone',.22,.28,0,.28,8,{cap:true});ring(B,'sandstone',.1,.2,.28,.46,8,{});ring(B,'sandstone',.2,.1,.46,.64,8,{cap:true})},
 cone:B=>{ring(B,'sandstone',.22,.28,0,.28,8,{cap:true});ring(B,'sandstone',.18,.02,.28,.75,8,{})}};
for(const k in PIN)part('tr_pin_'+k,'頂の飾り石('+({disk:'円盤',ball:'球',cone:'円すい'})[k]+')','円すいの頂。砂岩を石工が刻む(石工の印)','トゥルッリ',PIN[k]);
part('tr_door','戸口(アーチ)','主の室の表','トゥルッリ',B=>{plate(B,'dark',archPts(.95,1.95),[0,0,0],X,Y);box(B,'stone_cut',1.15,.14,.4,0,0,.2)});
part('tr_win','小さな窓','室の表・横','トゥルッリ',B=>{box(B,'dark',.4,.5,.05,0,0,0,0,'')});
part('tr_chim','煙突','暖炉の煙を出す高い煙突(室の屋根の脇)','トゥルッリ',B=>{box(B,'plaster',.55,1.6,.55,0,0,0);box(B,'slate|0.85',.68,.12,.68,0,1.6,0,0,'')});
part('tr_sym','白い印(星)','円すいの表に石灰で描く印','トゥルッリ',B=>{const P=[];for(let i=0;i<10;i++){const a=Math.PI/2+TAU*i/10,r=i%2?.12:.3;P.push([r*Math.cos(a),r*Math.sin(a)])}plate(B,'paint_white',P,[0,0,0],X,Y)});

// ---- 5) マレーの杭上の家(arch_db a83) ----
// 構法: 石の礎の上に柱(杭)を立てて床を上げる(獣・洪水・通風)・柱の間は家の母の両腕を広げた幅という言い伝え(≒1マス2m)・
//       母屋(ルマ・イブ)と一段低い縁側(スランビ)・はしご段で縁側へ・台所(ルマ・ダプール)は火事を避けて別棟・
//       壁は板と竹の網代・床まで届く窓と格子の手すり・急な切妻のヤシの葉葺き・妻に通気の格子・棟の端の破風板を X に交差させる。
const MF=FL,SF=FL-.4,MWH=2.4,RISE=3.0;
part('ml_post','礎と柱(母屋)','格子の交点ごと。石の礎と柱(床の高さ2.6m)','マレーの家',B=>{box(B,'stone_cut',.32,.3,.32,0,0,0);box(B,'timber',.18,MF-.3,.18,0,.3,0,0,'b')});
part('ml_post_s','礎と柱(縁側)','縁側の格子の交点(床の高さ2.2m)','マレーの家',B=>{box(B,'stone_cut',.32,.3,.32,0,0,0);box(B,'timber',.18,SF-.3,.18,0,.3,0,0,'b')});
part('ml_floor','床の一間(1マス)','床板と根太(2m角)','マレーの家',B=>box(B,'plank',C,.2,C,0,-.2,0,0,''));
part('ml_wall','壁(1マス)','下は縦板、上の帯は竹の網代','マレーの家',B=>{box(B,'plank',C,1.5,.06,0,0,0,0,'b');box(B,'weave',C,MWH-1.5,.05,0,1.5,0,0,'b');[-1,1].forEach(s=>box(B,'timber',.08,MWH,.09,s*(C/2-.04),0,.01,0,'b'));box(B,'timber',C,.08,.09,0,1.5,.01,0,'b')});
part('ml_winwall','壁+床まで届く窓(1マス)','表の壁。窓・よろい戸2枚・格子の手すり','マレーの家',B=>{box(B,'plank',C,MWH,.06,0,0,-.02,0,'b');box(B,'dark',.9,1.75,.04,0,.1,.03,0,'');
 for(let i=0;i<5;i++)box(B,'timber',.05,.5,.05,-.36+i*.18,.1,.07,0,'');box(B,'timber',.95,.06,.06,0,.6,.07,0,'');[-1,1].forEach(s=>box(B,'plank|0.85',.42,1.75,.04,s*.68,.1,.08,0,''))});
part('ml_rail','縁側の手すり(1マス)','縁側の縁。手すり子と笠木','マレーの家',B=>{for(let i=0;i<4;i++)box(B,'timber',.06,.8,.06,-C/2+.25+i*(C-.5)/3,0,0,0,'b');box(B,'timber',C,.08,.08,0,.8,0,0,'')});
part('ml_roof','ヤシの葉葺きの屋根(幅3マス×奥1マス)','母屋の急な切妻の一間。2段に重ねた葉葺き','マレーの家',B=>{const a=3*C/2+.8,d=C/2;
 for(let t=0;t<2;t++){const f0=t/2,f1=(t+1)/2+.06;[-1,1].forEach(s=>{const p=(f,z)=>[s*a*(1-f),MWH+RISE*f,z];B.two('thatch',p(f0,-d),p(f1,-d),p(f1,d));B.two('thatch',p(f0,-d),p(f1,d),p(f0,d))})}
 box(B,'timber',.2,.2,C,0,MWH+RISE-.08,0,0,'')});
part('ml_gable','妻の通気格子と X の破風板','母屋の妻。板・通気の格子・棟の端で交差する破風板','マレーの家',B=>{const W=3*C,a=W/2+.8;
 plate(B,'plank',[[-W/2,MWH],[W/2,MWH],[0,MWH+RISE*.92]],[0,0,0],X,Y);for(let i=0;i<7;i++){const x=-.9+i*.3;box(B,'timber',.05,1.0-Math.abs(x)*.5,.05,x,MWH+RISE*.35,.04,0,'')}
 [-1,1].forEach(s=>{rod(B,'timber',[s*a,MWH-.05,.15],[-s*.45,MWH+RISE+.45,.15],.2,.06)})});
part('ml_sroof','縁側の低い屋根(幅3マス×奥1マス)','縁側の片流れのヤシの葉葺き','マレーの家',B=>{const a=3*C/2+.5,d=C/2,y0=SF+1.7;[-1,1].forEach(s=>{const p=(x,y,z)=>[x,y,z];B.two('thatch',p(s*a,y0,d+.4),p(0,y0+.9,d+.4),p(0,y0+.9,-d));B.two('thatch',p(s*a,y0,d+.4),p(0,y0+.9,-d),p(s*a,y0,-d))})});
part('ml_stair','はしご段','地面から縁側へ(+Z へ下る)','マレーの家',B=>{const s0=[0,0,1.6],s1=[0,SF,0];[-.45,.45].forEach(o=>rod(B,'timber',add(s0,[o,0,0]),add(s1,[o,0,0]),.09,.09,''));for(let i=1;i<7;i++){const t=i/7;box(B,'plank',.85,.06,.24,0,SF*t-.03,1.6*(1-t),0,'')}});

// ==================== 組む決まり(段2) ====================
// 戻り値: [{key,x,y,z,ry}] (家の原点からの置き場所)と size{w,d,h}。r=0〜1 の乱数の関数(同じ種なら同じ家)。
const RULES={};
// 1) イグルー: 主の丸屋根(2マス)を真ん中に・表に入口のトンネル1〜2マス(床より低い)・小さな丸屋根0〜2(左右の後ろ1マス)をつなぎのトンネルで・入口の上に氷の窓・まわりに雪の土手
RULES.f_ice=r=>{const L=[{key:'ig_dome2',x:0,y:0,z:0},{key:'ig_bank',x:0,y:0,z:0},{key:'ig_window',x:0,y:1.75,z:1.95}];const nt=r()<.5?1:2;
 for(let i=0;i<nt;i++)L.push({key:'ig_tunnel',x:0,y:0,z:C+C/2+i*C-.3});const side=[0,1,1,2][Math.floor(r()*4)];
 const S=[[-3,-1],[3,-1]];for(let i=0;i<side;i++){const [x,z]=S[side===1?(r()<.5?0:1):i];L.push({key:'ig_dome1',x,y:0,z});L.push({key:'ig_link',x:Math.sign(x)*1.85,y:0,z:z*.6,ry:Math.sign(x)*Math.PI/2+Math.sign(x)*.35})}
 return{L,size:{w:side?8:4,d:4+nt*C,h:2.6}}};
// 2) ゲル: 径3マスか4マス・ハナの枚数は径で決まる(3マス=5枚・4マス=6枚)・戸は必ず南(表)・床・屋根
RULES.f_yurt=r=>{const n=r()<.6?3:4,k=GER[n].k,da=gerArc(n),L=[{key:'ge_floor'+n,x:0,y:0,z:0},{key:'ge_roof'+n,x:0,y:0,z:0},{key:'ge_door'+n,x:0,y:0,z:0}];
 for(let i=0;i<k;i++){const t=Math.PI/2+DOOR+da*(i+.5);L.push({key:'ge_khana'+n,x:0,y:0,z:0,ry:-t})}return{L,size:{w:n*C+.5,d:n*C+.5,h:HC+.3}}};
// 3) 芝の家: 表に板の妻を2〜4(1つ=2マス)・奥行き3〜4マス・横と裏は芝の壁(厚さ1m)・妻ごとに芝の屋根を奥へ並べる・
//    戸は真ん中の妻(偶数なら左寄り)。異世界らしさとして、戸の妻の半分を丸い戸にする。
RULES.f_burrow=r=>{const nb=2+Math.floor(r()*3),nd=3+(r()<.5?1:0),W=nb*2*C+2*TW1,D=nd*C,L=[];const zf=D/2,zb=-D/2;
 for(let i=0;i<nd;i++){const z=zf-C/2-i*C;[-1,1].forEach(s=>L.push({key:'tf_wall',x:s*(W/2-TW1/2),y:0,z,ry:s*Math.PI/2}))}
 for(let i=0;i<nb*2;i++)L.push({key:'tf_wall',x:-nb*C+C/2+i*C,y:0,z:zb+TW1/2,ry:Math.PI});[-1,1].forEach(s=>L.push({key:'tf_corner',x:s*(W/2-TW1/2),y:0,z:zb+TW1/2}));
 const di=Math.floor((nb-1)/2),round=r()<.5;
 for(let g=0;g<nb;g++){const x=-nb*C+C+g*2*C;L.push({key:g===di?(round?'tf_gable_r':'tf_gable_d'):'tf_gable_w',x,y:0,z:zf});for(let i=0;i<nd;i++)L.push({key:'tf_roof',x,y:0,z:zf-C/2-i*C+(i===0?.3:0)})}
 return{L,size:{w:W,d:D,h:FL+gRise+.3}}};
// 4) トゥルッリ: 室(2×2マス)を2〜4、主の室を真ん中に横・後ろへつなぐ・主の室にねじれた高い円すい・頂に飾り石(室ごとに型を選ぶ)・
//    主の表に戸口と印・ほかの室の表に窓・煙突は横の室の脇
RULES.f_shell=r=>{const n=2+Math.floor(r()*3),pos=[[0,0],[-2*C,0],[2*C,0],[0,-2*C]].slice(0,n),L=[],pins=['disk','ball','cone'];
 pos.forEach(([x,z],i)=>{L.push({key:'tr_room',x,y:0,z});L.push({key:i?'tr_cone':'tr_cone_tw',x,y:0,z});
  const H=i?3.4:4.2,tw=i?0:.5,rows=i?8:10,tx=x+Math.cos(rows*.6)*tw,tz=z+Math.sin(rows*.6)*tw;L.push({key:'tr_pin_'+pins[Math.floor(r()*3)],x:tx,y:TRH+.15+H,z:tz});
  if(i&&z===0)L.push({key:'tr_win',x,y:1.1,z:C+.02});});
 L.push({key:'tr_door',x:0,y:0,z:C+.03});L.push({key:'tr_win',x:1.1,y:1.2,z:C+.03});
 const sp=[...Array(n).keys()].slice(1);const ci=sp.length?sp[Math.floor(r()*sp.length)]:0;L.push({key:'tr_chim',x:pos[ci][0]+(pos[ci][0]>=0?1.2:-1.2),y:TRH,z:pos[ci][1]-1.2});
 L.push({key:'tr_sym',x:0,y:TRH+1.3,z:1.55,rx:-.45});
 const xs=pos.map(p=>p[0]),zs=pos.map(p=>p[1]);return{L,size:{w:Math.max(...xs)-Math.min(...xs)+2*C,d:Math.max(...zs)-Math.min(...zs)+2*C+.6,h:TRH+4.6}}};
// 5) マレーの家: 母屋 幅3マス×奥3〜4マス・表に縁側(奥1〜2マス・床は0.4m低い)・柱は格子の交点ごと・母屋の表は床まで届く窓、横は窓と壁を交互、裏は壁・
//    縁側の三方に手すり・はしご段は表の真ん中・屋根は奥1マスごとの切妻の一間を並べ、前後に妻・半分の家は裏に台所の別棟(2×2マス)と渡り廊下
RULES.f_stilt=r=>{const nd=3+(r()<.5?1:0),ns=1+(r()<.4?1:0),W=3,L=[];const z0=nd*C/2;// 母屋は z: -z0..z0、縁側は z0..z0+ns*C
 const posts=(x0,x1,za,zb,key)=>{for(let i=x0;i<=x1;i++)for(let j=0;j<=Math.round((zb-za)/C);j++)L.push({key,x:i*C,y:0,z:za+j*C})};
 posts(-1.5,1.5,-z0,z0,'ml_post');for(let i=0;i<=3;i++)for(let j=1;j<=ns;j++)L.push({key:'ml_post_s',x:(i-1.5)*C,y:0,z:z0+j*C});
 for(let i=0;i<W;i++){for(let j=0;j<nd;j++)L.push({key:'ml_floor',x:(i-1)*C,y:MF,z:-z0+C/2+j*C});for(let j=0;j<ns;j++)L.push({key:'ml_floor',x:(i-1)*C,y:SF,z:z0+C/2+j*C})}
 for(let i=0;i<W;i++){L.push({key:'ml_winwall',x:(i-1)*C,y:MF,z:z0});L.push({key:'ml_wall',x:(i-1)*C,y:MF,z:-z0,ry:Math.PI})}
 for(let j=0;j<nd;j++)[-1,1].forEach(s=>L.push({key:j%2?'ml_wall':'ml_winwall',x:s*W*C/2,y:MF,z:-z0+C/2+j*C,ry:s*Math.PI/2}));
 const ze=z0+ns*C;for(let i=0;i<W;i++)if(i!==1)L.push({key:'ml_rail',x:(i-1)*C,y:SF,z:ze});for(let j=0;j<ns;j++)[-1,1].forEach(s=>L.push({key:'ml_rail',x:s*W*C/2,y:SF,z:z0+C/2+j*C,ry:s*Math.PI/2}));
 L.push({key:'ml_stair',x:0,y:0,z:ze});
 for(let j=0;j<nd;j++)L.push({key:'ml_roof',x:0,y:MF,z:-z0+C/2+j*C+(j===nd-1?.35:0)+(j===0?-.35:0)});L.push({key:'ml_gable',x:0,y:MF,z:z0+.35});L.push({key:'ml_gable',x:0,y:MF,z:-z0-.35,ry:Math.PI});/* 12-14 妻が屋根の端から0.15m離れて浮いていた */
 for(let j=0;j<ns;j++)L.push({key:'ml_sroof',x:0,y:0,z:z0+C/2+j*C});
 let dback=0;if(r()<.5){// 台所の別棟(2×2マス)と渡り廊下(1マス)。台所は火事を避けて離す
  const zk=-z0-C-2*C/2;L.push({key:'ml_floor',x:0,y:SF,z:-z0-C/2});for(const x of[-C/2,C/2])L.push({key:'ml_post_s',x,y:0,z:-z0-C});
  for(let i=0;i<=2;i++)for(let j=0;j<=2;j++)L.push({key:'ml_post_s',x:(i-1)*C,y:0,z:-z0-C-j*C});
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)L.push({key:'ml_floor',x:(i-.5)*C,y:SF,z:-z0-C-C/2-j*C});
  [-1,1].forEach(s=>{L.push({key:'ml_wall',x:s*C,y:SF,z:zk+C/2,ry:s*Math.PI/2});L.push({key:'ml_wall',x:s*C,y:SF,z:zk-C/2,ry:s*Math.PI/2});L.push({key:'ml_wall',x:s*C/2,y:SF,z:zk-C,ry:Math.PI})});
  L.push({key:'ml_kroof',x:0,y:SF,z:zk});dback=3*C}
 return{L,size:{w:W*C+1.6,d:nd*C+ns*C+1.6+dback+1.6,h:MF+MWH+RISE+.5},cz:(ns*C+1.6-dback)/2}};
part('ml_kroof','台所の屋根(2×2マス)','台所の別棟の切妻(ヤシの葉葺き)と妻','マレーの家',B=>{const a=C+.6,d=C+.4,y0=MWH,ri=2.2;[-1,1].forEach(s=>{B.two('thatch|0.92',[s*a,y0,-d],[0,y0+ri,-d],[0,y0+ri,d]);B.two('thatch|0.92',[s*a,y0,-d],[0,y0+ri,d],[s*a,y0,d])});
 [-1,1].forEach(s=>plate(B,'plank',[[-C,y0],[C,y0],[0,y0+ri*.9]],[0,0,s*C],X,Y))});

// ==================== 部品の表(KITDEF)へ足す・丸ごとの行を「決まりで組んだ1軒」に置き換える ====================
const BAG={};
export function partBag(key){if(BAG[key])return BAG[key];const p=PARTS[key];if(!p)throw new Error('部品が無い: '+key);const B=new Bag;p.fn(B);return BAG[key]=B}
function emit(b,B){for(const k in B.g)b.raw(B.g[k],colorOf(k))}
// 組んだ1軒を1つの形にまとめる(街のページなど、1軒を1つの部品として読む所のため)
function mergeHouse(list){const B=new Bag;for(const it of list){const P=partBag(it.key);for(const k in P.g){const a=P.g[k],o=B.g[k]||(B.g[k]=[]);
 for(let i=0;i<a.length;i+=3){let p=[a[i],a[i+1],a[i+2]];if(it.rx){const c=Math.cos(it.rx),s=Math.sin(it.rx);p=[p[0],p[1]*c-p[2]*s,p[1]*s+p[2]*c]}p=rotY(p,it.ry||0);o.push(p[0]+it.x,p[1]+it.y,p[2]+it.z)}}}return B}
export const RULE_IDS=[];
// 同じ種なら同じ家。seed=1 が部品の表の代表の1軒
export function assemble(id,seed=1){let s=(seed*2654435761+id.length*97)>>>0;const r=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};/* mulberry32 */r();r();const o=RULES[id](r);
 if(o.cz)o.L.forEach(it=>it.z-=o.cz);return o}
const NAMES={f_ice:['氷の館','雪の村(手本=イヌイットのイグルー。部品7種を決まりで組む: 主の丸屋根・小さな丸屋根0〜2・床より低い入口のトンネル1〜2マス・つなぎのトンネル・氷の窓・雪の土手)'],
 f_yurt:['天幕の家','草原の村(手本=モンゴルのゲル。部品を決まりで組む: 径3マスか4マス・格子の壁ハナ5〜6枚・南の戸・屋根と頂の輪・床の台)'],
 f_burrow:['土に埋もれた家','丘の村(手本=アイスランドの芝の家 burstabær。部品を決まりで組む: 板の妻2〜4・奥行き3〜4マス・芝の壁と角・芝の屋根の一間。戸の妻は半分の家で丸い戸)'],
 f_shell:['巻き貝の家','乾いた丘の村(手本=プーリアのトゥルッリ。部品を決まりで組む: 白い石積みの室2〜4・石の板の円すい(主はねじれ)・飾り石3型・戸口・窓・煙突・白い印)'],
 f_stilt:['水上の高床の家','湖と川の村(手本=マレーの杭上の家。部品を決まりで組む: 母屋3×3〜4マス・縁側1〜2マス・格子の交点ごとの柱・窓と網代の壁・葉葺きの屋根の一間・X の破風板・半分の家に台所の別棟)']};
export const KIT1={};// 代表の1軒(seed=1)の大きさ
// 部品化した家を1軒足す(組む決まり・名前・役割)。第2回以降(fantasy_kit2.js ほか)もこれで足す
// 12-16(仕様 0-11 建物のクラス「見た時だけ組む」): 足す時には組まない。代表の1軒・部品の形・大きさは、使われた時に初めて組む(読み込みを軽くするため)
const ONE={};const one=id=>ONE[id]||(ONE[id]=assemble(id,1));
export function addHouse(id,name,role,rule){if(rule)RULES[id]=rule;NAMES[id]=[name,role];if(!RULE_IDS.includes(id))RULE_IDS.push(id);delete ONE[id];const row=[id,name,role,b=>emit(b,mergeHouse(one(id).L)),'fant'];
 const i=KITDEF.findIndex(k=>k[0]===id);if(i>=0)KITDEF[i]=row;else KITDEF.push(row);Object.defineProperty(KIT1,id,{get:()=>one(id).size,enumerable:true,configurable:true})}
for(const id in NAMES)addHouse(id,NAMES[id][0],NAMES[id][1]);
export const PARTS1=PARTS,HOUSE_NAMES=NAMES;
// 第2回以降が使う形の道具
export {Bag,obox,box,rod,ring,plate,archPts,X,Y,part,add,nrm};
// 1軒の三角形の数(部品の表の代表)。報告と台帳のため
export function triCount(id,seed=1){const o=assemble(id,seed);return o.L.reduce((a,it)=>a+partBag(it.key).tris(),0)}
