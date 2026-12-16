// 城の部品キット 第1便(12-14・項目 c-castle と m-unity)。
// 12-14 ユーザー「次に城の部品作成をする。今の城では全然、足りない。そこで城についてもっと十分な部品作成を行いたい。
//   また、より多くの部品を作ってさらなる複雑化を図りたい。」への対応。
// いまの城(castle_build2.js)の77種は「城壁の一間・塔・門」など建物の単位(段2)を直に作っていて、Unity 式の段1の部品が無かった。
// ここでは決定済みの部品の仕様(parts_spec.html 0章・m-partspec 12-14 02:17)に沿って、城の段1の部品(ck_)と、
// 部品だけで組む城の建物(cb_。組む決まり=組み合わせ表を作る道具)を足す。既存の部品・城の生成は変えない(足すだけ)。
// 手本: 英語版 Wikipedia の本文(Curtain wall・Battlement・Merlon・Machicolation・Hoarding・Bartizan・Arrowslit・Gatehouse・
//   Barbican・Keep)で読んだ構法と寸法の目安。写真は通信設定で開けないので見ていない。寸法は私の見立て(仮)。
// 約束: 単位m・+Y が上・表(城の外)は +Z・材料は共通の表(parts_common.js)のキーで塗る。
//   石の面は stone_cut(壁)・rubble(根元・上面・持ち送り)・屋根は slate。この3つは城の文化で差し替える(castleCulture)。
//   外から見える面だけを作る(塔の内側・隠れる底は作らない)。開口は奥行きのある四角やアーチの穴で、奥を dark でふさぐ。
//   城壁の一間=長さ4m・厚さ2m・1段の高さ4m。原点=壁の厚みの真ん中・下の端の真ん中。歩廊の部品の原点=歩廊の床の高さ。
//   丸い塔・四角い塔・八角の塔・天守の原点=塔の真ん中・その段の下の端。屋根・胸壁は歩廊の床の高さ。
import {box,rod,ring,plate,X,Y,part,addHouse,assemble} from './fantasy_kit1.js';
import {CULTURES as CS} from './castle_style.js';
import {TEX_MATERIAL} from './castle_meta.js';

const PI=Math.PI,TAU=PI*2;
const LW=4,WT=2,SH=4,PT=.6,PB=1.0;// 一間の長さ・壁の厚さ・1段の高さ・胸壁の厚さ・胸壁の腰の高さ
const MW='城の部品: 城壁',MR='城の部品: 丸い塔',MS='城の部品: 四角い塔',MO='城の部品: 八角の塔',MK='城の部品: 天守',MG='城の部品: 門と橋',MH='城の部品: 館と礼拝堂',MD='城の部品: 張り出し小塔と飾り',MY='城の部品: 中庭';

// ==================== 形の道具(面に穴をあける・押し出す) ====================
// 枠 f={o,u,v,n}: 面の上の点 (a,b) と面からの出 c を、世界の座標にする
const F=(o,u,v,n)=>({o,u,v,n});
const P=(f,a,b,c=0)=>[f.o[0]+f.u[0]*a+f.v[0]*b+f.n[0]*c,f.o[1]+f.u[1]*a+f.v[1]*b+f.n[1]*c,f.o[2]+f.u[2]*a+f.v[2]*b+f.n[2]*c];
const area=(a,b,c)=>{const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],g=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];return Math.hypot(e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0])};
const tri=(B,k,a,b,c,ref)=>{if(area(a,b,c)>1e-7)B.push(k,a,b,c,ref)};
const quad=(B,k,a,b,c,d,ref)=>{tri(B,k,a,b,c,ref);tri(B,k,a,c,d,ref)};
// 穴: {u0,u1,v0,v1}=四角、{u0,u1,v0,vs,a:'r'}=半円のアーチ(vs=起点の高さ)、a:'p'=尖頭アーチ(二心)
function topAt(h,x){if(!h.a)return h.v1;const w=h.u1-h.u0,c=(h.u0+h.u1)/2;
 if(h.a==='r'){const r=w/2,d=x-c;return h.vs+Math.sqrt(Math.max(0,r*r-d*d))}
 const cx=x<=c?h.u1:h.u0,d=x-cx;return h.vs+Math.sqrt(Math.max(0,w*w-d*d))}
// 穴のある平らな面(f の上、u0..u1 × v0..v1、出 w)。縦の帯に切って、穴の無い所だけ四角(台形)を張る。s=-1 で裏を向く
function wallFace(B,k,f,U0,U1,V0,V1,H=[],w=0,s=1){const xs=new Set([U0,U1]);
 for(const h of H){xs.add(h.u0);xs.add(h.u1);if(h.a)for(let i=1;i<8;i++)xs.add(h.u0+(h.u1-h.u0)*i/8)}
 const S=[...xs].filter(x=>x>=U0-1e-9&&x<=U1+1e-9).sort((a,b)=>a-b),ref=P(f,(U0+U1)/2,(V0+V1)/2,w-s);
 for(let i=0;i+1<S.length;i++){const xa=S[i],xb=S[i+1];if(xb-xa<1e-6)continue;const xm=(xa+xb)/2,hs=H.filter(h=>h.u0<=xm&&h.u1>=xm).sort((a,b)=>a.v0-b.v0);
  let la=V0,lb=V0;for(const h of hs){if(h.v0>la+1e-6||h.v0>lb+1e-6)quad(B,k,P(f,xa,la,w),P(f,xb,lb,w),P(f,xb,Math.max(lb,h.v0),w),P(f,xa,Math.max(la,h.v0),w),ref);
   la=Math.max(la,topAt(h,xa));lb=Math.max(lb,topAt(h,xb))}
  if(V1>la+1e-6||V1>lb+1e-6)quad(B,k,P(f,xa,la,w),P(f,xb,lb,w),P(f,xb,V1,w),P(f,xa,V1,w),ref)}}
function outline(h){if(!h.a)return[[h.u0,h.v0],[h.u1,h.v0],[h.u1,h.v1],[h.u0,h.v1]];const O=[[h.u0,h.v0],[h.u1,h.v0]];
 for(let i=8;i>=0;i--){const x=h.u0+(h.u1-h.u0)*i/8;O.push([x,topAt(h,x)])}return O}
// 穴のふち(奥行き d)。bottom=false で下のふち(敷居)を作らない
function reveal(B,k,f,h,d,w=0,bottom=true){const O=outline(h),c=[(h.u0+h.u1)/2,(h.v0+(h.a?h.vs:h.v1))/2];
 for(let i=0;i<O.length;i++){if(i===0&&!bottom)continue;const a=O[i],b=O[(i+1)%O.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6)continue;
  const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],dx=m[0]-c[0],dy=m[1]-c[1],l=Math.hypot(dx,dy)||1;
  quad(B,k,P(f,a[0],a[1],w),P(f,b[0],b[1],w),P(f,b[0],b[1],w-d),P(f,a[0],a[1],w-d),P(f,m[0]+dx/l,m[1]+dy/l,w-d/2))}}
// 穴の形の板(奥の暗がり・戸の板)。表(+n)を向く
function fill(B,k,f,h,w,s=1){const O=outline(h),c=[(h.u0+h.u1)/2,(h.v0+(h.a?h.vs:h.v1))/2];for(let i=0;i<O.length;i++){const a=O[i],b=O[(i+1)%O.length];tri(B,k,P(f,c[0],c[1],w),P(f,a[0],a[1],w),P(f,b[0],b[1],w),P(f,c[0],c[1],w-s))}}
const hole=(B,k,f,h,d,o={})=>{reveal(B,o.rk||k,f,h,d,o.w||0,o.bottom!==false);if(o.back!==false)fill(B,o.bk||'dark',f,h,(o.w||0)-d)};
// 多角形を n の向きに w0..w1 だけ押し出す(表・裏・横)。skip(a,b)=true の辺は横を作らない
function prism(B,k,pts,f,w0,w1,skip=null){const n=pts.length,c=pts.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]);
 let A=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}const sg=A>0?1:-1;
 for(const [w,s] of[[w1,1],[w0,-1]])for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];tri(B,k,P(f,c[0],c[1],w),P(f,a[0],a[1],w),P(f,b[0],b[1],w),P(f,c[0],c[1],w-s))}
 for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];if(skip&&skip(a,b))continue;const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,on=[sg*dy/l,-sg*dx/l],m=[(a[0]+b[0])/2-on[0],(a[1]+b[1])/2-on[1]];
  quad(B,k,P(f,a[0],a[1],w0),P(f,b[0],b[1],w0),P(f,b[0],b[1],w1),P(f,a[0],a[1],w1),P(f,m[0],m[1],(w0+w1)/2))}}
const flatBottom=(a,b)=>Math.abs(a[1])<1e-6&&Math.abs(b[1])<1e-6;
// まっすぐな面の枠: 表が +Z の壁(原点 (x,y,z))
const FZ=(z=0,x=0,y=0)=>F([x,y,z],X,Y,[0,0,1]);
// 輪(n 角)の i 番目の面の枠。面の真ん中の向き θ=π/2+2πi/n(0番が +Z)。返り値 {f,hw}(面の半分の幅)
function facet(R,n,i,y=0){const th=PI/2+TAU*i/n,h=PI/n,Rc=R*Math.cos(h),nn=[Math.cos(th),0,Math.sin(th)];return{f:F([nn[0]*Rc,y,nn[2]*Rc],[-Math.sin(th),0,Math.cos(th)],Y,nn),hw:R*Math.sin(h),Rc}}
// 四角の i 番目の面(0=+Z・1=+X・2=-Z・3=-X)。hs=半分の幅
function side(hs,i,y=0){const n=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]][i],u=[[1,0,0],[0,0,-1],[-1,0,0],[0,0,1]][i];return F([n[0]*hs,y,n[2]*hs],u,Y,n)}
// 床の円盤(上を向く)
const disc=(B,k,R,n,y,ph=0)=>{for(let i=0;i<n;i++){const a=ph+TAU*i/n,b=ph+TAU*(i+1)/n;tri(B,k,[0,y,0],[R*Math.cos(a),y,R*Math.sin(a)],[R*Math.cos(b),y,R*Math.sin(b)],[0,y-1,0])}};
const PH=n=>PI/2-PI/n;// ring() の角を facet() にそろえる

// ==================== 胸壁の凸(メルロン)の形 ====================
// 12-14 城の文化の胸壁(castle_style.js の merlon)に合わせる: 四角・燕尾(ギベリン)・尖り(イスラーム)・丸・とげ(異世界)・女墻(朝鮮)・無し
const MERLON={square:{n:'四角',h:1.0},swallow:{n:'燕尾',h:1.25},pointed:{n:'尖り',h:1.3},round:{n:'丸',h:1.2},spike:{n:'とげ',h:1.6},yeo:{n:'女墻(低く広い)',h:.8},plain:{n:'無し(腰の高い胸壁)',h:0}};
function merlonPts(k,w){const h=MERLON[k].h,a=w/2;
 if(k==='swallow')return[[-a,0],[a,0],[a,h],[0,h-.42],[-a,h]];
 if(k==='pointed')return[[-a,0],[a,0],[a,.75],[0,h],[-a,.75]];
 if(k==='round'){const p=[[-a,0],[a,0]];for(let i=0;i<=6;i++){const t=PI*i/6;p.push([a*Math.cos(t),h-a+a*Math.sin(t)])}return p}
 if(k==='spike')return[[-a*.6,0],[a*.6,0],[0,h]];
 return[[-a,0],[a,0],[a,h],[-a,h]]}
// 1つの凸を枠 f の u=cu に置く(厚さ PT、外の面が w=0)。四角・燕尾・丸には矢狭間(暗い細い面)
function merlon(B,f,cu,kind,w,y0,t=PT){const pts=merlonPts(kind,w).map(p=>[p[0]+cu,p[1]+y0]);prism(B,'stone_cut',pts,f,-t,0,flatBottom2(y0));
 if(kind==='square'||kind==='swallow'||kind==='round')quad(B,'dark',P(f,cu-.05,y0+.15,.01),P(f,cu+.05,y0+.15,.01),P(f,cu+.05,y0+.7,.01),P(f,cu-.05,y0+.7,.01),P(f,cu,y0+.4,-1));
 if(kind==='yeo')for(const d of[-.35,.35])quad(B,'dark',P(f,cu+d-.09,y0+.3,.01),P(f,cu+d+.09,y0+.3,.01),P(f,cu+d+.09,y0+.48,.01),P(f,cu+d-.09,y0+.48,.01),P(f,cu+d,y0+.4,-1))}
