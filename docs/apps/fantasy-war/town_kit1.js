// 街の家を「本物の構法 → 段1の部品 → 組む決まり」で部品化する第1回(12-13・5種)。
// 手本: 韓屋 / ラージャスターンのハヴェリ / ロシアの丸太イズバ / キクラデスの白い家 / チベットの家。
// 前の丸ごとの版は town_parts.js の ROWS に残してある(消さない)。このファイルは house_grammar.html と
// castle_town.html が town_parts.js の後で読み、KITDEF の同じ id の行を「決まりで組んだ1軒」に置き換える。
// 原点=地面の真ん中・表(入口)=+Z・単位m・格子1マス2m・階高2.6m・材料キーで塗る。
// 12-14 監査: ケマルの帯の絵 castle_kemaru.jpg はあるのに材料キーが無かったので、ここで足して
//   tb_kemaru に当てた(共通の表 parts_common.js への移行は統合の担当へ依頼)。青い塗装は
//   paint_blue キーが共通の表に増えていたので、ギリシャの戸・よろい戸・丸屋根を slate_blue から替えた。
import {box,rod,ring,plate,archPts,X,Y,part,addHouse} from './fantasy_kit1.js';
import {GRID,MATERIALS} from './parts_common.js';
if(!MATERIALS.kemaru)MATERIALS.kemaru={n:'ケマルの帯(赤茶に白い点)',tex:'kemaru',col:0x6e2f28,tile:2.0};
const C=GRID.cell,FL=GRID.floor,PL=GRID.plinth;
// 台形の箱(下 w×d・上 w2×d2・高さ h、y は底)。勾配のある壁用
function frustum(B,k,w,d,w2,d2,y,h){const P=(sx,sz,yy)=>[sx*(yy?w2:w)/2,y+yy,sz*(yy?d2:d)/2];
 const q=(a,b,c,d2_)=>{B.two(k,a,b,c);B.two(k,a,c,d2_)};
 q(P(-1,1,0),P(1,1,0),P(1,1,h),P(-1,1,h));q(P(1,-1,0),P(-1,-1,0),P(-1,-1,h),P(1,-1,h));
 q(P(1,1,0),P(1,-1,0),P(1,-1,h),P(1,1,h));q(P(-1,-1,0),P(-1,1,0),P(-1,1,h),P(-1,-1,h));
 q(P(-1,1,h),P(1,1,h),P(1,-1,h),P(-1,-1,h))}
// 反りのある寄棟屋根(軒 w×d・棟の長さ rl・高さ rise、y は軒の高さ)。面を3段に分け、軒先を少し持ち上げる
function hipRoof2(B,k,w,d,y,rise,rl){const seg=3;
 const strip=(a,b,ta,tb)=>{for(let i=0;i<seg;i++){const f0=i/seg,f1=(i+1)/seg;
  const P=(p,t,f)=>[p[0]+(t[0]-p[0])*f, y+rise*Math.pow(f,1.3)+(f===0?.1:0), p[1]+(t[1]-p[1])*f];
  const A=P(a,ta,f0),Bp=P(b,tb,f0),Cc=P(b,tb,f1),D=P(a,ta,f1);B.two(k,A,Bp,Cc);B.two(k,A,Cc,D)}};
 strip([-w/2,d/2],[w/2,d/2],[-rl/2,0],[rl/2,0]);
 strip([w/2,-d/2],[-w/2,-d/2],[rl/2,0],[-rl/2,0]);
 strip([w/2,d/2],[w/2,-d/2],[rl/2,0],[rl/2,0]);
 strip([-w/2,-d/2],[-w/2,d/2],[-rl/2,0],[-rl/2,0]);
 box(B,k,rl+.5,.22,.4,0,y+rise,0,0,'')}

