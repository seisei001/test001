// 異世界の家の部品化・第3回(12-13・残りの5種)。手順は fantasy_kit1.js と同じ(手本の構法 → 段1の部品 → 組む決まり)。
// 12-13 ユーザー「新たな家の部品を作る」「まだ部品になっていない残り5種を、本物の構法で部品に分けて組み直してください」。
// 前の丸ごとの版(fantasy_tech3.js の baptistery・mammoth・upturned・jettyTower・musgum)は消さず、fantasy_tech3.js の OLD3 から呼べる(辞書)。
// 原点=地面の真ん中・表=+Z・単位m。寸法は英語版Wikipedia の概説と私の見立て(arch_db a103〜a105・a23・a96 に記録)。
// 材料は共通の表のキーだけで塗る(写真の素材絵がそろうため)。表に無い材料は近いキーで代わりに塗った: 緑の蛇紋石=metal_green・骨=plaster・毛皮=felt・タール=roof_dark。
import {GRID} from './parts_common.js';
import {box,rod,ring,plate,archPts,obox,X,Y,part,addHouse} from './fantasy_kit1.js';
import './fantasy_tech3.js';
const C=GRID.cell,FL=GRID.floor,PL=GRID.plinth,TAU=Math.PI*2,PI=Math.PI;
const rotY=(p,ry)=>{const c=Math.cos(ry),s=Math.sin(ry);return[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c]};
// 片面の板(+Z を向く・壁に貼る飾り用。両面の plate の半分の三角形で済む)。pts は [横,縦]、c は面の中心
const face1=(B,k,pts,c)=>{const m=[0,0];pts.forEach(q=>{m[0]+=q[0]/pts.length;m[1]+=q[1]/pts.length});const P=q=>[c[0]+q[0],c[1]+q[1],c[2]],ref=[c[0]+m[0],c[1]+m[1],c[2]-1];
 for(let i=0;i<pts.length;i++)B.push(k,P(m),P(pts[i]),P(pts[(i+1)%pts.length]),ref)};
// 片面の四角(4つの角を順に。ref の反対側を向く)
const quad=(B,k,a,b,c,d,ref)=>{B.push(k,a,b,c,ref);B.push(k,a,c,d,ref)};

// ---- 11) 水晶の家(手本: フィレンツェのサン・ジョヴァンニ洗礼堂。arch_db a103) ----
// 構法: 八角形の平面・外壁は白い大理石に緑の蛇紋石の幾何学の枠(二色の大理石張り)・角は白と緑の縞・各面に3つの盲アーチ(戸の面は中央を大きく)・
// 2段の壁の上に一段下げた屋根裏の壁(アティック)・八角の屋根の頂に採光塔(ランタン)・戸は青銅・西に四角い張り出し(スカルセッラ)。
// [出典に無く未確認] 屋根の葺き材と勾配(青いスレートの低い八角錐で塗った)。
// 格子: 対辺の幅3マス(6m)か4マス(8m)・壁は2階分(5.2m)。異世界らしさ=上の段の盲アーチに水晶の板をはめ、頂と角に水晶を立てる。
const G8=PI/8,SERP='metal_green|0.7';// 緑の蛇紋石の代わり
const bpDim=n=>{const a=n*C/2,s=n*C*Math.tan(G8),R=a/Math.cos(G8),Hw=2*FL;return{a,s,R,Hw,ra:(a-.25)/Math.cos(G8)}};
for(const n of[3,4]){const{a,s,R,Hw,ra}=bpDim(n),rise=R*.36,re=ra+.35;
 part('bp_base'+n,'大理石の2段の基壇(対辺'+n+'マス)','八角形の基壇','サン・ジョヴァンニ洗礼堂',B=>{ring(B,'marble|0.85',R+.7,R+.7,0,.25,8,{ph:G8,cap:true});ring(B,'marble|0.9',R+.35,R+.35,.25,.5,8,{ph:G8,cap:true})});
 part('bp_wall'+n,'白い大理石の面と縞の角(1面・対辺'+n+'マス)','八角の1面。中ほどと上の緑の帯・右の角の白と緑の縞','サン・ジョヴァンニ洗礼堂',B=>{box(B,'marble',s,Hw,.3,0,0,-.15,0,'bkpxnxt');
  [FL-.12,Hw-.22].forEach(y=>box(B,SERP,s,.22,.1,0,y,.05,0,'bkpxnx'));
  for(let i=0;i<6;i++){const h=Hw/6;box(B,i%2?SERP:'marble',.42,h,.42,s/2,i*h,-.12,-G8,'kbt')}});
 for(const cr of[0,1])part('bp_arcade'+n+(cr?'c':''),(cr?'水晶をはめた':'')+'3つの盲アーチ(1面・対辺'+n+'マス)',cr?'上の段。緑の枠に水晶の板':'下の段。緑の枠に白い大理石','サン・ジョヴァンニ洗礼堂',B=>{const aw=s/3,h=FL*.82;
  for(let i=0;i<3;i++){const x=-s/2+aw*(i+.5);face1(B,SERP,archPts(aw*.82,h,3),[x,.2,.02]);face1(B,cr?(i===1?'ice':'ice|0.85'):'marble|0.95',archPts(aw*.6,h-.25,3),[x,.3,.04])}
  if(cr){face1(B,'marble',[[-aw*.48,h+.25],[aw*.48,h+.25],[0,h+.55]],[0,0,.05])}});
 part('bp_door'+n,'金の青銅の戸と大きなアーチ(対辺'+n+'マス)','戸の面の下の段。中央のアーチを大きくし大理石の破風をのせる','サン・ジョヴァンニ洗礼堂',B=>{const w=Math.min(s*.5,1.9);
  face1(B,SERP,archPts(w,FL*.92,3),[0,0,.06]);face1(B,'dark',archPts(w*.72,FL*.8,3),[0,0,.08]);box(B,'brass',w*.66,FL*.62,.05,0,0,.09,0,'bk');
  face1(B,'marble',[[-w*.62,FL*.92],[w*.62,FL*.92],[0,FL*.92+.35]],[0,0,.09])});
 part('bp_attic'+n,'一段下げた屋根裏の壁(対辺'+n+'マス)','2段の壁の上。上に緑の帯','サン・ジョヴァンニ洗礼堂',B=>{ring(B,'marble|0.9',R,ra,0,0,8,{ph:G8,dref:1});ring(B,'marble',ra,ra,0,1.0,8,{ph:G8});ring(B,SERP,ra+.05,ra+.05,.75,1.0,8,{ph:G8})});
 part('bp_roof'+n,'低い八角錐の屋根(対辺'+n+'マス)','屋根裏の壁の上。軒の緑の帯・角の大理石の稜','サン・ジョヴァンニ洗礼堂',B=>{ring(B,'slate_blue',re,.95,0,rise,8,{ph:G8});ring(B,SERP,re,re,-.2,0,8,{ph:G8});ring(B,'marble|0.6',re,ra,-.2,-.2,8,{ph:G8,dref:-1});
  for(let i=0;i<8;i++){const t=G8+i*PI/4,c=Math.cos(t),z=Math.sin(t);rod(B,'marble',[re*c,.05,re*z],[.95*c,rise+.05,.95*z],.18,.12,'pxnx')}});
 part('bp_apse'+n,'四角い張り出し(スカルセッラ・対辺'+n+'マス)','西の面から外へ。平らな屋根','サン・ジョヴァンニ洗礼堂',B=>{const w=s*.85,h=FL*1.4,d=2.4;box(B,'marble',w,h,d,0,0,d/2,0,'bk');box(B,SERP,w+.06,.2,d+.06,0,h-.35,d/2,0,'bkt');
  box(B,'slate_blue',w+.3,.15,d+.3,0,h,d/2+.1,0,'k');face1(B,SERP,archPts(.8,1.5,3),[0,.6,d+.02])})}
