// 異世界の家を、手本にした実在の家の作り方(建築技術)で作り直す(12-12・第3弾5種)。
// fantasy_parts.js の同じ id の部品を入れ替える。寸法は概説から読んだ目安(私の見立てを含む・未確認)。原点=地面の真ん中、表=+Z、単位m。
// 第3弾: 水晶の家=イタリアの八角形の洗礼堂 / 獣の骨の家=ウクライナのマンモスの骨の住居(考古学の復元) / 逆さ舟の家=英国リンディスファーンの舟小屋 /
//         曲がった魔女の塔=欧州の塔の家と張り出す木骨の階 / かぼちゃの家=カメルーンのムスグムの土の家
import {KITDEF,DARK} from './house_lib.js';
import {add,qbox,rod,arch,circ,ringBlocks,K as K1} from './fantasy_tech.js';
const K={...K1,marbleW:0xf1efe8,marbleG:0x3f7a6a,cry:0x8fd3f0,cryD:0x5aa8d8,glow:0xd7f2ff,lead:0x6f7a80,
 bone:0xe8e0cc,boneD:0xcfc4a8,tusk:0xf3ead2,hide:0x9a7a55,hideD:0x7d6142,earthB:0x8a6a48,
 hull:0x3a2e26,hullL:0x4a3a2e,tarP:0x22201e,red:0x9c3a2a,shingle:0x5a5550,
 stoneT:0x8a8278,plasterT:0xe9e0cc,beam:0x3e2a1a,witch:0x3f3a5c,witchD:0x2f2b46,
 mudO:0xd9772b,mudD:0xb85e1c,mudL:0xe08a3e,stalk:0x5b6b2e};

