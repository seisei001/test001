# mon=None の monsoon_features.features が、元の climate_formula.features と同じ値を返すことの確認(地球の地形で)。
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import climate_formula as cf, monsoon_features as mf
d = np.load('/home/claude/earthdata/earth05.npz'); z = d['z']; land = z > 0; elev = np.clip(z / 1000.0, 0, None)
a, _ = cf.features(land, elev); b, _ = mf.features(land, elev)
for m in (0, 6):
    print(m, {k: bool(np.allclose(a[m][k], b[m][k])) for k in a[m] if k != 's' and k != 'phi0'})
