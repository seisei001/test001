import re,glob,numpy as np
exec(open('light.py').read().split('# 川を選ぶ')[0])
lat_c=np.fromfile('A_lat.bin',np.float32);lon_c=np.fromfile('A_lon.bin',np.float32)
iy=np.clip(((90-lat_c)/180*h).astype(int),0,h-1);ix=np.clip((((lon_c+180)%360)/360*w).astype(int),0,w-1);pix=iy*w+ix;cnt=np.bincount(pix,minlength=h*w)
def g(x):
    v=np.where(cnt>0,np.bincount(pix,x,h*w)/np.maximum(cnt,1),np.nan);return np.where(np.isfinite(v),v,np.nanmean(v)).astype(np.float32)
Tm=g(np.fromfile('A_cl_temp.bin',np.float32));Am=g(np.fromfile('h_tAmp.bin',np.float32))
LAT=(90-180*(np.arange(h)+.5)/h)[:,None]*np.ones((1,w));LATf=LAT.ravel()
DDF=4.0   # 雪解けの度日係数 mm/℃/日(目安。出典は後で確認)
def runoff_series(S,snow=True):
    P=rain[:,S//w,S%w].astype(np.float32)           # (日,マス)
    if not snow: return (P*ratio.ravel()[S][None]).sum(1)*0+ (P*ratio.ravel()[S][None]*cellarea[S][None]).sum(1)/cellarea[S].sum()
    dw=np.where(LATf[S]>=0,200,15);day=np.arange(3*T)[:,None]
    Tt=Tm.ravel()[S][None]+Am.ravel()[S][None]*np.cos(2*np.pi*(day-dw[None])/365)
    Pp=np.concatenate([P]*3,0);fs=np.clip((2-Tt)/4,0,1);Sn=np.zeros(len(S),np.float32);liq=np.empty_like(Pp)
    for d in range(3*T):
        Sn+=Pp[d]*fs[d];m=np.minimum(Sn,DDF*np.maximum(Tt[d],0));Sn-=m;liq[d]=Pp[d]*(1-fs[d])+m
        Sn=np.minimum(Sn,3000)                    # 氷河の上限(氷の質量収支は未)
    liq=liq[T:2*T]
    return (liq*ratio.ravel()[S][None]*cellarea[S][None]).sum(1)/cellarea[S].sum()
def peakmonth(y): m=np.array([y[int(k*365/12):int((k+1)*365/12)].mean() for k in range(12)]);return int(np.argmax(m))+1,m
# 北の川(北緯44度以上・集水1千km2超)をモデルから
cand=np.where(lf&(LATf>=44)&(area>=1e3))[0];rng=np.random.default_rng(2);pk=rng.choice(cand,min(80,len(cand)),replace=False);print('北の川',len(cand),'から',len(pk))
H0=np.zeros(12);H1=np.zeros(12);sh=[];Rr=[]
for p in pk:
    S=upstream(p)
    for snow,H in ((False,H0),(True,H1)):
        ro=runoff_series(S,snow);A=area[p];tau=3+np.sqrt(A)/86.4;a=1-np.exp(-1/tau);y=lfilter([a],[1,-(1-a)],np.concatenate([ro]*3))[T:2*T]
        pm,m=peakmonth(y);H[pm-1]+=1
        if snow: Rr.append(m.max()/max(m.min(),0.02*m.max()))
# USGS 北部
sites={};
for f in glob.glob('../usgs/site_*.txt'):
    L=[l for l in open(f,errors='ignore') if not l.startswith('#')]
    hd=L[0].rstrip('\n').split('\t')
    for l in L[2:]:
        v=dict(zip(hd,l.rstrip('\n').split('\t')))
        try: sites[v['site_no']]=(float(v['dec_lat_va']),float(v['drain_area_va'])*2.59)
        except: pass
d=json.load(open('../usgs/usgs_dv.json'));U=np.zeros(12);n=0;Rus=[]
for sid,v in d['data'].items():
    if sid not in sites or sites[sid][0]<44 or sites[sid][1]<1e3: continue
    for yr in ('2015','2016'):
        x=[(int(t[5:7]),q) for t,q in v if t.startswith(yr)]
        if len(x)<360: continue
        m=np.array([np.mean([q for k,q in x if k==mm]) for mm in range(1,13)]);U[np.argmax(m)]+=1;n+=1;Rus.append(m.max()/max(m.min(),1e-6))
print('北の川の最大月の分布(1〜12月)')
print('雪なし   ',(H0/H0.sum()*100).round(0).astype(int))
print('雪あり   ',(H1/H1.sum()*100).round(0).astype(int))
print('USGS実測 ',(U/U.sum()*100).round(0).astype(int),'(n=%d)'%n)
print('月最大/最小(中央値) 雪あり %.1f / 実測 %.1f'%(np.median(Rr),np.median(Rus)))
