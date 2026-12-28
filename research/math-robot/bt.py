#!/usr/bin/env python3
"""MATH ROBOT — bina tayyar indicator ke, sirf ganit se entry + $50 DD ke baad kya karein (US OIL H1).
Niyam test se PEHLE likhe (28 Dec 2026):
 Data: Dukascopy LIGHTCMDUSD H1 bid 2014-01 -> 2026-12-22 (../ma-cross/data), band bazaar wale flat bar hataye.
 Lot 0.01 = 10 bbl: $ = bhaav x 10. Spread 0.014 (ask = bid + 0.014), stress 0.03.
 Swap Exness USOILm: long 0, short -0.0449 bhaav / raat (22:00 UTC bar), Shukravaar x3.
 Har faisla band H1 candle par, entry agli candle ke open par, ek samay ek trade.
 Candle ke andar SL aur TP dono chhue to SL maana (kathor).
 A. ENTRY (sab sirf close bhaav ka ganit):
   Z_MOM n,k : z = (C - C[n]) / (s1 * sqrt(n)), s1 = pichhle 240 ghante ke 1h log-return ka std x C. z>k BUY, z<-k SELL.
   Z_MR  n,k : z = (C - mean_n) / std_n. z<-k BUY, z>k SELL (ulta daav).
   SLOPE n,t : last n close par seedhi rekha (OLS); slope ka t-stat > t BUY, < -t SELL.
   VR_SW     : variance ratio VR = var(12h return) / (12 x var(1h)) pichhle 240 ghante. VR>1.1 -> Z_MOM 48,1.5; VR<0.9 -> Z_MR 48,2.
   RANDOM    : wahi samay, sikke ki disha (20 seed) = tulna.
   Exit: SL = 1 x sD, TP = 2 x sD (sD = s1 x sqrt(24), 1 din ki chaal), 120 ghante baad band.
 B. DD PHASE (pehla trade bina SL, TP $5 = bhaav 0.50; floating -$50 = bhaav -5.00 par):
   D0 HOLD    : kuch mat karo, TP tak ruko (data ke ant tak khula ho to wahi floating gina).
   D1 CUT     : -$50 par band, phir normal.
   D2 REVERSE : -$50 par band + ulta 0.01 trade, SL $25 TP $50.
   D3 LOCK    : -$50 par ulta 0.01 lock. Lock tab khule jab Z_MOM(24) pehle trade ki disha me >1 ho
                (lock band, pehla chale). Fir -$50 aaye to dobara lock; 3 baar ke baad sab band.
   D4 AVG1    : -$50 par usi disha 1 aur 0.01; dono milke +$5 par band; kul -$150 par sab band.
   Pehle trade ki disha: RANDOM (20 seed) aur Z_MOM 24,1.5.
"""
import sys, gzip, csv, math, json, random
import numpy as np

SPREAD = 0.014
SWAP_SHORT = -0.0449
PV = 10.0  # $ per 1.00 bhaav for 0.01 lot

