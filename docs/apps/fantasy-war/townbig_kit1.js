// 街の大きな建物の部品 第1回: 信仰の系統・西の族(12-19・項目 m-townparts・仕様 parts_spec.html 0-17)。
// ユーザー 12-19 08:22「城以外で、そこそこ大きなクラスとその部品作りを始めよう」。組み方は townbig_mono.js(親の基準クラス「物」の派生)。
// 3つの段(小=礼拝堂・中=教区の教会・大=大聖堂)ごとに、席(正面・身廊の一間・後陣・翼廊・交差部の塔)の候補を、様式2つで作る。
//   ゴシック(尖った窓・控え壁・飛び梁・尖り屋根)とロマネスク(丸い窓・壁の付け柱・軒の小アーチ・四角錐の屋根)。
// 手本(大きさは街の中規模に縮めた私の見立て): 礼拝堂=英仏の村の教会(身廊 幅8m)、教区の教会=ドイツ・英国の町の教会(身廊+側廊 幅18m・塔40m)、
//   大聖堂=フランスの大聖堂(シャルトル・アミアンの形を街の中規模に。身廊の高さ22m・2本の塔と尖り屋根55m)・ロマネスクはシュパイアーやマリア・ラーハの形。
// 材料キーは共通の表(parts_common.js)の物。壁=stone_cut・飾りと控え壁=stone_rough・屋根=slate。文化と土地の材料で、組む時に材料を差し替える(townbig_mono.js の PAL)。
// 原点: 一間と翼廊は真ん中・正面は正面の壁の面(+Z へ出る)・後陣はつなぎ目(-Z へ出る)・交差部の塔は棟の上の真ん中。単位m・表=+Z・地面 y=0。
import {box,rod,ring,plate,archPts,X,Y,part} from './fantasy_kit1.js';
const PI=Math.PI,Z=[0,0,1];
const quad=(B,k,a,b,c,d)=>{B.two(k,a,b,c);B.two(k,a,c,d)};
// 尖ったアーチの窓(幅 w・高さ h。下が0)
const pointed=(w,h)=>{const s=w*.75,P=[[-w/2,0],[w/2,0],[w/2,h-s]];for(let i=1;i<6;i++){const a=PI/2*i/6;P.push([w/2-w*(1-Math.cos(a))*.5,h-s+s*Math.sin(a)])}P.push([0,h]);for(let i=5;i>0;i--){const a=PI/2*i/6;P.push([-w/2+w*(1-Math.cos(a))*.5,h-s+s*Math.sin(a)])}P.push([-w/2,h-s]);return P};
const roundA=(w,h)=>archPts(w,h,6);
const circ=(r,n=16)=>Array.from({length:n},(_,i)=>[r*Math.cos(2*PI*i/n),r*Math.sin(2*PI*i/n)]);
// 壁の面に貼る窓(x の壁=±X を向く・z の壁=±Z を向く)。s=向き(1か-1)
const winX=(B,k,x,s,z,y,pts)=>plate(B,k,pts,[x+s*.04,y,z],Z,Y);
const winZ=(B,k,z,s,x,y,pts)=>plate(B,k,pts,[x,y,z+s*.04],X,Y);
// 切妻屋根(棟が Z 向き・半分の幅 hw・軒の高さ y0・上がり rise・z0〜z1)と、棟が X 向きの物
const roofZ=(B,k,hw,y0,rise,z0,z1,o=.4)=>[-1,1].forEach(s=>quad(B,k,[s*(hw+o),y0-o*rise/hw,z0],[s*(hw+o),y0-o*rise/hw,z1],[0,y0+rise,z1],[0,y0+rise,z0]));
const roofX=(B,k,hd,y0,rise,x0,x1,o=.4)=>[-1,1].forEach(s=>quad(B,k,[x0,y0-o*rise/hd,s*(hd+o)],[x1,y0-o*rise/hd,s*(hd+o)],[x1,y0+rise,0],[x0,y0+rise,0]));
const gableZ=(B,k,hw,y0,rise,z)=>plate(B,k,[[-hw,0],[hw,0],[0,rise]],[0,y0,z],X,Y);
const pinn=(B,k,x,y,z,r,h)=>ring(B,k,r,0,y,y+h,4,{cx:x,cz:z,ph:PI/4});
// 扉口: 外の枠(石)・扉の上の半円か尖った石の板(タンパン)・木の扉(高さ2.9mまで。上は石の板が受ける=本物と同じ)
const door=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
function portalZ(B,z,x,fw,fh,w,g){const sh=g?pointed:roundA;winZ(B,'stone_rough',z-.02,1,x,0,sh(fw,fh));winZ(B,'stone_rough|0.78',z,1,x,0,sh(w,Math.min(fh-.8,fh*.82)));winZ(B,DR,z+.02,1,x,0,door(w*.92,Math.min(2.9,fh*.5)))}
function portalX(B,x,s,zc,fw,fh,w,g){const sh=g?pointed:roundA;winX(B,'stone_rough',x-s*.02,s,zc,0,sh(fw,fh));winX(B,'stone_rough|0.78',x,s,zc,0,sh(w,Math.min(fh-.8,fh*.82)));winX(B,DR,x+s*.02,s,zc,0,door(w*.92,Math.min(2.9,fh*.5)))}

