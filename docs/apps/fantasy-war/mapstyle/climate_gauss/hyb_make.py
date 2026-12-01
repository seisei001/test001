import sys, json, numpy as np, tifffile, warnings; warnings.filterwarnings('ignore')
sys.path.insert(0,'/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss')
from curtain import curtain_rain, to_earth_quantiles
S='/tmp/claude-0/-home-claude/1cd05bc6-9ed2-5956-b484-3fece23bc169/scratchpad/'
agg=lambda a,k:np.nanmean(a.reshape(a.shape[0]//k,k,a.shape[1]//k,k),axis=(1,3))
# ---- 地球(WorldClim)を0.5度に
Pm=[];Tm=[]
for m in range(1,13):
    a=tifffile.imread(S+'wc/wc2.1_10m_prec_%02d.tif'%m).astype(np.float32); a[(a<0)|(a<-1e30)]=np.nan; Pm.append(agg(a,3))
    b=tifffile.imread(S+'wc/tavg/wc2.1_10m_tavg_%02d.tif'%m).astype(np.float32); b[b<-1e30]=np.nan; Tm.append(agg(b,3))
Pm=np.array(Pm);Tm=np.array(Tm); ann=Pm.sum(0); okc=np.isfinite(ann)&np.isfinite(Tm).all(0)
elat=90-(np.arange(360)+.5)/2; EL=np.broadcast_to(elat[:,None],(360,720))
sm=np.array([3,4,5,6,7,8]); wm=np.array([9,10,11,0,1,2])
sP=np.where(EL>0,Pm[sm].sum(0),Pm[wm].sum(0))/np.maximum(ann,1e-6); half=(Tm.max(0)-Tm.min(0))/2
# ---- 地球の緯度×月の表(符号つき5度帯・陸)
bands=list(range(-90,90,5)); tab={'band_lo':bands,'summer_share':[],'temp_half_range':[],'month_share':[],'n':[]}
for lo in bands:
    k=okc&(EL>=lo)&(EL<lo+5); tab['n'].append(int(k.sum()))
    if k.sum()<30: tab['summer_share'].append(None); tab['temp_half_range'].append(None); tab['month_share'].append(None); continue
    tab['summer_share'].append(float(sP[k].mean())); tab['temp_half_range'].append(float(half[k].mean()))
    tab['month_share'].append([float((Pm[m][k]/ann[k]).mean()) for m in range(12)])
# 欠けた帯は隣から補う
def fill(v):
    v=np.array([np.nan if x is None else x for x in v],float); idx=np.arange(len(v)); ok=np.isfinite(v); return np.interp(idx,idx[ok],v[ok])
ssh=fill(tab['summer_share']); thr=fill(tab['temp_half_range'])
json.dump({k:(v if k!='summer_share' else [None if x is None else round(x,4) for x in v]) for k,v in tab.items()},open('/home/claude/test001/docs/apps/fantasy-war/mapstyle/climate_gauss/earth_lat_month_table.json','w'),ensure_ascii=False)
# ---- PWG内部の標高から幕とPWGの順位の平均
lat=np.fromfile('A_lat.bin',np.float32); lon=np.fromfile('A_lon.bin',np.float32); h=np.fromfile('A_refine_h.bin',np.float32); pp=np.fromfile('A_cl_precip.bin',np.float32)
iy=np.clip(((90-lat)/0.5).astype(int),0,359); ix=np.clip((((lon+180)%360)/0.5).astype(int),0,719); pix=iy*720+ix
cnt=np.bincount(pix,minlength=360*720).astype(float); sh=np.bincount(pix,h,360*720); sp_=np.bincount(pix,pp,360*720)
hp=np.where(cnt>0,sh/np.maximum(cnt,1),np.nan).reshape(360,720); pwp=np.where(cnt>0,sp_/np.maximum(cnt,1),np.nan).reshape(360,720)
land=hp>0; print('陸のマス',land.sum(),'(地球 %d)'%(np.isfinite(ann)&(EL>-60)).sum())
rain,M,G=curtain_rain(land,np.where(land,hp,0),elat,0.5,c0=0.0008,a=1.0,sig_cells=1.0); cur=np.array(rain,float)
def bandrank(x):
    out=np.full(x.shape,np.nan)
    for lo in range(-90,90,5):
        k=land&(EL>=lo)&(EL<lo+5)&np.isfinite(x)&(x>0)
        if k.sum()>5: out[k]=(np.argsort(np.argsort(x[k]))+.5)/k.sum()
    return out
hyb=(bandrank(cur)+bandrank(pwp))/2; hyb=np.where(np.isfinite(hyb),hyb,np.nan)
ev_land=okc
hq=to_earth_quantiles(np.nan_to_num(hyb,nan=0.5),land,elat,np.where(ev_land,ann,np.nan),elat,ev_land,win_deg=7.5)
# 地球と世界地図の帯別平均(陸)
print('帯別の陸の年降水mm 地球/元のPWG/ハイブリッド')
for lo,hi in [(0,15),(15,30),(30,45),(45,60),(60,75)]:
    k=land&(np.abs(EL)>=lo)&(np.abs(EL)<hi); e=ev_land&(np.abs(EL)>=lo)&(np.abs(EL)<hi); w=np.cos(np.deg2rad(EL))
    f=lambda a,m:(a[m]*w[m]).sum()/w[m].sum(); print('%2d-%2d %5.0f %5.0f %5.0f'%(lo,hi,f(ann,e),f(pwp,k),f(hq,k)))
# ---- セルへ戻す(陸だけ差し替え)
hq_cell=hq.ravel()[pix]; island=land.ravel()[pix]&(h>0)
precip_h=np.where(island,hq_cell,pp).astype(np.float32)
bi=np.clip(((lat+90)/5).astype(int),0,35); ps_h=ssh[bi].astype(np.float32); ta_h=np.where(h>0,thr[bi],np.fromfile('A_cl_tAmp.bin',np.float32)).astype(np.float32)
precip_h.tofile('h_precip.bin'); ps_h.tofile('h_pSummer.bin'); ta_h.tofile('h_tAmp.bin'); print('書き出し完了',precip_h.shape)