def load(path):
    t=[];o=[];h=[];l=[];c=[]
    with gzip.open(path,'rt') as f:
        r=csv.reader(f); next(r)
        for row in r:
            a,b,cc,d,e=float(row[1]),float(row[2]),float(row[3]),float(row[4]),int(row[0])
            if a==b==cc==d: continue
            t.append(int(row[0])//1000);o.append(a);h.append(b);l.append(cc);c.append(d)
    return np.array(t),np.array(o),np.array(h),np.array(l),np.array(c)

def swap_mult(ts):
    # bar start time; charge on bar starting 22:00 UTC
    import time
    g=time.gmtime(ts)
    if g.tm_hour!=22: return 0
    return 3 if g.tm_wday==4 else 1

def precompute(c):
    n=len(c)
    lr=np.zeros(n); lr[1:]=np.diff(np.log(np.maximum(c,0.01)))
    s1=np.full(n,np.nan)
    cs=np.cumsum(lr); cs2=np.cumsum(lr*lr)
    W=240
    for i in range(W,n):
        a=cs[i]-cs[i-W]; b=cs2[i]-cs2[i-W]
        v=b/W-(a/W)**2
        s1[i]=math.sqrt(max(v,1e-12))*c[i]
    # variance ratio 12h
    vr=np.full(n,np.nan); q=12
    r12=np.full(n,np.nan); r12[q:]=np.log(np.maximum(c[q:],0.01))-np.log(np.maximum(c[:-q],0.01))
    for i in range(W+q,n,1):
        x=lr[i-W+1:i+1]; y=r12[i-W+1:i+1:q]
        v1=x.var(); 
        if v1>0 and len(y)>5: vr[i]=y.var()/(q*v1)
    return s1,vr

def sig_zmom(c,s1,i,n,k):
    if i<n or not s1[i]>0: return 0
    z=(c[i]-c[i-n])/(s1[i]*math.sqrt(n))
    return 1 if z>k else (-1 if z<-k else 0)
def sig_zmr(c,i,n,k):
    if i<n: return 0
    w=c[i-n+1:i+1]; sd=w.std()
    if sd<=0: return 0
    z=(c[i]-w.mean())/sd
    return 1 if z<-k else (-1 if z>k else 0)
def sig_slope(c,i,n,t):
    if i<n: return 0
    y=c[i-n+1:i+1]; x=np.arange(n)-(n-1)/2
    b=(x*y).sum()/(x*x).sum(); res=y-(y.mean()+b*x)
    se=math.sqrt((res*res).sum()/(n-2)/(x*x).sum())
    if se<=0: return 0
    tt=b/se
    return 1 if tt>t else (-1 if tt<-t else 0)

def run_entry(D, rule, spread=SPREAD, seed=None, years=None, slm=1.0, tpm=2.0, hold=120):
    t,o,h,l,c,s1,vr=D
    rng=random.Random(seed)
    n=len(c); trades=[]
    i=300
    while i<n-2:
        if rule[0]=='ZMOM': d=sig_zmom(c,s1,i,rule[1],rule[2])
        elif rule[0]=='ZMR': d=sig_zmr(c,i,rule[1],rule[2])
        elif rule[0]=='SLOPE': d=sig_slope(c,i,rule[1],rule[2])
        elif rule[0]=='VR':
            d=0
            if vr[i]>1.1: d=sig_zmom(c,s1,i,48,1.5)
            elif vr[i]<0.9: d=sig_zmr(c,i,48,2.0)
        elif rule[0]=='RAND':
            # same frequency as given base rule's signal times
            d=rule[1](i)
            if d!=0: d=1 if rng.random()<0.5 else -1
        if d==0 or not s1[i]>0: i+=1; continue
        sD=s1[i]*math.sqrt(24); SL=slm*sD; TP=tpm*sD
        j=i+1; ent=o[j]+(spread if d>0 else 0)
        sl=ent-d*SL; tp=ent+d*TP; sw=0.0; res=None
        while j<n:
            if d<0: sw+=SWAP_SHORT*swap_mult(t[j])
            # bid-based check; for SELL close at ask = bid+spread
            hi=h[j]+(spread if d<0 else 0); lo=l[j]+(spread if d<0 else 0)
            if d>0:
                if lo<=sl: res=sl-ent; break
                if hi>=tp: res=tp-ent; break
            else:
                if hi>=sl: res=ent-sl; break
                if lo<=tp: res=ent-tp; break
            if j-i>=hold:
                px=c[j]+(spread if d<0 else 0); res=d*(px-ent); break
            j+=1
        if res is None: break
        trades.append((t[i+1], res*PV+sw*PV))
        i=j+1
    return trades

def stats(tr):
    if not tr: return dict(n=0,net=0,dd=0,pf=0,win=0,is_=0,oos=0)
    p=np.array([x[1] for x in tr]); eq=np.cumsum(p)
    dd=float((np.maximum.accumulate(np.concatenate([[0],eq]))[1:]-eq).max())
    gw=p[p>0].sum(); gl=-p[p<0].sum()
    cut=1577836800  # 2020-01-01
    return dict(n=len(p),net=round(float(p.sum()),1),dd=round(dd,1),pf=round(gw/gl,2) if gl>0 else 99,
                win=round(float((p>0).mean()*100),1),
                is_=round(float(sum(x[1] for x in tr if x[0]<cut)),1),
                oos=round(float(sum(x[1] for x in tr if x[0]>=cut)),1))

def run_dd(D, mode, base, seed=0, spread=SPREAD, TPd=5.0, TRIG=50.0):
    """base: 'RAND' or 'ZMOM'. Returns list of (time,$) per cycle + max floating per cycle."""
    t,o,h,l,c,s1,vr=D
    rng=random.Random(seed); n=len(c); cyc=[]; worst=[]
    tpP=TPd/PV; trP=TRIG/PV
    i=300
    while i<n-2:
        if base=='RAND':
            if i%24!=0: i+=1; continue
            d=1 if rng.random()<0.5 else -1
        else:
            d=sig_zmom(c,s1,i,24,1.5)
            if d==0: i+=1; continue
        j=i+1
        legs=[[d,o[j]+(spread if d>0 else 0)]]  # [dir, entry]
        sw=0.0; locks=0; locked=False; realized=0.0; mn=0.0; done=None
        def flo(px_bid):
            s=0.0
            for dd_,e in legs:
                ex=px_bid if dd_>0 else px_bid+spread
                s+=dd_*(ex-e)
            return s
        while j<n:
            for dd_,e in legs:
                if dd_<0: sw+=SWAP_SHORT*swap_mult(t[j])
            # check worst/best inside bar using low/high
            f_lo=flo(l[j]); f_hi=flo(h[j])
            fworst=min(f_lo,f_hi); fbest=max(f_lo,f_hi)
            tot_w=(realized+fworst+sw)*PV; mn=min(mn,tot_w)
            if mode=='D4' and len(legs)==2:
                if tot_w<=-150: done=tot_w; break
                if (realized+fbest+sw)*PV>=TPd: done=TPd; break
            elif not locked:
                if len(legs)==1 and (realized+fbest+sw)*PV>=TPd and fbest>=tpP:
                    done=(realized+tpP+sw)*PV; break
                if fworst<=-trP and len(legs)==1:
                    px=-trP  # trigger level loss
                    if mode=='D0': pass
                    elif mode=='D1': done=(realized-trP+sw)*PV; break
                    elif mode=='D2':
                        realized+=-trP
                        # open reverse at trigger price
                        e0=legs[0][1]; trig_bid=e0-trP if d>0 else e0+trP-spread
                        legs=[[-d, trig_bid+(spread if -d>0 else 0)]]
                        # reverse trade with SL $25 TP $50: simulate from next bar
                        dd2=-d; ent=legs[0][1]; sl=ent-dd2*2.5; tp=ent+dd2*5.0; jj=j+1; r2=None
                        while jj<n:
                            if dd2<0: sw+=SWAP_SHORT*swap_mult(t[jj])
                            hi=h[jj]+(spread if dd2<0 else 0); lo=l[jj]+(spread if dd2<0 else 0)
                            if dd2>0:
                                if lo<=sl: r2=sl-ent;break
                                if hi>=tp: r2=tp-ent;break
                            else:
                                if hi>=sl: r2=ent-sl;break
                                if lo<=tp: r2=ent-tp;break
                            jj+=1
                        if r2 is None: r2=dd2*((c[n-1]+(spread if dd2<0 else 0))-ent); jj=n-1
                        done=(realized+r2+sw)*PV; mn=min(mn,(realized-2.5+sw)*PV if r2<0 else mn); j=jj; break
                    elif mode=='D3':
                        e0=legs[0][1]; trig_bid=e0-trP if d>0 else e0+trP-spread
                        legs.append([-d, trig_bid+(spread if -d>0 else 0)]); locked=True; locks+=1
                    elif mode=='D4':
                        e0=legs[0][1]; trig_bid=e0-trP if d>0 else e0+trP-spread
                        legs.append([d, trig_bid+(spread if d>0 else 0)])
            else:
                # locked: unlock when momentum back in first direction
                z=sig_zmom(c,s1,j,24,1.0)
                if z==d:
                    # close hedge leg at close
                    hd,he=legs[1]; ex=c[j] if hd>0 else c[j]+spread
                    realized+=hd*(ex-he); legs=[legs[0]]; locked=False
                    if locks>=3: pass
                elif locks>=3 and False: pass
                if not locked and locks>=1:
                    pass
            # after unlock, if falls to re-trigger relative to original: re-lock (handled by trigger check on total)
            if mode=='D3' and not locked and locks>=1 and len(legs)==1:
                tot=(realized+flo(l[j] if d>0 else h[j]))
                if tot<=-trP*1.0 - 0.0001 and locks<3:
                    px_bid=l[j] if d>0 else h[j]
                    legs.append([-d, px_bid+(spread if -d>0 else 0)]); locked=True; locks+=1
                elif tot<=-trP and locks>=3:
                    done=(tot+sw)*PV; break
                if (realized+flo(h[j] if d>0 else l[j]))>=tpP:
                    done=TPd; break
            j+=1
        if done is None:
            done=(realized+flo(c[n-1])+sw)*PV; cyc.append((t[i+1],done,True)); worst.append(mn); break
        cyc.append((t[i+1],done,False)); worst.append(mn)
        i=j+1
    return cyc,worst

def dd_stats(cyc,worst):
    p=np.array([x[1] for x in cyc]); eq=np.cumsum(p)
    dd=float((np.maximum.accumulate(np.concatenate([[0],eq]))[1:]-eq).max())
    return dict(cycles=len(p),net=round(float(p.sum()),1),win=round(float((p>0).mean()*100),1),
                closed_dd=round(dd,1),worst_float=round(float(min(worst)),1),
                open_at_end=bool(cyc[-1][2]) if cyc else False,
                end_float=round(float(cyc[-1][1]),1) if cyc and cyc[-1][2] else 0)

if __name__=='__main__':
    path=[a for a in sys.argv[1:] if not a.startswith('--')][0] if [a for a in sys.argv[1:] if not a.startswith('--')] else '../ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz'
    t,o,h,l,c=load(path); s1,vr=precompute(c); D=(t,o,h,l,c,s1,vr)
    out={'entry':{},'dd':{}}
    rules=[] if "--slow" in sys.argv else [('ZMOM',24,1.5),('ZMOM',48,1.5),('ZMOM',96,1.5),('ZMOM',24,2.0),('ZMOM',96,2.0),
           ('ZMR',24,2.0),('ZMR',48,2.0),('ZMR',96,2.0),
           ('SLOPE',24,3.0),('SLOPE',48,3.0),('SLOPE',96,4.0),('VR',)]
    for r in rules:
        key='_'.join(map(str,r))
        for sp in (SPREAD,0.03):
            s=stats(run_entry(D,r,spread=sp)); out['entry'][f'{key}@{sp}']=s
        # random control with same signal times
        nets=[]
        def mk(rr):
            if rr[0]=='ZMOM': return lambda i: sig_zmom(c,s1,i,rr[1],rr[2])
            if rr[0]=='ZMR': return lambda i: sig_zmr(c,i,rr[1],rr[2])
            if rr[0]=='SLOPE': return lambda i: sig_slope(c,i,rr[1],rr[2])
            return lambda i: (sig_zmom(c,s1,i,48,1.5) if vr[i]>1.1 else (sig_zmr(c,i,48,2.0) if vr[i]<0.9 else 0))
        f=mk(r)
        for sd in range(20):
            nets.append(stats(run_entry(D,('RAND',f),seed=sd))['net'])
        out['entry'][f'{key}@RAND']=dict(mean=round(float(np.mean(nets)),1),best=max(nets),worst=min(nets),
                                       beat=sum(1 for x in nets if x<out['entry'][f'{key}@{SPREAD}']['net']))
        print(key, out['entry'][f'{key}@{SPREAD}'], 'rand', out['entry'][f'{key}@RAND'], flush=True)
    # C. SLOW (din/hafte wali chaal, literature: 1-12 mahine momentum)
    out['slow']={}
    for n_,k_ in ((240,1.0),(480,1.0),(480,1.5),(960,1.0)):
        for slm,tpm,hold in ((2,4,480),(3,6,960)):
            key=f'ZMOM_{n_}_{k_}_SL{slm}_TP{tpm}_H{hold}'
            r=('ZMOM',n_,k_)
            st=stats(run_entry(D,r,slm=slm,tpm=tpm,hold=hold)); st3=stats(run_entry(D,r,spread=0.03,slm=slm,tpm=tpm,hold=hold))
            f=(lambda nn,kk: (lambda i: sig_zmom(c,s1,i,nn,kk)))(n_,k_)
            nets=[stats(run_entry(D,('RAND',f),seed=sd,slm=slm,tpm=tpm,hold=hold))['net'] for sd in range(20)]
            out['slow'][key]=dict(main=st,stress=st3,rand_mean=round(float(np.mean(nets)),1),rand_beat=sum(1 for x in nets if x<st['net']))
            print(key,out['slow'][key],flush=True)
    for base in (() if '--slow' in sys.argv else ('RAND','ZMOM')):
        for m in ('D0','D1','D2','D3','D4'):
            if base=='RAND':
                rs=[dd_stats(*run_dd(D,m,base,seed=sd)) for sd in range(10)]
                agg={k:round(float(np.mean([x[k] for x in rs])),1) for k in ('cycles','net','win','closed_dd','worst_float','end_float')}
                agg['worst_float_min']=min(x['worst_float'] for x in rs)
                agg['net_min']=min(x['net'] for x in rs); agg['net_max']=max(x['net'] for x in rs)
                out['dd'][f'{base}_{m}']=agg
            else:
                out['dd'][f'{base}_{m}']=dd_stats(*run_dd(D,m,base))
            print(base,m,out['dd'][f'{base}_{m}'],flush=True)
    json.dump(out,open('results-slow.json' if '--slow' in sys.argv else 'results.json','w'),indent=1,ensure_ascii=False)