// ==================== 段ごとの寸法 ====================
// nw=身廊の幅(外)・nh=身廊の壁の高さ・rise=屋根の上がり・bay=一間の長さ・aw/ah=側廊の幅と高さ・lean=側廊の屋根の上がり・ap=後陣の半径・wt=壁の厚さ
// tw/tdep/th/sp=塔の幅・奥行き・高さ・尖り屋根の高さ・fly=飛び梁の柱の出
export const FW={
 S:{nw:8,nh:8,rise:5,bay:4,ap:4,wt:.8,tw:5,th:17,sp:8},
 M:{nw:9,nh:14,rise:6,bay:5,aw:4.5,ah:7,lean:2.5,ap:4.5,wt:.7,tw:7,th:27,sp:13},
 L:{nw:12,nh:22,rise:9,bay:6,aw:6,ah:11,lean:3,ap:6,wt:.9,fly:3,tw:7,tx:9,tdep:8,th:38,sp:17,trw:30,trd:12}};
const GL='glass_diamond',DK='roof_dark',DR='door_wood';

// ==================== 身廊の一間 ====================
function bay(B,st,g){const P=FW[st],hw=P.nw/2,zb=-P.bay/2;
 [-1,1].forEach(s=>box(B,'stone_cut',P.wt,P.nh,P.bay,s*(hw-P.wt/2),0,0));
 roofZ(B,'slate',hw,P.nh,P.rise,-P.bay/2,P.bay/2);
 if(st==='S'){[-1,1].forEach(s=>{
  if(g){winX(B,GL,s*hw,s,.4,2.2,pointed(1.3,4.2));box(B,'stone_rough',.6,P.nh*.55,.7,s*(hw+.3),0,zb+.35);box(B,'stone_rough',.4,P.nh*.3,.5,s*(hw+.2),P.nh*.55,zb+.35)}
  else{winX(B,GL,s*hw,s,.4,4,roundA(.9,2.2));box(B,'stone_rough',.25,P.nh,.6,s*(hw+.125),0,zb+.3);box(B,'stone_rough',.2,.3,P.bay,s*(hw+.1),P.nh-.45,0)}})}
 else{const ow=hw+P.aw;
  [-1,1].forEach(s=>{box(B,'stone_cut',P.wt,P.ah,P.bay,s*(ow-P.wt/2),0,0);
   quad(B,'slate',[s*(ow+.4),P.ah-.15,-P.bay/2],[s*(ow+.4),P.ah-.15,P.bay/2],[s*hw,P.ah+P.lean,P.bay/2],[s*hw,P.ah+P.lean,-P.bay/2]);
   const cy=P.ah+P.lean+.7,ch=P.nh-cy-.7;
   if(g){winX(B,GL,s*hw,s,.4,cy,pointed(st==='L'?2.4:1.4,ch));winX(B,GL,s*ow,s,.4,st==='L'?2.8:1.8,pointed(st==='L'?2.2:1.6,st==='L'?6:3.6));
    if(st==='M')box(B,'stone_rough',.7,P.ah+1,.8,s*(ow+.35),0,zb+.4);
    else{const px=s*(ow+P.fly/2),pz=zb+.6;box(B,'stone_rough',P.fly,P.ah+4,1.2,px,0,pz);pinn(B,'stone_rough',s*(ow+P.fly-.6),P.ah+4,pz,.55,3.2);
     rod(B,'stone_rough',[s*(ow-.1),P.ah+3.4,pz],[s*(hw+.1),P.nh-2.6,pz],.7,.9);box(B,'stone_rough',.5,P.nh-P.ah-P.lean,.9,s*(hw+.25),P.ah+P.lean,pz)}}
   else{winX(B,GL,s*hw,s,.4,cy+.4,roundA(st==='L'?1.8:1.1,Math.min(ch-.6,st==='L'?4.5:2.6)));winX(B,GL,s*ow,s,.4,st==='L'?4:2.4,roundA(st==='L'?1.8:1.2,st==='L'?4:2.6));
    box(B,'stone_rough',st==='L'?1.2:.4,P.ah,st==='L'?1.2:.7,s*(ow+(st==='L'?.6:.2)),0,zb+.4);box(B,'stone_rough',.25,P.nh-P.ah-P.lean,.7,s*(hw+.125),P.ah+P.lean,zb+.4);
    box(B,'stone_rough',.2,.35,P.bay,s*(ow+.1),P.ah-.5,0);box(B,'stone_rough',.2,.35,P.bay,s*(hw+.1),P.nh-.5,0)}})}}
