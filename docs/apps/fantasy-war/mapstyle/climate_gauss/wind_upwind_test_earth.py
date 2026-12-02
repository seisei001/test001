import numpy as np,xarray as xr,glob
D='/home/claude/earthdata/';S='/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/ocean/d1/'
W=np.load('w1.npz');land=W['land'];lat=W['lat'];lon=W['lon']   # 73x144 N→S
lon=np.asarray(lon);H,Wd=land.shape
fs=sorted(glob.glob(S+'gpcp_v01r03_daily_d2015*.nc'));P=np.stack([xr.open_dataset(f).precip.values[0] for f in fs])   # 365,180,360 (S→N)
glat=xr.open_dataset(fs[0]).latitude.values;glon=xr.open_dataset(fs[0]).longitude.values
da=xr.DataArray(P,dims=('t','lat','lon'),coords={'lat':glat,'lon':glon})
da=da.interp(lat=lat[::-1],lon=lon+0.0,kwargs={'fill_value':None}).values[:,::-1]       # →N→S 2.5度
da=np.nan_to_num(da);print('雨',da.shape)
L=np.log1p(da);from scipy.ndimage import uniform_filter1d;L=L-uniform_filter1d(L,31,axis=0,mode='wrap')
mon=(np.arange(365)//30.5).astype(int).clip(0,11)
# 風(月平均)
def monthly(var,lev):
    a=xr.open_dataset(D+'p_%s.2015.nc'%var)[var]
    a=a.sel(level=lev).values;return np.stack([a[(np.arange(365)//30.5).astype(int).clip(0,11)==m].mean(0) for m in range(12)])
def sfc(var):
    a=xr.open_dataset(D+'%s.sig995.2015.nc'%var)[var].values[:365];return np.stack([a[mon==m].mean(0) for m in range(12)])
winds={'緯度帯の固定向き(いま)':None,'地表付近の月平均風':(sfc('uwnd'),sfc('vwnd')),'850hPaの月平均風':(monthly('uwnd',850),monthly('vwnd',850)),'500hPaの月平均風':(monthly('uwnd',500),monthly('vwnd',500))}
latr=np.deg2rad(lat);cosl=np.maximum(np.cos(latr),0.05)
lands=np.argwhere(land&(np.abs(lat)[:,None]<=70)&(np.abs(lat)[:,None]>=0))
li,lj=lands[:,0],lands[:,1]
def trace(ud,vd,maxs=24):
    """各陸マスから風上へ直線(向きは固定)でたどり最初の海マス。ud,vd=風(東・北向き)。戻り=海の行列,距離km"""
    n=len(li);ui=np.full(n,-1);uj=np.full(n,-1);dist=np.zeros(n)
    sp=np.hypot(ud,vd)+1e-6;ex=-ud/sp;ey=-vd/sp
    done=np.zeros(n,bool)
    for k in range(1,maxs+1):
        la=lat[li]+ey*2.5*k;lo=(lon[lj]+ex*2.5*k/np.maximum(np.cos(np.deg2rad(lat[li])),0.15))%360
        i2=np.clip(np.round((90-la)/2.5).astype(int),0,H-1);j2=(np.round(lo/2.5).astype(int))%Wd
        hit=(~land[i2,j2])&(~done);ui[hit]=i2[hit];uj[hit]=j2[hit];dist[hit]=k*2.5*111*np.maximum(np.cos(np.deg2rad(lat[li][hit])),0.2) if False else k*2.5*111;done|=hit
    return ui,uj,dist,done
ALL={}
def run(name,w):
    out={}
    ud=np.zeros((12,len(li)));vd=np.zeros((12,len(li)))
    for m in range(12):
        if w is None:
            a=np.abs(lat[li]);west=(a>=30)&(a<60);ud[m]=np.where(west,8.0,-8.0);vd[m]=0
        else:
            ud[m]=w[0][m][li,lj] if w[0][m].shape==land.shape else w[0][m][-1]
            vd[m]=w[1][m][li,lj]
    UI=np.zeros((12,len(li)),int);UJ=np.zeros((12,len(li)),int);DS=np.zeros((12,len(li)));OK=np.zeros((12,len(li)),bool)
    for m in range(12):UI[m],UJ[m],DS[m],OK[m]=trace(ud[m],vd[m])
    best=np.full(len(li),-9.0)
    # 各マス・各遅れで相関
    cors=[]
    for lag in range(4):
        t=np.arange(lag,365);m=mon[t]
        a=L[t][:,li,lj];ut=UI[m];vt=UJ[m];b=L[t-lag][np.arange(len(t))[:,None],ut,vt]
        ok=OK[m]
        a=np.where(ok,a,np.nan);b=np.where(ok,b,np.nan)
        am=np.nanmean(a,0);bm=np.nanmean(b,0);aa=a-am;bb=b-bm
        c=np.nansum(aa*bb,0)/np.sqrt(np.nansum(aa**2,0)*np.nansum(bb**2,0)+1e-9);c[ok.sum(0)<200]=np.nan;cors.append(c)
    c=np.nanmax(np.stack(cors),0);dist=np.nanmean(np.where(OK,DS,np.nan),0)
    res={}
    for zn,(lo,hi) in {'熱帯0〜25度':(0,25),'中緯度30〜60度':(30,60)}.items():
        mm=(np.abs(lat[li])>=lo)&(np.abs(lat[li])<hi);row=[]
        for dl,dh in ((0,500),(500,1000),(1000,1800)):
            s=mm&(dist>=dl)&(dist<dh)&np.isfinite(c);row.append('%.2f(n=%d)'%(c[s].mean() if s.sum()>5 else np.nan,s.sum()))
        res[zn]=row
    ALL[name]=(c,dist);ok_frac=OK.mean()
    print('%-22s 海に届いた割合%.2f'%(name,ok_frac))
    for k,v in res.items():print('   ',k,' / '.join(v))
for k,w in winds.items():run(k,w)

names=list(ALL);cs=np.stack([ALL[n][0] for n in names]);ds=np.stack([ALL[n][1] for n in names]);v=np.isfinite(cs).all(0)
print('\n同じ陸マス%d個で比較(全緯度0〜70度): 平均の相関 / 平均の距離km'%v.sum())
for k,n in enumerate(names):print('  %-22s %.3f / %.0f'%(n,cs[k][v].mean(),ds[k][v].mean()))
for zn,(lo,hi) in {'熱帯0〜25度':(0,25),'中緯度30〜60度':(30,60)}.items():
    mm=v&(np.abs(lat[li])>=lo)&(np.abs(lat[li])<hi);print(zn,mm.sum(),' '.join('%s=%.3f'%(n[:6],cs[k][mm].mean()) for k,n in enumerate(names)))
# 距離を揃える: 距離が同程度(800〜1400km)のマスだけ
mm=v&(ds.min(0)>=600)&(ds.max(0)<=1500);print('距離が全風で600〜1500kmのマス',mm.sum(),' '.join('%s=%.3f'%(n[:6],cs[k][mm].mean()) for k,n in enumerate(names)))
