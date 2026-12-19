// 街の大きな建物の部品 第9回: 住まいの上・守り・学び・催し・東アジアの族(武家屋敷と四合院と韓屋・番所と兵営・書院と学問所・芝居小屋と戯台。12-19・項目 m-townparts・仕様 parts_spec.html 0-17-9)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の ManorEast・BarracksEast・LearningEast・SpectacleEast(親の基準クラス「物」の派生)。中と大の段。
// 東アジアの形(第8回と同じ): 築地塀で囲んだ敷地に、門 → 前庭 → 基壇の上の柱の建物。門と主の建物は文化に合う物だけ(日本・中国・朝鮮で形が違う)。
// 手本(文章の資料・形の考え方だけ): 武家屋敷と大名屋敷(長屋門)・北京の四合院(倒座房の門)・朝鮮の両班の韓屋(高い真ん中の門)/江戸の番所と火の見櫓・兵営/
//   日本の藩校(閑谷学校)・中国の国子監と孔子廟(棂星門と大成殿と尊経閣)・朝鮮の書院(陶山書院)/江戸の芝居小屋(櫓と幟)・中国の戯台と戯楼。
// 材料キーは第8回と同じ(瓦=kawara・壁=plaster・柱=paint_red(PAL_E で塗り替える)・木=timber・板戸=gate_plank・格子=shutter_lattice・基壇=stone_cut・砂利=shore_pebble)。
// 原点: 部品の真ん中の地面・表=+Z・単位m。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {roof,skirt,frame,base} from './townbig_kit2.js';
import {tsuiji,lantern,gateNaga,gateRo,gateYaku,office,niwa,rotB} from './townbig_kit8.js';
const PI=Math.PI,TAU=2*PI,Z=[0,0,1];
const RF='kawara',WL='plaster',PR='paint_red',TM='timber',GP='gate_plank',LT='shutter_lattice',BS='stone_cut',GV='shore_pebble',DK='dark',NR='curtain_blue';
const rect=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
const onZ=(B,k,z,s,x,y,pts)=>plate(B,k,pts,[x,y,z+s*.04],X,Y),onX=(B,k,x,s,z,y,pts)=>plate(B,k,pts,[x+s*.04,y,z],Z,Y);
const tree=(B,x,z,h=4)=>{ring(B,'bark',.25,.18,0,h*.6,6,{cx:x,cz:z});ring(B,'leaf',1.6,1,h*.55,h*.85,8,{cx:x,cz:z});ring(B,'leaf',1,0,h*.85,h,8,{cx:x,cz:z})};
// 脇の棟(棟は Z 向き・+X が前庭)。W=幅・D=長さ
function wingE(B,W,D,{h=3}={}){base(B,W+.8,D+.8,.6);box(B,WL,W-.3,h,D-.3,0,.6,0);const n=Math.round(D/3);for(let j=0;j<=n;j++)for(const s of[-1,1])box(B,PR,.36,h,.36,s*W/2,.6,-D/2+j*D/n);
 for(let j=0;j<n;j++)onX(B,LT,W/2-.1,1,-D/2+D*(j+.5)/n,.6,rect(D/n-.6,h-.4));box(B,TM,W+.4,.5,D+.4,0,h+.6,0);roof(rotB(B),D,W,{type:'kiri',ov:1.1,pitch:.62,lift:.2,y:h+1.1})}
