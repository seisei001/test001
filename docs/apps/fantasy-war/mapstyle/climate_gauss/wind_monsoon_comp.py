"""季節風だけを取り出して『らしく』作り、土台へ合成する(ユーザー 12-04)。
取り出し: 地球の風の 夏(6-8月)−冬(12-2月) の半分から、同じ緯度の平均を引いた残り=季節風の成分。
つくり方: 大きな陸ごとに『夏の低気圧』を1つ置く(ガウス形・広がり=陸の大きさの平方根×c・陸の中心から赤道側へδ度ずらす)。風=低気圧へ流れ込む向きを自転で角度θ曲げる(北=反時計・南=時計)。大きさ=a×広がり^p。南半球の陸は季節が逆。係数(a,θ,c,δ,p)は全部の陸で共通=少数なので、1つの陸を外して学習しても当てられるかを確かめられる。"""
import sys,os,numpy as np,itertools
from scipy import ndimage as ndi
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from wind_gen import grid_lat,CELL
from wind_thermal import load_earth
o=np.load(os.path.join(HERE,'cache','obs.npz')); land=o['eland']; H,W=land.shape; lat=grid_lat(H); lonw=(np.arange(W)*2.5+180)%360
z=np.load('/home/claude/earthdata/earth05.npz')['z'].astype(float).reshape(72,5,144,5).mean((1,3))
T,u73,v73,lat73=load_earth(850)
reg=lambda a: np.stack([np.stack([np.interp(-lat,-lat73,a[m][:,j]) for j in range(W)],1) for m in range(12)])
U=np.roll(reg(u73),-72,axis=2);V=np.roll(reg(v73),-72,axis=2)   # NCEPは経度0起点・陸と標高は−180起点なので揃える
ok=(z<1500)&(np.abs(lat)<60)[:,None]
def monsoon_obs():
    out=[]
    for A in (U,V):
        d=(A[[5,6,7]].mean(0)-A[[11,0,1]].mean(0))/2
        zm=np.array([d[i][ok[i]].mean() if ok[i].sum()>3 else 0 for i in range(H)]); out.append(d-zm[:,None])
    return np.stack(out)
cosl=np.maximum(np.cos(np.deg2rad(lat)),.05)[:,None]*np.ones((H,W))
def landmasses(land):
    """大きな陸を見つける(細い陸橋は切る)。赤道をまたぐ陸は北と南に分ける。戻り=[(名前?, 中心lat, 中心lon, 面積km2, 陸のマスク)]"""
    land=land.copy(); land[(lat>72)|(lat<-58)]=False; land[(lat[:,None]>58)&(lonw[None,:]>295)&(lonw[None,:]<345)]=False   # 南極・グリーンランド・北極の島は除く
    er=ndi.binary_erosion(land,structure=np.ones((3,3)),iterations=2,border_value=0)
    lab,n=ndi.label(er); # 経度の周期をつなぐ
    for i in range(H):
        if er[i,0] and er[i,-1] and lab[i,0]!=lab[i,-1]: lab[lab==lab[i,-1]]=lab[i,0]
    area_cell=(CELL*CELL*cosl)
    big=[k for k in np.unique(lab) if k>0 and (area_cell*(lab==k)).sum()>1.5e6 and abs(lat[np.where(lab==k)[0]].mean())<65]
    dist,ind=ndi.distance_transform_edt(lab==0,return_indices=True); full=lab[ind[0],ind[1]]*land*(dist<=2)*np.isin(lab[ind[0],ind[1]],big)
    res=[]
    for k in big:
        m=(full==k)
        for hem in (1,-1):
            mm=m&((lat[:,None]*np.ones((H,W)))*hem>0)
            a=(area_cell*mm).sum()
            if a<1.5e6: continue
            ii,jj=np.where(mm); w=area_cell[ii,jj]; la=(lat[ii]*w).sum()/w.sum()
            ang=np.deg2rad(lonw[jj]); lo=np.rad2deg(np.arctan2((np.sin(ang)*w).sum(),(np.cos(ang)*w).sum()))%360
            res.append((la,lo,a,mm))
    return res
