"""大気シミュレーターの基本風を、雨など他のシミュレーターへ渡す部品(試作 12-03 ユーザー「統合してやって検証して」)。
基本風=帯平均の東西風の月別の表(地球の実測 NCEP 月平均気候値・高度は引数)。これを世界の緯度の行へ補間して渡す。
渡すもの: up_table(lat) = 各月・各行の『風上の向き』(-1=西が風上=西風・+1=東が風上=東風)。雨の運ぶ向きの手決めの表の代わり。
注: 地球の表をそのまま使う試作。ファンタジー世界の地形(山の順圧モデル・熱)による場所ごとの違いは入れていない(帯平均だけ)。"""
import numpy as np, xarray as xr
_D = '/home/claude/earthdata/'
def zonal_mean_u(level=850):
    d = xr.open_dataset(_D + 'uwnd.mon.ltm.nc', use_cftime=True)
    u = d.uwnd.sel(level=level).values.mean(2)          # (12,73) 北→南
    return u, d.lat.values
def up_table(lat, level=850, smooth_deg=5.0):
    """lat=世界の各行の緯度(度)。戻り=(12,H)の±1。風が弱い(|u|<0.5m/s)赤道付近は東風側(+1)に倒す。"""
    u, la = zonal_mean_u(level); k = max(1, int(round(smooth_deg / 2.5)))
    ker = np.ones(2 * k + 1) / (2 * k + 1); out = np.zeros((12, len(lat)))
    for m in range(12):
        us = np.convolve(np.r_[np.full(k, u[m][0]), u[m], np.full(k, u[m][-1])], ker, 'valid')
        out[m] = np.interp(lat, la[::-1], us[::-1])
    return np.where(out > 0.5, -1, 1).astype(int)       # 西風(u>0)→風上は西=-1
def month_of_day(t, spin=60, T=365):
    """land_carry の時刻 t(ならし運転60日を含む)から月(0〜11)"""
    return int((((t - spin) % T) // 30.5)) if True else 0