// 四合院の門(倒座房: 表の棟の東の端に門)・韓屋の高い門(真ん中だけ屋根が高い表の棟)
function gateSiheyuan(B,w){box(B,'paint_white',w,3.2,5,0,0,0);box(B,'stone_rough',w+.1,.8,5.1,0,0,0);for(let i=0;i<5;i++)onZ(B,LT,2.5,1,-w/2+2+i*3,1.2,rect(1.6,1.4));
 const gx=w/2-3;box(B,PR,3.4,4.2,5.4,gx,0,0);onZ(B,GP,2.7,1,gx,.6,rect(2.2,2.6));box(B,'stone_rough',3.6,.6,1.6,gx,0,3.2);roof(B,w,5,{type:'kiri',ov:.7,pitch:.6,lift:.25,y:3.2,gk:'paint_white'});
 const B2={two:(k,a,b,c)=>B.two(k,[a[0]+gx,a[1],a[2]],[b[0]+gx,b[1],b[2]],[c[0]+gx,c[1],c[2]]),push:(k,a,b,c,r)=>B.push(k,[a[0]+gx,a[1],a[2]],[b[0]+gx,b[1],b[2]],[c[0]+gx,c[1],c[2]],r?[r[0]+gx,r[1],r[2]]:r),g:B.g};roof(B2,3.4,5.4,{type:'kiri',ov:.6,pitch:.7,lift:.3,y:4.2})}
function gateSosul(B,w){const side=(w-4)/2;for(const s of[-1,1]){box(B,WL,side,3,4,s*(w/2-side/2),0,0);box(B,TM,side+.05,1,4.05,s*(w/2-side/2),0,0);for(let i=0;i<Math.max(1,Math.round(side/3));i++)onZ(B,LT,2,1,s*(2+side*(i+.5)/Math.max(1,Math.round(side/3))),1.4,rect(1.2,1))}
 roof(B,w,4,{type:'kiri',ov:.8,pitch:.6,lift:.35,y:3});for(const s of[-1,1])box(B,PR,.45,5,.45,s*1.7,0,1.6);for(const s of[-1,1])box(B,PR,.45,5,.45,s*1.7,0,-1.6);onZ(B,GP,1.9,1,0,0,rect(3,3.6));box(B,TM,4.2,.5,4.2,0,5,0);roof(B,4,4,{type:'kiri',ov:.9,pitch:.75,lift:.45,y:5.5})}
// 牌楼(木の3つの間の門と小さな屋根)
function paifang(B,w){const seg=(w-12)/2;for(const s of[-1,1]){box(B,'paint_red',seg,2.8,.9,s*(w/2-seg/2),0,0);box(B,RF,seg+.2,.35,1.5,s*(w/2-seg/2),2.8,0)}
 for(const x of[-5.4,-1.8,1.8,5.4]){box(B,PR,.6,6,.6,x,0,0);box(B,'stone_rough',1,1.2,1.6,x,0,0)}for(const [x0,x1,y] of[[-5.4,-1.8,5],[1.8,5.4,5],[-1.8,1.8,6.2]]){box(B,'door_green',x1-x0+.6,.8,.5,(x0+x1)/2,y-1,0);
  const xc=(x0+x1)/2,B2={two:(k,a,b,c)=>B.two(k,[a[0]+xc,a[1],a[2]],[b[0]+xc,b[1],b[2]],[c[0]+xc,c[1],c[2]]),push:(k,a,b,c,r)=>B.push(k,[a[0]+xc,a[1],a[2]],[b[0]+xc,b[1],b[2]],[c[0]+xc,c[1],c[2]],r?[r[0]+xc,r[1],r[2]]:r),g:B.g};roof(B2,x1-x0+.4,1.2,{type:'yose',ov:.6,pitch:.8,lift:.4,y:y})}}
// 2階の楼(尊経閣・戯楼の舞台)。nx×nz 間
function lou(B,{nx,nz,b,h1=3.2,h2=2.6,by=.9,open=false,rt='iri'}){const W=nx*b,D=nz*b;base(B,W+1,D+1,by);frame(B,nx,nz,b,h1,by,{front:open?'':'lat'});if(open)box(B,PR,W-.6,.2,D-.6,0,by+h1-.2,0);
 skirt(B,W/2+.2,D/2+.2,by+h1+.75+.35,1.5,1);box(B,TM,W-.6,.5,D-.6,0,by+h1+1.1,0);frame(B,nx,nz,b*.92,h2,by+h1+1.6,{front:'lat'});return roof(B,W-1,D-1,{type:rt,ov:1.9,pitch:.72,lift:.6,y:by+h1+h2+2.95})+by+h1+h2+2.95}
