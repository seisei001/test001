// 異世界の家の部品化・第2回(12-13・5種)。手順は fantasy_kit1.js と同じ(手本の構法 → 段1の部品 → 組む決まり)。
// 12-13 ユーザー「部品作りに活かそう」: m-collect が集めた素材絵(共通の表の材料キー)と手本(arch_db a86 ラカール ほか)を使う。
// 前の丸ごとの版(fantasy_tech2.js の rondavel・korowai・logcabin・cappadocia・raccard)は消さず、fantasy_tech2.js の OLD2 から呼べる(辞書)。
// 原点=地面の真ん中・表=+Z・単位m。寸法は概説の目安と私の見立て(arch_db a45・a86・a99〜a102 に記録)。
import {GRID} from './parts_common.js';
import {box,rod,ring,plate,archPts,obox,X,Y,part,addHouse,add,nrm} from './fantasy_kit1.js';
import './fantasy_tech2.js';
const C=GRID.cell,FL=GRID.floor,TAU=Math.PI*2;
// 丸太を横に寝かせた六角の棒(x 方向・中心 y,z・長さ L・径 d)。端は作らない(隣の丸太・角の組みに隠れる)
const log=(B,k,L,d,x,y,z,ry=0)=>{const a=[-L/2,0,0],b=[L/2,0,0],c=Math.cos(ry),s=Math.sin(ry),R=p=>[x+p[0]*c,y+p[1],z-p[0]*s];
 for(let i=0;i<6;i++){const t0=TAU*i/6,t1=TAU*(i+1)/6,P=(e,t)=>R([e,d/2*Math.sin(t),d/2*Math.cos(t)]);B.push(k,P(-L/2,t0),P(L/2,t0),P(L/2,t1),R([0,0,0]));B.push(k,P(-L/2,t0),P(L/2,t1),P(-L/2,t1),R([0,0,0]))}};

// ---- 6) キノコの家(手本: 南部アフリカのロンダベル。arch_db a99) ----
// 構法: 丸い壁(石・日干し煉瓦を積み、泥と漆喰で塗る)・裾に石の帯・円すいの屋根は放射の垂木に草の束を段に重ねて葺く・軒を大きく出して柱で受ける縁側・頂に草の束の飾り・壁に彩色の帯。
// 格子: 径2マス(4m)か3マス(6m)。異世界らしさ=主の家だけ屋根を赤く染め白い斑点(キノコの傘)。2棟目は本来の草の色。
for(const n of[2,3]){const R=n*C/2,Hw=2.2;
 part('rd_wall'+n,'塗り壁の丸い太鼓(径'+n+'マス)','泥で塗った丸い壁・裾の石の帯・彩色の帯','ロンダベル',B=>{ring(B,'rubble',R+.06,R+.04,0,.4,14,{});ring(B,'mud',R,R,.4,Hw,14,{});ring(B,'paint_white|0.95',R+.01,R+.01,1.2,1.45,14,{})});
 for(const red of[0,1])part('rd_roof'+n+(red?'r':''),(red?'赤く染めた':'')+'草葺きの円すい(径'+n+'マス)','垂木に草の束を3段に重ねて葺く・深い軒','ロンダベル',B=>{const k=red?'paint_red':'thatch',E=R+.9,H=R*1.35;
  [[E,E*.66,0,.42],[E*.72,E*.36,.36,.74],[E*.42,.05,.68,1]].forEach(([r0,r1,f0,f1],i)=>ring(B,i%2?k+'|0.9':k,r0,r1,Hw-.1+H*f0,Hw-.1+H*f1,14,{}));
  ring(B,red?'paint_white':'thatch|0.8',.22,.05,Hw-.1+H*.98,Hw+H+.4,6,{})});
 part('rd_post'+n,'縁側の柱(径'+n+'マス)','深い軒を受ける柱を輪に6本','ロンダベル',B=>{for(let i=0;i<6;i++){const t=TAU*(i+.5)/6;box(B,'timber',.14,Hw-.1,.14,Math.cos(t)*(R+.75),0,Math.sin(t)*(R+.75),0,'b')}})}
part('rd_door','戸口と木の戸','壁の表','ロンダベル',B=>{plate(B,'dark',archPts(1.0,1.9),[0,0,0],X,Y);box(B,'door_wood',.8,1.65,.05,.02,0,.02,0,'')});
part('rd_win','小さな窓','壁の横','ロンダベル',B=>{box(B,'dark',.45,.45,.05,0,0,0,0,'');box(B,'timber',.55,.06,.12,0,-.06,.04,0,'')});
part('rd_spot','白い斑点','赤い傘に散らす(異世界らしさ)','ロンダベル',B=>{const P=[];for(let i=0;i<8;i++){const a=TAU*i/8;P.push([.32*Math.cos(a),.24*Math.sin(a)])}plate(B,'paint_white',P,[0,0,0],X,Y)});
part('rd_wallc','囲いの土の塀(1マス)','2棟をつなぐ低い塀','ロンダベル',B=>{box(B,'mud',C,1.3,.35,0,0,0);box(B,'mud|0.85',C+.05,.1,.42,0,1.3,0,0,'')});
const rondavel=r=>{const n=r()<.5?2:3,R=n*C/2,L=[{key:'rd_wall'+n,x:0,y:0,z:0},{key:'rd_roof'+n+'r',x:0,y:0,z:0},{key:'rd_post'+n,x:0,y:0,z:0},{key:'rd_door',x:0,y:.4,z:R+.03},{key:'rd_win',x:0,y:1.3,z:0,ry:0}];
 L[4]={key:'rd_win',x:Math.cos(.9)*(R+.03),y:1.4,z:Math.sin(.9)*(R+.03),ry:Math.PI/2-.9};
 const ns=6+Math.floor(r()*4),E=R+.9,H=R*1.35;for(let i=0;i<ns;i++){const t=Math.PI/2+(r()-.5)*2.6,f=.15+r()*.55,rr=E*(1-.85*f)+.1,y=2.1+H*f;L.push({key:'rd_spot',x:Math.cos(t)*rr,y,z:Math.sin(t)*rr,ry:Math.PI/2-t,rx:-Math.atan2(H,E)})}
 let w=n*C+1.8;if(r()<.6){const s=r()<.5?-1:1,x2=s*(R+C+1.2);L.push({key:'rd_wall2',x:x2,y:0,z:-C},{key:'rd_roof2',x:x2,y:0,z:-C},{key:'rd_door',x:x2,y:.4,z:-C+C+.03});L.push({key:'rd_wallc',x:s*(R+.4),y:0,z:R*.6,ry:0});w+=2*C+2}
 return{L,size:{w,d:n*C+1.8,h:2.2+R*1.35+.5}}};
