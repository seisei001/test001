# 山の雨(風上で増え風下で減る)。fastscape-lem/orographic-precipitation(MIT, Raphael Lange)の線形理論を third_party に同梱して使う。
# 風向は緯度で決める(0〜30度と60度より上=東風、30〜60度=西風)。気温・湿度は使わない。
import os, sys, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'third_party'))
from orographic_precipitation import compute_orographic_precip
PARAM = dict(precip_base=100.0, precip_min=1e-6, wind_speed=10, conv_time=1000, fall_time=1000, nm=0.005, hw=3400, cw=0.01)
def _sig(x): return 1 / (1 + np.exp(-x))
def oro_dev(h_m, lat, cell_km, param=None):
    """h_m: 標高(m,海は0)。lat: 各行の緯度。戻り値: 山による雨の増減(mm/時)。東西はつなげて計算する。"""
    p = dict(PARAM); p.update(param or {}); H, W = h_m.shape; dx = cell_km * 1000.
    tiled = np.tile(h_m, (1, 3)); out = {}
    for name, wd, la in (('west', 270, 40), ('east', 90, 15)):
        P = compute_orographic_precip(tiled, dx, dx, latitude=la, wind_dir=wd, **p) - p['precip_base']
        out[name] = P[:, W:2 * W]
    al = np.abs(lat); ww = (_sig((al - 28) / 3) * (1 - _sig((al - 62) / 3)))[:, None]
    return ww * out['west'] + (1 - ww) * out['east']