// ==== 11) 水晶の家(手本: イタリアの八角形の洗礼堂=フィレンツェ・ピサなど) ====
// 平面は八角形(8は復活を表す数)・壁は白と緑の大理石の板を幾何学に貼る(色の違う石で枠と面を分ける)・各面に柱と半円アーチの浅い飾りのアーケード・
// 屋根は八角すいで、頂に明かり取りの塔(ランタン)・正面に戸の枠と三角の破風。
// 異世界らしさ=大理石の面の一部を光る水晶の板にして、ランタンの頂に水晶の柱を立てた。目安: 径 約12m を 約8m に縮めた・壁 約6m。
function baptistery(b){const R=3.6,Hw=5.2,n=8,ap=R*Math.cos(Math.PI/n),side=2*R*Math.sin(Math.PI/n);
 b.cyl(R+.6,R+.7,.4,8,0,.2,0,K.marbleW,Math.PI/8);b.cyl(R+.3,R+.35,.25,8,0,.52,0,K.marbleG,Math.PI/8);
 for(let i=0;i<n;i++){const t=2*Math.PI*i/n,c=[Math.sin(t)*ap,0,Math.cos(t)*ap],u=[Math.cos(t),0,-Math.sin(t)],nr=[Math.sin(t),0,Math.cos(t)];
  const P=(x,y,o=0)=>[c[0]+u[0]*x+nr[0]*o,y,c[2]+u[2]*x+nr[2]*o];
  // 面の地(白)と、緑の枠(角の柱・階の帯)
  qbox(b,P(0,.65+Hw/2),u.map(x=>x*side/2),[0,Hw/2,0],nr.map(x=>x*.2),K.marbleW);
  [-1,1].forEach(s=>qbox(b,P(s*(side/2-.12),.65+Hw/2,.06),u.map(x=>x*.14),[0,Hw/2,0],nr.map(x=>x*.2),K.marbleG));
  [.65+1.9,.65+Hw-.15].forEach(y=>qbox(b,P(0,y,.08),u.map(x=>x*side/2),[0,.1,0],nr.map(x=>x*.2),K.marbleG));
  // 下の段: 四角の枠を2つ(緑の線)・正面は戸
  if(i===0){qbox(b,P(0,.65+1.15,.22),u.map(x=>x*.65),[0,1.15,0],nr.map(x=>x*.04),K.woodD);qbox(b,P(0,.65+2.6,.24),u.map(x=>x*.95),[0,.12,0],nr.map(x=>x*.06),K.marbleG);
   b.poly([P(-1.0,.65+2.7,.3),P(1.0,.65+2.7,.3),P(0,.65+3.4,.3)],K.marbleW);[-1,1].forEach(s=>qbox(b,P(s*.8,.65+1.3,.28),u.map(x=>x*.09),[0,1.3,0],nr.map(x=>x*.09),K.marbleW))}
  else[-1,1].forEach(s=>{const x=s*side/4;[[x,.65+.95,side/4-.22,.6],[x,.65+.95,side/4-.42,.4]].forEach(([xx,y,hw,hh],j)=>{qbox(b,P(xx,y+hh,.21+j*.01),u.map(q=>q*hw),[0,.04,0],nr.map(q=>q*.02),K.marbleG);qbox(b,P(xx,y-hh,.21+j*.01),u.map(q=>q*hw),[0,.04,0],nr.map(q=>q*.02),K.marbleG);[-1,1].forEach(r=>qbox(b,P(xx+r*hw,y,.21+j*.01),u.map(q=>q*.04),[0,hh,0],nr.map(q=>q*.02),K.marbleG))})});
  // 上の段: 柱と半円アーチの浅いアーケード3つ(中は水晶の板)
  for(let j=0;j<3;j++){const x=-side/3+j*side/3,yb=.65+2.2,w=side/3-.25,h=2.0;
   [-1,1].forEach(s=>qbox(b,P(x+s*w/2,yb+h/2-.2,.24),u.map(q=>q*.07),[0,h/2-.2,0],nr.map(q=>q*.07),K.marbleW));
   for(let k=0;k<6;k++){const a0=Math.PI*k/6,a1=Math.PI*(k+1)/6,p0=P(x+w/2*Math.cos(a0),yb+h-.4+w/2*Math.sin(a0),.24),p1=P(x+w/2*Math.cos(a1),yb+h-.4+w/2*Math.sin(a1),.24);rod(b,p0,p1,.1,.1,K.marbleG,nr)}
   qbox(b,P(x,yb+h/2-.15,.22),u.map(q=>q*(w/2-.06)),[0,h/2-.2,0],nr.map(q=>q*.03),(i+j)%2?K.cry:K.cryD)}}
 // 屋根: 八角すい(鉛ぶき・八本の稜に白い石の線)と明かり取りの塔・頂の水晶
 const yR=.65+Hw,rise=2.6;for(let i=0;i<n;i++){const t0=2*Math.PI*(i-.5)/n,t1=2*Math.PI*(i+.5)/n,rr=R+.35;b.poly([[Math.sin(t0)*rr,yR,Math.cos(t0)*rr],[Math.sin(t1)*rr,yR,Math.cos(t1)*rr],[0,yR+rise,0]],i%2?K.lead:0x7d878c);
  rod(b,[Math.sin(t0)*rr,yR,Math.cos(t0)*rr],[0,yR+rise,0],.14,.08,K.marbleW)}
 b.cyl(R+.4,R+.4,.25,8,0,yR,0,K.marbleW,Math.PI/8);
 b.cyl(.9,.9,1.3,8,0,yR+rise+.4,0,K.marbleW,Math.PI/8);for(let i=0;i<8;i++){const t=2*Math.PI*(i+.5)/8;b.box(.3,.9,.06,Math.sin(t)*.88,yR+rise+.45,Math.cos(t)*.88,K.cry,0,t,0)}
 b.cyl(.2,1.05,.6,8,0,yR+rise+1.35,0,K.lead,Math.PI/8);
 [[0,1.6,.28],[.25,1.1,.16],[-.22,1.0,.15],[.05,.9,.14]].forEach(([o,h,r],i)=>{b.cyl(.02,r,h*.35,6,o,yR+rise+1.7+h*.65+h*.175,i%2?o:-o,K.glow);b.cyl(r,r,h*.65,6,o,yR+rise+1.7+h*.325,i%2?o:-o,i?K.cry:K.glow)})}

