import numpy as np
W,H=1400,700
L=lambda n:np.fromfile('B_eq_%s.bin'%n,np.float32).reshape(H,W)
wc=np.rint(L('waterClass')).astype(int);land=wc!=1;pr=L('precip')
lev=np.load('lev.npy');lake=np.load('lake_final.npy')
lat=90-(np.arange(H)+.5)/H*180; area=np.maximum(np.cos(np.deg2rad(lat))[:,None],0.05)*np.ones((H,W))
N8=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
s=np.where(land,lev,-1e9); best=np.full((H,W),-1); bs=np.zeros((H,W))
for k,(di,dj) in enumerate(N8):
    ns=np.roll(np.roll(s,-di,0),-dj,1); sl=(s-ns)
    if di==-1: sl[0]=-1
    if di==1: sl[-1]=-1
    b=(sl>bs)&land; best[b]=k; bs[b]=sl[b]
P=np.where(land,pr*area,0.0); acc=P.copy().ravel(); bf=best.ravel(); lf=land.ravel()
order=np.argsort(-s.ravel(),kind='stable'); toSea=0.0; stuck=0.0
for p in order:
    if not lf[p]: break
    k=bf[p]; i,j=divmod(p,W)
    if k<0: stuck+=acc[p]; continue
    di,dj=N8[k]; a=i+di
    if not(0<=a<H): stuck+=acc[p]; continue
    q=a*W+(j+dj)%W
    if lf[q]: acc[q]+=acc[p]
    else: toSea+=acc[p]
Pt=P.sum(); print('陸の降水(相対) %.3g  海へ出た流量の割合 %.3f  行き止まりで消えた割合 %.3f'%(Pt,toSea/Pt,stuck/Pt))
print('地球: 流出 約1/3(36,000÷降水約110,000)→蒸発へ戻る約2/3')

# ---- 蒸発を入れる(PWGの蒸発の潜在量 pet をマスへ)
lat_c=np.fromfile('A_lat.bin',np.float32);lon_c=np.fromfile('A_lon.bin',np.float32);pet_c=np.fromfile('A_cl_pet.bin',np.float32);ap_c=np.fromfile('B_cl_precip.bin',np.float32) if False else None
iy=np.clip(((90-lat_c)/180*H).astype(int),0,H-1); ix=np.clip((((lon_c+180)%360)/360*W).astype(int),0,W-1); pix=iy*W+ix
cnt=np.bincount(pix,minlength=H*W); pet=np.where(cnt>0,np.bincount(pix,pet_c,H*W)/np.maximum(cnt,1),np.nan).reshape(H,W)
pet=np.where(np.isfinite(pet),pet,np.nanmean(pet[land]))
print('PET 陸平均 %.0f  降水 陸平均 %.0f (mm)'%(np.average(pet[land],weights=area[land]),np.average(pr[land],weights=area[land])))
def run(Efun,name):
    E=Efun(pr,pet); Er=np.where(lake,pet,E)         # 湖は水面なので潜在量まで蒸発
    R=np.maximum(np.where(land,pr-Er,0),0)*area; Et=np.where(land,np.minimum(Er,pr),0)*area
    ac=R.copy().ravel(); sea=0.0
    for p in order:
        if not lf[p]: break
        k=bf[p]; i,j=divmod(p,W)
        if k<0: continue
        di,dj=N8[k]; a=i+di
        if not(0<=a<H): continue
        q=a*W+(j+dj)%W
        if lf[q]: ac[q]+=ac[p]
        else: sea+=ac[p]
    print('%s: 蒸発へ戻る割合 %.3f  流出の割合 %.3f (地球 0.66/0.33)'%(name,Et.sum()/Pt,sea/Pt)); return Et
run(lambda P,E:np.minimum(P,E),'降水と潜在蒸発の小さい方')
bud=lambda P,E:P*(1+E/np.maximum(P,1)-(1+(E/np.maximum(P,1))**2.6)**(1/2.6))*0+P*(1+(E/np.maximum(P,1))-(1+(E/np.maximum(P,1))**2.6)**(1/2.6))
run(bud,'Budyko曲線(実測から作られた経験曲線 ω=2.6)')
