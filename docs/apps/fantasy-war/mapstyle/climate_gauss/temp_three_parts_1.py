import numpy as np,xarray as xr
from scipy.ndimage import distance_transform_edt
D='/home/claude/earthdata/'
W=np.load('w1.npz');land=W['land'];lat=W['lat'];lon=np.asarray(W['lon'])
e=xr.open_dataset(D+'etopo60.nc');z=e['z'].coarsen(lat=60,lon=60,boundary='trim').mean()
h=np.nan_to_num(z.interp(lat=lat,lon=np.where(lon>180,lon-360,lon),kwargs={'fill_value':None}).values);h=np.where(land,np.maximum(h,0),0)
def load(y):
    d=xr.open_dataset(D+'air.sig995.%d.nc'%y);return d.air.values-273.15,d.time.values
T5,t5=load(2015);T6,t6=load(2016)
# 海からの距離(km。陸マス。経度は回る)
km=np.zeros(land.shape);H,Wd=land.shape
cell=111*2.5
dd=np.zeros(land.shape)
for i in range(H):
    pass
lp=np.concatenate([land,land,land],1);dist=distance_transform_edt(lp)[:, Wd:2*Wd]
dist_km=dist*cell*np.maximum(np.cos(np.deg2rad(lat)),0.2)[:,None]*0+dist*cell*np.maximum(np.cos(np.deg2rad(lat)),0.3)[:,None]
dist_km=np.where(land,dist_km,0)
mon=lambda t:(t.astype('datetime64[M]').astype(int))%12
m5=mon(t5);m6=mon(t6)
def clim(T,m):return np.stack([T[m==k].mean(0) for k in range(12)])   # 12,H,W
C5=clim(T5,m5);C6=clim(T6,m6)
sb=np.clip(((lat+90)//15).astype(int),0,11)    # 15度帯(南北別)
dbin=np.digitize(dist_km,[1,500,1200,2500]) # 0=海,1..4=陸の海からの距離
ok=(np.abs(lat)<=80)[:,None]*np.ones((1,Wd),bool)
print('年平均気温(標高の補正なし)と標高: 陸の15度帯ごとの傾き(℃/km)')
for b in range(12):
    mk=(sb==b)[:,None]&land&ok
    if mk.sum()<30:continue
    A=C5.mean(0)[mk];x=h[mk]/1000;sl=np.polyfit(x,A,1)[0];print('  緯度%d〜%d 傾き %.1f  標高の標準偏差%.2fkm n=%d'%(b*15-90,b*15-75,sl,x.std(),mk.sum()))
mk=land&ok&(np.abs(lat)[:,None]<60)
print('全陸(60度未満) 傾き %.1f ℃/km'%np.polyfit(h[mk]/1000,(C5.mean(0)-0)[mk],1)[0])
# 標高補正は緯度帯ごとの切片を引いて推定
res=[];xs=[]
for b in range(12):
    m2=(sb==b)[:,None]&land&ok&(dist_km>0)
    if m2.sum()<30:continue
    A=C5.mean(0)[m2];x=h[m2]/1000;res.append(A-A.mean());xs.append(x-x.mean())
res=np.concatenate(res);xs=np.concatenate(xs);LAPSE=np.polyfit(xs,res,1)[0];print('緯度帯内の標高の効き(平均) %.2f ℃/km(気温減率の目安 約6.5)'%LAPSE)
np.savez('temp1.npz',C5=C5,C6=C6,h=h,dist_km=dist_km,dbin=dbin,sb=sb,lat=lat,land=land,lapse=LAPSE)