addHouse('f_mushroom','キノコの家','森の村(手本=南部アフリカのロンダベル。部品を決まりで組む: 径2か3マスの塗り壁の太鼓・3段の草葺き(主は赤く染め白い斑点)・軒の柱6本・6割の家で2棟目と土の塀)',rondavel);

// ---- 7) 木の上の家(手本: パプアのコロワイの樹上住居。arch_db a100) ----
// 構法: 大木の幹を柱にして上に床を組む・まわりに細い柱を何本も立て、斜めの突っ張りで固める・床は枝を並べて縛る・壁はサゴヤシの葉柄を並べる・
// 屋根はサゴヤシの葉を重ねた低い切妻・上り下りは刻みを入れた1本の長い棒。格子: 床は2×3マス・床の高さ3〜4階分(7.8〜10.4m)。異世界らしさ=幹を切らずに葉を茂らせる。
for(const f of[3,4]){const Hf=f*FL;
 part('kw_trunk'+f,'大木の幹('+f+'階の床)','家の真ん中を通る幹と、床の上に残した枝と葉の茂み','コロワイの樹上住居',B=>{ring(B,'bark',.9,.65,0,Hf,9,{});ring(B,'bark',.65,.4,Hf,Hf+5,9,{});
  [[3.2,1.6],[2.4,-1.4],[2.8,.2]].forEach(([r,t],i)=>{ring(B,'leaf|'+(i?0.85:1),r,r*.75,Hf+3.6+i*.7,Hf+4.6+i*.7,9,{cx:Math.cos(t*2)*1.2,cz:Math.sin(t*2)*1.2,cap:false});ring(B,'leaf|'+(i?0.85:1),r*.75,.2,Hf+4.6+i*.7,Hf+5.8+i*.7,9,{cx:Math.cos(t*2)*1.2,cz:Math.sin(t*2)*1.2})})});
 // 12-13 ユーザー「写真を見なよ。物理的に可能かどうかなんて常識で分からないの？」: 写真(Wikimedia Commons「Korowai Treehouse 5」)では、細くまっすぐな若木の柱を
 // 何本も立て、途中を横木で縛ってつないでいる。柱は太さ約16cm。8m を超える時は2本を重ねて縛って継ぐ(1本は約6mまで=私の見立て)。長い斜めの突っ張りは使わない。
 part('kw_pole'+f,'若木の柱('+f+'階の床)','格子の交点ごとに床を支える。'+(f>3?'2本を0.6m重ねて籐で縛って継ぐ':'1本(7.8m)'),'コロワイの樹上住居',B=>{
  if(f===3){box(B,'timber',.16,Hf,.16,0,0,0,0,'b');return}
  const j=5.4;box(B,'timber',.16,j+.6,.16,0,0,0,0,'b');box(B,'timber|0.9',.14,Hf-j,.14,.15,j,0,0,'b');[j+.1,j+.45].forEach(y=>box(B,'rope',.36,.07,.2,.07,y,0,0,''))});
 part('kw_brace'+f,'斜めの突っ張り('+f+'階の床・12-13から使わない)','柱を地面から斜めに支える(写真に無いので組む決まりから外した。辞書として残す)','コロワイの樹上住居',B=>rod(B,'timber|0.85',[0,0,1.8],[0,Hf*.55,0],.1,.1))}
