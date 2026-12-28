#!/usr/bin/env python3
"""MATH GRID — grid EA ke 3 faisle sirf ganit se (Ankush 28 Dec 2026):
 "कब ... बाय का चल रहा है तो सेल का स्टार्ट करना है, और सेल का चल रहा है तो कब बाय का स्टार्ट करना है, और कब हमें प्रॉफिट कवर करना है"
Niyam test se PEHLE likhe:
 Data: US OIL H1 2014-01 -> 2026-12-22 (Dukascopy bid), GOLD H1 Dukascopy M1 se bana 2021-01 -> 2026-06-30 (GRID 30 LOCK maana).
 OIL: 0.01 = 10 bbl, $ = bhaav x10, spread 0.014, swap long 0 / short -0.0449 bhaav (22:00 UTC, Fri x3).
 GOLD: 0.01 = 1 oz, $ = bhaav x1, spread 0.20, swap -0.30 / raat dono taraf (Wed x3).
 Har leg 0.01 (martingale nahi; Lab hedge-grid: 1:1 sabse kam bura).
 Ganit (band H1 candle se):  s1 = 240 ghante ke 1h log-return std x bhaav,  sD = s1 x sqrt(24) (1 din ki chaal)
   z = (C - C[n]) / (s1 x sqrt(n))  -> disha.  z > +k = BUY mood, z < -k = SELL mood.
 1) Disha / switch: cycle khali ho to |z|>k par z ki disha me pehla leg (agli candle open).
 2) Gap = g x sD (cycle shuru par tay).  Max N leg ek side.
 3) Cover: kul (saare leg + swap) >= T = tp x sD x $ per bhaav (ek 0.01 ka tp din-chaal) -> sab band.
 Roop:
   AVG   : bhaav gap ulta jaaye to usi disha naya leg (averaging), z palte to kuch nahi.
   AVG_SW: AVG + z ulta (> k doosri taraf) ho to purani side ruk (naye leg nahi), doosri side ka grid shuru
           (Ankush ka "BUY chal raha hai to SELL kab"); dono milkar kul >= T par sab band.
   AVG_CUT: AVG + z palte hi sab band, ulti disha me naya cycle.
   PYR   : bhaav gap SAHI disha jaaye to naya leg (profit side), basket stop = aakhri leg se 1 gap peeche
           (pehle leg ka 1.5 gap); z palte sab band. T nahi (trail hi exit).
   Har roop ke saath suraksha: kul <= -CAP x sD x $ (CAP 10) par sab band.  Ek roop bina cap (AVG_SW_NOCAP).
 RANDOM: wahi niyam, par z ki jagah sikka (shuru ki disha random; switch usi samay jab asli z palta).
 Candle ke andar: hari O->L->H->C, laal O->H->L->C; bhaav level par bharaai, gap par point par.
"""
import sys, gzip, csv, math, json, random, time
import numpy as np

CFG={'OIL':dict(pv=10.0,spread=0.014,swL=0.0,swS=-0.0449,trip=4),
     'GOLD':dict(pv=1.0,spread=0.20,swL=-0.30,swS=-0.30,trip=2)}

