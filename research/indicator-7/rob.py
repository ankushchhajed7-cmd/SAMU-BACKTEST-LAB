import sys, os; A=sys.argv[1:]; sys.argv=['x']; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import ind7 as I, numpy as np, pandas as pd, gzip
bt=I.bt; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','')
LOCKFX=1782864000
FX={'AUDCAD':(.00018,.0003),'AUDNZD':(.0002,.00035),'NZDCAD':(.0002,.00035),'EURGBP':(.00012,.0002),'EURCHF':(.00018,.0003)}
def load(inst):
    if inst in FX:
        d=pd.read_csv(R+f'data/dukascopy-fx/{inst}_M5.csv.gz',sep=None,engine='python');c=list(d.columns);print(inst,c[:7])
        g=lambda *n:[d[x] for x in n if x in d][0]
        df=pd.DataFrame(dict(t=g('time','t','timestamp'),o=g('bo','o','open'),h=g('bh','h','high'),l=g('bl','l','low'),c=g('bc','c','close')))
        if df.t.iloc[0]>1e11: df.t//=1000
        df=df[df.t<LOCKFX];df=bt._clean_fx(df);bt.INST[inst]=dict(spread=FX[inst][0],stress=FX[inst][1],swapS=0.,swapL=0.,split=1704067200,label=inst);I.COST[inst]=FX[inst]
        return df,300
    df,s=bt.load(inst)
    if inst.startswith('OIL'): df=df[df.t<I.LOCK_OIL].reset_index(drop=True); I.COST['OILH1']=(.014,.03)
    return df,s
def ctx(inst):
    df,s=load(inst);B=bt.Base(df,s);F=bt.frames(df,s,inst=='BTC');return B,F,I.Sim(B,inst),bt.INST[inst]['split'],*I.COST[inst]
def targets(f,tf,spr,dep=15,ent=.318,x=1.618,ribn=10,use=True):
    a=f.atr.values;tc=f.tc.values;c=f.c.values;M=np.array([I.sma(c,k) for k in range(ribn,ribn*10+1,ribn)]);D=np.diff(M,axis=0)
    rb=np.where((D<0).all(0),1,np.where((D>0).all(0),-1,0));pv=I.pivots_sig(f,dep);o=[]
    for i in range(60,len(c)):
        if not pv[i]:continue
        (_,pa,_),(_,pb,_),(ty,p,ic)=pv[i];dr=-ty;ab=(pb-pa)*dr
        if ab<=0 or (use and rb[i]!=dr):continue
        lv=p+dr*(ent*ab+spr);d=(lv-p)*dr+2*spr;tp=p+dr*x*ab
        if (lv-c[i])*dr<=(spr if dr==1 else 0):continue
        o.append(dict(k='stp',t=int(tc[i]),dir=dr,d=d,tmax=int(tc[i]+I.HOLD.get(tf,86400 if tf=='M30' else 240*3600)),texp=int(tc[i]+tc[1]-tc[0]),level=lv,rr=(tp-lv)*dr/d,key=(ic,p)))
    return o
def bbs(f,n=20,k=2.,cap=3):
    c=f.c.values;m=I.sma(c,n);sd=pd.Series(c).rolling(n).std(ddof=0).values;u=m+k*sd;d=m-k*sd;tr=0;o=[];a=f.atr.values;tc=f.tc.values
    for i in range(n+1,len(c)):
        t=1 if c[i]>u[i-1] else tr
        if c[i]<d[i-1]:t=-1
        if t>0:d[i]=max(d[i],d[i-1])
        if t<0:u[i]=min(u[i],u[i-1])
        if t!=tr and tr:o.append(dict(k='mkt',t=int(tc[i]),dir=t,d=float(np.clip((c[i]-(d[i] if t>0 else u[i]))*t,a[i],cap*a[i])),rr=99.,tmax=int(tc[-1])))
        tr=t
    for x,y in zip(o,o[1:]):x['tmax']=y['t']-1
    return o
def show(nm,sm,sg,m,s,cut,rnd=True):
    f=sm.fills(sg,m);T=sm.run(sg,f,m);X=sm.run(sg,sm.fills(sg,s),s);a=I.st(T);h=lambda t:(I.st([x for x in t if x[0]<cut])['avg'],I.st([x for x in t if x[0]>=cut])['avg'])
    b=I.st([x for x in T if x[1]==1]);q=I.st([x for x in T if x[1]==-1]);p=''
    if rnd and T:
        z=[np.mean([y[2] for y in sm.run(sg,f,m,np.random.default_rng(5000+k))]) for k in range(200)];p=f"random se behtar {np.mean(np.array(z)<a['avg'])*100:.0f}%"
    i,o=h(T);xi,xo=h(X)
    print(f"{nm:44s} n={a['n']:5d} win={a['win']:5}/{a.get('be',0):5} avg={a['avg']:+.3f} sum={a['sum']:+7.1f} dd={a['dd']:5.1f} | {i:+.3f} {o:+.3f} | stress {xi:+.3f} {xo:+.3f} | BUY {b['avg']:+.3f}({b['n']}) SELL {q['avg']:+.3f}({q['n']}) {p}",flush=True)
for inst in A:
    B,F,sm,cut,m,s=ctx(inst);print('==',inst,pd.Timestamp(B.t[0],unit='s').date(),pd.Timestamp(B.t[-1],unit='s').date())
    for tf in [x for x in('M30','H1','H4') if x in F]:
        f=F[tf]
        for x in(1.0,1.618):show(f'{tf} Targets+ribbon T={x}',sm,targets(f,tf,m,x=x),m,s,cut)
        show(f'{tf} Targets bina ribbon T=1.618',sm,targets(f,tf,m,use=False),m,s,cut)
        show(f'{tf} BB-Stop hold 20/2',sm,bbs(f),m,s,cut)
    f=F['H1']
    for dep in(8,10,12,20):show(f'  H1 Targets+rib depth {dep}',sm,targets(f,'H1',m,dep=dep),m,s,cut,False)
    for e in(.25,.382,.5):show(f'  H1 Targets+rib entry {e}',sm,targets(f,'H1',m,ent=e),m,s,cut,False)
    for r in(5,8,15):show(f'  H1 Targets+rib ribbon {r}..{r*10}',sm,targets(f,'H1',m,ribn=r),m,s,cut,False)
    for n,k in((14,2),(30,2),(50,2),(20,1.5),(20,2.5)):show(f'  H1 BB-Stop {n}/{k}',sm,bbs(f,n,k),m,s,cut,False)
