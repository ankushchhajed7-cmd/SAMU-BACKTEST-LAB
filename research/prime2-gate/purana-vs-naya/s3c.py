# SAMU 3 Color Scalper v1.05 (default inputs) ka Python roop, Pine file se line-dar-line. compute() -> har candle ka st, signal, entry, sl, tp
import numpy as np, pandas as pd
def rma(x,n):
    o=np.full(len(x),np.nan);v=np.where(~np.isnan(x))[0]
    if len(v)<n:return o
    s=v[0];o[s+n-1]=x[s:s+n].mean()
    for i in range(s+n,len(x)):o[i]=(o[i-1]*(n-1)+x[i])/n
    return o
def ema(x,n):
    o=np.full(len(x),np.nan);a=2/(n+1);o[n-1]=x[:n].mean()
    for i in range(n,len(x)):o[i]=a*x[i]+(1-a)*o[i-1]
    return o
def linreg(x,n,off=0):
    k=np.arange(n);kb=k.mean();d=((k-kb)**2).sum();w=(k-kb)/d;val=1/n+w*(n-1-off-kb)   # newest = k n-1
    o=np.full(len(x),np.nan);c=np.convolve(np.nan_to_num(x,nan=0.0),val[::-1],'valid');o[n-1:]=c
    bad=pd.Series(np.isnan(x)).rolling(n).sum().values;o[~(bad==0)]=np.nan;return o
def piv(h,n,sg,tie):
    o=np.full(len(h),np.nan);x=h*sg
    for i in range(2*n,len(h)):
        c=x[i-n];L=x[i-2*n:i-n];R=x[i-n+1:i+1]
        if (c>=L).all() and (c>R).all() if tie==0 else (c>L).all() and (c>=R).all() if tie==1 else (c>L).all() and (c>R).all():o[i]=h[i-n]
    return o
def days(t,sess):
    u=pd.to_datetime(t,unit='s',utc=True)
    if sess=='NY17':u=u.tz_convert('America/New_York').tz_localize(None)+pd.Timedelta(hours=7)
    else:u=u.tz_localize(None)
    d=u.normalize();return d
def zone(f,key,n):
    g=f.groupby(key,sort=True);D=pd.DataFrame(dict(o=g.o.first(),h=g.h.max(),l=g.l.min(),c=g.c.last()))
    pc=D.c.shift();tr=np.where(pc.isna(),D.h-D.l,np.maximum(D.h-D.l,np.maximum((D.h-pc).abs(),(D.l-pc).abs())));D['a']=pd.Series(rma(tr,n),index=D.index).shift()
    return D.o.reindex(key).values,D.a.reindex(key).values
