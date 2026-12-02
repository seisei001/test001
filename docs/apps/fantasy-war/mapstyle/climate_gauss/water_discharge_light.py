import json,time,numpy as np
from scipy.signal import lfilter
from scipy.stats import rankdata,spearmanr
h,w,T=350,700,365
rain=np.load('rain16.npy');ratio=np.load('ratio.npy');best=np.load('best.npy');land=np.load('land.half.npy');lev=np.load('lev.half.npy');dxk=np.load('dxk.npy')
N8=[(-1,0),(1,0),(0,-1),(0,1),(-1,-1),(-1,1),(1,-1),(1,1)]
dyk=40075/2/h;cellarea=(dxk*np.ones((1,w))*dyk).ravel();lf=land.ravel();bf=best.ravel()
# 下流のマス(parent)
ii,jj=np.divmod(np.arange(h*w),w);par=np.full(h*w,-1)
for k,(di,dj) in enumerate(N8):
    m=(bf==k)&lf;a=ii+di;ok=m&(a>=0)&(a<h);q=np.where(ok,a*w+(jj+dj)%w,-1);ok&=lf[np.maximum(q,0)];par[ok]=q[ok]
order=np.argsort(-np.where(lf,lev.ravel(),-1e9),kind='stable');order=order[lf[order]]
area=cellarea*lf
for p in order:
    q=par[p]
    if q>=0: area[q]+=area[p]
ch=np.argsort(par,kind='stable');ps=par[ch];start=np.searchsorted(ps,np.arange(h*w+1))   # 子の一覧
def upstream(p):
    S=[np.array([p])];fr=S[0]
    while len(fr):
        nxt=np.concatenate([ch[start[c]:start[c+1]] for c in fr]) if len(fr) else fr
        fr=nxt[nxt!=-1] if len(nxt) else nxt
        if len(fr): S.append(fr)
    return np.concatenate(S)
# 実測の型(米国USGS 2015〜16。地点ごとに平均1へ正規化し、分位ごとに地点の中央値)
d=json.load(open('../usgs/usgs_dv.json'));ar=dict(d['pick']);tab={}
P=np.linspace(0.5/365,1-0.5/365,99)
for sid,v in d['data'].items():
    for yr in ('2015','2016'):
        x=np.array([q for t,q in v if t.startswith(yr)][:365],float)
        if len(x)<360 or (x<=0).any(): continue
        a=ar[sid];c=0 if a<1e4 else (1 if a<1e5 else 2);tab.setdefault(c,[]).append(np.quantile(x/x.mean(),P))
TQ=[];
for c in range(3):
    qq=np.median(np.array(tab[c]),0);qq=qq/np.mean(np.interp((np.arange(365)+.5)/365,P,qq));TQ.append(qq)
logA=np.log10([3e3,3e4,3e5])
def target(A):
    x=np.clip(np.log10(A),logA[0],logA[-1]);f=np.interp(x,logA,[0,1,2]);c0=int(min(np.floor(f),1));t=f-c0
    return (1-t)*TQ[c0]+t*TQ[c0+1]
def light(p,tau0=3.0):
    t0=time.time();S=upstream(p);A=area[p]
    ro=(rain[:,S//w,S%w].astype(np.float32)*(ratio.ravel()[S])[None]*cellarea[S][None]).sum(1)/cellarea[S].sum()   # 上流の平均流出(mm/日)
    tau=tau0+np.sqrt(A)/86.4;a=1-np.exp(-1/tau)
    y=lfilter([a],[1,-(1-a)],np.concatenate([ro]*3))[T:2*T]
    r=(rankdata(y)-.5)/T;q=np.interp(r,P,target(A));q=q/q.mean()
    return S,ro,y,q,time.time()-t0
def full(S,tau0=3.0):
    t0=time.time();S=S[np.argsort(-lev.ravel()[S],kind='stable')];loc={c:i for i,c in enumerate(S)}
    Q=(rain[:,S//w,S%w].astype(np.float32)*(ratio.ravel()[S])[None]).T.copy()
    a0=1-np.exp(-1/tau0)
    for i in range(len(S)): Q[i]=lfilter([a0],[1,-(1-a0)],np.concatenate([Q[i]]*3))[T:2*T]
    for i,c in enumerate(S[:-1]):
        tau=np.sqrt(dxk[c//w,0]**2+dyk**2)/86.4;al=1-np.exp(-1/max(tau,1e-3))
        if al<0.999: Q[i]=lfilter([al],[1,-(1-al)],np.concatenate([Q[i]]*3))[T:2*T]
        q=par[c]
        if q in loc: Q[loc[q]]+=Q[i]*cellarea[c]/cellarea[q]*0+Q[i]
    return Q[-1],time.time()-t0
# 川を選ぶ: 海へ出る点を、集水面積の大小3段から
out=np.where(lf&(par<0))[0];oa=area[out]
picks=[]
for lo,hi in [(1e3,1e4),(1e4,1e5),(1e5,1e6),(1e6,1e8)]:
    c=out[(oa>=lo)&(oa<hi)]
    if len(c)==0:   # 中の川から
        c=np.where(lf&(area>=lo)&(area<hi))[0]
    if len(c): picks+=list(np.random.default_rng(1).choice(c,min(3,len(c)),replace=False))
print('採用した川',len(picks))
rows=[]
for p in picks:
    S,ro,y,q,tl=light(p);Qf,tf=full(S)
    sp=spearmanr(q,Qf)[0];cvl=q.std()/q.mean();cvf=Qf.std()/Qf.mean();cvr=ro.std()/ro.mean()
    # 上流の大雨日(上流平均の流出 上位5%)の、数日後の増水を数える
    big=np.where(ro>=np.percentile(ro,95))[0];hit=np.mean([q[(b+np.arange(0,int(3+np.sqrt(area[p])/86.4*2)))%T].max()>=np.percentile(q,90) for b in big])
    rows.append((area[p],len(S),cvr,cvf,cvl,sp,hit,tl,tf))
    print('集水%.1e km2 マス%6d  上流雨の揺れ%.2f  完全計算の揺れ%.2f  簡易(C)の揺れ%.2f  簡易と完全の順位相関%.2f  上流の大雨→増水90%%超 %.2f  時間 簡易%.3fs/完全%.2fs'%rows[-1])
