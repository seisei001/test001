// 街の大きな建物の部品 第6回: 住まいの上(領主・貴族の館)と守り(兵舎と練兵場)・西の族(12-19・項目 m-townparts・仕様 parts_spec.html 0-17-6)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の ManorWest・BarracksWest(親の基準クラス「物」の派生)。
// 小の段は家(住まいの上)と城の側の柵と見張り(守り)なので、どちらも中と大だけを作る(仕様 0-17 の表)。
// 館の様式(1つの館の中でそろえる): classic(石・中央の張り出しと破風・腰折れ屋根=パリの館)/timber(1階石・上は木骨・階段の円い小塔=ドイツと英国の館)/
//   palazzo(石・重い軒・低い寄棟・屋上の見晴らし台=イタリアの館)/brick(煉瓦・表に段の妻を並べる=北の煉瓦の町の館)。
// 兵舎の様式: stone(胸壁の平らな屋根)・brick(切妻屋根)・timber(1階石・上は木骨)。
// 手本(文章の資料・形の考え方だけ): パリの館(オテル・パルティキュリエ=表の門と前庭と左右の翼)・フィレンツェの館(パラッツォ)・
//   ルネサンスの館の庭(花壇と噴水)/近世の兵舎(長い2〜3階の棟と練兵場・表の門の塔)。
// 材料キー: 壁=stone_cut・飾り=stone_rough・屋根=slate(文化で塗り替える)・木骨=timber・漆喰=plaster・窓=glass・戸=door_wood・生け垣=leaf・芝=grass・鉄の門=iron。
// 原点: 部品の真ん中の地面・表=+Z・単位m。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {dome} from './townbig_kit3.js';
import {quad,rect,archP,pointed,circ,onZ,onX,roofZ,roofX,gableZ,gableX,hipRoof,crowZ,timberZ,timberX,winRowZ,winRowX} from './townbig_kit5.js';
const PI=Math.PI,TAU=2*PI,Z=[0,0,1];
const W='stone_cut',TR='stone_rough',R='slate',TM='timber',PS='plaster',GL='glass',DR='door_wood',DK='dark',GD='brass',CB='cobble_square',LF='leaf',GR='grass',IR='iron',MG='metal_green';
const chim=(B,x,z,y,h)=>{box(B,TR,.8,h,1.2,x,y,z);box(B,TR,1,.25,1.4,x,y+h,z)};
const dormZ=(B,x,z,s,y)=>{box(B,PS,1.3,1.5,1.2,x,y-.4,z);onZ(B,GL,z+s*.6,s,x,y,rect(.7,.8));roofX(B,R,.65,y+1.1,.8,x-.75,x+.75,.15)};
const mer=(B,k,x0,x1,z0,z1,y,step=1.2)=>{// 胸壁(四角の外まわり)
 const nx=Math.max(2,Math.round((x1-x0)/step)),nz=Math.max(2,Math.round((z1-z0)/step));
 for(let i=0;i<=nx;i+=2)for(const z of[z0,z1])box(B,k,.6,.9,.5,x0+(x1-x0)*i/nx,y,z);for(let i=2;i<nz;i+=2)for(const x of[x0,x1])box(B,k,.5,.9,.6,x,y,z0+(z1-z0)*i/nz)};

