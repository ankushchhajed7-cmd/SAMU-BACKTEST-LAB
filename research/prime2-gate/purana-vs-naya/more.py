import numpy as np,pandas as pd,sys
sys.argv=['x'];import cmp as K,check,s3c
RB,L=K.RB,K.L
# A) "na TP na SL" wale: peeli candle par hi SL laga?
b=check.load(f'{K.LAB}/data/dukascopy-scr/BTCUSD_M15.csv.gz',f'{K.LAB}/data/binance-flow/BTCUSDT_5m.csv.gz');g=check.load(f'{K.LAB}/data/dukascopy-scr/XAUUSD_M15.csv.gz')
for nm,f,se in(('GOLD',g,'NY17'),('BTC',b,'UTC')):
    ST,sig,R=s3c.compute(f,900,se,1);h,l,c=f.h.values,f.l.values,f.c.values;o=dict(TP=0,SL=0,peeliSL=0,peeliTP=0,kuch_nahi=0)
    for i in np.where(sig!=0)[0]:
        d=sig[i];j=i+1;r=None
        while j<len(c):
            tp=(h[j]>=c[i]+R[i]) if d>0 else (l[j]<=c[i]-R[i]);s=(l[j]<=c[i]-R[i]) if d>0 else (h[j]>=c[i]+R[i]);y=ST[j]!=d
            if tp or s:r=('peeli' if y else '')+('SL' if s else 'TP');break
            if y:break
            j+=1
        if j<len(c):o[r or 'kuch_nahi']+=1
    n=sum(o.values());print(nm,o,'| alert wali ginti TP/(TP+SL) %.1f%% | asli %.1f%%'%(100*o['TP']/(o['TP']+o['SL']),100*(o['TP']+o['peeliTP'])/(n-o['kuch_nahi'])))
# B) purana samay 2021 -> Jul 2024, dono niyam
for inst,mult,sess in(('GOLD',1.,'NY17'),('BTC',.01,'UTC')):
    K.T0=pd.Timestamp('2021-02-15').timestamp();end=pd.Timestamp('2024-07-15').timestamp()
    print('#### 2021-02 -> 2024-07');m,f4,B=K.new(inst,mult,end)
    x=pd.DataFrame(dict(t=B.t,o=B.o,h=B.h,l=B.l,c=B.c));q=x.groupby(x.t//900*900);y=pd.DataFrame(dict(o=q.o.first(),h=q.h.max(),l=q.l.min(),c=q.c.last())).reset_index()
    if inst=='BTC':
        v=pd.read_csv(f'{K.LAB}/data/binance-flow/BTCUSDT_5m.csv.gz').drop_duplicates('time');v=v.groupby(v.time//900*900).vol.sum();print('   volume kab se',pd.Timestamp(v.index[0],unit='s').date());y['v']=v.reindex(y.t).fillna(0).values
    else:y['v']=y.h-y.l
    K.run(inst+' 15m',y,900,sess,m,mult,end,f4)
# C) naya: BUY / SELL alag, Jul 2024 se
for inst,end in(('GOLD','2026-07-01'),('BTC','2026-12-01')):
    B,F,sm,c_,m,s=RB.ctx(inst);f=F['H1'];q,a=L.levels(f,F['H4'],m,20);S,E,X,T,C=q['norm']
    for rr in(1,2):
        sg=L.m1(f,sm,(S,E,X,E+S*rr*np.abs(E-X),C),m);tr=[z for z in sm.run(sg,sm.fills(sg,m),m) if pd.Timestamp('2024-07-15').timestamp()<=z[0]<pd.Timestamp(end).timestamp()]
        for d in(1,-1):
            r=[z[2] for z in tr if z[1]==d];print(inst,f'1:{rr}','BUY' if d>0 else 'SELL',len(r),'jeet %.1f%% ausat %+.3fR'%(100*np.mean(np.array(r)>0),np.mean(r)))
