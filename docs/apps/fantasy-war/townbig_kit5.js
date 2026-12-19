// 街の大きな建物の部品 第5回: 市場町の組・西の族(政=市庁舎・交易=大倉庫と取引所・宿=宿屋と馬車宿。12-19・項目 m-townparts・仕様 parts_spec.html 0-17-5)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の CivicWest・TradeWest・InnWest(親の基準クラス「物」の派生)。
// 市場町になった時に一度に現れる3つの働きの器。小の段は家や今ある街の物(村長の家・市場の館・家の宿)なので、中と大だけを作る(仕様 0-17 の表)。
// 様式(1つの建物の中でそろえる): 石(stone)・木骨(timber。1階は石、上は柱と梁の組みと漆喰)・煉瓦の段の妻(brick。北の煉瓦の町)・寄棟(hip。市庁舎だけ)。
// 手本(文章の資料・形の考え方だけ): 市庁舎=フランドルとドイツの市庁舎(1階が市の開いたアーケード・上が議場・前に鐘楼。大はブルッヘの鐘楼とブリュッセルのギルドハウス)/
//   大倉庫=ハンザの倉(リューベックとアムステルダムの妻を道に向けた倉・荷揚げの梁と縦に並ぶ荷の戸)/取引所=アントウェルペンの取引所(中庭を倉が囲む)/
//   宿屋=英国とドイツの馬車宿(表の棟の真ん中を馬車が抜けるアーチ・中庭・厩・回廊のある客室の棟)。
// 材料キー: 壁=stone_cut・飾り=stone_rough・屋根=slate(文化で差し替える。townbig_mono.js の PAL)・木骨=timber・漆喰=plaster・窓=glass・戸=door_wood・開口の暗がり=dark・時計=paint_white と brass。
// 原点: 部品の真ん中の地面・表=+Z・単位m。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {dome} from './townbig_kit3.js';
const PI=Math.PI,TAU=2*PI,Z=[0,0,1];
const W='stone_cut',TR='stone_rough',R='slate',TM='timber',PS='plaster',GL='glass',DR='door_wood',DK='dark',GD='brass',CB='cobble_square',SH='shutter_plain',PL='plank';
const quad=(B,k,a,b,c,d)=>{B.two(k,a,b,c);B.two(k,a,c,d)};
const rect=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
const archP=(w,h,n=6)=>{const P=[[-w/2,0],[w/2,0],[w/2,h-w/2]];for(let i=1;i<n;i++){const a=PI*i/n;P.push([w/2*Math.cos(a),h-w/2+w/2*Math.sin(a)])}P.push([-w/2,h-w/2]);return P};
const pointed=(w,h)=>{const s=w*.75,P=[[-w/2,0],[w/2,0],[w/2,h-s]];for(let i=1;i<6;i++){const a=PI/2*i/6;P.push([w/2-w*(1-Math.cos(a))*.5,h-s+s*Math.sin(a)])}P.push([0,h]);for(let i=5;i>0;i--){const a=PI/2*i/6;P.push([-w/2+w*(1-Math.cos(a))*.5,h-s+s*Math.sin(a)])}P.push([-w/2,h-s]);return P};
const circ=(r,n=16)=>Array.from({length:n},(_,i)=>[r*Math.cos(TAU*i/n),r*Math.sin(TAU*i/n)]);
// 壁の面に貼る板(z の面=±Z を向く・x の面=±X を向く)。s=向き
const onZ=(B,k,z,s,x,y,pts)=>plate(B,k,pts,[x,y,z+s*.04],X,Y),onX=(B,k,x,s,z,y,pts)=>plate(B,k,pts,[x+s*.04,y,z],Z,Y);
const roofZ=(B,k,hw,y0,rise,z0,z1,o=.4)=>[-1,1].forEach(s=>quad(B,k,[s*(hw+o),y0-o*rise/hw,z0],[s*(hw+o),y0-o*rise/hw,z1],[0,y0+rise,z1],[0,y0+rise,z0]));
const roofX=(B,k,hd,y0,rise,x0,x1,o=.4)=>[-1,1].forEach(s=>quad(B,k,[x0,y0-o*rise/hd,s*(hd+o)],[x1,y0-o*rise/hd,s*(hd+o)],[x1,y0+rise,0],[x0,y0+rise,0]));
const gableZ=(B,k,hw,y0,rise,z)=>plate(B,k,[[-hw,0],[hw,0],[0,rise]],[0,y0,z],X,Y);
const gableX=(B,k,hd,y0,rise,x)=>plate(B,k,[[-hd,0],[hd,0],[0,rise]],[x,y0,0],Z,Y);
// 寄棟屋根(半分の幅 hw・半分の長さ hl・軒 y0・上がり rise)
function hipRoof(B,k,hw,hl,y0,rise,o=.4,ax='z'){const a=hw+o,b=hl+o,y=y0-o*rise/hw,r=Math.max(0,hl-hw),P=p=>ax==='x'?[p[2],p[1],p[0]]:p,T=[[0,y0+rise,-r],[0,y0+rise,r]].map(P);
 quad(B,k,P([-a,y,-b]),P([-a,y,b]),T[1],T[0]);quad(B,k,P([a,y,b]),P([a,y,-b]),T[0],T[1]);B.two(k,P([-a,y,b]),P([a,y,b]),T[1]);B.two(k,P([a,y,-b]),P([-a,y,-b]),T[0])}