part('kw_tie','横木(1マス)','柱と柱・柱と幹を、1階分ごとの高さで籐で縛ってつなぐ','コロワイの樹上住居',B=>{box(B,'timber|0.85',C+.2,.1,.1,0,-.05,0,0,'');[-1,1].forEach(s=>box(B,'rope',.14,.16,.16,s*C/2,-.08,0,0,''))});
part('kw_floor','枝の床(1マス)','枝を並べて縛った床','コロワイの樹上住居',B=>{box(B,'timber|0.8',C,.18,C,0,-.18,0,0,'');for(let i=0;i<4;i++)log(B,'timber',C,.1,0,.03,-C/2+.25+i*.5)});
part('kw_wall','葉柄の壁(1マス)','サゴヤシの葉柄を縦に並べた壁','コロワイの樹上住居',B=>{box(B,'weave',C,1.8,.06,0,0,0,0,'b');for(let i=0;i<6;i++)box(B,'bark|1.2',.05,1.8,.04,-C/2+.17+i*.33,0,.04,0,'b')});
part('kw_door','戸口の壁(1マス)','はしごが着く入口','コロワイの樹上住居',B=>{box(B,'weave',.55,1.8,.06,-.72,0,0,0,'b');box(B,'weave',.55,1.8,.06,.72,0,0,0,'b');box(B,'weave',.9,.3,.06,0,1.5,0,0,'b');box(B,'dark',.9,1.5,.03,0,0,-.03,0,'')});
// 12-14 写しと見比べて直す: 屋根の一間どうしの間に0.4mの隙間があり雨が入る形だった。奥行きを2.5mにして0.1mずつ重ねる
part('kw_roof','葉を重ねた低い切妻(幅2マス×奥1マス)','屋根の一間(奥行き2.5m・隣と重ねる)','コロワイの樹上住居',B=>{const a=C+.5,d=C/2+.25,y=1.8,ri=1.1;[-1,1].forEach(s=>{for(let t=0;t<2;t++){const f0=t/2,f1=(t+1)/2+.08,p=(f,z)=>[s*a*(1-f),y+ri*f,z];B.two('thatch',p(f0,-d),p(f1,-d),p(f1,d));B.two('thatch',p(f0,-d),p(f1,d),p(f0,d))}})});
part('kw_gable','妻の葉柄(幅2マス)','妻の三角','コロワイの樹上住居',B=>plate(B,'weave',[[-C,1.8],[C,1.8],[0,2.85]],[0,0,0],X,Y));
for(const f of[3,4])part('kw_ladder'+f,'刻みを入れた1本のはしご('+f+'階の床)','地面から入口へ斜めに','コロワイの樹上住居',B=>{const Hf=f*FL;rod(B,'timber',[0,0,3.4],[0,Hf,0],.16,.16);for(let i=1;i<f*3;i++){const t=i/(f*3);box(B,'timber|0.7',.32,.05,.1,0,Hf*t,3.4*(1-t),0,'')}});
// 12-14 ユーザーの検索結果の写し(実物のツリーハウス・妖精の村の絵)と見比べて足した: 上り下りは長い1本のはしごでなく、
// 家の脇に折り返しの階段と踊り場(1階分2.6mごと)・踊り場の外の角に柱・家の床の下は幹から斜めの支え(方杖)で受ける・上の踊り場に手すり。
// 階段の1つの段は 2.6m 上がって 3.0m 進む(約41度・蹴上げ0.2m。木の上の家の階段として急だが登れる=私の見立て)。
part('kw_flight','折り返し階段の一続き(1階分)','2.6m 上がって 3.0m 進む。側桁2本・踏み板12枚・両側の手すり','木の上の家の階段',B=>{const run=3.0,n=13;
 [-1,1].forEach(s=>{const x=s*.45;rod(B,'timber|0.7',[x,0,run/2],[x,FL,-run/2],.08,.25);rod(B,'timber|0.8',[x,.95,run/2],[x,FL+.95,-run/2],.06,.06);
  [.15,.5,.85].forEach(t=>rod(B,'timber|0.8',[x,FL*t,run/2-run*t],[x,FL*t+.95,run/2-run*t],.05,.05,'nx'))});
 for(let i=1;i<n;i++)box(B,'timber',.86,.05,.26,0,FL*i/n-.05,run/2-run*i/n,0,'')});
part('kw_landing','踊り場(1.25m×1.5m)','階段の折り返し。家の柱と外の角の柱に縛る','木の上の家の階段',B=>{box(B,'timber|0.85',1.25,.12,1.5,0,-.12,0,0,'');[-1,1].forEach(s=>box(B,'timber|0.7',.1,.18,1.5,s*.5,-.3,0,0,''))});
for(const[k,zs]of[['kw_landingTb',-1],['kw_landingTf',1]])part(k,'上の踊り場と手すり('+(zs<0?'奥':'表')+'の端)','戸口の前。外の縁と端に手すり','木の上の家の階段',B=>{box(B,'timber|0.85',1.25,.12,1.5,0,-.12,0,0,'');[-1,1].forEach(s=>box(B,'timber|0.7',.1,.18,1.5,s*.5,-.3,0,0,''));
 rod(B,'timber|0.8',[-.6,.95,-.75],[-.6,.95,.75],.06,.06);rod(B,'timber|0.8',[-.6,.95,zs*.73],[.6,.95,zs*.73],.06,.06);
 [[-.6,-.7],[-.6,0],[-.6,.7],[0,zs*.7],[.55,zs*.7]].forEach(([x,z])=>box(B,'timber|0.8',.06,.95,.06,x,0,z,0,'b'))});
part('kw_knee','幹からの斜めの支え(方杖)','床の下2.6m(横木の高さ)の幹から、床の縁の下へ斜めに','木の上の家の階段',B=>rod(B,'timber|0.8',[.5,-2.6,0],[2.06,-.2,0],.14,.14));
// 12-13 ユーザー「木の構造をちゃんと学んで木らしく見えるように」: 大木を本物の木の作りで組み直す(手本 arch_db a106)。
// 根元: 板のように張り出す根(板根。熱帯の浅い土の木が倒れないよう幹を支える)。幹: 下は枝の無い幹で、上へ少しずつ細る。途中に枝の落ちた跡のこぶ。
// 股で太い枝(大枝)に分かれ、大枝は斜め上へ伸びてから外へ開き、先でまた2本の枝に分かれる。分かれた枝の断面の面積の和は元の枝と同じ(ダ・ヴィンチの枝の規則)。
// 枝の先と曲がり目に葉の塊が付き、重なった塊の集まりで丸い樹冠になる(広葉樹の丸い形)。樹冠の下の面は陰で暗い。
// [出典に無く未確認] 下の幹に枝が無いこと・枝の角度・長さ・塊の大きさは私の見立て。前の幹 kw_trunk3/4 は部品の表に残す。
const hash=(i,s)=>{const x=Math.sin(i*127.1+s*311.7)*43758.5453;return x-Math.floor(x)};
const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add3=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t],
 cr3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],un3=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
// 先細りの枝(p0→p1・半径 r0→r1・n 角)。両端は作らない(根元は親の枝に、先は葉の塊や次の枝に隠れる)
const limb=(B,k,p0,p1,r0,r1,n=5)=>{const d=un3(sub3(p1,p0)),u=un3(cr3(d,Math.abs(d[1])<.9?[0,1,0]:[1,0,0])),v=cr3(d,u),m=add3(p0,sub3(p1,p0),.5),
 P=(p,r,t)=>add3(add3(p,u,r*Math.cos(t)),v,r*Math.sin(t));
 for(let i=0;i<n;i++){const t0=TAU*i/n,t1=TAU*(i+1)/n,a=P(p0,r0,t0),b=P(p0,r0,t1),c=P(p1,r1,t1),e=P(p1,r1,t0);B.push(k,a,b,c,m);B.push(k,a,c,e,m)}};
