// 街の大きな建物の部品 第14回: 催しの系統・西の族の劇場(50×40m。12-19・項目 m-townparts・仕様 parts_spec.html 0-17-14)。
// ユーザー 12-19「どんどん進めて」。第7回で「劇場は闘技場と同じ区画の大きさで答えられないので後で別に足す」と決めた分。組み方は townbig_mono.js の TheaterWest。
// 劇場の形は2つ(種と文化で選ぶ): ローマの劇場(半円の段の客席・外の2段のアーケード・奥の柱の舞台の壁)/歌劇場(柱の玄関と破風・円い客席の胴・奥の舞台の塔)。
// 手本(文章の資料・形の考え方だけ): オランジュとメリダのローマの劇場・マルケッルス劇場(外のアーケード)/パリのガルニエ宮・ウィーンの歌劇場・ドレスデンのゼンパー歌劇場。
// 材料キー: 壁=stone_cut・飾り=stone_rough・屋根=slate(文化で PAL が塗り替える)・窓=glass・戸=door_wood・開口の暗がり=dark・丸屋根=metal_green。
// 原点: 部品の真ん中の地面・表=+Z・単位m。front=原点から表の端まで(組み方が表の線にそろえる)。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {dome} from './townbig_kit3.js';
import {rect,archP,onZ,onX} from './townbig_kit5.js';
const PI=Math.PI,TAU=2*PI;
const W='stone_cut',TR='stone_rough',R='slate',GL='glass',DR='door_wood',DK='dark',CB='cobble_square',CU='metal_green',GD='brass';// R は玄関の棟の上の屋根の段
// 柱(礎盤・柱身・柱頭)。石の柱は太さの12倍より短く
const col=(B,x,z,y,h,r)=>{box(B,TR,r*2.6,.35,r*2.6,x,y,z);ring(B,W,r,r*.9,y+.35,y+h-.45,10,{cx:x,cz:z});box(B,TR,r*2.8,.45,r*2.8,x,y+h-.45,z)};
// ---- ローマの劇場: 半円の客席(半径23m)・外の2段のアーケード・奥の舞台の壁(幅46m・高さ16m) ----
function roman(B){const Ro=23,H=14,n=24;ring(B,W,Ro,Ro,0,H,n,{a0:0,a1:PI});ring(B,TR,Ro+.3,Ro+.3,H,H+.8,n,{a0:0,a1:PI});
 for(let i=0;i<n;i++){const a=PI*(i+.5)/n,m=Ro*Math.cos(PI/2/n)+.05,u=[-Math.sin(a),0,Math.cos(a)];for(const [y,h] of[[.4,5.4],[7,5.2]])plate(B,DK,archP(2.4,h),[m*Math.cos(a),y,m*Math.sin(a)],u,Y)}
 const T=12,h=(H-1)/T,s=(Ro-1-8)/T;for(let i=0;i<T;i++){const r=Ro-1-i*s,y=H-1-i*h;ring(B,TR,r,r-s,y,y,n,{a0:0,a1:PI,two:true});ring(B,TR,r-s,r-s,y-h,y,n,{a0:0,a1:PI,two:true})}
 ring(B,CB,8,0,.05,.05,16,{a0:0,a1:PI});box(B,W,34,1.4,5,0,0,-2.5);box(B,'plank',34,.08,5,0,1.4,-2.5);box(B,W,46,16,1.6,0,0,-5.8);
 for(let f=0;f<2;f++)for(let i=0;i<8;i++){const x=-17.5+i*5;col(B,x,-4.6,1.4+f*7,6.6,.42)}for(const x of[-10,0,10])onZ(B,DR,-5,1,x,1.4,archP(x?2.4:3.4,x?4:5.2));box(B,TR,46.4,.7,2.4,0,16,-5.6);
 for(const s of[-1,1])box(B,W,4,16,4,s*21,0,-3.4)}
part('th_L_roman','ローマの劇場','半径23mの石の半円の劇場、外に2段のアーケード(高さ14m)、中の12段の客席と半円の舞台前、奥に2段の柱の並ぶ舞台の壁(幅46m・高さ16.7m)','オランジュのローマの劇場とマルケッルス劇場',roman);
// ---- 歌劇場: 柱の玄関と破風(幅32m)・円い客席の胴(半径10m)と緑の丸屋根・奥の舞台の塔(高さ24m) ----
function opera(B){box(B,W,32,14,7,0,0,13.5);for(let f=0;f<2;f++)for(let i=0;i<7;i++){const x=-13.5+i*4.5;onZ(B,GL,17,1,x,1.2+f*6,archP(1.8,f?3.2:4.2))}onZ(B,DR,17.04,1,0,0,rect(3,3.6));
 box(B,TR,32.4,.8,7.4,0,14,13.5);box(B,R,31,1.6,6,0,14.8,13.5);for(const x of[-14,14])box(B,TR,1,2.2,1,x,14.8,16.6);box(B,TR,22,.8,3.6,0,0,18.8);for(let i=0;i<6;i++)col(B,-9.5+i*3.8,19.2,.8,9.6,.55);box(B,TR,22.4,1.2,3.8,0,10.4,18.8);
 plate(B,W,[[-11.2,0],[11.2,0],[0,3.2]],[0,11.6,20.71],X,Y);ring(B,W,10,10,0,16,20);for(let i=0;i<10;i++){const a=PI+PI*(i+.5)/10,m=10*Math.cos(PI/20)+.05;plate(B,GL,archP(1.4,3.6),[m*Math.cos(a),8,m*Math.sin(a)],[-Math.sin(a),0,Math.cos(a)],Y)}
 ring(B,TR,10.4,10.4,16,16.8,20,{cap:true});dome(B,CU,9.4,16.8,{n:20,fin:false});ring(B,GD,.25,.25,25.6,27,6);box(B,W,22,24,6,0,0,-8);box(B,TR,22.4,.8,6.4,0,24,-8);for(const s of[-1,1])onX(B,DR,s*11,s,-8,0,rect(2.4,4))}
part('th_L_opera','歌劇場','幅32mの石の歌劇場、前に柱6本の玄関と三角の破風、2階の窓の並び、半径10mの円い客席の胴と緑の丸屋根、奥に高さ24mの舞台の塔','パリのガルニエ宮とドレスデンのゼンパー歌劇場',opera);
// ---- 前の広場(46×8m): 型 a=噴水・型 b=像の台と灯 ----
part('th_L_plaza_a','劇場の前の広場(噴水)','46×8mの石畳と真ん中の円い噴水','劇場の前の広場',B=>{box(B,CB,46,.06,8,0,0,0);ring(B,W,2.6,2.6,.06,.7,16,{cap:true});ring(B,'water_tex',2.3,2.3,.7,.72,16,{cap:true});ring(B,W,.5,.35,.72,2.4,10);ring(B,W,1.1,1.1,2.4,2.6,12,{cap:true})});
part('th_L_plaza_b','劇場の前の広場(像と灯)','46×8mの石畳、真ん中の台の上の像と、左右の灯4本','劇場の前の広場',B=>{box(B,CB,46,.06,8,0,0,0);box(B,TR,2.4,2.2,2.4,0,0,0);ring(B,GD,.55,.45,2.2,4.4,10);ring(B,GD,.35,0,4.4,5.1,8);
 for(const x of[-15,-8,8,15]){ring(B,'iron',.1,.1,0,2.9,6,{cx:x});ring(B,GL,.3,.3,2.9,3.4,6,{cx:x,cap:true})}});
export const TOWNBIG_KIT14_IDS=Object.freeze(['th_L_roman','th_L_opera','th_L_plaza_a','th_L_plaza_b']);
