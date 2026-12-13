// 街の家を「本物の構法 → 段1の部品 → 組む決まり」で部品化する第2回(12-13・5種)。
// 手本: ローマのドムス / インカの石の家 / サヘルの丸い土の家 / トラジャのトンコナン / マオリのファレ。
// 前の丸ごとの版は town_parts.js の ROWS に残してある(消さない)。house_grammar.html と
// castle_town.html が town_parts.js・town_kit1.js の後で読み、KITDEF の同じ id の行を置き換える。
// 原点=地面の真ん中・表(入口)=+Z・単位m・格子1マス2m・階高2.6m・材料キーで塗る。
// 依頼(統合の担当): 水の材料キーが共通の表に無い。インプリウムの水は glass で代用している。
import {box,rod,ring,plate,archPts,X,Y,part,addHouse} from './fantasy_kit1.js';
import {GRID} from './parts_common.js';
const C=GRID.cell,FL=GRID.floor,PL=GRID.plinth;

// ================= 1) ローマの家(ドムス) =================
// 構法: 外に閉じた漆喰・煉瓦の壁、屋根は中庭(アトリウム)へ内向きに傾き、中央の開口
//       (コンプリウム)から雨が落ちて下の水盤(インプリウム)にたまる。表に店(タベルナ)が開くこともある。
const RM={w:10,d:12,y0:PL,h:3.2};
part('rm_body','漆喰の壁の本体','外に閉じた壁と石の土台・軒の帯','ローマのドムス',B=>{const{w,d,y0,h}=RM;
 box(B,'rubble',w+.3,y0,d+.3,0,0,0);
 box(B,'plaster',w,h,d,0,y0,0);
 box(B,'brick_red',w+.2,.28,d+.2,0,y0+h-.28,0,0,'');
 box(B,'marble',w-2.4,.08,d-2.4,0,y0,0,0,'');
 for(let i=0;i<5;i++)box(B,'brick_red|0.85',.34,h,.1,-w/2+.6+i*(w-1.2)/4,y0,d/2+.02,0,'')});
part('rm_roof','内向きの瓦屋根','中庭へ傾く4面の瓦屋根と中央の開口コンプリウム','ローマのドムス',B=>{
 const{w,d,y0,h}=RM,y=y0+h,y1=y+1.5,a=w/2+.3,c=d/2+.3,ow=3.2,od=4.4;
 const q=(p1,p2,p3,p4)=>{B.two('tile_red',p1,p2,p3);B.two('tile_red',p1,p3,p4)};
 q([-a,y,c],[a,y,c],[ow/2,y1,od/2],[-ow/2,y1,od/2]);
 q([a,y,-c],[-a,y,-c],[-ow/2,y1,-od/2],[ow/2,y1,-od/2]);
 q([-a,y,-c],[-a,y,c],[-ow/2,y1,od/2],[-ow/2,y1,-od/2]);
 q([a,y,c],[a,y,-c],[ow/2,y1,-od/2],[ow/2,y1,od/2]);
 // 開口の縁の梁
 box(B,'timber',ow+.5,.18,.24,0,y1,od/2,0,'');box(B,'timber',ow+.5,.18,.24,0,y1,-od/2,0,'');
 [-1,1].forEach(s=>box(B,'timber',.24,.18,od,s*ow/2,y1,0,0,''))});
part('rm_impluvium','水盤インプリウム','中庭の真ん中。開口の下の石の水盤','ローマのドムス',B=>{
 box(B,'stone_cut',2.6,.4,3.6,0,0,0);box(B,'glass',2.2,.08,3.2,0,.4,0,0,'');
 box(B,'marble',3.0,.1,4.0,0,-.02,0)});
part('rm_column','アトリウムの柱','開口を支える細い柱','ローマのドムス',B=>{
 box(B,'marble',.34,.22,.34,0,0,0);ring(B,'marble',.15,.13,.22,3.6,8,{});
 box(B,'marble',.4,.2,.4,0,3.6,0,0,'')});
part('rm_taberna','店先タベルナ','表の店。大きく開いた口と石のカウンター','ローマのドムス',B=>{
 box(B,'dark',3.0,2.6,.08,0,0,0,0,'');
 box(B,'stone_cut',3.0,.95,.55,0,0,.28);
 box(B,'timber',3.3,.2,.16,0,2.6,.05,0,'');
 [-1,1].forEach(s=>box(B,'brick_red',.3,2.8,.14,s*1.62,0,.02,0,''))});
