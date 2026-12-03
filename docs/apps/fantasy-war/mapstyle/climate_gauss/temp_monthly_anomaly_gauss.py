import numpy as np,xarray as xr
from scipy.ndimage import gaussian_filter
from scipy.stats import skew,kurtosis
W=np.load('w1.npz');land=W['land'];lat=W['lat'];H,Wd=land.shape
d=xr.open_dataset('/home/claude/earthdata/air.mon.mean.nc');A=d.air.values;t=d.time.values
yr=t.astype('datetime64[Y]').astype(int)+1970;mo=(t.astype('datetime64[M]').astype(int))%12
sel=(yr>=1981)&(yr<=2024);A=A[sel];yr=yr[sel];mo=mo[sel];n=len(A)
def anomalies(A,yr,mo):
    X=A.copy()
    for m in range(12):
        i=np.where(mo==m)[0];x=yr[i]-yr[i].mean();
        for_=X[i].reshape(len(i),-1);b=(x[:,None]*(for_-for_.mean(0))).sum(0)/(x**2).sum()      # 年ごとの直線の傾き(温暖化)を除く
        X[i]=(for_-for_.mean(0)-x[:,None]*b).reshape(X[i].shape)
    return X
fitm=yr<=2002;testm=yr>=2003
Af=anomalies(A[fitm],yr[fitm],mo[fitm]);At=anomalies(A[testm],yr[testm],mo[testm]);mf=mo[fitm];mt=mo[testm]
sb=np.clip(((lat+90)//15).astype(int),0,11);ok=(np.abs(lat)<=80)[:,None]*np.ones((1,Wd),bool)
def tables(X,m):
    sd={};
    for b in range(12):
        for li,lm in enumerate((land,~land)):
            k=(sb==b)[:,None]&lm&ok
            if k.sum()<10:continue
            sd[(b,li)]=np.array([X[m==c][:,k].std() for c in range(12)])
    return sd
sd=tables(Af,mf)
# 月から月の相関(各帯×陸海)・東西の広がり
def rho_of(X,k):
    a=X[:-1][:,k].ravel();b=X[1:][:,k].ravel();return np.corrcoef(a,b)[0,1]
def efold(X,b,lm):
    ii=np.where(sb==b)[0];Z=np.where(lm&ok,X.mean(0)*0+X[:, :, :],np.nan) if False else None
    Y=X[:,ii,:]*np.where(lm[ii]&ok[ii],1.0,np.nan)[None];Y=np.nan_to_num(Y-np.nanmean(Y))
    ac=[np.mean(Y*np.roll(Y,-s,2))/max(np.mean(Y*Y),1e-9) for s in range(30)];e=next((i for i,v in enumerate(ac) if v<1/np.e),29)
    return e*277.5*np.cos(np.deg2rad(b*15-82.5))
print('月平均の異常(1981〜2002で表を作る→2003〜2024で試験。直線の傾きを除いた月平均−月の平年) 北半球')
print('  帯×陸海: 標準偏差 冬/夏(実測=試験期間)  | 月→翌月の相関(試験) | 東西1/e距離km(試験)')
rows=[]
for b in (7,8,9,10,11):
    for li,(nm,lm) in enumerate((('陸',land),('海',~land))):
        k=(sb==b)[:,None]&lm&ok
        if k.sum()<10:continue
        w=np.isin(mt,[11,0,1]);s=np.isin(mt,[5,6,7])
        print('  北緯%d〜%d %s: 冬%.1f 夏%.1f | 表(冬%.1f 夏%.1f) | 相関%.2f | 広がり%.0fkm | 歪み%.2f 尖り%.2f(冬)'%(b*15-90,b*15-75,nm,At[w][:,k].std(),At[s][:,k].std(),sd[(b,li)][[11,0,1]].mean(),sd[(b,li)][[5,6,7]].mean(),rho_of(At,k),efold(At,b,lm),skew(At[w][:,k].ravel()),kurtosis(At[w][:,k].ravel())))
rho=np.zeros((12,2));
for b in range(12):
    for li,lm in enumerate((land,~land)):
        k=(sb==b)[:,None]&lm&ok
        if k.sum()>=10:rho[b,li]=rho_of(Af,k)
# 生成: ガウス場(広がり)×標準偏差の表×月→月の持続
rng=np.random.default_rng(3)
def gen(nmonths,sg=3.0):
    z=gaussian_filter(rng.standard_normal((H,Wd)),sg,mode=('nearest','wrap'));z/=z.std();out=np.zeros((nmonths,H,Wd))
    R=np.zeros((H,Wd));SD=np.zeros((12,H,Wd))
    for (b,li),v in sd.items():
        lm=land if li==0 else ~land;k=(sb==b)[:,None]&lm;SD[:,k]=v[:,None];R[k]=rho[b,li]
    for i in range(nmonths):
        e=gaussian_filter(rng.standard_normal((H,Wd)),sg,mode=('nearest','wrap'));e/=e.std()
        z=R*z+np.sqrt(1-R**2)*e;out[i]=SD[i%12]*z
    return out
G=gen(len(At))
print('\n生成(ガウス場。表=1981〜2002)と試験期間の実測: 標準偏差 冬/夏・月→翌月の相関・東西1/e距離')
for b in (7,8,9,10,11):
    for li,(nm,lm) in enumerate((('陸',land),('海',~land))):
        k=(sb==b)[:,None]&lm&ok
        if k.sum()<10:continue
        w=np.isin(mt,[11,0,1]);s=np.isin(mt,[5,6,7])
        print('  北緯%d〜%d %s: 冬 %.1f→%.1f 夏 %.1f→%.1f | 相関 %.2f→%.2f | 広がり %.0f→%.0fkm'%(b*15-90,b*15-75,nm,At[w][:,k].std(),G[w][:,k].std(),At[s][:,k].std(),G[s][:,k].std(),rho_of(At,k),rho_of(G,k),efold(At,b,lm),efold(G,b,lm)))