// 長屋(番所と兵営の一間。棟は Z 向き・幅8m・長さ5m・+X が庭で戸)
function nagaya(B){box(B,WL,8,3.2,5,0,0,0);box(B,TM,8.05,1.1,5.05,0,0,0);onX(B,GP,4,1,0,0,rect(1.4,2.4));onX(B,LT,4,1,1.6,1.2,rect(1,1));onX(B,LT,-4,-1,0,1.6,rect(1.4,.8));roof(rotB(B),5,8,{type:'kiri',ov:.6,pitch:.6,lift:.1,y:3.2})}
// 望楼(火の見櫓。木の4本柱と筋かい・上の見張りの屋根・半鐘)
function watch(B){const h=11,s=2.4;for(let k=0;k<4;k++){const y0=k*2.75;for(const x of[-1,1])for(const z of[-1,1])box(B,TM,.3,2.7,.3,x*s/2,y0,z*s/2);
  for(const f of[-1,1]){rod(B,TM,[-s/2,y0+.1,f*s/2],[s/2,y0+2.6,f*s/2],.16,.16);rod(B,TM,[f*s/2,y0+.1,-s/2],[f*s/2,y0+2.6,s/2],.16,.16)}box(B,TM,s+.3,.2,s+.3,0,y0+2.7,0)}
 box(B,'plank',3.6,.2,3.6,0,h,0);for(const x of[-1,1])for(const z of[-1,1])box(B,TM,.2,2.4,.2,x*1.6,h+.2,z*1.6);box(B,TM,3.6,.12,.12,0,h+1.1,1.7);ring(B,'brass',.28,.35,h+1.2,h+1.8,8);roof(B,3.4,3.4,{type:'hogyo',ov:.4,pitch:.7,lift:.15,y:h+2.6})}
// 芝居小屋(日本・朝鮮: 板壁の大きな小屋・表の櫓と幟・暖簾)・戯台(中国: 高い台の上の開いた舞台と左右の観客の回廊)
function kabuki(B,{w,d,big,rt='kiri'}){box(B,'plank',w,big?9:7,d,0,0,0);box(B,TM,w+.1,1,d+.1,0,0,0);const H=big?9:7;roof(rotB(B),d,w,{type:rt,ov:.8,pitch:.5,lift:.15,y:H});
 skirt(B,w/2,d/2,3.2,1.2,.6,.1);onZ(B,NR,d/2+.06,1,0,0,rect(w*.6,2.4));for(let i=0;i<Math.round(w/1.6);i++)onZ(B,'paint_white',d/2,1,-w/2+.8+i*1.6,3.8,rect(1.2,.9));
 const ty=H+w*.25+.2;box(B,TM,3.6,2.6,3,0,ty-2.2,d/2-2);box(B,'curtain_blue',3.62,1.2,3.02,0,ty-1.5,d/2-2);roof(B,3.6,3,{type:'kiri',ov:.5,pitch:.6,lift:.15,y:ty+.4});
 for(let i=0;i<(big?8:5);i++){const x=-w/2+1+i*(w-2)/((big?8:5)-1);ring(B,'paint_red',.08,.08,0,7.5,6,{cx:x,cz:d/2+1.6});plate(B,['flag_red','flag_white','flag_blue','flag_yellow'][i%4],rect(.7,3.4),[x+.4,3.8,d/2+1.6],X,Y)}
 for(const x of[-w/2+1.4,w/2-1.4])lantern(B,x,2.9,d/2+1.3)}