part('bp_lantern','採光塔(ランタン)','屋根の頂。柱の間を暗く・小さな円すいの屋根','サン・ジョヴァンニ洗礼堂',B=>{ring(B,'marble|0.9',.95,.95,0,.3,8,{ph:G8});ring(B,'marble',.75,.75,.3,1.5,8,{ph:G8,ks:['marble','dark']});ring(B,'marble',.95,.1,1.5,2.4,8,{ph:G8})});
part('bp_crystal','頂の水晶','採光塔の上(異世界らしさ)','サン・ジョヴァンニ洗礼堂',B=>{ring(B,'ice',.08,.7,0,.9,6,{ks:['ice','ice|0.8']});ring(B,'ice',.7,.03,.9,3.2,6,{ks:['ice|0.85','ice']})});
part('bp_shard','角の小さな水晶','縞の角の上(異世界らしさ)','サン・ジョヴァンニ洗礼堂',B=>ring(B,'ice|0.9',.2,.02,0,1.0,4,{}));
// 12-14 部品を足す: 角の水晶の種類(1本・3本の群れ・高い六角)
part('bp_shardC','角の水晶の群れ(3本)','縞の角の上(角の水晶を種で選ぶ)。真ん中の1本と、外へ傾いた短い2本','サン・ジョヴァンニ洗礼堂',B=>{ring(B,'ice|0.9',.16,.02,0,.95,4,{});ring(B,'ice|0.8',.11,.02,0,.6,4,{ox:.25,cz:.05});ring(B,'ice',.11,.02,0,.55,4,{ox:-.22,cz:-.05})});
part('bp_shardT','角の高い六角の水晶','縞の角の上(角の水晶を種で選ぶ)。六角の柱に先のとがった頭','サン・ジョヴァンニ洗礼堂',B=>{ring(B,'ice|0.85',.16,.16,0,.95,6,{ks:['ice|0.85','ice']});ring(B,'ice',.16,.01,.95,1.45,6,{ks:['ice','ice|0.9']})});
// 12-14 足した部品は、組む決まりの最後に引くくじで選ぶ(前からのくじの順は変えないので、大きさ・2棟目などは前の種のまま)。
// 作業台の「種」(6段のひ孫の下)で切り替わり、#番地で同じ家が開く。組み合わせ表に選びを書くと、種2以降の「自動で組む」が止まるため(12-14 ユーザー「公開されるビューアの統一を守ること」)。
const kindOf=(v,a)=>a[Math.min(a.length-1,Math.floor(v*a.length))];
const baptistery=r=>{const n=r()<.5?3:4,{a,s,R,Hw}=bpDim(n),y0=.5,L=[{key:'bp_base'+n,x:0,y:0,z:0}],doors=[0];if(r()<.5)doors.push(2);if(r()<.5)doors.push(6);const apse=r()<.6;
 for(let i=0;i<8;i++){const t=TAU*i/8,cx=Math.sin(t)*a,cz=Math.cos(t)*a,P=(lx,ly)=>{const p=rotY([lx,0,0],t);return{x:cx+p[0],y:y0+ly,z:cz+p[2],ry:t}};
  L.push({key:'bp_wall'+n,...P(0,0)},{key:'bp_arcade'+n,...P(0,0)},{key:'bp_arcade'+n+'c',...P(0,FL)});if(doors.includes(i))L.push({key:'bp_door'+n,...P(0,0)});
  const k=P(s/2,Hw);L.push({key:'bp_shard',x:k.x,y:k.y,z:k.z})}
 if(apse)L.push({key:'bp_apse'+n,x:0,y:y0,z:-a,ry:PI});
 const yr=y0+Hw+1.0,rise=R*.36;L.push({key:'bp_attic'+n,x:0,y:y0+Hw,z:0},{key:'bp_roof'+n,x:0,y:yr,z:0},{key:'bp_lantern',x:0,y:yr+rise,z:0},{key:'bp_crystal',x:0,y:yr+rise+2.4,z:0});
 const W=2*(R+.7);return{L,size:{w:W,d:W+(apse?1.7:0),h:yr+rise+5.6},cz:apse?-.85:0}};
addHouse('f_crystal','水晶の家','魔法の村(手本=フィレンツェのサン・ジョヴァンニ洗礼堂。部品を決まりで組む: 対辺3か4マスの八角形・白い大理石の面に緑の帯と縞の角・下の段は大理石の盲アーチ3つ、上の段は水晶をはめた盲アーチ・戸は表と左右に半分ずつ・一段下げた屋根裏の壁・低い八角錐の屋根と採光塔・6割の家で西の張り出し・頂と角に水晶)',r=>{const o=baptistery(r),k=kindOf(r(),['bp_shard','bp_shardC','bp_shardT']);o.L.forEach(it=>{if(it.key==='bp_shard')it.key=k});return o});