// ==================== 住まいの上: 館 ====================
// 母屋(棟は X 向き・表=+Z が前庭)。L=大の飾り(classic=中央の丸屋根・timber=表の角の小塔2つ・palazzo=角の塔2つ・brick=中央の塔)
function mansion(B,{w,d,sty,L}){const hw=w/2,hd=d/2;
 if(sty==='classic'){const H=11;box(B,W,w,H,d,0,0,0);box(B,TR,w+.1,4,d+.1,0,0,0);for(const y of[4,7.6])box(B,TR,w+.3,.3,d+.3,0,y,0);
  const k=Math.round(w/3.2);for(const s of[-1,1]){winRowZ(B,s*hd,s,w-2,k,1,1.2,2.2);winRowZ(B,s*hd,s,w-2,k,4.8,1.3,2.4);winRowZ(B,s*hd,s,w-2,k,8.3,1.2,2)}
  box(B,W,9,H,1,0,0,hd+.5);box(B,TR,9.3,.6,1.3,0,H,hd+.5);gableZ(B,W,4.8,H+.6,2.4,hd+1);onZ(B,TR,hd+1,1,0,0,archP(2.8,3.8));onZ(B,DR,hd+1.02,1,0,0,rect(2,2.9));
  const m=1.4,y0=H,y1=H+3.6,a=hw+.3,b=hd+.3,c=hw-m,e=hd-m;quad(B,R,[-a,y0,b],[a,y0,b],[c,y1,e],[-c,y1,e]);quad(B,R,[a,y0,-b],[-a,y0,-b],[-c,y1,-e],[c,y1,-e]);quad(B,R,[a,y0,b],[a,y0,-b],[c,y1,-e],[c,y1,e]);quad(B,R,[-a,y0,-b],[-a,y0,b],[-c,y1,e],[-c,y1,-e]);
  hipRoof(B,R,e,c,y1,1.6,0,'x');for(const s of[-1,1])for(let i=0;i<k-2;i++){const x=-hw+3+(w-6)*(i+.5)/(k-2);if(Math.abs(x)<4.5)continue;dormZ(B,x,s*(hd-.6),s,H+1.5)}
  for(const x of[-hw+2,hw-2])chim(B,x,0,y1,2.2);
  if(L){ring(B,W,3.4,3.4,y1,y1+2.4,12);ring(B,TR,3.7,3.7,y1+2.4,y1+2.8,12,{cap:true});const t=dome(B,MG,3.3,y1+2.8,{n:12,fin:false});ring(B,W,.8,.8,t-.2,t+1.4,8);ring(B,MG,1,0,t+1.4,t+2.6,8);return t+2.6}return y1+3.8}
 if(sty==='timber'){box(B,W,w,4,d,0,0,0);box(B,PS,w,6,d+1,0,4,0);for(const s of[-1,1]){timberZ(B,s*(hd+.5),s,-hw,hw,4,9.9);winRowZ(B,s*(hd+.5),s,w-3,Math.round(w/3),5.2,1,1.6);winRowZ(B,s*hd,s,w-3,Math.round(w/3),1,1,1.6)}
  roofX(B,R,hd+.5,10,7,-hw-.4,hw+.4,.4);for(const s of[-1,1]){gableX(B,PS,hd+.5,10,7,s*hw);timberX(B,s*hw,s,-hd-.3,hd+.3,4,9.9);const xx=s*(hw+.08);rod(B,TM,[xx,10,0],[xx,17,0],.22,.22);rod(B,TM,[xx,13.5,-hd*.5],[xx,13.5,hd*.5],.22,.22)}
  for(let i=0;i<3;i++){const x=-hw+w*(i+.5)/3;if(i===1)continue;dormZ(B,x,hd*.45,1,12.6)}chim(B,hw*.6,-1,12,6);
  const tw=(x)=>{ring(B,W,2.2,2.2,0,13,10,{cx:x,cz:hd+1.6});ring(B,TR,2.4,2.4,13,13.4,10,{cx:x,cz:hd+1.6,cap:true});ring(B,R,2.7,0,13.4,18.5,10,{cx:x,cz:hd+1.6});ring(B,GD,.07,.07,18.3,19.2,6,{cx:x,cz:hd+1.6});
   for(const y of[4.5,8,11])plate(B,GL,rect(.6,1.1),[x,y,hd+3.84],X,Y);plate(B,DR,rect(1.2,2.4),[x,0,hd+3.84],X,Y)};
  if(L){tw(-hw+3);tw(hw-3);box(B,PS,6,5,2,0,10,hd+.2);roofZ(B,R,3,15,3,hd-2,hd+1.4,.3);gableZ(B,PS,3,15,3,hd+1.2);onZ(B,GL,hd+1.2,1,0,11,rect(2.4,1.6))}else tw(0);return 19.2}
 if(sty==='palazzo'){const H=12;box(B,W,w,H,d,0,0,0);box(B,TR,w+.1,4.2,d+.1,0,0,0);for(const y of[4.2,8.4])box(B,TR,w+.3,.35,d+.3,0,y,0);const k=Math.round(w/3.6);
  for(const s of[-1,1]){winRowZ(B,s*hd,s,w-2,k,1.4,1,1.6);winRowZ(B,s*hd,s,w-2,k,5,1.4,2.8,{pt:false});for(let i=0;i<k;i++){const x=-hw+1+(w-2)*(i+.5)/k;onZ(B,W,s*hd,s,x,5,archP(1.8,3.3))}winRowZ(B,s*hd,s,w-2,k,9.4,.9,1)}
  for(const s of[-1,1])winRowX(B,s*hw,s,d-2,Math.round(d/3.6),5,1.4,2.8);onZ(B,TR,hd,1,0,0,archP(3.2,4.4));onZ(B,DR,hd+.02,1,0,0,rect(2.2,2.9));box(B,TR,5,.3,1.4,0,4.6,hd+.7);for(let i=0;i<9;i++)box(B,TR,.15,.9,.15,-2.3+i*.575,4.9,hd+1.3);
  box(B,TR,w+1.2,.8,d+1.2,0,H,0);hipRoof(B,'tile_red',hd+.6,hw+.6,H+.8,2.6,0,'x');
  const tower=(x,z)=>{box(B,W,4.4,4.6,4.4,x,H,z);box(B,TR,5,.5,5,x,H+4.6,z);onZ(B,DK,z+2.2,1,x,H+1.6,archP(1.6,2.4));onX(B,DK,x+(x<0?-2.2:2.2),x<0?-1:1,z,H+1.6,archP(1.6,2.4));hipRoof(B,'tile_red',2.5,2.5,H+5.1,1.4)};
  box(B,W,5,3.6,5,0,H+.8,0);for(const f of[-1,1]){onZ(B,DK,f*2.5,f,0,H+1.2,archP(1.4,2.2));onX(B,DK,f*2.5,f,0,H+1.2,archP(1.4,2.2))}hipRoof(B,'tile_red',2.8,2.8,H+4.4,1.4);
  if(L){tower(-hw+2.2,hd-2.2);tower(hw-2.2,hd-2.2);return H+6.5}return H+5.8}
 // brick: 表に段の妻を並べる
 const H=9.6,k=Math.max(3,Math.round(w/9)),gw=w/k,ri=6;box(B,W,w,H,d,0,0,0);for(const s of[-1,1])for(let f=0;f<3;f++)winRowZ(B,s*hd,s,w-1,k*2,f*3.2+.9,1.1,1.8,{sh:f?'shutter_white':null});
 for(let i=0;i<k;i++){const x=-hw+gw*(i+.5);[-1,1].forEach(s=>quad(B,R,[x+s*(gw/2+.3),H-.3,-hd-.3],[x+s*(gw/2+.3),H-.3,hd-.3],[x,H+ri,hd-.3],[x,H+ri,-hd-.3]));crowZ(B,W,gw/2,H,ri,hd-.3,6,.6);crowZ(B,W,gw/2,H,ri,-hd+.3,6,.6);onZ(B,GL,hd,1,x,H+1.6,rect(1,1.6))}
 onZ(B,TR,hd,1,0,0,archP(2.6,3.6));onZ(B,DR,hd+.02,1,0,0,rect(1.8,2.8));
 if(L){box(B,W,5,18,5,0,0,hd+2.5);for(const y of[6,12])box(B,TR,5.3,.3,5.3,0,y,hd+2.5);onZ(B,DR,hd+5,1,0,0,rect(1.8,2.8));onZ(B,GL,hd+5,1,0,13.5,pointed(1.4,2.6));ring(B,R,3.2,0,18,26,8,{cz:hd+2.5,ph:PI/8});ring(B,GD,.08,.08,25.8,27,6,{cz:hd+2.5});return 27}return H+ri+.6}
