// 街の大きな建物の部品 第8回: 政・交易・宿・東アジアの族(役所・蔵の並びと問屋・旅籠と本陣。12-19・項目 m-townparts・仕様 parts_spec.html 0-17-8)。
// ユーザー 12-19 08:34「続けて」。組み方は townbig_mono.js の CivicEast・TradeEast・InnEast(親の基準クラス「物」の派生)。西の族(0-17-5)と同じく中と大の段。
// 東アジアの形: 塀(築地塀)で囲んだ敷地に、門 → 白い砂利の前庭 → 基壇の上の柱の建物、の並び(役所=日本の奉行所と代官所・中国の衙門・朝鮮の東軒)。
//   交易=表の店(町家・中国の店)と奥へ並ぶ白い漆喰の蔵(土蔵)/宿=2階の旅籠と離れと庭(大は門のある本陣)。
// 材料キー: 瓦=kawara・壁=plaster・柱=paint_red(文化で塗り替える。townbig_mono.js の PAL_E)・木=timber・板戸=gate_plank・格子=shutter_lattice・基壇=stone_cut・砂利=shore_pebble。
// 原点: 部品の真ん中の地面・表=+Z・単位m。屋根の道具 roof(反りのある軒)は townbig_kit2.js の物。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {roof,skirt,frame,base} from './townbig_kit2.js';
const PI=Math.PI,TAU=2*PI,Z=[0,0,1];
const RF='kawara',WL='plaster',PR='paint_red',TM='timber',GP='gate_plank',LT='shutter_lattice',BS='stone_cut',GV='shore_pebble',DK='dark',NR='curtain_blue',RD='roof_dark';
const quad=(B,k,a,b,c,d)=>{B.two(k,a,b,c);B.two(k,a,c,d)};
// 90度回した描き手(x の向きの形を z の向きにする。+X が表の物を作る時に使う)
const rotB=B=>({two(k,a,b,c){B.two(k,[a[2],a[1],-a[0]],[b[2],b[1],-b[0]],[c[2],c[1],-c[0]])},push(k,a,b,c,r){B.push(k,[a[2],a[1],-a[0]],[b[2],b[1],-b[0]],[c[2],c[1],-c[0]],r?[r[2],r[1],-r[0]]:r)},g:B.g});
const rect=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]];
const onZ=(B,k,z,s,x,y,pts)=>plate(B,k,pts,[x,y,z+s*.04],X,Y),onX=(B,k,x,s,z,y,pts)=>plate(B,k,pts,[x+s*.04,y,z],Z,Y);
// 築地塀(z の向きに長い・長さ L・高さ h・瓦の笠)。ax='x' なら x の向き
function tsuiji(B,L,{ax='z',h=2.6}={}){if(ax==='z'){box(B,WL,.9,h,L,0,0,0);box(B,RF,1.5,.35,L+.2,0,h,0);box(B,RF+'|0.6',.4,.3,L+.2,0,h+.35,0);box(B,'stone_rough',1,.4,L,0,0,0)}
 else{box(B,WL,L,h,.9,0,0,0);box(B,RF,L+.2,.35,1.5,0,h,0);box(B,RF+'|0.6',L+.2,.3,.4,0,h+.35,0);box(B,'stone_rough',L,.4,1,0,0,0)}}
// 提灯
const lantern=(B,x,y,z)=>{ring(B,'paint_white',.22,.28,y-.5,y-.25,8,{cx:x,cz:z});ring(B,'paint_white',.28,.22,y-.25,y,8,{cx:x,cz:z,cap:true});box(B,TM,.05,.2,.05,x,y,z)};