// ---- 12) 獣の骨の家(手本: ウクライナのメジリチのマンモスの骨の住居。arch_db a104) ----
// 出典: 1965年に見つかった約1万5千年前の小屋4つ・骨は合わせて149本・赤い顔料(オーカー)で塗った頭骨(太鼓とされる)。
// [出典に無く未確認] 裾に下あごの骨を杉綾に積む・長い骨の骨組み・皮の覆い・牙2本のアーチの入口(12-12 の読み)。格子: 径2マス(4m)か3マス(6m)・骨の裾は1.2m(私の見立て)。
const BONE='plaster',HIDE='felt|0.62';
// 12-14 ユーザーの検索結果の写し(博物館の復元の小屋)と見比べて直した: 小屋は低く横に広い(幅:高さ≈2:1。前は高さ4.05mで縦長だった)・
// 下あごの裾の上に長い骨を縦に立て並べた壁・屋根は皮の上に牙を弓なりに渡して押さえる(前は1本4.8mのまっすぐな骨で、そんな長い骨は無い)。
const mbH=R=>1.3+R*.55;
const mbPf=H=>[[1,1.2],[.86,1.2+(H-1.2)*.45],[.55,1.2+(H-1.2)*.8],[.05,H]];
for(const n of[2,3]){const R=n*C/2,H=mbH(R),gap=.55/R,pf=mbPf(H);
 part('mb_jaws'+n,'下あごの骨の杉綾の裾(径'+n+'マス)','向きを段ごとに変えて3段・内に土・表に戸口のすき間','マンモスの骨の住居',B=>{const m=Math.round(TAU*R/.62),rows=3,rh=.4;
  ring(B,'earth',R-.04,R-.1,0,rows*rh,Math.max(10,n*6),{a0:PI/2+gap,a1:PI/2-gap+TAU});
  for(let j=0;j<rows;j++)for(let i=0;i<m;i++){const t=TAU*(i+.5)/m;if(Math.abs(((t-PI/2+PI)%TAU+TAU)%TAU-PI)<gap+.12)continue;const w=.27/R,sl=(j%2?1:-1)*.16/R,y0=j*rh,y1=y0+rh+.06,
   P=(tt,y,rr)=>[rr*Math.cos(tt),y,rr*Math.sin(tt)];quad(B,(i+j)%2?BONE:BONE+'|0.85',P(t-w,y0,R),P(t+w,y0,R),P(t+w+sl,y1,R+.1),P(t-w+sl,y1,R+.1),[0,y0+.2,0])}});
 // 牙の骨組み: 皮の面に沿って弓なりに8本。牙は先へ細る(太さ0.17→0.08m)。長さは径3マスで約3.9m(大きなマンモスの牙は約4mまで)・径2マスで約2.6m
 part('mb_frame'+n,'牙の骨組み(径'+n+'マス)','皮の上に牙を弓なりに8本渡して押さえる。頂で先が寄り合う','マンモスの骨の住居',B=>{
  const Q=[[R+.14,1.15],[R*pf[1][0]+.14,pf[1][1]],[R*pf[2][0]+.14,pf[2][1]],[.3,H+.05],[.05,H+.3]],W=[.17,.15,.12,.08];
  for(let i=0;i<8;i++){const t=TAU*(i+.5)/8,c=Math.cos(t),z=Math.sin(t);for(let j=0;j<4;j++)rod(B,BONE+'|1.05',[Q[j][0]*c,Q[j][1],Q[j][0]*z],[Q[j+1][0]*c,Q[j+1][1],Q[j+1][0]*z],W[j],W[j],j?'nx':'')}});
 // 骨の壁: 下あごの裾の上に、長い骨(脚の骨。長さ1.0〜1.3m)を皮に立てかけて縦に並べる。2本に1本は端のふくらみ(関節)を上に
 part('mb_bones'+n,'長い骨を縦に並べた壁(径'+n+'マス)','下あごの裾の上。皮に立てかけて並べる','マンモスの骨の住居',B=>{const m=Math.round(TAU*R/.5),ry=(y)=>R*(1-(1-pf[1][0])*(y-1.2)/(pf[1][1]-1.2))+.08+.08;
  for(let i=0;i<m;i++){const t=TAU*(i+.5)/m;if(Math.abs(((t-PI/2+PI)%TAU+TAU)%TAU-PI)<gap+.2)continue;const c=Math.cos(t),z=Math.sin(t),L=i%2?1.0:1.3,y0=1.12,y1=Math.min(y0+L,pf[1][1]+.15),r0=R+.12,r1=ry(y1);
   rod(B,BONE+(i%3?'|0.92':''),[r0*c,y0,r0*z],[r1*c,y1,r1*z],.15,.12,'nx');if(!(i%2))rod(B,BONE,[r1*c,y1-.12,r1*z],[r1*c*1.005,y1+.06,r1*z*1.005],.24,.2,'')}});
 part('mb_hide'+n,'皮の覆い(径'+n+'マス)','骨組みの下を3段に覆う','マンモスの骨の住居',B=>{
  for(let i=0;i<3;i++)ring(B,HIDE,R*pf[i][0]+.08,R*pf[i+1][0]+.08,pf[i][1],pf[i+1][1],10,{ks:[HIDE,'felt|0.55','felt|0.7']})})}
part('mb_porch','皮で覆った短い入口','戸口から表へ1.2m。奥に暗い戸口','マンモスの骨の住居',B=>{const w=.55,h=1.45,d=1.2,N=4,ref=[0,.3,d/2];
 for(let i=0;i<N;i++){const a0=PI*i/N,a1=PI*(i+1)/N,p=(a,z)=>[w*Math.cos(a),.15+(h-.15)*Math.sin(a),z];quad(B,HIDE,p(a0,0),p(a0,d),p(a1,d),p(a1,0),ref)}
 face1(B,'dark',archPts(.9,1.4,3),[0,0,.02])});
part('mb_tusk','マンモスの牙(片側)','入口の前に向かい合わせて立てる(反対側は向きを半周回す)','マンモスの骨の住居',B=>{const N=5,P=i=>{const f=i/N;return[.85-.8*Math.sin(f*PI/2)**1.4,2.3*Math.sin(f*PI*.55)/Math.sin(PI*.55),0]};
 for(let i=0;i<N;i++){const w=.2*(1-i/N)+.06;rod(B,BONE+'|1.05',P(i),P(i+1),w,w,i?'nx':'')}});
part('mb_skull','マンモスの頭骨','入口の脇。赤い顔料の印','マンモスの骨の住居',B=>{box(B,BONE+'|0.95',.75,.6,.85,0,0,0);box(B,BONE,.6,.35,.5,0,.6,-.1,0,'b');
 [-.18,.18].forEach(x=>face1(B,'dark',[[-.08,-.06],[.08,-.06],[.08,.06],[-.08,.06]],[x,.4,.43]));box(B,'paint_red|0.7',.5,.08,.02,0,.2,.43,0,'bk')});
// ==== 12-14 部品の足りない家に部品を足す(ユーザー「部品不足だね」「骨のバリエーションもあるんじゃないの？」) ====
// 足した部品は、組む決まりの最後のくじ(作業台の「種」)で選ぶか、新しい置き場で使う。大きさ・色の違いは別の作業なのでここでは触らない。
// ---- 獣の骨の家: 骨の種類を増やす(メジリチの復元でも、肩甲骨・骨盤・牙つきの頭骨・横に積んだ長い骨が使われる) ----
const mbHideR=(R,pf,y)=>{for(let i=0;i<3;i++)if(y<=pf[i+1][1]){const f=(y-pf[i][1])/(pf[i+1][1]-pf[i][1]);return R*(pf[i][0]+(pf[i+1][0]-pf[i][0])*f)+.08}return R*pf[3][0]+.08};
for(const n of[2,3]){const R=n*C/2,H=mbH(R),gap=.55/R,pf=mbPf(H),inDoor=(t,w)=>Math.abs(((t-PI/2+PI)%TAU+TAU)%TAU-PI)<gap+w;
 // 肩甲骨: 皮の2段目の上に平たい三角の骨を寝かせて、皮が風でめくれないよう押さえる(牙と牙の間に1枚ずつ)
 part('mb_scap'+n,'皮を押さえる肩甲骨(径'+n+'マス)','皮の2段目の上。牙と牙の間に平たい肩甲骨を8枚寝かせる','マンモスの骨の住居',B=>{
  const y0=pf[1][1]+.05,y1=Math.min(pf[2][1]-.02,y0+.62),r0=mbHideR(R,pf,y0),r1=mbHideR(R,pf,y1),dl=Math.hypot(r1-r0,y1-y0),dr=(r1-r0)/dl,dy=(y1-y0)/dl,yc=(y0+y1)/2,rc=(r0+r1)/2;
  for(let i=0;i<8;i++){const t=TAU*i/8,c=Math.cos(t),s=Math.sin(t),nn=[dy*c,-dr,dy*s],cc=[(rc+.03*dy)*c,yc-.03*dr,(rc+.03*dy)*s],ux=[-s,0,c],uy=[dr*c,dy,dr*s];
   plate(B,BONE+(i%2?'|0.9':''),[[-.2,-.3],[.25,-.28],[.07,.28],[-.03,.31]],cc,ux,uy);
   rod(B,BONE+'|1.05',[cc[0]+uy[0]*-.22+nn[0]*.02,cc[1]-.22*uy[1]+nn[1]*.02,cc[2]+uy[2]*-.22+nn[2]*.02],[cc[0]+uy[0]*.24+nn[0]*.02,cc[1]+.24*uy[1]+nn[1]*.02,cc[2]+uy[2]*.24+nn[2]*.02],.05,.06,'')}});
 // 立てた下あごの骨: 杉綾の代わりに、あごを V の字に立てて2段に組む(下の段はあご先を下、上の段はあご先を上)
 part('mb_jawsV'+n,'下あごの骨を V に立てた裾(径'+n+'マス)','杉綾の裾の代わり(種で選ぶ)。あごを V の字に立てて2段に組み、内に土','マンモスの骨の住居',B=>{const m=Math.round(TAU*R/.62),rh=.6;
  ring(B,'earth',R-.04,R-.1,0,2*rh,Math.max(10,n*6),{a0:PI/2+gap,a1:PI/2-gap+TAU});
  for(let j=0;j<2;j++)for(let i=0;i<m;i++){const t=TAU*(i+(j?.5:0)+.5)/m;if(inDoor(t,.12))continue;const w=.3/R,y0=j*rh,rr=R+.05,P=(tt,y)=>[rr*Math.cos(tt),y,rr*Math.sin(tt)],k=(i+j)%2?BONE:BONE+'|0.85';
   if(j===0){rod(B,k,P(t,y0),P(t-w,y0+rh+.04),.16,.12,'pxnx');rod(B,k,P(t,y0),P(t+w,y0+rh+.04),.16,.12,'pxnx')}
   else{rod(B,k,P(t-w,y0),P(t,y0+rh),.16,.12,'pxnx');rod(B,k,P(t+w,y0),P(t,y0+rh),.16,.12,'pxnx')}}});
 // 横に積んだ長い骨: 縦に並べる壁の代わりに、脚の骨を横に寝かせて4段に積む(段ごとに半本ずらす)。端の関節のふくらみ付き
 part('mb_femurs'+n,'長い骨を横に積んだ壁(径'+n+'マス)','縦に並べる壁の代わり(種で選ぶ)。脚の骨(長さ約1.1m)を4段に積む','マンモスの骨の住居',B=>{const y0=1.14,y1=pf[1][1]+.05,rows=4,dh=(y1-y0)/rows;
  for(let j=0;j<rows;j++){const y=y0+dh*(j+.5),rr=mbHideR(R,pf,y)+.08,m=Math.max(6,Math.round(TAU*rr/1.1));for(let i=0;i<m;i++){const ta=TAU*(i+(j%2?.5:0))/m,tb=TAU*(i+1+(j%2?.5:0))/m;
   if(inDoor((ta+tb)/2,.25))continue;const A=[rr*Math.cos(ta),y,rr*Math.sin(ta)],Bp=[rr*Math.cos(tb),y,rr*Math.sin(tb)],k=BONE+((i+j)%3?'|0.92':'');
   rod(B,k,A,Bp,.13,.13,'pxnx');box(B,BONE,.2,.18,.2,A[0],y-.09,A[2],-ta,'b')}}})}