// ==================== 後陣(半分の多角形・5面) ====================
function apse(B,st,g){const P=FW[st],r=P.nw/2,h=P.nh,n=5;
 ring(B,'stone_cut',r,r,0,h,n,{a0:PI,a1:2*PI});ring(B,'slate',r+.4,0,h-.3,h+P.rise,n,{a0:PI,a1:2*PI});
 for(let i=0;i<n;i++){const a=PI+PI*(i+.5)/n,m=r*Math.cos(PI/2/n),c=[m*Math.cos(a),0,m*Math.sin(a)],ux=[-Math.sin(a),0,Math.cos(a)],o=[Math.cos(a)*.05,0,Math.sin(a)*.05];
  const wy=g?(st==='L'?3:2):(st==='L'?5:3.5),pts=g?pointed(st==='L'?2.2:1.2,st==='L'?h-6:h-4.5):roundA(st==='L'?1.6:.9,st==='L'?4:2.4);
  plate(B,GL,pts,[c[0]+o[0],wy,c[2]+o[2]],ux,Y);
  if(i>0){const b=PI+PI*i/n,R=r+(g?.35:.12);if(g)rod(B,'stone_rough',[R*Math.cos(b),0,R*Math.sin(b)],[R*Math.cos(b),h*.75,R*Math.sin(b)],.6,.7);else rod(B,'stone_rough',[R*Math.cos(b),0,R*Math.sin(b)],[R*Math.cos(b),h,R*Math.sin(b)],.25,.5)}}
 if(st!=='S'){const hw=P.nw/2,ow=hw+P.aw;[-1,1].forEach(s=>{box(B,'stone_cut',P.aw,P.ah,P.wt,s*(hw+P.aw/2),0,-P.wt/2);
  plate(B,'stone_cut',[[s*hw,P.ah],[s*ow,P.ah],[s*hw,P.ah+P.lean]],[0,0,-.02],X,Y)})}}