function xitai(B,{w,d,big,rt='iri'}){const sd=big?5:4;base(B,w,d,.3);
 // 舞台(奥・高い台の上の開いた楼)
 const B2={two:(k,a,b,c)=>B.two(k,[a[0],a[1],a[2]-d/2+5],[b[0],b[1],b[2]-d/2+5],[c[0],c[1],c[2]-d/2+5]),push:(k,a,b,c,r)=>B.push(k,[a[0],a[1],a[2]-d/2+5],[b[0],b[1],b[2]-d/2+5],[c[0],c[1],c[2]-d/2+5],r?[r[0],r[1],r[2]-d/2+5]:r),g:B.g};
 if(big)lou(B2,{nx:3,nz:2,b:3.4,h1:3.4,h2:2.8,by:1.8,open:true,rt});else{base(B2,10.6,7.6,1.8);frame(B2,3,2,3.2,3.6,1.8,{front:''});roof(B2,9.6,6.4,{type:rt,ov:1.8,pitch:.72,lift:.7,y:6.15})}
 // 左右の観客の回廊(2階)と表の門
 for(const s of[-1,1]){const x=s*(w/2-sd/2);box(B,WL,sd,big?6:3.2,d-11,x,.3,1.5);for(let j=0;j<Math.round((d-11)/3);j++){const z=-d/2+11+1.5+3*j-4;box(B,PR,.3,big?6:3.2,.3,x-s*sd/2,.3,z+1.5);onX(B,LT,x-s*sd/2,-s,z+3,.6,rect(2.2,2.4))}
  roof(rotB({two:(k,a,b,c)=>B.two(k,[a[0]+x,a[1],a[2]+1.5],[b[0]+x,b[1],b[2]+1.5],[c[0]+x,c[1],c[2]+1.5]),push:(k,a,b,c,r)=>B.push(k,[a[0]+x,a[1],a[2]+1.5],[b[0]+x,b[1],b[2]+1.5],[c[0]+x,c[1],c[2]+1.5],r?[r[0]+x,r[1],r[2]+1.5]:r),g:B.g}),d-11,sd,{type:'kiri',ov:.8,pitch:.55,lift:.2,y:(big?6:3.2)+.3})}
 box(B,'pave_rect',w-2*sd,.06,d-11,0,.3,1.5);const gw=w-2*sd;box(B,WL,gw,3,1,0,.3,d/2-.5);onZ(B,GP,d/2,1,0,.3,rect(2.4,2.6));roof(B,gw,1.4,{type:'kiri',ov:.6,pitch:.8,lift:.2,y:3.3});for(const x of[-2.5,2.5])lantern(B,x,3,d/2+.6)}