// 翼(棟は Z 向き・+X が前庭)。w=幅・l=長さ
function wing(B,{w,l,sty}){const hw=w/2,hl=l/2,H=sty==='brick'?6.4:7;
 if(sty==='timber'){box(B,W,w,3.5,l,0,0,0);box(B,PS,w,3.5,l,0,3.5,0);for(const s of[-1,1])timberX(B,s*hw,s,-hl,hl,3.5,6.9);roofZ(B,R,hw,7,4,-hl-.3,hl+.3,.4);for(const s of[-1,1])gableZ(B,PS,hw,7,4,s*hl)}
 else{box(B,W,w,H,l,0,0,0);if(sty!=='brick')box(B,TR,w+.1,3.5,l+.1,0,0,0);
  if(sty==='classic')hipRoof(B,R,hw,hl,H,3);else if(sty==='palazzo'){box(B,TR,w+.8,.6,l+.8,0,H,0);hipRoof(B,'tile_red',hw+.4,hl+.4,H+.6,1.6,0)}
  else{roofZ(B,R,hw,H,5,-hl+.3,hl-.3,.3);crowZ(B,W,hw,H,5,hl-.3,5,.6);crowZ(B,W,hw,H,5,-hl+.3,5,.6)}}
 const k=Math.round(l/3);for(const s of[-1,1]){winRowX(B,s*hw,s,l-1.5,k,.9,1.1,1.8,{sh:sty==='brick'?'shutter_white':null});winRowX(B,s*hw,s,l-1.5,k,4.2,1.1,1.8)}onX(B,DR,hw,1,0,0,rect(1.4,2.6))}
