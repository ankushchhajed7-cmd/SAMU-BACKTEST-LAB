# SAMU Levels Normal ka hisaab 0.01 lot $ me (gold $1 = $1, BTC $100 = $1), saal-wise. Niyam wahi, sirf $ me.
import sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','indicator-7'));sys.argv=['x']
import levels as L, rob as R, numpy as np, pandas as pd
for inst,mult in(('GOLD',1.),('BTC',.01)):
    B,F,sm,cut,m,s=R.ctx(inst);f=F['H1'];q,a=L.levels(f,F['H4'],m,20);sg=L.m1(f,sm,q['norm'],m);fl=sm.fills(sg,m);D=[];o=sm.one
    def one(i0,dr,ep,d,*k,**w):
        r=o(i0,dr,ep,d,*k,**w);D.append((d,(r[1]-B.t[i0])/3600));return r
    sm.one=one;T=sm.run(sg,fl,m);x=pd.DataFrame(T,columns=['t','dir','r']);x['d']=[z[0]*mult for z in D];x['h']=[z[1] for z in D];x['usd']=x.r*x.d
    y=pd.to_datetime(x.t,unit='s').dt.year;eq=x.usd.cumsum();dd=(eq.cummax().clip(lower=0)-eq).max()
    w=(x.t.iloc[-1]-x.t.iloc[0])/604800
    print(inst,len(x),f'hafte me {len(x)/w:.1f}',f'kul ${x.usd.sum():.0f} DD ${dd:.0f} PF {x.usd[x.usd>0].sum()/-x.usd[x.usd<0].sum():.2f}',f'khula ausat {x.h.mean():.0f}h median {x.h.median():.0f}h')
    print('  saal',{int(k):round(v) for k,v in x.usd.groupby(y).sum().items()})
    z=x[y==2026];print('  2026 SL median $%.1f, sabse bada $%.1f, target median $%.1f, kharcha/target %.1f%%'%(z.d.median(),z.d.max(),2*z.d.median(),100*m*mult/(2*z.d.median())))
