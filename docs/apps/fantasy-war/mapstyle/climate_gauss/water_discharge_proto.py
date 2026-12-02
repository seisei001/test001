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
# ---- 雨(確定土台の生成器)・年降水は世界地図のハイブリッド
T=365;rain,info=world_rain(lat,land,T,3,annual=P)
rain=np.asarray(rain,np.float32);print('雨',rain.shape,'陸の年降水平均 %.0f'%rain.sum(0)[land].mean())
# ---- 流出=雨×流出割合(PWGの潜在蒸発で、降水と潜在蒸発の小さい方を蒸発とする)+ゆっくりの土の水(仮)
A_pet=np.fromfile('A_cl_pet.bin',np.float32);lat_c=np.fromfile('A_lat.bin',np.float32);lon_c=np.fromfile('A_lon.bin',np.float32)
iy=np.clip(((90-lat_c)/180*h).astype(int),0,h-1);ix=np.clip((((lon_c+180)%360)/360*w).astype(int),0,w-1);pix=iy*w+ix
cnt=np.bincount(pix,minlength=h*w);PET=np.where(cnt>0,np.bincount(pix,A_pet,h*w)/np.maximum(cnt,1),np.nan).reshape(h,w);PET=np.where(np.isfinite(PET),PET,np.nanmean(PET))

ann=rain.sum(0);ratio=np.where(land&(ann>0),np.maximum(ann-np.minimum(ann,PET),0)/np.maximum(ann,1e-6),0)
TAU_SOIL=30.0   # 仮(日)
a_s=1-np.exp(-1/TAU_SOIL)
lf=land.ravel();li=np.where(lf)[0];nl=len(li);idx=-np.ones(h*w,np.int64);idx[li]=np.arange(nl)
RL=(rain.reshape(T,-1)[:,li]*ratio.ravel()[li][None]).astype(np.float32);rainL=rain.reshape(T,-1)[:,li].T.copy();del rain
run3=np.empty_like(RL)
for c0 in range(0,nl,20000):
    X=np.concatenate([RL[:,c0:c0+20000]]*3,0);Y=lfilter([a_s],[1,-(1-a_s)],X,axis=0).astype(np.float32)[T:2*T];run3[:,c0:c0+20000]=Y
run3*=RL.sum(0)/np.maximum(run3.sum(0),1e-9);del RL
order=np.argsort(-ss.ravel(),kind='stable');bf=best.ravel()
Q=run3.T.copy();acc=run3.sum(0).astype(np.float64)
tau=np.sqrt((dxk*np.ones((1,w)))**2+dyk**2).ravel()/86.4;al=1-np.exp(-1/np.maximum(tau,1e-3))
tosea=np.zeros(T)
for p in order:
    if not lf[p]: break
    k=bf[p]
    if k<0: continue
    ip=idx[p]
    if al[p]<0.999: Q[ip]=lfilter([al[p]],[1,-(1-al[p])],Q[ip])
    i,j=divmod(p,w);di,dj=N8[k];a=i+di
    if not(0<=a<h): continue
    q=a*w+(j+dj)%w
    if lf[q]: Q[idx[q]]+=Q[ip];acc[idx[q]]+=acc[ip]
    else: tosea+=Q[ip]
print('海へ出る年量/流出の年量 %.3f'%(tosea.sum()/run3.sum()))
np.save('Q.npy',Q);np.save('Qacc.npy',acc);np.save('Qli.npy',li)
cv=lambda x:x.std(1)/np.maximum(x.mean(1),1e-9)
qs=np.percentile(acc,[50,90,99,99.9])
print('集水の大きさ別: 川の日量の変動係数 / 同じマスの雨の変動係数 / 月最大÷月最小(中央値)')
for lo,hi,nm in [(0,qs[0],'下位半分'),(qs[0],qs[1],'50-90%'),(qs[1],qs[2],'90-99%'),(qs[2],qs[3],'99-99.9%'),(qs[3],1e30,'上位0.1%')]:
    m=(acc>=lo)&(acc<hi)&(Q.mean(1)>1e-3)
    if m.sum()<5: continue
    mon=Q[m][:,:360].reshape(-1,12,30).mean(2);print('%-9s n=%6d  Q %.2f  雨 %.2f  月最大/最小 %.1f'%(nm,m.sum(),np.median(cv(Q[m])),np.median(cv(rainL[m])),np.median(mon.max(1)/np.maximum(mon.min(1),1e-6))))