part('rm_door','入口の戸','表の玄関。石のまぐさ','ローマのドムス',B=>{
 box(B,'door_wood',1.3,2.6,.09,0,0,0,0,'');
 box(B,'stone_cut',1.65,.22,.18,0,2.6,.04,0,'');
 box(B,'stone_cut',1.7,.14,.6,0,0,.3)});
part('rm_window','小さな窓','外壁の高い小窓','ローマのドムス',B=>{
 box(B,'dark',.6,.75,.06,0,0,0,0,'');
 box(B,'stone_cut',.8,.12,.12,0,-.12,.03,0,'')});

// ================= 2) インカの家(アンデス) =================
// 構法: 花崗岩を隙間なく組んだ石壁、上が細い台形の戸と窓、急な茅葺きの切妻、妻壁も石。
const IC={w:6,d:8,h:3.0};
part('ic_body','花崗岩の石壁','精密に組んだ石壁と段の目地','インカの石の家',B=>{const{w,d,h}=IC;
 box(B,'granite',w,h,d,0,0,0);
 [.75,1.5,2.25].forEach(y=>{for(let i=0;i<3;i++){const x=-w/2+(i+.5)*w/3;box(B,'granite|0.78',w/3-.06,.07,.05,x,y,d/2,0,'');box(B,'granite|0.78',w/3-.06,.07,.05,x,y,-d/2,0,'')}
  [-1,1].forEach(s=>{for(let i=0;i<4;i++){const z=-d/2+(i+.5)*d/4;box(B,'granite|0.78',.05,.07,d/4-.06,s*w/2,y,z,0,'')}})});
 for(let r2=0;r2<4;r2++)for(let i=0;i<5;i++){const x=-w/2+.7+i*(w-1.4)/4+(r2%2?.35:0);
  box(B,'granite|0.8',.06,.68,.05,x,r2*.75+.04,d/2,0,'');box(B,'granite|0.8',.06,.68,.05,x,r2*.75+.04,-d/2,0,'')}});
part('ic_door','台形の戸口','上が細い台形の開口と石の枠','インカの石の家',B=>{
 plate(B,'granite|0.85',[[-.8,0],[.8,0],[.64,2.15],[-.64,2.15]],[0,0,-.02],X,Y);
 plate(B,'dark',[[-.58,0],[.58,0],[.45,1.95],[-.45,1.95]],[0,0,.02],X,Y)});
part('ic_window','台形の窓','上が細い小さな窓','インカの石の家',B=>{
 plate(B,'granite|0.85',[[-.36,0],[.36,0],[.29,.92],[-.29,.92]],[0,0,-.02],X,Y);
 plate(B,'dark',[[-.26,.06],[.26,.06],[.21,.84],[-.21,.84]],[0,0,.02],X,Y)});
part('ic_niche','壁の龕(がん)','壁に彫った台形のくぼみ','インカの石の家',B=>{
 plate(B,'granite|0.7',[[-.3,0],[.3,0],[.24,.8],[-.24,.8]],[0,0,0],X,Y)});
part('ic_roof','急な茅葺きの切妻','厚く葺いた急な茅の屋根と棟の巻き','インカの石の家',B=>{const{w,d,h}=IC,rise=2.9;
 [-1,1].forEach(s=>{const A=[s*(w/2+.8),h,-d/2-.9],Bp=[s*(w/2+.8),h,d/2+.9],Cc=[0,h+rise,d/2+.9],D=[0,h+rise,-d/2-.9];
  B.two('thatch',A,Bp,Cc);B.two('thatch',A,Cc,D);
  const A2=[s*(w/2+.85),h+.28,-d/2-.55],B2=[s*(w/2+.85),h+.28,d/2+.55],C2=[s*(w/2+.2),h+.75,d/2+.55],D2=[s*(w/2+.2),h+.75,-d/2-.55];
  B.two('thatch|0.85',A2,B2,C2);B.two('thatch|0.85',A2,C2,D2)});
 box(B,'thatch|0.8',.5,.36,d+1.9,0,h+rise-.05,0,0,'')});
part('ic_gable','石の妻壁','切妻の妻の三角(石積み)','インカの石の家',B=>{
 plate(B,'granite',[[-IC.w/2+.15,IC.h],[IC.w/2-.15,IC.h],[0,IC.h+2.55]],[0,0,0],X,Y)});