// 骨盤: 入口の脇に立てかける(翼のように広がる板に2つの穴)
part('mb_pelvis','マンモスの骨盤','入口の脇に立てる。翼のように広い骨に2つの穴','マンモスの骨の住居',B=>{
 plate(B,BONE+'|0.95',[[-.6,.05],[-.25,0],[0,.12],[.25,0],[.6,.05],[.55,.55],[.3,.8],[0,.6],[-.3,.8],[-.55,.55]],[0,0,0],X,[0,1,-.12]);
 [-.27,.27].forEach(x=>face1(B,'dark',[[-.1,-.09],[.1,-.09],[.12,.06],[0,.14],[-.12,.06]],[x,.38,-.035]));box(B,BONE,.3,.1,.25,0,0,-.04,0,'')});
// 頭骨の種類: 牙が付いたままの大きな頭骨 / 若いマンモスの小さな頭骨
part('mb_skullT','牙つきのマンモスの頭骨','入口の脇(頭骨を種で選ぶ)。前へ弓なりに出た牙2本と赤い印','マンモスの骨の住居',B=>{box(B,BONE+'|0.95',.9,.7,.95,0,0,0);ring(B,BONE,.5,.15,.7,1.05,8,{cap:true});
 [-.18,.18].forEach(x=>face1(B,'dark',[[-.08,-.06],[.08,-.06],[.08,.06],[-.08,.06]],[x,.45,.48]));box(B,'paint_red|0.7',.6,.08,.02,0,.22,.48,0,'bk');
 [-1,1].forEach(s=>{const P=[[s*.25,.25,.45],[s*.42,.12,1.0],[s*.5,.3,1.5],[s*.35,.75,1.8]];for(let i=0;i<3;i++)rod(B,BONE+'|1.05',P[i],P[i+1],.16-.03*i,.16-.03*i,'')})});
part('mb_skullY','若いマンモスの小さな頭骨','入口の脇(頭骨を種で選ぶ)。牙は無く、赤い印','マンモスの骨の住居',B=>{box(B,BONE+'|0.9',.5,.4,.55,0,0,0);ring(B,BONE+'|0.95',.28,.1,.4,.62,8,{cap:true});
 [-.12,.12].forEach(x=>face1(B,'dark',[[-.05,-.04],[.05,-.04],[.05,.04],[-.05,.04]],[x,.27,.28]));box(B,'paint_red|0.7',.34,.06,.02,0,.12,.28,0,'bk')});
const mammoth=r=>{const n=r()<.5?2:3,R=n*C/2,H=mbH(R),L=[{key:'mb_jaws'+n,x:0,y:0,z:0},{key:'mb_bones'+n,x:0,y:0,z:0},{key:'mb_frame'+n,x:0,y:0,z:0},{key:'mb_hide'+n,x:0,y:0,z:0},{key:'mb_porch',x:0,y:0,z:R-.1}];
 const zt=R+1.15;L.push({key:'mb_tusk',x:0,y:0,z:zt},{key:'mb_tusk',x:0,y:0,z:zt,ry:PI},{key:'mb_skull',x:-(R+.45)*Math.sin(.8),y:0,z:(R+.45)*Math.cos(.8),ry:-.8},{key:'mb_pelvis',x:(R+.45)*Math.sin(.8),y:0,z:(R+.45)*Math.cos(.8),ry:.8},{key:'mb_scap'+n,x:0,y:0,z:0});
 let w=2*R+1,d=2*R+2.2;if(r()<.4){const s=r()<.5?-1:1,x2=s*(R+2+1.4),z2=-1.2;L.push({key:'mb_jaws2',x:x2,y:0,z:z2,ry:s*.5},{key:'mb_bones2',x:x2,y:0,z:z2,ry:s*.5},{key:'mb_frame2',x:x2,y:0,z:z2},{key:'mb_hide2',x:x2,y:0,z:z2},{key:'mb_scap2',x:x2,y:0,z:z2},{key:'mb_porch',...((p)=>({x:x2+p[0],y:0,z:z2+p[2],ry:s*.5}))(rotY([0,0,C-.1],s*.5))});w+=2*C+1.4}
 return{L,size:{w,d,h:H+.5}}};
addHouse('f_bone','獣の骨の家','荒れ野の村(手本=ウクライナのメジリチのマンモスの骨の住居。部品を決まりで組む: 径2か3マスの円い小屋・下あごの骨を杉綾に3段積んだ裾・その上に長い骨を縦に並べた壁・皮の覆い3段・皮の上を押さえる牙8本の骨組み(高さは幅の半分ほど)・皮の短い入口・牙2本のアーチ・赤い印の頭骨・4割の家で小さな2棟目)',r=>{const o=mammoth(r),v=[r(),r(),r(),r(),r()],L=o.L,n=L[0].key.slice(-1);if(v[0]<.5)L[0].key='mb_jawsV'+n;if(v[1]<.5)L[1].key='mb_femurs'+n;
 L.forEach((it,i)=>{if(it.key==='mb_skull'){it.key=kindOf(v[2],['mb_skull','mb_skullT','mb_skullY']);if(it.key==='mb_skullT')it.ry-=.6/*牙を入口から外へ向ける*/}if(i>1&&it.key==='mb_jaws2'&&v[3]<.5)it.key='mb_jawsV2';if(i>1&&it.key==='mb_bones2'&&v[4]<.5)it.key='mb_femurs2'});return o});

