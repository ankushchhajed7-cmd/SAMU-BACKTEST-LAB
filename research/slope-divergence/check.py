# Alag Python code se dobara ginti (gold H1 ±25, SL 1.5 / TP 3 ATR): python3 research/slope-divergence/check.py
import gzip,sys,numpy as np,pandas as pd,datetime as dt
import os; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../data/dukascopy/')
d=pd.concat([pd.read_csv(f'{R}XAUUSD_M1_{y}.csv.gz',sep='\t',usecols=['time','bo','bh','bl','bc']) for y in range(2021,2027)],ignore_index=True)
d.columns=['t','o','h','l','c']
pc=d.c.shift(1); flat=(d.h==d.l)&(d.o==d.c)&(d.c==pc)
d=d[~flat].reset_index(drop=True); d=d[d.t<dt.datetime(2026,7,1,tzinfo=dt.timezone.utc).timestamp()].reset_index(drop=True)
ph=((d.t.shift(-1)-d.t)>6*3600)&(d.h==d.l)&((d.t//3600)%24==0); print('nakli',ph.sum()); d=d[~ph].reset_index(drop=True); print('m1',len(d))
g=(d.t//3600)*3600
H=d.groupby(g).agg(o=('o','first'),h=('h','max'),l=('l','min'),c=('c','last')); H['t']=H.index; H=H.reset_index(drop=True); n=len(H)
c=H.c.values
def rma(x,k,start):
    r=np.full(len(x),np.nan); r[start+k-1]=np.mean(x[start:start+k])
    for i in range(start+k,len(x)): r[i]=(r[i-1]*(k-1)+x[i])/k
    return r
dl=np.diff(c,prepend=np.nan); up=rma(np.where(dl>0,dl,0),14,1); dn=rma(np.where(dl<0,-dl,0),14,1); rs=100-100/(1+up/np.where(dn==0,np.nan,dn)); rs=np.where(dn==0,100,rs); rs[:14]=np.nan
pcl=np.roll(c,1); tr=np.maximum(H.h-H.l,np.maximum(abs(H.h-pcl),abs(H.l-pcl))).values.copy(); tr[0]=H.h[0]-H.l[0]; A=rma(tr,14,0)
from numpy.lib.stride_tricks import sliding_window_view as W
def cr(x):
    w=W(x,20); k=np.arange(20)-9.5; m=w-w.mean(1,keepdims=True); r=(m*k).sum(1)/np.sqrt((m**2).sum(1)*(k**2).sum()); return np.concatenate([np.full(19,np.nan),r])
rp=cr(c); rm=cr(rs); w=100*np.minimum(abs(rp),abs(rm)); s=np.where(np.isnan(rp)|np.isnan(rm),np.nan,np.where((rp<0)&(rm>0),w,np.where((rp>0)&(rm<0),-w,0)))
b=np.roll(s,1); b[0]=np.nan; sg=np.where((b<25)&(s>=25),1,np.where((b>-25)&(s<=-25),-1,0)); print('H1 signal',(sg!=0).sum())
# event: palta% 20 candle
ev=[i for i in np.nonzero(sg)[0] if i+20<n]; mv=np.array([sg[i]*(c[i+20]-H.o[i+1])/A[i] for i in ev]); print('n',len(ev),'palta',round(100*(mv>0).mean(),1),'chaal',round(mv.mean(),3))
# trade sim H1 ±25 SL1.5 TP3, 40 candle
T,O,Hh,L,C=[d[k].values for k in ['t','o','h','l','c']]; sp=.20; st=np.searchsorted(T,H.t.values); end=H.t.values+3600
i=0; pos=None; net=0; tr_n=0; eq=0; h=-1
first=np.searchsorted(T,end)   # is candle ke band hone ke baad pehli M1
nets=[]; j=33
free=0 # M1 index jahan se khaali
sgi=list(np.nonzero(sg)[0]); lasth=np.searchsorted(end,T,side='right')-1
for k in sgi:
    a=first[k]
    if a>=len(T) or lasth[a]!=k: continue
    if a<free: continue
    q=sg[k]; e=O[a]+sp if q>0 else O[a]; sl=e-q*1.5*A[k]; tp=e+q*3*A[k]; ff=0; sw=0; m=a; px=None
    while m<len(T):
        if m>a:
            # swap 22:00
            r=(T[m-1]//86400)*86400+22*3600
            while r<=T[m]:
                if r>T[m-1]:
                    wd=dt.datetime.fromtimestamp(int(r),dt.timezone.utc).weekday(); sw+=0 if wd>4 else (3 if wd==2 else 1)
                r+=86400
            ob=O[m] if q>0 else O[m]+sp
            if q*(ob-sl)<=0: px=ob; break
            if q*(ob-tp)>=0: px=tp; break
            if lasth[m]>=k+40: px=ob; break
        up1=C[m]>=O[m]; path=[L[m],Hh[m]] if up1 else [Hh[m],L[m]]; hit=False
        for x in path:
            y=x if q>0 else x+sp
            if q*(y-sl)<=1e-9: px=sl; hit=True; break
            if q*(y-tp)>=-1e-9: px=tp; hit=True; break
        if hit: break
        m+=1
    if px is None: px=C[-1] if q>0 else C[-1]+sp; m=len(T)
    nets.append(q*(px-e)-.3*sw); free=m if (not hit) and m<len(T) else m+1
    # engine: SL/TP ke baad usi H1 me naya signal nahi; samay-band par usi M1 par naya signal ho sakta hai
print('trade',len(nets),'net',round(sum(nets),2),'win',round(100*np.mean(np.array(nets)>0),2))
