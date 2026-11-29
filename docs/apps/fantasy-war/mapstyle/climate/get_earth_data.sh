#!/bin/bash
# 地球の基準データの取得(NOAA公開データ)。earth_build.py の入力。大きいのでgitには入れない。
# 使い方: bash get_earth_data.sh <保存先ディレクトリ> → earth05.npz を作る(earth_build.py)
# 11-29 修正: 相対パスで呼んでも earth_build.py を見つける/失敗(503など)を検出して再試行・途中から再開(--fail --retry -C -)。取れたファイルは作り直さない。
set -e; HERE="$(cd "$(dirname "$0")" && pwd)"; D=${1:-./earthdata}; mkdir -p "$D"; cd "$D"
get() { [ -s "$2" ] && [ "$(stat -c %s "$2")" -gt "${3:-100000}" ] && return 0; curl -sL --fail --retry 8 --retry-delay 20 --retry-all-errors -C - -o "$2" "$1"; }
get https://downloads.psl.noaa.gov/Datasets/cpc_global_precip/precip.2015.nc precip.2015.nc 50000000
get https://downloads.psl.noaa.gov/Datasets/cpc_global_precip/precip.2016.nc precip.2016.nc 50000000
get "https://www.ngdc.noaa.gov/thredds/fileServer/global/ETOPO2022/60s/60s_surface_elev_netcdf/ETOPO_2022_v1_60s_N90W180_surface.nc" etopo60.nc 100000000
for v in rhum air uwnd vwnd; do get https://downloads.psl.noaa.gov/Datasets/ncep.reanalysis.derived/surface/$v.sig995.mon.ltm.nc $v.nc 100000; done
python3 "$HERE/earth_build.py" etopo60.nc precip.2015.nc precip.2016.nc earth05.npz