// 門と塀(表=+Z の道に面する。gw=塀の長さ)
function gateWall(B,{gw,kind}){const op=kind==='arch'?4.4:5,seg=(gw-op)/2-1.4;for(const s of[-1,1]){box(B,W,seg,3.5,.8,s*(gw/2-seg/2),0,0);box(B,TR,seg+.1,.25,1,s*(gw/2-seg/2),3.5,0)}
 if(kind==='arch'){for(const s of[-1,1])box(B,W,1.4,5.5,1.4,s*(op/2+.7),0,0);box(B,W,op+2.8,1.6,1.4,0,5.5,0);gableZ(B,W,op/2+1.4,7.1,1.6,.7);plate(B,TR,archP(op,1.2,6).map(([a,b])=>[a,b+4.3]),[0,0,.72],X,Y);plate(B,TR,archP(op,1.2,6).map(([a,b])=>[a,b+4.3]),[0,0,-.72],X,Y);return}
 for(const s of[-1,1]){box(B,W,1.2,4.2,1.2,s*(op/2+.6),0,0);ring(B,TR,.4,.25,4.2,4.8,8,{cx:s*(op/2+.6)});ring(B,TR,.25,.45,4.8,5.4,8,{cx:s*(op/2+.6),cap:true})}
 for(let i=0;i<=20;i++){const x=-op/2+op*i/20;rod(B,IR,[x,0,0],[x,3+.5*Math.sin(PI*i/20),0],.05,.05)}for(const y of[.4,2.6])rod(B,IR,[-op/2,y,0],[op/2,y,0],.06,.06)}
// 庭(花壇の生け垣・砂利の道・噴水・奥の塀)。L=大(四隅の園亭2つと大きな噴水)
function garden(B,{gw,gd,L}){const hw=gw/2,hd=gd/2;box(B,GR,gw,.05,gd,0,0,0);box(B,'road_dirt',2.4,.07,gd,0,0,0);box(B,'road_dirt',gw,.07,2.4,0,0,0);box(B,TR,gw,2.5,.6,0,0,-hd+.3);
 for(const sx of[-1,1])for(const sz of[-1,1]){const cx=sx*(hw/2+.6),cz=sz*(hd/2+.3),bw=hw-3.2,bd=hd-2.4;for(const s of[-1,1]){box(B,LF,bw,.8,.5,cx,0,cz+s*bd/2);box(B,LF,.5,.8,bd,cx+s*bw/2,0,cz)}box(B,LF,bw*.45,.6,bd*.45,cx,0,cz)}
 const R0=L?3:2.2;ring(B,TR,R0,R0,0,.6,16,{cap:false});ring(B,TR,R0-.3,R0-.3,0,.6,16,{two:true});ring(B,'water',R0-.3,R0-.3,.4,.45,16,{cap:true});ring(B,TR,.35,.3,.45,2,8);ring(B,TR,.3,1,2,2.4,10,{cap:true});
 if(L)for(const sx of[-1,1]){const cx=sx*(hw-4),cz=-hd+4;ring(B,TR,3,3,0,.5,12,{cx,cz,cap:true});for(let i=0;i<6;i++){const a=TAU*i/6;box(B,W,.35,3,.35,cx+2.3*Math.cos(a),.5,cz+2.3*Math.sin(a))}ring(B,TR,2.7,2.7,3.5,3.9,12,{cx,cz,cap:true});dome(B,MG,2.5,3.9,{cx,cz,n:12,fin:false})}}
