"""らしく一年の風を作る簡易計算(ユーザー 12-04「簡易計算で十分・細かなところはガウスで揺らす」)。
①土台=緯度×月×陸/海の風の表(地球の実測 NCEP 850hPa 月平均から) ②陸海の向きの項=陸の割合をなめらかにした傾きに比例(帯×月ごとに地球で係数を測定) ③残り=自らの分布のガウス場(標準偏差=帯×陸海×季節の表・広がり=東西/南北の距離・月→翌月の持続)。
使い方: python3 -I wind_gen.py test (経度の半分で学習→残り半分で試験) / from wind_gen import train, generate"""
import sys,os,numpy as np
from scipy.ndimage import gaussian_filter, uniform_filter1d
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
CELL=2.5*111.0
def grid_lat(H): return 90-2.5*(np.arange(H)+.5)
def smooth_land(land,sig_km=1500.):
    H,W=land.shape; lat=grid_lat(H); out=np.zeros((H,W))
    f=land.astype(float)
    for i in range(H):  # 緯度ごとに東西の長さをkmで揃える
        s=max(sig_km/(CELL*max(np.cos(np.deg2rad(lat[i])),.2)),.5); out[i]=gaussian_filter(f[i],s,mode='wrap')
    return gaussian_filter(out,[sig_km/CELL,0],mode='nearest')
def grads(Lf):
    gy=-np.gradient(Lf,axis=0)/CELL*1000; gx=np.gradient(Lf,axis=1,)/CELL*1000   # 北向き・東向きの増加(/1000km)
    lat=grid_lat(Lf.shape[0]); gx=gx/np.maximum(np.cos(np.deg2rad(lat)),.2)[:,None]; return gx,gy
