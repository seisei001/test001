"""既にある気温(world_temp.npz)に、月ごとの気温の異常(標準化)world_temp_az.npy を足す(同じ乱数で作り直して T が一致するかを確かめる)。
使い方: python3 -I temp_az.py <world-data.png> <tw dir> [seed]"""
import sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import temp_world as tw
path, out = sys.argv[1], sys.argv[2]; seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
R = np.array(Image.open(path))[..., 0].astype(np.float32); h, w = R.shape[0] // 2, R.shape[1] // 2; Rm = R[:h*2, :w*2].reshape(h, 2, w, 2).mean((1, 3)); land = Rm >= 51
from planet import height_m; hm = np.where(land, np.maximum(height_m(R, R >= 51, land.shape), 0), 0.0); lat = 90 - 180 * (np.arange(h) + 0.5) / h
Tf, ice = tw.generate(land, hm, lat, seed); T0 = np.load(os.path.join(out, 'world_temp.npz'))['T'].astype(np.float32)
d = float(np.abs(Tf.astype(np.float16).astype(np.float32) - T0).max()); print('既存の気温との差の最大 %.4f℃' % d)
assert d < 0.05, '同じ乱数で作り直した気温が一致しない'
np.save(os.path.join(out, 'world_temp_az.npy'), tw.generate.last_az.astype(np.float16)); print('保存', tw.generate.last_az.shape)