// ==================== 住まいの上 ====================
part('mnE_M_gate_jp','武家屋敷の長屋門','24m の長屋門(漆喰と腰板・真ん中の板戸)、寄棟の瓦屋根(高さ6m)','武家屋敷の長屋門',B=>gateNaga(B,24));
part('mnE_M_gate_cn','四合院の表の棟と門','24×5m の表の棟(倒座房)と東の端の赤い門、切妻の瓦屋根(高さ6.5m)','北京の四合院',B=>gateSiheyuan(B,24));
part('mnE_M_gate_kr','韓屋の高い門','24m の表の棟と、真ん中だけ屋根を高くした門(高さ8.5m)','朝鮮の両班の家の門',B=>gateSosul(B,24));
part('mnE_M_main_jp','武家屋敷の主屋','15×12mの柱の主屋(5×4間)と基壇、大きな入母屋の瓦屋根(高さ11.5m)','武家屋敷と大名の下屋敷の主屋',B=>office(B,{nx:5,nz:4,b:3,type:'iri'}));
part('mnE_M_main_cn','四合院の正房','15×9mの柱の正房(5×3間)と基壇、切妻の瓦屋根(高さ10.5m)','北京の四合院の正房',B=>office(B,{nx:5,nz:3,b:3,type:'kiri'}));
part('mnE_M_main_kr','韓屋の母屋','15×9mの柱の母屋(5×3間)と高い基壇、反りの強い入母屋の瓦屋根(高さ11m)','朝鮮の両班の家の母屋(安東の河回村)',B=>{base(B,16.6,10.6,1.4);frame(B,5,3,3,3.4,1.4,{front:'door'});roof(B,15,9,{type:'iri',ov:2,pitch:.72,lift:.9,y:5.55})});
part('mnE_M_main_jp2','武家屋敷の主屋(寄棟)','15×12mの柱の主屋と基壇、寄棟の瓦屋根(高さ11m)','武家屋敷の主屋',B=>office(B,{nx:5,nz:4,b:3,type:'yose'}));
part('mnE_M_main_cn2','四合院の正房(入母屋)','15×9mの柱の正房と基壇、入母屋の瓦屋根(高さ10.5m)','北京の四合院の正房(歇山)',B=>office(B,{nx:5,nz:3,b:3,type:'iri'}));
part('mnE_M_main_kr2','韓屋の母屋(切妻)','15×9mの柱の母屋と高い基壇、切妻の瓦屋根(高さ10.5m)','朝鮮の両班の家の母屋',B=>{base(B,16.6,10.6,1.4);frame(B,5,3,3,3.4,1.4,{front:'door'});roof(B,15,9,{type:'kiri',ov:2,pitch:.72,lift:.6,y:5.55})});
part('mnE_M_wing','屋敷の脇の棟','6×10mの柱の脇の棟(+X が前庭)、切妻の瓦屋根(高さ7m)','四合院の廂房と武家屋敷の脇の棟',B=>wingE(B,6,10));
part('mnE_M_court','屋敷の前庭','22×12mの砂利と十字の石の道と木2本','屋敷の前庭(院子)',B=>{box(B,GV,22,.06,12,0,0,0);box(B,'pave_rect',2,.08,12,0,0,0);box(B,'pave_rect',22,.08,2,0,0,0);tree(B,-3,-3);tree(B,3,-3)});
part('mnE_wall_side','屋敷の脇の築地塀(30m)','長さ30mの築地塀','屋敷の塀',B=>tsuiji(B,30));
part('mnE_wall_back','屋敷の奥の築地塀(24m)','長さ24mの築地塀','屋敷の塀',B=>tsuiji(B,24,{ax:'x'}));
part('mnE_L_gate_jp','大名屋敷の長屋門','32m の長屋門、寄棟の瓦屋根(高さ6m)','大名屋敷の長屋門',B=>gateNaga(B,32));
part('mnE_L_gate_cn','王府の楼門','真ん中に上の階のある門と左右の塀(幅32m・高さ13m)','北京の王府の門',B=>gateRo(B,32));
part('mnE_L_gate_kr','大きな韓屋の高い門','32m の表の棟と真ん中の高い門(高さ8.5m)','朝鮮の大きな両班の家と宮の門',B=>gateSosul(B,32));
part('mnE_L_main','大きな屋敷の主屋(裳階つき)','21×12mの柱の主屋(7×4間)と基壇、裳階と入母屋の二重の瓦屋根(高さ16m)','大名屋敷の御殿・王府の殿',B=>office(B,{nx:7,nz:4,b:3,type:'iri',moko:true}));
part('mnE_L_main2','大きな屋敷の主屋(裳階と寄棟)','21×12mの柱の主屋と基壇、裳階と寄棟の二重の瓦屋根(高さ16m)','大名屋敷の御殿・王府の殿',B=>office(B,{nx:7,nz:4,b:3,type:'yose',moko:true}));
part('mnE_L_wing','大きな屋敷の脇の棟','6×12mの柱の脇の棟(+X が前庭)、切妻の瓦屋根(高さ7m)','王府の廂房と大名屋敷の長局',B=>wingE(B,6,12));
part('mnE_L_court','大きな屋敷の前庭','24×14mの白い砂利と石の道','大きな屋敷の前庭',B=>{box(B,GV,24,.06,14,0,0,0);box(B,'pave_rect',2.4,.08,14,0,0,0)});
part('mnE_L_garden','大きな屋敷の奥の庭','30×10mの庭、池と赤い橋と石と松と石灯籠','大名庭園の小さな形',B=>niwa(B,{w:30,d:10,big:true}));
part('mnE_L_wall_side','大きな屋敷の脇の築地塀(41.5m)','長さ41.5mの築地塀','屋敷の塀',B=>tsuiji(B,41.5));
part('mnE_L_wall_back','大きな屋敷の奥の築地塀(34m)','長さ34mの築地塀','屋敷の塀',B=>tsuiji(B,34,{ax:'x'}));