// ================= 3) アフリカの家(サヘルの丸い土の家) =================
// 構法: 日干し煉瓦と泥で塗った丸い壁、段に葺いた円錐の茅葺き、木の戸。囲いの土塀と小屋を添える。
// 現行の丸ごとの版(丸い土壁+円錐の茅葺き)の系統に合わせた。
const AF={r:2.6,h:2.6};
part('af_wall','丸い土壁','泥で塗った丸い壁と裾・上の帯','サヘルの丸い土の家',B=>{
 ring(B,'mud',AF.r+.08,AF.r,0,AF.h,14,{});
 ring(B,'mud|0.82',AF.r+.14,AF.r+.1,0,.4,14,{});
 ring(B,'mud|0.82',AF.r+.1,AF.r+.1,AF.h-.35,AF.h,14,{})});
part('af_roof','円錐の茅葺き','草の束を3段に重ねた円錐と頂の飾り','サヘルの丸い土の家',B=>{const E=AF.r+.95,H=2.7,y=AF.h-.15;
 [[E,E*.64,0,.4],[E*.7,E*.34,.36,.72],[E*.4,.06,.66,1]].forEach(([r0,r1,f0,f1],i)=>
  ring(B,i%2?'thatch|0.88':'thatch',r0,r1,y+H*f0,y+H*f1,14,{}));
 ring(B,'thatch|0.75',.24,.05,y+H*.97,y+H+.42,6,{cap:true})});
part('af_door','木の戸','壁の表。木のまぐさ','サヘルの丸い土の家',B=>{
 box(B,'door_wood',.95,1.85,.09,0,0,0,0,'');
 box(B,'timber',1.3,.16,.16,0,1.87,.03,0,'');
 box(B,'earth',1.4,.12,.55,0,0,.28)});
part('af_window','小さな窓','壁の横の小窓','サヘルの丸い土の家',B=>{
 box(B,'dark',.55,.65,.07,0,0,0,0,'');
 box(B,'timber',.72,.1,.12,0,.67,.02,0,'')});
part('af_wallc','囲いの土塀(1マス)','家のまわりの低い土の塀','サヘルの丸い土の家',B=>{
 box(B,'mud',C,1.25,.35,0,0,0);box(B,'mud|0.85',C+.05,.1,.44,0,1.25,0,0,'')});
part('af_wall_s','小さな丸い土壁','物置・2棟目の小さい壁','サヘルの丸い土の家',B=>{
 ring(B,'mud',1.85,1.78,0,2.0,12,{});ring(B,'mud|0.82',1.92,1.88,0,.35,12,{})});
part('af_roof_s','小さな円錐の茅葺き','2棟目の屋根','サヘルの丸い土の家',B=>{const E=2.6,H=2.0,y=1.88;
 [[E,E*.55,0,.45],[E*.62,.06,.4,1]].forEach(([r0,r1,f0,f1],i)=>
  ring(B,i?'thatch|0.88':'thatch',r0,r1,y+H*f0,y+H*f1,12,{}));
 ring(B,'thatch|0.75',.2,.04,y+H*.97,y+H+.35,6,{cap:true})});

// ================= 4) トンコナン(トラジャ) =================
// 構法: 柱の上の高床、両端が大きく反り上がる舟形の屋根、彫刻と彩色の正面の妻、表のバルコニー。
const TK={w:5,d:8,floor:2.2,h:2.3};
part('tk_piles','高床の柱と床','格子の交点の柱と板の床','トンコナン',B=>{const{w,d,floor}=TK;
 [-1,0,1].forEach(i=>[-1,0,1].forEach(j=>box(B,'timber',.3,floor,.3,i*(w/2-.4),0,j*(d/2-.6),0,'b')));
 box(B,'plank',w,.32,d,0,floor,0,0,'');
 [-1,1].forEach(s=>box(B,'timber',.24,.3,d,s*(w/2-.4),floor-.3,0,0,''))});
part('tk_body','板壁の本体','高床の上の板張りの室','トンコナン',B=>{
 box(B,'plank|0.85',TK.w,TK.h,TK.d,0,0,0);
 for(let i=0;i<5;i++)box(B,'timber',.09,TK.h,.06,-TK.w/2+.5+i*(TK.w-1)/4,0,TK.d/2+.02,0,'')});
