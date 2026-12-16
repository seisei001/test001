# Poly Haven(polyhaven.com・CC0)の素材絵を、城と家と同じ素材絵の置き場に入れる(12-17・項目 m-townparts「街の物」)。
# 取り出し元: GitHub の zuujis-cc0/polyhaven-textures-*(Poly Haven の CC0 の絵をそのまま置いた写し。1k の diff=色の絵)。
# 使い方: python3 -I castle_tex_polyhaven.py <diff_1k を <名前>.jpg で置いた所> <assets/castle/tex> [1|2]
# 1 = 第1回(12-17 道・広場・空き地)、2 = 第2回(12-17 塀・岸壁・倉・畑・水辺)。
# Poly Haven の絵ははじめから上下左右がつながるので、大きさを合わせるだけ(色は変えない)。
import sys
from PIL import Image
SRC=sys.argv[1]; OUT=sys.argv[2]; BATCH=sys.argv[3] if len(sys.argv)>3 else '1'
C=[('cobblestone_floor_08','road_cobble',1024,'灰色の石畳(道)'),
   ('patterned_cobblestone','pave_fan',1024,'扇形に敷いた石畳(広場)'),
   ('large_grey_tiles','flag_grey',512,'灰色の大きな敷石(広場)'),
   ('marble_01','ashlar_cream',512,'白亜の切石(淡いクリーム色)'),
   ('monastery_stone_floor','flag_rough',512,'不揃いの平石の敷石'),
   ('rectangular_paving','pave_rect',512,'長方形の敷石'),
   ('stony_dirt_path','road_dirt',512,'小石まじりの土の道'),
   ('grass_path_2','path_grass',512,'草の生えた踏み分け道'),
   ('gravel_floor','gravel',512,'砂利'),
   ('sparse_grass','lot_grass',512,'まばらな草地(空き地)'),
   ('raked_dirt','lot_dirt',512,'ならした土(空き地)'),
   ('withered_grass','lot_dry',512,'枯れ草の地面(空き地)'),
   ('medieval_blocks_05','stone_rough',512,'不揃いの石積み(橋・岸壁)')]
C2=[('old_stone_wall','wall_dry',512,'空積みの石垣(区画の塀)'),
   ('mossy_stone_wall','wall_mossy',512,'苔むした石の塀'),
   ('rustic_stone_wall','quay_block',512,'大きな切石の積み(岸壁)'),
   ('worn_mossy_plasterwall','plaster_worn',512,'古びた白い塗り壁(塀・倉)'),
   ('weathered_planks','plank_fence',512,'風雨にさらされた縦板(板塀)'),
   ('weathered_plank_siding','plank_siding',512,'横板の下見張り(倉・納屋)'),
   ('wooden_gate','gate_plank',512,'鋲を打った板戸(倉の戸)'),
   ('grey_roof_tiles_02','roof_slate_grey',512,'灰色の石の屋根板'),
   ('wooden_barrel','barrel',512,'樽の板と箍'),
   ('farm_furrows','farm_furrow',512,'畝のある畑'),
   ('farm_soil','farm_soil',512,'耕した畑の土'),
   ('mossy_cobblestone','road_mossy',512,'苔の生えた石畳(古い道)'),
   ('grassy_cobblestone','road_grassy',512,'草の生えた平石の道'),
   ('dry_river_pebbles','shore_pebble',512,'川原の小石'),
   ('river_small_rocks','riverbed',512,'川底の小石と砂'),
   ('damp_sand','sand_damp',512,'湿った砂(水際)'),
   ('wood_chips','yard_chips',512,'木屑の地面(作業場)'),
   ('medieval_wood','palisade',512,'丸太を並べた柵')]
for s,k,sz,lab in (C2 if BATCH=='2' else C):
    im=Image.open(f'{SRC}/{s}.jpg').convert('RGB')
    if im.size[0]!=sz: im=im.resize((sz,sz),Image.LANCZOS)
    im.save(f'{OUT}/castle_{k}.jpg',quality=86); print(s,k,sz,lab)