// ==================== 政: 役所 ====================
// 門: 長屋門(18m の長い門の棟)・楼門(上に階のある門)・薬医門(小さな門と左右の塀)。表=+Z。w=塀まで含めた幅
function gateNaga(B,w){box(B,WL,w,3.2,4.4,0,0,0);box(B,TM,w+.1,1.2,4.5,0,0,0);box(B,DK,3.4,3,4.6,0,0,0);onZ(B,GP,2.32,1,-.85,0,rect(1.6,2.9));onZ(B,GP,2.32,1,.85,0,rect(1.6,2.9));
 for(let i=0;i<6;i++){const x=-w/2+2+(w-4)*i/5;if(Math.abs(x)<2.5)continue;onZ(B,LT,2.2,1,x,1.8,rect(1.2,.8))}roof(B,w,4.4,{type:'yose',ov:.9,pitch:.62,lift:.25,y:3.2})}
function gateRo(B,w){const seg=(w-9)/2;for(const s of[-1,1]){box(B,WL,seg,2.6,.9,s*(w/2-seg/2),0,0);box(B,RF,seg+.2,.35,1.5,s*(w/2-seg/2),2.6,0)}
 base(B,9.6,6.6,.6);frame(B,3,2,3,3.4,.6,{front:'door'});skirt(B,4.5,3,4.75,1.6,1);box(B,TM,8.4,.6,5.4,0,5.4,0);frame(B,3,2,2.8,2.4,6,{front:'lat'});roof(B,8.4,5.6,{type:'iri',ov:1.8,pitch:.7,lift:.5,y:9.1})}
function gateYaku(B,w){const seg=(w-5)/2;for(const s of[-1,1]){box(B,WL,seg,2.6,.9,s*(w/2-seg/2),0,0);box(B,RF,seg+.2,.35,1.5,s*(w/2-seg/2),2.6,0)}
 for(const s of[-1,1]){box(B,TM,.45,2.9,.45,s*2,0,.3);box(B,PR,.45,.5,.45,s*2,2.9,.3)}for(const s of[-1,1]){box(B,TM,.3,2.9,.3,s*2,0,-1.5);box(B,PR,.3,.5,.3,s*2,2.9,-1.5)}box(B,TM,4.8,.4,2.4,0,3.4,-.6);onZ(B,GP,.32,1,0,0,rect(3.4,2.9));roof(B,4.6,2.4,{type:'kiri',ov:.8,pitch:.75,lift:.15,y:3.8,gk:TM})}
// 役所の本館(柱の建物・基壇)。nx×nz 間・屋根の形
function office(B,{nx,nz,b,type,moko=false}){const W=nx*b,D=nz*b;base(B,W+1.2,D+1.2,.9);frame(B,nx,nz,b,3.6,.9,{front:'door'});box(B,BS,3.6,.5,1.4,0,0,D/2+1.2);
 if(moko){skirt(B,W/2+.4,D/2+.4,5.25,1.6,1.2);box(B,WL,W-2.4,2.4,D-2.4,0,5.25,0);box(B,TM,W-1.8,.5,D-1.8,0,7.6,0);roof(B,W-2.4,D-2.4,{type,ov:2.2,pitch:.72,lift:.55,y:8.1})}
 else roof(B,W,D,{type,ov:2,pitch:.72,lift:.5,y:5.25})}
// 鼓楼(石の台の上の2階の楼と大きな太鼓)
function drumTower(B){box(B,BS,12,5,9,0,0,0);box(B,DK,3.4,3.6,9.1,0,0,0);box(B,BS+'|0.85',12.4,.4,9.4,0,5,0);frame(B,3,2,3.2,3.2,5.4,{front:'lat'});skirt(B,4.8,3.2,9.4,1.8,1.1);
 box(B,TM,8.6,.5,5.8,0,9.4,0);frame(B,3,2,2.8,2.6,9.9,{front:'lat'});ring(B,PR,1.1,1.1,10.4,11.2,12,{cz:0});roof(B,8.4,5.6,{type:'iri',ov:2,pitch:.72,lift:.6,y:13.25})}