def load_oil():
    t=[];o=[];h=[];l=[];c=[]
    with gzip.open('../ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz','rt') as f:
        r=csv.reader(f); next(r)
        for row in r:
            a,b,cc,d=map(float,row[1:5])
            if a==b==cc==d: continue
            t.append(int(row[0])//1000);o.append(a);h.append(b);l.append(cc);c.append(d)
    return np.array(t),np.array(o),np.array(h),np.array(l),np.array(c)

def load_gold():
    import pandas as pd
    fr=[]
    for y in range(2021,2027):
        d=pd.read_csv(f'../../data/dukascopy/XAUUSD_M1_{y}.csv.gz',sep='\t',usecols=[0,1,2,3,4])
        fr.append(d)
    d=pd.concat(fr); d=d[d.time<1782864000]  # 2026-07-01 LOCK
    d=d[~((d.bh==d.bl)&(d.bo==d.bc))]
    d['hr']=d.time//3600*3600
    g=d.groupby('hr').agg(o=('bo','first'),h=('bh','max'),l=('bl','min'),c=('bc','last'),n=('bo','size')).reset_index()
    g=g[g.n>=5]
    return g.hr.values.astype(int),g.o.values,g.h.values,g.l.values,g.c.values

def prep(c):
    n=len(c); lr=np.zeros(n); lr[1:]=np.diff(np.log(c)); s1=np.full(n,np.nan)
    cs=np.cumsum(lr); cs2=np.cumsum(lr*lr); W=240
    for i in range(W,n):
        a=cs[i]-cs[i-W]; b=cs2[i]-cs2[i-W]; s1[i]=math.sqrt(max(b/W-(a/W)**2,1e-12))*c[i]
    return s1

def zsig(c,s1,i,n,k):
    if i<n or not s1[i]>0: return 0
    z=(c[i]-c[i-n])/(s1[i]*math.sqrt(n))
    return 1 if z>k else (-1 if z<-k else 0)

def sim(D,cfg,mode,n=240,k=1.0,g=1.0,tp=0.5,N=6,cap=10.0,rand_seed=None):
    t,o,h,l,c,s1=D; pv=cfg['pv']; sp=cfg['spread']
    rng=random.Random(rand_seed)
    nb=len(c); legs=[]  # [dir, entry_price(exec), side_id]
    realized=0.0; swap=0.0; eq_hist=[]; cycles=[]; cur=None
    active=0; gap=0; T=0; CAPV=0; last_entry={1:None,-1:None}; frozen=set(); best_stop=None
    maxlots=0; worst=0.0; cyc_start=None; rsign=1
    def mtm(xb):  # floating at bid price xb
        s=0.0
        for d,e in legs: s+=d*((xb if d>0 else xb+sp)-e)
        return s*pv
    def close_all(xb,tag,pnl=None):
        nonlocal realized,legs,swap,active,frozen,cyc_start
        if pnl is None: pnl=mtm(xb)+swap
        realized+=pnl
        cycles.append(dict(t=int(t[cyc_start]),pnl=round(pnl,2),legs=len(legs),days=round((tcur-t[cyc_start])/86400,1),tag=tag))
        legs=[]; swap=0.0; active=0; frozen=set(); last_entry[1]=None; last_entry[-1]=None
    def open_leg(d,xb):
        legs.append([d, xb+(sp if d>0 else 0)]); last_entry[d]=xb
    prev_sig=0
    for i in range(300,nb-1):
        tcur=t[i]
        # swap at 22:00 bar
        g_=time.gmtime(t[i])
        if legs and g_.tm_hour==22:
            m=3 if g_.tm_wday==cfg['trip'] else 1
            for d,e in legs: swap+=(cfg['swL'] if d>0 else cfg['swS'])*m*pv
        def chk(x,gapped=False):
            nonlocal worst
            f=mtm(x)+swap
            # segment ke andar level par band (linear), gap par usi bhaav par
            if mode!='PYR' and f>=T: close_all(x,'TP',None if gapped else T); return True
            if cap and f<=-CAPV: worst=min(worst,f if gapped else -CAPV); close_all(x,'CAP',None if gapped else -CAPV); return True
            worst=min(worst,f)
            if mode=='PYR' and legs:
                d=legs[0][0]
                if (d>0 and x<=best_stop) or (d<0 and x>=best_stop):
                    close_all(min(x,best_stop) if d>0 else max(x,best_stop),'TRAIL'); return True
            return False
        # intrabar path
        if legs:
            pts=[o[i],l[i],h[i],c[i]] if c[i]>=o[i] else [o[i],h[i],l[i],c[i]]
            done=False
            for si,(a,b) in enumerate(zip(pts[:-1],pts[1:])):
                # pehle segment ki shuruaat (gap ke baad open) par jaanch, naye leg se PEHLE
                if si==0 and chk(a,True): done=True; break
                # adds at levels within segment
                for d in (1,-1):
                    if d in frozen or last_entry[d] is None: continue
                    if d!=active: continue
                    cnt=sum(1 for x in legs if x[0]==d)
                    while cnt<N:
                        if mode.startswith('AVG'):
                            lvl=last_entry[d]-d*gap
                            hit=(min(a,b)<=lvl) if d>0 else (max(a,b)>=lvl)
                        else:
                            lvl=last_entry[d]+d*gap
                            hit=(max(a,b)>=lvl) if d>0 else (min(a,b)<=lvl)
                        if not hit: break
                        open_leg(d,lvl); cnt+=1
                        if mode=='PYR': best_stop=lvl-d*gap
                maxlots=max(maxlots,len(legs))
                # segment ek hi disha me chalta hai: naye leg ke baad sirf segment ke ANT (b) par jaanch
                if chk(b): done=True; break
        # decision on closed bar i -> act at open i+1
        sg=zsig(c,s1,i,n,k)
        if rand_seed is not None:
            raw=sg
            if raw!=0:
                # asli z ki disha badle usi samay sikka nayi disha chune (samay wahi, disha random)
                if prev_sig==0 or raw!=prev_sig: rsign=1 if rng.random()<0.5 else -1
                prev_sig=raw; sg=rsign
        xo=o[i+1]
        if not legs:
            if sg!=0 and s1[i]>0:
                sD=s1[i]*math.sqrt(24); gap=g*sD; T=tp*sD*pv; CAPV=cap*sD*pv if cap else 0
                active=sg; cyc_start=i+1; open_leg(sg,xo)
                if mode=='PYR': best_stop=xo-sg*1.5*gap
        elif sg!=0 and sg!=active:
            if mode=='AVG_SW' or mode=='AVG_SW_NOCAP':
                frozen.add(active); frozen.discard(sg); active=sg
                if last_entry[sg] is None: open_leg(sg,xo)
            elif mode in ('AVG_CUT','PYR'):
                tcur=t[i+1]; close_all(xo,'FLIP')
                sD=s1[i]*math.sqrt(24); gap=g*sD; T=tp*sD*pv; CAPV=cap*sD*pv if cap else 0
                active=sg; cyc_start=i+1; open_leg(sg,xo)
                if mode=='PYR': best_stop=xo-sg*1.5*gap
        eq_hist.append((t[i], realized+(mtm(c[i])+swap if legs else 0)))
    end_open = mtm(c[nb-1])+swap if legs else 0.0
    eq=np.array([e for _,e in eq_hist]); peak=np.maximum.accumulate(np.concatenate([[0],eq]))[1:]
    dd=float((peak-eq).max())
    total=realized+end_open
    def part(a,b):
        s=[x['pnl'] for x in cycles if a<=x['t']<b]; return round(sum(s),1)
    yrs={}
    for x in cycles:
        y=time.gmtime(x['t']).tm_year; yrs[y]=round(yrs.get(y,0)+x['pnl'],1)
    return dict(net=round(total,1),realized=round(realized,1),open_end=round(end_open,1),eq_dd=round(dd,1),
                cycles=len(cycles),win=round(100*np.mean([x['pnl']>0 for x in cycles]),1) if cycles else 0,
                caps=sum(1 for x in cycles if x['tag']=='CAP'),max_legs=maxlots,worst_float=round(worst,1),
                longest_days=max([x['days'] for x in cycles],default=0),years=yrs)

if __name__=='__main__':
    sym=sys.argv[1]
    D=load_oil() if sym=='OIL' else load_gold(); s1=prep(D[4]); D=(*D,s1); cfg=CFG[sym]
    print(sym,'bars',len(D[0]),flush=True)
    out={}
    modes=['AVG','AVG_SW','AVG_SW_NOCAP','AVG_CUT','PYR']
    grid_p=[(240,1.0,1.0,0.5),(480,1.0,1.0,0.5),(240,1.0,0.5,0.5),(480,1.0,1.0,1.0),(240,0.5,1.0,0.5)]
    for m in modes:
        for (n_,k_,g_,tp_) in grid_p:
            cap=0 if m=='AVG_SW_NOCAP' else 10.0
            r=sim(D,cfg,m if m!='AVG_SW_NOCAP' else 'AVG_SW',n=n_,k=k_,g=g_,tp=tp_,cap=cap)
            rr=[sim(D,cfg,m if m!='AVG_SW_NOCAP' else 'AVG_SW',n=n_,k=k_,g=g_,tp=tp_,cap=cap,rand_seed=s)['net'] for s in range(10)]
            key=f'{m}_n{n_}_k{k_}_g{g_}_tp{tp_}'
            r['rand_mean']=round(float(np.mean(rr)),1); r['rand_beat']=sum(1 for x in rr if x<r['net'])
            out[key]=r
            print(key,{x:r[x] for x in ('net','open_end','eq_dd','cycles','win','caps','max_legs','worst_float','longest_days','rand_mean','rand_beat')},flush=True)
    json.dump(out,open(f'results-grid-{sym}.json','w'),indent=1)
