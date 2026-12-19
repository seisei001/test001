// 街の大きな建物の塔の道具(12-19・項目 m-townparts・仕様 parts_spec.html 0-17-15)。
// ユーザー 12-19 23:06「塔をみたけどあれじゃね。もっと洗練させてよ」。塔は遠くから見た街の形を決めるので、輪郭と細部を本物の塔の作り方で組む。
// 西の塔(教会の鐘楼・町の鐘楼)の作り方(手本は英仏独伊の中世の塔。形の考え方だけ):
//   台石 → 段ごとに少しずつ細る胴(段の境に水切りの帯) → 角の控え壁(段ごとに出が減り、斜めの水切りで終わる。ゴシック)か、
//   角の付け柱と軒の小アーチの帯(ロマネスク) → 鐘の段(2つの光の窓・中の柱・鎧戸の板) → 頂。
//   頂の形: broach=英国の村の八角の尖り屋根(四隅の三角の覆い・屋根窓)/spire=胸壁と小尖塔の奥の八角の尖り屋根(屋根窓と、大は稜の葉飾り)/
//   pinn=英国の垂直式の胸壁と4本の大きな小尖塔/flat=パリの大聖堂の平らな頂と手すり/pyr=ロマネスクの低い四角錐/helm=ライン地方の菱形の屋根(四面の妻)/
//   oct=フランドルの八角の鐘の段と尖り屋根(ブルッヘ)/onion=アルプスと中欧の開いた鐘の間と玉ねぎの頂/turret=胸壁と四隅の張り出した小塔(ヘント)。
// 細長い石は 3m 以下に分ける(検査 K3)。材料キーは呼ぶ側の表(壁 W・飾り T・屋根 R)で、組む時に文化の材料へ差し替わる。
import {ring,plate,rod,X,Y} from './fantasy_kit1.js';
import {dome} from './townbig_kit3.js';
const PI=Math.PI,TAU=2*PI,Z=[0,0,1];
export const circ=(r,n=16)=>Array.from({length:n},(_,i)=>[r*Math.cos(TAU*i/n),r*Math.sin(TAU*i/n)]);
export const rect=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
export const roundA=(w,h,n=6)=>{const P=[[-w/2,0],[w/2,0],[w/2,h-w/2]];for(let i=1;i<n;i++){const a=PI*i/n;P.push([w/2*Math.cos(a),h-w/2+w/2*Math.sin(a)])}P.push([-w/2,h-w/2]);return P};
export const pointed=(w,h)=>{const s=w*.75,P=[[-w/2,0],[w/2,0],[w/2,h-s]];for(let i=1;i<6;i++){const a=PI/2*i/6;P.push([w/2-w*(1-Math.cos(a))*.5,h-s+s*Math.sin(a)])}P.push([0,h]);for(let i=5;i>0;i--){const a=PI/2*i/6;P.push([-w/2+w*(1-Math.cos(a))*.5,h-s+s*Math.sin(a)])}P.push([-w/2,h-s]);return P};
const arc=g=>g?pointed:roundA;
// 8つの角の六面体(角の番号のビット: 1=横・2=上・4=外)。真ん中から外へ面を向ける
export function hexa(B,k,v){const c=[0,1,2].map(i=>v.reduce((a,p)=>a+p[i],0)/8);
 for(const [a,b,d,e] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]){B.push(k,v[a],v[b],v[d],c);B.push(k,v[a],v[d],v[e],c)}}