part('cvE_gate_naga','役所の長屋門','24m の長い門の棟(漆喰と腰板・真ん中の板戸・格子の窓)、寄棟の瓦屋根(高さ6m)','日本の代官所と武家屋敷の長屋門',B=>gateNaga(B,24));
part('cvE_L_gate_naga','大きな役所の長屋門','32m の長い門の棟、寄棟の瓦屋根(高さ6m)','日本の代官所と武家屋敷の長屋門',B=>gateNaga(B,32));
part('cvE_L_gate_ro','大きな役所の楼門','真ん中に上の階のある門(3間)と左右の築地塀、入母屋の屋根(幅32m・高さ13m)','中国の衙門と朝鮮の官衙の楼門',B=>gateRo(B,32));
part('cvE_gate_ro','役所の楼門','真ん中に上の階のある門(3間)と左右の築地塀、入母屋の屋根(幅24m・高さ13m)','中国の衙門と朝鮮の官衙の楼門',B=>gateRo(B,24));
part('cvE_gate_yaku','役所の薬医門','切妻の瓦屋根の門と左右の築地塀(幅24m・高さ5.5m)','日本の奉行所の薬医門',B=>gateYaku(B,24));
part('cvE_M_hall_iri','役所の本館(入母屋)','15×9mの柱の建物(5×3間)と基壇、入母屋の瓦屋根(高さ11m)','日本の奉行所と中国の衙門の大堂',B=>office(B,{nx:5,nz:3,b:3,type:'iri'}));
part('cvE_M_hall_kiri','役所の本館(切妻)','15×9mの柱の建物(5×3間)と基壇、切妻の瓦屋根(高さ10.5m)','朝鮮の東軒と中国の地方の役所',B=>office(B,{nx:5,nz:3,b:3,type:'kiri'}));
part('cvE_L_hall','大きな役所の本館(裳階つき)','21×12mの柱の建物(7×4間)と基壇、裳階と入母屋の二重の瓦屋根(高さ16m)','中国の府の衙門の大堂',B=>office(B,{nx:7,nz:4,b:3,type:'iri',moko:true}));
part('cvE_L_side','役所の脇の棟','6×15mの柱の建物(2×5間・+X が前庭)、切妻の瓦屋根(高さ7.5m)','衙門の左右の役人の棟',B=>{const W=6,D=15;base(B,W+.8,D+.8,.6);box(B,WL,W-.3,3,D-.3,0,.6,0);for(let j=0;j<=5;j++)for(const s of[-1,1])box(B,PR,.36,3,.36,s*W/2,.6,-D/2+j*3);
 for(let j=0;j<5;j++)onX(B,LT,W/2-.1,1,-D/2+3*(j+.5),.6,rect(2.4,2.6));box(B,TM,W+.4,.5,D+.4,0,3.6,0);roof(rotB(B),D,W,{type:'kiri',ov:1.1,pitch:.62,lift:.2,y:4.1})});
part('cvE_L_drum','役所の鼓楼','12×9m・高さ5mの石の台(真ん中に抜けるアーチ)、上に2階の楼と大きな太鼓、二重の入母屋の屋根(高さ18m)','西安と北京の鼓楼を街の中規模に',B=>drumTower(B));
part('cvE_wall_side','役所の脇の築地塀(28m)','長さ28m・高さ2.6mの漆喰の築地塀と瓦の笠','役所の敷地の塀',B=>tsuiji(B,28));
part('cvE_wall_side_L','大きな役所の脇の築地塀(40m)','長さ40m・高さ2.6mの漆喰の築地塀と瓦の笠','役所の敷地の塀',B=>tsuiji(B,40));
part('cvE_wall_back','役所の奥の築地塀(24m)','長さ24m・高さ2.6mの築地塀','役所の敷地の塀',B=>tsuiji(B,24,{ax:'x'}));
part('cvE_wall_back_L','大きな役所の奥の築地塀(32m)','長さ32m・高さ2.6mの築地塀','役所の敷地の塀',B=>tsuiji(B,32,{ax:'x'}));
part('cvE_court','役所の前庭(白い砂利・中)','22×13mの白い砂利と真ん中の石の道','奉行所の白洲と衙門の前庭',B=>{box(B,GV,22,.06,13,0,0,0);box(B,BS,2,.08,13,0,0,0)});
part('cvE_court_L','役所の前庭(白い砂利・大)','30×18mの白い砂利と真ん中の石の道','衙門の前庭',B=>{box(B,GV,30,.06,18,0,0,0);box(B,BS,2.4,.08,18,0,0,0)});