const MAN={M:{w:30,d:12,wing:{w:6,l:12},gw:30,court:[30,15],gar:[30,12.5]},L:{w:40,d:14,wing:{w:7,l:14},gw:40,court:[40,17],gar:[40,18]}};
const SN={classic:'石の館(破風と腰折れ屋根)',timber:'木骨の館(円い小塔)',palazzo:'イタリアの館(重い軒と見晴らし台)',brick:'煉瓦の館(段の妻の列)'};
const SM={classic:'パリの館(オテル・パルティキュリエ)',timber:'ドイツと英国の木骨の館',palazzo:'フィレンツェの館(パラッツォ・メディチ)',brick:'アムステルダムとリューベックの商人の館'};
for(const st of['M','L']){const P=MAN[st];for(const sty of['classic','timber','palazzo','brick']){
 part('mn_'+st+'_main_'+sty,(st==='M'?'貴族の館':'大きな館')+'の母屋('+SN[sty]+')',P.w+'×'+P.d+'mの母屋'+(st==='L'?'(大の飾りつき: '+{classic:'中央の丸屋根',timber:'表の角の小塔2つと中央の妻',palazzo:'表の角の塔2つ',brick:'中央の塔と尖り屋根'}[sty]+')':''),SM[sty],B=>mansion(B,{w:P.w,d:P.d,sty,L:st==='L'}));
 part('mn_'+st+'_wing_'+sty,(st==='M'?'貴族の館':'大きな館')+'の翼('+SN[sty].split('(')[0]+')',P.wing.w+'×'+P.wing.l+'mの2階建ての翼、前庭に向く戸と窓',SM[sty],B=>wing(B,{...P.wing,sty}))}
 part('mn_'+st+'_gate_arch',(st==='M'?'館':'大きな館')+'の門(石のアーチ)',P.gw+'m幅の石の塀、真ん中に破風をいただく石のアーチの門','パリの館の表門',B=>gateWall(B,{gw:P.gw,kind:'arch'}));
 part('mn_'+st+'_gate_iron',(st==='M'?'館':'大きな館')+'の門(鉄の門)',P.gw+'m幅の石の塀、真ん中に壺をいただく門柱と鉄の格子の門','英国とフランスの館の鉄の門',B=>gateWall(B,{gw:P.gw,kind:'iron'}));
 part('mn_'+st+'_court',(st==='M'?'館':'大きな館')+'の前庭',P.court[0]+'×'+P.court[1]+'mの四角い敷石','館の前庭(クール・ドヌール)',B=>box(B,CB,P.court[0],.08,P.court[1],0,0,0));
 part('mn_'+st+'_garden',(st==='M'?'館':'大きな館')+'の庭',P.gar[0]+'×'+P.gar[1]+'mの花壇(生け垣)と砂利の道と噴水、奥の塀'+(st==='L'?'、奥の隅に丸屋根の園亭2つ':''),'ルネサンスとフランスの館の庭',B=>garden(B,{gw:P.gar[0],gd:P.gar[1],L:st==='L'}))}