const flatBottom2=y0=>(a,b)=>Math.abs(a[1]-y0)<1e-6&&Math.abs(b[1]-y0)<1e-6;
const merW=k=>k==='yeo'?1.6:k==='spike'?1.0:1.2;

// ==================== A 城壁(一間 4m) ====================
part('ck_w_batter','城壁の裾広がり(一間)','壁の根元を外へ1m広げた斜めの石積み(高さ2m)。よじ登りと坑道掘りを防ぎ、落とした石を跳ねさせる',MW,B=>{
 const z=WT/2;quad(B,'rubble',[-LW/2,0,z+1],[LW/2,0,z+1],[LW/2,2,z],[-LW/2,2,z],[0,1,-5]);wallFace(B,'rubble',FZ(-z),-LW/2,LW/2,0,2,[],0,-1)});
part('ck_w_seg','城壁(一間・1段)','幕壁の石積み。長さ4m・高さ4m・厚さ2m',MW,B=>{wallFace(B,'stone_cut',FZ(WT/2),-LW/2,LW/2,0,SH);wallFace(B,'stone_cut',FZ(-WT/2),-LW/2,LW/2,0,SH,[],0,-1)});
const slitH=(u)=>[{u0:u-.07,u1:u+.07,v0:1.0,v1:2.8},{u0:u-.32,u1:u-.07,v0:1.84,v1:1.98},{u0:u+.07,u1:u+.32,v0:1.84,v1:1.98}];
part('ck_w_slit','城壁(一間・矢狭間2つ)','十字の矢狭間(縦1.8m・幅0.14m、横の腕0.64m)を2つ。奥は0.5mの暗がり',MW,B=>{const f=FZ(WT/2),H=[...slitH(-1),...slitH(1)];
 wallFace(B,'stone_cut',f,-LW/2,LW/2,0,SH,H);H.forEach(h=>hole(B,'stone_cut|0.8',f,h,.5));wallFace(B,'stone_cut',FZ(-WT/2),-LW/2,LW/2,0,SH,[],0,-1)});
part('ck_w_postern','城壁(一間・通用口)','小さなアーチの通用口(幅1.1m・高さ2.2m)。壁を抜け、厚い戸の板が0.4m奥',MW,B=>{const h={u0:-.55,u1:.55,v0:0,vs:1.65,a:'r'};
 wallFace(B,'stone_cut',FZ(WT/2),-LW/2,LW/2,0,SH,[h]);wallFace(B,'stone_cut',FZ(-WT/2),-LW/2,LW/2,0,SH,[h],0,-1);reveal(B,'stone_cut|0.7',FZ(WT/2),h,WT,0,false);
 fill(B,'door_wood',FZ(WT/2),h,-.4);for(const v of[.5,1.4])quad(B,'dark',P(FZ(WT/2),-.5,v,-.39),P(FZ(WT/2),.5,v,-.39),P(FZ(WT/2),.5,v+.08,-.39),P(FZ(WT/2),-.5,v+.08,-.39),[0,1,-5])});
part('ck_w_buttress','城壁(一間・控え壁つき)','真ん中に外へ0.8m出る控え壁(上が斜めの水切り)',MW,B=>{const f=FZ(WT/2);wallFace(B,'stone_cut',f,-LW/2,LW/2,0,SH);wallFace(B,'stone_cut',FZ(-WT/2),-LW/2,LW/2,0,SH,[],0,-1);
 prism(B,'stone_cut|0.95',[[0,0],[.8,0],[.8,SH-.9],[0,SH]],F([0,0,WT/2],[0,0,1],Y,[1,0,0]),-.5,.5,(a,b)=>flatBottom(a,b)||(a[0]===0&&b[0]===0))});
part('ck_w_string','帯石(一間)','壁の表を横に走る出っ張りの帯(0.36m角)。段の継ぎ目と歩廊の下に回す',MW,B=>box(B,'rubble|0.9',LW,.36,.36,0,-.36,WT/2+.18,0,''));
// 歩廊と胸壁(一間)。歩廊の床(荒石)・外の腰壁・凸2つ。原点=歩廊の床の高さ
function wallPar(B,kind,{z=WT/2,len=LW,machi=false}={}){const f=FZ(z),hb=kind==='plain'?1.3:PB;
 wallFace(B,'stone_cut',f,-len/2,len/2,0,hb);wallFace(B,'stone_cut',f,-len/2,len/2,0,hb,[],-PT,-1);quad(B,'rubble',P(f,-len/2,hb,-PT),P(f,len/2,hb,-PT),P(f,len/2,hb,0),P(f,-len/2,hb,0),P(f,0,hb-1,-.3));
 if(kind!=='plain'){const w=merW(kind);for(let x=-len/2+len/4;x<len/2;x+=len/2)merlon(B,f,x,kind,w,hb)}}
for(const k in MERLON)part('ck_w_par_'+k,'歩廊と胸壁(一間・'+MERLON[k].n+')','壁の上の通路(幅2m・荒石の床)と、外の腰壁(高さ'+(k==='plain'?1.3:PB)+'m・厚さ0.6m)'+(k==='plain'?'':'に凸2つ'),MW,B=>{
 quad(B,'rubble|0.85',[-LW/2,0,-WT/2],[LW/2,0,-WT/2],[LW/2,0,WT/2-PT],[-LW/2,0,WT/2-PT],[0,-1,0]);wallPar(B,k)});
// 石落とし: 壁の上で胸壁を持ち送りで0.6m前へ出し、床の隙間から真下へ石を落とす(13世紀からの石の形。木の張り出しの後継)
function corbels(B,k,f,us,y,d=.6,w=.42){for(const u of us)for(let i=0;i<3;i++){const dd=d*(i+1)/3,c=P(f,u,y+i*.4,dd/2);box(B,k,w,.4,dd,c[0],c[1],c[2],Math.atan2(f.n[0],f.n[2]),'k')}}
part('ck_w_machi','石落とし(一間)','壁の上で胸壁を持ち送り(3段の石の腕)で0.6m前へ出す。腕の間の床に隙間(暗がり)、上に凸2つ',MW,B=>{const z=WT/2,f=FZ(z);
 quad(B,'rubble|0.85',[-LW/2,0,-WT/2],[LW/2,0,-WT/2],[LW/2,0,z],[-LW/2,0,z],[0,-1,0]);corbels(B,'rubble',f,[-1.5,-.5,.5,1.5],-1.45);
 const g=FZ(z+.6);wallFace(B,'stone_cut',g,-LW/2,LW/2,-.25,PB);wallFace(B,'stone_cut',g,-LW/2,LW/2,-.25,PB,[],-.45,-1);
 quad(B,'rubble',P(g,-LW/2,PB,-.45),P(g,LW/2,PB,-.45),P(g,LW/2,PB,0),P(g,-LW/2,PB,0),P(g,0,PB-1,-.2));
 quad(B,'rubble|0.8',P(g,-LW/2,-.25,-.45),P(g,LW/2,-.25,-.45),P(g,LW/2,-.25,0),P(g,-LW/2,-.25,0),P(g,0,.75,-.2));
 quad(B,'dark',[-LW/2,-.01,z],[LW/2,-.01,z],[LW/2,-.01,z+.15],[-LW/2,-.01,z+.15],[0,1,z]);
 for(const x of[-1,1])merlon(B,F([0,0,z+.6],X,Y,[0,0,1]),x,'square',1.2,PB,.45)});
// 木の張り出し(ホーディング): 戦の時に壁の上へ掛ける木の回廊。梁を壁の穴に差し、板の壁と片流れの屋根。床の隙間から真下を守る
part('ck_w_hoard','木の張り出し(一間)','歩廊の外に掛ける木の回廊(出1.2m・高さ2m)。梁4本・板の壁と細い窓・片流れの屋根・床の落とし口',MW,B=>{const z=WT/2,e=z+1.2;
 quad(B,'rubble|0.85',[-LW/2,0,-WT/2],[LW/2,0,-WT/2],[LW/2,0,z],[-LW/2,0,z],[0,-1,0]);
 for(const x of[-1.5,-.5,.5,1.5])box(B,'timber',.25,.25,1.6,x,-.25,z+.6,0,'');
 quad(B,'plank',[-LW/2,0,z+.25],[LW/2,0,z+.25],[LW/2,0,e],[-LW/2,0,e],[0,-1,z]);quad(B,'plank|0.7',[-LW/2,-.02,z+.25],[LW/2,-.02,z+.25],[LW/2,-.02,e],[-LW/2,-.02,e],[0,1,z]);
 quad(B,'dark',[-LW/2,.01,z],[LW/2,.01,z],[LW/2,.01,z+.25],[-LW/2,.01,z+.25],[0,-1,z]);
 const f=FZ(e),H=[-1.2,0,1.2].map(u=>({u0:u-.15,u1:u+.15,v0:.9,v1:1.45}));wallFace(B,'plank',f,-LW/2,LW/2,0,2,H);wallFace(B,'plank|0.75',f,-LW/2,LW/2,0,2,H,-.04,-1);H.forEach(h=>fill(B,'dark',f,h,-.05));
 for(const x of[-1,1])box(B,'timber',.16,2,.16,x,0,e-.12,0,'b');
 quad(B,'plank|0.8',[-LW/2,2.9,z],[LW/2,2.9,z],[LW/2,1.95,e+.3],[-LW/2,1.95,e+.3],[0,0,z]);quad(B,'plank|0.6',[-LW/2,2.88,z],[LW/2,2.88,z],[LW/2,1.93,e+.3],[-LW/2,1.93,e+.3],[0,9,z])});
// 階段は下まで石を詰めた形(宙に浮かない)。base=この一続きの始まりの高さ
const stair=(B,rise,base=0)=>{const n=Math.round(rise/.4);for(let i=0;i<n;i++)box(B,i%2?'rubble':'rubble|0.92',.4,base+(i+1)*.4,1.2,-rise/2+.2+i*.4,0,-WT/2-.6,0,'bf'+(i<n-1?'px':''))}// 12-16 直し: 段の蹴込み(-X の面)を消していたのを描く;
part('ck_w_stair','壁の階段(一間・0〜4m)','中庭の側から歩廊へ上がる石の階段(長さ4m・幅1.2m・10段)。壁の内の面に沿う。地面から4mまで',MW,B=>stair(B,4));
part('ck_w_stair_h','壁の階段(半間・0〜2m)','同じ階段の長さ2m・5段。裾広がりのある壁で高さの端数を上がる',MW,B=>stair(B,2));
for(const b of[2,4,6])part('ck_w_stair_b'+b,'壁の階段(一間・'+b+'〜'+(b+4)+'m)','前の階段に続く一間。下は石を詰めて、'+b+'mから'+(b+4)+'mまで上がる',MW,B=>stair(B,4,b));
// 壁の切れ口(一続きの端に置く、厚みを見せるふた)。表は +X
// 12-16 直し: 端の切り口は両面にする(左の端で π 回すと、裾広がりと胸壁の端が内の側へ移っていた。回さずに置く)
const two=(B,k,a,b,c,d)=>{B.two(k,a,b,c);B.two(k,a,c,d)};
part('ck_w_end','城壁の端(1段)','一続きの城壁の端の切り口(厚さ2m・高さ4m)。歩廊の床の厚み',MW,B=>two(B,'rubble',[0,0,-WT/2],[0,0,WT/2],[0,SH,WT/2],[0,SH,-WT/2]));
part('ck_w_end_b','城壁の端(裾広がり)','裾広がりの段の端の切り口(下の厚さ3m→上2m・高さ2m)',MW,B=>{const a=[0,0,-WT/2],b=[0,0,WT/2+1],c=[0,2,WT/2],d=[0,2,-WT/2];two(B,'rubble',a,b,c,d)});
part('ck_w_end_top','城壁の端(胸壁)','胸壁の段の端の切り口(厚さ0.6m・高さ1m)',MW,B=>two(B,'stone_cut',[0,0,WT/2-PT],[0,0,WT/2],[0,PB,WT/2],[0,PB,WT/2-PT]));
part('ck_w_garderobe','便所の張り出し(一間)','壁の表に持ち送りで張り出す小部屋(幅1.4m・出1m)。下に落とし口、上に片流れの屋根',MW,B=>{const z=WT/2;
 corbels(B,'rubble',FZ(z),[-.45,.45],-1.25,1.0,.5);box(B,'stone_cut',1.4,2.1,1.0,0,0,z+.5,0,'k');quad(B,'dark',[-.3,-.01,z+.1],[.3,-.01,z+.1],[.3,-.01,z+.6],[-.3,-.01,z+.6],[0,1,z]);
 quad(B,'slate',[-.8,2.7,z],[.8,2.7,z],[.8,2.05,z+1.2],[-.8,2.05,z+1.2],[0,0,z]);quad(B,'dark',[-.1,1.1,z+1.01],[.1,1.1,z+1.01],[.1,1.5,z+1.01],[-.1,1.5,z+1.01],[0,1.3,z])});