// ==================== 正面(塔と扉口) ====================
// 小: 塔と尖り屋根(g)・塔と四角錐の屋根(r)・塔の無い鐘の壁(r)
function frontS(B,kind){const P=FW.S,hw=P.nw/2;
 box(B,'stone_cut',P.nw,P.nh,P.wt,0,0,P.wt/2);gableZ(B,'stone_cut',hw,P.nh,P.rise,P.wt);
 if(kind==='bell'){portalZ(B,P.wt,0,2.6,3.8,1.8,false);plate(B,GL,circ(.8,12),[0,5.6,P.wt+.04],X,Y);
  box(B,'stone_cut',2.6,3.4,P.wt,0,P.nh+P.rise-.8,P.wt/2);[-1,1].forEach(s=>winZ(B,DK,P.wt,1,s*.6,P.nh+P.rise+.4,roundA(.7,1.6)));
  roofZ(B,'slate',1.3,P.nh+P.rise+2.6,.9,0,P.wt,.1);return}
 const t=P.tw,g=kind==='spire';box(B,'stone_cut',t,P.th,t,0,0,t/2);
 portalZ(B,t,0,2.6,4.2,1.8,g);winZ(B,GL,t,1,0,7,(g?pointed:roundA)(1,2.5));
 const by=P.th-4.2;[[0,1],[0,-1],[1,0],[-1,0]].forEach(([ax,az])=>[-.8,.8].forEach(o=>{const pts=(g?pointed:roundA)(.9,2.4);
  if(az)winZ(B,DK,t/2+az*t/2,az,o,by,pts);else winX(B,DK,ax*t/2,ax,t/2+o,by,pts)}));
 if(g){ring(B,'slate',t/2/Math.cos(PI/8)+.1,0,P.th,P.th+P.sp,8,{cz:t/2,ph:PI/8});[-1,1].forEach(a=>[-1,1].forEach(b=>pinn(B,'stone_rough',a*(t/2-.35),P.th,t/2+b*(t/2-.35),.35,2)))}
 else{box(B,'stone_rough',t+.2,.35,t+.2,0,P.th-.6,t/2);ring(B,'slate',t/2*Math.SQRT2+.25,0,P.th,P.th+3.5,4,{cz:t/2,ph:PI/4})}}
