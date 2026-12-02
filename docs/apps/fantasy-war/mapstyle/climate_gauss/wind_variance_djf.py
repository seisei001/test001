import numpy as np,xarray as xr
from scipy.stats import skew,kurtosis
D='/home/claude/earthdata/'
exec(open('bt2an.py').read().split("uo=ecomp")[0])   # wind(), ecomp(), M, lat(bt2 grid S→N, ±80)
W=np.load('w1.npz');land=W['land']      # NCEP grid N→S
U=[];V=[];T=[]
for y in (2015,2016):
    du=xr.open_dataset(D+'p_uwnd.%d.nc'%y);dv=xr.open_dataset(D+'p_vwnd.%d.nc'%y)
    U.append(du.uwnd.sel(level=500).values);V.append(dv.vwnd.sel(level=500).values);T.append(du.time.values)
U=np.concatenate(U);V=np.concatenate(V);T=np.concatenate(T)
mon=T.astype('datetime64[M]').astype(int)%12
djf=np.isin(mon,[11,0,1]);U=U[djf];V=V[djf];T=T[djf]
nl=np.load('w1.npz')['lat'];  # 90..-90
sel=np.where((nl>=-80)&(nl<=80))[0][::-1]  # → S→N, 65 rows
U=U[:,sel];V=V[:,sel];land=land[sel]
print('DJF日数',len(U),U.shape,'lat一致',np.allclose(nl[sel],lat))
# 土台
uzm=U.mean(0).mean(1,keepdims=True)   # 観測 帯平均(DJF)
um=wind(M['psi'])[0];vm=wind(M['psi'])[1]
ue=ecomp(um);ve=ecomp(vm)
Bu=uzm+ue;Bv=ve                        # モデル土台(観測の帯平均+山の定常波)
Cu=U.mean(0);Cv=V.mean(0)              # 観測の気候値(完全な土台)
def band_stats(dev_u,dev_v,tag):
    print('\n【%s】 北半球 緯度帯×陸/海: 標準偏差 u / v (m/s),  最後に尖り(正規=0)'%tag)
    for lo in range(20,80,10):
        m=(lat>=lo)&(lat<lo+10)
        out=[]
        for nm,lm in (('陸',land),('海',~land)):
            k=m[:,None]&lm
            su=dev_u[:,k].std();sv=dev_v[:,k].std();ku=kurtosis(dev_u[:,k].ravel());out.append('%s u%.1f v%.1f 尖り%.2f'%(nm,su,sv,ku))
        print('  %d-%d度  '%(lo,lo+10)+'  |  '.join(out))
band_stats(U-Bu,V-Bv,'モデル土台からのずれ')
band_stats(U-Cu,V-Cv,'観測の気候値からのずれ(=本当の日々の揺らぎ)')
# 土台誤差と揺らぎの分け方
m=((lat>=25)&(lat<=75))[:,None]*np.ones((1,U.shape[2]))
def rms(x):return np.sqrt((x**2*np.cos(ph)[:,None]*m).sum()/(np.cos(ph)[:,None]*m).sum())
print('\n北緯25〜75度 全体 RMS: 土台誤差 u%.1f v%.1f / 揺らぎ u%.1f v%.1f / 合計 u%.1f v%.1f'%(rms(Bu-Cu),rms(Bv-Cv),rms((U-Cu).std(0)),rms((V-Cv).std(0)),rms((U-Bu).std(0)*0+np.sqrt(((U-Bu)**2).mean(0))),rms(np.sqrt(((V-Bv)**2).mean(0)))))
# 持続: 同一冬の連続日 lag1 (Dec〜Feb各年を分けて)
tt=T.astype('datetime64[D]');gap=np.diff(tt).astype(int)
A=(U-Cu);B=(V-Cv);ok=gap==1
def lag(X,k):
    msk=(m>0)&(np.ones_like(m)>0)
    x0=X[:-1][ok][:,msk];x1=X[1:][ok][:,msk];return np.corrcoef(x0.ravel(),x1.ravel())[0,1]
print('1日後の相関(同じ場所) u%.2f v%.2f'%(lag(A,1),lag(B,1)))
# 5日
ok5=[i for i in range(len(tt)-5) if (tt[i+5]-tt[i]).astype(int)==5]
for nm,X in (('u',A),('v',B)):
    x0=X[ok5][:,m>0];x1=X[np.array(ok5)+5][:,m>0];print('5日後の相関 %s %.2f'%(nm,np.corrcoef(x0.ravel(),x1.ravel())[0,1]))
# 空間スケール: 緯度45度付近 vの東西自己相関が最初に1/eを下回る距離
for la in (35,45,55,65):
    i=np.argmin(abs(lat-la));X=B[:,i,:];X=X-X.mean(0)
    ac=[np.mean(X*np.roll(X,-s,1))/np.mean(X*X) for s in range(0,40)]
    e=next((s for s,v in enumerate(ac) if v<1/np.e),39);print('北緯%d度 v の東西1/e距離 %.0f km'%(la,e*2.5*111*np.cos(np.deg2rad(la))))
# 正規性・振幅は緯度で変わる→ 標準偏差の南北プロファイル(陸海平均)
print('\n標準偏差(北緯 5度刻み, u/v)')
for lo in range(20,80,10):
    k=(lat>=lo)&(lat<lo+10);print(lo,'u%.1f v%.1f'%((U-Cu)[:,k].std(),(V-Cv)[:,k].std()))
np.savez('var1.npz',Bu=Bu,Bv=Bv,Cu=Cu,Cv=Cv,sdu=(U-Bu).std(0),sdv=(V-Bv).std(0),sdu_c=(U-Cu).std(0),sdv_c=(V-Cv).std(0),land=land,lat=lat)