// ================= 1) 韓屋(朝鮮) =================
// 構法: 石の基壇(ギダン)の上に木の柱と梁の軸組、白い土壁、オンドルの床、深い軒の反った瓦の寄棟、
//       格子の紙戸、表の板の縁側(マル)。間取りは間(カン)単位。ここは4間×3間(8×6m)を基本に、
//       決まりで3間/4間と縁側の有無を選ぶ(幅は部品を並べるのではなく、軸組の部品が間数ぶんの柱を持つ)。
const HK={w:8,d:6,y0:.8,h:2.6};
part('hk_plinth','石の基壇ギダン','家の下。石積みの台と表の石段(8.8×6.8m)','韓屋',B=>{
 box(B,'rubble',HK.w+.8,HK.y0,HK.d+.8,0,0,0);box(B,'stone_cut',HK.w+1,.12,HK.d+1,0,HK.y0-.12,0,0,'');
 for(let i=0;i<3;i++)box(B,'stone_cut',2.2,.27,.45,0,i*.27,HK.d/2+.55+(2-i)*.4)});
part('hk_frame','木の軸組と白い土壁','柱・梁・白い壁。表は柱の間を紙戸の入る開口にする','韓屋',B=>{const{w,d,y0,h}=HK;
 box(B,'plaster',w,h,d,0,y0,0);
 for(let i=0;i<=4;i++){const x=-w/2+i*w/4;box(B,'timber',.24,h,.24,x,y0,d/2+.02,0,'b');box(B,'timber',.24,h,.24,x,y0,-d/2-.02,0,'b')}
 [-1,1].forEach(s=>{for(let i=0;i<=3;i++)box(B,'timber',.24,h,.24,s*(w/2+.02),y0,-d/2+i*d/3,0,'b')});
 box(B,'timber',w+.3,.28,.3,0,y0+h-.28,d/2+.02,0,'');box(B,'timber',w+.3,.28,.3,0,y0+h-.28,-d/2-.02,0,'');
 [-1,1].forEach(s=>box(B,'timber',.3,.28,d+.3,s*(w/2+.02),y0+h-.28,0,0,''))});
part('hk_lattice','格子の紙戸(1間)','表の柱の間。木の格子と白い紙','韓屋',B=>{
 box(B,'paint_white',1.7,2.0,.05,0,0,0,0,'');
 for(let i=0;i<5;i++)box(B,'timber',.05,2.0,.06,-.68+i*.34,0,.02,0,'');
 for(let i=0;i<4;i++)box(B,'timber',1.7,.05,.06,0,.25+i*.5,.02,0,'');
 box(B,'timber',1.86,.12,.1,0,2.0,.02,0,'')});
part('hk_maru','板の縁側マル','表の板張りの縁側と細い柱','韓屋',B=>{const{w,d,y0}=HK;
 box(B,'plank',w,.14,1.1,0,y0-.14,d/2+.55,0,'');
 for(let i=0;i<=4;i++)box(B,'timber',.16,HK.h,.16,-w/2+i*w/4,y0,d/2+1.0,0,'b')});
part('hk_roof','反った瓦の寄棟','深い軒・反りのある瓦屋根と棟','韓屋',B=>{
 box(B,'timber',HK.w+.3,.14,HK.d+.3,0,HK.y0+HK.h,0,0,'b');/* 12-14 屋根が軸組から0.1m浮いていた: 軒を受ける桁の輪 */
 hipRoof2(B,'kawara',HK.w+2.2,HK.d+2.2,HK.y0+HK.h,2.2,3.6);
 [-1,1].forEach(s=>box(B,'kawara',.4,.5,.4,s*1.9,HK.y0+HK.h+2.2,0,0,''))});
part('hk_chimney','オンドルの煙突','裏の脇に立つ細い煙突','韓屋',B=>{
 box(B,'brick_grey',.45,3.4,.45,0,0,0);box(B,'stone_cut',.6,.15,.6,0,3.4,0,0,'')});