// ==== 12) 獣の骨の家(手本: ウクライナ・メジリチなどのマンモスの骨の住居=考古学の復元) ====
// 土台は丸く並べた大きな頭の骨と、下あごの骨を逆さにして矢筈模様に積み重ねた壁・その上に長い骨(脚の骨)を立てて骨組み・
// 屋根は皮を張り、土や芝で押さえたと考えられている・入口は2本の牙を向かい合わせてアーチにする。目安: 径 約5〜6m。
// ※出土した骨の並びからの復元で、上の部分(皮の屋根)は推定。
function mammoth(b){const R=3.0,Hb=1.1;
 // 頭の骨を輪に並べる(低い台)
 for(let i=0;i<12;i++){const t=2*Math.PI*(i+.5)/12;if(Math.abs(Math.atan2(Math.cos(t),Math.sin(t)))<.35)continue;const x=Math.cos(t)*(R+.25),z=Math.sin(t)*(R+.25);
  b.box(.9,.6,.8,x,.3,z,K.boneD,0,-t,0);b.box(.25,.25,.06,x+Math.cos(t)*.42,.38,z+Math.sin(t)*.42,DARK,0,-t+Math.PI/2,0)}
 // 下あごの骨を、向きを交互に逆さにして積む(矢筈)
 for(let k=0;k<4;k++){const y=.6+k*.26,n=22;for(let i=0;i<n;i++){const t=2*Math.PI*(i+.5+(k%2)*.5)/n;if(Math.abs(Math.atan2(Math.cos(t),Math.sin(t)))<.3)continue;
  const rad=[Math.cos(t),0,Math.sin(t)],tg=[-Math.sin(t),0,Math.cos(t)],a=(i+k)%2?.5:-.5;const ax=[tg[0]*Math.cos(a),Math.sin(a),tg[2]*Math.cos(a)],ay=[-tg[0]*Math.sin(a),Math.cos(a),-tg[2]*Math.sin(a)];
  qbox(b,[rad[0]*R,y+.13,rad[2]*R],ax.map(x=>x*.42),ay.map(x=>x*.1),rad.map(x=>x*.22),(i+k)%3?K.bone:K.boneD)}}
 // 長い骨の骨組み(壁から頂へ)と、皮の屋根(つぎはぎの面)・押さえの骨
 const yT=Hb+.6+2.6;for(let i=0;i<10;i++){const t=2*Math.PI*i/10+.3;rod(b,[Math.cos(t)*(R-.1),Hb+.5,Math.sin(t)*(R-.1)],[Math.cos(t)*.35,yT,Math.sin(t)*.35],.16,.16,K.bone)}
 const rows=4,seg=10;for(let k=0;k<rows;k++){const f0=k/rows,f1=(k+1)/rows;const r0=(R+.15)*(1-f0*.9),r1=(R+.15)*(1-f1*.9),y0=Hb+.55+(yT-Hb-.55)*Math.sin(f0*Math.PI/2),y1=Hb+.55+(yT-Hb-.55)*Math.sin(f1*Math.PI/2);
  for(let i=0;i<seg;i++){const t0=2*Math.PI*i/seg+k*.2,t1=2*Math.PI*(i+1)/seg+k*.2;if(k===0&&Math.abs(Math.atan2(Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)))<.4)continue;
   b.poly([[Math.cos(t0)*r0,y0,Math.sin(t0)*r0],[Math.cos(t1)*r0,y0,Math.sin(t1)*r0],[Math.cos(t1)*r1,y1,Math.sin(t1)*r1],[Math.cos(t0)*r1,y1,Math.sin(t0)*r1]],(i+k)%3?K.hide:K.hideD)}}
 for(let i=0;i<6;i++){const t=2*Math.PI*i/6;rod(b,[Math.cos(t)*(R+.2),Hb+.7,Math.sin(t)*(R+.2)],[Math.cos(t)*1.0,yT-.5,Math.sin(t)*1.0],.12,.12,K.boneD)}
 b.cyl(.5,.7,.35,8,0,yT,0,K.hideD);
 // 入口: 2本の牙を向かい合わせたアーチ・低い前室
 const z=R+.6;[-1,1].forEach(s=>{let p=[s*.95,0,z];for(let k=0;k<8;k++){const a=Math.PI/2*(k+1)/8,q=[s*(.95-.95*(1-Math.cos(a))+.1*Math.sin(a)),2.3*Math.sin(a),z+.25*Math.sin(a)];rod(b,p,q,.2-.012*k,.2-.012*k,K.tusk);p=q}});
 b.poly([[-1.0,0,z],[1.0,0,z],[1.0,1.0,R],[-1.0,1.0,R]],K.hideD);b.box(1.4,1.5,.08,0,.75,R-.05,DARK)}

