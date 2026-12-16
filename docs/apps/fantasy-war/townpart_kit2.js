// 街の家以外の部品 第2回(12-17・項目 m-townparts・仕様 parts_spec.html 0-12-10)。
// ユーザー 12-17 08:10「どんどん進めて」。作る順(06:46)の ② D 区画の塀・柵・生け垣 ③ B 広場の物 ④ E 仕事の建物・F 小物 と、C 水辺(岸壁・桟橋・水面)、G 地面の種類を足す。
// 材料キーは共通の表(parts_common.js)のものだけ。新しい絵は Poly Haven(CC0)と、画像を作るAIで作った水面(assets/castle/tex/CREDITS.md)。
// 原点=地面の真ん中・表=+Z・単位m。線に沿って並べる物(塀・岸壁・桟橋)は長さの向きが Z。並べ方は townpart_class.js。
import {box,rod,ring,plate,X,Y,part} from './fantasy_kit1.js';
import {ROADS,SEG,ROAD_H,JUNC_H,FILL_H,TILE} from './townpart_kit1.js';
const Z=[0,0,1],DN=[0,0,-1];
const quad=(B,k,a,b,c,d)=>{B.two(k,a,b,c);B.two(k,a,c,d)};
const rect=(w,h)=>[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];

// ==================== G 地面の種類を足す ====================
// 道: 苔の生えた石畳(古い道・幅3/6m)と草の生えた平石の道(幅3m)。道のクラス(RoadClass)は ROADS の表を引くので、表に足すだけで使える。
const ROADS2={mossy:{mat:'road_mossy',w:[3,6],n:'苔の生えた古い石畳'},grassy:{mat:'road_grassy',w:[3],n:'草の生えた平石の道'}};
Object.assign(ROADS,ROADS2);
for(const kind in ROADS2){const R=ROADS2[kind];for(const w of R.w){
 part('tp_g_'+kind+w,R.n+'(幅'+w+'m・長さ4m)','道の1区切り。道の線に沿って4mごとに並べる','中世の街の道(Poly Haven の写真の素材)',B=>box(B,R.mat,w,ROAD_H,SEG,0,0,0));
 part('tp_x_'+kind+w,R.n+'の交差点(幅'+w+'m)','道の折れ目と交わる所に置く四角','中世の街の道',B=>box(B,R.mat,w,JUNC_H,w,0,0,0))}}
// 敷き物: 畑(畝・耕した土)・水辺(川原の小石・湿った砂・川底)・作業場(木屑)・古い石畳。敷き物のクラス(FillClass)は 'tp_f_'+材料 を並べる
export const FILLS2={farm_furrow:'畝のある畑',farm_soil:'耕した畑の土',shore_pebble:'川原の小石',sand_damp:'湿った砂',riverbed:'川底の小石と砂',
 yard_chips:'木屑の地面',road_mossy:'苔の生えた石畳',road_grassy:'草の生えた平石'};
for(const m in FILLS2)part('tp_f_'+m,FILLS2[m]+'(2m四方)','広場・空き地・畑・水辺を埋める敷き物','畑と水辺と作業場(Poly Haven の写真の素材)',B=>box(B,m,TILE,FILL_H,TILE,0,0,0));
// 水面: 4m四方の平らな面(上下とも見える)。置く高さは水のクラスが決める(岸の上=0 から 1.5m 下が既定)
export const WATER_TILE=4;
part('tp_water4','水面(4m四方)','川・池の水面。水のクラスが川の多角形の中に4mごとに並べる','川の水面(画像を作るAIで作った絵)',B=>plate(B,'water_tex',rect(4,4),[0,0,0],X,DN));

