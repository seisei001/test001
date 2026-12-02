import time;_t=time.time()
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
np.save('rain16.npy',rain.astype(np.float16));np.save('ratio.npy',ratio.astype(np.float32));np.save('best.npy',best);np.save('lev.half.npy',lev);np.save('land.half.npy',land);np.save('dxk.npy',dxk)

print('保存 %.0f秒'%(time.time()-_t))