// ---- 13) 逆さ舟の家(手本: イングランドのリンディスファーン城の逆さ舟の小屋。arch_db a105) ----
// 出典: 使わなくなったニシン漁の舟を逆さに伏せて小屋にした(ラッチェンス)・2006年の建て直しでは漁船を半分に切って据えた。
// [出典に無く未確認] 切り口を板でふさぎ戸をつける・低い石積みの台・重ね張りの外板とタール(12-12 の読み)。格子: 長さ4マス(8m)か5マス(10m)・幅は約3.4m(私の見立て)。
const UB={HW:1.7,HH:2.0,YB:.4};
const ubSec=(Lb,t)=>{const{HW,HH,YB}=UB,hw=HW*Math.pow(Math.sin(Math.min(1,t/.5)*PI/2),.7),hh=HH*(1+.25*(1-t)**2),yb=t<.35?YB*t/.35:YB;return{hw,hh,yb,z:-Lb/2+Lb*t}};
for(const m of[4,5]){const Lb=m*C;
 part('ub_hull'+m,'逆さに伏せた舟の外板(長さ'+m+'マス)','重ね張りの板を片側5段・へさきは細く高く','逆さ舟の小屋',B=>{const NS=8,NK=5;
  for(let i=0;i<NS;i++){const A=ubSec(Lb,i/NS),Bq=ubSec(Lb,(i+1)/NS);for(let k=0;k<NK;k++){const f0=k/NK,f1=(k+1)/NK,p=(S,f,sx)=>[sx*S.hw*Math.cos(f*PI/2),S.yb+S.hh*Math.sin(f*PI/2)+(k%2?.03:0),S.z];
   [-1,1].forEach(sx=>quad(B,k%2?'plank|0.5':'plank|0.42',p(A,f0,sx),p(Bq,f0,sx),p(Bq,f1,sx),p(A,f1,sx),[0,A.yb+.2,(A.z+Bq.z)/2]))}}});
 part('ub_keel'+m,'竜骨とへさき(長さ'+m+'マス)','伏せた舟の背と、地面へ下りるへさき','逆さ舟の小屋',B=>{const pts=[0,.25,.5,1].map(t=>{const S=ubSec(Lb,t);return[0,S.yb+S.hh+.06,S.z]});
  for(let i=0;i<3;i++)rod(B,'timber|0.4',pts[i],pts[i+1],.18,.12,'');rod(B,'timber|0.4',pts[0],[0,0,-Lb/2-.15],.16,.12,'')});
 part('ub_base'+m,'石積みの台(長さ'+m+'マス)','舟べりをのせる低い石積み','逆さ舟の小屋',B=>{const l=Lb*.65;box(B,'rubble',2*UB.HW+.25,UB.YB,l,0,0,Lb/2-l/2,0,'b')})}
part('ub_gable','切った船尾をふさぐ板の壁','船尾の切り口。タールを塗った板','逆さ舟の小屋',B=>{const{HW,HH,YB}=UB,P=[[HW,0],[HW,YB]];for(let i=1;i<=6;i++){const f=i/6;P.push([HW*Math.cos(f*PI/2),YB+HH*Math.sin(f*PI/2)])}
 for(let i=5;i>=0;i--){const f=i/6;P.push([-HW*Math.cos(f*PI/2),YB+HH*Math.sin(f*PI/2)])}P.push([-HW,0]);face1(B,'roof_dark',P,[0,0,0]);
 [-1,1].forEach(sx=>box(B,'timber|0.5',.1,YB+HH*.75,.06,sx*.9,0,.02,0,'bk'))});
part('ub_door','板の戸','船尾の壁の真ん中','逆さ舟の小屋',B=>{box(B,'door_wood',.85,1.8,.06,0,0,.05,0,'bk');box(B,'timber|0.6',1.05,.12,.1,0,1.8,.05,0,'bk')});
part('ub_win','小さな窓','船尾の壁','逆さ舟の小屋',B=>{box(B,'glass',.5,.45,.04,0,0,.05,0,'bk');box(B,'timber|0.6',.62,.08,.1,0,-.08,.06,0,'bk')});
part('ub_pipe','ストーブの煙突','伏せた舟の背から','逆さ舟の小屋',B=>{ring(B,'roof_dark',.1,.1,0,1.0,6,{});ring(B,'roof_dark',.2,.05,1.0,1.2,6,{})});
part('ub_step','戸の前の踏み石','戸口の前','逆さ舟の小屋',B=>box(B,'stone_cut',1.2,.18,.6,0,0,0));
// 12-14 部品を足す: 窓と戸の種類
part('ub_winR','丸い舷窓','船尾の壁(窓を種で選ぶ)。舟から外した丸い窓と真鍮の縁','逆さ舟の小屋',B=>{const N=8,P=r=>Array.from({length:N},(_,i)=>{const a=TAU*(i+.5)/N;return[r*Math.cos(a),.25+r*Math.sin(a)]});
 face1(B,'brass',P(.3),[0,0,.05]);face1(B,'glass',P(.22),[0,0,.07]);box(B,'timber|0.6',.62,.08,.1,0,-.08,.06,0,'bk')});
part('ub_doorH','上下に分かれた戸','船尾の壁の真ん中(戸を種で選ぶ)。上半分だけ開けられる馬屋の戸・黒い金具','逆さ舟の小屋',B=>{box(B,'door_wood',.85,.88,.06,0,0,.05,0,'bk');box(B,'door_wood|0.9',.85,.88,.06,0,.92,.05,0,'bk');
 [.25,.7,1.15,1.6].forEach(y=>box(B,'dark',.5,.05,.02,-.15,y,.09,0,'bk'));box(B,'timber|0.6',1.05,.12,.1,0,1.8,.05,0,'bk')});
const upturned=r=>{const m=r()<.5?4:5,two=r()<.4,L=[];const boat=(m,x,z,pipe)=>{const Lb=m*C,ze=z+Lb/2;
  L.push({key:'ub_base'+m,x,y:0,z},{key:'ub_hull'+m,x,y:0,z},{key:'ub_keel'+m,x,y:0,z},{key:'ub_gable',x,y:0,z:ze},{key:'ub_door',x:x-.35,y:0,z:ze},{key:'ub_win',x:x+.85,y:1.0,z:ze},{key:'ub_step',x:x-.35,y:0,z:ze+.35});
  if(pipe)L.push({key:'ub_pipe',x:x+.4,y:UB.YB+UB.HH*.92,z:z+Lb*.15})};
 boat(m,0,0,r()<.5);let w=2*UB.HW+.4;if(two){const s=r()<.5?-1:1;boat(4,s*(2*UB.HW+.8),(m-4)*C/2+.4,r()<.5);w+=2*UB.HW+.8}
 return{L,size:{w,d:m*C+1.2,h:UB.YB+UB.HH*1.25+.4}}};
