import sys,os,json,numpy as np
O=sys.argv[1];H=os.path.dirname(os.path.abspath(__file__));R=os.path.join(H,'..','..','research','prime2-gate');sys.argv=['x']
sys.path.insert(0,os.path.join(R,'roz-2-3'));sys.path.insert(0,os.path.join(R,'purana-vs-naya'))
import run as K,s3c,check
os.makedirs(O,exist_ok=True)
for nm,inst,S in(('gold','GOLD',.25),('btc','BTC',18.)):
    B,F,sm,*_=K.RB.ctx(inst);n=len(B.t);c=int(np.searchsorted(B.t,1704067200));E=K.signals(B,F,3600,'BREAK',S)
    # 2024 se aage hi (file chhoti rahe); python bhi wahi kata hua data dekhe
    class Z:pass
    b=Z();[setattr(b,k,getattr(B,k)[c:]) for k in('t','o','h','l','c')];b.step=B.step;n=len(b.t)
    import pandas as pd
    def rs(s):
        g=pd.DataFrame(dict(t=b.t,o=b.o,h=b.h,l=b.l,c=b.c));q=g.groupby(g.t//s*s);x=pd.DataFrame(dict(o=q.o.first(),h=q.h.max(),l=q.l.min(),c=q.c.last())).reset_index();x['tc']=x.t+s;return x
    f4=rs(14400);E=K.signals(b,{'H4':f4},3600,'BREAK',S);T=[]
    if nm=='gold':
        D=K.L.bbdir(f4.c.values);i4=np.searchsorted(b.t,f4.tc.values);busy=-1
        for j,dr,p,a in E:
            if j<=busy:continue
            t=p+dr*20;u=i4[(D==-dr)&(i4<n)];k=np.searchsorted(u,j+1);xi=u[k] if k<len(u) else n
            h=b.h[j:xi]>=t if dr>0 else b.l[j:xi]+S<=t
            if h.any():q=j+int(np.argmax(h));r=20.
            elif xi<n:q=xi;r=(b.o[xi]+(0 if dr>0 else S)-p)*dr
            else:break
            T.append((int(b.t[j]),int(dr),float(r)));busy=q
    else:T=[(int(x[0]),None,float(x[1])) for x in K.sim(b,E,('A',2),S,False)];d={int(b.t[z[0]]):int(z[1]) for z in E};T=[(t,d[t],r) for t,_,r in T]
    json.dump(dict(M=[[int(t),float(o),float(h),float(l),float(c)] for t,o,h,l,c in zip(b.t,b.o,b.h,b.l,b.c)],T=T),open(f'{O}/{nm}.json','w'));print(nm,n,len(T))
L=check.LAB
for nm,f,se in(('c3btc',check.load(f'{L}/data/dukascopy-scr/BTCUSD_M15.csv.gz',f'{L}/data/binance-flow/BTCUSDT_5m.csv.gz'),'UTC'),('c3gold',check.load(f'{L}/data/dukascopy-scr/XAUUSD_M15.csv.gz'),'NY17')):
    f=f.iloc[-30000:].reset_index(drop=True);ST,sg,R=s3c.compute(f,900,se,1);kd=s3c.days(f.t.values,se);import pandas as pd;kw=kd-pd.to_timedelta(kd.dayofweek,unit='D')
    json.dump(dict(B=f[['t','o','h','l','c','v']].values.tolist(),kd=[int(x.timestamp()) for x in kd],kw=[int(x.timestamp()) for x in kw],S=[(int(i),int(sg[i]),float(R[i])) for i in np.where(sg!=0)[0]]),open(f'{O}/{nm}.json','w'));print(nm,int((sg!=0).sum()))
