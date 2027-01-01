# SAMU Levels Normal ke trade: entry se pehle ki 1 / 3 ghante ki chaal (ATR me, trade ki disha me) ke hisaab se. nateeje ke baad ki jaanch.
import sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','indicator-7'));sys.argv=['x']
import levels as L, rob as R, numpy as np
for inst in('GOLD','BTC','OILH1'):
    B,F,sm,cut,m,s=R.ctx(inst);f=F['H1'];q,a=L.levels(f,F['H4'],m,20);sg=L.m1(f,sm,q['norm'],m);T=sm.run(sg,sm.fills(sg,m),m);t=f.t.values;c=f.c.values
    for h,hd in((1,(1,2)),(3,(2,3))):
        mv=[]
        for t0,dr,r in T:
            i=int(np.searchsorted(t,t0,side='right')-1);mv.append((c[i-1]-c[i-1-h])*dr/a[i-1])
        mv=np.array(mv);r=np.array([x[2] for x in T])
        for k in hd:
            z=mv>=k;print(f'{inst:6s} {h}h chaal >= {k} ATR: {z.sum():4d} trade {r[z].mean() if z.any() else 0:+.3f}R | baaki {(~z).sum():4d} {r[~z].mean():+.3f}R')