BANDS=[(0,15),(15,30),(30,45),(45,60),(60,75),(75,90)]
def bidx(lat): return np.minimum((np.abs(lat)//15).astype(int),5)
def train(U,V,land,elev,cols):
    """U,V=(12,H,W)月平均風・cols=学習に使う経度の添字。戻り=表の辞書"""
    H,W=land.shape; lat=grid_lat(H); m=np.zeros((H,W),bool); m[:,cols]=True; ok=m&(elev<1500)
    base=np.zeros((2,12,H,2)); 
    for k,A in enumerate((U,V)):
        for c in (0,1):
            sel=(land==bool(c))&ok
            for i in range(H):
                s=sel[i]; base[k,:,i,c]=A[:,i,s].mean(1) if s.sum()>=3 else np.nan
    for k in range(2):
        for c in (0,1):  # 欠けた行は他の陸海・隣の行で埋め、緯度方向になめらかに
            b=base[k,:,:,c]; o=base[k,:,:,1-c]; b[np.isnan(b)]=o[np.isnan(b)]
            for mth in range(12):
                x=b[mth]; g=~np.isnan(x); x[~g]=np.interp(np.where(~g)[0],np.where(g)[0],x[g]); b[mth]=np.convolve(np.pad(x,1,mode='edge'),[.25,.5,.25],'valid')
            base[k,:,:,c]=b
    B=np.stack([np.where(land[None],base[k][:,:,1][:,:,None],base[k][:,:,0][:,:,None]) for k in range(2)])  # (2,12,H,W)
    A=np.stack([U,V])-B
    gx,gy=grads(smooth_land(land)); coef=np.zeros((2,12,6,2))
    for k in range(2):
        for mth in range(12):
            for b in range(6):
                s=(bidx(lat)==b)[:,None]&ok
                if s.sum()<30: continue
                Xd=np.stack([gx[s],gy[s]],1); coef[k,mth,b]=np.linalg.lstsq(Xd,A[k,mth][s],rcond=None)[0]
    term=lambda: np.stack([np.stack([coef[k,mth,bidx(lat)][:,0][:,None]*gx+coef[k,mth,bidx(lat)][:,1][:,None]*gy for mth in range(12)]) for k in range(2)])
    R=A-term()
    std=np.zeros((2,6,2,2)); 
    for k in range(2):
        for b in range(6):
            for c in (0,1):
                for sn,months in enumerate(([11,0,1],[5,6,7])):
                    s=((bidx(lat)==b)[:,None]&(land==bool(c))&ok)
                    v=np.concatenate([R[k,mm][s] for mm in months]); std[k,b,c,sn]=v.std() if len(v)>20 else np.nan
    for k in range(2):  # 欠けは同じ要素の平均で
        std[k][np.isnan(std[k])]=np.nanmean(std[k])
    rho=np.zeros(2); 
    for k in range(2):
        a=R[k][:-1][:,ok]; b_=R[k][1:][:,ok]; rho[k]=np.corrcoef(a.ravel(),b_.ravel())[0,1]
    # 広がり: 東西・南北のe-fold(km)を帯ごとに(全月・全陸海)
    L=np.zeros((2,6,2))
    for k in range(2):
        for b in range(6):
            rows=np.where(bidx(lat)==b)[0]; 
            for ax in (0,1):
                cs=[]
                for lag in range(1,13):
                    xs=[];ys=[]
                    for i in rows:
                        for mth in range(12):
                            if ax==0:
                                a=R[k,mth,i]; bb=np.roll(R[k,mth,i],-lag); mk=ok[i]&np.roll(ok[i],-lag)
                            else:
                                if i+lag>=H: continue
                                a=R[k,mth,i]; bb=R[k,mth,i+lag]; mk=ok[i]&ok[i+lag]
                            xs.append(a[mk]); ys.append(bb[mk])
                    x=np.concatenate(xs); y=np.concatenate(ys); cs.append(np.corrcoef(x,y)[0,1] if len(x)>30 else 0)
                cs=np.array([1.0]+cs); j=np.argmax(cs<1/np.e) if (cs<1/np.e).any() else len(cs)-1
                d=(j-1)+(cs[j-1]-1/np.e)/max(cs[j-1]-cs[j],1e-6) if j>0 else 0.5
                L[k,b,ax]=max(d,0.5)*CELL*(np.cos(np.deg2rad(7.5+15*b)) if ax==0 else 1)
    return dict(B=B,base=base,coef=coef,std=std,rho=rho,L=L)
def generate(tab,land,seed=0):
    """一年12か月の風 (2,12,H,W)=土台+陸海の向きの項+ガウス場"""
    H,W=land.shape; lat=grid_lat(H); rng=np.random.default_rng(seed); gx,gy=grads(smooth_land(land)); out=np.zeros((2,12,H,W))
    if 'base' in tab: tab=dict(tab); tab['B']=np.stack([np.where(land[None],tab['base'][k][:,:,1][:,:,None],tab['base'][k][:,:,0][:,:,None]) for k in range(2)])   # 土台の表は緯度×月×陸海。世界の陸海に当てて展開
    for k in range(2):
        prev=None; rho=tab['rho'][k]
        for mth in range(12):
            f=np.zeros((H,W)); w=rng.standard_normal((H,W))
            for b in range(6):  # 帯ごとに広がりを変えて平滑(帯の境は後でなじませる)
                rows=bidx(lat)==b; sx=max(tab['L'][k,b,0]/CELL/np.maximum(np.cos(np.deg2rad(lat[rows])),.2).mean()/2,.3); sy=max(tab['L'][k,b,1]/CELL/2,.3)
                g=gaussian_filter(w,[sy,sx],mode=['nearest','wrap']); g/=g.std(); f[rows]=g[rows]
            f=gaussian_filter(f,[1.0,0],mode='nearest'); f/=f.std()
            if prev is not None: f=rho*prev+np.sqrt(1-rho**2)*f
            prev=f
            sn=0 if mth in (11,0,1) else 1 if mth in (5,6,7) else (0 if mth in (2,10) else 1)
            sd=np.zeros((H,W)); 
            for b in range(6):
                rows=(bidx(lat)==b)[:,None]; sd=np.where(rows,np.where(land,tab['std'][k,b,1,sn],tab['std'][k,b,0,sn]),sd)
            cf=tab['coef'][k,mth][bidx(lat)]; t=cf[:,0][:,None]*gx+cf[:,1][:,None]*gy
            out[k,mth]=tab['B'][k,mth]+t+sd*f
    return out

# ---- 季節風(陸ごとの夏の低気圧を置いて合成)。係数は wind_monsoon_comp.py で地球から取り出した共通の値。大きさは地球の季節風の大きさ(標準偏差 u1.32/v1.09 m/s)に1回だけ揃える(探索はしない)
MON_PAR=(1.0,-60.,0.60,0.,1.0)   # (a,θ度,c,δ度,p)  aは下の揃えで決める
def monsoon_comp(land,gain=None):
    from scipy import ndimage as ndi
    H,W=land.shape; lat=grid_lat(H); lonw=(np.arange(W)*2.5+180)%360; cosl=np.maximum(np.cos(np.deg2rad(lat)),.05)[:,None]*np.ones((H,W))
    area_cell=CELL*CELL*cosl; L=land.copy(); L[(lat>72)|(lat<-58)]=False; L[(lat[:,None]>58)&(lonw[None,:]>295)&(lonw[None,:]<345)]=False
    er=ndi.binary_erosion(L,structure=np.ones((3,3)),iterations=2,border_value=0); lab,n=ndi.label(er)
    for i in range(H):
        if er[i,0] and er[i,-1] and lab[i,0]!=lab[i,-1]: lab[lab==lab[i,-1]]=lab[i,0]
    big=[k for k in np.unique(lab) if k>0 and (area_cell*(lab==k)).sum()>1.5e6 and abs(lat[np.where(lab==k)[0]].mean())<65]
    lms=[]
    for k in big:
        for hem in (1,-1):
            mm=(lab==k)&((lat[:,None]*np.ones((H,W)))*hem>0); a=(area_cell*mm).sum()
            if a<1.5e6: continue
            ii,jj=np.where(mm); w=area_cell[ii,jj]; la=(lat[ii]*w).sum()/w.sum(); ang=np.deg2rad(lonw[jj]); lo=np.rad2deg(np.arctan2((np.sin(ang)*w).sum(),(np.cos(ang)*w).sum()))%360; lms.append((la,lo,a))
    a_,th,c,dl,p=MON_PAR; out=np.zeros((2,H,W)); LAT=lat[:,None]*np.ones((H,W)); LON=lonw[None,:]*np.ones((H,W))
    for la,lo,ar in lms:
        h=1 if la>0 else -1; sig=c*np.sqrt(ar); dx=((LON-lo+180)%360-180)*111.*cosl; dy=(LAT-(la-h*dl))*111.
        G=np.exp(-(dx**2+dy**2)/(2*sig**2)); gx=-G*dx/sig**2; gy=-G*dy/sig**2; t=np.deg2rad(th)*h
        out[0]+=h*sig**p*(np.cos(t)*gx-np.sin(t)*gy)*1000; out[1]+=h*sig**p*(np.sin(t)*gx+np.cos(t)*gy)*1000
    near=np.zeros((H,W),bool)
    for la,lo,ar in lms: near|=np.hypot(((LON-lo+180)%360-180)*111.*cosl,(LAT-la)*111.)<4000
    if gain is None:
        tgt=(1.32,1.09); gain=np.array([tgt[k]/out[k][near&(np.abs(lat)<60)[:,None]].std() for k in range(2)])
    return out*gain[:,None,None],gain
def add_monsoon(wind,land,gain=None):
    """wind=(2,12,H,W)に季節風を足す。7月(m=6)が+1・1月が−1の年周期"""
    M,gain=monsoon_comp(land,gain); f=np.cos(2*np.pi*(np.arange(12)+.5-6.5)/12)
    return wind+M[:,None]*f[None,:,None,None],gain
if __name__=='__main__':
    from wind_thermal import load_earth
    o=np.load(os.path.join(HERE,'cache','obs.npz')); land=o['eland']; H,W=land.shape; lat=grid_lat(H)
    z=np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float).reshape(72,5,144,5).mean((1,3))
    T,u73,v73,lat73=load_earth(850)
    reg=lambda a: np.stack([np.stack([np.interp(-lat,-lat73,a[m][:,j]) for j in range(W)],1) for m in range(12)])
    U=np.roll(reg(u73),-72,axis=2);V=np.roll(reg(v73),-72,axis=2); lon=((np.arange(W)*2.5+180)%360)/2.5   # NCEPは経度0起点・陸と標高は−180起点なので揃える
    for name,tr,te in (('西半分で学習→東半分で試験',lon<72,lon>=72),('東半分で学習→西半分で試験',lon>=72,lon<72)):
        tab=train(U,V,land,z,np.where(tr)[0]); ok=(z<1500)&(np.abs(lat)<75)[:,None]&te[None,:]
        gx,gy=grads(smooth_land(land)); Aobs=np.stack([U,V])-tab['B']
        term=np.stack([np.stack([tab['coef'][k,m][bidx(lat)][:,0][:,None]*gx+tab['coef'][k,m][bidx(lat)][:,1][:,None]*gy for m in range(12)]) for k in range(2)])
        print('==',name)
        for k,nm in ((0,'東西風u'),(1,'南北風v')):
            tot=(Aobs[k][:,ok]**2).sum(); r2=1-((Aobs[k][:,ok]-term[k][:,ok])**2).sum()/tot
            print('  %s: 土台(帯平均の表)を引いた残りのうち 陸海の向きの項で説明できる分 %.3f'%(nm,r2))
        Wd=generate(tab,land,0)
        for k,nm in ((0,'u'),(1,'v')):
            print('  標準偏差(観測の偏差/生成の偏差 m/s) %s: '%nm+' '.join('%d〜%d度 %.1f/%.1f'%(lo,hi,Aobs[k][:,((np.abs(lat)>=lo)&(np.abs(lat)<hi))[:,None]&ok].std(),(Wd[k]-tab['B'][k])[:,((np.abs(lat)>=lo)&(np.abs(lat)<hi))[:,None]&ok].std()) for lo,hi in ((0,15),(15,30),(30,60))))
        okfull=lambda a: a
        # 風向きの符号の一致(東西風)・季節風の地域
        def reg_mean(A,la,lb,lo,hi,months): 
            ii=(lat>=la)&(lat<=lb); jj=(lon*2.5>=lo)&(lon*2.5<=hi)&te
            return A[months][:,ii][:,:,jj].mean()
        for nm,(la,lb,lo,hi,kk,months) in {'南アジア 夏(6-8月)の東西風u(5〜30N・60〜100E)':(5,30,60,100,0,[5,6,7]),'東アジア 夏の南北風v(20〜40N・100〜140E)':(20,40,100,140,1,[5,6,7]),'東アジア 冬の南北風v':(20,40,100,140,1,[11,0,1])}.items():
            if te.sum()==72 and not (lo/2.5>=72 if te[100] else hi/2.5<72): pass
            full=np.stack([U,V])[kk]; base_=tab['B'][kk]; wb=base_+term[kk]
            try: print('  %s 観測 %.1f・土台だけ %.1f・土台+陸海項 %.1f m/s'%(nm,reg_mean(full,la,lb,lo,hi,months),reg_mean(base_,la,lb,lo,hi,months),reg_mean(wb,la,lb,lo,hi,months)))
            except Exception as e: print('  ',nm,'試験側の経度に含まれず')
        print('  広がり(km 東西/南北・学習側の測定): '+' '.join('%d〜%d度 %d/%d'%(lo,hi,tab['L'][0,b,0],tab['L'][0,b,1]) for b,(lo,hi) in enumerate(BANDS[:4])))
    tab=train(U,V,land,z,np.arange(W)); np.savez(os.path.join(HERE,'cache','wind_gen_tab.npz'),**tab); print('全経度で学習した表を cache/wind_gen_tab.npz に保存')
