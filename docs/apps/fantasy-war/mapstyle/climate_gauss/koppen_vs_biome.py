"""ケッペンのクラス(気候シミュレーターの結果)と、世界地図sp31が持つ群系(PWGが自分の気候モデルで決めたもの)を比べる。
群系=world-data.png のG(Azgaar番号 0海・1暑い砂漠・2寒い砂漠・3サバンナ・4草原・5熱帯季節林・6温帯落葉樹林・7熱帯雨林・8温帯雨林・9タイガ・10ツンドラ・11氷河・12湿地)。
対応表=各ケッペンのクラスに『矛盾しない群系の組』を言葉で決めた(下 OK)。湿地(12)は水が決める群系なので比べない。使い方: python3 -I koppen_vs_biome.py <世界dir/world-data.png> <koppen_sp31.npz> <出力dir>"""
import sys, os, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import koppen as K
BN = {1: '暑い砂漠', 2: '寒い砂漠', 3: 'サバンナ', 4: '草原', 5: '熱帯季節林', 6: '温帯落葉樹林', 7: '熱帯雨林', 8: '温帯雨林', 9: 'タイガ', 10: 'ツンドラ', 11: '氷河', 12: '湿地'}
OK = {'Af': {7, 5}, 'Am': {7, 5}, 'Aw': {3, 5}, 'BWh': {1}, 'BWk': {2}, 'BSh': {3, 4}, 'BSk': {4, 2}}
for n in ('Csa', 'Csb', 'Csc'): OK[n] = {6, 4}
for n in ('Cwa', 'Cwb', 'Cwc'): OK[n] = {6, 5, 8}
for n in ('Cfa', 'Cfb'): OK[n] = {6, 8}
OK['Cfc'] = {9, 8}
for n in K.NAMES:
    if n[0] == 'D': OK[n] = {9, 6}
OK['ET'] = {10}; OK['EF'] = {11, 10}
def main(path, kp, out):
    os.makedirs(out, exist_ok=True); im = np.array(Image.open(path)); G = im[::2, ::2, 1].astype(int)[:350, :700]; code = np.load(kp)['code']; land = np.load(kp)['land']
    h, w = code.shape; lat = 90 - 180 * (np.arange(h) + .5) / h; wt = np.cos(np.deg2rad(lat))[:, None] * np.ones((1, w))
    use = land & (code >= 0) & (G > 0) & (G != 12); agree = np.zeros((h, w), bool)
    for ci, n in enumerate(K.NAMES): agree |= (code == ci) & np.isin(G, list(OK[n]))
    print('陸の群系が付いたマス(湿地を除く)の面積 %.0f%%・ケッペンと群系が矛盾しない割合 %.1f%%' % (use.sum() / land.sum() * 100, (wt * agree * use).sum() / (wt * use).sum() * 100))
    print('\n群系ごとの、ケッペンの主分類の内訳(%)と、矛盾しない割合')
    for b in range(1, 12):
        m = use & (G == b)
        if not m.any(): continue
        tot = (wt * m).sum(); comp = {g: (wt * m * np.array([n.startswith(g) for n in K.NAMES])[np.maximum(code, 0)]).sum() / tot * 100 for g in 'ABCDE'}
        top = sorted(((n, (wt * m * (code == ci)).sum() / tot * 100) for ci, n in enumerate(K.NAMES)), key=lambda x: -x[1])[:3]
        print('%s(群系%d・面積%.1f%%): A%2.0f B%2.0f C%2.0f D%2.0f E%2.0f | 矛盾しない %.0f%% | 多いクラス %s' % (BN[b], b, tot / (wt * use).sum() * 100, *comp.values(), (wt * m * agree).sum() / tot * 100, ' '.join('%s%.0f' % t for t in top)))
    print('\n緯度帯(絶対値)ごとの 矛盾しない割合%')
    for lo, hi in ((0, 15), (15, 30), (30, 45), (45, 60), (60, 91)):
        k = use & ((np.abs(lat) >= lo) & (np.abs(lat) < hi))[:, None]
        if k.any(): print('  %d〜%d度 %.0f%%' % (lo, hi, (wt * agree * k).sum() / (wt * k).sum() * 100))
    print('\n食い違いの大きい組(群系 ← ケッペンの主分類): 面積%')
    pairs = {}
    for b in range(1, 12):
        for g in 'ABCDE':
            m = use & (G == b) & np.array([n.startswith(g) for n in K.NAMES])[np.maximum(code, 0)] & ~agree; pairs[(b, g)] = (wt * m).sum() / (wt * use).sum() * 100
    for (b, g), v in sorted(pairs.items(), key=lambda x: -x[1])[:8]: print('  %s なのにケッペンは %s群 %.1f%%' % (BN[b], g, v))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    plt.rcParams['font.family'] = ['Noto Sans CJK JP', 'IPAGothic', 'sans-serif']
    img = np.where(use & agree, 1, np.where(use, 2, np.where(land, 0, np.nan)))
    fig, ax = plt.subplots(figsize=(14, 4.6)); ax.imshow(img, cmap=matplotlib.colors.ListedColormap(['#cfcfcf', '#7fc97f', '#e34a33']), vmin=0, vmax=2, interpolation='nearest'); ax.axis('off')
    ax.set_title('ケッペン(気候シミュレーター)と群系(PWG)の対応  緑=矛盾しない・赤=食い違い・灰=比べない(湿地・群系なし)')
    plt.tight_layout(); plt.savefig(os.path.join(out, 'koppen_vs_biome.png'), dpi=70)
if __name__ == '__main__': main(*sys.argv[1:4])