// ==================== D 区画の縁: 塀・柵・生け垣(1区切り=長さ2m) ====================
// 手本: ヨーロッパの村の空積みの石垣(高さ 約1.1m・厚さ 約0.6m・上に平たい石)/地中海の白い塗り塀(高さ 約2m・笠に瓦)/
// 板塀(柱と貫に縦板)/生け垣(高さ 約1.3m・刈り込んだ四角)/丸太の柵(先を尖らせた丸太を並べる)。
export const FENCE_SEG=2;
part('tp_wall_dry2','空積みの石垣(長さ2m)','石を積んだだけの低い塀(高さ1.1m・厚さ0.6m)と上の平たい石','ヨーロッパの村の石垣',B=>{
 box(B,'wall_dry',.6,1.05,2,0,0,0);box(B,'wall_dry|0.85',.72,.14,2,0,1.05,0,0,'')});
part('tp_wall_dry_pier','石垣の角の石柱','石垣の角・端・門の脇に立てる四角い石積み(0.8m角・高さ1.35m)','ヨーロッパの村の石垣',B=>{
 box(B,'wall_dry',.8,1.2,.8,0,0,0);box(B,'ashlar_cream',.9,.15,.9,0,1.2,0,0,'')});
part('tp_wall_plaster2','白い塗り塀(長さ2m)','石の腰(高さ0.4m)の上の白い塗り壁(高さ2.0m・厚さ0.4m)と、笠の小さな石の屋根板','地中海の街の白い塀',B=>{
 box(B,'stone_rough',.5,.4,2,0,0,0);box(B,'plaster_worn',.4,1.6,2,0,.4,0);
 [-1,1].forEach(s=>quad(B,'roof_slate_grey',[s*.38,2.0,-1],[s*.38,2.0,1],[0,2.22,1],[0,2.22,-1]))});
part('tp_wall_plaster_pier','白い塀の角の柱','塀の角・端・門の脇の太い柱(0.7m角・高さ2.4m)と切石の笠','地中海の街の白い塀',B=>{
 box(B,'stone_rough',.8,.4,.8,0,0,0);box(B,'plaster_worn',.7,1.85,.7,0,.4,0);box(B,'ashlar_cream',.85,.15,.85,0,2.25,0,0,'')});
part('tp_fence_plank2','板塀(長さ2m)','真ん中の柱・上下の貫・縦板(高さ1.6m)','村の板塀',B=>{
 box(B,'timber',.14,1.7,.14,0,0,0,0,'');[.3,1.3].forEach(y=>box(B,'timber',.08,.1,2,-.11,y,0,0,''));
 plate(B,'plank_fence',[[-1,.05],[1,.05],[1,1.65],[-1,1.65]],[-.16,0,0],Z,Y)});
part('tp_fence_post','板塀の角の柱','板塀の角と端に立てる太い柱(高さ1.8m)','村の板塀',B=>box(B,'timber',.18,1.8,.18,0,0,0,0,''));
part('tp_hedge2','生け垣(長さ2m)','刈り込んだ低木の垣(高さ1.35m・厚さ0.9m)。上は少し細い','ヨーロッパの庭の生け垣',B=>{
 box(B,'leaf',.9,1.15,2,0,0,0);box(B,'leaf|0.9',.7,.2,2,0,1.15,0,0,'')});
part('tp_hedge_end','生け垣の角','生け垣の角と端の四角い塊(1m角)','ヨーロッパの庭の生け垣',B=>{box(B,'leaf',1,1.2,1,0,0,0);box(B,'leaf|0.9',.8,.2,.8,0,1.2,0,0,'')});
part('tp_palisade2','丸太の柵(長さ2m)','先を尖らせた丸太8本(径0.24m・高さ2.4m)と裏の横木','村の丸太の柵',B=>{
 for(let i=0;i<8;i++){const z=-.875+.25*i;ring(B,'palisade',.12,.12,0,2.2,6,{cz:z});ring(B,'palisade|0.85',.12,.01,2.2,2.45,6,{cz:z})}
 [.5,1.7].forEach(y=>box(B,'timber',.14,.16,2,-.18,y,0,0,''))});
