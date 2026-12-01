import numpy as np
from scipy import ndimage as ndi
W,H=1400,700
L=lambda n:np.fromfile('B_eq_%s.bin'%n,np.float32).reshape(H,W)
wc=np.rint(L('waterClass')).astype(int);land=wc!=1;snow=L('snow')
pool=np.load('pool.npy')
lat=90-(np.arange(H)+.5)/H*180; area=np.maximum(np.cos(np.deg2rad(lat))[:,None],0.05)*(40075/W)*(40075/2/H)*np.ones((H,W))
p=land&(pool>0.01); lab,n=ndi.label(p,np.ones((3,3)))
vol=ndi.sum(pool*area,lab,np.arange(1,n+1))      # 水が溜まった体積(相対)
cellsz=ndi.sum(area*p,lab,np.arange(1,n+1))
target=0.037*float((area*land).sum())              # 地球の湖の面積割合3.7%(非氷河の陸)
order=np.argsort(-vol); cum=np.cumsum(cellsz[order]); k=int(np.searchsorted(cum,target)); keep=np.zeros(n+1,bool); keep[order[:k]+1]=True
lake=keep[lab]&p
print('水の溜まり',n,'→湖に採用',k,' 採用した溜まりの最小の体積(km2·m)',round(float(vol[order[k-1]]),1))
print('湖の面積割合(陸)',round(float((area*lake).sum()/(area*land).sum()),4),'(PWG現状',round(float((area*((wc==2)|(wc==6))).sum()/(area*land).sum()),4),')')
for a,b in [(0,15),(15,30),(30,45),(45,60),(60,90)]:
    m=land&(np.abs(lat)[:,None]>=a)&(np.abs(lat)[:,None]<b)*np.ones((1,W),bool); print(a,b,'湖の割合',round(float((area*lake*m).sum()/(area*m).sum()),3))
np.save('lake_final.npy',lake)