def comp_field(lms,par,which=None):
    """par=(a,theta度,c,delta度,p)。戻り=(2,H,W)の季節風の成分(夏−冬の半分に対応する向き)"""
    a,th,c,dl,p=par; out=np.zeros((2,H,W)); LAT=lat[:,None]*np.ones((H,W)); LON=lonw[None,:]*np.ones((H,W))
    for n,(la,lo,ar,mm) in enumerate(lms):
        if which is not None and n not in which: continue
        h=1 if la>0 else -1; s=h  # 南半球は季節が逆
        la0=la-h*dl; sig=c*np.sqrt(ar); dxl=((LON-lo+180)%360-180)*111.*cosl; dyl=(LAT-la0)*111.
        G=np.exp(-(dxl**2+dyl**2)/(2*sig**2)); gx=-G*dxl/sig**2; gy=-G*dyl/sig**2   # 中心へ向かう向き
        t=np.deg2rad(th)*h; ux=np.cos(t)*gx-np.sin(t)*gy; uy=np.sin(t)*gx+np.cos(t)*gy
        out[0]+=s*a*sig**p*ux*1000; out[1]+=s*a*sig**p*uy*1000
    return out
def near(lms,km=4000.):
    LAT=lat[:,None]*np.ones((H,W)); LON=lonw[None,:]*np.ones((H,W)); m=np.zeros((H,W),bool)
    for la,lo,ar,_ in lms: m|=np.hypot(((LON-lo+180)%360-180)*111.*cosl,(LAT-la)*111.)<km
    return m
def fit(lms,M,which):
    best=None; NR=near([lms[n] for n in which])&ok
    for th,c,dl,p in itertools.product((-60,-30,0,30,60,90,120,150,180),(0.25,0.4,0.6),(-10,0,10,20),(0.,0.5,1.)):
        F=comp_field(lms,(1,th,c,dl,p),which); msk=ok&(sum(lms[n][3] for n in which)>0 if False else True)
        x=np.concatenate([F[0][NR],F[1][NR]]); y=np.concatenate([M[0][NR],M[1][NR]]); a=(x*y).sum()/(x*x).sum(); r=1-((y-a*x)**2).sum()/(y**2).sum()
        if best is None or r>best[0]: best=(r,(a,th,c,dl,p))
    return best
if __name__=='__main__':
    lms=landmasses(land); M=monsoon_obs(); names=['%s%s(%.0fN %.0fE %.0f万km2)'%('北' if la>0 else '南','',la,lo,ar/1e4) for la,lo,ar,_ in lms]
    print('見つけた大きな陸:',' / '.join(names))
    print('観測の季節風の成分の大きさ(標準偏差 u/v m/s): %.2f/%.2f'%(M[0][ok].std(),M[1][ok].std()))
    allk=list(range(len(lms))); r,par=fit(lms,M,allk); print('全部の陸で共通の係数で合わせた(学習内): 説明率 %.3f  a=%.2g θ=%d° c=%.2f δ=%d° p=%.1f'%(r,*par))
    F=comp_field(lms,par,allk)
    def rm(A,la,lb,lo,hi): ii=(lat>=la)&(lat<=lb); jj=(lonw>=lo)&(lonw<=hi); return A[ii][:,jj].mean()
    for nm,(la,lb,lo,hi,k) in {'南アジア u(5〜30N・60〜100E)':(5,30,60,100,0),'東アジア v(20〜40N・100〜140E)':(20,40,100,140,1),'西アフリカ v(5〜15N・340〜380E→0〜20E)':(5,15,0,20,1),'北米南西 v(25〜35N・240〜260E)':(25,35,240,260,1),'オーストラリア北部 u(−20〜−10・120〜150E)':(-20,-10,120,150,0)}.items():
        print('  %-36s 観測 %5.1f・合成 %5.1f m/s'%(nm,rm(M[k],la,lb,lo,hi),rm(F[k],la,lb,lo,hi)))
    print('1つの陸を外して学習→その陸の周りで試験(外した陸の中心から3000km以内のパターン相関)')
    LAT=lat[:,None]*np.ones((H,W)); LON=lonw[None,:]*np.ones((H,W))
    for n,(la,lo,ar,mm) in enumerate(lms):
        rest=[k for k in allk if k!=n]; r2,pr=fit(lms,M,rest); Fn=comp_field(lms,pr,allk)
        dd=np.hypot(((LON-lo+180)%360-180)*111.*cosl,(LAT-la)*111.); sel=ok&(dd<3500)
        x=np.concatenate([Fn[0][sel],Fn[1][sel]]); y=np.concatenate([M[0][sel],M[1][sel]]); cc=np.corrcoef(x,y)[0,1]
        print('  外した陸 %s: 相関 %.2f・大きさ比(合成/観測の標準偏差) %.2f'%(names[n],cc,x.std()/y.std()))