// ================= 2) ハヴェリ(ラージャスターン) =================
// 構法: 砂岩の3階建て、張り出したバルコニー(ジャローカ)を彫刻の持ち送りで支え、屋上にあずまや
//       (チャトリ)、胸壁と彫刻の帯、アーチの門。間口は決まりで3〜4マス。
const HV={w:7,d:8,fl:FL};
part('hv_body','砂岩の本体(3階)','砂岩の壁と階ごとの彫刻の帯','ハヴェリ',B=>{const{w,d,fl}=HV;
 box(B,'sandstone',w,fl*3,d,0,0,0);
 [fl,fl*2].forEach(y=>{box(B,'stone_honey',w+.25,.2,.3,0,y-.2,d/2+.05,0,'');box(B,'stone_honey',w+.25,.2,.3,0,y-.2,-d/2-.05,0,'');
  [-1,1].forEach(s=>box(B,'stone_honey',.3,.2,d+.25,s*(w/2+.05),y-.2,0,0,''))});
 box(B,'rubble',w+.3,PL,d+.3,0,0,0)});
part('hv_parapet','胸壁','屋上の縁の砂岩の胸壁','ハヴェリ',B=>{const{w,d}=HV,y=FL*3;
 box(B,'sandstone',w,.7,.3,0,y,d/2-.15);box(B,'sandstone',w,.7,.3,0,y,-d/2+.15);
 [-1,1].forEach(s=>box(B,'sandstone',.3,.7,d,s*(w/2-.15),y,0));
 box(B,'stone_honey',w+.2,.14,.45,0,y+.7,d/2-.15,0,'');box(B,'stone_honey',w+.2,.14,.45,0,y+.7,-d/2+.15,0,'');
 [-1,1].forEach(s2=>box(B,'stone_honey',.45,.14,d+.2,s2*(w/2-.15),y+.7,0,0,''))});
part('hv_jharokha','張り出しバルコニー・ジャローカ','表の2階。持ち送り・格子の窓・小さな屋根','ハヴェリ',B=>{
 [-.55,0,.55].forEach(x=>rod(B,'stone_honey',[x,-.7,-.1],[x,0,.75],.16,.16,''));
 box(B,'sandstone',1.7,.16,1.0,0,0,.45,0,'');
 box(B,'sandstone',1.7,1.7,.9,0,.16,.4);
 plate(B,'dark',archPts(.9,1.35),[0,.3,.87],X,Y);
 for(let i=0;i<4;i++)box(B,'timber',.05,1.2,.05,-.33+i*.22,.35,.9,0,'');
 hipRoof2(B,'tile_red',2.1,1.5,1.95,.55,.9)});
part('hv_chhatri','屋上のあずまや・チャトリ','屋上の四隅。柱と丸屋根','ハヴェリ',B=>{
 [-1,1].forEach(s=>[-1,1].forEach(t=>box(B,'sandstone',.16,1.3,.16,s*.65,0,t*.65,0,'b')));
 box(B,'stone_honey',1.7,.16,1.7,0,1.3,0,0,'');
 ring(B,'sandstone',.95,.12,1.46,2.3,10,{cap:true});box(B,'brass',.09,.5,.09,0,2.3,0,0,'')});
part('hv_door','アーチの門','表の入口。彫刻の枠','ハヴェリ',B=>{
 plate(B,'dark',archPts(1.4,2.5),[0,0,0],X,Y);
 plate(B,'stone_honey',archPts(1.75,2.8),[0,0,-.04],X,Y);
 box(B,'stone_cut',1.9,.18,.6,0,0,.3)});
part('hv_window','アーチ窓','表と横の窓。彫刻の枠と格子','ハヴェリ',B=>{
 plate(B,'stone_honey',archPts(.85,1.45),[0,0,-.03],X,Y);
 plate(B,'dark',archPts(.65,1.28),[0,.05,0],X,Y);
 for(let i=0;i<3;i++)box(B,'timber',.04,1.1,.04,-.2+i*.2,.12,.03,0,'')});