// ==================== B 丸い塔(半径4m・3m、16角) ====================
const RN=16;
function ringWall(B,k,R,n,y0,y1,holesOf=()=>[],d=.5,o={}){for(let i=0;i<n;i++){const {f,hw}=facet(R,n,i,0),H=holesOf(i,hw);wallFace(B,k,f,-hw,hw,y0,y1,H);H.forEach(h=>h.door?(reveal(B,o.rk||(k+'|0.75'),f,h,1.2,0,false),fill(B,'door_wood',f,h,-1.2)):hole(B,o.rk||(k+'|0.8'),f,h,d))}}
function ringPar(B,R,n,kind,{proj=0}={}){const hb=kind==='plain'?1.3:PB,Ro=R+proj,pt=proj?.45:PT;
 for(let i=0;i<n;i++){const {f,hw,Rc}=facet(Ro,n,i,0),hi=(Rc-pt)*Math.tan(PI/n);wallFace(B,'stone_cut',f,-hw,hw,proj?-.25:0,hb);
  wallFace(B,'stone_cut',F(P(f,0,0,-pt),f.u,Y,f.n),-hi,hi,0,hb,[],0,-1);quad(B,'rubble',P(f,-hi,hb,-pt),P(f,hi,hb,-pt),P(f,hw,hb,0),P(f,-hw,hb,0),P(f,0,hb-1,-.3));
  if(proj){const g=facet(R,n,i,0);quad(B,'rubble|0.8',P(f,-hi,-.25,-pt),P(f,hi,-.25,-pt),P(f,hw,-.25,0),P(f,-hw,-.25,0),P(f,0,.75,-.3));
   quad(B,'dark',P(g.f,-g.hw,-.01,0),P(g.f,g.hw,-.01,0),P(f,hi,-.01,-pt),P(f,-hi,-.01,-pt),P(f,0,1,-.3));
   const g2=facet(R-PT-.1,n,i,0);quad(B,'rubble|0.85',P(g2.f,-g2.hw,0,0),P(g2.f,g2.hw,0,0),P(g.f,g.hw,0,0),P(g.f,-g.hw,0,0),P(f,0,-1,-.3)); // 12-16 上から見える歩廊の床(屋根の軒の外・石落としの隙間の内)
   quad(B,'dark',P(g.f,-g.hw,0,0),P(g.f,g.hw,0,0),P(f,hi,0,-pt),P(f,-hi,0,-pt),P(f,0,-1,-.3));
   corbels(B,'rubble',g.f,[0],-1.45,proj,.45)}
  if(kind!=='plain'){if(hw*2>2.4)merlon(B,f,0,kind,Math.min(1.6,hw*.9),hb,pt);else if(i%2===0)merlon(B,f,0,kind,Math.min(merW(kind),hw*1.7),hb,pt)}}
 disc(B,'rubble|0.85',proj?R:R-PT+.02,n,0,PH(n))}
// 塔の屋根(円すい・尖塔・丸屋根・八角すい)。eave=軒の半径
function finial(B,y){ring(B,'brass',.12,.18,y,y+.2,6,{cap:false});ring(B,'brass',.18,.02,y+.2,y+.9,6,{})}
function roofCone(B,eave,h,n,k='slate'){ring(B,k,eave,.05,0,h,n,{ph:PH(n),ks:[k,k+'|0.92']});finial(B,h-.05)}
function roofSpire(B,eave,h,n){ring(B,'slate|0.9',eave+.35,eave,0,.5,n,{ph:PH(n)});ring(B,'slate',eave,.04,.5,h,n,{ph:PH(n),ks:['slate','slate|0.9']});finial(B,h-.05)}
function roofDome(B,eave,n,onion=false){const rows=6;let y=0;for(let i=0;i<rows;i++){const a0=PI/2*i/rows,a1=PI/2*(i+1)/rows,
 r=t=>onion?eave*(1+.28*Math.sin(t*2))*Math.cos(t):eave*Math.cos(t),hh=t=>eave*(onion?1.35:.95)*Math.sin(t);
 ring(B,'slate',r(a0),r(a1),hh(a0),hh(a1),n,{ph:PH(n),ks:['slate','slate|0.92']});y=hh(a1)}finial(B,y-.05)}
const ROOFS_R={cone:['円すい',(B,R,n)=>roofCone(B,R-PT-.05,R*1.7,n)],spire:['尖塔',(B,R,n)=>roofSpire(B,R-PT-.05,R*2.8,n)],dome:['丸屋根',(B,R,n)=>roofDome(B,R-PT-.05,n)],
 onion:['ねぎ坊主',(B,R,n)=>roofDome(B,R-PT-.05,n,true)],tent:['八角すい',(B,R,n)=>roofCone(B,R-PT-.05,R*1.4,8)],cone_x:['円すい(壁の上に軒)',(B,R,n)=>{ring(B,'slate|0.85',R+.55,R+.45,0,.12,n,{ph:PH(n)});roofCone(B,R+.45,R*1.9,n)}]};
for(const [R,tag,nm] of[[4,'rt4','大'],[3,'rt3','小']]){
 part('ck_'+tag+'_batter','丸い塔('+nm+')の裾広がり','根元の斜めの石積み(高さ2m・半径'+(R+1)+'m→'+R+'m)',MR,B=>ring(B,'rubble',R+1,R,0,2,RN,{ph:PH(RN)}));
 part('ck_'+tag+'_seg','丸い塔('+nm+')(1段)','半径'+R+'mの円い石の筒(高さ4m・16角)',MR,B=>ringWall(B,'stone_cut',R,RN,0,SH));
 part('ck_'+tag+'_slit','丸い塔('+nm+')(1段・矢狭間)','4つの面に縦の矢狭間(幅0.14m・高さ1.8m)。塔から壁の外を横に射る',MR,B=>ringWall(B,'stone_cut',R,RN,0,SH,(i)=>i%4===2?slitH(0):i%4===0?[{u0:-.07,u1:.07,v0:1.2,v1:2.8}]:[]));
 part('ck_'+tag+'_win','丸い塔('+nm+')(1段・窓)','上の階の半円アーチの窓3つ(幅0.8m)と矢狭間',MR,B=>ringWall(B,'stone_cut',R,RN,0,SH,(i)=>i===0||i===5||i===11?[{u0:-.4,u1:.4,v0:1.2,vs:2.3,a:'r'}]:i%4===2?[{u0:-.07,u1:.07,v0:1.2,v1:2.8}]:[],.45));
 part('ck_'+tag+'_door','丸い塔('+nm+')(1段・戸口)','中庭の側(+Z)の戸口(幅1.2m・アーチ)。戸の板は1.2m奥',MR,B=>ringWall(B,'stone_cut',R,RN,0,SH,(i,hw)=>i===0?[{u0:-.6,u1:.6,v0:0,vs:1.8,a:'r',door:1}]:i%4===2?[{u0:-.07,u1:.07,v0:1.2,v1:2.8}]:[]));
 for(const k in MERLON)part('ck_'+tag+'_par_'+k,'丸い塔('+nm+')の歩廊と胸壁('+MERLON[k].n+')','塔の頂の床と胸壁。凸は1つおきの面',MR,B=>ringPar(B,R,RN,k));
 part('ck_'+tag+'_machi','丸い塔('+nm+')の石落とし','胸壁を持ち送りで0.6m前へ出す輪(床に暗い隙間・四角い凸)',MR,B=>ringPar(B,R,RN,'square',{proj:.6}));
 part('ck_'+tag+'_hoard','丸い塔('+nm+')の木の張り出しと屋根','塔の頂に掛ける木の回廊(出1.2m)と、その上の円すいの板屋根(カルカソンヌの修復の形)',MR,B=>{
  disc(B,'rubble|0.85',R,RN,0,0);for(let i=0;i<RN;i+=2){const t=PI/2+TAU*i/RN+PI/RN;rod(B,'timber',[Math.cos(t)*(R-.3),-.15,Math.sin(t)*(R-.3)],[Math.cos(t)*(R+1.35),-.15,Math.sin(t)*(R+1.35)],.24,.24)}
  ring(B,'plank',R+1.2,R+1.2,0,2,RN,{ph:PH(RN),ks:['plank','plank|0.88']});ring(B,'plank|0.75',R+1.2,R+.02,-.02,-.02,RN,{ph:PH(RN),two:true});
  ring(B,'slate',R+1.55,.05,2,2+R*1.6,RN,{ph:PH(RN),ks:['slate','slate|0.9']});finial(B,2+R*1.6-.05);
  for(let i=0;i<RN;i+=2){const t=PI/2+TAU*i/RN,p=[Math.cos(t)*(R+1.22),1.2,Math.sin(t)*(R+1.22)];box(B,'dark',.25,.5,.04,p[0],p[1],p[2],-t+PI/2,'')}});
 for(const k in ROOFS_R)part('ck_'+tag+'_roof_'+k,'丸い塔('+nm+')の屋根('+ROOFS_R[k][0]+')',k==='cone_x'?'胸壁の無い塔の頂に、壁の外まで軒を出す屋根':'胸壁の内に軒を置く屋根。頂に真鍮の飾り',MR,B=>ROOFS_R[k][1](B,R,RN));}

// ==================== C 四角い塔(8m角)・八角の塔・天守(12m角) ====================
function sqWall(B,k,hs,y0,y1,holesOf=()=>[],d=.5){for(let i=0;i<4;i++){const f=side(hs,i),H=holesOf(i);wallFace(B,k,f,-hs,hs,y0,y1,H);
 H.forEach(h=>h.door?(reveal(B,k+'|0.75',f,h,1.2,0,false),fill(B,'door_wood',f,h,-1.2)):hole(B,k+'|0.8',f,h,d))}}
// 隅石: 角に長短を交互に積んだ少し出る石(0.04m)
function quoins(B,hs,y0,y1){for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])for(let y=y0,j=0;y<y1-.01;y+=.5,j++){const a=j%2?.75:.45,b=j%2?.45:.75;
 box(B,'rubble|1.05',a,.46,b,sx*(hs-a/2+.04),y+.02,sz*(hs-b/2+.04),0,'b')}}
