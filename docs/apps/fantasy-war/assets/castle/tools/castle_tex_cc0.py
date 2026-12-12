# 足りない材料キーの素材絵を、CC0 の実写テクスチャ(Poly Haven・ambientCG)から作る(12-13 項目 m-collect)。
# 使い方: python3 -I castle_tex_cc0.py 作業フォルダ 出力フォルダ   (出力= assets/castle/tex)
# 色の絵(1K)を落とし、512四方に縮めるだけ。色は変えない(どちらの配布元の絵も端がつながる)。
# 出典と元の名前は下の MAP と ../tex/CREDITS.md。ライセンスはどちらも CC0(表示の義務なし・改変と商用可)。
import sys, os, io, json, zipfile, urllib.request
from PIL import Image
WORK, OUT = sys.argv[1], sys.argv[2]
UA = {'User-Agent': 'texture-fetch/0.1'}
MAP = {  # 出力の名前: (配布元, 元の名前)
 'slate': ('ph', 'roof_slates_03'),          # オセアニアの城の屋根(castle_style.js が参照・404 だった)
 'tile_dark': ('ph', 'roof_tiles_14'),       # インドネシアの城の屋根(同上)
 'stone_honey': ('ph', 'sandstone_blocks_05'),
 'timber': ('ph', 'rough_wood'),
 'thatch': ('ph', 'reed_roof_04'),
 'snow': ('acg', 'Snow014'),
 'ice': ('acg', 'Ice004'),
 'felt': ('acg', 'Fabric034'),
 'rope': ('acg', 'Rope001'),
 'weave': ('acg', 'Wicker010A'),
 'paint_red': ('acg', 'PaintedWood003'),
 'paint_white': ('acg', 'PaintedPlaster017'),
 'paint_orange': ('acg', 'PaintedWood006A'),
 'brass': ('acg', 'Metal048C'),
}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
os.makedirs(WORK, exist_ok=True)
for name, (src, sid) in MAP.items():
    raw = os.path.join(WORK, sid + '.jpg')
    if not os.path.exists(raw):
        if src == 'ph':
            u = json.loads(get('https://api.polyhaven.com/files/' + sid))['Diffuse']['1k']['jpg']['url']
            open(raw, 'wb').write(get(u))
        else:
            z = zipfile.ZipFile(io.BytesIO(get(f'https://ambientcg.com/get?file={sid}_1K-JPG.zip')))
            open(raw, 'wb').write(z.read([f for f in z.namelist() if f.endswith('_Color.jpg')][0]))
    Image.open(raw).convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{OUT}/castle_{name}.jpg', quality=84, optimize=True)
    print('ok', name, src, sid)