// ==================== 交易: 蔵の並びと問屋 ====================
// 表の店(棟は X 向き・2階)。jp=町家(格子と虫籠窓と暖簾)・cn=中国の店(赤い柱と2階の欄干)
function shop(B,{w,d,kind}){const hw=w/2,hd=d/2;
 if(kind==='jp'){box(B,TM,w,3,d,0,0,0);for(let i=0;i<Math.round(w/1.8);i++){const x=-hw+.9+i*1.8;if(Math.abs(x)<1.4)continue;onZ(B,LT,hd,1,x,.4,rect(1.6,2.4))}onZ(B,NR,hd+.1,1,0,1.4,rect(2.6,1.4));onZ(B,GP,hd,1,0,0,rect(1.6,1.4));
  skirt(B,hw,hd,2.95,1.1,.6,.1);box(B,WL,w,2.4,d-1,0,3.2,-.5);for(let i=0;i<Math.round(w/2.4);i++)onZ(B,TM,hd-.5,1,-hw+1.2+i*2.4,3.8,rect(1.6,.9));roof(B,w,d-1,{type:'kiri',ov:.8,pitch:.55,lift:.15,y:5.6,gk:WL});
  box(B,TM,3,.8,.15,0,3.3,hd+.6);return}
 box(B,WL,w,3.2,d,0,0,0);for(let i=0;i<=Math.round(w/3);i++)box(B,PR,.4,6.4,.4,-hw+i*w/Math.round(w/3),0,hd+.2);for(let i=0;i<Math.round(w/3);i++){const x=-hw+w*(i+.5)/Math.round(w/3);onZ(B,i===Math.floor(Math.round(w/3)/2)?GP:LT,hd,1,x,0,rect(2.4,2.8))}
 box(B,TM,w+.4,.3,1.6,0,3.2,hd+.6);box(B,WL,w,3,d,0,3.2,0);for(let i=0;i<=24;i++)box(B,PR,.08,.8,.08,-hw+w*i/24,3.5,hd+1.3);box(B,PR,w,.1,.1,0,4.3,hd+1.3);
 for(let i=0;i<Math.round(w/3);i++)onZ(B,LT,hd,1,-hw+w*(i+.5)/Math.round(w/3),3.6,rect(2,2));roof(B,w,d,{type:'kiri',ov:1.2,pitch:.6,lift:.35,y:6.2,gk:WL});for(const x of[-hw/2,hw/2])lantern(B,x,3.1,hd+1.2)}
// 土蔵(棟は X 向き・白い漆喰と黒い腰・鉢巻・扉は +X)。L=奥行き(z)
function kura(B,{w,L,h=6}){box(B,WL,w,h,L,0,0,0);box(B,RD,w+.05,1.2,L+.05,0,0,0);for(let i=0;i<Math.round(w/.6);i++)for(const s of[-1,1])box(B,'paint_white',.08,1.1,.03,-w/2+.3+i*.6,.05,s*(L/2+.03));
 box(B,WL,w+.3,.5,L+.3,0,h-.5,0);onX(B,RD,w/2,1,0,0,rect(1.8,2.6));onX(B,GP,w/2+.02,1,0,0,rect(1.4,2.3));onX(B,RD,w/2,1,0,h-2.2,rect(.9,.9));onX(B,RD,-w/2,-1,0,h-2.2,rect(.9,.9));
 const B2=rotB(B);roof(B2,L,w,{type:'kiri',ov:.6,pitch:.62,lift:.1,y:h,gk:WL})}
