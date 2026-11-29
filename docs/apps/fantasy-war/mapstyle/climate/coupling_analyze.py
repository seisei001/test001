# coupling_stats.py の集計(npz)を読み、距離×(緯度帯/季節/湿度/風との角度/海の向き/標高差/海距離)ごとの連動を表にする。
# 雨の有無は、日々の同時相関を潜在の正規相関に直した値(地球でも式でも同じ定義)。 使い方: [ALT=1] python3 -I coupling_analyze.py <stats.npz>
import sys, os, numpy as np
from scipy.stats import multivariate_normal as mvn, norm
Z = np.load(sys.argv[1]); shape = tuple(Z['shape']); ALT = os.environ.get('ALT') == '1'
NAMES = ['dist', 'lat', 'season', 'pwet' if ALT else 'rh', 'wind', 'sea_dir', 'region' if ALT else 'sea_dist', 'dz']
A = {k: Z[k].reshape(shape) for k in ('so', 'no', 'spm', 'sa', 'na')}
DM = np.array([48, 90, 140, 210, 300, 425, 600, 850, 1250])
_ps = np.array([.03, .06, .1, .15, .2, .3, .4, .5, .7]); _rho = np.linspace(-0.2, 0.99, 61)
def _phi(p, r):
    t = norm.ppf(1 - p); pb = 1 - 2 * norm.cdf(t) + mvn.cdf([t, t], mean=[0, 0], cov=[[1, r], [r, 1]]); return (pb - p * p) / (p * (1 - p))
_tab = np.array([[_phi(p, r) for r in _rho] for p in _ps])
def rho_of(phi, p):
    i = np.clip(np.interp(p, _ps, np.arange(len(_ps))), 0, len(_ps) - 1); i0 = int(i); i1 = min(i0 + 1, len(_ps) - 1); f = i - i0
    return float(np.interp(phi, _tab[i0] * (1 - f) + _tab[i1] * f, _rho))
def marg(keep):
    ax = tuple(i for i, n in enumerate(NAMES) if n not in keep); return {k: A[k].sum(ax) for k in A}
def table(keep, title, mindays=3000):
    r = marg(['dist'] + keep); print('\n##', title); sh = r['no'].shape; print('距離km:      ', ' '.join('%6d' % d for d in DM))
    for idx in np.ndindex(*sh[1:]):
        row = []; am = []
        for di in range(sh[0]):
            n = r['no'][(di,) + idx]; na = r['na'][(di,) + idx]
            row.append('   -  ' if n < mindays else '%6.2f' % rho_of(r['so'][(di,) + idx] / n, r['spm'][(di,) + idx] / n)); am.append('   -  ' if na < 3000 else '%6.2f' % (r['sa'][(di,) + idx] / na))
        print('%-18s 有無:' % str(idx), ' '.join(row), '\n%-18s 量 :' % '', ' '.join(am))
if __name__ == '__main__':
    table([], '全体'); table(['lat'], '緯度帯(10度ごと 0-10..60-70)'); table(['season'], '季節(0=その半球の冬12-2月 1=春 2=夏 3=秋)')
    for n, t in (('rh', '相対湿度(0:<60 1:60-70 2:70-80 3:>80)'), ('pwet', '月の雨の確率(0:<0.1 1:<0.2 2:<0.35 3:以上)'), ('sea_dist', '海からの距離(0:<150 1:<400 2:<900 3:以遠 km)'), ('region', '地域(0その他 1米 2欧 3アフリカ 4豪 5露 6印 7南米)')):
        if n in NAMES: table([n], t)
    table(['wind'], '風との角度(0=沿う 1=斜め 2=直交 3=無風)'); table(['sea_dir'], '海の向きとの角度(0=海へ向かう/離れる 1=斜め 2=海岸に平行)'); table(['dz'], '標高差(0=平ら<150m 1=風上→風下へ登る 2=下る 3=風に沿わない中程度 4=差が500m超)')
