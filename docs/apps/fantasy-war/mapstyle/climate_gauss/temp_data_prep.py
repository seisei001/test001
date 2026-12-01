import numpy as np, tifffile, xarray as xr
from scipy.ndimage import distance_transform_edt
W='/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/wc/'
T=[];ok=np.ones((1080,2160),bool)
for m in range(1,13):
    a=tifffile.imread(W+'tavg/wc2.1_10m_tavg_%02d.tif'%m).astype(np.float32); bad=(a<-1e30)|~np.isfinite(a); ok&=~bad; T.append(np.where(bad,np.nan,a))
T=np.array(T)
d=xr.open_dataset('/home/claude/earthdata/etopo60.nc');H=np.zeros((1080,2160),np.float32)
for r in range(0,1080,60):
    z=d.z.isel(lat=slice(10800-(r+60)*10,10800-r*10)).values; H[r:r+60]=z[::-1].reshape(60,10,2160,10).mean((1,3))
lat=90-(np.arange(1080)+.5)/6
land=ok&(H>0); h=np.where(land,H,0)/1000.
km=111/6*np.maximum(np.cos(np.deg2rad(lat)),.2)[:,None]
dist=distance_transform_edt(land,sampling=None)*km   # 海(WorldClimの欠損含む)までの距離
np.savez_compressed('t_data.npz',T=T,land=land,h=h,lat=lat,dist=dist)
m=land&(np.abs(lat)[:,None]<80)
print('陸',land.mean().round(3),'年平均の範囲',np.nanmin(T.mean(0)[m]),np.nanmax(T.mean(0)[m]))