part('twE_M_shop_jp','問屋の表の店(町家)','14×8mの2階の町家、格子と暖簾と虫籠窓、表の小屋根と切妻の瓦屋根(高さ8.5m)','京都と近江の商家の町家',B=>shop(B,{w:14,d:8,kind:'jp'}));
part('twE_M_shop_cn','問屋の表の店(中国の店)','14×8mの2階の店、赤い柱と2階の欄干と提灯、切妻の瓦屋根(高さ9.5m)','中国の古い町の商家(平遥・周荘)',B=>shop(B,{w:14,d:8,kind:'cn'}));
part('twE_M_kura','蔵の並びの一間(土蔵)','幅9m・奥行き5mの2階の土蔵、白い漆喰と黒い腰、+X の扉、切妻の瓦屋根(高さ8.5m)','川越と倉敷の蔵の並び',B=>kura(B,{w:9,L:5}));
part('twE_M_lane','蔵の並びの道(一間)','幅5m・長さ5mの石の敷石の道','蔵の並びの裏の道',B=>box(B,'pave_rect',5,.06,5,0,0,0));
part('twE_M_back','蔵の並びの奥の塀','14m幅の築地塀','蔵の奥の塀',B=>tsuiji(B,14,{ax:'x'}));
part('twE_L_shop_jp','大問屋の表の店(町家)','24×9mの2階の大きな町家、真ん中に通り庭の抜ける戸口(高さ9m)','大坂と江戸の大問屋',B=>{shop(B,{w:24,d:9,kind:'jp'});onZ(B,DK,4.55,1,0,0,rect(2.6,2.6))});
part('twE_L_shop_cn','大問屋の表の店(中国の店)','24×9mの2階の大きな店、赤い柱と欄干と提灯(高さ10m)','中国の大きな商家(晋商の大院)',B=>shop(B,{w:24,d:9,kind:'cn'}));
part('twE_L_kura','大問屋の蔵(一間)','幅8m・奥行き5mの2階の土蔵(+X の扉)','大問屋の中庭を囲む蔵',B=>kura(B,{w:8,L:5}));
part('twE_L_court','大問屋の中庭(一間)','8m幅・長さ5mの白い砂利','大問屋の中庭',B=>box(B,GV,8,.06,5,0,0,0));
part('twE_L_backkura','大問屋の奥の大蔵','24×6mの3階の大きな土蔵(+Z の扉2つ)','大問屋の奥の大蔵',B=>{box(B,WL,24,8,6,0,0,0);box(B,RD,24.05,1.4,6.05,0,0,0);box(B,WL,24.3,.5,6.3,0,7.5,0);for(const x of[-6,6]){onZ(B,RD,3,1,x,0,rect(2,2.8));onZ(B,GP,3.02,1,x,0,rect(1.6,2.5))}for(const x of[-9,-3,3,9])onZ(B,RD,3,1,x,5,rect(1,1));roof(B,24,6,{type:'kiri',ov:.7,pitch:.6,lift:.1,y:8,gk:WL})});

// ==================== 宿: 旅籠と本陣 ====================
function inn2(B,{w,d,type}){const hw=w/2,hd=d/2;box(B,TM,w,3,d,0,0,0);for(let i=0;i<Math.round(w/1.8);i++){const x=-hw+.9+i*1.8;if(Math.abs(x)<1.6)continue;onZ(B,LT,hd,1,x,.3,rect(1.6,2.5))}onZ(B,NR,hd+.12,1,0,1.4,rect(3,1.5));onZ(B,GP,hd,1,0,0,rect(2,1.4));
 skirt(B,hw,hd,3,1.3,.7,.15);box(B,WL,w-.6,2.8,d-.6,0,3.3,0);box(B,TM,w+.6,.15,1.2,0,3.4,hd+.3);for(let i=0;i<=Math.round(w/1.2);i++)box(B,TM,.08,.8,.08,-hw+i*w/Math.round(w/1.2),3.55,hd+.85);
 for(let i=0;i<Math.round(w/2.4);i++)onZ(B,LT,hd-.3,1,-hw+1.2+i*2.4,3.7,rect(2,1.9));roof(B,w-.6,d-.6,{type,ov:1.3,pitch:.62,lift:.35,y:6.1});for(const x of[-hw+1,hw-1])lantern(B,x,2.8,hd+1)}
