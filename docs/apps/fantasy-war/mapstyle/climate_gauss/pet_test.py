import numpy as np, sys
sys.path.insert(0,'/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
from pet_temp import pet_daily
O = np.load('/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss/cache/obs.npz')
Te, Pm, el = O['Te'], O['Pm'], O['eland']; lat = 88.75 - 2.5 * np.arange(72)
mid = np.array([15, 45, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349]); dm = np.array([31,28,31,30,31,30,31,31,30,31,30,31])
w = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, 144)) * el
def budyko(P, E0, om=2.6): return 1 + E0 / np.maximum(P, 1e-6) - (1 + (E0 / np.maximum(P, 1e-6)) ** om) ** (1 / om)   # Fu式 E/P
pet1 = pet_daily(np.moveaxis(Te, 0, -1), lat[:, None] * np.ones((1, 144)), mid) * dm        # (72,144,12) mm/月
Pa = Pm.sum(0); print('陸の年降水(面積加重) %.0f mm / K=1の年潜在蒸発 %.0f mm' % ((Pa * w).sum() / w.sum(), (pet1.sum(-1) * w).sum() / w.sum()))
for K in [0.6, 0.8, 1.0, 1.2, 1.5]:
    E = np.minimum(np.moveaxis(Pm, 0, -1), pet1 * K).sum(-1)      # 月ごとに小さい方
    Ea = np.minimum(Pa, pet1.sum(-1) * K)
    bud = budyko(Pa, pet1.sum(-1) * K) * Pa
    print('K=%.1f  蒸発÷降水(月・面積加重) %.3f  (年) %.3f  Budyko式との差(RMS mm・降水>50の陸) %.0f' % (K, (E * w).sum() / (Pa * w).sum(), (Ea * w).sum() / (Pa * w).sum(), np.sqrt((((E - bud) ** 2) * w)[Pa > 50].sum() / w[Pa > 50].sum())))
