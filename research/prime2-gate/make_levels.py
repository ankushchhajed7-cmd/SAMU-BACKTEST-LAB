# T1: SAMU Levels Normal (box 20) ke trade, exit samay ke saath. levels.py / rob.py ka hi code.
import sys,os,json
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','indicator-7'));sys.argv=['x']
import levels as L, rob as R, numpy as np
out={}
for inst in('GOLD','BTC','OIL','OILH1'):
    try:B,F,sm,cut,m,s=R.ctx(inst)
    except Exception as e:print(inst,'data nahi:',repr(e)[:150]);continue
    f=F['H1'];q,a=L.levels(f,F['H4'],m,20);sg=L.m1(f,sm,q['norm'],m);fl=sm.fills(sg,m)
    base=sm.run(sg,fl,m);tx=[];o=sm.one
    def one(*k,**w):
        r=o(*k,**w);tx.append(r[1]);return r
    sm.one=one;T=sm.run(sg,fl,m);assert T==base and len(tx)==len(T)
    print(inst,len(T),round(sum(x[2] for x in T)/len(T),3),flush=True)
    out[inst]=[dict(t=t,te=te,dir=d,r=float(r),pair=inst) for (t,d,r),te in zip(T,tx)]
json.dump(out,open('/tmp/levels.json','w'))