// 葉の塊(中心 c・横の半径 R・縦の半径 H・6角の上下2段・でこぼこは決まった乱数 s・明るさ br)。下の面は陰で暗く、上の面は明るく
const clump=(B,c,R,H,s,br=1)=>{const n=6,ring2=(y,rr,off,j)=>Array.from({length:n},(_,i)=>{const t=TAU*(i+off)/n+s,w=.78+.44*hash(i+j*7,s*13);return[c[0]+Math.cos(t)*R*rr*w,c[1]+y*H*(.85+.3*hash(i+j*5,s*3)),c[2]+Math.sin(t)*R*rr*w]}),
 A=ring2(-.3,.95,0,1),Bv=ring2(.42,.82,.5,2),bot=[c[0],c[1]-H*.8,c[2]],top=[c[0],c[1]+H,c[2]],kb='leaf|'+(.6*br).toFixed(2),km='leaf|'+(.9*br).toFixed(2),kt='leaf|'+(1.08*br).toFixed(2);
 for(let i=0;i<n;i++){const j=(i+1)%n;B.push(kb,bot,A[i],A[j],c);B.push(km,A[i],A[j],Bv[i],c);B.push(km,Bv[i],A[j],Bv[j],c);B.push(kt,Bv[i],Bv[j],top,c)}};
// 板根1枚(角度 th の向きへ張り出す板。幹の面 r0 で高さ h・地面で外へ L・厚さ t は先へ細る。上の縁は内へ反る)
const fin=(B,k,th,h,L,t,r0)=>{const dx=Math.cos(th),dz=Math.sin(th),P=(x,y,w)=>[dx*x-dz*w,y,dz*x+dx*w];
 const E=[[r0-.15,h],[r0+L*.2,h*.48],[r0+L*.55,h*.16],[r0+L,0]],q0=[r0-.3,0],tw=f=>t*(1-.7*f);
 for(const s of[1,-1]){const ref=P(r0+L*.3,h*.25,-s);for(let i=0;i<3;i++){const f0=i/3,f1=(i+1)/3;B.push(k,P(q0[0],q0[1],s*t),P(E[i][0],E[i][1],s*tw(f0)),P(E[i+1][0],E[i+1][1],s*tw(f1)),ref)}}
 const rt=P(r0,0,0);for(let i=0;i<3;i++){const f0=i/3,f1=(i+1)/3,a=P(E[i][0],E[i][1],tw(f0)),b=P(E[i][0],E[i][1],-tw(f0)),c=P(E[i+1][0],E[i+1][1],-tw(f1)),e=P(E[i+1][0],E[i+1][1],tw(f1));B.push(k,a,b,c,rt);B.push(k,a,c,e,rt)}};
// 板根の向きは、床を支える細い柱(格子の交点)の間を通るように選ぶ(柱は真ん中から 26.6°・90°・153.4°…の向き)
part('kw_root','板根(6枚)','幹の根元から板のように張り出して大木を支える根','熱帯雨林の大木',B=>{
 [[0,2.2,1.9],[62,1.7,1.5],[118,2.0,1.7],[180,2.4,2.0],[243,1.6,1.4],[298,1.9,1.6]].forEach(([a,h,L])=>fin(B,'bark',a*Math.PI/180,h,L,.16,.82))});
const YC=4.0;// 床から股(幹が大枝に分かれる所)までの高さ
for(const f of[3,4]){const Hf=f*FL;
 part('kw_bole'+f,'大木の幹('+f+'階の床・股まで)','根元が太く上へ細る枝の無い幹。家の真ん中を通り、屋根の上の股まで','熱帯雨林の大木',B=>{
  const S=[[0,0,1.0],[.05,1.3,.78],[-.07,Hf*.5,.66],[.04,Hf,.6],[0,Hf+YC,.5]];
  for(let i=0;i<S.length-1;i++)limb(B,'bark',[S[i][0],S[i][1],0],[S[i+1][0],S[i+1][1],0],S[i][2],S[i+1][2],7);
  // 枝の落ちた跡のこぶ(幹の途中に残る短い折れ枝)
  [[Hf*.45,2.2],[Hf*.72,4.0]].forEach(([y,a])=>{const d=[Math.cos(a),.35,Math.sin(a)];limb(B,'bark|0.85',[d[0]*.4,y,d[2]*.4],[d[0]*1.1,y+.3,d[2]*1.1],.14,.07,4)})})}
// 樹冠(原点=股)。nb 本の大枝 → 各2本の枝 → 枝先・枝の曲がり目・てっぺんに葉の塊
const crown=(B,nb,s0,spread)=>{const r0=.5,rb=r0/Math.sqrt(nb),rl=rb*.65/Math.SQRT2;let q=0;
 clump(B,[0,6.2,0],2.7,1.7,s0+9,1);[0,1,2].forEach(i=>{const a=s0+TAU*(i+.5)/3;clump(B,[Math.cos(a)*2.6,4.6,Math.sin(a)*2.6],2.0,1.4,s0+i*11+4,.92)});
 for(let j=0;j<nb;j++){const a=s0+TAU*j/nb+(hash(j,s0)-.5)*.5,dir=(e)=>[Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)];
  const p1=add3([0,0,0],dir(55*Math.PI/180),2.6),p2=add3(p1,dir(spread*Math.PI/180),2.3);
  limb(B,'bark',[0,0,0],p1,rb,rb*.82,6);limb(B,'bark',p1,p2,rb*.82,rb*.65,5);
  clump(B,add3(p1,[0,1.1,0]),1.7,1.25,s0+j*3+1,.9);
  for(const [da,e,L] of[[-.45,38,2.4],[.45,58,2.2]]){const b=a+da+(hash(j,s0+q++)-.5)*.3,el=e*Math.PI/180,
   p3=add3(p2,[Math.cos(b)*Math.cos(el),Math.sin(el),Math.sin(b)*Math.cos(el)],L);
   limb(B,'bark|0.9',p2,p3,rl,rl*.5,4);clump(B,add3(p3,[0,.35,0]),2.0+.4*hash(j,q),1.45,s0+j*5+q,.85+.2*hash(q,j))}
  clump(B,add3(p2,[0,.8,0]),1.8,1.3,s0+j*7+2,.95)}};