// ==== 13) 逆さ舟の家(手本: 英国ノーサンバランドのリンディスファーンの舟小屋=古い漁船を逆さにした小屋) ====
// 使い終えた木造の漁船を逆さにして、低い石の壁や地面の上に据える・船体の板は重ね張り(鎧張り)で、竜骨が棟になる・
// 隙間はタールで塗りふさぐ(黒い)・船尾の側を切って板で妻をつくり、戸を開ける・煙突の管。目安: 長さ 約9m・幅 約3.5m。
function upturned(b){const L=9.2,W=3.6,Hs=.55,Hh=2.4;
 b.box(W+.3,Hs,L-.6,0,Hs/2,0,K.stone);
 // 船体の断面(長さ方向に幅が変わる)・鎧張りの板を船べりから竜骨へ重ねる
 const nz=12,np=7;const half=z=>W/2*Math.pow(Math.max(0,1-Math.pow(Math.abs(z)/(L/2),2.2)),.5)+.05,hgt=z=>Hh*(1-.25*Math.pow(Math.abs(z)/(L/2),2));
 for(let i=0;i<nz;i++){const z0=-L/2+i*L/nz,z1=z0+L/nz;for(let k=0;k<np;k++){const a0=Math.PI/2*k/np,a1=Math.PI/2*(k+1.15)/np;
  [-1,1].forEach(s=>{const pt=(z,a)=>[s*half(z)*Math.cos(a),Hs+hgt(z)*Math.sin(a),z];b.poly([pt(z0,a0),pt(z1,a0),pt(z1,Math.min(Math.PI/2,a1)),pt(z0,Math.min(Math.PI/2,a1))],k%2?K.hull:K.hullL);
   const e0=pt(z0,a0),e1=pt(z1,a0);rod(b,add(e0,[s*.03,-.02,0]),add(e1,[s*.03,-.02,0]),.04,.04,K.tarP)})}}
 // 竜骨(棟)と、舳先と船尾の材
 const kp=[];for(let i=0;i<=nz;i++){const z=-L/2+i*L/nz;kp.push([0,Hs+hgt(z)+.08,z])}for(let i=0;i<nz;i++)rod(b,kp[i],kp[i+1],.22,.18,K.tarP);
 rod(b,[0,Hs,L/2+.05],[0,Hs+hgt(L/2)+.5,L/2+.25],.2,.2,K.tarP);
 // 切った側の妻: 板張り(赤)・戸と小窓・煙突の管
 const zs=-L/2+.55,hw=half(zs);b.poly([[-hw,Hs,zs],[hw,Hs,zs],[hw*.7,Hs+hgt(zs)*.7,zs],[0,Hs+hgt(zs),zs],[-hw*.7,Hs+hgt(zs)*.7,zs]],K.red);
 for(let i=0;i<7;i++){const x=-hw+.25+i*(2*hw-.5)/6;b.box(.04,hgt(zs)*(1-Math.abs(x)/hw*.6)-.1,.04,x,Hs+(hgt(zs)*(1-Math.abs(x)/hw*.6))/2,zs-.03,K.tarP)}
 b.box(.85,1.6,.06,.4,Hs+.8,zs-.05,K.woodD);b.box(.4,.35,.06,-.8,Hs+1.2,zs-.05,K.glass);b.box(1.2,.1,.4,.4,.05,zs-.4,K.stone);
 b.cyl(.09,.09,1.4,6,1.0,Hs+Hh,-1.5,K.tarP);b.cyl(.15,.12,.2,6,1.0,Hs+Hh+.75,-1.5,K.tarP)}

