import numpy as np,xarray as xr
exec(open('temp2.py').read().split("print('地球の月平均気温")[0])
D='/home/claude/earthdata/'
lonv=np.asarray(np.load('w1.npz')['lon'])
def mwind(var,lev,y=2015):
    a=xr.open_dataset(D+'p_%s.%d.nc'%(var,y))[var].sel(level=lev).values;mo=(np.arange(365)//30.5).astype(int).clip(0,11)
    return np.stack([a[mo==m].mean(0) for m in range(12)])
U=mwind('uwnd',850);V=mwind('vwnd',850)       # 月平均の風(ここでは850hPa。大気シミュレーターの基本風)
lis,ljs=np.where(np.ones(land.shape,bool))
def upwind_dist(m,maxs=40):
    ud=U[m];vd=V[m];sp=np.hypot(ud,vd)+1e-6;ex=-ud/sp;ey=-vd/sp
    out=np.full(land.shape,np.nan)
    li,lj=np.where(land)
    d=np.full(len(li),np.nan);done=np.zeros(len(li),bool)
    for k in range(1,maxs+1):
        la=lat[li]+ey[li,lj]*2.5*k;lo=(lonv[lj]+ex[li,lj]*2.5*k/np.maximum(np.cos(np.deg2rad(lat[li])),0.15))%360
        i2=np.clip(np.round((90-la)/2.5).astype(int),0,H-1);j2=np.round(lo/2.5).astype(int)%Wd
        hit=(~land[i2,j2])&(~done);d[hit]=k*277.5;done|=hit
    d[~done]=maxs*277.5
    out[li,lj]=d;out[~land]=0;return out
UD=np.stack([upwind_dist(m) for m in range(12)])   # 12,H,W
bins=[1,500,1200,2500,4500]
def ubin(m):return np.digitize(UD[m],bins)
def run(label,use_up):
    errs={}
    for nm,mask_fit,mask_test in (('経度別',ok&lonA[None],ok&~lonA[None]),('2015→2016',ok,ok)):
        CLt=CL5;Ct=C5 if nm=='経度別' else C6
        P=np.full((12,)+land.shape,np.nan)
        for m in range(12):
            g=(sb[:,None]*10+(ubin(m) if use_up else np.digitize(dist,bins)))
            for k in np.unique(g[mask_fit]):
                mk=mask_fit&(g==k);mt=mask_test&(g==k)
                if mt.any():P[m][mt]=CL5[m][mk].mean()
        Pr=P+LAPSE*h[None]/1000
        errs[nm]=(rms(Pr,Ct,mask_test,land)[0],rms(Pr,Ct,mask_test,~land)[0])
        if nm=='経度別':Pkeep=Pr
    print('  %-28s 経度別: 陸%.2f 海%.2f / 年別: 陸%.2f 海%.2f'%(label,*errs['経度別'],*errs['2015→2016']))
    return Pkeep
print('月ごとの表(緯度帯×距離の段)で月平均気温を再現する誤差 RMS ℃')
run('最寄りの海までの距離',False)
Pu=run('風上の海までの距離(大気の風)',True)
# 風上距離の段数を増やした場合・緯度帯を細かく
# 誤差の内訳(経度別・風上距離の表): 年平均のずれ/年周期の振幅のずれ/その他
msk=ok&~lonA[None]
m=msk&land&np.isfinite(Pu).all(0)
ang=2*np.pi*(np.arange(12)+.5)/12
def harm(X):
    mean=X.mean(0);c=(X*np.cos(ang)[:,None]).sum(0)/6;s=(X*np.sin(ang)[:,None]).sum(0)/6;return mean,np.hypot(c,s),np.arctan2(s,c)
Mo,Ao,Po=harm(C5[:,m]);Mp,Ap,Pp=harm(Pu[:,m])
print('陸の内訳(経度別試験): 年平均のずれ RMS %.2f℃・年周期の振幅のずれ %.2f℃(実測の平均振幅 %.1f)・位相のずれ(月) %.2f'%(np.sqrt(((Mo-Mp)**2).mean()),np.sqrt(((Ao-Ap)**2).mean()),Ao.mean(),np.sqrt((((Po-Pp+np.pi)%(2*np.pi)-np.pi)**2).mean())/(2*np.pi)*12))
for lo in (15,30,45,60,75):
    mm=m&((np.abs(lat)>=lo-15)&(np.abs(lat)<lo))[:,None]
    if mm.sum()<10:continue
    a,b,c_,d_=harm(C5[:,mm]),harm(Pu[:,mm]),0,0
    print('  |緯度|%d〜%d 年平均のずれ %.1f 振幅の実測%.1f→表%.1f(ずれRMS %.1f) n=%d'%(lo-15,lo,np.sqrt(((a[0]-b[0])**2).mean()),a[1].mean(),b[1].mean(),np.sqrt(((a[1]-b[1])**2).mean()),mm.sum()))
print('--- 氷床(高さ1km超の高緯度60度以上)を除いた場合')
ice=(np.abs(lat)[:,None]>=60)&(h>1000)
m2=m&~ice
for nm,mm in (('氷床を除く',m2),('氷床のみ',m&ice)):
    a,b=harm(C5[:,mm]),harm(Pu[:,mm]);print('  %s n=%d: 年平均のずれ %.2f℃ 振幅のずれ %.2f℃ 月平均の全体RMS %.2f℃'%(nm,mm.sum(),np.sqrt(((a[0]-b[0])**2).mean()),np.sqrt(((a[1]-b[1])**2).mean()),np.sqrt(((C5[:,mm]-Pu[:,mm])**2).mean())))