// 門(幅3mの口に置く): 両脇の柱・横木と小さな屋根・板の両開きの戸。どの塀にも合う
part('tp_gate3','木の両開きの門(幅3m)','両脇の柱(高さ2.7m)・上の横木と小さな石の屋根板・鋲を打った板の戸2枚','ヨーロッパの屋敷と農家の門',B=>{
 [-1,1].forEach(s=>box(B,'timber',.25,2.7,.25,0,0,s*1.6,0,''));box(B,'timber',.3,.25,3.6,0,2.7,0,0,'');
 [-1,1].forEach(s=>{box(B,'gate_plank',.1,2.3,1.48,0,.05,s*.76);rod(B,'timber',[.08,.3,s*1.45],[.08,2.1,s*.08],.08,.06)});
 [-1,1].forEach(s=>quad(B,'roof_slate_grey',[s*.55,2.85,-2],[s*.55,2.85,2],[0,3.15,2],[0,3.15,-2]))});

// ==================== C 水辺: 岸壁・石段・係船柱・木の桟橋 ====================
// 手本: ヨーロッパの川港の石の岸壁(大きな切石の積み・切石の縁石・水へ下りる石段・係船柱)。
// 置き方: 岸の上の地面=0、水面=-1.5、川底=-3.0。長さの向き Z、水は +X の側。原点は岸の縁(水側の上の角)。
export const QUAY={seg:4,water:-1.5,bed:-3.0};
part('tp_quay4','石の岸壁(長さ4m)','大きな切石の壁(高さ3m・厚さ1.5m)・切石の縁石・岸の上の敷石の帯(幅3m)','ヨーロッパの川港の岸壁',B=>{
 box(B,'quay_block',1.5,3.0,4,-.75,-3.0,0);box(B,'ashlar_cream',.7,.22,4,-.25,-.16,0,0,'');box(B,'flag_grey',3.9,FILL_H,4,-2.05,0,0)});
part('tp_quay_steps4','岸壁の石段(長さ4m)','岸壁の前に張り出し、水の中へ下りる石段(幅1.2m・10段)','ヨーロッパの川港の石段',B=>{
 for(let i=0;i<10;i++){const top=-.15*(i+1);box(B,i%2?'quay_block':'quay_block|0.94',1.2,top+3.0,.4,.6,-3.0,-1.8+.4*i)}});
part('tp_bollard','係船柱','船の綱をかける低い石の柱(径0.4m・高さ0.6m)','川港の係船柱',B=>{
 ring(B,'granite',.2,.17,0,.5,10);ring(B,'granite|0.9',.17,.24,.5,.62,10,{cap:true})});
part('tp_jetty4','木の桟橋(長さ4m)','杭4本(川底から)・梁・両脇の X の筋かい・板の床(幅2.4m)。床は岸の上と同じ高さ','川の木の桟橋',B=>{
 [-1,1].forEach(s=>[-1.6,1.6].forEach(z=>box(B,'timber',.25,3.0,.25,s*1.05,-3.0,z,0,'')));
 [-1,1].forEach(s=>{rod(B,'timber',[s*1.2,-2.6,-1.45],[s*1.2,-.45,1.45],.1,.1);rod(B,'timber',[s*1.2,-2.6,1.45],[s*1.2,-.45,-1.45],.1,.1)});
 [-1,1].forEach(s=>box(B,'timber',.2,.25,4,s*1.05,-.33,0,0,''));box(B,'plank',2.4,.08,4,0,-.08,0)});

// ==================== B 広場と通りの物(素材の絵で作り直した物) ====================
// 今ある小物(town_parts.js の噴水・街灯・道しるべなど)は色だけの古い作り。こちらは写真の素材の絵を貼った部品(名前は tp_ で別)。
part('tp_trough','石の水槽(馬の水飲み)','切石をくり抜いた長い水槽(2.4×0.8m・高さ0.75m)と水','ヨーロッパの村の水槽',B=>{
 [-1,1].forEach(s=>box(B,'ashlar_cream',2.4,.75,.15,0,0,s*.325));[-1,1].forEach(s=>box(B,'ashlar_cream',.15,.75,.5,s*1.125,0,0));
 box(B,'ashlar_cream|0.9',2.1,.2,.5,0,0,0);plate(B,'water_tex',rect(2.1,.5),[0,.6,0],X,DN)});