// ==== 14) 曲がった魔女の塔(手本: 欧州の塔の家と、階ごとに張り出す木骨の階=ジェティ) ====
// 1階は厚い石の壁・2階から上は木の骨組み: 床の梁を下の壁より外へ突き出し、その上に上の階の壁を立てる(張り出し)・張り出しの下に曲がった持ち送りの方杖・
// 柱を密に並べ(クロース・スタディング)、間をしっくいで埋める・角には斜めに出す竜の梁・急な円錐の屋根。
// 異世界らしさ=階ごとに少しずつ回して横へずらし、ねじれて傾く塔にした。目安: 1階の幅 約4m・階高 約2.6m。
function jettyTower(b){
 // 1階: 石の壁(石を互い違いに積む)・アーチの戸
 const W0=3.6,H0=2.8;for(let k=0;k<7;k++){const y=k*.4;[0,1,2,3].forEach(f=>{const t=f*Math.PI/2,u=[Math.cos(t),0,-Math.sin(t)],nr=[Math.sin(t),0,Math.cos(t)];let x=-W0/2,i=0;while(x<W0/2-.01){const w=Math.min(W0/2-x,(i+k+f)%2?.75:.5);
  qbox(b,[nr[0]*W0/2+u[0]*(x+w/2),y+.2,nr[2]*W0/2+u[2]*(x+w/2)],u.map(q=>q*(w/2-.02)),[0,.19,0],nr.map(q=>q*.12),(i+k)%3?K.stoneT:K.stoneD);x+=w;i++}})}
 b.box(W0-.1,H0,W0-.1,0,H0/2,0,K.stoneD);arch(b,0,0,1.0,2.0,W0/2+.1,K.woodD);
 // 張り出す木骨の階を4つ。階ごとに回して、ずらす
 let x=0,z=0,y=H0,a=0,w=W0;const floors=4,Hf=2.5;
 for(let f=0;f<floors;f++){const jt=.35,w1=w+jt*.6-f*.25;a+=.22;x+=.32*Math.cos(f*1.1);z+=.2*Math.sin(f*1.7+.5);
  const ca=Math.cos(a),sa=Math.sin(a),R=(px,pz)=>[x+px*ca+pz*sa,pz*ca-px*sa+z];
  // 床の梁の端(下の壁から突き出す)と、張り出しの下の方杖
  for(let s=0;s<4;s++){const t=s*Math.PI/2;for(let i=0;i<6;i++){const o=-w1/2+.2+i*(w1-.4)/5;const p=[Math.sin(t)*(w1/2+.05)+Math.cos(t)*o,Math.cos(t)*(w1/2+.05)-Math.sin(t)*o],[px,pz]=R(...p);b.box(.16,.18,.16,px,y+.09,pz,K.beam,0,a,0)}
   const [bx,bz]=R(Math.sin(t)*(w1/2-.1),Math.cos(t)*(w1/2-.1)),[cx,cz]=R(Math.sin(t)*(w/2-.4),Math.cos(t)*(w/2-.4));rod(b,[cx,y-1.0,cz],[bx,y,bz],.14,.14,K.beam)}
  // 壁(しっくいの地)・密な柱・上下の横材・窓
  b.box(w1,Hf,w1,x,y+.18+Hf/2,z,K.plasterT,0,a,0);
  for(let s=0;s<4;s++){const t=s*Math.PI/2,n=Math.round(w1/.4);for(let i=0;i<=n;i++){const o=-w1/2+i*w1/n,[px,pz]=R(Math.sin(t)*(w1/2+.02)+Math.cos(t)*o,Math.cos(t)*(w1/2+.02)-Math.sin(t)*o);if(s===0&&f%2===0&&Math.abs(o)<.45)continue;b.box(.12,Hf,.06,px,y+.18+Hf/2,pz,K.beam,0,a+t,0)}
   [.0,Hf].forEach(dy=>{const [px,pz]=R(Math.sin(t)*(w1/2+.04),Math.cos(t)*(w1/2+.04));b.box(w1+.1,.16,.08,px,y+.18+dy,pz,K.beam,0,a+t,0)});
   if((s+f)%2===0){const [px,pz]=R(Math.sin(t)*(w1/2+.06),Math.cos(t)*(w1/2+.06));b.box(.75,.85,.06,px,y+.18+Hf*.58,pz,K.glass,0,a+t,0);b.box(.85,.08,.08,px,y+.18+Hf*.58-.47,pz,K.beam,0,a+t,0)}}
  // 角の竜の梁(斜めに突き出す)
  for(let s=0;s<4;s++){const t=Math.PI/4+s*Math.PI/2,[px,pz]=R(Math.sin(t)*w1*.72,Math.cos(t)*w1*.72);b.box(.2,.2,.7,px,y+.09,pz,K.beam,0,a+t,0)}
  y+=Hf+.18;w=w1}
 // 急な円錐の屋根(とんがり帽子)・軒の帯・頂の飾り
 const rows=6,Rr=w*.8,Hc=5.2;for(let k=0;k<rows;k++){const f0=k/rows,f1=(k+1.2)/rows;b.cyl(Math.max(.05,Rr*(1-f1)),Rr*(1-f0)+.1,Hc/rows*1.2,16,x+Math.sin(k*.7)*.12*k/rows,y+Hc*(f0+Math.min(1,f1))/2,z,k%2?K.witch:K.witchD)}
 b.cyl(Rr+.15,Rr+.15,.2,16,x,y+.05,z,K.beam);b.cyl(.04,.06,.9,6,x+.1,y+Hc+.4,z,K.gold);b.cyl(.15,.15,.15,8,x+.1,y+Hc+.9,z,K.gold)}

