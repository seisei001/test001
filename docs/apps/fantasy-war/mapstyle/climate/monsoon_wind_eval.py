# 風の一致の測り方(地球 NCEP の月別地表風 vs モデルの風)。モジュール+単体で「いまの式」のずれを表にする。
# 一致率=風向の差が45度以内の割合(NCEP風速1m/s以上の格子のみ)。月は0始まり(0=1月, 6=7月)。
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import climate_base as cb, monsoon_features as mf
from monsoon_ncep import load_ncep
BOXES = {'南アジア(0-30N,55-100E)': (0, 30, 55, 100), '東アジア(20-45N,100-140E)': (20, 45, 100, 140), '西アフリカ(0-15N,15W-15E)': (0, 15, -15, 15),
         '北オーストラリア(20-5S,115-150E)': (-20, -5, 115, 150), '南米(25-0S,70-40W)': (-25, 0, -70, -40), '北米南西(20-35N,115-100W)': (20, 35, -115, -100)}
def grids(h=360, w=720):
    lat = cb.lat_rows(h); lon = -180 + 0.5 * (np.arange(w) + 0.5); return lat[:, None] * np.ones((1, w)), np.ones((h, 1)) * lon[None]
def box_mask(LAT, LON, b): return (LAT >= b[0]) & (LAT < b[1]) & (LON >= b[2]) & (LON < b[3])
def stats(U, V, Un, Vn, sel, months):
    u = U[months][:, sel].ravel(); v = V[months][:, sel].ravel(); un = Un[months][:, sel].ravel(); vn = Vn[months][:, sel].ravel()
    sn = np.hypot(un, vn); sm = np.hypot(u, v); ok = (sn >= 1.0) & (sm > 1e-3)
    if ok.sum() < 20: return None
    cosd = (u[ok] * un[ok] + v[ok] * vn[ok]) / (sm[ok] * sn[ok]); ang = np.degrees(np.arccos(np.clip(cosd, -1, 1)))
    return dict(n=int(ok.sum()), m45=float((ang < 45).mean()), m90=float((ang < 90).mean()), spd=float(sm.mean()), spdN=float(sn.mean()), rms=float(np.sqrt(((u - un) ** 2 + (v - vn) ** 2).mean())), du=float((u - un).mean()), dv=float((v - vn).mean()))
def fmt(s): return ' ' * 52 if s is None else '一致45 %3.0f%% 一致90 %3.0f%% | 速さ 模%4.1f/NCEP%4.1f | 誤差RMS %4.1f | 偏りu%+5.1f v%+5.1f' % (100 * s['m45'], 100 * s['m90'], s['spd'], s['spdN'], s['rms'], s['du'], s['dv'])
def report(U, V, Un, Vn, land, title):
    LAT, LON = grids(); print('=== %s ===' % title)
    for nm, mo in (('年(12か月)', list(range(12))), ('1月', [0]), ('7月', [6])):
        print('--', nm, '緯度帯(15度)×陸/海 [陸=ETOPO標高>0]')
        for a in range(-60, 60, 15):
            for ln, lm in (('陸', land), ('海', ~land)):
                s = stats(U, V, Un, Vn, lm & (LAT >= a) & (LAT < a + 15), mo)
                if s: print('  %4d~%3d %s n=%6d %s' % (a, a + 15, ln, s['n'], fmt(s)))
    for nm, mo in (('1月', [0]), ('7月', [6])):
        print('-- モンスーン域 %s' % nm)
        for bn, b in BOXES.items():
            s = stats(U, V, Un, Vn, box_mask(LAT, LON, b), mo)
            if s: print('  %-24s n=%5d %s' % (bn, s['n'], fmt(s)))
if __name__ == '__main__':
    d = np.load('/home/claude/earthdata/earth05.npz'); land = d['z'] > 0; Un, Vn = load_ncep(); U, V = mf.wind_all(land, None)
    report(U, V, Un, Vn, land, 'いまの式(緯度の帯だけ) vs NCEP')