function sqPar(B,hs,kind,{proj=0}={}){const hb=kind==='plain'?1.3:PB,pt=proj?.45:PT;
 for(let i=0;i<4;i++){const f0=side(hs,i),f=F(P(f0,0,0,proj),f0.u,Y,f0.n),ho=hs+proj,hi=ho-pt;
  wallFace(B,'stone_cut',f,-ho,ho,proj?-.25:0,hb);wallFace(B,'stone_cut',f,-hi,hi,0,hb,[],-pt,-1);quad(B,'rubble',P(f,-hi,hb,-pt),P(f,hi,hb,-pt),P(f,ho,hb,0),P(f,-ho,hb,0),P(f,0,hb-1,-.3));
  if(proj){quad(B,'rubble|0.8',P(f,-hi,-.25,-pt),P(f,hi,-.25,-pt),P(f,ho,-.25,0),P(f,-ho,-.25,0),P(f,0,.75,-.3));quad(B,'dark',P(f0,-hs,-.01,0),P(f0,hs,-.01,0),P(f,hi,-.01,-pt),P(f,-hi,-.01,-pt),P(f0,0,1,0));quad(B,'dark',P(f0,-hs,0,0),P(f0,hs,0,0),P(f,hi,0,-pt),P(f,-hi,0,-pt),P(f0,0,-1,0));
   const us=[];for(let u=-hs+.5;u<hs;u+=1)us.push(u);corbels(B,'rubble',f0,us,-1.45,proj,.42)}
  if(kind!=='plain'){const m=Math.round(ho);for(let j=0;j<m;j++)merlon(B,f,-ho+(2*ho/m)*(j+.5),kind,merW(kind),hb,pt)}}
 quad(B,'rubble|0.85',[-hs,0,-hs],[hs,0,-hs],[hs,0,hs],[-hs,0,hs],[0,-1,0])}
function pyramid(B,k,hs,h,y=0,top=0){for(let i=0;i<4;i++){const f=side(hs,i,y);quad(B,k,P(f,-hs,0,0),P(f,hs,0,0),[f.u[0]*top+f.n[0]*top,y+h,f.u[2]*top+f.n[2]*top],[-f.u[0]*top+f.n[0]*top,y+h,-f.u[2]*top+f.n[2]*top],[0,y,0])}}
function hipRoof(B,hs,h,ridge,y=0){// 棟は X 向き
 quad(B,'slate',[-hs,y,hs],[hs,y,hs],[ridge,y+h,0],[-ridge,y+h,0],[0,y,0]);quad(B,'slate',[hs,y,-hs],[-hs,y,-hs],[-ridge,y+h,0],[ridge,y+h,0],[0,y,0]);
 tri(B,'slate|0.9',[hs,y,hs],[hs,y,-hs],[ridge,y+h,0],[0,y,0]);tri(B,'slate|0.9',[-hs,y,-hs],[-hs,y,hs],[-ridge,y+h,0],[0,y,0]);
 box(B,'rubble|0.7',2*ridge+.3,.22,.3,0,y+h-.08,0,0,'b')}
const ROOFS_S={pyr:['四角すい',(B,hs)=>{pyramid(B,'slate',hs-PT-.05,hs*1.5);finial(B,hs*1.5-.05)}],tall:['高い四角すい',(B,hs)=>{pyramid(B,'slate',hs-PT-.05,hs*2.6);finial(B,hs*2.6-.05)}],
 gable:['切妻(鞍)',(B,hs)=>{const e=hs-PT-.05,h=e*1.4;quad(B,'slate',[-e,0,e],[e,0,e],[e,h,0],[-e,h,0],[0,0,0]);quad(B,'slate',[e,0,-e],[-e,0,-e],[-e,h,0],[e,h,0],[0,0,0]);
  for(const s of[-1,1])plate(B,'stone_cut',[[-e,0],[e,0],[0,h]],[s*(e+.02),0,0],[0,0,1],Y);box(B,'rubble|0.7',2*e,.45,.45,0,h-.2,0,0,'b')}],
 hip:['寄棟(壁の上に軒)',(B,hs)=>{const e=hs+1.1;hipRoof(B,e,e*.75,e*.3,0)}],
 hip2:['二重の屋根(壁の上に軒)',(B,hs)=>{const e=hs+1.3,m=hs*.72;for(let i=0;i<4;i++){const f=side(e,i),g=side(m,i,1.1);quad(B,'slate',P(f,-e,0,0),P(f,e,0,0),P(g,m,0,0),P(g,-m,0,0),[0,0,0])}
  sqWall(B,'stone_cut',m,1.1,2.6,i=>[{u0:-.5,u1:.5,v0:1.5,v1:2.3}],.3);hipRoof(B,m+.9,(m+.9)*.75,(m+.9)*.3,2.6)}],
 dome:['丸屋根',(B,hs)=>roofDome(B,hs-PT-.05,16)]};
function sqTower(tag,hs,model,nm){
 part('ck_'+tag+'_batter',nm+'の裾広がり','根元の斜めの石積み(高さ2m・1m外へ)',model,B=>{for(let i=0;i<4;i++){const f=side(hs,i);quad(B,'rubble',P(f,-hs-1,0,1),P(f,hs+1,0,1),P(f,hs,2,0),P(f,-hs,2,0),P(f,0,1,-3))}});
 part('ck_'+tag+'_seg',nm+'(1段)','石の四角い筒(高さ4m)。角に長短を交互に積んだ隅石',model,B=>{sqWall(B,'stone_cut',hs,0,SH);quoins(B,hs,0,SH)});
 part('ck_'+tag+'_slit',nm+'(1段・矢狭間)','4面に十字の矢狭間',model,B=>{sqWall(B,'stone_cut',hs,0,SH,()=>[...slitH(-hs/2),...slitH(hs/2)]);quoins(B,hs,0,SH)});
 part('ck_'+tag+'_win',nm+'(1段・窓)','4面に2連のアーチ窓(真ん中に細い石の柱)',model,B=>{sqWall(B,'stone_cut',hs,0,SH,()=>[{u0:-.95,u1:-.05,v0:1.1,vs:2.3,a:'r'},{u0:.05,u1:.95,v0:1.1,vs:2.3,a:'r'}],.45);quoins(B,hs,0,SH)});
 part('ck_'+tag+'_door',nm+'(1段・戸口)','表(+Z)の戸口(幅1.4m・アーチ)と、ほかの面の矢狭間',model,B=>{sqWall(B,'stone_cut',hs,0,SH,i=>i===0?[{u0:-.7,u1:.7,v0:0,vs:2.0,a:'r',door:1}]:slitH(0));quoins(B,hs,0,SH)});
 for(const k in MERLON)part('ck_'+tag+'_par_'+k,nm+'の歩廊と胸壁('+MERLON[k].n+')','塔の頂の床と胸壁',model,B=>sqPar(B,hs,k));
 part('ck_'+tag+'_machi',nm+'の石落とし','胸壁を持ち送りで0.6m前へ出す(4面・四角い凸)',model,B=>sqPar(B,hs,'square',{proj:.6}));}
sqTower('st',4,MS,'四角い塔');
for(const k of['hip','hip2'])part('ck_kp_roof_'+k,'天守の屋根('+ROOFS_S[k][0]+')','胸壁の無い天守(櫓・楼閣)の頂に、壁の外まで軒を出す(12m角)',MK,B=>ROOFS_S[k][1](B,KH));
for(const k in ROOFS_S)part('ck_st_roof_'+k,'四角い塔の屋根('+ROOFS_S[k][0]+')',k.startsWith('hip')?'胸壁の無い塔(櫓・楼閣)の頂に、壁の外まで軒を出す':'胸壁の内に軒を置く',MS,B=>ROOFS_S[k][1](B,4));
// 八角の塔(半径4m)
part('ck_ot_seg','八角の塔(1段)','8面の石の筒(半径4m・高さ4m)',MO,B=>ringWall(B,'stone_cut',4,8,0,SH));
part('ck_ot_slit','八角の塔(1段・矢狭間)','8面に十字の矢狭間',MO,B=>ringWall(B,'stone_cut',4,8,0,SH,()=>slitH(0)));
part('ck_ot_win','八角の塔(1段・尖頭窓)','8面に尖頭アーチの窓(幅0.9m)',MO,B=>ringWall(B,'stone_cut',4,8,0,SH,()=>[{u0:-.45,u1:.45,v0:1.0,vs:2.2,a:'p'}],.45));
part('ck_ot_door','八角の塔(1段・戸口)','表の面に戸口',MO,B=>ringWall(B,'stone_cut',4,8,0,SH,i=>i===0?[{u0:-.65,u1:.65,v0:0,vs:1.9,a:'p',door:1}]:slitH(0)));
for(const k in MERLON)part('ck_ot_par_'+k,'八角の塔の歩廊と胸壁('+MERLON[k].n+')','8面それぞれの真ん中に凸',MO,B=>ringPar(B,4,8,k));
part('ck_ot_roof_spire','八角の塔の尖塔','8面の高い尖塔(高さ11m)',MO,B=>roofSpire(B,4-PT-.05,11,8));
// 天守(12m角)。平たい控え柱(付柱)と角を包む控え壁(ロンドン塔の白い塔の型)
const KH=6;
function keepFace(B,holesOf=()=>[]){sqWall(B,'stone_cut',KH,0,SH,holesOf);for(let i=0;i<4;i++){const f=side(KH,i);for(const u of[-2,2]){const c=P(f,u,0,.15);box(B,'stone_cut|0.95',.9,SH,.3,c[0],0,c[2],Math.atan2(f.n[0],f.n[2]),'b')}}
 for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])box(B,'stone_cut|0.97',1.6,SH,1.6,sx*(KH-.5),0,sz*(KH-.5),0,'b')}
part('ck_kp_batter','天守の裾広がり','根元の斜めの石積み(高さ2m・1m外へ)',MK,B=>{for(let i=0;i<4;i++){const f=side(KH+.3,i);quad(B,'rubble',P(f,-KH-1.3,0,1),P(f,KH+1.3,0,1),P(f,KH+.3,2,0),P(f,-KH-.3,2,0),P(f,0,1,-3))}});
part('ck_kp_seg','天守(1段)','12m角の石の筒(高さ4m)。各面に付柱2本・角を包む控え壁',MK,B=>keepFace(B));
part('ck_kp_slit','天守(1段・矢狭間)','各面に矢狭間2つ',MK,B=>keepFace(B,()=>[{u0:-4.07,u1:-3.93,v0:1.2,v1:2.8},{u0:3.93,u1:4.07,v0:1.2,v1:2.8},...slitH(0)]));
part('ck_kp_win','天守(1段・窓)','各面に2連のアーチ窓を2組',MK,B=>keepFace(B,()=>[-3.95,3.95,0].flatMap((u,j)=>j<2?[{u0:u-.75,u1:u-.05,v0:1.2,vs:2.4,a:'r'},{u0:u+.05,u1:u+.75,v0:1.2,vs:2.4,a:'r'}]:[])));
part('ck_kp_door','天守(1段・高い戸口)','表の戸口は1階の床の高さ(地面から入れない。前の建屋の階段で上がる)',MK,B=>keepFace(B,i=>i===0?[{u0:-.8,u1:.8,v0:0,vs:2.2,a:'r',door:1}]:slitH(0)));
for(const k in MERLON)part('ck_kp_par_'+k,'天守の歩廊と胸壁('+MERLON[k].n+')','天守の頂の床と胸壁',MK,B=>sqPar(B,KH+.3,k));
part('ck_kp_roof','天守の屋根(胸壁に隠れる低い屋根)','胸壁の内の低い四角すい',MK,B=>{pyramid(B,'slate|0.9',KH+.3-PT-.05,2.6)});
part('ck_kp_turret','天守の角の小塔','角の控え壁の上に立つ四角い小塔(2.6m角・高さ4.5m)と胸壁',MK,B=>{const h=1.3;
 for(let i=0;i<4;i++){const f=side(h,i);wallFace(B,'stone_cut',f,-h,h,0,4.5,i%2?[{u0:-.07,u1:.07,v0:1.5,v1:2.9}]:[]);if(i%2)hole(B,'stone_cut|0.8',f,{u0:-.07,u1:.07,v0:1.5,v1:2.9},.4)}
 quad(B,'rubble|0.85',[-h,4.5,-h],[h,4.5,-h],[h,4.5,h],[-h,4.5,h],[0,3,0]);for(let i=0;i<4;i++){const f=side(h,i,4.5),hi=h-PT;wallFace(B,'stone_cut',f,-h,h,0,.9);wallFace(B,'stone_cut',f,-hi,hi,0,.9,[],-PT,-1);
  quad(B,'rubble',P(f,-h,.9,0),P(f,h,.9,0),P(f,hi,.9,-PT),P(f,-hi,.9,-PT),P(f,0,0,-.3));merlon(B,f,0,'square',1.1,.9)}
 box(B,'timber',.1,2.6,.1,0,4.5,0,0,'b');plate(B,'paint_red',[[0,0],[1.1,0],[1.1,.7],[0,.7]],[0,6.3,0],X,Y)});