// ==== 15) かぼちゃの家(手本: カメルーン北部のムスグムの土の家) ====
// 型枠も足場も使わず、粘土に草を混ぜた土を手で少しずつ積み上げる・形は砲弾のような尖ったドーム(重さが流れやすく、細くても崩れない)・
// 外の面に逆さのV字や縦の畝を盛り上げる(雨の流れを導き、積む時と直す時の足がかり)・頂に小さな穴(煙と熱を逃がす)・鍵穴の形の入口。
// 異世界らしさ=土をかぼちゃ色に塗り、縦の畝を太くしてかぼちゃの筋にし、頂の穴に茎の蓋をつけた。目安: 高さ 約6〜9m・径 約5m。
function musgum(b){
 const dome=(cx,cz,R,H,ribs,col,colD)=>{const prof=f=>Math.pow(Math.max(0,1-Math.pow(f,1.7)),.75),rows=10;
  for(let k=0;k<rows;k++){const f0=k/rows,f1=(k+1)/rows;b.cyl(R*prof(f1)+.01,R*prof(f0)+.01,H/rows,ribs*2,cx,H*(f0+f1)/2,cz,k%2?col:colD)}
  // 縦の畝(太いかぼちゃの筋)と、逆さのV字の段(足がかり)
  for(let i=0;i<ribs;i++){const t=2*Math.PI*i/ribs;for(let k=0;k<rows-1;k++){const f0=k/rows,f1=(k+1)/rows;rod(b,[cx+Math.cos(t)*R*prof(f0),H*f0,cz+Math.sin(t)*R*prof(f0)],[cx+Math.cos(t)*R*prof(f1),H*f1,cz+Math.sin(t)*R*prof(f1)],.24,.18,colD,[Math.cos(t),0,Math.sin(t)])}}
  for(let i=0;i<ribs;i++){const t=2*Math.PI*(i+.5)/ribs;for(let k=1;k<rows-2;k+=2){if((i+k)%4>1)continue;const f=k/rows,r=R*prof(f)+.05,y=H*f;[-1,1].forEach(s=>{const t2=t+s*.12;rod(b,[cx+Math.cos(t)*r,y+.3,cz+Math.sin(t)*r],[cx+Math.cos(t2)*(R*prof(f-.03)+.05),y,cz+Math.sin(t2)*(R*prof(f-.03)+.05)],.07,.08,K.mudL)})}}
  b.cyl(.35,.5,.3,8,cx,H-.05,cz,colD);b.cyl(.12,.18,.9,6,cx+.05,H+.5,cz,K.stalk);rod(b,[cx+.05,H+.9,cz],[cx+.55,H+1.1,cz+.2],.1,.1,K.stalk)};
 dome(0,0,2.6,7.0,10,K.mudO,K.mudD);dome(3.6,-1.4,1.7,4.6,8,K.mudO,K.mudD);dome(-3.4,-1.2,1.8,5.0,8,K.mudD,K.mudO);
 // 家どうしをつなぐ低い土の塀・鍵穴の形の入口
 b.box(1.6,1.4,.4,1.9,.7,-1.0,K.mudD);b.box(1.6,1.4,.4,-1.9,.7,-.9,K.mudD);
 const z=2.75;circ(b,0,1.55,.42,z-.1,DARK,12,.08);b.shape([[-.5,0],[.5,0],[.22,1.4],[-.22,1.4]],.08,DARK,0,0,z-.02);b.box(1.2,.12,.5,0,.06,z+.1,K.mudD)}

