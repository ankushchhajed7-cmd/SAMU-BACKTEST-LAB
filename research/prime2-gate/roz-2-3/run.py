import sys,os,json,numpy as np,pandas as pd
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(H,'..','..','indicator-7'));A=sys.argv[1:];sys.argv=['x']
import levels as L,rob as RB
CUT=pd.Timestamp('2024-07-15').timestamp()
def bars(B,tf):
    g=pd.DataFrame(dict(t=B.t,o=B.o,h=B.h,l=B.l,c=B.c));q=g.groupby(g.t//tf*tf);x=pd.DataFrame(dict(o=q.o.first(),h=q.h.max(),l=q.l.min(),c=q.c.last())).reset_index();x['tc']=x.t+tf;return x
def signals(B,F,tf,kind,spr):
    x=bars(B,tf);o,h,l,c=[x[k].values for k in 'ohlc'];pc=np.r_[np.nan,c[:-1]];a=L.rma(np.where(np.isnan(pc),h-l,np.maximum(h-l,np.maximum(abs(h-pc),abs(l-pc)))),14)
    d=L.bbdir(F['H4'].c.values);k=np.searchsorted(F['H4'].tc.values,x.tc.values,side='right')-1;D=np.where(k>=0,d[np.clip(k,0,None)],0)
    if kind=='BREAK':lv=np.where(D>0,pd.Series(h).rolling(20).max().values,pd.Series(l).rolling(20).min().values);ok=D!=0
    else:e=pd.Series(c).ewm(span=20,adjust=False).mean().values;lv=e;ok=(D!=0)&((c-e)*D>0)
    i0=np.searchsorted(B.t,x.tc.values);i1=np.searchsorted(B.t,x.tc.values+tf);ok&=~np.isnan(a)&~np.isnan(lv)
    E=[]  # (i fill, dir, fill bhaav, atr, kind)
    for i in np.where(ok)[0]:
        if i<120 or i1[i]<=i0[i]:continue
        s=slice(i0[i],i1[i]);dr=D[i]
        # BUY STOP / LIMIT ask par, SELL bid par. lv bid-chart ka level
        if kind=='BREAK':z=B.h[s]>=lv[i] if dr>0 else B.l[s]<=lv[i]
        else:z=B.l[s]+spr<=lv[i] if dr>0 else B.h[s]>=lv[i]
        if not z.any():continue
        j=i0[i]+int(np.argmax(z));op=B.o[j]
        if kind=='BREAK':p=max(lv[i],op)+spr if dr>0 else min(lv[i],op)
        else:p=min(lv[i],op+spr) if dr>0 else max(lv[i],op)
        E.append((j,dr,p,a[i]))
    return E
def sim(B,E,ex,spr,lim,rnd=None):
    busy=-1;out=[];n=len(B.t)
    for j,dr,p,a in E:
        if j<=busy:continue
        tp,sl=(ex[1],ex[2]) if ex[0]=='$' else (ex[1]*a,ex[1]*a)
        if rnd is not None and rnd.random()<.5:
            dr=-dr;p=p-spr if dr<0 else p+spr
        T=p+dr*tp;S=p-dr*sl;k=j;W=240
        while True:
            e=min(n,k+W);hh=B.h[k:e]+(0 if dr>0 else spr);ll=B.l[k:e]+(0 if dr>0 else spr)
            hs=ll<=S if dr>0 else hh>=S;ht=hh>=T if dr>0 else ll<=T
            if lim and k==j:ht=ht.copy();ht[0]=False
            if hs.any() or ht.any() or e>=n:break
            k=e;W*=4
        js=int(np.argmax(hs)) if hs.any() else 10**9;jt=int(np.argmax(ht)) if ht.any() else 10**9
        if js==jt==10**9:break
        if js<=jt:
            ob=B.o[k+js]+(0 if dr>0 else spr);x=ob if (k+js>j and (ob-S)*dr<0) else S;r=(x-p)*dr;q=k+js
        else:r=tp;q=k+jt
        busy=q;out.append((B.t[j],r,sl,js==jt))
    return np.array(out,float).reshape(-1,4)
def st(a,mult,d):
    if len(a)<30:return dict(n=len(a),pd=0,w=0,R=-9,usd=0,dd=0,amb=0)
    u=a[:,1]*mult;q=np.cumsum(u);return dict(n=len(a),pd=len(a)/d,w=100*(u>0).mean(),R=(a[:,1]/a[:,2]).mean(),usd=u.sum(),dd=(np.maximum.accumulate(np.r_[0,q])[1:]-q).max(),amb=100*a[:,3].mean())
if __name__=='__main__':
    EX=[('$',2,2),('$',3,3),('$',5,5),('$',3,6),('A',1),('A',2),('A',3)];res=[]
    for inst,mult,spr,days in(('GOLD',1.,.25,5),('BTC',.01,18.,7)):
        B,F,sm,*_=RB.ctx(inst);d1=(CUT-B.t[0])/604800*days;d2=(B.t[-1]-CUT)/604800*days
        for kind in('BREAK','PULL'):
            for tf in(900,1800,3600):
                E=signals(B,F,tf,kind,spr);E2=signals(B,F,tf,kind,2*spr)
                for ex in EX:
                    e=ex if ex[0]=='A' else ('$',ex[1]/mult,ex[2]/mult);a=sim(B,E,e,spr,kind=='PULL');tr,te=st(a[a[:,0]<CUT],mult,d1),st(a[a[:,0]>=CUT],mult,d2)
                    b=sim(B,E2,e,2*spr,kind=='PULL');dbl=st(b[b[:,0]>=CUT],mult,d2)
                    Et=[z for z in E if B.t[z[0]]>=CUT];z=[st(sim(B,Et,e,spr,kind=='PULL',np.random.default_rng(q)),mult,d2)['R'] for q in range(40)] if tr['usd']>0 or te['usd']>0 else [0]
                    bt=100*np.mean(np.array(z)<te['R']);nm=f"{inst} {kind} {tf//60}m "+('/'.join(f'${v}' for v in ex[1:]) if ex[0]=='$' else f'{ex[1]}ATR')
                    ok=tr['usd']>0 and te['usd']>0 and dbl['usd']>0 and bt>=95 and te['pd']>=1
                    res.append(dict(nm=nm,tr=tr,te=te,dbl=dbl['usd'],rnd=bt,ok=bool(ok)))
                    print(f"{nm:26s} seekh {tr['pd']:4.1f}/din {tr['w']:4.1f}% {tr['R']:+.3f}R ${tr['usd']:+6.0f} | pariksha {te['pd']:4.1f}/din {te['w']:4.1f}% {te['R']:+.3f}R ${te['usd']:+6.0f} DD {te['dd']:5.0f} | 2x spread ${dbl['usd']:+6.0f} | random se aage {bt:3.0f}% | dono ek candle {te['amb']:.0f}% {'PASS' if ok else ''}",flush=True)
    json.dump(res,open(os.path.join(H,'results.json'),'w'),default=float)
