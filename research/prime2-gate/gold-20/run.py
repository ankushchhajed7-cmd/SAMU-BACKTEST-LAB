import os,sys,numpy as np,pandas as pd
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(H,'..','roz-2-3'));sys.argv=['x']
import run as K
if __name__=='__main__':
    B,F,sm,*_=K.RB.ctx('GOLD');spr=.25;CUT=K.CUT;E=K.signals(B,F,3600,'BREAK',spr);d1=(CUT-B.t[0])/604800*5;d2=(B.t[-1]-CUT)/604800*5
    print('1) TP $20, SL alag')
    for sl in(15,20,30,40,50):
        a=K.sim(B,E,('$',20,sl),spr,False);tr,te=K.st(a[a[:,0]<CUT],1,d1),K.st(a[a[:,0]>=CUT],1,d2);Et=[z for z in E if B.t[z[0]]>=CUT];Es=[z for z in E if B.t[z[0]]<CUT]
        z=[K.st(K.sim(B,Et,('$',20,sl),spr,False,np.random.default_rng(q)),1,d2)['R'] for q in range(40)];zs=[K.st(K.sim(B,Es,('$',20,sl),spr,False,np.random.default_rng(q)),1,d1)['R'] for q in range(40)]
        y=pd.to_datetime(a[:,0],unit='s').year;Y={int(k):round(a[y==k][:,1].sum()) for k in sorted(set(y))}
        print(f" SL ${sl}: chahiye {100*sl/(20+sl):.0f}% | seekh {tr['n']} ({tr['pd']:.2f}/din) {tr['w']:.1f}% ${tr['usd']:+.0f} DD {tr['dd']:.0f} random {np.mean(np.array(zs)<tr['R'])*100:.0f}% | pariksha {te['n']} ({te['pd']:.2f}/din) {te['w']:.1f}% ${te['usd']:+.0f} DD {te['dd']:.0f} random {np.mean(np.array(z)<te['R'])*100:.0f}% | saal {Y}")
    print('2) unke abhi ke niyam, 4H disha saath / ulti');f4=F['H4'];D=K.L.bbdir(f4.c.values)
    for m in('market','limit'):
        x=pd.read_csv(os.path.join(H,'..','..','gold-voice-signal',f'trades-{m}.csv'));x=x[(x.res!='CANCEL')&(x.t<B.t[-1])];k=np.searchsorted(f4.tc.values,x.t.values,side='right')-1;x['d']=np.where(k>=0,D[np.clip(k,0,None)],0)*np.where(x.side=='BUY',1,-1)
        for nm,g in(('sab',x),('saath',x[x.d>0]),('ulti',x[x.d<0])):
            p=g.pnl;print(f"  {m} {nm:5s} n {len(g)} jeet {100*(p>0).mean() if len(g) else 0:.1f}% kul ${p.sum():+.0f} | 2021-Jul24 ${p[g.t<CUT].sum():+.0f} | baad ${p[g.t>=CUT].sum():+.0f}")
    print('3) SL nahi, $50 ulta par agla signal')
    n=len(B.t);fl=np.zeros(n);op=[];tot=[];cnt=np.zeros(n+1)
    for j,dr,p,a in E:
        op=[o for o in op if o[3]>j]
        if op:
            l=op[-1];now=B.o[j]+(0 if l[1]>0 else spr)
            if (l[2]-now)*l[1]<50:continue
        T=p+dr*20;k=j;W=2000;q=n
        while k<n:
            e=min(n,k+W);h=B.h[k:e]>=T if dr>0 else B.l[k:e]+spr<=T
            if h.any():q=k+int(np.argmax(h));break
            k=e;W*=4
        o=(j,dr,p,q);op.append(o);tot.append(o);e=min(q,n);fl[j:e]+=(B.c[j:e]+(0 if dr>0 else spr)-p)*dr;cnt[j]+=1;cnt[e]-=1
    done=[o for o in tot if o[3]<n];left=[o for o in tot if o[3]>=n];real=np.zeros(n)
    for o in done:real[o[3]]+=20
    hold=np.array([(B.t[o[3]]-B.t[o[0]])/86400 for o in done])
    print(f"  entry {len(tot)} | $20 par band {len(done)} = ${20*len(done)} | khule {len(left)} ghaata ${fl[-1]:.0f} | kul ${20*len(done)+fl[-1]:.0f} | ek saath max {int(np.cumsum(cnt).max())} | sabse bada khula ghaata ${fl.min():.0f} | hold median {np.median(hold):.1f} din, 90% {np.percentile(hold,90):.0f} din, max {hold.max():.0f} din")
    dt=pd.to_datetime(B.t,unit='s');print('  saal-wise sabse bada khula ghaata',{int(y):round(fl[dt.year==y].min()) for y in sorted(set(dt.year))})
    print('  saal-wise entry',pd.Series([pd.Timestamp(B.t[o[0]],unit='s').year for o in tot]).value_counts().sort_index().to_dict(),'| khule:',[(str(pd.Timestamp(B.t[o[0]],unit='s').date()),'BUY' if o[1]>0 else 'SELL',round(o[2])) for o in left][:12])