part('tk_front','彫刻と彩色の正面','正面の妻の下。赤と黒の彫刻板と菱形の飾り','トンコナン',B=>{const w=TK.w-.5;
 box(B,'paint_red',w,1.9,.08,0,.15,0,0,'');
 box(B,'dark',w-1.0,1.3,.06,0,.45,.05,0,'');
 plate(B,'brass',[[-.42,0],[0,.42],[.42,0],[0,-.42]],[0,1.1,.1],X,Y);
 [-1,1].forEach(s=>{plate(B,'paint_white',[[-.24,0],[0,.24],[.24,0],[0,-.24]],[s*1.35,1.1,.09],X,Y);
  box(B,'paint_white',.14,1.9,.06,s*(w/2-.2),.15,.05,0,'')})});
part('tk_gable','正面の妻','屋根の下の三角の妻','トンコナン',B=>{
 plate(B,'plank|0.8',[[-TK.w/2,0],[TK.w/2,0],[0,2.0]],[0,0,0],X,Y);
 plate(B,'paint_red',[[-.8,.25],[.8,.25],[0,1.55]],[0,0,.05],X,Y)});
part('tk_roof','舟形の反り屋根','両端が反り上がる大きな屋根。棟の曲線を段で表す','トンコナン',B=>{
 const{w,d,floor,h}=TK,seg=9,eave=floor+h+.25,half=d/2+1.7;
 for(let i=0;i<seg;i++){const z0=-half+2*half*i/seg,z1=-half+2*half*(i+1)/seg;
  const y0=eave+2.3+2.7*Math.pow(Math.abs(z0)/half,2.6),y1=eave+2.3+2.7*Math.pow(Math.abs(z1)/half,2.6);
  [-1,1].forEach(s=>{const A=[s*(w/2+1.05),eave,z0],Bp=[s*(w/2+1.05),eave,z1],Cc=[0,y1,z1],D=[0,y0,z0];
   B.two(i%2?'thatch|0.82':'thatch|0.92',A,Bp,Cc);B.two(i%2?'thatch|0.82':'thatch|0.92',A,Cc,D)});
  box(B,'dark',.38,.26,z1-z0+.06,0,(y0+y1)/2+.05,(z0+z1)/2,0,'')}
 [-1,1].forEach(s=>rod(B,'timber',[0,eave+4.6,s*(half-.4)],[0,eave+5.6,s*(half+.25)],.2,.2,''))});
part('tk_balcony','表のバルコニーと段','正面の張り出しと上り段','トンコナン',B=>{
 box(B,'plank',2.2,.16,1.2,0,TK.floor-.16,0,0,'');
 [-1,1].forEach(s=>box(B,'timber',.16,TK.floor,.16,s*.95,0,.5,0,'b'));
 for(let i=0;i<4;i++)box(B,'plank|0.85',1.4,.13,.34,0,.42+i*.55,.95-i*.26,0,'')});
part('tk_horns','水牛の角の飾り','正面の柱に並べる角(富の印)','トンコナン',B=>{
 box(B,'timber',.22,2.6,.22,0,0,0,0,'b');
 [.7,1.35,2.0].forEach(y=>[-1,1].forEach(s=>{
  rod(B,'paint_white',[0,y,0],[s*.75,y+.32,.12],.09,.09,'');
  rod(B,'paint_white',[s*.75,y+.32,.12],[s*.95,y+.72,.12],.07,.07,'')}))});

// ================= 5) マオリのファレ(集会所) =================
// 構法: 彫刻の柱と破風板(マイひ)、頂の彫刻(コルル)、前のポーチ(マハウ)、
//       編んだ壁板(トゥクトゥク)と彫刻の柱を交互に並べた壁、茅・亜麻の切妻。
const MA={w:7,d:10,y0:PL,h:2.9};
part('ma_body','板と編み板の本体','石の土台と板壁・彫刻の柱','マオリのファレ',B=>{const{w,d,y0,h}=MA;
 box(B,'rubble',w+.3,y0,d+.3,0,0,0);
 box(B,'plank|0.9',w,h,d,0,y0,0);
 for(let i=0;i<6;i++)box(B,'paint_red',.2,h,.09,-w/2+.55+i*(w-1.1)/5,y0,d/2+.03,0,'')});
part('ma_roof','茅の切妻と棟','急な茅葺きの切妻と赤い棟','マオリのファレ',B=>{const{w,d,y0,h}=MA,rise=3.0,y=y0+h;
 [-1,1].forEach(s=>{const A=[s*(w/2+.75),y,-d/2-.8],Bp=[s*(w/2+.75),y,d/2+.8],Cc=[0,y+rise,d/2+.8],D=[0,y+rise,-d/2-.8];
  B.two('thatch|0.9',A,Bp,Cc);B.two('thatch|0.9',A,Cc,D)});
 box(B,'paint_red',.42,.42,d+1.9,0,y+rise,0,0,'')});