part('tp_bench_stone','石の腰かけ','切石の板(長さ2m)を2つの台に載せた腰かけ(高さ0.45m)','広場の石の腰かけ',B=>{
 [-1,1].forEach(s=>box(B,'ashlar_cream|0.92',.4,.33,.4,s*.7,0,0));box(B,'ashlar_cream',2,.12,.5,0,.33,0)});
part('tp_bench_wood','木の長椅子','板の座面と背もたれ・脚(長さ1.8m)','通りの木の長椅子',B=>{
 [-1,1].forEach(s=>{box(B,'timber',.1,.42,.4,s*.75,0,0,0,'');box(B,'timber',.08,.5,.08,s*.75,.42,-.17,0,'')});
 box(B,'plank',1.8,.08,.45,0,.42,0);box(B,'plank',1.8,.3,.08,0,.62,-.2)});
part('tp_lamp_post','鉄の街灯','黒い鉄の柱(高さ3.2m)・腕木・ガラスのランタン','ヨーロッパの街灯',B=>{
 ring(B,'dark',.11,.11,0,.3,8);ring(B,'dark',.05,.05,.3,3.2,8);rod(B,'dark',[0,2.9,0],[.45,2.95,0],.05,.05);
 box(B,'glass',.24,.3,.24,.45,2.55,0,0,'');box(B,'brass',.3,.06,.3,.45,2.85,0,0,'');box(B,'brass',.28,.04,.28,.45,2.51,0,0,'')});
part('tp_barrel','樽','板と箍の樽(径0.75m・高さ0.9m)','店先と倉の樽',B=>{
 ring(B,'barrel',.32,.38,0,.45,12);ring(B,'barrel',.38,.32,.45,.9,12);plate(B,'plank',[...Array(12)].map((_,i)=>[.32*Math.cos(i*Math.PI/6),.32*Math.sin(i*Math.PI/6)]),[0,.9,0],X,DN)});
part('tp_crate','荷箱','板の箱(0.8m角)','店先と倉の荷箱',B=>{box(B,'plank_siding',.8,.8,.8,0,0,0,0,'');box(B,'timber',.84,.08,.84,0,.72,0,0,'')});

// ==================== E 仕事の建物: 倉と作業小屋 ====================
// 倉の手本: ヨーロッパの村の穀物と荷の倉(石の土台・横板の壁・急な切妻の石の屋根板・妻の大戸・上の荷揚げ口と梁)。
// 大きさ 8×12m・壁の高さ4.5m・棟の高さ 土台から7.5m。長さの向き Z、大戸は +Z の妻。
const SH={w:8,d:12,wall:4.5,rise:3.0,base:.6};
part('tp_sh_base','倉の石の土台','荒石の土台(8.4×12.4m・高さ0.6m)と大戸の前の石の段','ヨーロッパの村の倉',B=>{
 box(B,'stone_rough',8.4,SH.base,12.4,0,0,0);box(B,'stone_rough|0.92',3.4,.3,.8,0,0,6.6)});
part('tp_sh_walls','倉の壁','横板の壁(厚さ0.2m・高さ4.5m)・両妻の三角の壁・正面の大戸の口(幅3m・高さ3.4m)・角の柱','ヨーロッパの村の倉',B=>{
 const w=SH.w,d=SH.d,h=SH.wall,t=.2,r=SH.rise;
 [-1,1].forEach(s=>box(B,'plank_siding',t,h,d,s*(w/2-t/2),0,0));box(B,'plank_siding',w-2*t,h,t,0,0,-(d/2-t/2));
 [-1,1].forEach(s=>box(B,'plank_siding',(w-2*t-3)/2,h,t,s*(1.5+(w-2*t-3)/4),0,d/2-t/2));box(B,'plank_siding',3,h-3.4,t,0,3.4,d/2-t/2);
 [-1,1].forEach(z=>plate(B,'plank_siding',[[-w/2,h],[w/2,h],[0,h+r]],[0,0,z*(d/2-t/2)],X,Y));
 plate(B,'dark',[[-1.5,0],[1.5,0],[1.5,3.4],[-1.5,3.4]],[0,0,d/2-t-.02],X,Y);
 [-1,1].forEach(s=>[-1,1].forEach(z=>box(B,'timber',.3,h,.3,s*(w/2-.1),0,z*(d/2-.1),0,'')))});