// ==================== 守り ====================
part('bkE_M_gate_jp','番所の長屋門','24m の長屋門、寄棟の瓦屋根(高さ6m)','江戸の番所と陣屋の門',B=>gateNaga(B,24));
part('bkE_M_gate_ro','兵営の楼門(中)','真ん中に上の階のある門と左右の塀(幅24m・高さ13m)','中国と朝鮮の兵営の門',B=>gateRo(B,24));
part('bkE_L_gate_jp','大きな兵営の長屋門','34m の長屋門、寄棟の瓦屋根(高さ6m)','陣屋の長屋門',B=>gateNaga(B,34));
part('bkE_L_gate_ro','大きな兵営の楼門','真ん中に上の階のある門と左右の塀(幅34m・高さ13m)','中国と朝鮮の兵営の門',B=>gateRo(B,34));
part('bkE_bay','兵の長屋の一間','幅8m・長さ5mの長屋(漆喰と腰板・+X の板戸と格子窓)、切妻の瓦屋根(高さ5.6m)','江戸の番所の長屋と兵営',B=>nagaya(B));
part('bkE_M_yard','番所の庭の一間','16m幅・長さ5mの白い砂利、外の端に築地塀','番所の庭',B=>{box(B,GV,16,.06,5,0,0,0);const B2={two:(k,a,b,c)=>B.two(k,[a[0]+7.55,a[1],a[2]],[b[0]+7.55,b[1],b[2]],[c[0]+7.55,c[1],c[2]]),push:(k,a,b,c,r)=>B.push(k,[a[0]+7.55,a[1],a[2]],[b[0]+7.55,b[1],b[2]],[c[0]+7.55,c[1],c[2]],r?[r[0]+7.55,r[1],r[2]]:r),g:B.g};tsuiji(B2,4.98)});
part('bkE_L_yard','兵営の練兵場の一間','18m幅・長さ5mの土の練兵場','兵営の練兵場',B=>box(B,'road_dirt',18,.06,5,0,0,0));
part('bkE_tower','火の見櫓(望楼)','木の4本柱と筋かいの櫓(高さ11m)、見張りの台と半鐘と宝形の屋根(高さ15m)','江戸の火の見櫓',B=>watch(B));
part('bkE_M_back','番所の武器蔵','24×6mの2階の土蔵(+Z の扉2つ)','番所の武器蔵',B=>{box(B,WL,24,7,6,0,0,0);box(B,'roof_dark',24.05,1.3,6.05,0,0,0);for(const x of[-6,6]){onZ(B,'roof_dark',3,1,x,0,rect(2,2.8));onZ(B,GP,3.02,1,x,0,rect(1.6,2.5))}roof(B,24,6,{type:'kiri',ov:.7,pitch:.6,lift:.1,y:7,gk:WL})});
part('bkE_L_back','兵営の武器蔵','34×6mの2階の土蔵(+Z の扉3つ)','兵営の武器蔵',B=>{box(B,WL,34,7,6,0,0,0);box(B,'roof_dark',34.05,1.3,6.05,0,0,0);for(const x of[-10,0,10]){onZ(B,'roof_dark',3,1,x,0,rect(2,2.8));onZ(B,GP,3.02,1,x,0,rect(1.6,2.5))}roof(B,34,6,{type:'kiri',ov:.7,pitch:.6,lift:.1,y:7,gk:WL})});

