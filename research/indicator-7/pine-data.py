import sys, os; A=sys.argv[1:]; sys.argv=['x']; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import rob as R, levels as L, json, numpy as np
for inst in ['GOLD','BTC','OILH1','EURGBP']:
    B,F,sm,cut,m,s=R.ctx(inst);n=12000;f=F['H1'].iloc[-n:].reset_index(drop=True);f4=F['H4'];f4=f4[f4.t>=f.t.iloc[0]//14400*14400].reset_index(drop=True)
    spr={'GOLD':.25,'BTC':18.,'OILH1':.014,'EURGBP':.00015}[inst]
    k=lambda x,s:[dict(open=a,high=b,low=c,close=d,volume=1,openTime=int(t)*1000,closeTime=int(t+s)*1000) for a,b,c,d,t in zip(x.o,x.h,x.l,x.c,x.t)]
    q,_=L.levels(f,f4,spr,20); out={k2:L.h1sim(f,q[k2],spr) for k2 in('norm','strong')}
    json.dump(dict(h1=k(f,3600),h4=k(f4,14400),py=out,mint={'GOLD':.01,'BTC':.01,'OILH1':.001,'EURGBP':.00001}[inst],tick={'GOLD':'XAUUSD','BTC':'BTCUSD','OILH1':'USOIL','EURGBP':'EURGBP'}[inst],top=q['norm'][1][-1]),open(f'/tmp/d-{inst}.json','w'),default=float)
    print(inst,{k2:(len(v),round(sum(x[2] for x in v),2)) for k2,v in out.items()})
