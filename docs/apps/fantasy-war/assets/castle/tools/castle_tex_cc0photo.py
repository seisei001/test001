# 商用利用できる写真(ItsAlf/cc0-textures, CC0)から、継ぎ目のない素材絵の候補を作る。
# 使い方: python3 -I castle_tex_cc0photo.py <写真の置き場> <出力の置き場>
# 写真の置き場の brick.png = ItsAlf/cc0-textures の source/20230916_122556.jpg を向きを直し長辺1000に縮めた物。
# 板と城門は castle_tex_cc0planks.py(板の帯を並べ直す)で作る。
import sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
src, out = sys.argv[1:3]
import importlib.util
spec = importlib.util.spec_from_file_location('h', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hf_tex_lib.py'))
h = importlib.util.module_from_spec(spec); spec.loader.exec_module(h)
# 番号: (写真, 切り出し(左,上,幅), 重ね幅, 置き換える今の絵, 大きさ, 仕上げ)
C = [
 (1, 'brick.png',    (60, 330, 470), 60, 'brick_red', 512, 'strong'),
]
for n, f, (x, y, s), ov, key, size, fin in C:
    im = Image.open(os.path.join(src, f)).convert('RGB').crop((x, y, x + s, y + s))
    a = h.flatten(np.asarray(im).astype(np.float32), *((50, 1.0) if 'strong' in fin else ()))
    if 'dark' in fin: a = a * .6
    o = Image.fromarray(h.seamless(a, ov).astype(np.uint8)).resize((512, 512), Image.LANCZOS)
    if 'tile2' in fin: o = h.tile2(o, size)
    elif 'iron' in fin: o = h.iron(o)
    o.save(os.path.join(out, f'{n:02d}_{key}.jpg'), quality=82, optimize=True)
    print('ok', n, key, o.size)
