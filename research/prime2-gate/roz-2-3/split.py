import os,json,sys,numpy as np,pandas as pd
import run as K
L,RB,CUT=K.L,K.RB,K.CUT
def ready(B,F):
    h=K.bars(B,3600);c=h.c.values;pc=np.r_[np.nan,c[:-1]];a=L.rma(np.where(np.isnan(pc),h.h-h.l,np.maximum(h.h-h.l,np.maximum(abs(h.h-pc),abs(h.l-pc)))),14)
    d=L.bbdir(F['H4'].c.values);k=np.searchsorted(F['H4'].tc.values,h.tc.values,side='right')-1;D=np.where(k>=0,d[np.clip(k,0,None)],0)
    top=h.h.rolling(20).max().shift().values;bot=h.l.rolling(20).min().shift().values;e=h.c.ewm(span=20,adjust=False).mean().values;s=0;S=np.zeros(len(h),int)
    for i in range(len(h)):
        if s and (D[i]!=s or (c[i]-e[i])*s<0):s=0
        if s==0 and D[i]>0 and c[i]>top[i]:s=1
        if s==0 and D[i]<0 and c[i]<bot[i]:s=-1
        S[i]=s
    m=K.bars(B,900);e15=m.c.ewm(span=20,adjust=False).mean().values;q=np.searchsorted(h.tc.values,m.tc.values,side='right')-1
    st_=np.where(q>=0,S[np.clip(q,0,None)],0);go=np.where((m.c.values-e15)*st_>0,st_,0);at=np.where(q>=0,a[np.clip(q,0,None)],np.nan)
    return m.tc.values,go,at,np.searchsorted(B.t,m.tc.values)
def sim(B,rd,ex,spr,cool,rnd=None,t0=None,t1=None):
    tc,go,at,ix=rd;free=-1;out=[];n=len(B.t)
    for i in np.where(go!=0)[0]:
        if tc[i]<free or ix[i]>=n or np.isnan(at[i]) or (t0 and tc[i]<t0) or (t1 and tc[i]>=t1):continue
        j=ix[i]
        if B.t[j]-tc[i]>900:continue
        dr=go[i] if rnd is None else (1 if rnd.random()<.5 else -1);tp,sl=(ex[1],ex[2]) if ex[0]=='$' else (ex[1]*at[i],ex[2]*at[i])
        p=B.o[j]+(spr if dr>0 else 0);T=p+dr*tp;S=p-dr*sl;k=j;W=240
        while True:
            e=min(n,k+W);hh=B.h[k:e]+(0 if dr>0 else spr);ll=B.l[k:e]+(0 if dr>0 else spr);hs=ll<=S if dr>0 else hh>=S;ht=hh>=T if dr>0 else ll<=T
            if hs.any() or ht.any() or e>=n:break
            k=e;W*=4
        js=int(np.argmax(hs)) if hs.any() else 10**9;jt=int(np.argmax(ht)) if ht.any() else 10**9
        if js==jt==10**9:break
        if js<=jt:ob=B.o[k+js]+(0 if dr>0 else spr);x=ob if (k+js>j and (ob-S)*dr<0) else S;r=(x-p)*dr;q=k+js
        else:r=tp;q=k+jt
        free=B.t[q]+B.step+cool*60;out.append((B.t[j],r,sl,js==jt))
    return np.array(out,float).reshape(-1,4)
if __name__=='__main__':
    res=[]
    for inst,mult,spr,days in(('GOLD',1.,.25,5),('BTC',.01,18.,7)):
        B,F,sm,*_=RB.ctx(inst);rd=ready(B,F);d1=(CUT-B.t[0])/604800*days;d2=(B.t[-1]-CUT)/604800*days;print(inst,'chaal chalu %.0f%% samay'%(100*np.mean(rd[1]!=0)),flush=True)
        for ex in(('$',2,2),('$',3,3),('$',5,5),('$',3,6),('$',3,9),('A',1,1),('A',.5,1)):
            for cool in(30,60,120):
                e=ex if ex[0]=='A' else ('$',ex[1]/mult,ex[2]/mult);tr=K.st(sim(B,rd,e,spr,cool,t1=CUT),mult,d1);te=K.st(sim(B,rd,e,spr,cool,t0=CUT),mult,d2);db=K.st(sim(B,rd,e,2*spr,cool,t0=CUT),mult,d2)
                z=[K.st(sim(B,rd,e,spr,cool,np.random.default_rng(q),CUT),mult,d2)['R'] for q in range(40)];bt=100*np.mean(np.array(z)<te['R'])
                ok=tr['usd']>0 and te['usd']>0 and db['usd']>0 and bt>=95 and te['pd']>=1;nm=f"{inst} "+(f'${ex[1]}/${ex[2]}' if ex[0]=='$' else f'{ex[1]}/{ex[2]} ATR')+f' ruko {cool}m'
                res.append(dict(nm=nm,tr=tr,te=te,dbl=db['usd'],rnd=bt,ok=bool(ok)))
                print(f"{nm:26s} seekh {tr['pd']:4.1f}/din {tr['w']:4.1f}% {tr['R']:+.3f}R ${tr['usd']:+6.0f} | pariksha {te['pd']:4.1f}/din {te['w']:4.1f}% {te['R']:+.3f}R ${te['usd']:+6.0f} DD {te['dd']:5.0f} | 2x ${db['usd']:+6.0f} | random se aage {bt:3.0f}% (random {np.mean(z):+.3f}R) amb {te['amb']:.0f}% {'PASS' if ok else ''}",flush=True)
    json.dump(res,open(os.path.join(K.H,'split-results.json'),'w'),default=float)