// 塔の面: f=0(+Z)・1(+X)・2(-Z)・3(-X)。T={cx,cz,hw,hd}。u=面の横・w=面から外への距離
const NV=[[0,1],[1,0],[0,-1],[-1,0]];
const F=(T,f)=>{const [nx,nz]=NV[f],off=f%2?T.hw:T.hd,span=f%2?T.hd:T.hw;return{n:[nx,0,nz],t:[-nz,0,nx],off,span}};
const fp=(T,f,u,y,w=0)=>{const q=F(T,f);return[T.cx+q.n[0]*(q.off+w)+q.t[0]*u,y,T.cz+q.n[2]*(q.off+w)+q.t[2]*u]};
export const onF=(B,k,T,f,u,y,pts,w=.04)=>plate(B,k,pts,fp(T,f,u,y,w),F(T,f).t,Y);
// 面に沿う箱(横 a〜b・高さ y0〜y1・面から w0〜w1)
const boxF=(B,k,T,f,a,b,y0,y1,w0,w1)=>hexa(B,k,[0,1,2,3,4,5,6,7].map(i=>fp(T,f,i&1?b:a,i&2?y1:y0,i&4?w1:w0)));
// 長い帯を 3m 以下に分けて面に沿わせる
function bandF(B,k,T,f,y0,y1,w0,w1,ext=0){const q=F(T,f),L=2*(q.span+ext),n=Math.max(1,Math.ceil(L/3));for(let i=0;i<n;i++)boxF(B,k,T,f,-L/2+L*i/n,-L/2+L*(i+1)/n,y0,y1,w0,w1)}
// 段の境の水切り(四面に、角で重ねる)
const course=(B,k,T,y,t=.35,p=.18)=>{for(let f=0;f<4;f++)bandF(B,k,T,f,y,y+t,-.1,p,p)};
// 胴(箱)
const shaft=(B,k,T,y0,y1)=>hexa(B,k,[0,1,2,3,4,5,6,7].map(i=>[T.cx+(i&1?T.hw:-T.hw),i&2?y1:y0,T.cz+(i&4?T.hd:-T.hd)]));
// 小尖塔(四角い胴・四面の小さな妻・八角の尖り・てっぺんの玉)。s=太さ・h=高さ
export function pinnacle(B,k,x,y,z,s,h,{crock=false}={}){const hs=s/2,sh=h*.4;hexa(B,k,[0,1,2,3,4,5,6,7].map(i=>[x+(i&1?hs:-hs),y+(i&2?sh:0),z+(i&4?hs:-hs)]));
 for(let f=0;f<4;f++){const [nx,nz]=NV[f];plate(B,k,[[-hs,0],[hs,0],[0,s*.75]],[x+nx*(hs+.01),y+sh,z+nz*(hs+.01)],[-nz,0,nx],Y)}
 ring(B,k,hs*1.05,0,y+sh,y+h,8,{cx:x,cz:z,ph:PI/8});ring(B,k,s*.16,0,y+h-.05,y+h+s*.3,6,{cx:x,cz:z});
 if(crock)for(let i=1;i<4;i++){const yy=y+sh+(h-sh)*i/4,r=hs*1.05*(1-i/4)+.06;for(let j=0;j<4;j++){const a=PI/4+PI/2*j;ring(B,k,.1,0,yy,yy+.25,4,{cx:x+r*Math.cos(a),cz:z+r*Math.sin(a)})}}}
// 先の飾り: 金の玉と鉄の十字(教会)か、金の玉と細い棒(町の塔)
export function finial(B,x,y,z,{cross=true,s=1}={}){ring(B,'gold_leaf',.12*s,.22*s,y,y+.25*s,8,{cx:x,cz:z});ring(B,'gold_leaf',.22*s,0,y+.25*s,y+.5*s,8,{cx:x,cz:z});
 rod(B,'iron',[x,y+.4*s,z],[x,y+(cross?2:1.4)*s,z],.09*s,.09*s);if(cross)rod(B,'iron',[x-.45*s,y+1.45*s,z],[x+.45*s,y+1.45*s,z],.08*s,.08*s);return y+(cross?2:1.4)*s}
// 時計(石の縁・文字盤・12の目盛り・金の針)。dial=文字盤の材料
export function clock(B,T,f,u,y,r,dial='dark',edge='stone_rough'){onF(B,edge,T,f,u,y,circ(r+.3,20),.05);onF(B,dial,T,f,u,y,circ(r,20),.09);
 const q=F(T,f),c=fp(T,f,u,y,.12);for(let i=0;i<12;i++){const a=TAU*i/12,m=r*.82;plate(B,'gold_leaf',rect(.14,i%3?.22:.4),[c[0]+q.t[0]*m*Math.cos(a),y+m*Math.sin(a)-.1,c[2]+q.t[2]*m*Math.cos(a)],q.t,Y)}
 const hand=(a,l,w)=>plate(B,'gold_leaf',[[-w,0],[w,0],[0,l]],[c[0]+q.n[0]*.02,y,c[2]+q.n[2]*.02],[q.t[0]*Math.cos(a),Math.sin(a),q.t[2]*Math.cos(a)],[-q.t[0]*Math.sin(a),Math.cos(a),-q.t[2]*Math.sin(a)]);
 hand(.6,r*.5,.12);hand(-1.9,r*.75,.08);ring(B,'gold_leaf',.12,.12,y-.06,y+.06,6,{cx:c[0]+q.n[0]*.06,cz:c[2]+q.n[2]*.06})}
// 鐘の段の窓(1つの枠に2つの光。ゴシック=尖ったアーチと上の丸い透かし・ロマネスク=丸いアーチと中の小柱)。鎧戸の板つき
export function belfryWin(B,T,f,u,y,W,H,g,{T:TR='stone_rough',lights=2}={}){const q=F(T,f),A=arc(g);
 onF(B,TR,T,f,u,y-.15,A(W+.5,H+.35),.03);onF(B,'dark',T,f,u,y,A(W,H),.06);
 const lw=lights>1?(W-.3)/2:W,lh=g?H-W*.55:H-W*.35;
 for(let l=0;l<lights;l++){const lu=lights>1?u+(l?1:-1)*(lw+.3)/2:u;onF(B,'dark',T,f,lu,y,A(lw,lh),.08);
  for(let yy=y+.3;yy<y+lh-lw*.6;yy+=.4){const c=fp(T,f,lu,yy,.12);plate(B,'timber',rect(lw*.96,.3),c,q.t,[-q.n[0]*.55,.83,-q.n[2]*.55])}}
 if(lights>1){boxF(B,TR,T,f,u-.14,u+.14,y,y+lh,-.05,.2);if(g)onF(B,TR,T,f,u,y+lh+.08,circ(Math.min(.45,W*.17),10),.1)}
 if(g)onF(B,TR,T,f,u,y+H-.1,[[-.25,0],[.25,0],[0,.55]],.07)}