addHouse('f_boat','逆さ舟の家','海辺の村(手本=イングランドのリンディスファーン城の逆さ舟の小屋。部品を決まりで組む: 長さ4か5マスの舟を伏せた重ね張りの外板・竜骨とへさき・石積みの台・切った船尾をふさぐ板の壁・戸と窓と踏み石・半分の家にストーブの煙突・4割の家で2艘目を並べる)',r=>{const o=upturned(r),w=kindOf(r(),['ub_win','ub_winR']),d=kindOf(r(),['ub_door','ub_doorH']);o.L.forEach(it=>{if(it.key==='ub_win')it.key=w;if(it.key==='ub_door')it.key=d});return o});

// ---- 14) 曲がった魔女の塔(手本: 中世の木骨造の張り出し(ジェッティ)。arch_db a23) ----
// 構法: 石の1階の上に木骨の階を積み、上の階ほど床梁の端を外へ突き出して壁を張り出す・張り出しの端を胴差し(ブレッサマー)で受け、角は斜めの竜骨梁(ドラゴンビーム)・
// 腕木で支える・柱を細かく立て並べ(クローズ・スタディング)間を漆喰で塗る。格子: 足元は2×2マス(4m角)・階ごとに張り出しで0.4m広がる(私の見立て)。
// 異世界らしさ=階ごとに少しずつねじれて傾き、とがった帽子の屋根が曲がる。
const CT_W=[40,44,48,52];// 階の幅(×0.1m)
part('ct_ground','石の1階(2×2マス)','荒石の台と切石の1階','木骨の張り出し',B=>{box(B,'rubble',4.3,PL,4.3,0,0,0);box(B,'stone_cut',4.0,FL,4.0,0,PL,0,0,'b')});
part('ct_door','板の戸と石の枠','1階の表','木骨の張り出し',B=>{box(B,'stone_cut|0.8',1.3,2.2,.12,0,0,.04,0,'bk');box(B,'door_wood',.95,1.95,.06,0,0,.1,0,'bk')});
part('ct_win','木の枠の窓','木骨の階の面','木骨の張り出し',B=>{box(B,'glass',.6,.8,.04,0,0,.03,0,'bk');box(B,'timber|0.55',.8,.1,.1,0,-.1,.05,0,'bk');box(B,'timber|0.55',.8,.1,.1,0,.8,.05,0,'bk')});
for(const wi of CT_W.slice(1)){const w=wi/10,h=w/2;
 part('ct_story'+wi,'木骨の階(幅'+w+'m)','漆喰の壁に細かく立て並べた柱・中ほどと上の横木・角の柱','木骨の張り出し',B=>{box(B,'plaster',w,FL,w,0,0,0,0,'');
  for(let f=0;f<4;f++){const ry=f*PI/2,ns=Math.round(w/.5),P=(x,y,z)=>rotY([x,y,z],ry),ref=P(0,FL/2,0);
   for(let i=0;i<ns;i++){const x=-h+.25+i*(w-.5)/(ns-1);quad(B,'timber|0.55',P(x-.06,0,h+.02),P(x+.06,0,h+.02),P(x+.06,FL,h+.02),P(x-.06,FL,h+.02),ref)}
   [.95,FL-.12].forEach(y=>quad(B,'timber|0.5',P(-h,y,h+.03),P(h,y,h+.03),P(h,y+.14,h+.03),P(-h,y+.14,h+.03),ref))}
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>box(B,'timber|0.5',.2,FL,.2,a*(h-.06),0,b*(h-.06),0,'bt'))});
 part('ct_jetty'+wi,'張り出し(幅'+w+'m)','突き出た床梁の端・胴差し・角の竜骨梁・腕木','木骨の張り出し',B=>{const lw=w-.4,lh=lw/2;
  for(let f=0;f<4;f++){const ry=f*PI/2,R=(p)=>rotY(p,ry);
   for(let i=-1;i<=1;i++){const c=R([i*h*.55,-.12,lh+.1]);obox(B,'timber|0.6',c,R([.09,0,0]),[0,.1,0],R([0,0,.22]),'k')}
   const bc=R([0,.12,h-.08]);obox(B,'timber|0.45',bc,R([h,0,0]),[0,.12,0],R([0,0,.1]),'k');
   rod(B,'timber|0.5',R([0,-1.1,lh]),R([0,-.05,h-.1]),.14,.12,'pxnx')}
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>rod(B,'timber|0.6',[a*lh*.6,-.1,b*lh*.6],[a*(h-.02),-.1,b*(h-.02)],.2,.2,'nx'))});
 part('ct_roof'+wi,'曲がったとんがり屋根(幅'+w+'m)','階の上の八角のとんがり屋根・軒裏・頂の金具','木骨の張り出し',B=>{const r0=w*.75+.3,H=w*1.45,N=5,lean=w*.32,f=i=>i/N,lx=v=>lean*v*v,rr=v=>r0*(1-v)**1.1+.03;
  for(let i=0;i<N;i++){const v0=f(i),v1=f(i+1);ring(B,i%2?'slate_blue|0.85':'slate_blue',rr(v0),rr(v1),H*v0,H*v1,8,{cx:lx(v0),ox:lx(v1)-lx(v0),ph:G8})}
  ring(B,'timber|0.45',r0,w*.55,0,0,8,{ph:G8,dref:-1});ring(B,'brass',.06,.06,H,H+.6,4,{cx:lx(1)});ring(B,'brass',.16,.01,H+.6,H+.95,4,{cx:lx(1)})})}
// 12-14 部品を足す: 窓の種類(よろい戸を開いた窓・張り出した出窓)
part('ct_winS','よろい戸を開いた窓','木骨の階の面(窓を種で選ぶ)。左右に板のよろい戸','木骨の張り出し',B=>{box(B,'glass',.6,.8,.04,0,0,.03,0,'bk');box(B,'timber|0.55',.8,.1,.1,0,-.1,.05,0,'bk');box(B,'timber|0.55',.8,.1,.1,0,.8,.05,0,'bk');
 [-1,1].forEach(s=>{box(B,'door_wood|0.85',.32,.8,.04,s*.5,0,.05,0,'bk');[.2,.6].forEach(y=>box(B,'dark',.3,.03,.02,s*.5,y,.08,0,'bk'))})});
part('ct_winB','張り出した出窓','木骨の階の面(窓を種で選ぶ)。腕木2本にのる小さな出窓と板の屋根','木骨の張り出し',B=>{const d=.4;box(B,'timber|0.55',.9,.1,d,0,-.1,d/2,0,'');box(B,'glass',.7,.7,.03,0,0,d-.02,0,'bk');
 [-1,1].forEach(s=>{box(B,'timber|0.55',.08,.8,d,s*.41,0,d/2,0,'b');rod(B,'timber|0.5',[s*.3,-.55,.02],[s*.3,-.1,d-.05],.08,.08,'')});
 obox(B,'roof_dark',[0,.86,d/2],[.5,0,0],[0,.08,0],[0,-.06,d/2+.05],'')});
const jettyTower=r=>{const ns=1+Math.floor(r()*3),L=[{key:'ct_ground',x:0,y:0,z:0},{key:'ct_door',x:-.6,y:PL,z:2.0}],d=r()<.5?-1:1;let ry=0,ox=0,oz=0;
 for(let k=1;k<=ns;k++){ry+=d*(.06+r()*.07);ox+=d*(.12+r()*.16);oz+=(r()-.5)*.2;const wi=CT_W[k],h=wi/20,y=PL+k*FL,at=(lx,ly,lz,extra={})=>{const p=rotY([lx,0,lz],ry);return{x:ox+p[0],y:y+ly,z:oz+p[2],ry,...extra}};
  L.push({key:'ct_story'+wi,...at(0,0,0)},{key:'ct_jetty'+wi,...at(0,0,0)},{key:'ct_win',...at(k%2?-.7:.7,.9,h+.02)});
  const ps=rotY([h+.02,0,k%2?.5:-.5],ry);L.push({key:'ct_win',x:ox+ps[0],y:y+.9,z:oz+ps[2],ry:ry+PI/2})}
 const wt=CT_W[ns],y=PL+(ns+1)*FL;L.push({key:'ct_roof'+wt,x:ox,y,z:oz,ry:ry+d*.2});
 const w=wt/10;return{L,size:{w:w*1.5+Math.abs(ox)+1,d:w*1.5+1,h:y+w*1.45+1}}};