// 中: 塔と尖り屋根(g)・塔と胸壁と4本の小尖塔(g)・塔と四角錐の屋根と2連の丸アーチ(r)
function frontM(B,kind){const P=FW.M,hw=P.nw/2,ow=hw+P.aw,t=P.tw,g=kind!=='pyr';
 box(B,'stone_cut',P.nw,P.nh,P.wt,0,0,P.wt/2);gableZ(B,'stone_cut',hw,P.nh,P.rise,P.wt);
 [-1,1].forEach(s=>{box(B,'stone_cut',P.aw,P.ah,P.wt,s*(hw+P.aw/2),0,P.wt/2);plate(B,'stone_cut',[[s*hw,P.ah],[s*ow,P.ah],[s*hw,P.ah+P.lean]],[0,0,P.wt+.02],X,Y);
  winZ(B,GL,P.wt,1,s*(hw+P.aw/2),2,(g?pointed:roundA)(1.4,3.2))});
 box(B,'stone_cut',t,P.th,t,0,0,t/2);
 portalZ(B,t,0,3.4,5.4,2.4,g);winZ(B,GL,t,1,0,7.5,(g?pointed:roundA)(1.6,4.5));
 const by=P.th-6;[[0,1],[0,-1],[1,0],[-1,0]].forEach(([ax,az])=>[-1.2,1.2].forEach(o=>{const pts=(g?pointed:roundA)(1.2,3.6);
  if(az)winZ(B,DK,t/2+az*t/2,az,o,by,pts);else winX(B,DK,ax*t/2,ax,t/2+o,by,pts)}));
 [-1,1].forEach(a=>[-1,1].forEach(b=>box(B,'stone_rough',.6,P.th*(g?.8:1),.6,a*(t/2+.3),0,t/2+b*(t/2-.3)*(a===b?1:1))));
 if(kind==='spire'){ring(B,'slate',t/2/Math.cos(PI/8)+.15,0,P.th,P.th+P.sp,8,{cz:t/2,ph:PI/8});[-1,1].forEach(a=>[-1,1].forEach(b=>pinn(B,'stone_rough',a*(t/2-.4),P.th,t/2+b*(t/2-.4),.45,3)))}
 else if(kind==='pinn'){box(B,'stone_rough',t+.5,1.3,t+.5,0,P.th,t/2);[-1,1].forEach(a=>[-1,1].forEach(b=>{box(B,'stone_rough',.9,1,.9,a*(t/2-.2),P.th+1.3,t/2+b*(t/2-.2));pinn(B,'stone_rough',a*(t/2-.2),P.th+2.3,t/2+b*(t/2-.2),.6,3.2)}));
  plate(B,'slate',[[-t/2,-t/2],[t/2,-t/2],[t/2,t/2],[-t/2,t/2]],[0,P.th+1.31,t/2],X,Z)}
 else{box(B,'stone_rough',t+.3,.45,t+.3,0,P.th-.7,t/2);ring(B,'slate',t/2*Math.SQRT2+.3,0,P.th,P.th+7,4,{cz:t/2,ph:PI/4})}}
// 大: 2本の塔と尖り屋根(g)・2本の平らな頂の塔(g)・2本の四角錐の屋根の塔(r)。真ん中にバラ窓と3つの扉口
function frontL(B,kind){const P=FW.L,D=P.tdep,g=kind!=='rom',cw=2*(P.tx-P.tw/2);
 box(B,'stone_cut',cw,P.nh,D,0,0,D/2);roofZ(B,'slate',cw/2,P.nh,P.rise*(cw/2)/(P.nw/2),0,D);gableZ(B,'stone_cut',cw/2,P.nh,P.rise*(cw/2)/(P.nw/2),D);
 plate(B,'stone_rough',circ(g?4.3:3.1,20),[0,g?15:15.5,D+.02],X,Y);plate(B,'glass_rose',circ(g?3.7:2.6,20),[0,g?15:15.5,D+.04],X,Y);
 portalZ(B,D,0,5,9.6,3.4,g);
 box(B,'stone_rough',cw,.9,.45,0,g?10.2:10.8,D+.22);
 if(g){box(B,'stone_rough',cw,1,.6,0,P.nh-1,D+.3);for(let i=0;i<7;i++)winZ(B,DK,D+.6,1,-cw/2+cw*(i+.5)/7,P.nh-4.2,pointed(.8,3))}
 else for(let i=0;i<9;i++)winZ(B,DK,D,1,-cw/2+cw*(i+.5)/9,P.nh-3.6,roundA(.6,1.8));
 [-1,1].forEach(s=>{const x=s*P.tx,tw=P.tw;box(B,'stone_cut',tw,P.th,D,x,0,D/2);
  portalZ(B,D,x,3.6,7.2,2.4,g);
  winZ(B,GL,D,1,x,15,(g?pointed:roundA)(1.8,g?7:4));
  [[0,1],[s,0],[0,-1]].forEach(([ax,az])=>[-1.3,1.3].forEach(o=>{const pts=(g?pointed:roundA)(1.5,g?7:3.6),y=g?P.th-9:P.th-6;
   if(az)winZ(B,DK,D/2+az*D/2,az,x+o,y,pts);else winX(B,DK,x+ax*tw/2,ax,D/2+o,y,pts)}));
  [-1,1].forEach(b=>box(B,'stone_rough',.9,P.th*(g?.85:1),.9,x+s*(tw/2+.45),0,D/2+b*(D/2-.45)));
  if(kind==='spires'){ring(B,'slate',Math.hypot(tw,D)/2*.92,0,P.th,P.th+P.sp,8,{cx:x,cz:D/2,ph:PI/8});
   [-1,1].forEach(a=>[-1,1].forEach(b=>pinn(B,'stone_rough',x+a*(tw/2-.5),P.th,D/2+b*(D/2-.5),.6,4.5)))}
  else if(kind==='flat'){box(B,'stone_rough',tw+.6,1.6,D+.6,x,P.th,D/2);[-1,1].forEach(a=>[-1,1].forEach(b=>pinn(B,'stone_rough',x+a*(tw/2),P.th+1.6,D/2+b*(D/2),.45,2.2)));
   plate(B,'slate',[[-tw/2,-D/2],[tw/2,-D/2],[tw/2,D/2],[-tw/2,D/2]],[x,P.th+1.61,D/2],X,Z)}
  else{box(B,'stone_rough',tw+.4,.5,D+.4,x,P.th-.8,D/2);ring(B,'slate',Math.hypot(tw,D)/2+.3,0,P.th,P.th+9,4,{cx:x,cz:D/2,ph:Math.atan2(D,tw)})}})}