// 胸壁(透かしの石の手すり・ゴシック)か狭間の胸壁(cren)。T の外へ出す
function parapet(B,k,T,y,{cren=false,h=1}={}){const P={...T,hw:T.hw+.25,hd:T.hd+.25};
 for(let f=0;f<4;f++){const q=F(P,f);bandF(B,k,P,f,y,y+.35,-.3,.1,.25);
  if(cren){const n=Math.max(3,Math.round(q.span*2/1.1));for(let i=0;i<n;i++){const a=-q.span+(2*q.span)*(i+.15)/n,b=-q.span+(2*q.span)*(i+.75)/n;boxF(B,k,P,f,a,b,y+.35,y+.35+h,-.3,0)}}
  else{bandF(B,k,P,f,y+.35,y+.35+h,-.3,0);const n=Math.max(2,Math.round(q.span*2/1));for(let i=0;i<n;i++)onF(B,'dark',P,f,-q.span+(2*q.span)*(i+.5)/n,y+.35+h*.45,circ(h*.24,8),.03);bandF(B,k,P,f,y+.35+h,y+.55+h,-.35,.08,.25)}}
 // 四隅のガーゴイル(雨の吐き口)
 for(const sx of [-1,1])for(const sz of [-1,1])rod(B,k,[T.cx+sx*(T.hw-.1),y-.15,T.cz+sz*(T.hd-.1)],[T.cx+sx*(T.hw+.9),y-.05,T.cz+sz*(T.hd+.9)],.28,.28)}
// 軒の小アーチの帯(ロマネスク。段の帯の下)
function lombard(B,T,y,{W='stone_cut',TR='stone_rough'}={}){for(let f=0;f<4;f++){const q=F(T,f),n=Math.max(3,Math.round(q.span*2/.9)),aw=q.span*2/n;
 for(let i=0;i<n;i++){const u=-q.span+aw*(i+.5);onF(B,TR,T,f,u,y-.75,roundA(aw*.92,.7),.03);onF(B,W+'|0.8',T,f,u,y-.75,roundA(aw*.7,.56),.05)}}}
// 屋根窓(八角の尖り屋根の面に。a=外への角度・r=面までの距離・s=大きさ)
function lucarne(B,{cx,cz,a,r,y,s,R,TR,slope}){const n=[Math.cos(a),0,Math.sin(a)],t=[-Math.sin(a),0,Math.cos(a)],P=(u,v,w)=>[cx+n[0]*(r+w)+t[0]*u,y+v,cz+n[2]*(r+w)+t[2]*u];
 const d=.55*s+slope*s;hexa(B,TR,[0,1,2,3,4,5,6,7].map(i=>P(i&1?s/2:-s/2,i&2?s*.85:0,i&4?d:-.4)));
 plate(B,TR,[[-s/2,0],[s/2,0],[0,s*.6]],P(0,s*.85,d+.01),t,Y);plate(B,'dark',pointed(s*.45,s*.85),P(0,.08,d+.03),t,Y);
 const e=[[-s*.6,s*.8],[s*.6,s*.8]];for(const [u,v] of e)B.two(R,P(u,v,d+.15),P(u,v,-.6),P(0,s*1.45,-.6)),B.two(R,P(u,v,d+.15),P(0,s*1.45,-.6),P(0,s*1.45,d+.15))}
// 八角の尖り屋根(y0〜y0+h・下の外接の半径 R0)。屋根窓・稜の葉飾り・帯
export function octSpire(B,R,TR,cx,cz,R0,y0,h,{luc=true,crock=false,ls=1}={}){ring(B,R,R0,0,y0,y0+h,8,{cx,cz,ph:PI/8});const ap=y=>R0*Math.cos(PI/8)*(1-(y-y0)/h),sl=R0/h;
 if(luc){for(let i=0;i<4;i++)lucarne(B,{cx,cz,a:PI/2*i,r:ap(y0+h*.12),y:y0+h*.12,s:1.3*ls,R,TR,slope:sl});for(let i=0;i<4;i++)lucarne(B,{cx,cz,a:PI/4+PI/2*i,r:ap(y0+h*.42),y:y0+h*.42,s:.8*ls,R,TR,slope:sl})}
 if(crock)for(let i=0;i<8;i++){const a=PI/8+PI/4*i;for(let j=1;j<8;j++){const y=y0+h*j/8.5,r=R0*(1-(y-y0)/h)+.08;ring(B,TR,.16,0,y,y+.4,4,{cx:cx+r*Math.cos(a),cz:cz+r*Math.sin(a)})}}
 ring(B,TR,R0*.36+.1,R0*.36+.1,y0+h*.64,y0+h*.64+.25,8,{cx,cz,ph:PI/8});return y0+h}
