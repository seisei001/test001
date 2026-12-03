import numpy as np,xarray as xr
Z=np.load('temp1.npz');C5=Z['C5'];C6=Z['C6'];h=Z['h'];dist=Z['dist_km'];sb=Z['sb'];lat=Z['lat'];land=Z['land'];LAPSE=float(Z['lapse'])
H,Wd=land.shape;ok=(np.abs(lat)<=80)[:,None]*np.ones((1,Wd),bool)
adj=-LAPSE*h/1000    # 標高補正(海面換算にするには −LAPSE×h を引く=+6×km)
def sea_level(C):return C-adj[None]*(-1)*0+(-LAPSE)*0 if False else C+(-LAPSE)*(-1)*0
CL5=C5+(-LAPSE)*h[None]/1000*(-1)   # 海面換算(気温+減率×標高。LAPSEは負なので-LAPSE=+)
CL5=C5-LAPSE*h[None]/1000           # LAPSE<0 → +|L|×km
CL6=C6-LAPSE*h[None]/1000
lonA=np.arange(Wd)<Wd//2
def groups(kind):
    db=np.digitize(dist,[1,500,1200,2500])
    if kind=='緯度帯のみ':return sb[:,None]*np.ones((1,Wd),int)
    if kind=='緯度帯×陸海':return sb[:,None]*2+land.astype(int)
    if kind=='緯度帯×陸海×海からの距離':return sb[:,None]*10+db
def table(CL,mask,g):
    tab={}
    for k in np.unique(g[mask]):
        mk=mask&(g==k);tab[k]=CL[:,mk].mean(1)   # 12
    return tab
def predict(tab,g,mask):
    P=np.full((12,)+land.shape,np.nan)
    for k,v in tab.items():
        mk=mask&(g==k);P[:,mk]=v[:,None]
    return P
def rms(P,CL,mask,sel):
    m=mask&sel&np.isfinite(P).all(0);return np.sqrt(((P-CL)[:,m]**2).mean()),m.sum()
sel_land=land;sel_sea=~land
print('地球の月平均気温(海面換算→標高で戻す)を、表で再現する誤差 RMS ℃(表=経度0〜180度側で作り、経度180〜360度側で試験/表=2015で作り2016で試験)')
for kind in ('緯度帯のみ','緯度帯×陸海','緯度帯×陸海×海からの距離'):
    g=groups(kind)
    tab=table(CL5,ok&lonA[None],g);P=predict(tab,g,ok&~lonA[None])
    P=P+LAPSE*h[None]/1000*(-1)*(-1)*0  # 戻す: 標高の分を引く
    Pr=P+LAPSE*h[None]/1000      # 海面換算→実際(LAPSE<0 なので低くなる)
    el,nl=rms(Pr,C5,ok&~lonA[None],land);es,ns=rms(Pr,C5,ok&~lonA[None],~land)
    tab2=table(CL5,ok,g);P2=predict(tab2,g,ok)+LAPSE*h[None]/1000
    yl,_=rms(P2,C6,ok,land);ys,_=rms(P2,C6,ok,~land)
    print('  %-22s 経度別試験: 陸%.2f 海%.2f / 年別(2015→2016): 陸%.2f 海%.2f'%(kind,el,es,yl,ys))
# 標高補正の効き(距離付きの表で標高なし対あり)
g=groups('緯度帯×陸海×海からの距離');tab=table(C5,ok&lonA[None],g);P=predict(tab,g,ok&~lonA[None]);print('  (標高補正なしの陸) %.2f'%rms(P,C5,ok&~lonA[None],land)[0])
# 日々の揺らぎ: 2016の日々 − 2015の表(月補間は省略=月平均)
T6=xr.open_dataset('/home/claude/earthdata/air.sig995.2016.nc').air.values-273.15;t6=xr.open_dataset('/home/claude/earthdata/air.sig995.2016.nc').time.values
m6=(t6.astype('datetime64[M]').astype(int))%12
g=groups('緯度帯×陸海×海からの距離');tab=table(CL5,ok,g);P=predict(tab,g,ok)+LAPSE*h[None]/1000
R=T6-P[m6]       # 日々の残り(月の表+標高からのずれ)
print('\n日々の残り(2016の日 − 2015で作った月の表)の標準偏差 ℃ 北半球 冬/夏(陸 / 海)・1日相関')
for lo in range(15,90,15):
    mk=(lat>=lo-15)&(lat<lo);out=[]
    for nm,lm in (('陸',land),('海',~land)):
        k=mk[:,None]&lm&ok
        w=np.isin(m6,[11,0,1]);s=np.isin(m6,[5,6,7])
        if k.sum()<10:out.append('-');continue
        out.append('%s 冬%.1f/夏%.1f'%(nm,R[w][:,k].std(),R[s][:,k].std()))
    print('  北緯%d〜%d度  '%(lo-15,lo)+'  '.join(out))
# 日々の残りをさらに月平均を引いた揺らぎに
Rf=R.copy()
for k in range(12):Rf[m6==k]-=Rf[m6==k].mean(0)
kk=(np.abs(lat)>=25)&(np.abs(lat)<=75);kk=kk[:,None]&ok
ac1=np.corrcoef(Rf[:-1][:,kk].ravel(),Rf[1:][:,kk].ravel())[0,1];ac5=np.corrcoef(Rf[:-5][:,kk].ravel(),Rf[5:][:,kk].ravel())[0,1]
print('揺らぎ(月平均を引く)の標準偏差 %.1f℃・1日相関 %.2f・5日相関 %.2f'%(Rf[:,kk].std(),ac1,ac5))
# 分散の内訳(25〜75度): 土台(緯度帯)・季節・場所・揺らぎ
Tt=T6[:,kk]; tot=Tt.var()
base=Tt.mean(0);print('全分散 %.0f'%tot)
