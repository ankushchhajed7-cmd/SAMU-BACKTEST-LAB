# Aamne-saamne: SAMU 3C v1.05 (purana) vs bada-chaal niyam (naya), wahi samay, wahi spread, 0.01 lot.
# Roop pehle se tay: purana TP1/SL; purana peeli tak (SL ke saath); purana + kharcha 5%; purana + 4H disha; purana + dono; naya 1:1; naya 1:2. Random disha 200 baar.
import sys,json,numpy as np,pandas as pd
sys.path[:0]=[__import__('os').path.dirname(__import__('os').path.abspath(__file__)),__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__file__),'..','..','indicator-7'))];sys.argv=['x']
import s3c,check,levels as L,rob as RB
LAB=check.LAB;T0=pd.Timestamp('2024-07-15').timestamp()
def sim(f,ST,sig,R,spr,hold,rnd=None,keep=None):
    o,h,l,c,t=[f[k].values for k in 'ohlct'];out=[];n=len(c)
    for i in np.where(sig!=0)[0]:
        if t[i]<T0 or i+1>=n or (keep is not None and not keep[i]):continue
        d0=sig[i];j=i+1
        while j<n and ST[j]==d0:j+=1
        if j>=n:continue
        d=d0 if rnd is None else (1 if rnd.random()<.5 else -1)
        r=R[i];e=o[i+1]+(spr if d>0 else 0);tp=c[i]+d*r;sl=c[i]-d*r
        H=h[i+1:j+1]+(0 if d>0 else spr);W=l[i+1:j+1]+(0 if d>0 else spr)
        hs=(W<=sl) if d>0 else (H>=sl);ht=(H>=tp) if d>0 else (W<=tp)
        js=int(np.argmax(hs)) if hs.any() else 10**9;jt=int(np.argmax(ht)) if ht.any() and not hold else 10**9
        if js==jt==10**9:x=c[j]+(0 if d>0 else spr)
        elif js<=jt:
            ob=o[i+1+js]+(0 if d>0 else spr);x=ob if (ob-sl)*d<0 else sl
        else:x=tp
        out.append((t[i],(x-e)*d/r,(x-e)*d,r))
    return np.array(out)
def line(nm,a,mult,weeks,cut,rnd=None,extra=''):
    if len(a)<5:print(f'  {nm:34s} kam trade {len(a)}');return
    r,u=a[:,1],a[:,2]*mult;eq=np.cumsum(u);dd=(np.maximum.accumulate(np.r_[0,eq])[1:]-eq).max();x=a[:,0]
    print(f"  {nm:34s} n {len(a):5d} ({len(a)/weeks:4.1f}/hafta) jeet {100*(u>0).mean():4.1f}% ausat {r.mean():+.3f}R kul ${u.sum():+6.0f} DD ${dd:5.0f} PF {u[u>0].sum()/-u[u<0].sum():.2f} hisse {r[x<cut].mean():+.3f}/{r[x>=cut].mean():+.3f} {extra}",flush=True)
def h4(f4):
    d=L.bbdir(f4.c.values);return f4.tc.values,d
def run(nm,f,tfsec,sess,spr,mult,end,f4):
    f=f[f.t<end].reset_index(drop=True);ST,sig,R=s3c.compute(f,tfsec,sess,1);weeks=(end-T0)/604800;cut=T0+(end-T0)/2
    print(f'== {nm}: {pd.Timestamp(T0,unit="s").date()} -> {pd.Timestamp(end,unit="s").date()}')
    tc,d4=f4;k=np.searchsorted(tc,f.t.values+tfsec,side='right')-1;D=np.where(k>=0,d4[np.clip(k,0,None)],0)
    cost=spr<=.05*np.nan_to_num(R,nan=0);dr=D==sig
    for lab,hold,keep in(('PURANA TP1 / SL (1:1)',0,None),('PURANA peeli tak, SL ke saath',1,None),('PURANA + kharcha 5%',0,cost),('PURANA + 4H disha',0,dr),('PURANA + dono',0,cost&dr),('PURANA + dono, peeli tak',1,cost&dr)):
        a=sim(f,ST,sig,R,spr,hold,None,keep)
        z=[sim(f,ST,sig,R,spr,hold,np.random.default_rng(q),keep) for q in range(60)];zr=np.array([x[:,1].mean() for x in z]);zw=np.mean([(x[:,2]>0).mean() for x in z])*100
        line(lab,a,mult,weeks,cut,extra=f'| random {zr.mean():+.3f}R jeet {zw:.1f}%, {100*(zr<a[:,1].mean()).mean():.0f}% se aage')
def new(inst,mult,end):
    B,F,sm,c_,m,s=RB.ctx(inst);f=F['H1'];q,a=L.levels(f,F['H4'],m,20);S,E,X,T,C=q['norm'];weeks=(end-T0)/604800;cut=T0+(end-T0)/2
    for rr in(1,2):
        T2=E+S*rr*np.abs(E-X);sg=L.m1(f,sm,(S,E,X,T2,C),m);fl=sm.fills(sg,m);D=[];o=sm.one
        def one(i0,dr,ep,d,*k,**w):
            r=o(i0,dr,ep,d,*k,**w);D.append(d);return r
        sm.one=one;tr=sm.run(sg,fl,m);sm.one=o;dd=np.array(D);A=np.array([(t,r,r*d,d) for (t,_,r),d in zip(tr,dd)]);A=A[(A[:,0]>=T0)&(A[:,0]<end)]
        z=np.array([np.mean([y[2] for y in sm.run(sg,fl,m,np.random.default_rng(900+k)) if T0<=y[0]<end]) for k in range(60)])
        line(f'NAYA badi chaal 1:{rr}',A,mult,weeks,cut,extra=f'| random {z.mean():+.3f}R, {100*(z<A[:,1].mean()).mean():.0f}% se aage')
    return m,h4(F['H4']),B
if __name__=='__main__':
    for inst,mult,end,sess in(('GOLD',1.,pd.Timestamp('2026-07-01').timestamp(),'NY17'),('BTC',.01,pd.Timestamp('2026-12-01').timestamp(),'UTC')):
        m,f4,B=new(inst,mult,end);print('   (upar: naya,',inst,'spread',m,')')
        p='XAUUSD' if inst=='GOLD' else 'BTCUSD'
        f=check.load(f'{LAB}/data/dukascopy-scr/{p}_M15.csv.gz',None if inst=='GOLD' else f'{LAB}/data/binance-flow/BTCUSDT_5m.csv.gz')
        run(inst+' 15m',f,900,sess,m,mult,end,f4)
        x=pd.DataFrame(dict(t=B.t,o=B.o,h=B.h,l=B.l,c=B.c));x=x[x.t>=pd.Timestamp('2024-04-01').timestamp()];g=x.groupby(x.t//300*300);y=pd.DataFrame(dict(o=g.o.first(),h=g.h.max(),l=g.l.min(),c=g.c.last())).reset_index()
        if inst=='BTC':
            v=pd.read_csv(f'{LAB}/data/binance-flow/BTCUSDT_5m.csv.gz').drop_duplicates('time').set_index('time').vol;y['v']=v.reindex(y.t).fillna(0).values
        else:y['v']=y.h-y.l
        run(inst+' 5m',y,300,sess,m,mult,end,f4)