const NEW={f_crystal:['水晶の家','魔法の町(手本=イタリアの八角形の洗礼堂: 八角形の平面・白と緑の大理石の板の幾何学・柱と半円アーチの飾り・八角すいの屋根と明かり取りの塔。アーチの中と頂を光る水晶に)',baptistery,{w:9,d:9,h:12}],
 f_bone:['獣の骨の家','荒れ地の村(手本=マンモスの骨の住居の復元: 頭の骨の輪・下あごの骨を矢筈に積む壁・長い骨の骨組み・皮の屋根・2本の牙のアーチの入口。上の部分は推定)',mammoth,{w:8,d:9,h:5}],
 f_boat:['逆さ舟の家','海辺の村(手本=リンディスファーンの舟小屋: 古い漁船を逆さに据える・鎧張りの板とタール・竜骨が棟・切った船尾に板張りの妻と戸・煙突の管)',upturned,{w:5,d:10,h:3.8}],
 f_crooked:['曲がった魔女の塔','魔法の町のはずれ(手本=欧州の塔の家と張り出す木骨の階: 石の1階・梁を突き出す張り出しと方杖・密な柱としっくい・角の竜の梁・急な円錐の屋根。階ごとにねじれて傾く)',jettyTower,{w:6,d:6,h:19}],
 f_pumpkin:['かぼちゃの家','収穫の村(手本=カメルーンのムスグムの土の家: 型枠なしで手で積む砲弾形のドーム・逆さV字と縦の畝(足がかり)・頂の穴・鍵穴の入口。かぼちゃ色と太い筋と茎の蓋)',musgum,{w:10,d:8,h:9}]};
export const TECH3={};
for(const id in NEW){const [name,role,fn,size]=NEW[id];const row=[id,name,role,(b)=>fn(b),'fant'];const i=KITDEF.findIndex(k=>k[0]===id);if(i>=0)KITDEF[i]=row;else KITDEF.push(row);TECH3[id]=size}
export const OLD3={f_crystal:baptistery,f_bone:mammoth,f_boat:upturned,f_crooked:jettyTower,f_pumpkin:musgum};// 前の丸ごとの版(12-13 部品化の第3回で fantasy_kit3.js に置き換え。消さずに辞書として残す)