// ==================== 守り: 兵舎と練兵場 ====================
// 兵舎の棟の一間(棟は Z 向き・長さ5m・+X が練兵場で戸)。f=階の数
function barBay(B,{w,f,sty}){const hw=w/2,H=f*3.4,L=5;
 if(sty==='timber'){box(B,W,w,3.4,L,0,0,0);box(B,PS,w,H-3.4,L,0,3.4,0);for(const s of[-1,1])timberX(B,s*hw,s,-L/2,L/2,3.4,H-.1);roofZ(B,R,hw,H,4.5,-L/2,L/2,.4)}
 else{box(B,W,w,H,L,0,0,0);box(B,TR,w+.1,.3,L,0,3.4,0);if(sty==='stone'){box(B,TR,w+.3,.4,L,0,H,0);for(const s of[-1,1])for(const z of[-1.6,0,1.6])box(B,TR,.5,.9,.7,s*(hw+.05),H+.4,z)}else roofZ(B,R,hw,H,4.5,-L/2,L/2,.4)}
 for(const s of[-1,1])for(let i=0;i<f;i++)winRowX(B,s*hw,s,L,2,i*3.4+1,.8,1.5,{pt:sty==='brick'});onX(B,DR,hw,1,0,0,rect(1.2,2.4))}
// 練兵場の一間(12m幅・長さ5m・外の端に高さ4mの胸壁の塀)
function yardBay(B,yw){box(B,'road_dirt',yw,.06,5,0,0,0);box(B,W,.8,4,5,yw/2-.4,0,0);box(B,TR,1,.3,5,yw/2-.4,4,0);for(const z of[-1.6,.4])box(B,TR,.8,.8,.8,yw/2-.4,4.3,z)}
// 表の門(兵舎の棟の上の門の塔と、練兵場の入口のアーチ)。M: 棟10m+練兵場12m・L: 練兵場の左右に円い塔
function barGate(B,{st}){if(st==='M'){const bx=-6,H=13;box(B,W,10,H,6,bx,0,0);mer(B,TR,bx-5,bx+5,-3,3,H);box(B,TR,10.4,.4,6.4,bx,H-.4,0);rod(B,TM,[bx,H,0],[bx,H+5,0],.15,.15);plate(B,'flag_blue',rect(1.6,1),[bx+.85,H+3.8,0],X,Y);
  for(let i=0;i<3;i++)onZ(B,GL,3,1,bx-3+3*i,4,rect(.8,1.5)),onZ(B,GL,3,1,bx-3+3*i,8,rect(.8,1.5));onZ(B,DR,3,1,bx,0,rect(1.4,2.6));
  box(B,W,12,6,6,5,0,0);mer(B,TR,-1,11,-3,3,6,1.4);onZ(B,DK,3,1,5,0,archP(5,4.4));onZ(B,DR,3.04,1,3.95,0,rect(2,2.9));onZ(B,DR,3.04,1,6.05,0,rect(2,2.9));return}
 const W2=30,H=11;box(B,W,W2,H,7,0,0,0);mer(B,TR,-15,15,-3.5,3.5,H,1.5);onZ(B,DK,3.5,1,0,0,archP(5,5));onZ(B,DR,3.54,1,-1.2,0,rect(2.2,2.9));onZ(B,DR,3.54,1,1.2,0,rect(2.2,2.9));for(const x of[-10,-6,6,10])onZ(B,GL,3.5,1,x,5,rect(.9,1.6));
 for(const s of[-1,1]){ring(B,W,3,3,0,15,12,{cx:s*7.5,cz:3.5});ring(B,TR,3.3,3.3,15,15.5,12,{cx:s*7.5,cz:3.5,cap:true});ring(B,R,3.6,0,15.5,21,12,{cx:s*7.5,cz:3.5});for(const y of[5,10])plate(B,GL,rect(.6,1.2),[s*7.5,y,6.54],X,Y)}rod(B,TM,[0,H,0],[0,H+5,0],.15,.15);plate(B,'flag_blue',rect(2,1.2),[1.05,H+3.6,0],X,Y)}