part('kw_crownA','樹冠(大枝3本)','股から3本の大枝が斜め上へ伸び、枝先の葉の塊が丸い樹冠をつくる','熱帯雨林の大木',B=>crown(B,3,.3,38));
part('kw_crownB','樹冠(大枝2本・横に広い)','股から2本の大枝が左右へ大きく開く樹冠','熱帯雨林の大木',B=>crown(B,2,1.1,30));
// 12-14 部品を足す: 壁の種類(窓を開けた壁・横に縛った壁)
part('kw_wallW','窓を開けた葉柄の壁(1マス)','壁を種で選ぶ。真ん中に窓を開け、上に網代の日よけを棒で突き出す','コロワイの樹上住居',B=>{box(B,'weave',C,.9,.06,0,0,0,0,'b');box(B,'weave',C,.35,.06,0,1.45,0,0,'b');[-1,1].forEach(s=>box(B,'weave',.55,.55,.06,s*.725,.9,0,0,'b'));
 box(B,'dark',.9,.55,.03,0,.9,-.03,0,'');for(let i=0;i<6;i++)if(i<2||i>3)box(B,'bark|1.2',.05,1.8,.04,-C/2+.17+i*.33,0,.04,0,'b');
 obox(B,'weave|0.85',[0,1.32,.28],[.55,0,0],[0,.05,.25],[0,.06,-.03],'');[-1,1].forEach(s=>rod(B,'timber|0.7',[s*.45,.92,.05],[s*.45,1.24,.5],.05,.05,''))});
part('kw_wallT','横に縛った葉柄の壁(1マス)','壁を種で選ぶ。縦の葉柄を横木2本と籐で押さえる','コロワイの樹上住居',B=>{box(B,'weave',C,1.8,.06,0,0,0,0,'b');for(let i=0;i<9;i++)box(B,'bark|1.15',.04,1.8,.04,-C/2+.12+i*.22,0,.04,0,'b');
 [.45,1.35].forEach(y=>{box(B,'timber|0.8',C,.08,.08,0,y,.1,0,'');for(let i=0;i<4;i++)box(B,'rope',.06,.12,.04,-C/2+.3+i*.47,y-.02,.15,0,'')})});
const korowai=r=>{const f=r()<.5?3:4,Hf=f*FL,nx=2,nz=3,L=[{key:'kw_root',x:0,y:0,z:0},{key:'kw_bole'+f,x:0,y:0,z:0},{key:r()<.6?'kw_crownA':'kw_crownB',x:0,y:Hf+YC,z:0,ry:r()*TAU}];
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)if(!(i===1&&(j===1||j===2)))L.push({key:'kw_pole'+f,x:(i-1)*C,y:0,z:(j-1.5)*C});
 // 横木: 1階分(2.6m)ごとの高さで、外まわりの柱どうしと、真ん中の列の柱から幹へ(12-13。長い斜めの突っ張りの代わり)
 for(let k=1;k<f;k++){const y=k*FL;for(const z of[-1.5*C,1.5*C])L.push({key:'kw_tie',x:-C/2,y,z},{key:'kw_tie',x:C/2,y,z});
  for(const x of[-C,C])for(let j=0;j<3;j++)L.push({key:'kw_tie',x,y,z:(j-1)*C,ry:Math.PI/2});
  for(const x of[-C/2,C/2])for(const z of[-.5*C,.5*C])L.push({key:'kw_tie',x,y,z})}
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)L.push({key:'kw_floor',x:(i-.5)*C,y:Hf,z:(j-1)*C});
 // 12-14 戸口は階段の上の踊り場に面する左の壁へ移した(前は表の壁で、はしごが着いた)
 const jd=(f-1)%2?2:0;for(let i=0;i<nx;i++){L.push({key:'kw_wall',x:(i-.5)*C,y:Hf,z:1.5*C});L.push({key:'kw_wall',x:(i-.5)*C,y:Hf,z:-1.5*C,ry:Math.PI})}
 for(let j=0;j<nz;j++)[-1,1].forEach(s=>L.push({key:s<0&&j===jd?'kw_door':'kw_wall',x:s*C,y:Hf,z:(j-1)*C,ry:s*Math.PI/2}));
 for(let j=0;j<nz;j++)L.push({key:'kw_roof',x:0,y:Hf,z:(j-1)*C+(j===0?-.4:j===nz-1?.4:0)});[1,-1].forEach(s=>L.push({key:'kw_gable',x:0,y:Hf,z:s*1.5*C,ry:s>0?0:Math.PI}));
 // 12-14 はしごの代わりに、左の壁の外へ折り返し階段(1階分ごとに踊り場)・踊り場の外の角に柱2本・床の下に方杖4本
 const xs=-C-.57,xl=-C-.625;for(let k=0;k<f;k++){const y=k*FL;L.push({key:'kw_flight',x:xs,y,z:0,ry:k%2?Math.PI:0});
  const zl=k%2?2.25:-2.25,yt=y+FL;L.push({key:k===f-1?(k%2?'kw_landingTf':'kw_landingTb'):'kw_landing',x:xl,y:yt,z:zl})}
 [-2.9,2.9].forEach(z=>L.push({key:'kw_pole'+f,x:-C-1.2,y:0,z}));
 for(let q=0;q<4;q++)L.push({key:'kw_knee',x:0,y:Hf,z:0,ry:q*Math.PI/2});
 return{L,size:{w:15,d:15,h:Hf+YC+8.0}}};
