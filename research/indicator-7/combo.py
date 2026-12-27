# Mila-jula indicator: niyam pehle se tay. Disha = H4 Bollinger-Stop. Entry H1 par 4 tarike. SL/TP file ke hisab se.
import sys; sys.argv=['x']; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import rob as R, ind7 as I, numpy as np, pandas as pd
bt=I.bt
def bbdir(f,n=20,k=2.):
    c=f.c.values;m=I.sma(c,n);sd=pd.Series(c).rolling(n).std(ddof=0).values;u=m+k*sd;d=m-k*sd;tr=0;o=np.zeros(len(c))
    for i in range(n+1,len(c)):
        t=1 if c[i]>u[i-1] else tr
        if c[i]<d[i-1]:t=-1
        if t>0:d[i]=max(d[i],d[i-1])
        if t<0:u[i]=min(u[i],u[i-1])
        tr=t;o[i]=t
    return o
for inst in('GOLD','BTC','OIL','OILH1'):
    B,F,sm,cut,m,s=R.ctx(inst);H4=F['H4'].assign(dir=bbdir(F['H4']));f=F['H1'];D=np.nan_to_num(bt.htf_on(f,H4,'dir'));a=f.atr.values;tc=f.tc.values;c=f.c.values;rb=I.ribbon(f)
    print('==',inst); by={int(t):d for t,d in zip(tc,D)}; rib={int(t):d for t,d in zip(tc,rb)}
    def mk(i,dr,d,k='mkt',rr=2.,**kw): return dict(k=k,t=int(tc[i]),dir=int(dr),d=float(d),tmax=int(tc[i]+72*3600),texp=int(tc[i]+3600),rr=rr,**kw)
    tg=lambda x:R.targets(f,'H1',m,x=x,use=False)
    L={}
    for x,n in((1.0,'T2'),(1.618,'T3')):
        q=tg(x);L[f'A STOP 31.8% + H4 disha, {n}']=[z for z in q if by[z['t']]==z['dir']]
        L[f'B STOP 31.8% + H4 disha + ribbon, {n}']=[z for z in q if by[z['t']]==z['dir'] and rib[z['t']]==z['dir']]
    bi,_=I.bestind(f)
    mb=I.lwma(c,30)
    for rr in(1.,2.):
        L[f'C box breakout + H4 disha 1:{rr:.0f}']=[mk(i,g,np.clip(c[i]-bx[0] if g==1 else bx[1]-c[i],a[i],3*a[i]),rr=rr) for i,g,bx in bi if D[i]==g]
        L[f'D LIMIT beech ki MA line + H4 disha 1:{rr:.0f}']=[mk(i,D[i],1.5*a[i],'lim',rr=rr,level=mb[i]) for i in range(60,len(c)) if D[i]!=0 and (c[i]-mb[i])*D[i]>0]
        L[f'D2 LIMIT + H4 disha + ribbon 1:{rr:.0f}']=[mk(i,D[i],1.5*a[i],'lim',rr=rr,level=mb[i]) for i in range(121,len(c)) if D[i]!=0 and rb[i]==D[i] and (c[i]-mb[i])*D[i]>0]
        L[f'E sirf H4 disha, har ghante entry 1:{rr:.0f}']=[mk(i,D[i],1.5*a[i],rr=rr) for i in range(60,len(c)) if D[i]!=0]
    for n,q in L.items(): R.show(n,sm,sorted(q,key=lambda z:z['t']),m,s,cut)
