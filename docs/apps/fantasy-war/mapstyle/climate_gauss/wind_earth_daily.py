import numpy as np,xarray as xr
D='/home/claude/earthdata/'
U=np.concatenate([xr.open_dataset(D+'uwnd.sig995.%d.nc'%y).uwnd.values for y in (2015,2016)]);V=np.concatenate([xr.open_dataset(D+'vwnd.sig995.%d.nc'%y).vwnd.values for y in (2015,2016)])
t=xr.open_dataset(D+'uwnd.sig995.2015.nc');lat=t.lat.values;lon=t.lon.values
N=len(U);print('日数',N,U.shape)
tt=np.concatenate([xr.open_dataset(D+'uwnd.sig995.%d.nc'%y).time.values for y in (2015,2016)]);mon=(tt.astype('datetime64[M]').astype(int)%12)
# 陸海(ETOPO)
e=xr.open_dataset(D+'etopo60.nc');z=e['z'].coarsen(lat=60,lon=60,boundary='trim').mean()
zz=z.interp(lat=lat,lon=np.where(lon>180,lon-360,lon),kwargs={'fill_value':None}).values
land=np.nan_to_num(zz)>0;print('陸の割合 %.2f'%land.mean())
w=np.cos(np.deg2rad(lat))[:,None]*np.ones((1,len(lon)))
def exp(X,name):
    # (a)緯度5度帯×月の平均(経度方向にもならす) (b)緯度×経度×月
    A=np.zeros_like(X);B=np.zeros_like(X)
    for m in range(12):
        k=mon==m;mm=X[k].mean(0);B[k]=mm
        a=np.zeros_like(mm)
        for lo_ in range(-90,90,5):
            r=(lat>=lo_)&(lat<lo_+5)
            if r.any(): a[r]=mm[r].mean()
        A[k]=a
    tot=X-X.mean(0)    # 時間平均を引いた全変動ではなく、各点の全分散
    tv=((X-X.mean())**2*w).sum();ra=((X-A)**2*w).sum();rb=((X-B)**2*w).sum()
    # 陸海別
    out={}
    for nm,msk in (('全体',np.ones_like(land)),('陸',land),('海',~land)):
        ww=w*msk;tv=((X-X.mean())**2*ww).sum();out[nm]=(1-((X-A)**2*ww).sum()/tv,1-((X-B)**2*ww).sum()/tv)
    print(name,'  説明できる割合(緯度×月の平均のみ / 場所×月の気候値)',{k:(round(v[0],2),round(v[1],2)) for k,v in out.items()})
    return B
Bu=exp(U,'東西風u');Bv=exp(V,'南北風v')
# 残り(日々の揺らぎ)
Ru=U-Bu;Rv=V-Bv
print('揺らぎ(気候値からのずれ)の標準偏差 m/s: 緯度帯 / 陸 / 海 / 日々の持続(前日相関)/ 続く日数(1/eの遅れ)')
def ac(R,m):
    X=R[:,m];X=X-X.mean(0);c1=(X[1:]*X[:-1]).sum(0)/np.maximum((X*X).sum(0),1e-9);return np.mean(c1)
def efold(R,m):
    X=R[:,m];X=X-X.mean(0);v=(X*X).sum(0);out=[]
    for L in range(1,31):
        out.append(np.mean((X[L:]*X[:-L]).sum(0)/np.maximum(v,1e-9)))
    out=np.array(out);i=np.argmax(out<1/np.e) if (out<1/np.e).any() else 30;return i+1
for lo_,hi_ in [(-75,-60),(-60,-45),(-45,-30),(-30,-15),(-15,0),(0,15),(15,30),(30,45),(45,60),(60,75)]:
    r=((lat>=lo_)&(lat<hi_))[:,None]*np.ones((1,len(lon)),bool);row=[]
    for nm,msk in (('陸',r&land),('海',r&~land)):
        row.append('%s u%.1f v%.1f 前日%.2f 遅れ%d日'%(nm,Ru[:,msk].std(),Rv[:,msk].std(),(ac(Ru,msk)+ac(Rv,msk))/2,efold(Ru,msk)))
    print('%3d〜%3d度  '%(lo_,hi_)+' | '.join(row))
# 空間の広がり(東西に何度でvの揺らぎ相関が1/eに下がるか)
print('東西方向の揺らぎの相関(2.5度刻み 0〜8個先) 中緯度30〜60度の全経度・u/v')
for nm,R in (('u',Ru),('v',Rv)):
    r=(np.abs(lat)>=30)&(np.abs(lat)<60);X=R[:,r,:];X=X-X.mean(0);res=[]
    for s in range(0,9):
        a=X;b=np.roll(X,-s,axis=2);res.append((a*b).sum()/np.sqrt((a*a).sum()*(b*b).sum()))
    print(nm,np.round(res,2))
np.savez('wind/w1.npz',Bu=Bu[:365],Bv=Bv[:365],lat=lat,lon=lon,land=land)
