import sys,heapq,numpy as np
from scipy.signal import lfilter
sys.path.insert(0,'/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
from land_carry import world_rain
W,H=1400,700;w,h=700,350
L=lambda n:np.fromfile('B_eq_%s.bin'%n,np.float32).reshape(H,W)
b2=lambda a:a.reshape(h,2,w,2).mean((1,3))
wc=np.rint(L('waterClass')).astype(int); land=b2((wc!=1).astype(float))>=0.5
elev=b2(L('elev')).astype(float); P=b2(L('precip')); lat=90-180*(np.arange(h)+.5)/h
pet=np.zeros((H,W),np.float32)
# ---- 水位(窪みを埋める)と向き
s=np.where(land,elev,-1e9);lev=np.full((h,w),np.inf);done=~land.copy();lev[~land]=s[~land]
N8=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)];hp=[]
for i in range(h):
    for j in range(w):
        if land[i,j] and (i in (0,h-1) or any(not land[i+di,(j+dj)%w] for di,dj in N8[:4] if 0<=i+di<h)): hp.append((elev[i,j],i,j));lev[i,j]=elev[i,j];done[i,j]=True
heapq.heapify(hp)
while hp:
    z,i,j=heapq.heappop(hp)
    for di,dj in N8:
        a=i+di;b=(j+dj)%w
        if a<0 or a>=h or done[a,b]: continue
        done[a,b]=True;lev[a,b]=max(elev[a,b],z+1e-3);heapq.heappush(hp,(lev[a,b],a,b))
dxk=np.maximum(np.cos(np.deg2rad(lat))[:,None],0.05)*(40075/w);dyk=40075/2/h
ss=np.where(land,lev,-1e9);best=np.full((h,w),-1);bs=np.zeros((h,w))
for k,(di,dj) in enumerate(N8):
    ns=np.roll(np.roll(ss,-di,0),-dj,1);d=np.sqrt((dj*dxk)**2+(di*dyk)**2*np.ones((h,1)));sl=(ss-ns)/d
    if di==-1: sl[0]=-1
    if di==1: sl[-1]=-1
    m=(sl>bs)&land;best[m]=k;bs[m]=sl[m]

lf=land.ravel();li=np.where(lf)[0];nl=len(li);idx=-np.ones(h*w,np.int64);idx[li]=np.arange(nl)
assert (li==np.load('Qli.npy')).all()
order=np.argsort(-ss.ravel(),kind='stable');bf=best.ravel()
cellarea=(dxk*np.ones((1,w))*dyk).ravel();area=cellarea[li].astype(np.float64).copy()
for p in order:
    if not lf[p]: break
    k=bf[p]
    if k<0: continue
    i,j=divmod(p,w);di,dj=N8[k];a=i+di
    if not(0<=a<h): continue
    q=a*w+(j+dj)%w
    if lf[q]: area[idx[q]]+=area[idx[p]]
np.save('Qarea_km2.npy',area);print('最大の集水面積 %.2e km2'%area.max())
Q=np.load('Q_tau.npy')
cv=lambda x:x.std(1)/np.maximum(x.mean(1),1e-9)
for lo,hi in [(1e3,1e4),(1e4,1e5),(1e5,1e7)]:
    m=(area>=lo)&(area<hi)&(Q.mean(1)>1e-3)
    mon=Q[m][:,:360].reshape(-1,12,30).mean(2)
    print('モデル %.0e-%.0e n=%d 日量の変動係数 %.2f 月最大/最小 %.1f'%(lo,hi,m.sum(),np.median(cv(Q[m])),np.median(mon.max(1)/np.maximum(mon.min(1),1e-6))))