// ================= 3) イズバ(ロシア) =================
// 構法: 丸太を横に積み、角で組み継ぐ。窓は彫刻の枠(ナリチニキ)、急な板の切妻、煉瓦のペチカ煙突、玄関のポーチ。
const IZ={w:7,d:6,y0:.5,h:2.9};
const logWall=(B,w,h)=>{const n=8;for(let i=0;i<n;i++){const y=i*h/n;
 box(B,i%2?'timber|1.25':'timber|1.45',w,h/n-.03,.3,0,y,0,0,'bk')}};
part('iz_logfront','丸太の壁・表','横に積んだ丸太と角の組み継ぎの端','イズバ',B=>{logWall(B,IZ.w,IZ.h);
 [-1,1].forEach(s=>{for(let i=0;i<8;i++)box(B,i%2?'timber|1.1':'timber|1.35',.55,IZ.h/8-.04,.55,s*(IZ.w/2+.12),i*IZ.h/8,0,0,'')})});
part('iz_logside','丸太の壁・横と裏','横・裏の丸太壁','イズバ',B=>logWall(B,IZ.d,IZ.h));
part('iz_window','彫刻の窓枠ナリチニキ','表の窓。彫刻の眉と脇板','イズバ',B=>{
 box(B,'dark',.95,1.25,.06,0,0,0,0,'');box(B,'glass',.75,1.05,.04,0,.1,.03,0,'');
 box(B,'paint_white',1.3,.22,.12,0,1.28,.03,0,'');box(B,'paint_white',1.3,.16,.14,0,-.16,.04,0,'');
 [-1,1].forEach(s=>box(B,'paint_white',.18,1.5,.1,s*.6,-.05,.03,0,''));
 box(B,'timber',.05,1.05,.05,0,.1,.06,0,'');box(B,'timber',.75,.05,.05,0,.6,.06,0,'')});
part('iz_roof','急な板の切妻','板葺きの急な切妻と棟木・妻の板','イズバ',B=>{const{w,d,y0,h}=IZ,rise=2.6,y=y0+h;
 [-1,1].forEach(s=>{const A=[-w/2-.7,y,s*(d/2+.8)],Bp=[w/2+.7,y,s*(d/2+.8)],Cc=[w/2+.7,y+rise,0],D=[-w/2-.7,y+rise,0];
  B.two('plank|0.8',A,Bp,Cc);B.two('plank|0.8',A,Cc,D)});
 [-1,1].forEach(s=>plate(B,'timber|1.3',[[-d/2,y],[d/2,y],[0,y+rise-.1]],[s*w/2,0,0],[0,0,1],Y));
 box(B,'timber',w+1.5,.24,.34,0,y+rise,0,0,'')});
part('iz_chimney','ペチカの煉瓦煙突','屋根を貫く煉瓦の煙突','イズバ',B=>{
 box(B,'brick_red',.7,2.2,.7,0,0,0);box(B,'stone_cut',.9,.16,.9,0,2.2,0,0,'')});
part('iz_base','石の基礎','丸太壁の下の石の基礎','イズバ',B=>{
 box(B,'rubble',IZ.w+.4,IZ.y0,IZ.d+.4,0,0,0)});
part('iz_porch','玄関のポーチ','戸口の小屋根と柱・段','イズバ',B=>{
 box(B,'door_wood',1.05,2.1,.09,0,0,0,0,'');box(B,'paint_white',1.35,.18,.12,0,2.12,.03,0,'');
 [-1,1].forEach(s=>box(B,'timber',.14,2.5,.14,s*.95,0,1.0,0,'b'));
 const A=[-1.25,2.75,1.35],Bp=[1.25,2.75,1.35],Cc=[1.25,3.25,-.1],D=[-1.25,3.25,-.1];
 B.two('plank|0.8',A,Bp,Cc);B.two('plank|0.8',A,Cc,D);
 for(let i=0;i<3;i++)box(B,'plank',1.6,.16,.4,0,i*.17,1.15+(2-i)*.35)});