part('ck_kp_fore','天守の前の建屋(階段室)','高い戸口へ上がる階段を包む低い建屋(幅5m・出5m・高さ8m)。地面の戸口・窓・片流れの屋根',MK,B=>{const w=2.5,d=5;
 const f=F([0,0,d],X,Y,[0,0,1]);const H=[{u0:-.6,u1:.6,v0:0,vs:1.8,a:'r',door:1},{u0:-.35,u1:.35,v0:4.6,vs:5.4,a:'r'}];wallFace(B,'stone_cut',f,-w,w,0,8,H);reveal(B,'stone_cut|0.75',f,H[0],.9,0,false);fill(B,'door_wood',f,H[0],-.9);hole(B,'stone_cut|0.8',f,H[1],.4);
 for(const s of[-1,1]){const g=F([s*w,0,d/2],[0,0,-s],Y,[s,0,0]);wallFace(B,'stone_cut',g,-d/2,d/2,0,8,[{u0:-.07,u1:.07,v0:2.5,v1:3.8}]);hole(B,'stone_cut|0.8',g,{u0:-.07,u1:.07,v0:2.5,v1:3.8},.4)}
 quad(B,'slate',[-w-.3,9.6,0],[w+.3,9.6,0],[w+.3,7.8,d+.4],[-w-.3,7.8,d+.4],[0,0,d/2]);
 for(const s of[-1,1])tri(B,'stone_cut',[s*w,8,0],[s*w,8,d],[s*w,9.6,0],[-s*9,8.5,d/2])});

// ==================== D 門と橋 ====================
// 門の建屋(8m角・高さ6m)。前後に抜けるアーチの通り(幅3.6m)・通りの石畳・落とし格子の溝。上に四角い塔の段や胸壁を載せる
const GA={u0:-1.8,u1:1.8,v0:0,vs:3.0,a:'r'};
part('ck_g_block','門の建屋(通り抜け)','8m角・高さ6m。前後に抜けるアーチの通り(幅3.6m・高さ4.8m)・石畳・落とし格子の溝・上の矢狭間',MG,B=>{const hs=4;
 for(let i=0;i<4;i++){const f=side(hs,i),H=i%2===0?[GA,...(i===0?slitH(-2.6).concat(slitH(2.6)).map(h=>({...h,v0:h.v0+2.4,v1:h.v1+2.4})):[])]:[{u0:-.07,u1:.07,v0:2.6,v1:4.4}];
  wallFace(B,'stone_cut',f,-hs,hs,0,6,H);H.slice(i%2===0?1:0).forEach(h=>hole(B,'stone_cut|0.8',f,h,.5))}
 reveal(B,'stone_cut|0.62',side(4,0),GA,8,0,false);quad(B,'cobble',[-1.8,.02,4],[1.8,.02,4],[1.8,.02,-4],[-1.8,.02,-4],[0,-1,0]);
 for(const s of[-1,1])quad(B,'dark',[s*1.79,0,3.3],[s*1.79,0,3.1],[s*1.79,3,3.1],[s*1.79,3,3.3],[s*9,1.5,3.2]);quoins(B,hs,0,6)});// 12-16 直し: 溝の暗がりを通りの側へ向ける
part('ck_portcullis','落とし格子','門のアーチの奥に半分下ろした格子(鉄を張った木・縦8本×横3本・下の端はとがる)',MG,B=>{
 for(let i=0;i<8;i++){const x=-1.58+i*.45;box(B,'timber|0.55',.12,1.6,.12,x,1.5,0,0,'');ring(B,'timber|0.45',.08,.01,1.3,1.5,4,{})}for(const y of[1.8,2.4,2.9])box(B,'timber|0.55',3.4,.12,.12,0,y,0,0,'')});
part('ck_g_doors','門の扉(2枚)','アーチの形の厚い2枚の扉と鉄の帯',MG,B=>{const f=FZ(0);fill(B,'door_wood',f,GA,0);fill(B,'door_wood|0.85',f,GA,-.08,-1);
 for(const v of[.6,1.6,2.6])quad(B,'dark',P(f,-1.75,v,.02),P(f,1.75,v,.02),P(f,1.75,v+.12,.02),P(f,-1.75,v+.12,.02),P(f,0,v,-1));quad(B,'dark',P(f,-.02,0,.02),P(f,.02,0,.02),P(f,.02,4.75,.02),P(f,-.02,4.75,.02),P(f,0,2,-1))});
part('ck_drawbridge','跳ね橋(下ろした所)','堀に渡す板の橋(幅3.6m・長さ6m)。下の梁4本と、門の上の穴へ上がる鎖2本',MG,B=>{box(B,'plank',3.6,.3,6,0,-.3,3,0,'');
 for(const z of[.8,2.4,4,5.6])box(B,'timber',3.8,.25,.3,0,-.55,z,0,'');for(const s of[-1,1]){rod(B,'dark',[s*1.7,.05,5.7],[s*2.3,6.6,.05],.06,.06);box(B,'dark',.3,.3,.04,s*2.3,6.45,.02,0,'')}});
part('ck_bretache','張り出しの見張り(ブレテッシュ)','門の上に持ち送りで張り出す小さな石の箱(幅2.6m・出1m)。床の隙間から門の前へ落とす',MG,B=>{corbels(B,'rubble',FZ(0),[-1,0,1],-1.25,1.0,.45);
 box(B,'stone_cut',2.6,1.5,1.0,0,0,.5,0,'k');quad(B,'dark',[-1.1,-.01,.05],[1.1,-.01,.05],[1.1,-.01,.35],[-1.1,-.01,.35],[0,1,0]);quad(B,'dark',[-.06,.4,1.01],[.06,.4,1.01],[.06,1.2,1.01],[-.06,1.2,1.01],[0,.8,0]);
 for(const x of[-.75,.75])merlon(B,F([0,1.5,1.0],X,Y,[0,0,1]),x,'square',1.0,0)});
// 橋の一間(8m・アーチ幅6m・床の高さ6m)。原点=一間の真ん中・地面。橋は Z の向き
const BRW=2.2;
part('ck_br_span','石橋の一間','半円アーチ(幅6m)の石橋の一間(長さ8m・幅4.4m・床の高さ6m)。石畳の床と低い欄干',MG,B=>{const A={u0:-3,u1:3,v0:0,vs:2.0,a:'r'};
 for(const s of[-1,1]){const f=F([s*BRW,0,0],[0,0,-s],Y,[s,0,0]);wallFace(B,'stone_cut',f,-4,4,0,6,[A])}reveal(B,'stone_cut|0.75',F([BRW,0,0],[0,0,-1],Y,[1,0,0]),A,2*BRW,0,false);
 quad(B,'cobble',[-BRW,6,-4],[BRW,6,-4],[BRW,6,4],[-BRW,6,4],[0,5,0]);for(const s of[-1,1])box(B,'stone_cut|0.95',.45,.9,8,s*(BRW-.225),6,0,0,'b');
 for(const s of[-1,1])box(B,'rubble|0.9',.5,.5,8,s*(BRW+.05),5.5,0,0,'')});
part('ck_br_pier','石橋の水切り(2つ)','アーチの間の脚の両横に出る三角の水切り(出1.4m・高さ3m)。上に斜めのかぶせ石',MG,B=>{for(const s of[-1,1]){const pts=[[s*BRW,-1],[s*(BRW+1.4),0],[s*BRW,1]];
 prism(B,'stone_cut',pts,F([0,0,0],X,[0,0,1],[0,1,0]),0,3,(a,b)=>Math.abs(Math.abs(a[0])-BRW)<1e-6&&Math.abs(Math.abs(b[0])-BRW)<1e-6);
 const ap=[s*(BRW+.35),3.9,0];tri(B,'rubble',[s*BRW,3,-1],[s*(BRW+1.4),3,0],ap,[s*BRW,0,0]);tri(B,'rubble',[s*(BRW+1.4),3,0],[s*BRW,3,1],ap,[s*BRW,0,0])}});
part('ck_br_abut','橋のたもとの台(8m角・高さ2m)','橋と門をつなぐ石の台の1段(塔の段と同じ8m角。根元の段)',MG,B=>{sqWall(B,'rubble',4,0,2);quad(B,'cobble',[-4,2,-4],[4,2,-4],[4,2,4],[-4,2,4],[0,1,0])});

// ==================== E 張り出し小塔と飾り ====================
part('ck_bz_round','張り出し小塔(丸)','壁や塔の角の上に持ち送りで張り出す丸い見張りの小塔(半径1.2m・高さ3m)。下に3段の持ち送り・矢狭間3つ・円すいの屋根',MD,B=>{
 ring(B,'rubble',.35,.75,-2.1,-1.3,10,{});ring(B,'rubble|0.95',.75,1.05,-1.3,-.6,10,{});ring(B,'rubble|0.9',1.05,1.25,-.6,0,10,{});
 ring(B,'stone_cut',1.2,1.2,0,3,10,{ph:PH(10)});for(let i=0;i<3;i++){const t=PI/2+TAU*i/3;box(B,'dark',.12,.9,.04,Math.cos(t)*1.21,1.0,Math.sin(t)*1.21,-t+PI/2,'')}
 ring(B,'slate',1.5,.04,3,6.2,10,{ph:PH(10),ks:['slate','slate|0.9']});finial(B,6.15)});
part('ck_bz_sq','張り出し小塔(四角)','四角い見張りの小塔(2m角・高さ2.6m)。持ち送りの上・四角すいの屋根',MD,B=>{for(let i=0;i<3;i++){const w=.8+i*.55;box(B,'rubble|0.95',w,.6,w,0,-1.8+i*.6,0,0,i?'':'')}
 for(let i=0;i<4;i++){const f=side(1,i);wallFace(B,'stone_cut',f,-1,1,0,2.6,[{u0:-.06,u1:.06,v0:.8,v1:1.8}]);fill(B,'dark',f,{u0:-.06,u1:.06,v0:.8,v1:1.8},-.02)}
 pyramid(B,'slate',1.3,2.4,2.6);finial(B,4.95)});
part('ck_stair_turret','階段の小塔(1段)','螺旋階段を包む細い丸い小塔(半径1.4m・高さ4m)。らせんに並ぶ小さな窓',MD,B=>{ring(B,'stone_cut',1.4,1.4,0,SH,12,{ph:PH(12)});
 for(let i=0;i<3;i++){const t=PI/2+i*1.9,y=.6+i*1.1;box(B,'dark',.14,.6,.04,Math.cos(t)*1.41,y,Math.sin(t)*1.41,-t+PI/2,'')}});
part('ck_stair_cap','階段の小塔の屋根','階段の小塔の頂の円すいの屋根(高さ3.4m)',MD,B=>{ring(B,'stone_cut',1.4,1.4,0,.5,12,{ph:PH(12)});ring(B,'slate',1.7,.04,.5,3.9,12,{ph:PH(12),ks:['slate','slate|0.9']});finial(B,3.85)});
part('ck_flag','旗','木の竿(高さ2.9m)と赤い旗(燕尾)',MD,B=>{box(B,'timber',.12,2.9,.12,0,0,0,0,'b');ring(B,'brass',.02,.1,2.9,3.1,6,{cap:true});
 plate(B,'paint_red',[[0,0],[1.5,0],[1.2,.45],[1.5,.9],[0,.9]],[.06,1.95,0],X,Y)});
part('ck_banner','垂れ幕','壁の表に垂らす長い布(幅1.2m・長さ3m)と真鍮の竿',MD,B=>{box(B,'brass',1.5,.08,.08,0,-.04,.08,0,'');plate(B,'paint_red',[[-.6,0],[.6,0],[.6,-2.6],[0,-3.0],[-.6,-2.6]],[0,0,.13],X,Y);
 plate(B,'brass',[[-.25,-.9],[.25,-.9],[.25,-1.5],[0,-1.75],[-.25,-1.5]],[0,0,.15],X,Y)});