part('ma_gable','妻と彫刻の破風板','正面の妻・破風板マイひ・頂の彫刻コルル','マオリのファレ',B=>{const{w,y0,h}=MA,rise=3.0,y=y0+h;
 plate(B,'plank|0.8',[[-w/2,y],[w/2,y],[0,y+rise]],[0,0,0],X,Y);
 [-1,1].forEach(s=>rod(B,'paint_red',[s*(w/2+.8),y-.1,.12],[0,y+rise+.25,.12],.34,.14,''));
 box(B,'paint_red',.5,1.1,.2,0,y+rise+.1,.15,0,'');
 ring(B,'dark',.3,.3,y+rise+1.2,y+rise+1.38,8,{cap:true})});
part('ma_porch','前のポーチ・マハウ','正面の屋根と彫刻の柱2本','マオリのファレ',B=>{const{w,y0,h}=MA;
 const A=[-w/2-.4,y0+h-.25,2.2],Bp=[w/2+.4,y0+h-.25,2.2],Cc=[w/2+.4,y0+h+.35,0],D=[-w/2-.4,y0+h+.35,0];
 B.two('thatch|0.85',A,Bp,Cc);B.two('thatch|0.85',A,Cc,D);
 [-1,1].forEach(s=>{box(B,'paint_red',.34,y0+h-.25,.34,s*(w/2-.55),0,2.0,0,'b');
  box(B,'dark',.55,.8,.44,s*(w/2-.55),y0+h-1.15,2.0,0,'')});
 box(B,'stone_cut',2.4,.18,1.1,0,0,1.0)});
part('ma_panel','編み板トゥクトゥク','表の壁の編んだ模様の板','マオリのファレ',B=>{
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)
  box(B,(i+j)%2?'weave':'paint_red|0.85',.44,.44,.06,-.46+i*.46,j*.46,0,0,'');
 box(B,'timber',1.55,.12,.09,0,1.42,.02,0,'');box(B,'timber',1.55,.12,.09,0,-.12,.02,0,'')});
part('ma_door','入口の戸と窓','正面の戸と小さな窓','マオリのファレ',B=>{
 box(B,'door_wood',1.25,2.15,.09,-.75,0,0,0,'');
 box(B,'paint_red',1.5,.2,.13,-.75,2.17,.03,0,'');
 box(B,'dark',.8,.95,.07,.85,1.05,.02,0,'');
 box(B,'paint_red',1.0,.14,.11,.85,2.02,.03,0,'')});