// ==================== 翼廊(大だけ。交差部と左右の腕) ====================
function transept(B,g){const P=FW.L,hx=P.trw/2,hd=P.trd/2;
 box(B,'stone_cut',P.trw,P.nh,P.trd,0,0,0);roofX(B,'slate',hd,P.nh,P.rise*hd/(P.nw/2),-hx,hx);
 [-1,1].forEach(s=>{plate(B,'stone_cut',[[-hd,0],[hd,0],[0,P.rise*hd/(P.nw/2)]],[s*hx,P.nh,0],Z,Y);
  portalX(B,s*hx,s,0,4,8,2.6,g);
  if(g){plate(B,'stone_rough',circ(3.5,20),[s*(hx+.02),14,0],Z,Y);plate(B,'glass_rose',circ(3,20),[s*(hx+.04),14,0],Z,Y)}
  else{[-2.4,2.4].forEach(o=>winX(B,GL,s*hx,s,o,9,roundA(1.6,4)));plate(B,'glass_rose',circ(1.6,16),[s*(hx+.04),17,0],Z,Y)}
  [-1,1].forEach(b=>box(B,'stone_rough',g?.9:1.2,P.nh*(g?.8:1),g?1:.5,s*(hx+(g?.45:.25)),0,b*(hd-.5)))})}
