import numpy as np,xarray as xr
from scipy.ndimage import gaussian_filter
exec(open('temp2.py').read().split("print('地球の月平均気温")[0])
D='/home/claude/earthdata/'
def loadT(y):
    d=xr.open_dataset(D+'air.sig995.%d.nc'%y);return d.air.values-273.15,d.time.values
T5,t5=loadT(2015);T6,t6=loadT(2016);m5=(t5.astype('datetime64[M]').astype(int))%12;m6=(t6.astype('datetime64[M]').astype(int))%12
d6=(t6.astype('datetime64[D]')-t6.astype('datetime64[Y]').astype('datetime64[D]')).astype(int)
rng=np.random.default_rng(1)
ang=2*np.pi*(np.arange(12)+.5)/12
dbin=np.digitize(dist,[1,500,1200,2500])
def fit_tables(CL,Tdays,mdays,mask):
    """表を作る: 帯×陸海の年平均(海面換算)と、そのずれの標準偏差・帯×陸海×距離段の季節の月別偏差・日々の揺らぎ標準偏差(帯×陸海×月)"""
    ann={};reg={};seas={};dsd={};
    gl=sb[:,None]*2+land.astype(int)
    for k in np.unique(gl[mask]):
        mk=mask&(gl==k);ann[k]=CL.mean(0)[mk].mean();reg[k]=CL.mean(0)[mk].std()
    gs=sb[:,None]*10+dbin
    for k in np.unique(gs[mask]):
        mk=mask&(gs==k);seas[k]=(CL[:,mk]-CL.mean(0)[mk]).mean(1)   # 12
    # 日々の揺らぎ: 日−同じ月の平均(同じ年の月平均を引く)
    R=Tdays.copy()
    for k in range(12):R[mdays==k]-=R[mdays==k].mean(0)
    for k in np.unique(gl[mask]):
        mk=mask&(gl==k);dsd[k]=np.array([R[mdays==m][:,mk].std() for m in range(12)])
    ac=np.corrcoef(R[:-1][:,mask&(np.abs(lat)[:,None]>25)].ravel(),R[1:][:,mask&(np.abs(lat)[:,None]>25)].ravel())[0,1]
    return ann,reg,seas,dsd,ac
def generate(tabs,mask_gen,ndays,mdays,doy):
    ann,reg,seas,dsd,ac=tabs
    gl=sb[:,None]*2+land.astype(int);gs=sb[:,None]*10+dbin
    base=np.full(land.shape,np.nan);rs=np.zeros(land.shape);S=np.full((12,)+land.shape,0.0);SD=np.zeros((12,)+land.shape)
    for k,v in ann.items():
        mk=gl==k;base[mk]=v;rs[mk]=reg[k];SD[:,mk]=dsd[k][:,None]
    for k,v in seas.items():S[:,gs==k]=v[:,None]
    f=gaussian_filter(rng.standard_normal(land.shape),4.0,mode=('nearest','wrap'));f/=f.std()
    base=base+rs*f+LAPSE*h/1000       # LAPSE<0
    out=np.zeros((ndays,)+land.shape);e=gaussian_filter(rng.standard_normal(land.shape),2.0,mode=('nearest','wrap'));e/=e.std()
    for t in range(ndays):
        n=gaussian_filter(rng.standard_normal(land.shape),2.0,mode=('nearest','wrap'));n/=n.std()
        e=ac*e+np.sqrt(1-ac**2)*n
        m=mdays[t];out[t]=base+S[m]+SD[m]*e
    return out
def report(Tg,Tr,mdays,label,mask):
    print('\n==',label)
    print('  帯(15度)×陸海: 年平均気温(場所平均 実測→生成) / 年平均の場所ごとの標準偏差 / 年周期の振幅 / 日々の揺らぎ 冬・夏(標準偏差)')
    for b in (6,7,8,9,10,11):
        for nm,lm in (('陸',land),('海',~land)):
            k=(sb==b)[:,None]&lm&mask
            if k.sum()<15:continue
            def stat(T,md):
                cm=np.stack([T[md==m].mean(0) for m in range(12)]);c=(cm[:,k]*np.cos(ang)[:,None]).sum(0)/6;s=(cm[:,k]*np.sin(ang)[:,None]).sum(0)/6
                R=T.copy()
                for m in range(12):R[md==m]-=R[md==m].mean(0)
                w=np.isin(md,[11,0,1]) if b>=6 else np.isin(md,[5,6,7]);su=np.isin(md,[5,6,7]) if b>=6 else np.isin(md,[11,0,1])
                return T[:,k].mean(),T.mean(0)[k].std(),np.hypot(c,s).mean(),R[w][:,k].std(),R[su][:,k].std()
            a=stat(Tr,mdays);g=stat(Tg,mdays)
            print('  北緯%d〜%d %s: 平均 %.1f→%.1f | 場所の標準偏差 %.1f→%.1f | 振幅 %.1f→%.1f | 揺らぎ冬 %.1f→%.1f 夏 %.1f→%.1f'%(b*15-90,b*15-75,nm,a[0],g[0],a[1],g[1],a[2],g[2],a[3],g[3],a[4],g[4]))
    kk=(np.abs(lat)[:,None]>25)&(np.abs(lat)[:,None]<75)&mask
    for nm,T in (('実測',Tr),('生成',Tg)):
        R=T.copy()
        for m in range(12):R[mdays==m]-=R[mdays==m].mean(0)
        print('  %s 1日相関 %.2f 5日相関 %.2f'%(nm,np.corrcoef(R[:-1][:,kk].ravel(),R[1:][:,kk].ravel())[0,1],np.corrcoef(R[:-5][:,kk].ravel(),R[5:][:,kk].ravel())[0,1]))
# 試験A: 2015で作った表→生成→2016と比べる(全経度)
tabs=fit_tables(CL5,T5-0,m5,ok)
# 日々の揺らぎ表は標高補正なしで十分(日−月平均)
Tg=generate(tabs,ok,len(t6),m6,d6);report(Tg,T6,m6,'試験A 2015の表→2016と比較(全経度・同じ場所の別の年)',ok)
# 試験B: 経度0〜180度の表だけで作る→経度180〜360度側と比べる
tabsB=fit_tables(CL5,T5,m5,ok&lonA[None]);TgB=generate(tabsB,ok,len(t6),m6,d6);report(TgB,T6,m6,'試験B 経度0〜180度の表→経度180〜360度側の2016と比較',ok&~lonA[None])
