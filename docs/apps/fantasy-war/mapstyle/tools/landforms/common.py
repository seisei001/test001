# 部品の共通の道具(12-07)。数式なし: 球の上の点・距離・ぼかし・ガウスの揺らぎ・川の道
import os, sys, numpy as np
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import terra_gen as tg                       # noise3(球の上のガウスの揺らぎ)・idx(球の点→画素)・rot(回転)・blur(左右がつながるぼかし)
H, W = tg.H, tg.W
NAMES = {'plateau': 1, 'rift': 2, 'hotspot': 3, 'impact': 4, 'delta': 5, 'fjord': 6, 'ria': 7}
def rng(ctx, name):                          # 世界ごと・部品ごとに別の乱数(作る度に変わる。同じseedなら同じ)
    return np.random.default_rng([int(ctx['seed']), NAMES[name], 7919])
def km_per_rad(ctx): return 6371.0 * ctx['kmpx'] / (40075.0 / W)   # 球の角度1ラジアン=何km(星の大きさに合わせる)
def wA(ctx): return np.cos(ctx['LA'])          # 画素の面積の重み
def land_frac(ctx): w = wA(ctx); return float((w * ctx['land']).sum() / w.sum())
def blur(a, s): return tg.blur(a, s)
def noise(ctx, r, feat_rad, octs=1): return tg.noise3(ctx['P'], r, feat_rad, octs)
def plate_vel(ctx):                          # 各画素の板の動き(球面の接線方向・大きさ=動いた角度ラジアン)
    P = ctx['P']; pid = ctx['pid']; ax = ctx['axes'][pid]; th = ctx['ths'][pid][..., None]
    return th * np.cross(ax, P)
def flow(ctx):                               # 川の道: A=集水面積km2(H,W)・rec=流れ先(H*Wの番号。海岸では海の画素の番号・無しは-1)・order=低い順の陸。地形が変わったら作り直す
    if '_flow' not in ctx:
        from erode_nb import flow_acc
        kmpx = ctx['kmpx']; LA = ctx['LA']
        dx = np.maximum(kmpx * np.cos(LA[:, 0]), kmpx * 0.05).astype(np.float64); area = ((dx * kmpx)[:, None] * np.ones((1, W))).astype(np.float64)
        A, rec, order, no = flow_acc(ctx['e'].astype(np.float64), ctx['land'], dx, float(kmpx), area)
        ctx['_flow'] = (A.reshape(H, W), rec, order[:no])
    return ctx['_flow']
def shade(e, land):                          # 確認の絵: 陰影つきの高さ(陸=緑〜白、海=青)
    sh = np.clip(0.8 + (np.roll(e, 1, 1) - e) / 400 + (np.roll(e, 1, 0) - e) / 400, 0.3, 1.4)
    rgb = np.where(land[..., None], np.stack([100 + e / 45, 130 + e / 70, 70 + e / 50], -1) * sh[..., None],
                   np.stack([20 + 0 * e, 100 + np.clip(e, -6000, 0) / 120, 170 + np.clip(e, -6000, 0) / 60], -1))
    return np.clip(rgb, 0, 255).astype(np.uint8)
