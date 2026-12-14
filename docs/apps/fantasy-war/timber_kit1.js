// 欧州の木骨と漆喰の家の「部品キット」第1便(12-14・項目 m-gamehouse)。
// ゲームの家の作り方の研究(game_house_study.html)で見つけた、いまのキットに足りない部品(入り隅の柱・L字の谷と出隅の屋根・
// 半マスの壁・坂の土台・張り出しの横の継ぎ足し)を含む、格子に乗る基本キット20点と、それを決まりで組んだ見本の家3軒。
// 12-14 ユーザー「MUSEではなくても君ができるなら進めてよ」で、MUSE 宛の依頼文(game_house_study.html 6章)の中身を私が作った。
// 既存の部品は変えない(fantasy_kit1.js の part()・addHouse() で足すだけ)。前からある格子の部品(house_lib.js の KITDEF)とは id が別(mu_)。
// 手本: イングランドとドイツの木骨の町家(1400〜1650年頃。建築技法DB a6・a40 ほかの木骨の項)。寸法は私の見立て(仮)。
// 約束: 単位m・+Y が上・表(外)は +Z・格子1マス2m・階高2.6m・土台0.4m・壁の厚さ0.25m(壁の厚みの真ん中が格子の線)。
// 壁の部品の原点=壁の厚みの真ん中・下の端の真ん中(y=0 はその階の床)。屋根の部品の原点=壁の上の端の高さ・家の奥行きの真ん中。
// 材料は共通の表(parts_common.js)のキーだけで塗る。外から近くで見る前提で、外の面だけを作る(内側の面・隠れる底は作らない)。
import {GRID} from './parts_common.js';
import {box,obox,rod,X,Y,part,addHouse} from './fantasy_kit1.js';
const C=GRID.cell,FL=GRID.floor,PL=GRID.plinth,T=.25,t=T/2,PI=Math.PI;
const M='英国とドイツの木骨の町家';
const TF=t+.02;// 木骨の表の面(漆喰より0.02m外)
// 片面の四角(z=一定の面。+Z を向く)。a=[x0,y0]・b=[x1,y1]
const fq=(B,k,a,b,z)=>{const ref=[(a[0]+b[0])/2,(a[1]+b[1])/2,z-1];B.push(k,[a[0],a[1],z],[b[0],a[1],z],[b[0],b[1],z],ref);B.push(k,[a[0],a[1],z],[b[0],b[1],z],[a[0],b[1],z],ref)};
// 4点の片面(ref の反対を向く)
const q4=(B,k,a,b,c,d,ref)=>{B.push(k,a,b,c,ref);B.push(k,a,c,d,ref)};
// 木骨の帯(z=TF の面に貼る板。少し外へ出る)
const tb=(B,a,b,k='timber')=>fq(B,k,a,b,TF);
// 開口のふち(奥行き z0→z1 の内側の面)。開口 [x0,x1]×[y0,y1]、bottom=false で下のふちを作らない(戸)
function reveal(B,k,x0,x1,y0,y1,z0,z1,bottom=true){const cx=(x0+x1)/2,cy=(y0+y1)/2,cz=(z0+z1)/2,
  f=(P,ref)=>{B.push(k,P[0],P[1],P[2],ref);B.push(k,P[0],P[2],P[3],ref)};
 f([[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[x0-1,cy,cz]);f([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],[x1+1,cy,cz]);
 f([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],[cx,y1+1,cz]);
 if(bottom)f([[x0,y0,z0],[x0,y0,z1],[x1,y0,z1],[x1,y0,z0]],[cx,y0-1,cz])}
// 壁の骨組みの共通: 下の梁(土台梁)・上の梁(桁)・両端の柱の半分。skipSill=[x0,x1] は土台梁を切る所(戸)
function frame(B,hw,skip){const s=.18,hp=.1;
 if(skip){tb(B,[-hw,0],[skip[0],s]);tb(B,[skip[1],0],[hw,s])}else tb(B,[-hw,0],[hw,s]);
 tb(B,[-hw,FL-s],[hw,FL]);tb(B,[-hw,s],[-hw+hp,FL-s]);tb(B,[hw-hp,s],[hw,FL-s])}

// ==================== 壁(1階分・高さ2.6m) ====================
part('mu_wall','壁(窓なし・1マス)','家の外の壁の1マス。漆喰の面に、土台梁・桁・柱の半分・真ん中の間柱・中の貫・下の小間の筋かい',M,B=>{
 fq(B,'plaster',[-1,0],[1,FL],t);frame(B,1);
 tb(B,[-.06,.18],[.06,FL-.18]);tb(B,[-.9,1.22],[.9,1.36]);// 真ん中の間柱と中の貫(12-14 写真と比べて: 2m×2.2mの小間は大きすぎる)
 const a=[-.12,.18],b=[-.9,1.22],w=.08,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l*w,ny=dx/l*w;// 筋かい(下の左の小間・約53度)
 q4(B,'timber',[a[0]-nx,a[1]-ny,TF],[b[0]-nx,b[1]-ny,TF],[b[0]+nx,b[1]+ny,TF],[a[0]+nx,a[1]+ny,TF],[0,FL/2,-1])});
part('mu_wall_win','壁+窓(1マス)','窓 幅0.8m・高さ1.0m・下の端は床から0.9m。窓枠・ガラス(壁の面より0.08m奥)・十字の桟',M,B=>{
 const x0=-.4,x1=.4,y0=.9,y1=1.9,zg=t-.08;
 fq(B,'plaster',[-1,0],[x0,FL],t);fq(B,'plaster',[x1,0],[1,FL],t);fq(B,'plaster',[x0,0],[x1,y0],t);fq(B,'plaster',[x0,y1],[x1,FL],t);
 reveal(B,'plaster|0.85',x0,x1,y0,y1,t,zg);
 fq(B,'glass',[x0,y0],[x1,y1],zg);fq(B,'timber',[-.025,y0],[.025,y1],zg+.01);fq(B,'timber',[x0,1.45],[x1,1.5],zg+.01);
 frame(B,1);tb(B,[-1+.1,y0-.1],[1-.1,y0]);tb(B,[x0-.1,y0],[x0,y1]);tb(B,[x1,y0],[x1+.1,y1]);tb(B,[x0-.1,y1],[x1+.1,y1+.1])});
part('mu_wall_door','壁+戸(1マス)','戸 幅1.0m・高さ2.0m(戸の板は壁の面より0.05m奥)・戸の柱と鴨居',M,B=>{
 const x0=-.5,x1=.5,y1=2.0,zd=t-.05;
 fq(B,'plaster',[-1,0],[x0,FL],t);fq(B,'plaster',[x1,0],[1,FL],t);fq(B,'plaster',[x0,y1],[x1,FL],t);
 reveal(B,'plaster|0.85',x0,x1,0,y1,t,zd,false);
 fq(B,'door_wood',[x0,0],[x1,y1],zd);fq(B,'timber',[x0,1.0],[x1,1.08],zd+.01);
 frame(B,1,[x0-.1,x1+.1]);tb(B,[x0-.1,0],[x0,y1]);tb(B,[x1,0],[x1+.1,y1]);tb(B,[x0-.1,y1],[x1+.1,y1+.15])});
part('mu_wall_half','半マスの壁(幅1m)','家の長さが半端な所と、つなぎに使う(1m)',M,B=>{fq(B,'plaster',[-.5,0],[.5,FL],t);frame(B,.5);tb(B,[-.05,.18],[.05,FL-.18]);tb(B,[-.4,1.22],[.4,1.36])});
// ==================== 角の柱・張り出し・土台 ====================
// 出隅: 格子の点に立つ柱(0.29m角)。下に土台の角の石も持つ(y=-0.4〜0)。原点=格子の点・その階の床
part('mu_post_out','出隅の柱','家の外の角。2枚の壁の端をふさぐ。1階の柱は土台の角の石も持つ',M,B=>{const h=TF;
 box(B,'timber',2*h,FL,2*h,0,0,0,0,'bt')});
part('mu_post_out0','出隅の柱(1階・土台の角つき)','1階の外の角。土台の角の石(0.35m角)をつける',M,B=>{const h=TF;
 box(B,'timber',2*h,FL,2*h,0,0,0,0,'bt');box(B,'rubble|0.9',.4,PL,.4,0,-PL,0,0,'b')});
// 入り隅: L字の家の内の角。2枚の壁の外の面が出会う所(+X・+Z の側)に細い柱を立てる
part('mu_post_in','入り隅の柱','L字の家の内の角。2枚の壁の外の面の出会いを覆う',M,B=>{box(B,'timber',.2,FL,.2,t+.06,0,t+.06,0,'btknx')});
// 張り出しの帯(ジェッティ): 下の階の桁の上で、上の階を表へ0.4m出す。帯(胴差し)・下の板・根太の端4本
const JET=.4;
part('mu_jetty','張り出しの帯(1マス)','上の階を表へ0.4m出す床の帯。胴差しと下の板、根太の端4本',M,B=>{
 box(B,'timber',2,.22,JET+.04,0,-.22,t+JET/2-.0,0,'k');// 胴差し(上の階の壁の下・前へ出る)
 q4(B,'plank|0.8',[-1,-.22,t],[1,-.22,t],[1,-.22,t+JET],[-1,-.22,t+JET],[0,0,t+JET/2]);// 下から見える板
 for(let i=0;i<4;i++)box(B,'timber|0.85',.15,.15,JET+.02,-.75+i*.5,-.37,t+JET/2,0,'kt')});// 根太の端(0.15m角・0.5m間隔)
part('mu_jetty_bracket','張り出しの角の腕木','張り出しの角の下で、下の階の柱から胴差しを支える斜めの材(写真の英国の家にある)',M,B=>rod(B,'timber',[0,-1.0,t],[0,-.3,t+JET-.06],.16,.14,''));
part('mu_jetty_side','張り出しの横の継ぎ足し','2階を0.4m前へ出した時、横の壁の前の端の隙間をふさぐ(幅0.4m)',M,B=>{
 fq(B,'plaster',[-JET/2,0],[JET/2,FL],t);tb(B,[-JET/2,0],[JET/2,.18]);tb(B,[-JET/2,FL-.18],[JET/2,FL])});
part('mu_plinth','土台の石(1マス)','壁の下の荒石の基礎(高さ0.4m・厚さ0.35m)。上の0.05mの棚',M,B=>{
 fq(B,'rubble',[-1,0],[1,PL],.175);q4(B,'rubble|0.85',[-1,PL,.175],[-1,PL,t],[1,PL,t],[1,PL,.175],[0,-1,.15])});
for(const [n,h] of[['2',.8],['3',1.2]])part('mu_plinth_s'+n,'坂の土台(1マス・高さ'+h+'m)','坂の町で家の下を埋める段の石。0.4mずつの段(下は地面に埋める)',M,B=>{
 fq(B,'rubble',[-1,-(h-PL)],[1,PL],.175);q4(B,'rubble|0.85',[-1,PL,.175],[-1,PL,t],[1,PL,t],[1,PL,.175],[0,-1,.15]);
 for(let y=-(h-PL);y<0;y+=PL)fq(B,'rubble|0.8',[-1,y],[1,y+.06],.2)});
// ==================== 屋根(勾配45度・茅・軒の出0.4m・けらばの出0.3m) ====================
// 屋根の高さ: 壁の外の面(奥行きの真ん中から D/2+t)で下の面が0、内へ1対1で上がる。茅の厚さ0.3m(上の面は0.42上)
// 12-14 本物の写真(英国の茅葺きの木骨の家)と比べて直した: 茅の屋根は45度では緩い(写真は50度ほど)ので勾配を50度(高さ/長さ=1.2)に、
// 茅の厚さを0.35m(縦に0.55m)に。茅の屋根には破風板を付けない(けらばは茅を丸めて納める)。
const K=1.2,EAV=.4,VG=.3,TH=.55,DE=K*EAV;// DE=軒先の下がり
const ridgeUp=D=>K*(D/2+t);// 棟の下の面の高さ(壁の上の端から)
// 奥行き D の家の屋根の1マス(棟は X 向き)。zc=屋根の真ん中のずれ(張り出しの家)
function roofCell(B,D,w=2,k='thatch'){const R=ridgeUp(D),E=D/2+t+EAV,x0=-w/2,x1=w/2;
 for(const s of[1,-1]){const ref=[0,-5,0];
  q4(B,k,[x0,R+TH,0],[x1,R+TH,0],[x1,TH-DE,s*E],[x0,TH-DE,s*E],[0,-5,0]);// 上の面
  q4(B,k+'|0.75',[x0,R,0],[x0,-DE,s*E],[x1,-DE,s*E],[x1,R,0],[0,R+5,0]);// 下の面(軒下)
  q4(B,k+'|0.85',[x0,-DE,s*E],[x0,TH-DE,s*E],[x1,TH-DE,s*E],[x1,-DE,s*E],[0,0,0])}// 軒の切り口
 box(B,k+'|0.8',w,.22,.5,0,R+TH-.12,0,0,'bpxnx')}// 棟の覆い
function roofEnd(B,D,k='thatch'){const R=ridgeUp(D),E=D/2+t+EAV,x0=0,x1=t+VG;
 for(const s of[1,-1]){q4(B,k,[x0,R+TH,0],[x1,R+TH,0],[x1,TH-DE,s*E],[x0,TH-DE,s*E],[0,-5,0]);
  q4(B,k+'|0.75',[x0,R,0],[x0,-DE,s*E],[x1,-DE,s*E],[x1,R,0],[0,R+5,0]);
  q4(B,k+'|0.85',[x0,-DE,s*E],[x0,TH-DE,s*E],[x1,TH-DE,s*E],[x1,-DE,s*E],[0,0,0]);
  q4(B,k+'|0.85',[x1,R+TH,0],[x1,TH-DE,s*E],[x1,-DE,s*E],[x1,R,0],[0,R/2,0]);// けらばの切り口
}
 box(B,k+'|0.8',x1,.22,.5,x1/2,R+TH-.12,0,0,'bnx')}
function gable(B,D){const R=ridgeUp(D),hw=D/2+t,ref=[0,R/3,-1];
 B.push('plaster',[-hw,0,t],[hw,0,t],[0,R,t],ref);
 tb(B,[-hw,0],[hw,.18]);tb(B,[-.06,.18],[.06,R-.1]);for(const x of[-1,1])tb(B,[x-.05,.18],[x+.05,R-Math.abs(x)*R/hw-.05]);tb(B,[-R*.5,R*.5-.08],[R*.5,R*.5+.08])}// 桁・束(真ん中の柱)・つなぎ梁
part('mu_roof','屋根の1マス(奥行き2マスの家)','棟と直角の幅2mの帯。表と裏の茅の面・軒下・軒の切り口・棟の覆い',M,B=>roofCell(B,2*C));
part('mu_roof_end','屋根の端(けらばと破風板)','妻の側の屋根の出0.3mと破風板。右の端は ry=0、左の端は ry=180度で置く',M,B=>roofEnd(B,2*C));
part('mu_gable','妻壁(奥行き2マス)','最上階の妻の側の壁の上の三角。漆喰に桁・束・つなぎ梁',M,B=>gable(B,2*C));
// 張り出しの家の屋根(上の階の奥行き=2マス+0.4m)。張り出しは格子に乗らない(本物の構法の寸法)ので、別の部品にした
part('mu_roof_j','屋根の1マス(張り出しの家)','上の階が0.4m前へ出た家の屋根(奥行き4.4m)。置く時は真ん中を0.2m前へずらす',M,B=>roofCell(B,2*C+JET));
part('mu_roof_end_j','屋根の端(張り出しの家)','張り出しの家のけらばと破風板',M,B=>roofEnd(B,2*C+JET));
part('mu_gable_j','妻壁(張り出しの家)','張り出しの家の妻の三角(奥行き4.4m)',M,B=>gable(B,2*C+JET));
// L字の角の屋根(2×2マスの角の四角に置く)。u=右(+X)・v=表(+Z)。主屋の棟が左(-X)から、翼の棟が奥(-Z)から来て真ん中で会う。
// 高さは「棟の下の面からの距離」で、各面の平面の式から作る(下の面は作らない。角の四角の内側は他の屋根と壁に隠れる)
function cornerRoof(B,facets,k='thatch'){const R=ridgeUp(2*C)+TH,top=(pl,u,v)=>R-K*(pl==='F'?v:pl==='B'?-v:pl==='Rt'?u:-u);
 for(const [pl,pts,two] of facets){const P=pts.map(([u,v])=>[u,top(pl,u,v),v]);for(let i=1;i<P.length-1;i++)two?B.two(k,P[0],P[i],P[i+1]):B.push(k,P[0],P[i],P[i+1],[P[0][0],-9,P[0][2]])}}// two=裏も作る(けらばの下から見える所)
const E2=2+t+EAV;// 角の四角の外の端(軒の出まで)
part('mu_roof_valley','L字の内の角の屋根(谷・2×2マス)','主屋の屋根はそのまま右の妻まで通し、奥から来る翼の屋根が2本の谷で主屋の裏の面に入る。右の端は妻(mu_gable を置く)',M,B=>{
 const V=t+VG;// 右の端(けらば)の出
 cornerRoof(B,[['F',[[-2,0],[2+V,0],[2+V,E2],[-2,E2]]],['B',[[-2,0],[0,0],[-2,-2]]],['B',[[0,0],[2+V,0],[2+V,-2-V]],true],['L',[[0,0],[-2,-2],[0,-2]]],['Rt',[[0,0],[0,-2],[2,-2]]]]);
 const R=ridgeUp(2*C);q4(B,'thatch|0.85',[2+V,R+TH,0],[2+V,TH-DE,E2],[2+V,-DE,E2],[2+V,R,0],[0,R/2,0]);// けらばの切り口(表の側)
 q4(B,'thatch|0.75',[-2,R,0],[-2,-DE,E2],[2+V,-DE,E2],[2+V,R,0],[0,R+5,0]);// 表の軒下
 q4(B,'thatch|0.85',[-2,-DE,E2],[-2,TH-DE,E2],[2+V,TH-DE,E2],[2+V,-DE,E2],[0,0,0]);// 表の軒の切り口
 box(B,'thatch|0.8',2+V+2,.22,.5,V/2,R+TH-.12,0,0,'b');box(B,'thatch|0.8',.5,.22,2,0,R+TH-.12,-1,0,'b')});
part('mu_roof_hip_out','L字の外の角の屋根(出隅・2×2マス)','屋根を角で回す。表と右の面が隅棟で会い、裏の側は谷で翼の屋根に入る',M,B=>{
 cornerRoof(B,[['F',[[-2,0],[0,0],[E2,E2],[-2,E2]]],['Rt',[[0,0],[0,-2],[E2,-2],[E2,E2]]],['B',[[0,0],[-2,0],[-2,-2]]],['L',[[0,0],[-2,-2],[0,-2]]]]);
 const R=ridgeUp(2*C);
 q4(B,'thatch|0.75',[-2,R,0],[-2,-DE,E2],[E2,-DE,E2],[0,R,0],[0,R+5,0]);q4(B,'thatch|0.75',[0,R,0],[E2,-DE,E2],[E2,-DE,-2],[0,R,-2],[0,R+5,0]);// 軒下(大まか)
 q4(B,'thatch|0.85',[-2,-DE,E2],[-2,TH-DE,E2],[E2,TH-DE,E2],[E2,-DE,E2],[0,0,0]);q4(B,'thatch|0.85',[E2,-DE,E2],[E2,TH-DE,E2],[E2,TH-DE,-2],[E2,-DE,-2],[0,0,0]);
 rod(B,'thatch|0.8',[0,R+TH,0],[E2,TH-DE,E2],.4,.2,'');box(B,'thatch|0.8',2,.22,.5,-1,R+TH-.12,0,0,'b');box(B,'thatch|0.8',.5,.22,2,0,R+TH-.12,-1,0,'b')});
// ==================== 付けもの ====================
// 12-14 煙突は1階の炉から地面に立つ石の筒にした(屋根の下で浮かない。前は壁の上の端からだった)
for(const F of[1,2])part('mu_chimney'+F,'煙突(荒石・0.8m角・'+F+'階建て用)','家の中の炉から立ち上がり、棟の上で格子の線(柱の上)に出る。棟より1.0m上まで',M,B=>{
 const h=PL+F*FL+ridgeUp(2*C)+TH+1.0;box(B,'rubble',.8,h,.8,0,0,0,0,'b');box(B,'rubble|0.8',.95,.18,.95,0,h-.35,0,0,'b');box(B,'dark',.4,.02,.4,0,h,0,0,'b')});
part('mu_dormer','屋根窓(幅1.2m)','屋根の1マスの表の面に載る小さな切妻と窓',M,B=>{
 const R=ridgeUp(2*C)+TH,zf=1.4,yb=R-K*zf,ye=yb+.85,w=.6,yr=ye+.5,zr=(R-yr)/K;// 表の面 z=1.4、屋根の上の面の高さ y=R-K*z
 fq(B,'plaster',[-w,yb],[w,ye],zf);fq(B,'glass',[-.35,yb+.15],[.35,ye-.1],zf+.005);tb(B,[-.4,yb+.1],[.4,yb+.15]);
 B.push('plaster',[-w,ye,zf],[w,ye,zf],[0,yr-.05,zf],[0,ye,zf-1]);
 for(const s of[1,-1]){B.push('plaster|0.9',[s*w,yb,zf],[s*w,ye,zf],[s*w,ye,(R-ye)/K],[0,ye,zf/2]);// 横の三角(頬)
  q4(B,'thatch',[0,yr,zf+.2],[s*(w+.15),ye-.15,zf+.2],[s*(w+.15),ye-.15,(R-ye+.15)/K],[0,yr,zr],[0,-5,0])}});
part('mu_shutter','よろい戸1組','窓の両脇に開いた板の戸(mu_wall_win に足す)',M,B=>{for(const s of[1,-1])box(B,'plank',.38,.98,.04,s*.66,.91,TF+.02,0,'bk')});
part('mu_hood','戸口の小屋根(庇)','戸の上の板葺きの庇(幅1.6m・出0.8m)と腕木2本(mu_wall_door に足す)',M,B=>{
 const y0=2.25,y1=2.55,z0=TF,z1=TF+.8;q4(B,'plank|0.8',[-.8,y1,z0],[.8,y1,z0],[.8,y0,z1],[-.8,y0,z1],[0,-5,z0]);q4(B,'plank|0.7',[-.8,y1-.05,z0],[-.8,y0-.05,z1],[.8,y0-.05,z1],[.8,y1-.05,z0],[0,9,z0]);
 for(const s of[1,-1])rod(B,'timber',[s*.65,1.75,z0],[s*.65,y0-.05,z1-.1],.08,.08,'')});

// ==================== 組む決まり(3軒) ====================
// a) 間取り(長方形かL字) b) 外周に土台→1階の壁→角の柱 c) 1階の表に戸を1つ。ほかの外の壁は 窓:無地 をおよそ6:4
// d) 2階があれば表だけ張り出し e) 最上階の妻に妻壁、屋根の1マスを並べ両端にけらば。L字の角は谷か出隅の屋根
// f) 煙突は1軒に1本で、格子の線(柱の上)に立てる(戸・窓・角の真上に置かない) g) よろい戸と庇は半分ほどの窓と戸に
const R90=PI/2;
// 1つの辺に壁を並べる。cells=マスの数、(x0,z0)=辺の始まり、dir=辺の向き(0=+X・1=-Z・2=-X・3=+Z)、ry=壁の向き、door=戸のマス
function edge(L,r,n,o,y,door,floor0,opt={}){const out=[];for(let i=0;i<n;i++){const c=[o.x+o.dx*(i+.5)*C,o.z+o.dz*(i+.5)*C];
 let key=i===door?'mu_wall_door':(r()<.6?'mu_wall_win':'mu_wall');if(opt.noWin&&key==='mu_wall_win')key='mu_wall';
 L.push({key,x:c[0],y,z:c[1],ry:o.ry});
 if(key==='mu_wall_win'&&r()<.5)L.push({key:'mu_shutter',x:c[0],y,z:c[1],ry:o.ry});
 if(key==='mu_wall_door'&&!opt.noHood)L.push({key:'mu_hood',x:c[0],y,z:c[1],ry:o.ry});// 張り出しの下の戸には庇を付けない(張り出しが雨よけ)
 if(floor0)L.push({key:'mu_plinth',x:c[0],y:0,z:c[1],ry:o.ry})}}
// 長方形の家(幅 W マス・奥行き2マス・階 F・張り出し jet)
function rectHouse(r,W,F,jet){const L=[],D=2,hx=W*C/2,hz=D*C/2,door=Math.floor(r()*W);
 for(let f=0;f<F;f++){const y=PL+f*FL,j=jet&&f>0?JET:0;
  edge(L,r,W,{x:-hx,z:hz+j,dx:1,dz:0,ry:0},y,f===0?door:-1,f===0,{noHood:jet&&F>1});// 表
  edge(L,r,W,{x:hx,z:-hz,dx:-1,dz:0,ry:PI},y,-1,f===0,{});// 裏
  edge(L,r,D,{x:hx,z:hz,dx:0,dz:-1,ry:R90},y,-1,f===0);edge(L,r,D,{x:-hx,z:-hz,dx:0,dz:1,ry:-R90},y,-1,f===0);// 右・左
  if(j){for(let i=0;i<W;i++)L.push({key:'mu_jetty',x:-hx+(i+.5)*C,y,z:hz});for(const s of[1,-1]){L.push({key:'mu_jetty_side',x:s*hx,y,z:hz+JET/2,ry:s*R90});L.push({key:'mu_jetty_bracket',x:s*(hx-.2),y,z:hz})}}
  for(const [x,z] of[[-hx,hz+j],[hx,hz+j],[-hx,-hz],[hx,-hz]])L.push({key:f===0?'mu_post_out0':'mu_post_out',x,y,z})}
 const yt=PL+F*FL,J=jet&&F>1,zc=J?JET/2:0,rk=J?'_j':'';
 for(let i=0;i<W;i++){L.push({key:'mu_roof'+rk,x:-hx+(i+.5)*C,y:yt,z:zc})}
 L.push({key:'mu_roof_end'+rk,x:hx,y:yt,z:zc});L.push({key:'mu_roof_end'+rk,x:-hx,y:yt,z:zc,ry:PI});
 L.push({key:'mu_gable'+rk,x:hx,y:yt,z:zc,ry:R90});L.push({key:'mu_gable'+rk,x:-hx,y:yt,z:zc,ry:-R90});
 // 煙突: 内側の格子の線(端の柱を除く)。戸のマスの両の線は避ける
 const lines=[];for(let i=1;i<W;i++)if(i!==door&&i!==door+1)lines.push(i);const li=lines.length?lines[Math.floor(r()*lines.length)]:null;
 if(li!=null)L.push({key:'mu_chimney'+F,x:-hx+li*C,y:0,z:zc});
 if(W>=2&&r()<.6){const i=Math.floor(r()*W);L.push({key:'mu_dormer',x:-hx+(i+.5)*C,y:yt,z:zc})}
 return{L,size:{w:W*C+2*(t+VG),d:D*C+2*(t+EAV)+(J?JET:0),h:yt+ridgeUp(D*C)+TH+1}}}
addHouse('mu_house_a','木骨の平屋','欧州の木骨と漆喰の家(2×2マス・平屋・茅)。部品キット第1便(m-gamehouse)を決まりで組む',r=>rectHouse(r,2,1,false));
addHouse('mu_house_b','張り出しの町家','欧州の木骨の町家(3×2マス・2階建て・表の2階を0.4m張り出す)',r=>rectHouse(r,3,2,true));
// L字: 主屋 3×2マス(x -3〜3・z -2〜2)に、右の奥へ翼 2×2マス(x -1〜3・z -6〜-2)。角の四角は x -1〜3・z -2〜2
addHouse('mu_house_c','L字の木骨の家','欧州の木骨の家(L字・2階建て)。L字の角に谷の屋根(種によって出隅の屋根)と入り隅の柱',r=>{const L=[],F=2,door=Math.floor(r()*3),hip=r()<.5;
 for(let f=0;f<F;f++){const y=PL+f*FL,g=f===0;
  edge(L,r,3,{x:-3,z:2,dx:1,dz:0,ry:0},y,g?door:-1,g);// 主屋の表
  edge(L,r,4,{x:3,z:2,dx:0,dz:-1,ry:R90},y,-1,g);// 右(主屋と翼を通す)
  edge(L,r,2,{x:3,z:-6,dx:-1,dz:0,ry:PI},y,-1,g);// 翼の裏
  edge(L,r,2,{x:-1,z:-6,dx:0,dz:1,ry:-R90},y,-1,g,{noWin:false});// 翼の左
  edge(L,r,1,{x:-1,z:-2,dx:-1,dz:0,ry:PI},y,-1,g);// 主屋の裏(翼より左)
  edge(L,r,2,{x:-3,z:-2,dx:0,dz:1,ry:-R90},y,-1,g);// 主屋の左
  for(const [x,z] of[[-3,2],[3,2],[3,-6],[-1,-6],[-3,-2]])L.push({key:g?'mu_post_out0':'mu_post_out',x,y,z});
  L.push({key:'mu_post_in',x:-1,y,z:-2,ry:PI})}// 入り隅(外の面は -X・-Z の側)
 const yt=PL+F*FL;
 L.push({key:'mu_roof',x:-2,y:yt,z:0});// 主屋の左のマス
 L.push({key:hip?'mu_roof_hip_out':'mu_roof_valley',x:1,y:yt,z:0});
 for(const z of[-3,-5])L.push({key:'mu_roof',x:1,y:yt,z,ry:R90});// 翼(棟は Z 向き)
 L.push({key:'mu_roof_end',x:-3,y:yt,z:0,ry:PI});L.push({key:'mu_gable',x:-3,y:yt,z:0,ry:-R90});// 主屋の左の妻
 L.push({key:'mu_roof_end',x:1,y:yt,z:-6,ry:R90});L.push({key:'mu_gable',x:1,y:yt,z:-6,ry:PI});// 翼の奥の妻
 if(!hip)L.push({key:'mu_gable',x:3,y:yt,z:0,ry:R90});// 谷の屋根なら主屋の右も妻
 L.push({key:'mu_chimney2',x:-1,y:0,z:0});
 return{L,size:{w:6+2*(t+VG)+EAV,d:8+2*(t+EAV),h:yt+ridgeUp(4)+TH+1},cz:-2}});

// 12-14 ユーザー「交わる時にただ重なるだけだよね。部品をもう少し分けて考えないとダメだね」(m-unity): 間取りの段で、
// 木骨の家は棟を重ねずにマスの部品で組む。L字・コ字の角は谷の屋根(mu_roof_valley)か出隅の屋根、入り隅の柱でつなぐ。
// 主屋 W マス(奥行き2マス)の右の端(コ字は両端)から、奥へ翼(幅2マス・長さ Lw マス)を出す。T字は谷が2つ要る部品が無いので作らない。
function wingSide(L,r,hx,Lw,s,F,hip){// s=1 右の翼・-1 左の翼。壁・柱・屋根を足す
 const xo=s*hx,xi=s*(hx-4),zb=-2-2*Lw;
 for(let f=0;f<F;f++){const y=PL+f*FL,g=f===0;
  edge(L,r,2,s>0?{x:xo,z:zb,dx:-1,dz:0,ry:PI}:{x:xi,z:zb,dx:-1,dz:0,ry:PI},y,-1,g);// 翼の裏
  if(s>0)edge(L,r,Lw,{x:xi,z:zb,dx:0,dz:1,ry:-R90},y,-1,g);else edge(L,r,Lw,{x:xi,z:-2,dx:0,dz:-1,ry:R90},y,-1,g);// 翼の内側
  for(const [x,z] of[[xo,zb],[xi,zb]])L.push({key:g?'mu_post_out0':'mu_post_out',x,y,z});
  L.push({key:'mu_post_in',x:xi,y,z:-2,ry:s>0?PI:R90})}
 const yt=PL+F*FL,xc=s*(hx-2);
 L.push({key:hip?'mu_roof_hip_out':'mu_roof_valley',x:xc,y:yt,z:0,ry:s>0?0:-R90});
 for(let i=0;i<Lw;i++)L.push({key:'mu_roof',x:xc,y:yt,z:-3-2*i,ry:R90});
 L.push({key:'mu_roof_end',x:xc,y:yt,z:zb,ry:R90});L.push({key:'mu_gable',x:xc,y:yt,z:zb,ry:PI});
 if(!hip)L.push({key:'mu_gable',x:xo,y:yt,z:0,ry:s*R90})}
export function muPlan(id,r,plan){const F=id==='mu_house_a'?1:2,W=plan==='U'?5+Math.floor(r()*2):3+Math.floor(r()*2),Lw=1+Math.floor(r()*2),hx=W*C/2,hip=r()<.4,L=[];
 const R=plan==='L'||plan==='U',Lf=plan==='U';// 右の翼・左の翼
 const door=Math.floor(r()*W);
 for(let f=0;f<F;f++){const y=PL+f*FL,g=f===0;
  edge(L,r,W,{x:-hx,z:2,dx:1,dz:0,ry:0},y,g?door:-1,g);// 表
  edge(L,r,2+(R?Lw:0),{x:hx,z:2,dx:0,dz:-1,ry:R90},y,-1,g);// 右
  edge(L,r,2+(Lf?Lw:0),{x:-hx,z:Lf?-2-2*Lw:-2,dx:0,dz:1,ry:-R90},y,-1,g);// 左
  const bx0=R?hx-4:hx,bx1=Lf?-hx+4:-hx,nb=Math.round((bx0-bx1)/C);if(nb>0)edge(L,r,nb,{x:bx0,z:-2,dx:-1,dz:0,ry:PI},y,-1,g);// 主屋の裏(翼の間)
  for(const [x,z] of[[-hx,2],[hx,2]].concat(R?[]:[[hx,-2]],Lf?[]:[[-hx,-2]]))L.push({key:g?'mu_post_out0':'mu_post_out',x,y,z})}
 const yt=PL+F*FL;
 const x0=Lf?-hx+4:-hx,x1=R?hx-4:hx;for(let x=x0+C/2;x<x1;x+=C)L.push({key:'mu_roof',x,y:yt,z:0});
 if(!R){L.push({key:'mu_roof_end',x:hx,y:yt,z:0});L.push({key:'mu_gable',x:hx,y:yt,z:0,ry:R90})}
 if(!Lf){L.push({key:'mu_roof_end',x:-hx,y:yt,z:0,ry:PI});L.push({key:'mu_gable',x:-hx,y:yt,z:0,ry:-R90})}
 if(R)wingSide(L,r,hx,Lw,1,F,hip);if(Lf)wingSide(L,r,hx,Lw,-1,F,hip);
 // 煙突: 主屋の屋根(谷の外)の内側の線。無ければ付けない
 const lines=[];for(let x=x0+C;x<x1-.01;x+=C)lines.push(x);if(lines.length)L.push({key:'mu_chimney'+F,x:lines[Math.floor(r()*lines.length)],y:0,z:0});
 return{L,cz:R||Lf?-Lw:0}}
export const TIMBER_KIT1=['mu_house_a','mu_house_b','mu_house_c'];