part('inE_M_main_iri','旅籠の母屋(入母屋)','16×9mの2階の旅籠、格子と暖簾と提灯、2階の手すりと入母屋の瓦屋根(高さ10.5m)','東海道の宿場の旅籠',B=>inn2(B,{w:16,d:9,type:'iri'}));
part('inE_M_main_kiri','旅籠の母屋(切妻)','16×9mの2階の旅籠、格子と暖簾と提灯、2階の手すりと切妻の瓦屋根(高さ10m)','中山道の宿場の旅籠',B=>inn2(B,{w:16,d:9,type:'kiri'}));
part('inE_M_annex','旅籠の離れ','8×10mの平屋の離れ(縁側が +X の庭に向く)、寄棟の瓦屋根(高さ5.5m)','旅籠の奥の離れ',B=>{base(B,8.6,10.6,.5);box(B,WL,7,2.6,10,-.5,.5,0);for(let j=0;j<=4;j++)box(B,TM,.24,2.6,.24,4,.5,-5+j*2.5);box(B,TM,1.2,.12,10,3.5,.5,0);for(let j=0;j<4;j++)onX(B,LT,3,1,-5+2.5*(j+.5),.5,rect(2.1,2.4));
 const B2=rotB(B);roof(B2,10,8,{type:'yose',ov:1,pitch:.6,lift:.25,y:3.1})});
function niwa(B,{w,d,big}){box(B,'grass',w,.05,d,0,0,0);const pr=big?3.2:2;ring(B,'shore_pebble',pr+.5,pr+.5,0,.08,14,{cap:true});ring(B,'water',pr,pr,.05,.1,14,{cap:true});
 for(const [x,z,r] of[[pr+1,-1,.6],[-pr-.8,1.2,.5],[1,pr+.9,.45]])ring(B,'stone_rough',r,r*.6,0,r*.9,6,{cx:x,cz:z,cap:true});
 const tx=-w/2+2.2,tz=-d/2+2.2;ring(B,'bark',.25,.18,0,2.4,6,{cx:tx,cz:tz});rod(B,'bark',[tx,1.6,tz],[tx+1.4,2.6,tz+.6],.16,.16);for(const [dx,dy,dz,R0] of[[0,3,0,1.4],[1.4,2.8,.6,1]])ring(B,'leaf',R0,R0*.7,dy,dy+.8,8,{cx:tx+dx,cz:tz+dz,cap:true});
 ring(B,'stone_rough',.35,.35,0,.9,6,{cx:w/2-1.6,cz:d/2-1.6});box(B,'stone_rough',.9,.6,.9,w/2-1.6,.9,d/2-1.6);ring(B,'stone_rough',.6,0,1.5,1.9,4,{cx:w/2-1.6,cz:d/2-1.6,ph:PI/4});
 if(big){box(B,PR,1.2,.3,pr*2+1.4,0,.5,0);for(const s of[-1,1])box(B,PR,.15,.6,pr*2+1.4,s*.55,.8,0)}}