// ================= 4) ギリシャの家(キクラデス) =================
// 構法: 白く塗った石・土の壁、平屋根と胸壁、青い丸屋根、青い戸とよろい戸、日よけ棚(ペルゴラ)、外階段。
const GR={w:6,d:6,h:FL};
part('gr_body','白い壁の本体(1階)','白く塗った壁の箱','ギリシャの家',B=>box(B,'paint_white',GR.w,GR.h,GR.d,0,0,0));
part('gr_roof','平屋根と胸壁','屋上の床と白い胸壁','ギリシャの家',B=>{const{w,d,h}=GR;
 box(B,'plaster|0.92',w,.14,d,0,h,0,0,'');
 box(B,'paint_white',w,.5,.28,0,h,d/2-.14);box(B,'paint_white',w,.5,.28,0,h,-d/2+.14);
 [-1,1].forEach(s=>box(B,'paint_white',.28,.5,d,s*(w/2-.14),h,0))});
part('gr_dome','青い丸屋根','屋上の小さな丸屋根と白い筒','ギリシャの家',B=>{
 ring(B,'paint_white',1.15,1.15,0,.7,12,{});
 ring(B,'paint_blue',1.2,.55,.7,1.35,12,{});ring(B,'paint_blue',.55,.06,1.35,1.75,12,{cap:true});
 box(B,'brass',.07,.55,.07,0,1.75,0,0,'')});
part('gr_door','青いアーチの戸','表の入口','ギリシャの家',B=>{
 plate(B,'paint_white',archPts(1.35,2.45),[0,0,-.03],X,Y);
 plate(B,'paint_blue',archPts(1.1,2.3),[0,0,0],X,Y);
 box(B,'brass',.09,.09,.06,.35,1.05,.05,0,'')});
part('gr_window','青いよろい戸の窓','表の窓と青いよろい戸','ギリシャの家',B=>{
 box(B,'dark',.85,1.2,.06,0,0,0,0,'');
 [-1,1].forEach(s=>{box(B,'paint_blue',.42,1.24,.05,s*.68,0,.03,0,'');
  for(let i=0;i<5;i++)box(B,'paint_blue|0.8',.38,.07,.06,s*.68,.12+i*.24,.05,0,'')});
 box(B,'paint_white',1.05,.12,.14,0,-.12,.04,0,'')});
part('gr_pergola','日よけ棚ペルゴラ','屋上の棚。柱と横木','ギリシャの家',B=>{
 [[-1.4,-1],[1.4,-1],[-1.4,1],[1.4,1]].forEach(([x,z])=>box(B,'timber',.13,1.9,.13,x,0,z,0,'b'));
 for(let i=0;i<6;i++)box(B,'timber',3.3,.09,.16,0,1.9,-1.15+i*.46,0,'');
 [-1,1].forEach(s=>box(B,'timber',.14,.12,2.5,s*1.4,1.78,0,0,''))});
part('gr_stair','外階段','横の白い外階段(屋上へ)','ギリシャの家',B=>{
 for(let i=0;i<8;i++)box(B,'paint_white',.95,.33*(i+1),.5,0,0,-i*.5)});

// ================= 5) チベットの家 =================
// 構法: 階ごとに細くなる勾配の石壁、黒く縁取った台形の窓、上部の赤茶の帯(ケマル)、平屋根、屋上の旗。
const TB={w:8,d:7,fl:FL};
part('tb_floor','勾配の石壁(1階)','下の階。内へ傾く石壁','チベットの家',B=>{
 frustum(B,'rubble',TB.w,TB.d,TB.w-.5,TB.d-.5,0,TB.fl);
 box(B,'stone_cut',TB.w+.2,PL,TB.d+.2,0,0,0)});
part('tb_floor2','勾配の石壁(上の階)','上の階。さらに細くなる','チベットの家',B=>{
 frustum(B,'rubble|1.08',TB.w-.5,TB.d-.5,TB.w-1.0,TB.d-1.0,0,TB.fl)});
part('tb_kemaru','赤茶の帯ケマルと平屋根','最上部の帯と屋上の床','チベットの家',B=>{
 frustum(B,'kemaru',TB.w-.9,TB.d-.9,TB.w-1.0,TB.d-1.0,0,.62);
 box(B,'earth',TB.w-.7,.16,TB.d-.7,0,.62,0,0,'')});
