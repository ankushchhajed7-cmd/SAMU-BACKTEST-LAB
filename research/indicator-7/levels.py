# SAMU Levels ke bilkul wahi niyam jo Pine me jayenge. do tarah se: (a) H1 candle par (Pine jaisa) (b) M1 par (asli ke kareeb)
import sys, os; A=sys.argv[1:]; sys.argv=['x']; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import rob as R, ind7 as I, numpy as np, pandas as pd
bt=I.bt
def rma(x,n):
    o=np.full(len(x),np.nan);o[n-1]=np.mean(x[:n])
    for i in range(n,len(x)):o[i]=(o[i-1]*(n-1)+x[i])/n
    return o
def bbdir(c,n=20,k=2.):
    m=I.sma(c,n);sd=pd.Series(c).rolling(n).std(ddof=0).values;u=m+k*sd;d=m-k*sd;tr=0;o=np.zeros(len(c),int)
    for i in range(n,len(c)):
        t=1 if c[i]>u[i-1] else -1 if c[i]<d[i-1] else tr
        if t>0 and d[i]<d[i-1]:d[i]=d[i-1]
        if t<0 and u[i]>u[i-1]:u[i]=u[i-1]
        tr=t;o[i]=t
    return o
def levels(f,f4,spr,N=10,dep=15,h4delay=True):
    o,h,l,c,t=[f[x].values for x in'ohlct'];n=len(c);pc=np.concatenate([[np.nan],c[:-1]])
    tr=np.where(np.isnan(pc),h-l,np.maximum(h-l,np.maximum(abs(h-pc),abs(l-pc))));a=rma(tr,14)
    d4=bbdir(f4.c.values);k=np.searchsorted(f4.t.values,t,side='right')-2   # request.security(...[1], lookahead_on): pichhli band H4
    if not h4delay:k=np.searchsorted(f4.tc.values,f.tc.values,side='right')-1
    H4=np.where(k>=0,d4[np.clip(k,0,None)],0)
    top=pd.Series(h).rolling(N).max().values;bot=pd.Series(l).rolling(N).min().values
    bL=top+spr;bD=np.clip(bL-bot,a,3*a);sL=bot;sD=np.clip(top-sL,a,3*a)
    M=np.array([I.sma(c,x) for x in range(10,101,10)]);D=np.diff(M,axis=0);rb=np.where((D<0).all(0),1,np.where((D>0).all(0),-1,0))
    hh=pd.Series(h).rolling(dep).max().values;ll=pd.Series(l).rolling(dep).min().values
    pt=0;pA=pB=pC=np.nan;ci=-1;S=np.zeros(n,int);sl_=np.full(n,np.nan);en=np.full(n,np.nan);tp=np.full(n,np.nan);cid=np.zeros(n,int)
    for i in range(n):
        for ty,ok,px in((1,h[i]>=hh[i],h[i]),(-1,l[i]<=ll[i],l[i])):
            if not ok:continue
            if pt!=ty:pA,pB,pC,ci,pt=pB,pC,px,i,ty
            elif (px-pC)*ty>0:pC,ci=px,i
        dr=-pt;ab=(pB-pA)*dr
        if ab>0 and rb[i]==dr and H4[i]==dr:
            e=pC+dr*.318*ab+(spr if dr>0 else 0);x=pC-dr*.05*a[i]-(0 if dr>0 else -spr);
            if (e-c[i])*dr>(spr if dr>0 else 0):S[i]=dr;en[i]=e;sl_[i]=x;tp[i]=pC+dr*1.618*ab;cid[i]=ci
    side=H4;nE=np.where(side>0,bL,sL);nD=np.where(side>0,bD,sD);nS=nE-side*nD;nT=nE+side*2*nD
    return dict(norm=(side,nE,nS,nT,np.arange(n)),strong=(S,en,sl_,tp,cid)),a
def h1sim(f,q,spr):
    o,h,l,c=[f[x].values for x in'ohlc'];S,E,X,T,C=q;pos=0;out=[];used=-1
    for i in range(101,len(c)):
        if pos==0 and S[i-1]!=0 and np.isfinite(X[i-1]) and np.isfinite(E[i-1]) and C[i-1]!=used:
            s=S[i-1];e=E[i-1]
            if (h[i]+spr>=e) if s>0 else (l[i]<=e):
                pos=s;fe=max(e,o[i]+spr) if s>0 else min(e,o[i]);sl=X[i-1];tp=T[i-1];used=C[i-1];i0=i
                if (tp-fe)*s<=0:pos=0;continue
            else:continue
        elif pos==0:continue
        hs=l[i]<=sl if pos>0 else h[i]+spr>=sl;ht=h[i]>=tp if pos>0 else l[i]+spr<=tp
        if hs:out.append((int(f.t.values[i0]),pos,-1.));pos=0     # Pine: SL = -1R (gap alag nahi)
        elif ht:out.append((int(f.t.values[i0]),pos,(tp-fe)*pos/((fe-sl)*pos)));pos=0
    return out
def m1(f,sm,q,spr):
    S,E,X,T,C=q;tc=f.tc.values;sg=[]
    for i in range(100,len(tc)):
        if S[i]!=0 and np.isfinite(E[i]) and np.isfinite(X[i]):
            s=int(S[i]);d=(E[i]-X[i])*s
            if d>0 and (T[i]-E[i])*s>0: sg.append(dict(k='stp',t=int(tc[i]),dir=s,d=float(d),rr=float((T[i]-E[i])*s/d),level=float(E[i]),texp=int(tc[i]+3600),tmax=int(tc[-1]),key=None if C[i]==i else int(C[i])))
    sm2=I.Sim(sm.B,'GOLD') if False else sm
    return sg
def line(nm,T,cut,yrs):
    a=I.st(T);i=I.st([x for x in T if x[0]<cut]);o=I.st([x for x in T if x[0]>=cut])
    print(f"{nm:38s} n={a['n']:5d} ({a['n']/yrs:5.0f}/saal) win={a['win']:5}/{a.get('be',0):5} avg={a['avg']:+.3f} sum={a['sum']:+7.1f} dd={a['dd']:6.1f} | {i['avg']:+.3f} {o['avg']:+.3f}",flush=True)
if __name__=='__main__':
    for inst in A or ['GOLD','BTC','OIL','OILH1']:
        B,F,sm,cut,m,s=R.ctx(inst);f=F['H1'];yrs=(B.t[-1]-B.t[0])/31557600;print('==',inst)
        for N in(10,20):
            q,a=levels(f,F['H4'],m,N)
            line(f'Normal N={N} H1 candle (Pine)',h1sim(f,q['norm'],m),cut,yrs)
            sg=m1(f,sm,q['norm'],m);line(f'Normal N={N} M1 par',sm.run(sg,sm.fills(sg,m),m),cut,yrs)
        line('Strong H1 candle (Pine)',h1sim(f,q['strong'],m),cut,yrs)
        sg=m1(f,sm,q['strong'],m);T=sm.run(sg,sm.fills(sg,m),m);line('Strong M1 par',T,cut,yrs)