part('inE_M_garden','旅籠の庭','8×10mの庭、池と石と松と石灯籠','旅籠の坪庭と離れの前の庭',B=>niwa(B,{w:8,d:10,big:false}));
part('inE_wall_z','旅籠の脇の築地塀','長さ11.4mの築地塀','宿の敷地の塀',B=>tsuiji(B,11.4));
part('inE_L_wall','本陣の脇の築地塀','長さ37.5mの築地塀','本陣の敷地の塀',B=>tsuiji(B,37.5));
part('inE_L_back','本陣の奥の築地塀','長さ30mの築地塀','本陣の敷地の塀',B=>tsuiji(B,30,{ax:'x'}));
part('inE_wall_back','旅籠の奥の築地塀','長さ17.8mの築地塀','宿の敷地の塀',B=>tsuiji(B,17.8,{ax:'x'}));
part('inE_L_gate','本陣の門','3間の門と左右の築地塀(幅30m)、入母屋の瓦屋根(高さ8.5m)','宿場の本陣の表門',B=>{const w=30,seg=(w-9.6)/2;for(const s of[-1,1]){box(B,WL,seg,2.6,.9,s*(w/2-seg/2),0,0);box(B,RF,seg+.2,.35,1.5,s*(w/2-seg/2),2.6,0)}base(B,9.6,5,.5);frame(B,3,1,3,3.4,.5,{front:'door'});roof(B,9,3,{type:'iri',ov:1.6,pitch:.72,lift:.45,y:4.9})});
part('inE_L_main','本陣の母屋','24×12mの2階の大きな母屋、真ん中の唐破風の玄関と格子と2階の手すり、入母屋の瓦屋根(高さ12.5m)','宿場の本陣(草津宿・関宿)',B=>{inn2(B,{w:24,d:12,type:'iri'});base(B,5,3,.5);for(const s of[-1,1])box(B,PR,.4,3,.4,s*2,.5,8.2);box(B,TM,4.8,.5,3,0,3.5,7.4);
 const N=8;for(let i=0;i<N;i++){const a0=PI*i/N,a1=PI*(i+1)/N,P=(a,s)=>[2.8*Math.cos(a),4.4+.9*Math.sin(a),s];quad(B,RF,P(a0,5.6),P(a1,5.6),P(a1,9),P(a0,9))}});
part('inE_L_wing','本陣の奥の棟','7×16mの平屋の客の棟(縁側が +X の庭に向く)、入母屋の瓦屋根(高さ6.5m)','本陣の上段の間の棟',B=>{base(B,7.6,16.6,.6);box(B,WL,6,3,16,-.5,.6,0);for(let j=0;j<=6;j++)box(B,TM,.26,2.9,.26,3.4,.6,-8+j*16/6);box(B,TM,1.2,.12,16,2.9,.6,0);for(let j=0;j<6;j++)onX(B,LT,2.5,1,-8+16*(j+.5)/6,.6,rect(2.2,2.6));
 const B2=rotB(B);roof(B2,16,7,{type:'iri',ov:1.2,pitch:.62,lift:.3,y:3.6})});
part('inE_L_garden','本陣の庭','16×16mの庭、池と赤い橋と石と松と石灯籠','本陣の奥の庭',B=>niwa(B,{w:16,d:16,big:true}));
part('inE_L_court','本陣の前庭','30×8mの白い砂利と石の道','本陣の門の内の前庭',B=>{box(B,GV,30,.06,8,0,0,0);box(B,BS,2.4,.08,8,0,0,0)});

export const TOWNBIG_KIT8_IDS=['cvE_gate_naga','cvE_gate_ro','cvE_gate_yaku','cvE_L_gate_naga','cvE_L_gate_ro','cvE_wall_back_L','inE_L_wall','inE_L_back','cvE_M_hall_iri','cvE_M_hall_kiri','cvE_L_hall','cvE_L_side','cvE_L_drum','cvE_wall_side','cvE_wall_side_L','cvE_wall_back','cvE_court','cvE_court_L',
 'twE_M_shop_jp','twE_M_shop_cn','twE_M_kura','twE_M_lane','twE_M_back','twE_L_shop_jp','twE_L_shop_cn','twE_L_kura','twE_L_court','twE_L_backkura',
 'inE_M_main_iri','inE_M_main_kiri','inE_M_annex','inE_M_garden','inE_wall_z','inE_wall_back','inE_L_gate','inE_L_main','inE_L_wing','inE_L_garden','inE_L_court'];
export {tsuiji,lantern,gateNaga,gateRo,gateYaku,office,drumTower,shop,kura,inn2,niwa,rotB};