part('tb_window','黒い縁の台形窓','表の窓。黒い縁と上の庇','チベットの家',B=>{
 plate(B,'dark',[[-.55,0],[.55,0],[.42,1.15],[-.42,1.15]],[0,0,0],X,Y);
 box(B,'dark|1.6',.7,.9,.04,0,.12,.03,0,'');
 box(B,'dark',1.35,.18,.16,0,1.18,.05,0,'')});
part('tb_door','戸口','表の入口。黒い縁','チベットの家',B=>{
 box(B,'door_wood',1.15,2.1,.09,0,0,0,0,'');
 box(B,'dark',1.5,.22,.16,0,2.12,.04,0,'');
 [-1,1].forEach(s=>box(B,'dark',.16,2.2,.12,s*.66,0,.03,0,''));
 box(B,'stone_cut',1.7,.16,.55,0,0,.3)});
part('tb_flags','屋上の旗','旗竿と5色の旗','チベットの家',B=>{
 box(B,'timber',.09,2.8,.09,0,0,0,0,'b');
 ['paint_blue','paint_white','paint_red','leaf','brass'].forEach((k,i)=>box(B,k,.4,.44,.03,.24,2.3-i*.5,0,0,''))});

// ================= 組む決まり =================
const RULES={
 kr_hanok:r=>{const L=[{key:'hk_plinth',x:0,y:0,z:0},{key:'hk_frame',x:0,y:0,z:0},{key:'hk_roof',x:0,y:0,z:0}];
  const maru=r()<.75;if(maru)L.push({key:'hk_maru',x:0,y:0,z:0});
  for(let i=0;i<4;i++)L.push({key:'hk_lattice',x:-3+i*2,y:HK.y0+.15,z:HK.d/2+.06});
  if(r()<.6)L.push({key:'hk_chimney',x:HK.w/2+.7,y:0,z:-HK.d/2+.6});
  return{L,size:{w:10.4,d:8.8,h:6.2}}},
 in_haveli:r=>{const L=[{key:'hv_body',x:0,y:0,z:0},{key:'hv_parapet',x:0,y:0,z:0},{key:'hv_door',x:0,y:0,z:HV.d/2+.03}];
  const nj=r()<.5?2:3;for(let i=0;i<nj;i++)L.push({key:'hv_jharokha',x:(i-(nj-1)/2)*2.3,y:FL+.1,z:HV.d/2});
  for(const x of[-2.2,0,2.2])L.push({key:'hv_window',x,y:FL*2+.5,z:HV.d/2+.03});
  for(const x of[-2.2,2.2])L.push({key:'hv_window',x,y:.7,z:HV.d/2+.03});
  const nc=2+Math.floor(r()*3);[[-2.5,-2.9],[2.5,-2.9],[-2.5,2.9],[2.5,2.9]].slice(0,nc)
   .forEach(([x,z])=>L.push({key:'hv_chhatri',x,y:FL*3+.8,z}));
  return{L,size:{w:7.4,d:9.2,h:FL*3+3.7}}},
 izba:r=>{const L=[{key:'iz_base',x:0,y:0,z:0},{key:'iz_roof',x:0,y:0,z:0},{key:'iz_porch',x:-2.3,y:IZ.y0,z:IZ.d/2+.05}];
  L.push({key:'iz_logfront',x:0,y:IZ.y0,z:IZ.d/2-.15},{key:'iz_logfront',x:0,y:IZ.y0,z:-IZ.d/2+.15,ry:Math.PI});
  [-1,1].forEach(s=>L.push({key:'iz_logside',x:s*(IZ.w/2-.15),y:IZ.y0,z:0,ry:s*Math.PI/2}));
  L.push({key:'iz_chimney',x:1.9,y:IZ.y0+IZ.h+1.2,z:0});
  for(const x of[-.2,2.1])L.push({key:'iz_window',x,y:IZ.y0+1.15,z:IZ.d/2+.06});
  if(r()<.5)L.push({key:'iz_window',x:IZ.w/2+.06,y:IZ.y0+1.15,z:0,ry:Math.PI/2});
  return{L,size:{w:8.6,d:9.0,h:7.0}}},
 greek:r=>{const fl2=r()<.45,L=[{key:'gr_body',x:0,y:0,z:0}];
  if(fl2)L.push({key:'gr_body',x:0,y:FL,z:0});
  const top=fl2?FL*2:FL;L.push({key:'gr_roof',x:0,y:top-FL,z:0});
  L.push({key:'gr_door',x:-1.6,y:0,z:GR.d/2+.03});
  L.push({key:'gr_window',x:1.4,y:1.1,z:GR.d/2+.03});
  if(fl2)L.push({key:'gr_window',x:-1.6,y:FL+.9,z:GR.d/2+.03});
  if(r()<.7)L.push({key:'gr_dome',x:-1.8,y:top+.14,z:-1.7});
  if(r()<.6)L.push({key:'gr_pergola',x:1.3,y:top+.14,z:1.2});
  if(r()<.5)L.push({key:'gr_stair',x:GR.w/2+.5,y:0,z:2.2});
  return{L,size:{w:7.6,d:6.4,h:top+2.4}}},
 tibet:r=>{const nf=2+(r()<.6?1:0),L=[{key:'tb_floor',x:0,y:0,z:0}];
  for(let i=1;i<nf;i++)L.push({key:'tb_floor2',x:0,y:TB.fl*i,z:0});
  const top=TB.fl*nf;L.push({key:'tb_kemaru',x:0,y:top,z:0});
  L.push({key:'tb_door',x:0,y:PL,z:TB.d/2+.02});
  for(let f=0;f<nf;f++){const z=f?TB.d/2-.22:TB.d/2+.03,xs=f?[-2.2,0,2.2]:[-2.5,2.5];/* 12-16 3階目の窓が勾配壁に埋まっていた: tb_floor2 は階ごとに同じ形なので上の階の窓の z はそろえる */
   for(const x of xs)if(!(f===0&&x===0))L.push({key:'tb_window',x,y:TB.fl*f+1.0,z})}
  const fl=r()<.8;if(fl)L.push({key:'tb_flags',x:2.7,y:top+.78,z:-2.3});
  return{L,size:{w:8.4,d:7.4,h:top+(fl?3.6:.9)}}},
};
const NAMES={kr_hanok:['韓屋(朝鮮)','朝鮮の家(手本=韓屋。部品6種を決まりで組む: 石の基壇・木の軸組と白い土壁・格子の紙戸4枚・板の縁側・反った瓦の寄棟・オンドルの煙突)'],
 in_haveli:['ハヴェリ(インド)','インドの家(手本=ラージャスターンのハヴェリ。部品6種を決まりで組む: 砂岩の本体3階・胸壁・ジャローカ2〜3・チャトリ2〜4・アーチの門と窓)'],
 izba:['イズバ(ロシア)','ロシアの家(手本=丸太のイズバ。部品7種を決まりで組む: 石の基礎・丸太の壁・彫刻の窓枠ナリチニキ・急な板の切妻・ペチカの煙突・玄関のポーチ)'],
 greek:['ギリシャの家','ギリシャの家(手本=キクラデスの白い家。部品7種を決まりで組む: 白い壁1〜2階・平屋根と胸壁・青い丸屋根・青い戸とよろい戸・ペルゴラ・外階段)'],
 tibet:['チベットの家','チベットの家(手本=チベットの石の家。部品6種を決まりで組む: 勾配の石壁2〜3階・赤茶の帯ケマル・黒い縁の台形窓・戸口・屋上の旗)']};
for(const id in NAMES)addHouse(id,NAMES[id][0],NAMES[id][1],RULES[id]);
export const TOWN_KIT1_IDS=Object.keys(NAMES);