part('ck_finial','頂の飾り','屋根の頂の真鍮の玉と針',MD,B=>finial(B,0));

// ==================== F 館と礼拝堂 ====================
// 館: 一間4m・壁の厚さ1m・壁の高さ7m(下の階は貯蔵、上の階が大広間)・内の幅10m・屋根の勾配50度
const HW=7,HD=5,HK=1.19;
const hallWin=u=>[{u0:u-.55,u1:u+.55,v0:3.0,vs:4.9,a:'p'},{u0:u-.07,u1:u+.07,v0:1.0,v1:1.9}];
function hallWall(B,H){const f=FZ(.5);wallFace(B,'stone_cut',f,-LW/2,LW/2,0,HW,H);H.forEach(h=>h.door?(reveal(B,'stone_cut|0.75',f,h,.8,0,false),fill(B,'door_wood',f,h,-.8)):hole(B,'stone_cut|0.8',f,h,.4));
 quad(B,'rubble|0.9',[-LW/2,HW,-.5],[LW/2,HW,-.5],[LW/2,HW,.5],[-LW/2,HW,.5],[0,0,0]);box(B,'rubble|0.9',LW,.3,.25,0,2.6,.62,0,'')}
part('ck_h_wall','館の壁(一間・高い窓)','上の階の大広間の尖頭窓(幅1.1m・真ん中に石の縦桟)と、下の階の小窓。床の高さに帯石',MH,B=>{hallWall(B,hallWin(0));box(B,'stone_cut|0.9',.2,2.4,.2,0,3.0,.2,0,'b')});
part('ck_h_door','館の壁(一間・戸口)','尖頭アーチの戸口(幅1.4m)と上の窓',MH,B=>hallWall(B,[{u0:-.7,u1:.7,v0:0,vs:1.9,a:'p',door:1},{u0:-.45,u1:.45,v0:3.6,vs:4.9,a:'p'}]));
part('ck_h_buttress','館の控え壁','段のある控え壁(幅0.9m・出1.4m・2度の水切り)',MH,B=>prism(B,'stone_cut|0.95',[[0,0],[1.4,0],[1.4,2.6],[1.0,3.1],[1.0,5.4],[.6,5.9],[.6,HW-.4],[0,HW]],F([0,0,0],[0,0,1],Y,[1,0,0]),-.45,.45,(a,b)=>flatBottom(a,b)||(a[0]===0&&b[0]===0)));
const GR=HK*(HD+.5);// 妻の三角の高さ
part('ck_h_gable','館の妻壁','妻の壁(幅11m)。大きな尖頭窓・三角の上の丸窓・斜めのかぶせ石',MH,B=>{const f=FZ(.5),W=HD+.5,H=[{u0:-1.0,u1:1.0,v0:2.6,vs:5.0,a:'p'}];wallFace(B,'stone_cut',f,-W,W,0,HW,H);hole(B,'stone_cut|0.8',f,H[0],.4);
 box(B,'stone_cut|0.9',.3,3.3,.3,0,2.6,.25,0,'b');plate(B,'stone_cut',[[-W,HW],[W,HW],[0,HW+GR]],[0,0,.5],X,Y);
 const c=r=>{const q=[];for(let i=0;i<10;i++){const a=TAU*i/10;q.push([r*Math.cos(a),HW+GR*.45+r*Math.sin(a)])}return q};plate(B,'rubble',c(.75),[0,0,.52],X,Y);plate(B,'dark',c(.55),[0,0,.54],X,Y);
 for(const s of[-1,1])rod(B,'rubble',[s*(W+.15),HW-.1,.5],[0,HW+GR+.25,.5],.6,1.05)});
part('ck_h_roof','館の屋根(一間)','勾配50度の切妻の一間(内の幅10m・軒の出0.4m)。棟の石',MH,B=>{const e=HD+.5+.4,y=HW-.4*HK;
 quad(B,'slate',[-LW/2,y,e],[LW/2,y,e],[LW/2,HW+GR,0],[-LW/2,HW+GR,0],[0,0,0]);quad(B,'slate',[LW/2,y,-e],[-LW/2,y,-e],[-LW/2,HW+GR,0],[LW/2,HW+GR,0],[0,0,0]);
 quad(B,'slate|0.7',[-LW/2,y-.02,e],[LW/2,y-.02,e],[LW/2,HW-.02,HD+.5],[-LW/2,HW-.02,HD+.5],[0,99,0]);quad(B,'slate|0.7',[LW/2,y-.02,-e],[-LW/2,y-.02,-e],[-LW/2,HW-.02,-HD-.5],[LW/2,HW-.02,-HD-.5],[0,99,0]);
 box(B,'rubble|0.75',LW,.25,.35,0,HW+GR-.12,0,0,'b')});
part('ck_h_chimney','館の煙突','壁の表に付く暖炉の胸(幅1.6m・出0.6m)と、屋根の上へ出る煙突。頂のかぶせ石と煙の口',MH,B=>{box(B,'stone_cut|0.96',1.6,HW+1.5,.6,0,0,.3,0,'bk');
 box(B,'stone_cut|0.96',1.0,GR+1.6,.8,0,HW+1.5,.4,0,'b');box(B,'rubble',1.25,.25,1.05,0,HW+GR+3.1,.4,0,'');quad(B,'dark',[-.3,HW+GR+3.36,.15],[.3,HW+GR+3.36,.15],[.3,HW+GR+3.36,.65],[-.3,HW+GR+3.36,.65],[0,0,.4])});
part('ck_h_dormer','館の屋根窓','屋根の斜面から立つ小さな切妻の窓(幅1.6m)。前の石の壁・ガラス・横の三角の頬・小さな切妻屋根',MH,B=>{const f=FZ(0),H=[{u0:-.4,u1:.4,v0:.55,v1:1.4}];wallFace(B,'stone_cut',f,-.8,.8,0,1.6,H);fill(B,'glass',f,H[0],-.1);
 reveal(B,'stone_cut|0.8',f,H[0],.1);plate(B,'stone_cut',[[-.8,1.6],[.8,1.6],[0,2.4]],[0,0,0],X,Y);const L1=1.1/HK,L2=1.9/HK;
 for(const s of[-1,1]){tri(B,'stone_cut|0.9',[s*.8,.5,0],[s*.8,1.6,0],[s*.8,1.6,-L1],[-s*9,1,-.3]);quad(B,'slate',[s*.95,1.5,.15],[0,2.5,.15],[0,2.5,-L2],[s*.95,1.5,-L1],[0,0,-.6])}});
part('ck_h_oriel','館の張り出し窓','上の階で持ち送りに乗る三面の張り出し窓(幅2.4m・出0.9m)。尖頭のガラス窓・下の持ち送り・上の小さな屋根',MH,B=>{
 const pts=[[-1.2,0],[-.6,.9],[.6,.9],[1.2,0]];for(let i=0;i<3;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;let n=[dz/l,0,-dx/l];if(n[0]*mx+n[2]*(mz+.3)<0)n=[-n[0],0,-n[2]];
  const f=F([a[0],0,a[1]],[dx/l,0,dz/l],Y,n),H=[{u0:l/2-.28,u1:l/2+.28,v0:.7,vs:1.8,a:'p'}];wallFace(B,'stone_cut',f,0,l,0,2.6,H);reveal(B,'stone_cut|0.8',f,H[0],.12);fill(B,'glass',f,H[0],-.12)}
 for(let i=0;i<3;i++){const a=pts[i],b=pts[i+1];tri(B,'rubble',[0,-1.5,0],[a[0],0,a[1]],[b[0],0,b[1]],[0,-3,0]);quad(B,'slate',[a[0]*1.12,2.6,a[1]*1.12+.0],[b[0]*1.12,2.6,b[1]*1.12],[b[0]*.4,3.4,b[1]*.2],[a[0]*.4,3.4,a[1]*.2],[0,0,0])}});
// 礼拝堂の後陣(半円・半径3m・高さ6m)と鐘の小屋
part('ck_c_apse','礼拝堂の後陣','東の端の半円の後陣(外の半径3m・高さ6m・4面)。尖頭窓2つと矢狭間2つ・半分の円すいの屋根',MH,B=>{const R=3,h=PI/8;
 for(let j=0;j<4;j++){const th=h+j*PI/4,Rc=R*Math.cos(h),nn=[Math.cos(th),0,Math.sin(th)],f=F([nn[0]*Rc,0,nn[2]*Rc],[-Math.sin(th),0,Math.cos(th)],Y,nn),hw=R*Math.sin(h);
  const H=j===1||j===2?[{u0:-.3,u1:.3,v0:2.0,vs:4.2,a:'p'}]:[{u0:-.07,u1:.07,v0:2.4,v1:3.8}];wallFace(B,'stone_cut',f,-hw,hw,0,6,H);H.forEach(q=>hole(B,'stone_cut|0.8',f,q,.4));
  const a0=th-h,a1=th+h;tri(B,'slate',[0,9,0],[R*1.12*Math.cos(a0),5.8,R*1.12*Math.sin(a0)],[R*1.12*Math.cos(a1),5.8,R*1.12*Math.sin(a1)],[0,5,0])}});
part('ck_c_bellcote','鐘の小屋','妻の上の石の鐘の枠(幅1.6m・高さ2.4m)。アーチの口・小さな切妻・真鍮の鐘',MH,B=>{const f=FZ(.25),A={u0:-.45,u1:.45,v0:.4,vs:1.2,a:'r'};
 wallFace(B,'stone_cut',f,-.8,.8,0,2.0,[A]);wallFace(B,'stone_cut',FZ(-.25),-.8,.8,0,2.0,[A],0,-1);reveal(B,'stone_cut|0.8',f,A,.5);for(const s of[-1,1])quad(B,'stone_cut|0.9',[s*.8,0,.25],[s*.8,0,-.25],[s*.8,2,-.25],[s*.8,2,.25],[-s*9,1,0]);
 for(const s of[-1,1])quad(B,'slate',[s*.95,1.95,.4],[0,2.6,.4],[0,2.6,-.4],[s*.95,1.95,-.4],[0,0,0]);ring(B,'brass',.28,.12,.65,1.05,8,{cap:true})});

// ==================== G 中庭 ====================
part('ck_well','井戸','石の井筒(半径0.9m)・水の暗がり・木の柱2本と横木・小さな板屋根',MY,B=>{ring(B,'rubble',.95,.9,0,.9,10,{});ring(B,'rubble|0.8',.6,.6,.3,.9,10,{dref:-5});
 for(let i=0;i<10;i++){const a=TAU*i/10,b=TAU*(i+1)/10;quad(B,'rubble|0.9',[.6*Math.cos(a),.9,.6*Math.sin(a)],[.9*Math.cos(a),.9,.9*Math.sin(a)],[.9*Math.cos(b),.9,.9*Math.sin(b)],[.6*Math.cos(b),.9,.6*Math.sin(b)],[0,0,0])}
 disc(B,'dark',.6,10,.5);for(const s of[-1,1])box(B,'timber',.16,2.3,.16,s*.75,.9,0,0,'b');box(B,'timber|0.8',1.7,.18,.18,0,2.2,0,0,'');
 for(const s of[-1,1])quad(B,'plank',[-1.1,3.2,0],[1.1,3.2,0],[1.1,2.5,s*.9],[-1.1,2.5,s*.9],[0,0,0])});