// ==================== 学び ====================
part('lnE_M_gate_jp','藩校の門(薬医門)','切妻の瓦屋根の門と左右の築地塀(幅24m)','閑谷学校の門',B=>gateYaku(B,24));
part('lnE_M_gate_cn','書院の牌楼','木の3つの間の牌楼と小さな屋根、左右の赤い塀(幅24m・高さ8m)','中国の孔子廟の棂星門と牌楼',B=>paifang(B,24));
part('lnE_M_gate_kr','書院の高い門','24m の表の棟と真ん中の高い門(高さ8.5m)','朝鮮の書院(陶山書院)の門',B=>gateSosul(B,24));
part('lnE_M_hall','書院の講堂','15×9mの柱の講堂(5×3間)と基壇、入母屋の瓦屋根(高さ11m)','閑谷学校の講堂・書院の明倫堂',B=>office(B,{nx:5,nz:3,b:3,type:'iri'}));
part('lnE_M_hall2','書院の講堂(寄棟)','15×9mの柱の講堂と基壇、寄棟の瓦屋根(高さ10.5m)','書院の明倫堂',B=>office(B,{nx:5,nz:3,b:3,type:'yose'}));
part('lnE_M_dorm','書院の学生の棟','6×10mの柱の棟(+X が前庭)、切妻の瓦屋根(高さ7m)','書院の東斎と西斎',B=>wingE(B,6,10));
part('lnE_M_court','書院の前庭','22×12mの砂利と石の道と木2本','書院の前庭',B=>{box(B,GV,22,.06,12,0,0,0);box(B,'pave_rect',2,.08,12,0,0,0);tree(B,-3,0,5);tree(B,3,0,5)});
part('lnE_L_gate_jp','学問所の門(長屋門)','34m の長屋門、寄棟の瓦屋根(高さ6m)','昌平坂学問所の門',B=>gateNaga(B,34));
part('lnE_L_gate_cn','国子監の牌楼','木の3つの間の牌楼と小さな屋根、左右の赤い塀(幅34m・高さ8m)','北京の国子監の牌楼',B=>paifang(B,34));
part('lnE_L_gate_kr','大きな書院の高い門','34m の表の棟と真ん中の高い門(高さ8.5m)','朝鮮の成均館の門',B=>gateSosul(B,34));
part('lnE_L_hall','学問所の大成殿(裳階つき)','21×12mの柱の大殿(7×4間)と基壇、裳階と入母屋の二重の瓦屋根(高さ16m)','孔子廟の大成殿・昌平坂学問所の聖堂',B=>office(B,{nx:7,nz:4,b:3,type:'iri',moko:true}));
part('lnE_L_hall2','学問所の大成殿(裳階と寄棟)','21×12mの柱の大殿と基壇、裳階と寄棟の二重の瓦屋根(高さ16m)','孔子廟の大成殿(廡殿)',B=>office(B,{nx:7,nz:4,b:3,type:'yose',moko:true}));
part('lnE_L_lib','学問所の書庫の楼(尊経閣)','10×7mの2階の楼と基壇、裳階と入母屋の屋根(高さ13.5m)','孔子廟の尊経閣',B=>lou(B,{nx:3,nz:2,b:3.2}));
part('lnE_L_dorm','学問所の学生の棟','6×12mの柱の棟(+X が前庭)、切妻の瓦屋根(高さ7m)','国子監の六堂',B=>wingE(B,6,12));
part('lnE_L_court','学問所の前庭','24×13mの白い砂利と石の道と木2本','学問所の前庭',B=>{box(B,GV,24,.06,13,0,0,0);box(B,'pave_rect',2.4,.08,13,0,0,0);tree(B,-6,0,6);tree(B,6,0,6)});
part('lnE_wall_side','書院の脇の築地塀(30m)','長さ30mの築地塀','書院の塀',B=>tsuiji(B,30));
part('lnE_wall_back','書院の奥の築地塀(24m)','長さ24mの築地塀','書院の塀',B=>tsuiji(B,24,{ax:'x'}));
part('lnE_L_wall_side','学問所の脇の築地塀(41.5m)','長さ41.5mの築地塀','学問所の塀',B=>tsuiji(B,41.5));
part('lnE_L_wall_back','学問所の奥の築地塀(34m)','長さ34mの築地塀','学問所の塀',B=>tsuiji(B,34,{ax:'x'}));