addHouse('f_treehouse','木の上の家','森の村(手本=パプアのコロワイの樹上住居。部品を決まりで組む: 床2×3マス・床の高さ3〜4階分・格子の交点の若木の柱(8mを超えると2本を縛って継ぐ)と1階分ごとの横木・床の下に幹からの方杖4本・枝の床・葉柄の壁・重ねた葉の切妻・左の壁の外に折り返し階段と踊り場(外の角に柱・上の踊り場に手すり)。木は熱帯雨林の大木の作り(a106): 板根・枝の無い細る幹・股で大枝に分かれ、枝先の葉の塊で丸い樹冠)',r=>{const o=korowai(r),b=r()<.5?'kw_wall':'kw_wallT';o.L.forEach(it=>{if(it.key==='kw_wall')it.key=r()<.3?'kw_wallW':b});return o});// 12-14 足した壁は決まりの最後のくじで選ぶ(前のくじの順は変えない)

// ---- 8) 切り株の家(手本: 北欧の丸太小屋。arch_db a45・a101) ----
// 構法: 皮をむいた丸太を横に積み、角は鞍形に切り欠いて直交する丸太にかぶせ端を突き出す・最下段は石の礎の上・隙間に苔・
// 屋根は板の上に白樺の皮を敷き芝をのせ、軒の押さえ木で芝を止める・妻に破風板と小さな窓。格子: 小屋は幅2×奥2〜3マス・丸太の径0.28m。
// 異世界らしさ=巨大な切り株(径4マス・高さ1階分)を土台にした。
const LD=.28,LH=2.2,NLOG=Math.round(LH/LD);
part('lc_stump','巨大な切り株(径4マス)','土台。中は1階の部屋・張り出す根','丸太小屋',B=>{const R=4*C/2;ring(B,'bark',R+.3,R,0,FL,12,{});ring(B,'timber|1.25',R,R*.15,FL,FL+.06,12,{cap:true});
 for(let i=0;i<7;i++){const t=TAU*i/7+.2;rod(B,'bark|0.85',[Math.cos(t)*(R-.2),1.2,Math.sin(t)*(R-.2)],[Math.cos(t)*(R+1.6),0,Math.sin(t)*(R+1.6)],.7,.6,'')}});
part('lc_sdoor','切り株の戸口','切り株の表','丸太小屋',B=>{plate(B,'dark',archPts(1.1,2.0),[0,0,0],X,Y);box(B,'door_wood',.9,1.75,.05,0,0,.02,0,'')});
part('lc_swin','切り株の丸窓','切り株の横','丸太小屋',B=>{const P=[];for(let i=0;i<8;i++){const a=TAU*i/8;P.push([.38*Math.cos(a),.38*Math.sin(a)])}plate(B,'glass',P,[0,0,0],X,Y);box(B,'timber',.9,.08,.1,0,-.42,.03,0,'')});
part('lc_wall','丸太の壁(1マス)','丸太を横に積む。段ごとに色目と苔の目地','丸太小屋',B=>{for(let i=0;i<NLOG;i++)log(B,i%3?'timber':'timber|0.85',C,LD,0,LD/2+i*LD,0)});
part('lc_corner','角の組み(鞍形の切り欠き)','角で直交する丸太の端が段ごとに交互に突き出る','丸太小屋',B=>{for(let i=0;i<NLOG;i++){const y=LD/2+i*LD+(i%2?LD/2:0);if(i%2)log(B,'timber|0.8',.7,LD,0,y,0,Math.PI/2);else log(B,'timber|0.8',.7,LD,0,y,0)}});
part('lc_gable','丸太の妻と破風板(2マス)','妻の三角を短くなる丸太で・小さな窓','丸太小屋',B=>{const W=2*C,ri=1.3;for(let i=0;i*LD<ri;i++){const y=LH+LD/2+i*LD,w=W*(1-(i*LD+LD/2)/ri);if(w>.2)log(B,'timber',w,LD,0,y,0)}
 [-1,1].forEach(s=>rod(B,'plank',[s*(W/2+.3),LH-.1,.18],[0,LH+ri+.15,.18],.22,.05));box(B,'glass',.4,.4,.06,0,LH+.3,.12,0,'')});
part('lc_roof','芝の屋根(幅2マス×奥1マス)','板・白樺の皮・芝・軒の押さえ木','丸太小屋',B=>{const a=C+.4,d=C/2,ri=1.3,th=.18;[-1,1].forEach(s=>{const c=[s*a/2,LH+ri*(1-a/(2*C))+th,0];
 obox(B,'grass',c,[s*a/2,-ri*a/(2*C),0],nrm([s*ri,C,0]).map(x=>x*th/2),[0,0,d],'');log(B,'bark',C,.14,s*(a-.05),LH+ri*(1-a/C)+.12,0,Math.PI/2)})});
