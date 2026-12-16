# Poly Haven(polyhaven.com・CC0)の素材絵を、城と家と同じ素材絵の置き場に入れる(12-17・項目 m-townparts「街の物」)。
# 取り出し元: GitHub の zuujis-cc0/polyhaven-textures-*(Poly Haven の CC0 の絵をそのまま置いた写し。1k の diff=色の絵)。
# 使い方: python3 -I castle_tex_polyhaven.py <diff_1k を <名前>.jpg で置いた所> <assets/castle/tex>
# Poly Haven の絵ははじめから上下左右がつながるので、大きさを合わせるだけ(色は変えない)。
import sys
from PIL import Image
SRC=sys.argv[1]; OUT=sys.argv[2]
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
for s,k,sz,lab in C:
    im=Image.open(f'{SRC}/{s}.jpg').convert('RGB')
    if im.size[0]!=sz: im=im.resize((sz,sz),Image.LANCZOS)
    im.save(f'{OUT}/castle_{k}.jpg',quality=86); print(s,k,sz,lab)