// ==================== 催し ====================
part('spE_M_kabuki','芝居小屋','18×22mの板壁の小屋(高さ7m)、表の櫓と幕・暖簾と提灯・色とりどりの幟5本(高さ12m)','江戸の芝居小屋(中村座)',B=>kabuki(B,{w:18,d:22,big:false}));
part('spE_M_xitai','戯台の院','18×22mの塀の院、奥の高い台の上の開いた舞台と入母屋の屋根、左右の観客の回廊(高さ11m)','中国の会館の戯台',B=>xitai(B,{w:18,d:22,big:false}));
part('spE_M_kabuki2','芝居小屋(寄棟)','18×22mの板壁の小屋と寄棟の屋根、表の櫓と幕・暖簾と提灯・幟5本(高さ12m)','大坂の芝居小屋',B=>kabuki(B,{w:18,d:22,big:false,rt:'yose'}));
part('spE_M_xitai2','戯台の院(寄棟の舞台)','18×22mの塀の院、奥の高い台の上の寄棟の舞台、左右の観客の回廊(高さ10m)','中国の会館の戯台',B=>xitai(B,{w:18,d:22,big:false,rt:'yose'}));
part('spE_M_plaza','芝居の前の広場(中)','20×4mの敷石','芝居小屋の前',B=>box(B,'pave_rect',20,.06,4,0,0,0));
part('spE_L_kabuki','大芝居','28×34mの板壁の大きな小屋(高さ9m)、表の櫓と幕・暖簾と提灯・幟8本(高さ17m)','江戸三座の大芝居',B=>kabuki(B,{w:28,d:34,big:true}));
part('spE_L_xilou','戯楼の院','28×34mの院、奥の2階の舞台の楼と二重の屋根、左右の2階の観客の回廊(高さ15m)','北京の正乙祠の戯楼と会館の戯楼',B=>xitai(B,{w:28,d:34,big:true}));
part('spE_L_kabuki2','大芝居(寄棟)','28×34mの板壁の大きな小屋と寄棟の屋根、表の櫓と幕・幟8本(高さ17m)','大坂の大芝居',B=>kabuki(B,{w:28,d:34,big:true,rt:'yose'}));
part('spE_L_xilou2','戯楼の院(寄棟の舞台の楼)','28×34mの院、奥の2階の舞台の楼と寄棟の屋根、左右の2階の観客の回廊(高さ15m)','会館の戯楼',B=>xitai(B,{w:28,d:34,big:true,rt:'yose'}));
part('spE_L_plaza','芝居の前の広場(大)','30×5mの敷石','大芝居の前',B=>box(B,'pave_rect',30,.06,5,0,0,0));

export const TOWNBIG_KIT9_IDS=['mnE_M_gate_jp','mnE_M_gate_cn','mnE_M_gate_kr','mnE_M_main_jp','mnE_M_main_cn','mnE_M_main_kr','mnE_M_wing','mnE_M_court','mnE_wall_side','mnE_wall_back',
 'mnE_L_gate_jp','mnE_L_gate_cn','mnE_L_gate_kr','mnE_L_main','mnE_L_wing','mnE_L_court','mnE_L_garden','mnE_L_wall_side','mnE_L_wall_back',
 'bkE_M_gate_jp','bkE_M_gate_ro','bkE_L_gate_jp','bkE_L_gate_ro','bkE_bay','bkE_M_yard','bkE_L_yard','bkE_tower','bkE_M_back','bkE_L_back',
 'lnE_M_gate_jp','lnE_M_gate_cn','lnE_M_gate_kr','lnE_M_hall','lnE_M_dorm','lnE_M_court','lnE_L_gate_jp','lnE_L_gate_cn','lnE_L_gate_kr','lnE_L_hall','lnE_L_lib','lnE_L_dorm','lnE_L_court','lnE_wall_side','lnE_wall_back','lnE_L_wall_side','lnE_L_wall_back',
 'spE_M_kabuki','spE_M_xitai','spE_M_plaza','spE_L_kabuki','spE_L_xilou','spE_L_plaza','mnE_M_main_jp2','mnE_M_main_cn2','mnE_M_main_kr2','mnE_L_main2','lnE_M_hall2','lnE_L_hall2','spE_M_kabuki2','spE_M_xitai2','spE_L_kabuki2','spE_L_xilou2'];