// 段の妻(からす段。z の面・半分の幅 hw・付け根 y0・高さ rise・段 n)。屋根より少し上に出す
const crowZ=(B,k,hw,y0,rise,z,n=6,t=.6)=>{for(let i=0;i<n;i++){const w=2*hw*(1-(i+.5)/n)+.6;box(B,k,w,rise/n+.25,t,0,y0+rise*i/n,z)}};
// 木骨の面(z の面・x0〜x1・y0〜y1)。上下の横木・1.2mごとの柱・端の間に斜めの筋かい。柱は1階分(3m未満)ずつ
function timberZ(B,z,s,x0,x1,y0,y1){const t=.22,zz=z+s*.08,n=Math.max(2,Math.round((x1-x0)/1.2));
 for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n+.13,b=x0+(x1-x0)*(i+1)/n-.13;rod(B,TM,[a,y0,zz],[b,y0,zz],t,t);rod(B,TM,[a,y1,zz],[b,y1,zz],t,t)}
 for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;rod(B,TM,[x,y0-.11,zz],[x,y1+.11,zz],t,t)}rod(B,TM,[x0,y0,zz],[x0+(x1-x0)/n,y1,zz],t,t);rod(B,TM,[x1,y0,zz],[x1-(x1-x0)/n,y1,zz],t,t)}
function timberX(B,x,s,z0,z1,y0,y1){const t=.22,xx=x+s*.08,n=Math.max(2,Math.round((z1-z0)/1.2));
 for(let i=0;i<n;i++){const a=z0+(z1-z0)*i/n+.13,b=z0+(z1-z0)*(i+1)/n-.13;rod(B,TM,[xx,y0,a],[xx,y0,b],t,t);rod(B,TM,[xx,y1,a],[xx,y1,b],t,t)}
 for(let i=0;i<=n;i++){const z=z0+(z1-z0)*i/n;rod(B,TM,[xx,y0-.11,z],[xx,y1+.11,z],t,t)}rod(B,TM,[xx,y0,z0],[xx,y1,z0+(z1-z0)/n],t,t);rod(B,TM,[xx,y0,z1],[xx,y1,z1-(z1-z0)/n],t,t)}
// 窓の列(z の面・幅 span を k 等分・高さ y・窓 w×h)と雨戸
const winRowZ=(B,z,s,span,k,y,w,h,{sh=null,pt=false,x0=0}={})=>{for(let i=0;i<k;i++){const x=x0-span/2+span*(i+.5)/k;onZ(B,GL,z,s,x,y,pt?pointed(w,h):rect(w,h));if(sh){onZ(B,sh,z,s,x-w*.75,y,rect(w*.5,h));onZ(B,sh,z,s,x+w*.75,y,rect(w*.5,h))}}};
const winRowX=(B,x,s,span,k,y,w,h,{sh=null,pt=false,z0=0}={})=>{for(let i=0;i<k;i++){const z=z0-span/2+span*(i+.5)/k;onX(B,GL,x,s,z,y,pt?pointed(w,h):rect(w,h));if(sh){onX(B,sh,x,s,z-w*.75,y,rect(w*.5,h));onX(B,sh,x,s,z+w*.75,y,rect(w*.5,h))}}};
// 時計の文字盤(z の面)
const clockZ=(B,z,s,y,r)=>{onZ(B,'paint_white',z,s,0,y,circ(r,16));const zz=z+s*.1;rod(B,GD,[0,y,zz],[0,y+r*.75,zz],.12,.06);rod(B,GD,[0,y,zz],[r*.5,y-r*.2,zz],.12,.06)};
const clockX=(B,x,s,y,r)=>{onX(B,'paint_white',x,s,0,y,circ(r,16));const xx=x+s*.1;rod(B,GD,[xx,y,0],[xx,y+r*.75,0],.12,.06);rod(B,GD,[xx,y,0],[xx,y-r*.2,r*.5],.12,.06)};

// ==================== 政: 市庁舎 ====================
// 本館(議場の棟)。棟は Z 向き・妻を表(+Z)に向ける。g=1階(市のアーケード)・u=上の階(議場)
function hall(B,{w,l,g,u,rise,sty}){const hw=w/2,hl=l/2,H=g+u,na=Math.max(3,Math.round(l/4));
 if(sty==='hip'){box(B,W,w,H,l,0,0,0);box(B,TR,w+.2,.3,l+.2,0,g,0);for(const s of[-1,1]){winRowX(B,s*hw,s,l-2,na,1,1.2,2.2,{sh:'shutter_green'});winRowX(B,s*hw,s,l-2,na,g+1,1.3,2.6,{sh:'shutter_green'})}
  onZ(B,TR,hl,1,0,0,archP(3,4.4));onZ(B,DR,hl+.02,1,0,0,rect(2.2,2.9));winRowZ(B,hl,1,w-2,3,g+1,1.3,2.6,{sh:'shutter_green'});winRowZ(B,-hl,-1,w-2,3,g+1,1.3,2.6);
  hipRoof(B,R,hw,hl,H,rise*.75);for(const s of[-1,1])for(let i=0;i<Math.max(2,na-2);i++){const z=-hl+2+(l-4)*(i+.5)/Math.max(2,na-2),x=s*(hw-1.2),y=H+1;box(B,PS,1.4,1.6,1.4,x,y-.3,z);onX(B,GL,x+s*.7,s,z,y,rect(.8,1));roofX(B,R,.7,y+1.3,.9,x-.8,x+.8,.15)}
  return H+rise*.75}
 box(B,W,w,g,l,0,0,0);box(B,TR,w+.2,.3,l+.2,0,g,0);for(const s of[-1,1])for(let i=0;i<na;i++){const z=-hl+l*(i+.5)/na;onX(B,DK,s*hw,s,z,0,archP(2.6,3.8))}
 onZ(B,DK,hl,1,0,0,archP(3,4))
 if(sty==='timber'){const j=.6;box(B,PS,w+2*j,u,l+2*j,0,g+.3,0);for(const s of[-1,1]){timberX(B,s*(hw+j),s,-hl-j,hl+j,g+.3,g+.3+u-.15);winRowX(B,s*(hw+j),s,l-2,na,g+1.4,1.1,1.8)}
  for(const s of[-1,1]){timberZ(B,s*(hl+j),s,-hw-j,hw+j,g+.3,g+.3+u-.15);winRowZ(B,s*(hl+j),s,w-3,3,g+1.4,1.1,1.8)}
  const y0=g+.3+u;roofZ(B,R,hw+j,y0,rise,-hl-j-.3,hl+j+.3,.4);for(const s of[-1,1]){gableZ(B,PS,hw+j,y0,rise,s*(hl+j));const zz=s*(hl+j+.08);for(const f of[-.5,0,.5])rod(B,TM,[f*(hw+j),y0,zz],[f*(hw+j),y0+rise*(1-Math.abs(f)),zz],.22,.22);rod(B,TM,[-(hw+j)*.5,y0+rise*.5,zz],[(hw+j)*.5,y0+rise*.5,zz],.22,.22)}
  return y0+rise}
 box(B,W,w,u,l,0,g+.3,0);for(const s of[-1,1])winRowX(B,s*hw,s,l-2,na,g+1.2,1.4,u-2.2,{pt:true});winRowZ(B,hl,1,w-3,3,g+1.2,1.4,u-2.2,{pt:true});winRowZ(B,-hl,-1,w-3,3,g+1.2,1.4,u-2.2,{pt:true});
 const y0=g+.3+u;box(B,TR,w+.3,.4,l+.3,0,y0-.4,0);roofZ(B,R,hw,y0,rise,-hl+.3,hl-.3,.3);for(const s of[-1,1]){crowZ(B,W,hw,y0,rise,s*(hl-.3),7,.6);onZ(B,GL,s*(hl),s,0,y0+rise*.3,circ(1,12).map(([a,b])=>[a,b+1]))}return y0+rise+.3}