part('lc_door','丸太小屋の戸','小屋の表の戸(板)','丸太小屋',B=>{box(B,'door_wood',.85,1.7,.08,0,0,.12,0,'');box(B,'timber|0.7',1.05,.12,.14,0,1.7,.12,0,'')});
part('lc_ladder','外のはしご','切り株の上の小屋へ','丸太小屋',B=>{[-.3,.3].forEach(o=>rod(B,'timber',[o,0,1.4],[o,FL+.1,0],.08,.08));for(let i=1;i<7;i++){const t=i/7;box(B,'timber|0.8',.6,.05,.06,0,(FL+.1)*t,1.4*(1-t),0,'')}});
const logcabin=r=>{const nx=2,nz=r()<.5?2:3,Rs=4*C/2,y0=FL+.06,W=nx*C,D=nz*C,L=[{key:'lc_stump',x:0,y:0,z:0},{key:'lc_sdoor',x:0,y:0,z:Rs+.32},{key:'lc_swin',x:-(Rs+.18),y:1.5,z:0,ry:-Math.PI/2}];
 // 小屋: 妻(幅2マス)を表と裏に置き、奥行き2〜3マスに屋根の一間を並べる
 for(let i=0;i<nx;i++){L.push({key:'lc_wall',x:-W/2+C/2+i*C,y:y0,z:D/2});L.push({key:'lc_wall',x:-W/2+C/2+i*C,y:y0,z:-D/2})}
 for(let j=0;j<nz;j++)[-1,1].forEach(s=>L.push({key:'lc_wall',x:s*W/2,y:y0,z:-D/2+C/2+j*C,ry:Math.PI/2}));
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push({key:'lc_corner',x:a*W/2,y:y0,z:b*D/2}));
 L.push({key:'lc_gable',x:0,y:y0,z:D/2+.02},{key:'lc_gable',x:0,y:y0,z:-D/2-.02,ry:Math.PI});for(let j=0;j<nz;j++)L.push({key:'lc_roof',x:0,y:y0,z:-D/2+C/2+j*C+(j===0?-.35:j===nz-1?.35:0)});
 L.push({key:'lc_door',x:-.4,y:y0,z:D/2},{key:'lc_ladder',x:-.4,y:0,z:D/2+.4});return{L,size:{w:4*C+3.5,d:4*C+3.5,h:y0+LH+1.6}}};
addHouse('f_stump','切り株の家','森の村(手本=北欧の丸太小屋。部品を決まりで組む: 巨大な切り株(径4マス)の上に幅2×奥2〜3マスの丸太小屋・鞍形の角の組み・丸太の妻と破風板・芝の屋根と白樺の皮の押さえ・外のはしご)',logcabin);

// ---- 9) 岩をくり抜いた家(手本: カッパドキアの岩窟住居。arch_db a102) ----
// 構法: 火山灰が固まった柔らかい凝灰岩の塔(頂に硬い玄武岩の帽子)を内へ掘って部屋にする・戸と窓は刻んで開け、まわりを白く塗る・上の部屋へは刻んだ段・
// 鳩の巣の穴が列に並ぶ(糞を畑の肥料に)・下の入口に切石を積んだ表の壁とアーチの戸。格子: 塔の足元は2×2マス・高さは2〜4階分。
for(const f of[2,3,4]){const H=f*FL;
 part('cp_cone'+f,'凝灰岩の塔と玄武岩の帽子('+f+'階)','掘って部屋にする塔。段ごとに細る・頂に硬い帽子','カッパドキアの岩窟住居',B=>{const R=C*.98,n=f+1;
  for(let i=0;i<n;i++){const f0=i/n,f1=(i+1)/n;ring(B,i%2?'tuff|0.94':'tuff',/* 12-14 砂岩(切石の絵)→凝灰岩 */R*(1-f0*.55)+.05,R*(1-f1*.55),H*f0,H*f1,10,{ph:i*.3})}
  ring(B,'rock|0.6',R*.5,R*.62,H,H+.35,9,{});ring(B,'rock|0.55',R*.62,R*.15,H+.35,H+1.3,9,{})})}
part('cp_win','刻んだ窓(白い縁)','塔の表。石灰で白く縁取る','カッパドキアの岩窟住居',B=>{plate(B,'paint_white',archPts(.85,1.15),[0,-.1,0],X,Y);plate(B,'dark',archPts(.55,.85),[0,0,.03],X,Y)});
part('cp_dove','鳩の巣の穴の列','上の階。小さな穴を白い帯で','カッパドキアの岩窟住居',B=>{box(B,'paint_white',1.5,.5,.04,0,0,0,0,'');for(let i=0;i<5;i++)box(B,'dark',.14,.22,.04,-.56+i*.28,.14,.03,0,'')});
part('cp_front','切石の表の壁とアーチの戸(2マス)','塔の足元の入口','カッパドキアの岩窟住居',B=>{box(B,'stone_cut',2*C,2.6,.5,0,0,0);plate(B,'dark',archPts(1.1,2.1),[0,0,.27],X,Y);box(B,'door_wood',.9,1.7,.05,0,0,.28,0,'');box(B,'stone_cut|0.85',2*C+.15,.2,.6,0,2.6,0,0,'')});
part('cp_steps','岩に刻んだ段','上の部屋へ(4段ずつ)','カッパドキアの岩窟住居',B=>{for(let i=0;i<4;i++)box(B,'tuff|0.8',.7,.22,.35,i*.25,i*.25,0,0,'b')});
const cappadocia=r=>{const n=1+Math.floor(r()*3),pos=[[0,0],[-2*C,-1],[2*C,-.5]].slice(0,n),L=[];let hmax=0;
 pos.forEach(([x,z],i)=>{const f=i?2+Math.floor(r()*2):3+Math.floor(r()*2),R=C*.98;hmax=Math.max(hmax,f*FL);L.push({key:'cp_cone'+f,x,y:0,z});
  for(let k=1;k<f;k++){const rr=R*(1-(k*FL+.6)/(f*FL)*.55)+.02;L.push({key:k===f-1?'cp_dove':'cp_win',x:x+(k%2?.3:-.3),y:k*FL+.6,z:z+rr,rx:-.2})}
  if(i){L.push({key:'cp_win',x,y:.6,z:z+R-.06})/* 12-14 窓が岩から0.08m離れて浮いていた */}else{L.push({key:'cp_front',x,y:0,z:z+R-.1});L.push({key:'cp_steps',x:x+1.2,y:2.6,z:z+R+.1,ry:0})}});
 const xs=pos.map(p=>p[0]);return{L,size:{w:Math.max(...xs)-Math.min(...xs)+2*C+.5,d:2*C+1,h:hmax+1.4}}};