addHouse('f_crooked','曲がった魔女の塔','魔法の村(手本=中世の木骨造の張り出し(ジェッティ)。部品を決まりで組む: 石の1階(2×2マス)・木骨の階1〜3(上ほど張り出して0.4mずつ広がる・細かく立て並べた柱と漆喰)・張り出しごとに床梁の端と胴差しと角の竜骨梁と腕木・階ごとに少しねじれて傾く・曲がったとんがり屋根と頂の金具)',r=>{const o=jettyTower(r),w=kindOf(r(),['ct_win','ct_winS','ct_winB']);o.L.forEach(it=>{if(it.key==='ct_win')it.key=w});return o});

// ---- 15) かぼちゃの家(手本: カメルーンのムスグムの土の家。arch_db a96) ----
// 構法: 泥と茅と水だけで、泥を約0.5mずつ螺旋に積み上げた砲弾形の殻(懸垂線の形)・外の面の凸の模様が足場になる・
// 家と家を茅の塀でつないで一家の囲いにする・高さ約9m(出典)。[出典に無く未確認] 浮き彫りが逆V字の形・戸口が鍵穴の形(12-12 の読み)。
// 格子: 主の殻は径3マス(6m)・高さ約9m、小さな殻は径2マス・2階分(私の見立て)。
// 異世界らしさ=主の殻を橙に塗ってかぼちゃのように筋を立て、頂にへたをのせる。
// 12-14 ユーザーの検索結果の写し(かぼちゃの家の絵)と見比べて直した: 前は高さ9mの縦長の砲弾形で、かぼちゃに見えなかった。
// 絵のかぼちゃの家は横に張った丸い形(幅が高さより少し広い・一番太いのは下から4割の高さ・頂はくぼんでへた)で、縦の筋が深い・丸い小窓・木の戸と踏み段。
// 土の殻を螺旋に積む作りはムスグムのまま。裾から一番太い所までの張り出しは半径の15%(壁は外へ約13度傾く。裾を厚くした土の殻で無理の無い範囲=私の見立て)。
// 逆V字の浮き彫り(ムスグムの足がかり)は、塗らない土の脇の殻だけに残す。
const pkR=(R,f)=>f<=.38?R*(.85+.15*Math.sin(f/.38*PI/2)):R*Math.sqrt(Math.max(0,1-((f-.38)/.62)**2));
const PKD={L:[3,5.8],M:[2,4.0]},PK_RIB=1.1,PK_DIP=.3;// 筋の出っ張り(谷に対する山の半径の比)・頂のくぼみの深さ
const pkDome=(B,k,R,H,rows,N)=>{const top=[0,H-PK_DIP,0];for(let i=0;i<rows;i++){const f0=i/rows,f1=(i+1)/rows;for(let j=0;j<N;j++){const a0=TAU*j/N,a1=TAU*(j+1)/N,q=(f,a,jj)=>{const r=pkR(R,f)*(jj%2?1:PK_RIB);return[r*Math.cos(a),H*f,r*Math.sin(a)]},ref=[0,H*(f0+f1)/2-.5,0];
 const kk=j%2?k:k+'|0.9';if(f1>=1)B.push(kk,q(f0,a0,j),q(f0,a1,j+1),top,ref);else quad(B,kk,q(f0,a0,j),q(f0,a1,j+1),q(f1,a1,j+1),q(f1,a0,j),ref)}}};
// 殻の面の傾き(高さ y での、山の筋の面の外への傾き。正=上が外へ)
const pkTilt=(R,H,y0,y1)=>Math.atan(PK_RIB*(pkR(R,y1/H)-pkR(R,y0/H))/(y1-y0));
part('pk_domeL','筋を立てた大きな殻(径3マス・高さ5.8m)','主の家。横に張ったかぼちゃの形・12本の深い筋・頂はくぼむ。橙に塗る(異世界らしさ)','ムスグムの土の家',B=>pkDome(B,'paint_orange',...PKD.L,9,24));
part('pk_domeM','筋を立てた小さな殻(径2マス・高さ4m)','脇の家。かぼちゃの形。橙に塗る','ムスグムの土の家',B=>pkDome(B,'paint_orange',...PKD.M,7,20));
part('pk_domeMm','土のままの小さな殻(径2マス・高さ4m)','脇の家。塗らない土','ムスグムの土の家',B=>pkDome(B,'mud',...PKD.M,7,20));
for(const[k,nm]of[['paint_orange|0.55','pk_v'],['mud|0.7','pk_vm']])part(nm,'逆V字の浮き彫り'+(nm==='pk_vm'?'(土)':''),'殻の外の足がかり(形は未確認)','ムスグムの土の家',B=>{const ref=[0,.1,-1],w=.07;
 [-1,1].forEach(s=>quad(B,k,[s*.32,0,.1],[s*(.32-w*1.6),0,.1],[0,.38-w*1.6,.1],[0,.38,.1],ref))});
part('pk_door','鍵穴の形の戸口','脇の殻の表','ムスグムの土の家',B=>{const P=[[-.35,0],[.35,0],[.22,1.15]];for(let i=1;i<8;i++){const a=-PI*.3+PI*1.6*i/8;P.push([.45*Math.cos(a),1.5+.45*Math.sin(a)])}P.push([-.22,1.15]);
 face1(B,'mud|0.7',P.map(([x,y])=>[x*1.25,y*1.08-.03]),[0,0,.02]);face1(B,'dark',P,[0,0,.05])});
// 主の殻の戸(絵の形): 上が半円の木の戸・まわりに木の枠・取っ手。殻の面に沿わせて置く
part('pk_doorW','上が丸い木の戸と枠','主の殻の表(12-14 写しの絵に合わせて)','ムスグムの土の家',B=>{const aw=1.1,h=2.1;face1(B,'timber|0.55',archPts(aw+.3,h+.15,4),[0,0,.03]);
 face1(B,'door_wood',archPts(aw,h,4),[0,0,.07]);for(let i=1;i<4;i++)box(B,'timber|0.5',.04,h*.78,.03,-aw/2+aw*i/4,.05,.085,0,'bk');box(B,'brass',.08,.08,.06,aw*.32,1.0,.1,0,'bk')});
part('pk_win','丸い小窓','殻の面。木の枠に暗い窓(12-14 写しの絵に合わせて)','ムスグムの土の家',B=>{const N=8,P=r=>Array.from({length:N},(_,i)=>{const a=TAU*(i+.5)/N;return[r*Math.cos(a),r*Math.sin(a)]});
 face1(B,'timber|0.55',P(.42),[0,0,.03]);face1(B,'dark',P(.3),[0,0,.06]);box(B,'timber|0.5',.05,.6,.03,0,-.3,.075,0,'bk');box(B,'timber|0.5',.6,.05,.03,0,-.025,.075,0,'bk')});