// ==================== 西の塔 ====================
// o: cx,cz=塔の真ん中・w,d=幅と奥行き・h=胴の上(頂の付け根)・g=ゴシックか・top=頂の形・sp=頂の高さ・faces=鐘の窓を開ける面・
//    side=下の段に細い窓を開ける面・clock=[面]・dial・mat={W,T,R}・bw=鐘の窓の幅・plinth=台石を置くか。返り値=いちばん上の高さ
export function westTower(B,o){const {cx=0,cz=0,w,d=w,h,g=true,top='spire',sp=0,faces=[0,1,2,3],side=[1,3],clock:ck=[],dial='dark',cross=true}=o;
 const W=o.mat?.W||'stone_cut',TR=o.mat?.T||'stone_rough',R=o.mat?.R||'slate';
 // 段の割り(鐘の段は上の 3割ほど。下の胴は 9m を超えないように分ける)
 const bh=Math.min(10,Math.max(4.6,h*.27)),low=h-bh,ns=Math.max(1,Math.ceil((low-1)/9)),ys=[0];for(let i=1;i<=ns;i++)ys.push(1+(low-1)*i/ns);ys.push(h);
 const T0={cx,cz,hw:w/2,hd:d/2},Ti=i=>({cx,cz,hw:w/2-.18*i,hd:d/2-.18*i});
 if(o.plinth!==false)hexa(B,TR,[0,1,2,3,4,5,6,7].map(i=>[cx+(i&1?1:-1)*(w/2+.25),i&2?1:0,cz+(i&4?1:-1)*(d/2+.25)]));
 for(let i=0;i<ys.length-1;i++){const T=Ti(i);shaft(B,W,T,ys[i],ys[i+1]);if(i>0)course(B,TR,T,ys[i]-.12);
  if(!g&&i>0)lombard(B,T,ys[i]-.12,{W,TR});
  // 下の段の細い窓(段の真ん中)
  if(i>0&&i<ys.length-2)for(const f of side){const T2=Ti(i);onF(B,TR,T2,f,0,(ys[i]+ys[i+1])/2-1,arc(g)(.85,2.3),.03);onF(B,'dark',T2,f,0,(ys[i]+ys[i+1])/2-.9,arc(g)(.45,1.9),.06)}}
 const TB=Ti(ys.length-2),yb=ys[ys.length-2];
 // 角: ゴシック=控え壁(3つの段で出が減る)・ロマネスク=角の付け柱
 if(g){const bw=Math.max(.55,w*.11),p0=Math.max(.7,w*.13),yt=yb+bh*.55;const segs=[[0,yt*.38,p0],[yt*.38,yt*.72,p0*.72],[yt*.72,yt,p0*.46]];
  for(const sx of [-1,1])for(const sz of [-1,1])for(const [f,cs] of [[sz>0?0:2,sx],[sx>0?1:3,sz]]){const q=F(T0,f);
   const ue=(f%2?sz:sx)*(f===0?-1:f===1?1:f===2?1:-1);/* 面の横で角の側 */const u0=ue*(q.span-bw/2);
   for(let j=0;j<segs.length;j++){const [a,b,p]=segs[j],seg=Math.min(b-a,6.5),nn=Math.ceil((b-a)/seg);
    for(let m=0;m<nn;m++){const y0=a+(b-a)*m/nn,y1=a+(b-a)*(m+1)/nn,top=m===nn-1;hexa(B,TR,[0,1,2,3,4,5,6,7].map(i=>fp(T0,f,u0+(i&1?bw/2:-bw/2),i&2?(top&&(i&4)?y1-p*.6:y1):y0,i&4?p:-.05)))}}}
 }else for(let i=0;i<ys.length-1;i++){const T=Ti(i),y0=ys[i]+(i?.25:0),y1=ys[i+1]-.15;for(let f=0;f<4;f++){const q=F(T,f),n=Math.max(1,Math.ceil((y1-y0)/6.5));
  for(let m=0;m<n;m++)for(const ue of [-1,1]){const u=ue*(q.span-.35);boxF(B,TR,T,f,u-.35,u+.35,y0+(y1-y0)*m/n,y0+(y1-y0)*(m+1)/n,-.05,.16)}}}
 // 鐘の段の窓と時計
 const span=Math.min(TB.hw,TB.hd)*2,bw=o.bw||Math.min(g?3.2:2.8,span*.44),wy=yb+.7,wh=bh-1.6;
 for(const f of faces){const q=F(TB,f),two=q.span*2>9;(two?[-q.span/2,q.span/2]:[0]).forEach(u=>belfryWin(B,TB,f,u,wy,two?Math.min(bw,q.span*.8):bw,wh,g,{T:TR}))}
 for(const f of ck)clock(B,Ti(ys.length-3>=0?ys.length-3:0),f,0,yb-2.2,Math.min(1.5,span*.2),dial);
 // 頂
 let y=h;const Tt=TB,hw=Tt.hw,hd=Tt.hd,m=Math.min(hw,hd);
 if(top==='broach'){course(B,TR,Tt,h-.35,.4,.25);const R0=m/Math.cos(PI/8),bH=sp*.2;y=octSpire(B,R,TR,cx,cz,R0,h,sp,{ls:.8});
  for(let i=0;i<4;i++){const a=PI/4+PI/2*i,C=[cx+Math.SQRT2*m*Math.cos(a),h,cz+Math.SQRT2*m*Math.sin(a)],V1=[cx+R0*Math.cos(a-PI/8),h,cz+R0*Math.sin(a-PI/8)],V2=[cx+R0*Math.cos(a+PI/8),h,cz+R0*Math.sin(a+PI/8)],r=m*(1-bH/sp)+.02,A=[cx+r*Math.cos(a),h+bH,cz+r*Math.sin(a)];
   B.two(R,C,V1,A);B.two(R,C,A,V2)}
  return finial(B,cx,y-.1,cz,{cross,s:.8})}
 if(top==='spire'){parapet(B,TR,Tt,h,{h:.9});const ps=Math.max(.6,m*.17);for(const sx of [-1,1])for(const sz of [-1,1])pinnacle(B,TR,cx+sx*(hw-ps/2+.1),h+.35,cz+sz*(hd-ps/2+.1),ps,sp*.22,{crock:o.crock});
  const R0=(m-.45)/Math.cos(PI/8);hexa(B,W,[0,1,2,3,4,5,6,7].map(i=>[cx+(i&1?1:-1)*(m-.4),h+(i&2?.6:0),cz+(i&4?1:-1)*(m-.4)]));y=octSpire(B,R,TR,cx,cz,R0,h+.6,sp-.6,{crock:o.crock,ls:m/3});return finial(B,cx,y-.1,cz,{cross,s:Math.max(.9,m*.3)})}
 if(top==='pinn'){parapet(B,TR,Tt,h,{h:1.1});plate(B,'roof_dark',rect(hw*2,hd*2).map(([a,b])=>[a,b-hd]),[cx,h+.36,cz],X,Z);const ps=Math.max(.75,m*.22);
  for(const sx of [-1,1])for(const sz of [-1,1])pinnacle(B,TR,cx+sx*(hw-ps/2+.15),h+.35,cz+sz*(hd-ps/2+.15),ps,sp,{crock:true});
  for(let f=0;f<4;f++){const c=fp(Tt,f,0,h+1.5,.05);pinnacle(B,TR,c[0],h+1.5,c[2],ps*.6,sp*.5,{crock:true})}
  rod(B,'iron',[cx,h,cz],[cx,h+sp*.7,cz],.1,.1);return h+sp+.3}
 if(top==='flat'){course(B,TR,Tt,h-.4,.4,.3);const P={...Tt,hw:hw+.2,hd:hd+.2};
  for(let f=0;f<4;f++){const q=F(P,f);bandF(B,TR,P,f,h,h+.25,-.25,.05);const n=Math.max(4,Math.round(q.span*2/.55));for(let i=0;i<=n;i++){const u=-q.span+(2*q.span)*i/n;boxF(B,TR,P,f,u-.12,u+.12,h+.25,h+1.05,-.24,0)}bandF(B,TR,P,f,h+1.05,h+1.3,-.27,.03)}
  for(const sx of [-1,1])for(const sz of [-1,1])pinnacle(B,TR,cx+sx*hw,h+1.3,cz+sz*hd,.6,1.6);plate(B,'roof_dark',rect(hw*2,hd*2).map(([a,b])=>[a,b-hd]),[cx,h+.26,cz],X,Z);return h+2.9}
 if(top==='pyr'){course(B,TR,Tt,h-.12);lombard(B,Tt,h-.12,{W,TR});const r=Math.hypot(hw,hd)+.55;ring(B,R,r,0,h+.2,h+sp,4,{cx,cz,ph:Math.atan2(hd,hw)});
  hexa(B,TR,[0,1,2,3,4,5,6,7].map(i=>[cx+(i&1?1:-1)*(hw+.3),h+(i&2?.25:0),cz+(i&4?1:-1)*(hd+.3)]));return finial(B,cx,h+sp-.15,cz,{cross,s:.8})}
 if(top==='helm'){course(B,TR,Tt,h-.12);lombard(B,Tt,h-.12,{W,TR});const gh=Math.min(hw,hd)*1.8,H=sp;
  for(let f=0;f<4;f++){const q=F(Tt,f);plate(B,W,[[-q.span,0],[q.span,0],[0,gh]],fp(Tt,f,0,h,0),q.t,Y);
   [-.38,.38].forEach(u=>onF(B,'dark',Tt,f,u*q.span,h+.5,roundA(q.span*.32,gh*.45),.04));onF(B,TR,Tt,f,0,h+.4,rect(.18,gh*.45),.06)}
  const A=f=>fp(Tt,f,0,h+gh,.02),P=[cx,h+H,cz];
  for(const [f1,f2,sx,sz] of [[0,1,1,1],[1,2,1,-1],[2,3,-1,-1],[3,0,-1,1]]){const C=[cx+sx*(hw+.15),h-.1,cz+sz*(hd+.15)];B.two(R,C,A(f1),P);B.two(R,C,P,A(f2))}
  return finial(B,cx,h+H-.1,cz,{cross,s:.85})}
 if(top==='oct'){// フランドルの八角の鐘の段(四隅の小尖塔・八面の窓)と尖り屋根
  parapet(B,TR,Tt,h,{h:.8});for(const sx of [-1,1])for(const sz of [-1,1])pinnacle(B,TR,cx+sx*(hw-.2),h+.35,cz+sz*(hd-.2),.7,3.4,{crock:true});
  const r=m*.86,oh=o.oct||6;ring(B,W,r,r,h,h+oh,8,{cx,cz,ph:PI/8});
  for(let i=0;i<8;i++){const a=PI/4*i,ap=r*Math.cos(PI/8),n=[Math.cos(a),0,Math.sin(a)],t=[-Math.sin(a),0,Math.cos(a)],c=w2=>[cx+n[0]*(ap+w2),0,cz+n[2]*(ap+w2)];
   const ow=r*.62;plate(B,TR,pointed(ow+.4,oh-1.2),[c(.03)[0],h+.7,c(.03)[2]],t,Y);plate(B,'dark',pointed(ow,oh-1.6),[c(.06)[0],h+.8,c(.06)[2]],t,Y);
   for(let yy=h+1.1;yy<h+oh-1.8;yy+=.42)plate(B,'timber',rect(ow*.95,.3),[c(.1)[0],yy,c(.1)[2]],t,[-n[0]*.55,.83,-n[2]*.55]);
   const va=a+PI/8;rod(B,TR,[cx+r*Math.cos(va),h,cz+r*Math.sin(va)],[cx+r*Math.cos(va),h+oh,cz+r*Math.sin(va)],.35,.35)}
  ring(B,TR,r+.25,r+.25,h+oh,h+oh+.45,8,{cx,cz,ph:PI/8,cap:true});y=octSpire(B,R,TR,cx,cz,r*.95,h+oh+.45,sp-oh-.45,{ls:.9});return finial(B,cx,y-.1,cz,{cross:false,s:1})}
 if(top==='onion'){// 開いた八角の鐘の間(アーチと柱)・軒・緑青の玉ねぎ・小さな頂塔
  course(B,TR,Tt,h-.35,.45,.3);const r=m*.78,oh=Math.max(3.4,m*1.1);ring(B,W,r,r,h,h+.5,8,{cx,cz,ph:PI/8});
  for(let i=0;i<8;i++){const va=PI/8+PI/4*i;rod(B,W,[cx+r*Math.cos(va),h+.5,cz+r*Math.sin(va)],[cx+r*Math.cos(va),h+oh,cz+r*Math.sin(va)],.55,.55);
   const a=PI/4*i,ap=r*Math.cos(PI/8);plate(B,'dark',roundA(r*.62,oh-.7),[cx+ap*.9*Math.cos(a),h+.5,cz+ap*.9*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}
  ring(B,'gold_leaf',r*.25,r*.2,h+.5,h+oh-.6,8,{cx,cz});ring(B,TR,r+.35,r+.25,h+oh,h+oh+.55,8,{cx,cz,ph:PI/8,cap:true});
  let t=dome(B,'metal_green',r*.95,h+oh+.55,{cx,cz,kind:'onion',n:16,fin:false});ring(B,'metal_green',r*.3,r*.3,t-.1,t+1.1,8,{cx,cz});for(let i=0;i<8;i++){const a=PI/4*i;plate(B,'dark',roundA(.3,.7),[cx+r*.31*Math.cos(a),t+.15,cz+r*.31*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}
  t=dome(B,'metal_green',r*.36,t+1.1,{cx,cz,kind:'onion',n:12,fin:false});return finial(B,cx,t,cz,{cross:false,s:.9})}
 if(top==='turret'){// 張り出しの持ち送りの胸壁・四隅の小塔(持ち送りの円すいの上の丸い胴と尖り屋根)・真ん中の尖り屋根
  for(let f=0;f<4;f++){const q=F(Tt,f),n=Math.max(4,Math.round(q.span*2/.8));for(let i=0;i<n;i++){const u=-q.span+(2*q.span)*(i+.5)/n;boxF(B,TR,Tt,f,u-.18,u+.18,h-.9,h,-.05,.4)}}
  parapet(B,TR,{...Tt,hw:hw+.15,hd:hd+.15},h,{cren:true,h:1.1});
  for(const sx of [-1,1])for(const sz of [-1,1]){const x=cx+sx*hw,z=cz+sz*hd,rr=Math.max(.8,m*.22);ring(B,TR,.15,rr,h-2.4,h,8,{cx:x,cz:z});ring(B,W,rr,rr,h,h+2.6,10,{cx:x,cz:z});
   onF(B,'dark',{cx:x,cz:z,hw:rr*.95,hd:rr*.95},sx>0?1:3,0,h+.9,roundA(.35,1),.03);ring(B,TR,rr+.12,rr+.12,h+2.6,h+2.85,10,{cx:x,cz:z});ring(B,R,rr+.2,0,h+2.85,h+2.85+rr*2.6,10,{cx:x,cz:z});finial(B,x,h+2.8+rr*2.6,z,{cross:false,s:.45})}
  const R0=(m-.7)/Math.cos(PI/8);y=octSpire(B,R,TR,cx,cz,R0,h+.35,sp-.35,{ls:.8});return finial(B,cx,y-.1,cz,{cross:false,s:.9})}
 return h}
// ==================== 異世界の塔 ====================
// 白亜(光の塔): 段の大理石の台・細る白い胴(角ごとに大理石の縦の筋を 3.5m 以下に分けて)・大理石の帯・細い尖った窓(光る硝子)・持ち送りの露台と手すりの水晶・
//   上の水晶の帯・頂(spire=4本の小尖塔に囲まれた細い青い尖り屋根と金の帯と浮かぶ金の輪/cone=軒の反る円すい/dome=丸屋根)と頂の水晶
const FK={W:'ashlar_cream',M:'marble',R:'slate_blue',C:'ice',GL:'glass_fant_crystal',DF:'door_fant_crystal',GD:'brass'};
export const crystal=(B,x,y,z,r,h,k=FK.C)=>{ring(B,k+'|0.9',r,r*.92,y,y+h*.66,6,{cx:x,cz:z});ring(B,k,r*.92,0,y+h*.66,y+h,6,{cx:x,cz:z});return y+h};
export function fantTower(B,{r,h,n=8,top='spire',sp=r*3,base=true,bal=.74,door=true,pf=1.5,bw=.85}){const {W,M,R,C,GL,DF,GD}=FK,ph=PI/n;let y0=0;
 if(base){ring(B,M,r*pf,r*pf,0,.5,n,{ph,cap:true});ring(B,M,r*(pf+1)/2,r*(pf+1)/2,.5,1.1,n,{ph,cap:true});y0=1.1}
 const rt=r*.86,R_=y=>r+(rt-r)*(y-y0)/(h-y0),yb=h*bal;ring(B,W,r,rt,y0,h,n,{ph});
 // 縦の筋(角)と帯
 for(let i=0;i<n;i++){const va=TAU*i/n+ph,m=Math.ceil((h-y0)/3.4);for(let j=0;j<m;j++){const a=y0+(h-y0)*j/m+.006,b=y0+(h-y0)*(j+1)/m-.006;if(a<yb&&b>yb-1.6&&b<yb+.6)continue;rod(B,M,[(R_(a)+.05)*Math.cos(va),a,(R_(a)+.05)*Math.sin(va)],[(R_(b)+.05)*Math.cos(va),b,(R_(b)+.05)*Math.sin(va)],.3,.3)}}
 for(const f of [.3,.52])ring(B,M,R_(h*f)+.14,R_(h*f)+.14,h*f,h*f+.35,n,{ph,cap:true});
 // 窓(面ごとに互い違い)
 for(let i=0;i<n;i++){const a=TAU*(i+.5)/n+ph-PI/n+PI/n,ap=y=>R_(y)*Math.cos(ph)+.04;for(const [f,hh] of [[.38,2.6],[.6,3]]){if((i+(f>.5?1:0))%2)continue;const y=h*f;plate(B,M,pointed(.95,hh+.3),[ap(y)*Math.cos(a),y-.15,ap(y)*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y);plate(B,GL,pointed(.6,hh),[(ap(y)+.03)*Math.cos(a),y,(ap(y)+.03)*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}}
 if(door){const ap=R_(y0)*Math.cos(ph)+.04;plate(B,M,pointed(1.9,3.4),[0,y0,ap],X,Y);plate(B,DF,pointed(1.4,2.9),[0,y0,ap+.03],X,Y)}
 // 露台
 const rb=R_(yb),st=bw/3.4;for(let i=0;i<3;i++)ring(B,M,rb+.05+st*i,rb+st*(i+1.2),yb-.9+.3*i,yb-.6+.3*i,n,{ph});ring(B,M,rb+bw,rb+bw,yb,yb+.2,n,{ph,cap:true});ring(B,M,rb+bw-.05,rb+bw-.05,yb+.2,yb+1,n,{ph,two:true});ring(B,M,rb+bw+.03,rb+bw+.03,yb+1,yb+1.12,n,{ph,cap:true});
 for(let i=0;i<4;i++){const a=PI/4+PI/2*i;crystal(B,(rb+bw-.05)*Math.cos(a),yb+1.1,(rb+bw-.05)*Math.sin(a),.16,.7)}
 // 上の水晶の帯と軒
 ring(B,C+'|0.9',rt+.03,rt+.03,h-3.2,h-.9,n,{ph});for(let i=0;i<n;i++){const va=TAU*i/n+ph;rod(B,M,[(rt+.08)*Math.cos(va),h-3.3,(rt+.08)*Math.sin(va)],[(rt+.08)*Math.cos(va),h-.8,(rt+.08)*Math.sin(va)],.3,.3)}
 ring(B,M,rt+.3,rt+.45,h-.8,h-.3,n,{ph});ring(B,M,rt+.45,rt+.45,h-.3,h,n,{ph,cap:true});let y=h;
 if(top==='spire'){for(let i=0;i<4;i++){const a=PI/4+PI/2*i,x=(rt+.1)*Math.cos(a),z=(rt+.1)*Math.sin(a);ring(B,W,.36,.32,h,h+1.5,8,{cx:x,cz:z});ring(B,M,.42,.42,h+1.5,h+1.7,8,{cx:x,cz:z,cap:true});ring(B,R,.42,0,h+1.7,h+3.4,8,{cx:x,cz:z});crystal(B,x,h+3.3,z,.09,.5)}
  ring(B,R,rt*.82,0,h,h+sp,n,{ph});for(const f of [.3,.6])ring(B,GD,rt*.82*(1-f)+.05,rt*.82*(1-f-.03)+.05,h+sp*f,h+sp*(f+.03),n,{ph});
  ring(B,GD,rt*.55,rt*.55,h+sp*.84,h+sp*.84+.12,24,{two:true});y=crystal(B,0,h+sp-.3,0,Math.max(.25,r*.17),Math.max(1.4,r*.9))}
 else if(top==='cone'){ring(B,R,rt*1.3,rt*.95,h-.35,h+.7,n*2);ring(B,R,rt*.95,0,h+.7,h+sp,n*2);ring(B,GD,rt*.6,rt*.6,h+sp*.55,h+sp*.55+.1,n*2,{two:true});y=crystal(B,0,h+sp-.3,0,Math.max(.25,r*.15),Math.max(1.3,r*.8))}
 else{ring(B,C+'|0.9',rt*.9,rt*.9,h,h+2.4,n*2);const t=dome(B,R,rt,h+2.4,{n:16,fin:false});y=crystal(B,0,t-.2,0,Math.max(.25,r*.18),Math.max(1.4,r*1.1))}
 return y}
// 黒い石(棘の塔): すぼまる黒い四角の胴・黒曜石の帯・四隅の黒曜石の控え(上で外へ反る棘)・溶岩の光る細い窓・上の張り出しの冠と8本の棘・真ん中の大きな棘
export function thornTower(B,{s,h,sp=s*1.8,k='stone_rough|0.5',OB='obsidian',LV='lava',o=1.1,lean=.9,bo=.1}){const top=s*.74,hw=y=>(s+(top-s)*y/h)/2,cs=Math.min(4.2,sp*.9);ring(B,k,s/Math.SQRT2,top/Math.SQRT2,0,h,4,{ph:PI/4,cap:true});
 for(const f of [.25,.5,.75]){const y=h*f;ring(B,OB,hw(y)*Math.SQRT2+.2,hw(y)*Math.SQRT2+.15,y,y+.45,4,{ph:PI/4,cap:true})}
 for(let i=0;i<4;i++)for(const sz of [-1,1]){const y=2+i*(h-5)/4;for(const ax of [0,1]){const c=[ax?sz*(hw(y)+.05):0,y,ax?0:sz*(hw(y)+.05)];plate(B,OB,pointed(.7,2),c,ax?Z:X,Y);plate(B,LV,pointed(.32,1.6),[c[0]+(ax?sz*.04:0),y+.15,c[2]+(ax?0:sz*.04)],ax?Z:X,Y)}}
 for(const sx of [-1,1])for(const sz of [-1,1]){const m=Math.ceil(h/4.5);for(let j=0;j<m;j++){const a=h*j/m+.006,b=h*(j+1)/m-.006,P=y=>[sx*(hw(y)+bo),y,sz*(hw(y)+bo)];rod(B,OB,P(a),P(b),.75,.75)}
  const P=[sx*(hw(h)+bo),h,sz*(hw(h)+bo)];rod(B,OB,P,[P[0]+sx*lean,h+cs*.62,P[2]+sz*lean],.6,.6);ring(B,OB,.32,0,h+cs*.57,h+cs,4,{cx:P[0]+sx*lean*1.1,cz:P[2]+sz*lean*1.1,ph:PI/4})}
 const t=hw(h);for(let i=0;i<4;i++)ring(B,OB,(t+.15+(o-.1)/4*i)*Math.SQRT2,(t+.15+(o-.1)/4*(i+1))*Math.SQRT2,h-1.2+.3*i,h-.9+.3*i,4,{ph:PI/4});ring(B,k,(t+o)*Math.SQRT2,(t+o)*Math.SQRT2,h,h+.9,4,{ph:PI/4,two:true});
 for(let i=0;i<8;i++){const a=PI/4*i,rr=(t+o-.15)*(i%2?Math.SQRT2*.98:1);ring(B,OB,.25,0,h+.9,h+2.1,4,{cx:rr*Math.cos(a),cz:rr*Math.sin(a),ph:PI/4})}
 ring(B,LV,t*.9,t*.9,h,h+.4,8,{cap:true});ring(B,OB,t*.75,0,h+.3,h+sp,4,{ph:PI/4});for(let i=0;i<4;i++){const a=PI/4+PI/2*i;rod(B,OB,[t*.5*Math.cos(a),h+sp*.25,t*.5*Math.sin(a)],[t*1.1*Math.cos(a),h+sp*.45,t*1.1*Math.sin(a)],.35,.35)}return h+sp}