// 奥の棟(M=武器庫・L=指揮官の館)
function barBack(B,{st,sty}){const w=st==='M'?22:30,d=st==='M'?5:6,H=st==='M'?6.8:10.2,hw=w/2,hd=d/2;box(B,W,w,H,d,0,0,0);box(B,TR,w+.1,.3,d+.1,0,3.4,0);
 if(sty==='stone'){box(B,TR,w+.3,.4,d+.3,0,H,0);mer(B,TR,-hw,hw,-hd,hd,H+.4,1.4)}else{roofX(B,R,hd,H,3.5,-hw-.4,hw+.4,.4);for(const s of[-1,1])gableX(B,W,hd,H,3.5,s*hw)}
 const k=Math.round(w/3);for(const s of[-1,1])for(let f=0;f<H/3.4-.1;f++)winRowZ(B,s*hd,s,w-2,k,f*3.4+1,.9,1.5,{pt:sty==='brick'});for(const x of(st==='M'?[-6,5]:[-10.5,0,10.5]))onZ(B,DR,hd,1,x,0,rect(1.6,2.6))}
part('bk_target','弓の的','わらの的と木の脚(高さ1.8m)','練兵場の的',B=>{rod(B,TM,[-.5,0,-.4],[0,1.6,0],.12,.12);rod(B,TM,[.5,0,-.4],[0,1.6,0],.12,.12);ring(B,'thatch',.7,.7,.4,1.8,12,{});ring(B,'paint_red',.25,.25,1.05,1.15,8,{cap:true})});
for(const [sty,nm] of [['stone','石・胸壁'],['brick','煉瓦・切妻'],['timber','木骨']]){
 part('bk_M_bay_'+sty,'兵舎の棟の一間('+nm+')','幅10m・長さ5mの2階建ての兵舎の一間、練兵場に向く戸と両側の窓','近世の兵舎',B=>barBay(B,{w:10,f:2,sty}));
 part('bk_L_bay_'+sty,'大兵舎の棟の一間('+nm+')','幅9m・長さ5mの3階建ての兵舎の一間、練兵場に向く戸と両側の窓','近世の大きな兵舎',B=>barBay(B,{w:9,f:3,sty}));
 part('bk_M_back_'+sty,'兵舎の武器庫('+nm+')','22×5mの2階建ての武器庫、表に戸2つ','兵舎の武器庫',B=>barBack(B,{st:'M',sty}));
 part('bk_L_back_'+sty,'大兵舎の指揮官の館('+nm+')','30×6mの3階建ての指揮官の館、表に戸3つ','兵舎の指揮官の館',B=>barBack(B,{st:'L',sty}))}
part('bk_M_gate','兵舎の表の門','兵舎の棟の上の胸壁の門の塔(10m角・高さ13mと旗)と、練兵場の入口の胸壁の門(幅22m)','近世の兵舎の門',B=>barGate(B,{st:'M'}));
part('bk_L_gate','大兵舎の表の門','30m幅・高さ11mの胸壁の門の棟と真ん中のアーチ、左右の円い塔と尖り屋根(高さ21m)','近世の大きな兵舎の門',B=>barGate(B,{st:'L'}));
part('bk_M_yard','練兵場の一間(中)','12m幅・長さ5mの土の練兵場、外の端に胸壁の塀','兵舎の練兵場',B=>yardBay(B,12));
part('bk_L_yard','練兵場の一間(大)','12m幅・長さ5mの土の練兵場(左右は兵舎の棟)','大きな兵舎の練兵場',B=>box(B,'road_dirt',12,.06,5,0,0,0));

export const TOWNBIG_KIT6_IDS=[...['M','L'].flatMap(st=>[...['classic','timber','palazzo','brick'].flatMap(s=>['mn_'+st+'_main_'+s,'mn_'+st+'_wing_'+s]),'mn_'+st+'_gate_arch','mn_'+st+'_gate_iron','mn_'+st+'_court','mn_'+st+'_garden']),
 'bk_target',...['stone','brick','timber'].flatMap(s=>['bk_M_bay_'+s,'bk_L_bay_'+s,'bk_M_back_'+s,'bk_L_back_'+s]),'bk_M_gate','bk_L_gate','bk_M_yard','bk_L_yard'];
