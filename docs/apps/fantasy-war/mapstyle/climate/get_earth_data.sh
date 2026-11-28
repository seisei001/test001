#!/bin/bash
# 地球の基準データの取得(NOAA公開データ)。earth_build.py の入力。大きいのでgitには入れない。
# 使い方: bash get_earth_data.sh <保存先ディレクトリ> → earth05.npz を作る(earth_build.py)
set -e; D=${1:-./earthdata}; mkdir -p $D; cd $D
curl -sL -o precip.2015.nc https://downloads.psl.noaa.gov/Datasets/cpc_global_precip/precip.2015.nc
curl -sL -o precip.2016.nc https://downloads.psl.noaa.gov/Datasets/cpc_global_precip/precip.2016.nc
curl -sL -o etopo60.nc "https://www.ngdc.noaa.gov/thredds/fileServer/global/ETOPO2022/60s/60s_surface_elev_netcdf/ETOPO_2022_v1_60s_N90W180_surface.nc"
for v in rhum air uwnd vwnd; do curl -sL -o $v.nc https://downloads.psl.noaa.gov/Datasets/ncep.reanalysis.derived/surface/$v.sig995.mon.ltm.nc; done
python3 "$(dirname "$0")/earth_build.py" etopo60.nc precip.2015.nc precip.2016.nc earth05.npz