part('tp_sh_doors','倉の大戸と荷揚げ口','鋲を打った板の大戸2枚(開いた形)・妻の上の荷揚げ口の戸・突き出した荷揚げの梁と綱','ヨーロッパの村の倉',B=>{
 const z=SH.d/2;[-1,1].forEach(s=>box(B,'gate_plank',.1,3.3,1.5,s*(1.5+.05),0,z+.75));
 box(B,'gate_plank',1.4,1.6,.1,0,4.6,z+.02);box(B,'timber',.25,.25,1.6,0,6.5,z+.6,0,'');rod(B,'rope',[0,6.45,z+1.25],[0,4.2,z+1.25],.03,.03)});
part('tp_sh_roof','倉の屋根','急な切妻(約37度)の灰色の石の屋根板・軒の出0.5m・妻の出0.6m・棟の板','ヨーロッパの村の倉',B=>{
 const w=SH.w/2+.5,d=SH.d/2+.6,r=SH.rise+.38;[-1,1].forEach(s=>quad(B,'roof_slate_grey',[s*w,0,-d],[s*w,0,d],[0,r,d],[0,r,-d]));
 box(B,'roof_slate_grey|0.8',.3,.12,2*d,0,r-.05,0,0,'')});
// 作業小屋の手本: 村の片流れの作業小屋(奥の板壁と前の柱・片流れの屋根・木屑の土間・作業台)。6×4m
part('tp_shed','片流れの作業小屋','奥と両脇の横板の壁・前の柱3本と梁・片流れの石の屋根板(前2.6m・奥3.3m)・木屑の土間','村の作業小屋',B=>{
 box(B,'plank_siding',6,3.2,.15,0,0,-1.95);[-1,1].forEach(s=>box(B,'plank_siding',.15,2.8,3.9,s*2.95,0,0));
 [-2.9,0,2.9].forEach(x=>box(B,'timber',.2,2.6,.2,x,0,1.9,0,''));box(B,'timber',6.1,.22,.22,0,2.6,1.9,0,'');
 [-1,1].forEach(s=>rod(B,'timber',[s*.1,2.0,1.9],[s*.9,2.58,1.9],.12,.12));
 quad(B,'roof_slate_grey',[-3.3,2.82,2.4],[3.3,2.82,2.4],[3.3,3.42,-2.3],[-3.3,3.42,-2.3]);
 box(B,'yard_chips',6,FILL_H,4,0,0,0);box(B,'plank',2,.1,.7,1.2,.85,-1.4);[-1,1].forEach(s=>box(B,'timber',.12,.85,.6,1.2+s*.85,0,-1.4,0,''))});

export const TOWNPART_KIT2_IDS=[...Object.keys(ROADS2).flatMap(k=>ROADS2[k].w.flatMap(w=>['tp_g_'+k+w,'tp_x_'+k+w])),...Object.keys(FILLS2).map(m=>'tp_f_'+m),'tp_water4',
 'tp_wall_dry2','tp_wall_dry_pier','tp_wall_plaster2','tp_wall_plaster_pier','tp_fence_plank2','tp_fence_post','tp_hedge2','tp_hedge_end','tp_palisade2','tp_gate3',
 'tp_quay4','tp_quay_steps4','tp_bollard','tp_jetty4','tp_trough','tp_bench_stone','tp_bench_wood','tp_lamp_post','tp_barrel','tp_crate',
 'tp_sh_base','tp_sh_walls','tp_sh_doors','tp_sh_roof','tp_shed'];
export const SHED_SIZE=SH;