// ================= 組む決まり =================
const RULES={
 roman:r=>{const L=[{key:'rm_body',x:0,y:0,z:0},{key:'rm_roof',x:0,y:0,z:0},
   {key:'rm_impluvium',x:0,y:PL,z:0},{key:'rm_door',x:2.4,y:PL,z:RM.d/2+.03}];
  if(r()<.75)L.push({key:'rm_taberna',x:-2.6,y:PL,z:RM.d/2+.03});
  else for(const x of[-3.6,-1.6])L.push({key:'rm_window',x,y:2.0,z:RM.d/2+.03});
  for(const x of[-4,4])L.push({key:'rm_window',x,y:2.7,z:RM.d/2+.03});
  if(r()<.6)for(const sx of[-1,1])for(const sz of[-1,1])
   L.push({key:'rm_column',x:sx*1.9,y:PL,z:sz*2.5});
  return{L,size:{w:10.6,d:12.9,h:5.7}}},
 inca:r=>{const L=[{key:'ic_body',x:0,y:0,z:0},{key:'ic_roof',x:0,y:0,z:0},
   {key:'ic_door',x:0,y:0,z:IC.d/2+.03},
   {key:'ic_gable',x:0,y:0,z:IC.d/2-.45},{key:'ic_gable',x:0,y:0,z:-IC.d/2+.45,ry:Math.PI}];
  for(const x of[-1.9,1.9])L.push({key:'ic_window',x,y:1.45,z:IC.d/2+.03});
  if(r()<.6)for(const x of[-1.9,1.9])L.push({key:'ic_niche',x,y:1.5,z:-IC.d/2-.03,ry:Math.PI});
  if(r()<.5)L.push({key:'ic_window',x:IC.w/2+.03,y:1.45,z:0,ry:Math.PI/2});
  return{L,size:{w:7.7,d:9.9,h:6.3}}},
 africa:r=>{const L=[{key:'af_wall',x:0,y:0,z:0},{key:'af_roof',x:0,y:0,z:0},
   {key:'af_door',x:0,y:0,z:AF.r+.02}];
  for(const a of[-.85,.85])L.push({key:'af_window',x:Math.sin(a)*(AF.r+.03),y:1.45,
   z:Math.cos(a)*(AF.r+.03),ry:a});
  let w=7.2;
  if(r()<.55){const s=r()<.5?-1:1,x2=s*(AF.r+2.6);
   L.push({key:'af_wall_s',x:x2,y:0,z:-1.6},{key:'af_roof_s',x:x2,y:0,z:-1.6},
    {key:'af_door',x:x2,y:0,z:-1.6+1.82});
   L.push({key:'af_wallc',x:s*(AF.r+.9),y:0,z:2.6,ry:0});w=12.4}
  return{L,size:{w,d:7.2,h:5.9}}},
 tongkonan:r=>{const L=[{key:'tk_piles',x:0,y:0,z:0},
   {key:'tk_body',x:0,y:TK.floor+.32,z:0},{key:'tk_roof',x:0,y:0,z:0},
   {key:'tk_front',x:0,y:TK.floor+.32,z:TK.d/2+.04},
   {key:'tk_gable',x:0,y:TK.floor+TK.h+.32,z:TK.d/2-.1},
   {key:'tk_gable',x:0,y:TK.floor+TK.h+.32,z:-TK.d/2+.1,ry:Math.PI}];
  if(r()<.8)L.push({key:'tk_balcony',x:0,y:0,z:TK.d/2+.6});
  if(r()<.6)L.push({key:'tk_horns',x:0,y:TK.floor+.32,z:TK.d/2+.35});
  return{L,size:{w:7.2,d:12.4,h:10.6}}},
 maori:r=>{const L=[{key:'ma_body',x:0,y:0,z:0},{key:'ma_roof',x:0,y:0,z:0},
   {key:'ma_gable',x:0,y:0,z:MA.d/2+.55},{key:'ma_gable',x:0,y:0,z:-MA.d/2-.55,ry:Math.PI},
   {key:'ma_door',x:0,y:MA.y0,z:MA.d/2+.05}];
  const porch=r()<.85;if(porch)L.push({key:'ma_porch',x:0,y:0,z:MA.d/2});
  const np=r()<.5?2:4;
  for(const x of[-2.35,2.35])L.push({key:'ma_panel',x,y:MA.y0+.55,z:MA.d/2+.05});
  if(np===4)for(const s of[-1,1])L.push({key:'ma_panel',x:s*(MA.w/2+.05),y:MA.y0+.55,z:1.5,ry:s*Math.PI/2});
  return{L,size:{w:8.7,d:13.6,h:8.7}}},
};
const NAMES={roman:['ローマの家','ローマの家(手本=ドムス。部品7種を決まりで組む: 漆喰の壁・内向きの瓦屋根と開口・水盤インプリウム・柱・店先タベルナ・戸と小窓)'],
 inca:['インカの家','アンデスの家(手本=インカの石の家。部品6種を決まりで組む: 花崗岩の石壁・台形の戸と窓・壁の龕・急な茅葺きの切妻・石の妻壁)'],
 africa:['アフリカの家','アフリカの家(手本=サヘルの丸い土の家。部品7種を決まりで組む: 丸い土壁・円錐の茅葺き・木の戸と小窓・囲いの土塀・2棟目の小屋)'],
 tongkonan:['トンコナン(インドネシア)','インドネシアの家(手本=トラジャのトンコナン。部品7種を決まりで組む: 高床の柱と床・板壁・彫刻と彩色の正面・舟形の反り屋根・バルコニー・水牛の角)'],
 maori:['マオリの集会所(オセアニア)','オセアニアの集会所(手本=マオリのファレ。部品6種を決まりで組む: 板と編み板の本体・茅の切妻・彫刻の破風板とコルル・ポーチ・マハウ・編み板トゥクトゥク・戸と窓)']};
for(const id in NAMES)addHouse(id,NAMES[id][0],NAMES[id][1],RULES[id]);
export const TOWN_KIT2_IDS=Object.keys(NAMES);
