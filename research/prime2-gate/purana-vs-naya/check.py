# mere Python roop ka milaan Lab ki 1 Jan wali ginti se (2130 / 1063 / 882 / 10 / 175 BTC, 1502 / 743 / 629 / 5 / 125 gold)
import numpy as np,pandas as pd,s3c
LAB=__import__('os').path.abspath(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','..','..'))
def load(p,vol=None):
    d=pd.read_csv(p).rename(columns=dict(time='t'));d=d[['t','o','h','l','c']].drop_duplicates('t').sort_values('t').reset_index(drop=True)
    if vol:
        v=pd.read_csv(vol);g=v.groupby(v.time//900*900).vol.sum();d['v']=g.reindex(d.t).fillna(0).values
    else:d['v']=d.h-d.l
    return d
def count(f,ST,sig,R):
    h,l,c=f.h.values,f.l.values,f.c.values;o=dict(n=0,TP=0,SL=0,BOTH=0,NONE=0)
    for i in np.where(sig!=0)[0]:
        d=sig[i];j=i+1;r=None
        while j<len(c):
            # yellow candle par bhi st wahi nahi raha -> touch nahi gina (inTrade me st naya)
            if ST[j]!=d:break
            tp=h[j]>=c[i]+R[i] if d>0 else l[j]<=c[i]-R[i];s=l[j]<=c[i]-R[i] if d>0 else h[j]>=c[i]+R[i]
            if r is None and (tp or s):r='BOTH' if tp and s else 'TP' if tp else 'SL'
            j+=1
        if j>=len(c):continue
        o['n']+=1;o[r or 'NONE']+=1
    return o
if __name__=='__main__':
    b=load(f'{LAB}/data/dukascopy-scr/BTCUSD_M15.csv.gz',f'{LAB}/data/binance-flow/BTCUSDT_5m.csv.gz');g=load(f'{LAB}/data/dukascopy-scr/XAUUSD_M15.csv.gz')
    for tie in(0,1,2):print(tie,count(b,*s3c.compute(b,900,'UTC',tie)),count(g,*s3c.compute(g,900,'NY17',tie)))