part('ck_shed','壁沿いの小屋(一間)','城壁の内の面に寄せた片流れの木の小屋(長さ4m・奥行き3m)。前の柱・板の横壁・屋根',MY,B=>{const d=3;
 for(const x of[-1.9,1.9])box(B,'timber',.2,2.4,.2,x,0,-d+.1,0,'b');box(B,'timber',LW,.2,.2,0,2.4,-d+.1,0,'');
 for(const s of[-1,1])quad(B,'plank',[s*1.98,0,0],[s*1.98,0,-d],[s*1.98,2.4,-d],[s*1.98,3.3,0],[-s*9,1,-1.5]);
 quad(B,'slate',[-LW/2,3.4,0],[LW/2,3.4,0],[LW/2,2.5,-d-.4],[-LW/2,2.5,-d-.4],[0,0,-1.5]);quad(B,'plank|0.6',[-LW/2,3.38,0],[LW/2,3.38,0],[LW/2,2.48,-d-.4],[-LW/2,2.48,-d-.4],[0,9,-1.5])});
part('ck_palisade','木の柵(一間)','先をとがらせた丸太の柵(長さ4m・高さ2.9m・12本)と横木',MY,B=>{for(let i=0;i<12;i++){const x=-LW/2+.17+i*.333;box(B,i%2?'bark':'bark|0.9',.3,2.55,.3,x,0,0,0,'b');ring(B,'bark|0.85',.2,.02,2.55,2.9,4,{cx:x,ph:PI/4})}
 box(B,'timber',LW,.2,.2,0,1.6,-.25,0,'')});

// ==================== 城の文化(castle_style.js)から、材料の差し替えと部品の選びを作る ====================
// 形の差し替え: 胸壁の凸の形(merlon)・塔の屋根(roof)。材料の差し替え: stone_cut→文化の壁・rubble→根元・slate→屋根。
export function castleCulture(c){const s=CS[c]||CS.eu,m=t=>TEX_MATERIAL[t]||null;
 const merlon=s.merlon==='none'?'plain':MERLON[s.merlon]?s.merlon:'square';
 const R={cone:'cone',tent:'tent',tentTall:'spire',spire:'spire',spike:'spire',dome:'dome',chhatri:'dome',hip:'cone_x',hip2:'cone_x',flat:null}[s.roof];
 const S={cone:'pyr',tent:'pyr',tentTall:'tall',spire:'tall',spike:'tall',dome:'dome',chhatri:'dome',hip:'hip',hip2:'hip2',flat:null}[s.roof];
 return{c,name:s.name,merlon,roofR:c==='ru'?'onion':R,roofS:S,over:s.roof==='hip'||s.roof==='hip2',batter:(s.batter||0)>0,
  mats:{stone_cut:m(s.tex.wall)||'stone_cut',rubble:m(s.tex.rubble)||'rubble',slate:m(s.tex.roof)||'slate'}}}
let CC=castleCulture('eu');
// 文化 c で、組む決まり id の種 seed の1つを組む。置いた部品それぞれに材料の差し替え(mat)をつける
export function assembleCastle(id,seed=1,c='eu'){const keep=CC;CC=castleCulture(c);try{const o=assemble(id,seed);o.L.forEach(it=>it.mat={...CC.mats,...(it.mat||{})});o.culture=CC;return o}finally{CC=keep}}
export const CASTLE_BUILDINGS=[];

// ==================== 部品で組む城の建物(cb_。組む決まり=組み合わせ表を作る道具) ====================
const pick=(r,a)=>a[Math.floor(r()*a.length)];
// 丸い塔を1本: 段の数 n・頂(胸壁/石落とし/木の張り出し)・屋根。返り値=頂の高さ
function roundTower(L,r,{x=0,z=0,ry=0,tag='rt4',n=3,batter=true,door=false,top=null,roof=undefined}={}){let y=0;const R=tag==='rt4'?4:3;
 if(batter){L.push({key:'ck_'+tag+'_batter',x,y,z,ry});y+=2}
 for(let i=0;i<n;i++){L.push({key:'ck_'+tag+'_'+(i===0&&door?'door':i>=n-1&&n>2?'win':pick(r,['slit','slit','seg'])),x,y,z,ry});y+=SH}
 if(CC.over){L.push({key:'ck_'+tag+'_roof_cone_x',x,y,z,ry});return y}
 const t=top||pick(r,['par','par','machi','hoard']);
 if(t==='hoard'){L.push({key:'ck_'+tag+'_hoard',x,y,z,ry});return y}
 L.push({key:t==='machi'?'ck_'+tag+'_machi':'ck_'+tag+'_par_'+CC.merlon,x,y,z,ry});
 const rf=roof===undefined?CC.roofR:roof;if(rf)L.push({key:'ck_'+tag+'_roof_'+rf,x,y,z,ry});else L.push({key:'ck_flag',x:x,y,z:z,ry});return y}
function squareTower(L,r,{x=0,z=0,ry=0,n=3,batter=true,door=false,bart=null,top=null}={}){let y=0;
 if(batter){L.push({key:'ck_st_batter',x,y,z,ry});y+=2}
 for(let i=0;i<n;i++){L.push({key:'ck_st_'+(i===0&&door?'door':i===n-1?'win':pick(r,['slit','seg'])),x,y,z,ry});y+=SH}
 if(CC.over){L.push({key:'ck_st_roof_'+CC.roofS,x,y,z,ry});return y}
 const t=top||pick(r,['par','machi']);L.push({key:t==='machi'?'ck_st_machi':'ck_st_par_'+CC.merlon,x,y,z,ry});
 if(CC.roofS)L.push({key:'ck_st_roof_'+CC.roofS,x,y,z,ry});
 if(bart==null?r()<.45:bart)for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])L.push({key:'ck_bz_round',x:x+sx*4.2,y:y-.2,z:z+sz*4.2,ry:0});
 if(!CC.roofS)L.push({key:'ck_flag',x,y,z,ry});return y}
// 城壁の一続き(n 間・X の向き・表が +Z)を、(x,z) を真ん中に ry で回して置く
function wallRun(L,r,{x=0,z=0,ry=0,n=4,h=2,top=null,batter=true,post=false,stair=-1,garde=-1,exclude=[],ends=false}={}){const c=Math.cos(ry),s=Math.sin(ry),at=(u,w)=>[x+u*c+w*s,z-u*s+w*c];
 const t=top||(CC.over?'par':pick(r,['par','par','machi','hoard'])),bt=batter;
 for(let i=0;i<n;i++){if(exclude.includes(i))continue;const u=-n*LW/2+LW/2+i*LW,[px,pz]=at(u,0);let y=0;
  if(bt){L.push({key:'ck_w_batter',x:px,y,z:pz,ry});y+=2}
  for(let j=0;j<h;j++){const top1=j===h-1;let k=top1?(i%2?'slit':'seg'):(post&&i===Math.floor(n/2)&&j===0?'postern':(i%3===1?'buttress':'seg'));L.push({key:'ck_w_'+k,x:px,y,z:pz,ry});y+=SH}
  L.push({key:'ck_w_string',x:px,y,z:pz,ry});
  L.push({key:t==='machi'?'ck_w_machi':t==='hoard'?'ck_w_hoard':'ck_w_par_'+CC.merlon,x:px,y,z:pz,ry});
  if(i===stair){const fl=bt?[['ck_w_stair_h',-1],['ck_w_stair_b2',2],['ck_w_stair_b6',6]]:[['ck_w_stair',0],['ck_w_stair_b4',4]];
   for(const [kk,du] of fl.slice(0,bt?h+1:h)){const [qx,qz]=at(u+du,0);L.push({key:kk,x:qx,y:0,z:qz,ry})}}
  if(i===garde)L.push({key:'ck_w_garderobe',x:px,y:y-3,z:pz,ry})}
 if(ends)for(const sg of[-1,1]){const [ex,ez]=at(sg*n*LW/2,0),rr=ry;let y=0;if(batter){L.push({key:'ck_w_end_b',x:ex,y,z:ez,ry:rr});y+=2}
  for(let j=0;j<h;j++){L.push({key:'ck_w_end',x:ex,y,z:ez,ry:rr});y+=SH}if(t!=='machi'&&t!=='hoard')L.push({key:'ck_w_end_top',x:ex,y,z:ez,ry:rr})}
 return(bt?2:0)+h*SH}

addHouse('cb_tower_round','丸い塔(部品で組む)','丸い塔: 裾広がり・矢狭間と窓の段2〜4・頂は胸壁か石落としか木の張り出し・文化の屋根。半分の塔に階段の小塔',r=>{const L=[],tag=r()<.6?'rt4':'rt3',n=2+Math.floor(r()*3),R=tag==='rt4'?4:3;
 const y=roundTower(L,r,{tag,n,door:true,batter:CC.batter||r()<.6});if(r()<.5){let yy=0;const sx=R+.6;for(;yy<y-.1;yy+=SH)L.push({key:'ck_stair_turret',x:-sx*.7,y:yy,z:-sx*.7,ry:0});L.push({key:'ck_stair_cap',x:-sx*.7,y:yy,z:-sx*.7,ry:0})}
 return{L,size:{w:2*R+4,d:2*R+4,h:y+R*3}}});
addHouse('cb_tower_square','四角い塔(部品で組む)','四角い塔(8m角): 裾広がり・段2〜4・隅石・頂は胸壁か石落とし・角の張り出し小塔・文化の屋根',r=>{const L=[],n=2+Math.floor(r()*3),y=squareTower(L,r,{n,door:true,batter:CC.batter||r()<.6});
 if(r()<.4)L.push({key:'ck_banner',x:0,y:y-1.2,z:4,ry:0});return{L,size:{w:12,d:12,h:y+10}}});
addHouse('cb_tower_oct','八角の塔(部品で組む)','八角の塔: 段3〜4(矢狭間・尖頭窓)・胸壁・尖塔か旗',r=>{const L=[],n=3+Math.floor(r()*2);let y=0;
 for(let i=0;i<n;i++){L.push({key:'ck_ot_'+(i===0?'door':i===n-1?'win':pick(r,['slit','seg','win'])),x:0,y,z:0,ry:0});y+=SH}
 L.push({key:'ck_ot_par_'+CC.merlon,x:0,y,z:0,ry:0});if(CC.roofR&&!CC.over)L.push({key:'ck_ot_roof_spire',x:0,y,z:0,ry:0});else L.push({key:'ck_flag',x:0,y,z:0,ry:0});return{L,size:{w:10,d:10,h:y+12}}});
addHouse('cb_wall_run','城壁の一続き(部品で組む)','城壁 3〜6間: 裾広がり・2段(控え壁・矢狭間)・帯石・頂は胸壁か石落としか木の張り出し・内の階段・通用口・便所の張り出し・壁沿いの小屋',r=>{const L=[],n=3+Math.floor(r()*4);
 const h=wallRun(L,r,{n,h:2,ends:true,post:r()<.5,stair:0,garde:r()<.5?n-1:-1,batter:CC.batter||r()<.6});
 for(let i=1;i<n;i++)if(r()<.4)L.push({key:'ck_shed',x:-n*LW/2+LW/2+i*LW,y:0,z:-WT/2,ry:0});return{L,size:{w:n*LW+2,d:10,h:h+3}}});
addHouse('cb_gatehouse','門の建屋(部品で組む)','門: 通り抜けの建屋・上の段・頂の胸壁か石落とし・両脇の丸い塔・落とし格子・扉・跳ね橋・張り出しの見張り',r=>{const L=[];
 L.push({key:'ck_g_block',x:0,y:0,z:0,ry:0},{key:'ck_portcullis',x:0,y:0,z:3.5,ry:0},{key:'ck_g_doors',x:0,y:0,z:1.6,ry:0},{key:'ck_drawbridge',x:0,y:0,z:4,ry:0});
 L.push({key:'ck_st_win',x:0,y:6,z:0,ry:0});const top=r()<.5?'machi':'par';if(CC.over)L.push({key:'ck_st_roof_'+CC.roofS,x:0,y:10,z:0,ry:0});else{L.push({key:top==='machi'?'ck_st_machi':'ck_st_par_'+CC.merlon,x:0,y:10,z:0,ry:0});if(CC.roofS&&r()<.5)L.push({key:'ck_st_roof_'+CC.roofS,x:0,y:10,z:0,ry:0})}
 if(top!=='machi'||CC.over)L.push({key:'ck_bretache',x:0,y:8.3,z:4,ry:0});
 const tag=r()<.5?'rt4':'rt3',T=[];roundTower(T,r,{tag,n:3,batter:true});for(const s of[-1,1])T.forEach(it=>L.push({...it,x:it.x+s*(tag==='rt4'?6.5:5.8),z:it.z+1}));// 両脇の塔は同じ形(門は左右そろえる)
 return{L,size:{w:24,d:16,h:26}}});