addHouse('f_rockcut','岩をくり抜いた家','岩山の村(手本=カッパドキアの岩窟住居。部品を決まりで組む: 凝灰岩の塔1〜3(2〜4階分・頂に玄武岩の帽子)・階ごとの白い縁の窓・最上階に鳩の巣の穴・主の塔の足元に切石の表の壁とアーチの戸・刻んだ段)',cappadocia);

// ---- 10) 浮島の家(手本: アルプスの穀物小屋ラカール/マゾ。arch_db a86) ----
// 構法: 丸太組みの小さな小屋を木の脚で地面から上げ、脚と小屋の間に丸い石の円盤をはさんで鼠を防ぐ・脚(石の柱)は高さ約50cm・窓が無く戸は1つ・
// 屋根は石の板(スレート)の切妻・下は石積みの台。格子: 小屋は2×2マス(4m角)・脚は格子の交点(1m おき)。異世界らしさ=全体を空に浮かぶ岩の島にのせる。
const RCH=.5,RCW=2.0;// 脚の高さ・小屋の壁の高さ
part('rc_island','浮かぶ岩の島(径4マス)','島。上は草と土、下はとがった岩','ラカール',B=>{const R=4*C/2;ring(B,'grass',R+.3,R,0,.35,12,{cap:true});ring(B,'earth',R+.3,R+.1,-.6,0,12,{});ring(B,'rock',R+.1,R*.35,-4.4,-.6,10,{});ring(B,'rock|0.8',R*.35,.15,-6.5,-4.4,8,{});ring(B,'rock|0.85',1.1,.1,-4.6,-2.6,6,{cx:2.2,cz:1.2})});
part('rc_base','石積みの台(2×2マス)','小屋の下の台','ラカール',B=>box(B,'rubble',2*C+.4,.45,2*C+.4,0,0,0));
part('rc_leg','脚と石の円盤','台の上・格子の交点ごと。鼠よけの円盤','ラカール',B=>{box(B,'stone_cut',.22,RCH-.08,.22,0,0,0,0,'b');ring(B,'granite',.34,.34,RCH-.08,RCH,8,{cap:true})});
part('rc_wall','角材を積んだ壁(1マス)','校倉に似た角材の段','ラカール',B=>{const n=10,h=RCW/n;for(let i=0;i<n;i++)box(B,i%2?'timber':'timber|0.82',C,h-.02,.16,0,i*h,0,0,'b')});
part('rc_corner','角材の端の組み','角で交互に突き出る角材の端','ラカール',B=>{const n=10,h=RCW/n;for(let i=0;i<n;i++)box(B,'timber|0.75',i%2?.5:.18,h-.02,i%2?.18:.5,0,i*h,0,0,'b')});
part('rc_door','板の戸','小屋に1つだけ(窓は無い)','ラカール',B=>{box(B,'door_wood',.8,1.5,.06,0,0,.1,0,'');box(B,'brass',.08,.08,.03,.28,.75,.14,0,'')});
part('rc_roof','石の板の屋根(幅2マス×奥1マス)','厚い石の板を2段に重ねた切妻','ラカール',B=>{const a=C+.45,d=C/2,ri=1.4,th=.12;[-1,1].forEach(s=>{for(let t=0;t<2;t++){const f0=t*.5,f1=t*.5+.56,c=[s*a*(1-(f0+f1)/2),RCW+ri*(f0+f1)/2+th+.04*t,0];
 obox(B,t?'slate':'slate|0.88',c,[s*a*(f1-f0)/2,-ri*(f1-f0)/2,0].map(x=>-x),nrm([s*ri,a,0]).map(x=>x*th/2),[0,0,d],'')}})});
part('rc_gable','板の妻(2マス)','妻の三角','ラカール',B=>plate(B,'plank',[[-C,RCW],[C,RCW],[0,RCW+1.4]],[0,0,0],X,Y));
part('rc_stair','木の段','戸へ上がる','ラカール',B=>{for(let i=0;i<3;i++)box(B,'timber',.8,.08,.28,0,(i+1)*.2,.6-i*.25,0,'');[-.4,.4].forEach(o=>rod(B,'timber',[o,0,.8],[o,.7,0],.07,.07))});
const raccard=r=>{const y0=3*FL,L=[{key:'rc_island',x:0,y:y0,z:0},{key:'rc_base',x:0,y:y0+.35,z:0}],yb=y0+.8,yc=yb+RCH,ns=r()<.5;
 for(let i=0;i<=2;i++)for(let j=0;j<=2;j++)L.push({key:'rc_leg',x:(i-1)*C*.95,y:yb,z:(j-1)*C*.95});
 for(let i=0;i<2;i++){L.push({key:'rc_wall',x:(i-.5)*C,y:yc,z:C});L.push({key:'rc_wall',x:(i-.5)*C,y:yc,z:-C,ry:Math.PI})}
 for(let j=0;j<2;j++)[-1,1].forEach(s=>L.push({key:'rc_wall',x:s*C,y:yc,z:(j-.5)*C,ry:s*Math.PI/2}));
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push({key:'rc_corner',x:a*C,y:yc,z:b*C}));
 L.push({key:'rc_gable',x:0,y:yc,z:C+.02},{key:'rc_gable',x:0,y:yc,z:-C-.02,ry:Math.PI});for(let j=0;j<2;j++)L.push({key:'rc_roof',x:0,y:yc,z:(j-.5)*C+(j?.3:-.3)});
 L.push({key:'rc_door',x:ns?.5:-.5,y:yc,z:C},{key:'rc_stair',x:ns?.5:-.5,y:yb-.1,z:C+.2});return{L,size:{w:4*C+1,d:4*C+1,h:yc+RCW+1.7}}};
addHouse('f_floating','浮島の家','空の村(手本=アルプスの穀物小屋ラカール。部品を決まりで組む: 浮かぶ岩の島(径4マス)・石積みの台・格子の交点の脚9本と鼠よけの石の円盤・角材を積んだ2×2マスの小屋・窓の無い板の戸1つ・石の板の切妻・木の段)',raccard);