def compute(f,tfsec,sess,tie=0):
    o,h,l,c,v=[f[k].values.astype(float) for k in 'ohlcv'];t=f.t.values;n=len(c);pc=np.r_[np.nan,c[:-1]]
    ch=c-pc;up=rma(np.where(np.isnan(ch),np.nan,np.maximum(ch,0)),9);dn=rma(np.where(np.isnan(ch),np.nan,np.maximum(-ch,0)),9)
    with np.errstate(all='ignore'):rsi=np.where(dn==0,100,np.where(up==0,0,100-100/(1+up/dn)));rsi[np.isnan(up)]=np.nan
    fx=sx=np.nan;fp=sp=1.;kb=np.zeros(n,int)
    aU=pd.Series(c).rolling(9).max().values;aL=pd.Series(c).rolling(9).min().values;pU=np.r_[np.nan,aU[:-1]];pL=np.r_[np.nan,aL[:-1]]
    ad=np.where(aU>pU,aU-aL,np.where(aL<pL,-(aU-aL),ch));nu=rma(ad,9);de=rma(np.abs(ad),9)
    with np.errstate(all='ignore'):ar=np.where(np.isnan(de)|(de==0),50.,nu/de*50+50)
    aatr=rma(np.abs(ar-np.r_[np.nan,ar[:-1]]),10);est=np.nan;cov=1.;stl=np.nan;stu=True;ab=np.zeros(n,int)
    ph=piv(h,3,1,tie);pl=piv(l,3,-1,tie);SH=SL=np.nan;sd=0;S=np.zeros(n,int);LH=np.full(n,np.nan);LL=np.full(n,np.nan)
    for i in range(n):
        r=rsi[i];k=fp/(fp+.01);b=r if np.isnan(fx) else fx;fx=b+k*(r-b);fp=(1-k)*fp+.001
        k=sp/(sp+.01*(21/5));b=r if np.isnan(sx) else sx;sx=b+k*(r-b);sp=(1-k)*sp+.001
        kb[i]=1 if fx>sx else -1 if fx<sx else 0
        cp=cov+.01;g=cp/(cp+.1);est=ar[i] if np.isnan(est) else est+g*(ar[i]-est);cov=(1-g)*cp
        U=ar[i]+1.5*aatr[i];Dn=ar[i]-1.5*aatr[i];p=stl
        stu=True if np.isnan(p) else True if ar[i]>p else False if ar[i]<p else stu
        stl=U if np.isnan(p) else max(Dn,p) if stu else min(U,p)
        m=est if np.isnan(stl) else (est+stl)/2;ab[i]=1 if ar[i]>m else -1 if ar[i]<m else 0
        if not np.isnan(ph[i]):SH=ph[i]
        if not np.isnan(pl[i]):SL=pl[i]
        sd=1 if c[i]>SH else -1 if c[i]<SL else sd;S[i]=sd;LH[i]=SH;LL[i]=SL
    if tfsec>=900:e=ema(c,21);hu=c>e;hd=c<e
    else:
        b15=t//900;G=f.groupby(b15);cc=G.c.last();E=pd.Series(ema(cc.values,21),index=cc.index);hc=cc.shift().reindex(b15).values;he=E.shift().reindex(b15).values;hu=hc>he;hd=hc<he
    uv=pd.Series(np.where(c>o,v,0.)).rolling(10).sum().values;dv=pd.Series(np.where(c<o,v,0.)).rolling(10).sum().values;tv=uv+dv
    with np.errstate(all='ignore'):bp=np.where(tv>0,uv/tv*100,50.)
    vb=~(tv>0)|(bp>=50);vs=~(tv>0)|(100-bp>=50)
    tr=np.where(np.isnan(pc),h-l,np.maximum(h-l,np.maximum(np.abs(h-pc),np.abs(l-pc))));a=rma(tr,14);ap=100*a/c;av=pd.Series(ap).rolling(50).mean().shift().values;rv=ap/av
    ok=np.isnan(rv)|((rv>=.6)&(rv<=2.5))
    um=h-np.r_[np.nan,h[:-1]];dm=np.r_[np.nan,l[:-1]]-l;pd_=np.where(np.isnan(um),np.nan,np.where((um>dm)&(um>0),um,0.));md=np.where(np.isnan(dm),np.nan,np.where((dm>um)&(dm>0),dm,0.))
    tr2=np.where(np.isnan(pc),np.nan,tr);tt=rma(tr2,10);P=100*rma(pd_,10)/tt;M=100*rma(md,10)/tt;s=P+M;adx=100*rma(np.where(np.isnan(P),np.nan,np.abs(P-M)/np.where(s==0,1,s)),10)
    path=pd.Series(np.abs(ch)).rolling(14).sum().values;c14=np.r_[np.full(14,np.nan),c[:-14]]
    with np.errstate(all='ignore'):er=np.where(path>0,np.abs(c-c14)/path,0.)
    sl=(linreg(c,14,0)-linreg(c,14,1))/a
    key=days(t,sess);wk=key-pd.to_timedelta(key.dayofweek,unit='D');dO,dA=zone(f,key,20);wO,wA=zone(f,wk,5);ds=.69*dA;ws=.68*wA
    tch=lambda lv,hf:(c>=lv-hf)&(c<=lv+hf);sup=tch(dO+ds,ds/8)|tch(wO+ws,ws/8);dem=tch(dO-ds,ds/8)|tch(wO-ws,ws/8)
    l1=linreg(c,50);l2=linreg(l1,50);ln=2*l1-l2
    bv=(kb>0).astype(int)+(ab>0)+(S>0);sv=(kb<0).astype(int)+(ab<0)+(S<0)
    EB=(bv>=2)&(S>=0)&hu&vb&ok&(adx>=15)&(er>=.2)&(sl>=0)&(c>ln)&~sup;ES=(sv>=2)&(S<=0)&hd&vs&ok&(adx>=15)&(er>=.2)&(sl<=0)&(c<ln)&~dem
    st=0;yb=100;tL=tS=np.nan;ST=np.zeros(n,int);sig=np.zeros(n,int);R=np.full(n,np.nan)
    for i in range(n):
        ns=(1 if c[i]>=tL else 0) if st==1 else (-1 if c[i]<=tS else 0) if st==-1 else 1 if yb>=3 and EB[i] else -1 if yb>=3 and ES[i] else 0
        tL=(max(tL,c[i]-2.5*a[i]) if st==1 else c[i]-2.5*a[i]) if ns==1 else np.nan
        tS=(min(tS,c[i]+2.5*a[i]) if st==-1 else c[i]+2.5*a[i]) if ns==-1 else np.nan
        yb=(yb+1 if st==0 else 1) if ns==0 else 0
        if ns!=0 and ns!=st:
            sig[i]=ns;rr=(c[i]-(LL[i]-.25*a[i]) if ns>0 else LH[i]+.25*a[i]-c[i]);rr=1.5*a[i] if np.isnan(rr) else rr;R[i]=min(max(rr,.5*a[i]),1.5*a[i])
        st=ns;ST[i]=ns
    return ST,sig,R
