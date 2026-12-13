# WRAD TEXTURES(wwwriks/wrad-textures, CC0)の継ぎ目なし絵を、城の絵の大きさに合わせる。
# 使い方: python3 castle_tex_wrad.py <wrad-texturesを置いた所> <assets/castle/tex>
# 3x3に並べてから縮めて真ん中を切り出すので、つなぎ目は元のまま途切れない。
import sys
from PIL import Image
SRC=sys.argv[1]; OUT=sys.argv[2]
C=[(1,'bricks2','wall',1024,'切石の壁'),(2,'rocks4','rubble',1024,'丸い石を積んだ荒石'),
   (3,'bricks4','cobble',1024,'大きな敷石の石畳'),(4,'street1','cobble_square',1024,'四角い敷石の石畳'),
   (5,'grass1','grass',512,'草地(土まじり)'),(6,'grass3','grass_lawn',512,'草地(芝)'),
   (7,'bricks3','brick_grey',512,'灰色の煉瓦'),(8,'dirt2','earth',512,'土'),(9,'stone2','rock',512,'岩肌')]
for n,s,k,sz,lab in C:
    im=Image.open(f'{SRC}/seamless/{s}.png').convert('RGB')
    w,h=im.size; t=Image.new('RGB',(w*3,h*3))
    for i in range(3):
        for j in range(3): t.paste(im,(i*w,j*h))
    t=t.resize((sz*3,sz*3),Image.LANCZOS).crop((sz,sz,sz*2,sz*2))
    t.save(f'{OUT}/castle_{k}.jpg',quality=88); print(n,s,k,sz)