// 鐘楼(四角い塔)。s=一辺・h=塔の胴の高さ・top=頂の形
function belfry(B,{s,h,top,oct=0}){const hs=s/2;box(B,W,s,h,s,0,0,0);for(let y=6;y<h-4;y+=6)box(B,TR,s+.3,.3,s+.3,0,y,0);onZ(B,TR,hs,1,0,0,archP(2.6,4));onZ(B,DR,hs+.02,1,0,0,rect(1.9,2.9));
 clockZ(B,hs,1,h-6,s*.28);clockX(B,hs,1,h-6,s*.28);clockX(B,-hs,-1,h-6,s*.28);for(const f of[-1,1]){onZ(B,DK,f*hs,f,0,h-3.6,archP(s*.32,3));onX(B,DK,f*hs,f,0,h-3.6,archP(s*.32,3))}
 box(B,TR,s+.6,.6,s+.6,0,h,0);let y=h+.6;
 if(oct){ring(B,W,hs*.92,hs*.86,y,y+oct,8,{ph:PI/8});for(let i=0;i<8;i++){const a=TAU*(i+.5)/8,m=hs*.86;plate(B,DK,archP(1,oct*.5),[m*Math.cos(a),y+oct*.3,m*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}ring(B,TR,hs,hs,y+oct,y+oct+.5,8,{ph:PI/8,cap:true});y+=oct+.5}
 if(top==='spire'){for(const x of[-1,1])for(const z of[-1,1])ring(B,R,.5,0,h+.6,h+3,4,{cx:x*(hs-.2),cz:z*(hs-.2),ph:PI/4});const sh=s*1.4;ring(B,R,hs*.9,0,y,y+sh,8,{ph:PI/8});ring(B,GD,.08,.08,y+sh-.2,y+sh+1,6);return y+sh+1}
 if(top==='cupola'){ring(B,W,hs*.72,hs*.72,y,y+s*.5,8,{ph:PI/8});for(let i=0;i<8;i++){const a=TAU*(i+.5)/8,m=hs*.72*Math.cos(PI/8)+.04;plate(B,DK,archP(s*.18,s*.32),[m*Math.cos(a),y+s*.08,m*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}
  ring(B,TR,hs*.8,hs*.8,y+s*.5,y+s*.5+.4,8,{cap:true,ph:PI/8});const t=dome(B,'metal_green',hs*.72,y+s*.5+.4,{kind:'onion',n:12,fin:false});ring(B,'metal_green',.25,0,t,t+1.6,6);ring(B,GD,.06,.06,t+1.4,t+2.2,6);return t+2.2}
 // turret: 胸壁と角の小塔・真ん中の低い尖り屋根
 for(let i=0;i<Math.round(s/1.2);i++){const o=-hs+.3+(s-.6)*i/(Math.round(s/1.2)-1);for(const f of[-1,1]){box(B,TR,.6,.9,.5,o,y,f*(hs+.05));box(B,TR,.5,.9,.6,f*(hs+.05),y,o)}}
 for(const x of[-1,1])for(const z of[-1,1]){ring(B,W,.75,.75,h-2.5,y+1.6,8,{cx:x*hs,cz:z*hs});ring(B,R,.95,0,y+1.6,y+4,8,{cx:x*hs,cz:z*hs})}const sh=s*.9;ring(B,R,hs*.75,0,y,y+sh,8,{ph:PI/8});ring(B,GD,.08,.08,y+sh-.2,y+sh+.8,6);return y+sh+.8}
const HALL={M:{w:16,l:20,g:4.5,u:6,rise:8},L:{w:22,l:26,g:5.5,u:7.5,rise:10}};
for(const st of['M','L'])for(const [sty,nm,md] of [['stone','石の市庁舎(段の妻)','1階が市のアーケード、上の階に尖った高窓の議場、表と裏にからす段の妻'],['timber','木骨の市庁舎','1階が石のアーケード、上の階が張り出した木骨と漆喰の議場、木骨の妻'],['hip','寄棟の市庁舎','石の2階建て、緑の雨戸の窓、寄棟屋根と屋根窓、表に扉口']]){
 const P=HALL[st];part('cv_'+st+'_hall_'+sty,(st==='M'?'市庁舎':'大市庁舎')+'の本館('+nm+')',P.w+'×'+P.l+'m・'+md,sty==='hip'?'フランスとイタリアの町の市庁舎':sty==='timber'?'ドイツの木骨の市庁舎(ヴェルニゲローデ)':'フランドルの市庁舎(ブルッヘ・ルーヴェン)',B=>hall(B,{...P,sty}))}
part('cv_M_bel_spire','鐘楼(尖り屋根・中)','6m角の石の鐘楼(胴22m)、3面の時計と鐘の窓、角の小尖塔と八角の尖り屋根(高さ31m)','フランドルとフランスの町の鐘楼',B=>belfry(B,{s:6,h:22,top:'spire'}));
part('cv_M_bel_cupola','鐘楼(玉ねぎの頂・中)','6m角の石の鐘楼(胴22m)、3面の時計、八角の開いた鐘の間と緑青の玉ねぎの頂(高さ31m)','アルプスと中欧の町の時計塔',B=>belfry(B,{s:6,h:22,top:'cupola'}));
part('cv_M_bel_turret','鐘楼(胸壁と角の小塔・中)','6m角の石の鐘楼(胴23m)、3面の時計、胸壁と角の小塔、真ん中の低い尖り屋根(高さ29m)','フランドルの鐘楼(ヘント)',B=>belfry(B,{s:6,h:23,top:'turret'}));
part('cv_L_bel_spire','大鐘楼(八角の段と尖り屋根)','8m角の石の鐘楼(胴34m)、3面の時計、八角の鐘の段、八角の尖り屋根(高さ52m)','ブルッヘの鐘楼',B=>belfry(B,{s:8,h:34,top:'spire',oct:5}));
part('cv_L_bel_cupola','大鐘楼(玉ねぎの頂)','8m角の石の鐘楼(胴36m)、3面の時計、八角の開いた鐘の間と緑青の玉ねぎの頂(高さ50m)','中欧の大きな市庁舎の塔',B=>belfry(B,{s:8,h:36,top:'cupola'}));
part('cv_L_bel_turret','大鐘楼(胸壁と角の小塔)','8m角の石の鐘楼(胴38m)、3面の時計、胸壁と角の小塔、真ん中の尖り屋根(高さ47m)','ヘントの鐘楼',B=>belfry(B,{s:8,h:38,top:'turret'}));
// ギルドハウス(大の鐘楼の左右。6.5m幅・奥行き8m・4階と妻)。表=+Z
function guild(B,sty){const w=6.5,d=8,fl=3.2,H=4*fl,hw=w/2;
 if(sty==='timber'){box(B,W,w,fl,d,0,0,0);box(B,PS,w,H-fl,d,0,fl,.3);timberZ(B,d/2+.3,1,-hw,hw,fl,H-.1);for(let f=1;f<4;f++)winRowZ(B,d/2+.3,1,w-1.6,2,f*fl+.7,1,1.6);roofZ(B,R,hw,H,5,-d/2,d/2+.6,.3);gableZ(B,PS,hw,H,5,d/2+.3);rod(B,TM,[0,H,d/2+.4],[0,H+5,d/2+.4],.22,.22);rod(B,TM,[-hw*.6,H+2,d/2+.4],[hw*.6,H+2,d/2+.4],.22,.22)}
 else{box(B,W,w,H,d,0,0,0);for(let f=1;f<4;f++)winRowZ(B,d/2,1,w-1.6,2,f*fl+.6,1.1,1.8,{pt:sty==='step'});box(B,TR,w+.2,.3,d+.2,0,fl,0);roofZ(B,R,hw,H,5,-d/2+.3,d/2-.3,.3);
  if(sty==='step')crowZ(B,W,hw,H,5,d/2-.3,5,.6);
  else{const P=[[-hw,0],[hw,0],[hw,1.2]];for(let i=0;i<=8;i++){const a=PI*i/8;P.push([hw*.55*Math.cos(a)+(i<4?hw*.45:i>4?-hw*.45:0)*0,1.2+3.4*Math.sin(a)])}P.push([-hw,1.2]);plate(B,W,P,[0,H,d/2-.1],X,Y);plate(B,W,P,[0,H,d/2-.6],X,Y);
   for(const s of[-1,1])ring(B,GD,.25,0,H+1.2,H+2,6,{cx:s*(hw-.3),cz:d/2-.35});ring(B,GD,.3,0,H+4.6,H+5.6,6,{cz:d/2-.35})}}
 onZ(B,DK,d/2+(sty==='timber'?0:0),1,0,0,archP(2.4,2.8));onZ(B,DR,d/2+.02,1,-1.9,0,rect(1,2.2))}
part('cv_gh_step','ギルドハウス(からす段の妻)','6.5m幅・奥行き8mの4階建ての石の家、尖った窓とからす段の妻(高さ18m)','ブリュッセルとヘントのギルドハウス',B=>guild(B,'step'));
part('cv_gh_curve','ギルドハウス(曲線の妻)','6.5m幅・奥行き8mの4階建ての石の家、曲線の妻と金の飾り(高さ17.6m)','ブリュッセルのグラン・プラスのギルドハウス',B=>guild(B,'curve'));
part('cv_gh_timber','ギルドハウス(木骨)','6.5m幅・奥行き8mの家、1階は石・上は張り出した木骨、木骨の妻(高さ17.8m)','ドイツの木骨のギルドハウス',B=>guild(B,'timber'));

// ==================== 交易: 大倉庫(妻を道に向けた倉)と取引所 ====================
const WH={w:14,fl:3,n:4,rise:9},whH=WH.fl*WH.n;
// 表の妻(奥行き1m)。荷の戸を縦に並べ、上に荷揚げの梁
function whFront(B,sty,back=false){const hw=WH.w/2,H=whH,z=.5;
 if(sty==='timber'){box(B,W,WH.w,WH.fl,1,0,0,0);box(B,PS,WH.w,H-WH.fl,1,0,WH.fl,0);timberZ(B,z,1,-hw,hw,WH.fl,H-.1)}else box(B,W,WH.w,H,1,0,0,0);
 roofZ(B,R,hw,H,WH.rise,-z,z,.4);
 if(sty==='brick')crowZ(B,W,hw,H,WH.rise,z-.3,7,.6);else{gableZ(B,sty==='timber'?PS:W,hw,H,WH.rise,z);if(sty==='timber'){const zz=z+.08;rod(B,TM,[0,H,zz],[0,H+WH.rise,zz],.22,.22);rod(B,TM,[-hw*.5,H+WH.rise*.5,zz],[hw*.5,H+WH.rise*.5,zz],.22,.22)}else box(B,TR,.6,.6,.8,0,H+WH.rise-.1,0)}
 if(back){for(let f=0;f<WH.n;f++)winRowZ(B,z,1,WH.w-4,2,f*WH.fl+.9,.9,1.3,{sh:SH});return}
 for(let f=0;f<WH.n;f++){const y=f*WH.fl+(f?.4:0);onZ(B,f?DR:DK,z,1,0,y,f?rect(1.6,2.2):archP(3.2,2.9));for(const s of[-1,1])onZ(B,GL,z,1,s*4.2,f*WH.fl+.9,rect(.9,1.3)),onZ(B,SH,z,1,s*4.2+.7,f*WH.fl+.9,rect(.45,1.3))}
 const y=H+WH.rise*.55;onZ(B,DR,z,1,0,H+.3,rect(1.4,2));rod(B,TM,[0,y,z],[0,y,z+1.5],.3,.3);ring(B,'iron',.3,.3,y-.45,y-.15,8,{cz:z+1.3});rod(B,'rope',[0,y-.3,z+1.3],[0,y-2.8,z+1.3],.08,.08);box(B,PL,.8,.6,.8,0,y-3.4,z+1.3)}
function whBay(B,sty,L=5){const hw=WH.w/2,H=whH;if(sty==='timber'){box(B,W,WH.w,WH.fl,L,0,0,0);box(B,PS,WH.w,H-WH.fl,L,0,WH.fl,0);for(const s of[-1,1])timberX(B,s*hw,s,-L/2,L/2,WH.fl,H-.1)}else box(B,W,WH.w,H,L,0,0,0);
 for(const s of[-1,1])for(let f=0;f<WH.n;f++)winRowX(B,s*hw,s,L,2,f*WH.fl+.9,.8,1.2,{sh:f?SH:null});roofZ(B,R,hw,H,WH.rise,-L/2,L/2,.4);if(sty!=='timber')box(B,TR,WH.w+.2,.25,L,0,WH.fl,0)}
for(const [sty,nm,md] of [['brick','煉瓦の倉','煉瓦の4階建て、からす段の妻'],['timber','木骨の倉','1階は石・上は木骨と漆喰、木骨の妻'],['stone','石の倉','石の4階建て、石の妻と頂の石']]){
 part('tw_M_front_'+sty,'大倉庫の表の妻('+nm+')','14m幅・'+md+'、縦に並ぶ荷の戸と頂の荷揚げの梁と滑車(高さ21m)','ハンザの倉(リューベック・アムステルダム)',B=>whFront(B,sty));
 part('tw_M_bay_'+sty,'大倉庫の一間('+nm+')','14m幅・長さ5mの倉の一間、両側に雨戸の小窓4段と屋根','ハンザの倉',B=>whBay(B,sty));
 part('tw_M_back_'+sty,'大倉庫の奥の妻('+nm+')','14m幅の奥の妻、雨戸の小窓','ハンザの倉',B=>whFront(B,sty,true))}
part('tw_yard','荷の置き場','14×6mの敷石、積んだ木箱と樽','倉の前の荷の置き場',B=>{box(B,CB,14,.08,6,0,0,0);for(const [x,z,n] of [[-4.5,-1,3],[-3.4,-1,2],[-4.5,.2,1],[4,1,2]])for(let i=0;i<n;i++)box(B,PL,1,1,1,x,.08+i,z);for(const [x,z] of [[2.2,-1.4],[3,-1.4],[2.6,-.6]])ring(B,DR,.4,.4,.08,1.2,8,{cx:x,cz:z,cap:true})});
// 取引所(大の表の棟。30×12m)。裏(-Z)は中庭に向く開いたアーケード
const EX={w:30,d:12,g:5,u:5.5};
function exch(B,sty){const hw=EX.w/2,hd=EX.d/2,H=EX.g+EX.u;box(B,W,EX.w,EX.g,EX.d,0,0,0);for(const s of[-1,1])for(let i=0;i<7;i++){const x=-hw+EX.w*(i+.5)/7;onZ(B,DK,s*hd,s,x,0,archP(3,4.2))}box(B,TR,EX.w+.2,.35,EX.d+.2,0,EX.g,0);
 if(sty==='timber'){box(B,PS,EX.w+1,EX.u,EX.d+1,0,EX.g+.35,0);for(const s of[-1,1]){timberZ(B,s*(hd+.5),s,-hw-.5,hw+.5,EX.g+.35,H+.2);winRowZ(B,s*(hd+.5),s,EX.w-4,8,EX.g+1.6,1.1,1.8);timberX(B,s*(hw+.5),s,-hd-.5,hd+.5,EX.g+.35,H+.2)}
  roofX(B,R,hd+.5,H+.35,6,-hw-.9,hw+.9,.4);for(const s of[-1,1])gableX(B,PS,hd+.5,H+.35,6,s*(hw+.5));box(B,PS,4,4,4,0,H+.35,hd-1);roofZ(B,R,2,H+4.35,2.5,hd-3,hd+1.2,.3);gableZ(B,PS,2,H+4.35,2.5,hd+1);clockZ(B,hd+1,1,H+2.4,1.2);
  ring(B,W,1.1,1.1,H+6.2,H+8.4,8);ring(B,R,1.4,0,H+8.4,H+11,8);return}
 box(B,W,EX.w,EX.u,EX.d,0,EX.g+.35,0);for(const s of[-1,1])winRowZ(B,s*hd,s,EX.w-3,8,EX.g+1.4,1.3,2.6,{pt:sty==='brick'});
 if(sty==='brick'){for(let i=0;i<3;i++){const x=-hw+5+10*i;[-1,1].forEach(s=>quad(B,R,[x+s*5.3,H+.35-.3,-hd-.4],[x+s*5.3,H+.35-.3,hd],[x,H+.35+6,hd],[x,H+.35+6,-hd-.4]));const P=[];
   for(let k=0;k<6;k++){const ww=10*(1-(k+.5)/6)+.6;box(B,W,ww,1.25,.6,x,H+.35+k,hd-.3)}onZ(B,GL,hd,1,x,H+2,circ(.8,12).map(([a,b])=>[a,b+.8]))}return}
 hipRoof(B,R,hd,hw,H+.35,5,.4,'x');const y=H+.35+5;box(B,W,4,3,4,0,y-1.5,0);for(const f of[-1,1]){onZ(B,DK,f*2,f,0,y-.4,archP(1.4,1.8));onX(B,DK,f*2,f,0,y-.4,archP(1.4,1.8))}box(B,TR,4.6,.4,4.6,0,y+1.5,0);
 const t=dome(B,'metal_green',2,y+1.9,{kind:'onion',n:12,fin:false});ring(B,GD,.07,.07,t-.1,t+1,6)}
part('tw_L_ex_stone','取引所(石・寄棟と玉ねぎの頂)','30×12mの石の2階建て、表と裏に7つのアーケード、上に尖らない高窓、寄棟屋根と真ん中の緑青の頂(高さ21.6m)','アントウェルペンの取引所',B=>exch(B,'stone'));
part('tw_L_ex_brick','取引所(煉瓦・3つの段の妻)','30×12mの煉瓦の2階建て、表と裏に7つのアーケード、尖った高窓、道に向く3つのからす段の妻(高さ17m)','リューベックとグダニスクの商人の館',B=>exch(B,'brick'));
part('tw_L_ex_timber','取引所(木骨・時計の妻)','30×12mの石のアーケードの上に張り出した木骨の階、切妻屋根と表の時計の妻と小塔(高さ22m)','ドイツの木骨の商館',B=>exch(B,'timber'));
// 倉の列の一間(大。幅8m(X)・長さ5m(Z)・3階、棟は Z 向き。+X が中庭で荷の戸)
function rowBay(B,sty){const w=8,L=5,H=9,hw=w/2;if(sty==='timber'){box(B,W,w,3,L,0,0,0);box(B,PS,w,H-3,L,0,3,0);for(const s of[-1,1])timberX(B,s*hw,s,-L/2,L/2,3,H-.1)}else box(B,W,w,H,L,0,0,0);
 roofZ(B,R,hw,H,5,-L/2,L/2,.4);onX(B,DK,hw,1,0,0,archP(2.6,2.9));onX(B,DR,hw,1,0,3.4,rect(1.4,2));onX(B,DR,hw,1,0,6.4,rect(1.4,2));winRowX(B,-hw,-1,L,2,3.8,.8,1.2,{sh:SH});winRowX(B,-hw,-1,L,2,6.8,.8,1.2,{sh:SH})}
for(const [sty,nm] of [['brick','煉瓦'],['timber','木骨'],['stone','石']])part('tw_L_row_'+sty,'倉の列の一間('+nm+')','幅8m・長さ5mの3階建ての倉、中庭に向く荷の戸3段、外に雨戸の小窓(高さ14m)','アントウェルペンの取引所の中庭の倉',B=>rowBay(B,sty));
part('tw_L_gate','倉の中庭の奥の門','30m幅・高さ4mの石の塀、真ん中にアーチの門と小さな屋根','取引所の中庭の裏門',B=>{box(B,W,30,4,1,0,0,0);box(B,W,5,6,1.6,0,0,0);onZ(B,DK,.8,1,0,0,archP(3.4,4.2));onZ(B,DK,-.8,-1,0,0,archP(3.4,4.2));roofX(B,R,1,6,1.4,-2.8,2.8,.3)});
part('tw_L_court','倉の中庭の敷石(一間)','14×5mの四角い敷石(倉の一間ごとに1枚)','取引所の中庭',B=>box(B,CB,14,.08,5,0,0,0));

// ==================== 宿: 宿屋と馬車宿 ====================
// 表の棟(棟は X 向き)。真ん中を馬車が抜けるアーチ。sty: timber(1階石・上は張り出した木骨)/stone/plaster(白い漆喰と緑の雨戸)
function innMain(B,{w,d,fl,n,rise,arch,sty}){const hw=w/2,hd=d/2,g=3.5,H=g+fl*(n-1);
 box(B,W,w,g,d,0,0,0);if(sty==='timber'){box(B,PS,w,H-g,d+1.2,0,g,0);for(const s of[-1,1]){timberZ(B,s*(hd+.6),s,-hw,hw,g,H-.1);for(let f=1;f<n;f++)winRowZ(B,s*(hd+.6),s,w-arch-4,Math.round(w/4),g+(f-1)*fl+.8,1,1.5)}}
 else{box(B,sty==='plaster'?PS:W,w,H-g,d,0,g,0);for(const s of[-1,1])for(let f=1;f<n;f++)winRowZ(B,s*hd,s,w-2,Math.round(w/3),g+(f-1)*fl+.8,1,1.5,{sh:sty==='plaster'?'shutter_green':SH})}
 box(B,TR,w+.2,.3,d+.2,0,g,0);const ex=sty==='timber'?.6:0;roofX(B,R,hd+ex,H,rise,-hw-.4,hw+.4,.4);for(const s of[-1,1])gableX(B,sty==='timber'?PS:sty==='plaster'?PS:W,hd+ex,H,rise,s*hw);
 for(const s of[-1,1])onZ(B,DK,s*hd,s,0,0,archP(arch,arch));onZ(B,DR,hd+.02,1,-hw+3,0,rect(1.2,2.3));winRowZ(B,hd,1,w*.3,2,.9,1.1,1.4,{x0:hw*.55});winRowZ(B,hd,1,w*.2,1,.9,1.1,1.4,{x0:-hw*.55-1});
 rod(B,'iron',[-hw+4.6,g-.6,hd],[-hw+4.6,g-.6,hd+1.3],.08,.08);plate(B,'sign_mug',rect(.9,.9),[-hw+4.6,g-1.7,hd+1.25],X,Y);
 for(let i=0;i<3;i++){const x=-hw+w*(i+.5)/3+(i===1?0:0),z=hd*.5,y=H+rise*.35;if(i===1)continue;box(B,R,1.4,1.4,1.6,x,y-.5,z);onZ(B,GL,z+.8,1,x,y,rect(.7,.7))}
 ring(B,TR,.45,.45,H+rise*.4,H+rise+1.4,4,{cx:hw*.6,cz:0,ph:PI/4});return H+rise+1.4}
part('in_M_main_timber','宿屋の表の棟(木骨)','22×9mの3階建て、1階は石で真ん中に馬車の抜けるアーチ、上は張り出した木骨、酒場の看板と屋根窓(高さ16.4m)','英国とドイツの馬車宿',B=>innMain(B,{w:22,d:9,fl:3,n:3,rise:5,arch:3.6,sty:'timber'}));
part('in_M_main_stone','宿屋の表の棟(石)','22×9mの石の3階建て、真ん中に馬車の抜けるアーチ、雨戸の窓と酒場の看板(高さ16.4m)','フランスの石の宿屋',B=>innMain(B,{w:22,d:9,fl:3,n:3,rise:5,arch:3.6,sty:'stone'}));
part('in_M_main_plaster','宿屋の表の棟(白い漆喰)','22×9mの白い漆喰の3階建て、真ん中に馬車の抜けるアーチ、緑の雨戸と酒場の看板(高さ16.4m)','アルプスの宿屋(ガストホーフ)',B=>innMain(B,{w:22,d:9,fl:3,n:3,rise:5,arch:3.6,sty:'plaster'}));
part('in_L_front_timber','馬車宿の表の棟(木骨)','32×9mの3階建て、1階は石で真ん中に大きな馬車のアーチ、上は張り出した木骨、看板と屋根窓(高さ17.4m)','英国の大きな馬車宿',B=>innMain(B,{w:32,d:9,fl:3,n:3,rise:6,arch:4.4,sty:'timber'}));
part('in_L_front_stone','馬車宿の表の棟(石)','32×9mの石の3階建て、真ん中に大きな馬車のアーチ、雨戸の窓と看板(高さ17.4m)','フランスとスペインの大きな宿',B=>innMain(B,{w:32,d:9,fl:3,n:3,rise:6,arch:4.4,sty:'stone'}));
// 厩(棟は Z 向き。+X が中庭で上下に分かれた厩の戸)
function stable(B,{w,l,sty}){const hw=w/2,hl=l/2,H=4;box(B,sty==='timber'?PS:W,w,H,l,0,0,0);if(sty==='timber'){timberX(B,hw,1,-hl,hl,.6,H-.1);timberX(B,-hw,-1,-hl,hl,.6,H-.1);box(B,W,w+.1,.6,l+.1,0,0,0)}
 roofZ(B,R,hw,H,3.5,-hl,hl,.4);for(const s of[-1,1])gableZ(B,sty==='timber'?PS:W,hw,H,3.5,s*hl);const k=Math.floor(l/3);for(let i=0;i<k;i++){const z=-hl+l*(i+.5)/k;onX(B,DR,hw,1,z,0,rect(1.3,1.2));onX(B,DR,hw,1,z,1.3,rect(1.3,1))}onZ(B,DR,hl,1,0,H+.3,rect(1.2,1.4))}
part('in_M_stable_timber','宿屋の厩(木骨)','6×15mの厩、石の裾と木骨の壁、中庭に向く上下に分かれた戸5つと干し草の戸(高さ7.5m)','馬車宿の厩',B=>stable(B,{w:6,l:15,sty:'timber'}));
part('in_M_stable_stone','宿屋の厩(石)','6×15mの石の厩、中庭に向く上下に分かれた戸5つと干し草の戸(高さ7.5m)','馬車宿の厩',B=>stable(B,{w:6,l:15,sty:'stone'}));
part('in_L_stable','馬車宿の厩の棟','7×16mの石の厩、中庭に向く上下に分かれた戸5つと干し草の戸(高さ7.5m)','大きな馬車宿の厩',B=>stable(B,{w:7,l:16,sty:'stone'}));
// 客室の棟(2階建て・中庭に向く木の回廊。+X が中庭)
part('in_L_rooms','馬車宿の客室の棟(回廊)','7×16mの2階建ての客室、中庭に向く2階の木の回廊と柱、端に階段(高さ10.5m)','英国の回廊のある宿(ロンドンのジョージ・イン)',B=>{const w=7,l=16,hw=w/2,hl=l/2;box(B,PS,w,6,l,0,0,0);box(B,W,w+.1,.5,l+.1,0,0,0);roofZ(B,R,hw,6,4,-hl,hl,.4);for(const s of[-1,1])gableZ(B,PS,hw,6,4,s*hl);
 for(let i=0;i<5;i++){const z=-hl+l*(i+.5)/5;onX(B,DR,hw,1,z,0,rect(1,2.1));onX(B,DR,hw,1,z,3.1,rect(1,2.1));onX(B,GL,-hw,-1,z,3.6,rect(.9,1.2));onX(B,GL,-hw,-1,z,.9,rect(.9,1.2))}
 box(B,PL,1.4,.2,l,hw+.7,2.9,0);for(let i=0;i<=8;i++){const z=-hl+l*i/8;box(B,TM,.2,2.9,.2,hw+1.3,0,z);box(B,TM,.12,1,.12,hw+1.3,3.1,z)}for(let i=0;i<8;i++)rod(B,TM,[hw+1.3,4.1,-hl+l*i/8+.08],[hw+1.3,4.1,-hl+l*(i+1)/8-.08],.12,.12);
 for(let i=0;i<10;i++)box(B,PL,1.2,.2,.3,hw+.7,i*.29,hl-.2-i*.3)});
part('in_M_barn','宿屋の奥の車小屋','16×5mの車と荷車の小屋、中庭に向く開いた表と木の柱、切妻屋根(高さ6m)','馬車宿の車小屋',B=>{box(B,W,16,3,1,0,0,-2);box(B,W,1,3,5,-7.5,0,0);box(B,W,1,3,5,7.5,0,0);for(let i=1;i<5;i++)box(B,TM,.3,2.9,.3,-8+16*i/5,0,2.2);box(B,TM,16,.3,.4,0,2.9,2.2);roofX(B,R,2.5,3.2,2.8,-8.2,8.2,.4)});
part('in_L_barn','馬車宿の奥の車庫の棟','32×7mの石の車庫、中庭に向く大きな車の戸5つ、上に干し草の階と切妻屋根(高さ10m)','大きな馬車宿の車庫',B=>{box(B,W,32,6,7,0,0,0);for(let i=0;i<5;i++){const x=-16+32*(i+.5)/5;onZ(B,DR,3.5,1,x,0,archP(3.2,3.6));onZ(B,DR,3.5,1,x,4.2,rect(1.2,1.2))}roofX(B,R,3.5,6,4,-16.4,16.4,.4);for(const s of[-1,1])gableX(B,W,3.5,6,4,s*16)});
part('in_M_wall','宿屋の中庭の塀','長さ12m・高さ2.6mの石の塀と小さな戸','馬車宿の中庭の塀',B=>{box(B,TR,.6,2.6,12,0,0,0);box(B,W,.8,.25,12.2,0,2.6,0);onX(B,DR,.3,1,2,0,rect(1,2));onX(B,DR,-.3,-1,2,0,rect(1,2))});
part('in_well','中庭の井戸','径1.8mの石の井戸と木の屋根と巻き上げ(高さ3.6m)','宿の中庭の井戸',B=>{ring(B,TR,.9,.9,0,.9,12,{cap:true});ring(B,'water',.68,.68,.88,.9,12,{cap:true});for(const s of[-1,1])box(B,TM,.18,2.6,.18,s*.8,.9,0);rod(B,TM,[-.85,2.2,0],[.85,2.2,0],.12,.12);box(B,TM,1.9,.15,.3,0,3.4,0);roofZ(B,R,1,3.5,.6,-.7,.7,.2)});
part('in_trough','水桶(馬の水飲み)','2×0.8mの石の水桶','宿の厩の前の水桶',B=>{box(B,TR,2,.7,.8,0,0,0);box(B,'water',1.7,.72,.5,0,0,0)});
part('in_yard','宿屋の中庭の敷石','15.4×12mの石畳','宿の中庭',B=>box(B,CB,15.4,.08,12,0,0,0));
part('in_L_yard','馬車宿の中庭の敷石','18×16mの石畳','大きな宿の中庭',B=>box(B,CB,18,.08,16,0,0,0));

export const TOWNBIG_KIT5_IDS=['cv_M_hall_stone','cv_M_hall_timber','cv_M_hall_hip','cv_L_hall_stone','cv_L_hall_timber','cv_L_hall_hip','cv_M_bel_spire','cv_M_bel_cupola','cv_M_bel_turret','cv_L_bel_spire','cv_L_bel_cupola','cv_L_bel_turret','cv_gh_step','cv_gh_curve','cv_gh_timber',
 'tw_M_front_brick','tw_M_bay_brick','tw_M_back_brick','tw_M_front_timber','tw_M_bay_timber','tw_M_back_timber','tw_M_front_stone','tw_M_bay_stone','tw_M_back_stone','tw_yard','tw_L_ex_stone','tw_L_ex_brick','tw_L_ex_timber','tw_L_row_brick','tw_L_row_timber','tw_L_row_stone','tw_L_gate','tw_L_court',
 'in_M_main_timber','in_M_main_stone','in_M_main_plaster','in_L_front_timber','in_L_front_stone','in_M_stable_timber','in_M_stable_stone','in_L_stable','in_L_rooms','in_M_barn','in_L_barn','in_M_wall','in_well','in_trough','in_yard','in_L_yard'];
// 次の回の部品(館・兵舎など)が使う形の道具
export {quad,rect,archP,pointed,circ,onZ,onX,roofZ,roofX,gableZ,gableX,hipRoof,crowZ,timberZ,timberX,winRowZ,winRowX,clockZ,clockX};