addHouse('cb_keep','天守(部品で組む)','天守(12m角): 裾広がり・段3〜4(付柱と角の控え壁)・高い戸口・頂の胸壁・隠れる屋根・角の小塔・前の建屋(階段室)・垂れ幕',r=>{const L=[];let y=0;const n=3+Math.floor(r()*2);
 L.push({key:'ck_kp_batter',x:0,y,z:0,ry:0});y+=2;for(let i=0;i<n;i++){L.push({key:'ck_kp_'+(i===0?'slit':i===1?'door':i===n-1?'win':pick(r,['win','slit','seg'])),x:0,y,z:0,ry:0});y+=SH}
 if(CC.over){L.push({key:'ck_kp_roof_'+CC.roofS,x:0,y,z:0,ry:0})}else{L.push({key:'ck_kp_par_'+CC.merlon,x:0,y,z:0,ry:0},{key:'ck_kp_roof',x:0,y,z:0,ry:0});
  if(r()<.7)for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])L.push({key:'ck_kp_turret',x:sx*(KH-.5),y,z:sz*(KH-.5),ry:0})}
 L.push({key:'ck_kp_fore',x:0,y:0,z:KH+.3,ry:0});if(r()<.6)L.push({key:'ck_banner',x:3.6,y:y-1.5,z:KH,ry:0});return{L,size:{w:18,d:26,h:y+8}}});
function hall(L,r,{x=0,z=0,n=4,chapel=false}={}){const W=n*LW;
 for(let i=0;i<n;i++){const u=x-W/2+LW/2+i*LW;L.push({key:!chapel&&i===1?'ck_h_door':'ck_h_wall',x:u,y:0,z:z+HD,ry:0},{key:chapel&&i===0?'ck_h_door':'ck_h_wall',x:u,y:0,z:z-HD,ry:PI},{key:'ck_h_roof',x:u,y:0,z,ry:0});
  if(i>0){L.push({key:'ck_h_buttress',x:u-LW/2,y:0,z:z+HD+.5,ry:0},{key:'ck_h_buttress',x:u-LW/2,y:0,z:z-HD-.5,ry:PI})}}
 L.push({key:'ck_h_gable',x:x-W/2+.5,y:0,z,ry:-PI/2});if(!chapel)L.push({key:'ck_h_gable',x:x+W/2-.5,y:0,z,ry:PI/2});
 return W}
addHouse('cb_hall','館(部品で組む)','館(大広間): 一間3〜5・高い尖頭窓・戸口・控え壁・妻壁2つ・勾配50度の屋根・煙突・屋根窓・張り出し窓',r=>{const L=[],n=3+Math.floor(r()*3),W=hall(L,r,{n});
 L.push({key:'ck_h_chimney',x:-W/2+LW*1.5+(n>3?LW:0),y:0,z:-HD-.5,ry:PI});for(let i=0;i<n;i++)if(i!==1&&r()<.45)L.push({key:'ck_h_dormer',x:-W/2+LW/2+i*LW,y:HW+1.2,z:HD+.5-1.43,ry:0});
 if(r()<.6)L.push({key:'ck_h_oriel',x:-W/2+LW/2+(n-1)*LW,y:3.2,z:HD+.5,ry:0});return{L,size:{w:W+4,d:16,h:HW+GR+4}}});
addHouse('cb_chapel','礼拝堂(部品で組む)','礼拝堂: 身廊の一間2〜3・西の妻・東の妻と半円の後陣・鐘の小屋・控え壁',r=>{const L=[],n=2+Math.floor(r()*2),W=hall(L,r,{n,chapel:true});
 L.push({key:'ck_h_gable',x:W/2-.5,y:0,z:0,ry:PI/2},{key:'ck_c_apse',x:W/2,y:0,z:0,ry:PI/2},{key:'ck_c_bellcote',x:-W/2,y:HW+GR-.45,z:0,ry:PI/2});return{L,size:{w:W+8,d:16,h:HW+GR+3}}});
addHouse('cb_bridge','石橋と門(部品で組む)','石橋: アーチの一間2〜4・水切り・石畳と欄干・両のたもとの台と門の建屋',r=>{const L=[],n=2+Math.floor(r()*3);
 for(let i=0;i<n;i++)L.push({key:'ck_br_span',x:0,y:0,z:8*i+4,ry:0});for(let i=1;i<n;i++)L.push({key:'ck_br_pier',x:0,y:0,z:8*i,ry:0});
 for(const zz of[-4,8*n+4])L.push({key:'ck_br_abut',x:0,y:0,z:zz,ry:0},{key:'ck_br_abut',x:0,y:2,z:zz,ry:0},{key:'ck_br_abut',x:0,y:4,z:zz,ry:0});
 L.push({key:'ck_g_block',x:0,y:6,z:-4,ry:0},{key:'ck_portcullis',x:0,y:6,z:-.5,ry:0},{key:'ck_g_doors',x:0,y:6,z:-2.4,ry:0},{key:CC.over?'ck_st_roof_'+CC.roofS:'ck_st_par_'+CC.merlon,x:0,y:12,z:-4,ry:0});
 if(!CC.over&&r()<.6)L.push({key:'ck_bretache',x:0,y:14.3,z:0,ry:0});return{L,size:{w:12,d:8*n+18,h:18},cz:0}});
addHouse('cb_corner','城の角(部品で組む)','城の角: 丸い塔(大)と、直角に出る城壁2本(3間ずつ)。壁の階段と張り出しの見張り',r=>{const L=[],top=CC.over?'par':pick(r,['par','machi','hoard']),bt=CC.batter||r()<.6;
 const y=roundTower(L,r,{tag:'rt4',n:3,batter:true});wallRun(L,r,{x:-3.92-6,z:0,ry:0,n:3,top,stair:0,batter:bt,ends:true});wallRun(L,r,{x:0,z:3.92+6,ry:PI/2,n:3,top,batter:bt,ends:true});
 return{L,size:{w:24,d:24,h:y+8}}});
// 城まるごと(部品だけで): 32m角の囲み・角の丸い塔4・表の門・奥の天守・館・礼拝堂・井戸・小屋
addHouse('cb_castle','小さな城(部品だけで組む)','40m角の城壁(各面8間)・角の丸い塔4本・表の門の建屋と両脇の塔・天守と前の建屋・館・礼拝堂・井戸・奥の壁の階段・壁沿いの小屋。すべて段1の部品',r=>{const L=[],E=20,top=CC.over?'par':pick(r,['par','par','machi','hoard']),bt=CC.batter||r()<.5;
 for(const [sx,sz] of[[1,1],[1,-1],[-1,1],[-1,-1]])roundTower(L,r,{x:sx*(E-.08),z:sz*(E-.08),tag:'rt4',n:3,batter:true});
 wallRun(L,r,{x:0,z:E,ry:0,n:8,top,exclude:[3,4],batter:bt});wallRun(L,r,{x:0,z:-E,ry:PI,n:8,top,batter:bt,garde:5,stair:0});
 wallRun(L,r,{x:E,z:0,ry:PI/2,n:8,top,batter:bt,post:r()<.5});wallRun(L,r,{x:-E,z:0,ry:-PI/2,n:8,top,batter:bt,garde:r()<.5?2:-1});
 // 門(表の真ん中・壁の厚みの真ん中に合わせる)
 L.push({key:'ck_g_block',x:0,y:0,z:E,ry:0},{key:'ck_portcullis',x:0,y:0,z:E+3.5,ry:0},{key:'ck_g_doors',x:0,y:0,z:E+1.6,ry:0},{key:'ck_drawbridge',x:0,y:0,z:E+4,ry:0},{key:'ck_st_slit',x:0,y:6,z:E,ry:0});
 L.push({key:CC.over?'ck_st_roof_'+CC.roofS:(top==='machi'?'ck_st_machi':'ck_st_par_'+CC.merlon),x:0,y:10,z:E,ry:0});if(top!=='machi'&&!CC.over)L.push({key:'ck_bretache',x:0,y:8.3,z:E+4,ry:0});
 // 天守(奥の真ん中。奥の壁との間に階段の通る幅を残す)
 const KZ=-E+10.2;let y=0;L.push({key:'ck_kp_batter',x:0,y,z:KZ,ry:0});y+=2;for(let i=0;i<3;i++){L.push({key:'ck_kp_'+['slit','door','win'][i],x:0,y,z:KZ,ry:0});y+=SH}
 if(CC.over)L.push({key:'ck_kp_roof_'+CC.roofS,x:0,y,z:KZ,ry:0});else{L.push({key:'ck_kp_par_'+CC.merlon,x:0,y,z:KZ,ry:0},{key:'ck_kp_roof',x:0,y,z:KZ,ry:0});for(const [sx,sz] of[[1,1],[-1,1],[1,-1],[-1,-1]])L.push({key:'ck_kp_turret',x:sx*(KH-.5),y,z:KZ+sz*(KH-.5),ry:0})}
 L.push({key:'ck_kp_fore',x:0,y:0,z:KZ+KH+.3,ry:0});
 // 部品の並びを回して置く(a=縦軸まわりの回し。部品の回しと置き場所を同じ向きに回す)
 const put=(list,cx,cz,a)=>{const c=Math.cos(a),sn=Math.sin(a);list.forEach(it=>L.push({...it,x:cx+it.x*c+it.z*sn,z:cz-it.x*sn+it.z*c,ry:(it.ry||0)+a}))};
 // 館(右の壁沿い・2間。表は中庭へ、裏の控え壁は城壁に入る。裏に煙突)
 const hb=[];hall(hb,r,{n:3});hb.push({key:'ck_h_chimney',x:-4,y:0,z:-HD-.5,ry:PI});if(r()<.6)hb.push({key:'ck_h_oriel',x:4,y:3.2,z:HD+.5,ry:0});put(hb,E-WT/2-HD-.5,7.5,-PI/2);
 // 礼拝堂(左の壁沿い・2間。戸口は中庭へ、後陣は表へ、鐘の小屋は奥の妻の上)
 const cb=[];hall(cb,r,{n:2,chapel:true});cb.push({key:'ck_h_gable',x:3.5,y:0,z:0,ry:PI/2},{key:'ck_c_apse',x:4,y:0,z:0,ry:PI/2},{key:'ck_c_bellcote',x:-4,y:HW+GR-.45,z:0,ry:PI/2});put(cb,-E+WT/2+HD+.5,7,-PI/2);
 // 井戸(中庭の真ん中)・小屋(表の壁の内、門の両わき)
 L.push({key:'ck_well',x:0,y:0,z:9,ry:0});for(const x of[-12,-8,8,12])if(r()<.7)L.push({key:'ck_shed',x,y:0,z:E-WT/2,ry:0});
 return{L,size:{w:2*E+12,d:2*E+12,h:30}}});
for(const id of RULE_IDS_CB())CASTLE_BUILDINGS.push(id);
function RULE_IDS_CB(){return['cb_castle','cb_corner','cb_wall_run','cb_tower_round','cb_tower_square','cb_tower_oct','cb_gatehouse','cb_keep','cb_hall','cb_chapel','cb_bridge']}
// 12-15 第2便(castle_parts2.js)が同じ形の道具・組む道具を使うために出す(中身は変えない)
export const CK={PI,TAU,LW,WT,SH,PT,PB,KH,HW,HD,HK,GR,RN,BRW,MW,MR,MS,MO,MK,MG,MH,MD,MY,F,P,FZ,tri,quad,wallFace,reveal,fill,hole,prism,flatBottom,facet,side,disc,PH,
 MERLON,merlon,merW,corbels,ringWall,ringPar,sqWall,quoins,sqPar,pyramid,hipRoof,finial,roofCone,roofDome,ROOFS_R,ROOFS_S,stair,slitH,wallPar,
 pick,roundTower,squareTower,wallRun,hall,cc:()=>CC};
