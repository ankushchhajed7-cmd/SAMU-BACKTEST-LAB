import os,sys,numpy as np,pandas as pd
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(H,'..','roz-2-3'));sys.argv=['x']
import run as K
B,F,sm,*_=K.RB.ctx('GOLD');S=.25;n=len(B.t);E=K.signals(B,F,3600,'BREAK',S)
f4=F['H4'];D=K.L.bbdir(f4.c.values);i4=np.searchsorted(B.t,f4.tc.values);x=K.bars(B,3600);e=x.c.ewm(span=50,adjust=False).mean().values;s1=np.where(x.c.values>e,1,-1);i1=np.searchsorted(B.t,x.tc.values)
def ulta(ix,sg,dr):   # har minute ke liye nahi, sirf palatne ke minute
    return ix[(sg==-dr)&(ix<n)]
U={('B',d):ulta(i4,D,d) for d in(1,-1)};U.update({('C',d):ulta(i1,s1,d) for d in(1,-1)})
for m in 'ABC':
    busy=-1;T=[]
    for j,dr,p,a in E:
        if j<=busy:continue
        q=n;t=p+dr*20;k=j;W=2000
        while k<n:
            z=min(n,k+W);h=B.h[k:z]>=t if dr>0 else B.l[k:z]+S<=t
            if h.any():q=k+int(np.argmax(h));break
            k=z;W*=4
        r=20.;w='TP'
        if m!='A':
            u=U[(m,dr)];c=np.searchsorted(u,j+1);xi=u[c] if c<len(u) else n
            if xi<=q and xi<n:q=xi;r=(B.o[xi]+(0 if dr>0 else S)-p)*dr;w='EXIT'
        if q>=n:
            r=(B.c[-1]+(0 if dr>0 else S)-p)*dr;w='KHULA';q=n-1
        seg=B.l[j:q+1]-p if dr>0 else p-(B.h[j:q+1]+S);T.append((B.t[j],dr,r,w,seg.min(),(B.t[q]-B.t[j])/86400));busy=q
    d=pd.DataFrame(T,columns='t dr r w mae din'.split());y=pd.to_datetime(d.t,unit='s').dt.year;cu=d.r.cumsum();dd=(cu.cummax().clip(lower=0)-cu).max();a1,a2=d[d.t<K.CUT],d[d.t>=K.CUT]
    print(f"{m}: {len(d)} trade | TP {sum(d.w=='TP')} EXIT {sum(d.w=='EXIT')} (EXIT ausat ${d.r[d.w=='EXIT'].mean():.0f}, sabse bura ${d.r.min():.0f}) KHULA {sum(d.w=='KHULA')} | jeet {100*(d.r>0).mean():.1f}% | 2021-Jul24 {len(a1)} ${a1.r.sum():+.0f} {100*(a1.r>0).mean():.0f}% | baad {len(a2)} ${a2.r.sum():+.0f} {100*(a2.r>0).mean():.0f}% | DD ${dd:.0f} | ek trade ka sabse bada khula ghaata ${d.mae.min():.0f} | sabse lamba {d.din.max():.0f} din | saal {d.r.groupby(y).sum().round().astype(int).to_dict()}")
    if m=='A':
        for z in d.sort_values('din').tail(4).itertuples():print('   ',pd.Timestamp(z.t,unit='s').date(),'BUY' if z.dr>0 else 'SELL',z.w,f'{z.din:.0f} din, khula ghaata ${z.mae:.0f}')
