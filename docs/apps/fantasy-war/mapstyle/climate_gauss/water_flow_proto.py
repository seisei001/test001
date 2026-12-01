import numpy as np, heapq
from PIL import Image
W,H=1400,700
L=lambda n:np.fromfile('B_eq_%s.bin'%n,np.float32).reshape(H,W)
elev=L('elev');wl=L('waterLevel');wc=np.rint(L('waterClass')).astype(int);pr=L('precip');dis=L('discharge')
land=wc!=1; lake=(wc==2)|(wc==6)
surf=elev.astype(np.float64).copy(); surf[lake]=np.maximum(elev[lake],wl[lake])
# --- 水位の計算: 海から水位を上げながら広げる(窪みは出口の高さまで水が溜まる)
lev=np.full((H,W),np.inf); done=np.zeros((H,W),bool); h=[]
for i in range(H):
    for j in range(W):
        if not land[i,j]: lev[i,j]=surf[i,j]; done[i,j]=True
        
# 海に接する陸マスだけ入口にする
for i in range(H):
    for j in range(W):
        if land[i,j]:
            for di,dj in ((-1,0),(1,0),(0,-1),(0,1)):
                a=i+di;b=(j+dj)%W
                if 0<=a<H and not land[a,b]:
                    heapq.heappush(h,(surf[i,j],i,j)); lev[i,j]=surf[i,j]; done[i,j]=True; break
# 北端・南端の陸も入口(極は閉じない)
for j in range(W):
    for i in (0,H-1):
        if land[i,j] and not done[i,j]: heapq.heappush(h,(surf[i,j],i,j)); lev[i,j]=surf[i,j]; done[i,j]=True
N8=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
while h:
    z,i,j=heapq.heappop(h)
    for di,dj in N8:
        a=i+di;b=(j+dj)%W
        if a<0 or a>=H or done[a,b]: continue
        done[a,b]=True; lev[a,b]=max(surf[a,b],z+1e-3); heapq.heappush(h,(lev[a,b],a,b))
pool=np.where(land,lev-surf,0)                      # 水が溜まる深さ
print('窪みで水が溜まるマス(深さ>1m)',int((pool>1).sum()),' うち最大の深さ',float(pool.max()))
np.save('lev.npy',lev)
# --- 向きと速さ=水位面の傾き。溜まったマスは水面が平ら=傾き0 が自然に出る
lat=90-(np.arange(H)+.5)/H*180; dx=np.maximum(np.cos(np.deg2rad(lat))[:,None],0.05)*(40075/W); dy=40075/2/H
s=np.where(land,lev,-1e9); best=np.full((H,W),-1); bs=np.zeros((H,W))
for k,(di,dj) in enumerate(N8):
    ns=np.roll(np.roll(s,-di,0),-dj,1); dist=np.sqrt((dj*dx)**2+(di*dy)**2)
    sl=(s-ns)/dist
    if di==-1: sl[0]=-1
    if di==1: sl[-1]=-1
    b=(sl>bs)&land; best[b]=k; bs[b]=sl[b]
# 水位が同じ(平ら)の所は、海へ近づく向き(補助)を足す: 入口からの順で決めたい→順序つき
acc=np.where(land,pr,0).astype(np.float64)*dx*dy/1e3
order=np.argsort(-np.where(land,lev,-1e9).ravel(),kind='stable')
af=acc.ravel().copy(); bf=best.ravel(); lf=land.ravel()
for p in order:
    if not lf[p]: break
    k=bf[p]
    if k<0: continue
    i,j=divmod(p,W); di,dj=N8[k]; a=i+di
    if 0<=a<H: af[a*W+(j+dj)%W]+=af[p]
acc=af.reshape(H,W)
print('向きなし 陸マス',int(((best<0)&land).sum()))
m=land&(dis>0); print('相関(対数)PWG流量',round(float(np.corrcoef(np.log10(acc[m]+1),np.log10(dis[m]+1))[0,1]),3))
big=acc>np.percentile(acc[land],97); print('上位3%一致',round(float((big&(dis>np.percentile(dis[land],97))).sum()/big.sum()),3))
np.save('acc2.npy',acc);np.save('pool.npy',pool)
def pic(a):
    im=np.zeros((H,W,3),np.uint8);im[...]=(40,70,120)
    g=np.clip(elev/3000,0,1);im[land]=np.stack([120+80*g[land],140+40*g[land],90+100*g[land]],1).astype(np.uint8)
    t=np.percentile(a[land],95); r=np.clip((np.log10(np.maximum(a,1))-np.log10(max(t,1)))/1.5,0,1);mm=land&(a>t)
    im[mm]=np.stack([0*r[mm],120+120*r[mm],255*np.ones(mm.sum())],1).astype(np.uint8); im[land&(pool>1)]=(0,40,200); return im
Image.fromarray(np.vstack([pic(acc),pic(np.where(land,dis,0))])).resize((1050,1050)).save('flow2_cmp.png')