// ==================== 交差部の塔(大だけ。棟の上) ====================
function fleche(B){ring(B,'slate',1.5,1.5,0,4,8,{ph:PI/8});[0,1,2,3,4,5,6,7].forEach(i=>{const a=PI/8+PI/4*i;plate(B,DK,pointed(.6,2.4),[1.42*Math.cos(a),.8,1.42*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)});
 ring(B,'slate',1.75,0,4,14,8,{ph:PI/8})}
function lantern(B){ring(B,'stone_cut',4.6,4.6,0,13,8,{ph:PI/8});ring(B,'slate',5.1,0,12.6,17.5,8,{ph:PI/8});
 for(let i=0;i<8;i++){const a=PI/8+PI/4*i+PI/8,m=4.6*Math.cos(PI/8)+.05;[-.7,.7].forEach(o=>plate(B,DK,roundA(.9,2.2),[m*Math.cos(a)-o*Math.sin(a),8.6,m*Math.sin(a)+o*Math.cos(a)],[-Math.sin(a),0,Math.cos(a)],Y))}}

// ==================== 部品の登録 ====================
// 部品の申告(台帳の候補)は townbig_mono.js の CANDS。ここは形だけ
const ST={S:'礼拝堂',M:'教区の教会',L:'大聖堂'},STY={g:'ゴシック',r:'ロマネスク'};
const add=(id,name,role,fn)=>part(id,name,role,'街の大きな建物・信仰の系統(西)',fn);
for(const st of ['S','M','L'])for(const s of ['g','r']){
 add('fw_'+st+'_bay_'+s,ST[st]+'の身廊の一間('+STY[s]+'・長さ'+FW[st].bay+'m)',s==='g'?'尖った窓と控え壁'+(st==='L'?'・飛び梁':''):'丸い窓と付け柱・軒の小アーチ',B=>bay(B,st,s==='g'));
 add('fw_'+st+'_apse_'+s,ST[st]+'の後陣('+STY[s]+'・半径'+FW[st].ap+'m)','半分の多角形の奥の壁と円すいの屋根',B=>apse(B,st,s==='g'))}
add('fw_S_front_spire','礼拝堂の正面(塔と尖り屋根)','ゴシック: 正面の塔(5m角・17m)と石の尖り屋根(8m)',B=>frontS(B,'spire'));
add('fw_S_front_pyr','礼拝堂の正面(塔と四角錐の屋根)','ロマネスク: 正面の塔と低い四角錐の屋根',B=>frontS(B,'pyr'));
add('fw_S_front_bell','礼拝堂の正面(鐘の壁)','ロマネスク: 塔の無い切妻の正面と、棟の上の鐘の壁',B=>frontS(B,'bell'));
add('fw_M_front_spire','教区の教会の正面(塔と尖り屋根)','ゴシック: 7m角・27mの塔と13mの尖り屋根',B=>frontM(B,'spire'));
add('fw_M_front_pinn','教区の教会の正面(胸壁と4本の小尖塔)','ゴシック(英国の町の教会): 平らな頂と四隅の小尖塔',B=>frontM(B,'pinn'));
add('fw_M_front_pyr','教区の教会の正面(四角錐の屋根)','ロマネスク: 2連の丸アーチの鐘の窓と四角錐の屋根',B=>frontM(B,'pyr'));
add('fw_L_front_spires','大聖堂の正面(2本の塔と尖り屋根)','ゴシック: バラ窓・3つの扉口・王の回廊・38mの塔と17mの尖り屋根',B=>frontL(B,'spires'));
add('fw_L_front_flat','大聖堂の正面(平らな頂の2本の塔)','ゴシック: バラ窓・3つの扉口・頂を胸壁で閉じた塔',B=>frontL(B,'flat'));
add('fw_L_front_rom','大聖堂の正面(四角錐の屋根の2本の塔)','ロマネスク: 車輪窓・丸アーチの扉口・軒の小アーチ',B=>frontL(B,'rom'));
add('fw_L_transept_g','大聖堂の翼廊(ゴシック)','交差部と左右の腕(30×12m)・両端のバラ窓と扉口',B=>transept(B,true));
add('fw_L_transept_r','大聖堂の翼廊(ロマネスク)','交差部と左右の腕(30×12m)・両端の丸窓と扉口',B=>transept(B,false));
add('fw_L_fleche','大聖堂の交差部の小尖塔','ゴシック: 棟の上の細い八角の尖塔(14m)',fleche);
add('fw_L_lantern','大聖堂の交差部の八角塔','ロマネスク: 棟から立ち上がる八角の塔と屋根',lantern);
export const TOWNBIG_KIT1_IDS=Object.freeze(['S','M','L'].flatMap(st=>['g','r'].flatMap(s=>['fw_'+st+'_bay_'+s,'fw_'+st+'_apse_'+s])).concat(
 ['fw_S_front_spire','fw_S_front_pyr','fw_S_front_bell','fw_M_front_spire','fw_M_front_pinn','fw_M_front_pyr','fw_L_front_spires','fw_L_front_flat','fw_L_front_rom','fw_L_transept_g','fw_L_transept_r','fw_L_fleche','fw_L_lantern']));
