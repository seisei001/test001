"""海の毎日の雨(確定 11-30 ユーザー「海はこれで確定」)。手で決めた数字と乱数だけ。地球データは使わない。
雨の日=なめらかなガウス乱数場がしきい値を超えた所。場は前日を少し引き継ぎ東へ流れる。量=1mm+指数分布(別のなめらかな場から)。
使い方: from ocean_blob import ocean_daily ; R=ocean_daily(H,W,T,seed)  # R[t,y,x] mm/日
定数(すべて手決め): SIG=6マス(約600km)・RHO=0.3・DRIFT=5マス/日・WET=0.45・MEAN_YEAR=1000mm"""
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.stats import norm
SIG, RHO, DRIFT, WET, MEAN_YEAR = 6.0, 0.3, 5, 0.45, 1000.0
def ocean_daily(H, W, T=365, seed=0, wet=WET, mean_year=MEAN_YEAR, sig=SIG, rho=RHO, drift=DRIFT, p_map=None):
    """p_map: 場所ごとの降りやすさ(H×W, 平均がwet)。省略=一様。"""
    rng = np.random.default_rng(seed)
    def sm(s):
        e = gaussian_filter(rng.standard_normal((H, W)), s, mode=('nearest', 'wrap')); return e / e.std()
    m = mean_year / (365 * wet) - 1.0
    thr = norm.ppf(1 - (wet if p_map is None else p_map))
    Z = sm(sig); Z2 = sm(sig * 0.7); out = []
    for t in range(T + 30):
        Z = rho * np.roll(Z, drift, axis=1) + np.sqrt(1 - rho**2) * sm(sig)
        Z2 = 0.5 * np.roll(Z2, drift, axis=1) + np.sqrt(0.75) * sm(sig * 0.7)
        amt = 1 + m * (-np.log(np.maximum(1 - norm.cdf(Z2), 1e-6)))
        out.append(np.where(Z > thr, amt, 0.0))
    return np.array(out[30:], dtype=np.float32)
if __name__ == '__main__':
    R = ocean_daily(31, 360, 365, 1)
    print('雨の日%.1f%% 年降水%.0fmm 上位10日%.1f%%' % (100*(R >= 1).mean(), R.sum(0).mean(), 100*np.mean(np.sort(R, 0)[-10:].sum(0)/np.maximum(R.sum(0), 1e-6))))