part('pk_step','石の踏み段(2段)','主の戸の前','ムスグムの土の家',B=>{box(B,'stone_cut',1.6,.15,.9,0,0,0);box(B,'stone_cut|0.9',1.3,.15,.45,0,.15,-.2,0,'b')});
part('pk_stalk','へた','主の殻の頂のくぼみ(異世界らしさ)','ムスグムの土の家',B=>{ring(B,'leaf|0.6',.28,.17,0,.9,6,{ox:.18,cap:true});plate(B,'leaf|0.8',[[0,0],[.9,.25],[1.2,.05],[.8,-.2]],[.15,.6,0],X,[0,.5,.86])});
part('pk_wall','茅の塀(1マス)','殻と殻をつなぐ囲い。杭に茅を束ねる','ムスグムの土の家',B=>{box(B,'thatch',C,1.7,.25,0,0,0,0,'b');[-1,1].forEach(s=>box(B,'timber|0.6',.1,1.9,.1,s*(C/2-.05),0,.15,0,'b'))});
// 逆V字は筋(殻の出っ張った縦の線)の上に、段ごとに置く。殻の土を盛り上げた浮き彫りなので、殻の面に埋める(12-14 検査 K1: 0.03m 浮いていたのを直す)。傾きは殻の面の傾きに合わせる。表の戸口の上の低い段は空ける
const pkPlace=(L,key,R,H,N,cx,cz,face=PI/2)=>{[.12,.3,.48,.64].forEach(f=>{const rr=pkR(R,f)*PK_RIB-.08,df=.02,sl=PK_RIB*(pkR(R,f+df)-pkR(R,f-df))/(2*df*H);
 for(let j=0;j<N;j+=2){const t=TAU*j/N;if(Math.abs(((t-face+PI)%TAU+TAU)%TAU-PI)<.45&&f<.35)continue;L.push({key,x:cx+rr*Math.cos(t),y:H*f,z:cz+rr*Math.sin(t),ry:PI/2-t,rx:Math.atan(sl)})}})};
// 戸口は殻の面に沿わせる(山の筋の上。裾で外へ張る殻なので上を外へ傾ける)
const pkDoor=(R,H)=>({r:R*.85*PK_RIB+.02,rx:pkTilt(R,H,0,1.95)});
// 12-14 部品を足す: 地面をはうつると葉(新しい置き場)・窓の種類(葉の形の枠の窓)
part('pk_vine','地面をはうつると葉','主の殻の裾。巻いたつるに大きな葉3枚と小さな実(異世界らしさ)','ムスグムの土の家',B=>{const P=[[0,.06,0],[.5,.08,.25],[1.0,.1,.1],[1.35,.12,.45],[1.2,.14,.85],[.85,.12,.95]].map(q=>[q[0]*1.3,q[1],q[2]*1.3]);
 for(let i=0;i<P.length-1;i++)rod(B,'leaf|0.55',P[i],P[i+1],.07,.07,'');
 [[.6,0,.65,.3],[1.45,0,1.0,-.5],[1.2,0,.05,1.2]].forEach(([x,y,z,a])=>{const ux=[Math.cos(a),0,-Math.sin(a)],uy=[Math.sin(a)*.8,.6,Math.cos(a)*.8];plate(B,'leaf|0.75',[[0,-.05],[.35,.2],[.3,.55],[0,.7],[-.3,.55],[-.35,.2]].map(q=>[q[0]*1.6,q[1]*1.6]),[x,.05,z],ux,uy)});
 ring(B,'paint_orange',.3,.1,0,.42,8,{cx:2.0,cz:.95,cap:true})});
part('pk_winL','葉の形の枠の窓','殻の面(窓を種で選ぶ)。先のとがった葉の形の木の枠に暗い窓','ムスグムの土の家',B=>{const N=10,P=(w,h)=>Array.from({length:N},(_,i)=>{const a=TAU*i/N,c=Math.cos(a);return[w*Math.sin(a)*Math.abs(Math.sin(a))**.2,h*c]});
 face1(B,'timber|0.55',P(.42,.6),[0,0,.03]);face1(B,'dark',P(.3,.46),[0,0,.05]);box(B,'timber|0.5',.04,.9,.03,0,-.45,.06,0,'bk')});
const musgum=r=>{const[RL,HL]=PKD.L,[RM,HM]=PKD.M,dl=pkDoor(RL,HL),L=[{key:'pk_domeL',x:0,y:0,z:0},{key:'pk_stalk',x:0,y:HL-PK_DIP-.1,z:0},{key:'pk_doorW',x:0,y:0,z:dl.r,rx:dl.rx},{key:'pk_step',x:0,y:0,z:dl.r+.3}];
 // 丸い小窓: 戸の左右の斜め前、下から半分の高さ(殻の山の筋の上に、面の傾きに合わせて埋める)
 [-1,1].forEach(s=>{const y=2.9,t=PI/2+s*TAU*2/12,rr=pkR(RL,y/HL)*PK_RIB-.02;L.push({key:'pk_win',x:rr*Math.cos(t),y,z:rr*Math.sin(t),ry:PI/2-t,rx:pkTilt(RL,HL,y-.4,y+.4)})});
 const sides=r()<.35?[-1,1]:[r()<.5?-1:1];let xm=RL*1.1;
 // 脇の殻は主の殻の斜め後ろ(表から見て左右の奥)に置く。殻と殻のすき間は約1m
 sides.forEach(s=>{const mud=r()<.5,ds=(RL+RM)*PK_RIB+1.0,cx=s*ds*Math.sin(1.0),cz=-ds*Math.cos(1.0),dm=pkDoor(RM,HM),t=PI/2-s*.9;L.push({key:mud?'pk_domeMm':'pk_domeM',x:cx,y:0,z:cz});if(mud)pkPlace(L,'pk_vm',RM,HM,20,cx,cz,t);
  L.push({key:'pk_door',x:cx+Math.cos(t)*dm.r,y:0,z:cz+Math.sin(t)*dm.r,ry:PI/2-t,rx:dm.rx});
  // 土の塀: 主の殻と脇の殻の間のすき間に、2つの殻の中心を結ぶ向きで1マス
  const l=Math.hypot(cx,cz),ux=cx/l,uz=cz/l,m=(RL*PK_RIB+(l-RM*PK_RIB))/2;L.push({key:'pk_wall',x:ux*m,y:0,z:uz*m,ry:Math.atan2(-uz,ux)});xm=Math.max(xm,Math.abs(cx)+RM*1.1)});
 const zb=Math.max(RL*1.1,ds0(RL,RM));return{L,size:{w:2*xm+.8,d:RL*1.1+zb+1.4,h:HL+.6},cz:(RL*1.1+.6-zb)/2}};
const ds0=(RL,RM)=>((RL+RM)*PK_RIB+1.0)*Math.cos(1.0)+RM*1.1;
addHouse('f_pumpkin','かぼちゃの家','どの村にも(手本=カメルーンのムスグムの土の家。部品を決まりで組む: 主は径3マス・高さ5.8mの横に張ったかぼちゃの形の殻(12本の深い筋・頂のくぼみにへた)を橙に塗る・上が丸い木の戸と石の踏み段・丸い小窓2つ・斜め後ろに径2マスの小さな殻1〜2(半分は土のままで逆V字の浮き彫り)・茅の塀でつなぐ)',r=>{const o=musgum(r),w=kindOf(r(),['pk_win','pk_winL']);o.L.forEach(it=>{if(it.key==='pk_win')it.key=w});o.L.push({key:'pk_vine',x:1.4,y:0,z:2.0,ry:20*PI/180});return o});
