# 7 MT4 indicator ke idea, Lab ke setup-12 data + frames par. Niyam nateeja dekhne se PEHLE tay. Repo me kuch nahi likhta.
import sys, json, math, importlib.util, numpy as np, pandas as pd
import os; HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'..','setup-12','bt.py')
sp=importlib.util.spec_from_file_location('bt',R); bt=importlib.util.module_from_spec(sp); sp.loader.exec_module(bt)
COST={'OIL':(0.014,0.03),'GOLD':(0.25,0.40),'BTC':(18.0,30.0)}
LOCK_OIL=1790812800  # 1 Oct 2026 UTC: GRID 30 LOCK
HOLD={'M15':86400,'H1':72*3600}; SEC={'M15':900,'H1':3600}

def sma(x,n): return pd.Series(x).rolling(n).mean().values
def lwma(x,n):
    w=np.arange(1,n+1); return pd.Series(x).rolling(n).apply(lambda a:(a*w).sum()/w.sum(),raw=True).values

# ---- 1 AFStar: EMA3/8 cross + %R(5/4) palta. arrow bar k; known = kab sach me pata chala
def afstar(f):
    h,l,c=f.h.values,f.l.values,f.c.values;n=len(c)
    e3=bt.ema(f.c,3).values;e8=bt.ema(f.c,8).values
    rng=pd.Series(h-l).rolling(10).mean().values
    def wpr(p):
        hh=pd.Series(h).rolling(p).max().values;ll=pd.Series(l).rolling(p).min().values
        return 100-np.where(hh>ll,(hh-c)/(hh-ll+1e-300)*100,0)
    v5=wpr(5);v4=wpr(4)
    big=np.zeros(n,bool);d3=np.abs(c-np.concatenate([[np.nan]*3,c[:-3]]))
    for k in range(6):
        s=np.concatenate([[np.nan]*k,d3[:n-k]]) if k else d3
        big|=(s>=rng*4.6)
    v=np.where(big,v4,v5)
    s2=np.zeros(n,bool);b2=np.zeros(n,bool);last=0
    for i in range(n):
        if v[i]<32:
            if last==1:s2[i]=True
            last=-1
        elif v[i]>68:
            if last==-1:b2[i]=True
            last=1
    dn=np.zeros(n,bool);up=np.zeros(n,bool)
    dn[1:]=(e3[:-1]>e8[:-1])&(e3[1:]<e8[1:]);up[1:]=(e3[:-1]<e8[:-1])&(e3[1:]>e8[1:])
    out=[]
    for k in range(30,n-1):
        for dr,x,w in((1,up,b2),(-1,dn,s2)):
            late=x[k+1] and (w[k] or w[k-1]); now=x[k] and w[k]
            if late or now: out.append((k,(k if now else k+1),dr))
    return out

def pivots_sig(f,depth=15):   # har band candle par A,B,C (live jaisa, aage ka data nahi)
    h,l=f.h.values,f.l.values;n=len(h)
    hh=pd.Series(h).rolling(depth).max().values;ll=pd.Series(l).rolling(depth).min().values
    P=[];out=[None]*n   # P=(type,price,idx)
    for i in range(depth,n):
        for ty,ok,px in((1,h[i]>=hh[i],h[i]),(-1,l[i]<=ll[i],l[i])):
            if not ok: continue
            if P and P[-1][0]==ty:
                if (px-P[-1][1])*ty>0: P[-1]=(ty,px,i)
            else: P.append((ty,px,i))
        if len(P)>=3: out[i]=(P[-3],P[-2],P[-1])
        if len(P)>10: P=P[-5:]
    return out

def bbstop(f):
    c=f.c.values;m=sma(c,20);sd=pd.Series(c).rolling(20).std(ddof=0).values;U=m+2*sd;L=m-2*sd
    n=len(c);tr=0;line=np.full(n,np.nan);fl=np.zeros(n,int);u=U.copy();d=L.copy()
    for i in range(21,n):
        t=tr
        if c[i]>u[i-1]:t=1
        if c[i]<d[i-1]:t=-1
        if t>0 and d[i]<d[i-1]:d[i]=d[i-1]
        if t<0 and u[i]>u[i-1]:u[i]=u[i-1]
        if t!=tr and tr!=0: fl[i]=t
        tr=t; line[i]=d[i] if t>0 else u[i]
    return fl,line

def bestind(f):
    o,h,l,c,t=[f[x].values for x in'ohlct'];n=len(c)
    HH={k:pd.Series(h).rolling(k).max().shift(1).values for k in list(range(5,31))}
    LL={k:pd.Series(l).rolling(k).min().shift(1).values for k in list(range(5,31))}
    st=0;cb=cs=0.0;tb=ts=0;out=[];gi=None;gp=0.0;gh=gl=0.0;win=loss=drop=0
    bull=c>o;bear=c<o
    for i in range(40,n):
        for k in range(5,31):
            a=i-k-1;hk=HH[k][i];lk=LL[k][i];h10=HH[10][i];l10=LL[10][i]
            fb=(lk<=l10 or l[i]<=h10); fs=(hk>=h10 or h[i]>=h10)
            B16=bull[i] and c[i]>hk and o[i]<c[a] and c[i]>h[a]; S7=bear[i] and c[i]<lk and o[i]>c[a] and c[i]<l[a]
            B17=bull[i] and c[i]>hk and bear[a]; S13=bear[i] and c[i]<lk and bull[a]
            sg=0
            if (B16) and (st!=0 or cb>c[i]) and fb: sg=1
            elif S7 and (st!=1 or cs<c[i]) and fs: sg=-1
            elif B17 and (st!=0 or cb>c[i]) and fb: sg=1
            elif S13 and (st!=1 or cs<c[i]) and fs: sg=-1
            if not sg: continue
            same=(sg==1 and st==0 and cb>c[i]) or (sg==-1 and st==1 and cs<c[i])
            tk=t[i-k]
            if (sg==1 and tk<=tb) or (sg==-1 and tk<=ts): break
            if gi is not None:
                if same: drop+=1
                elif st==0: 
                    if gh>h[gi]:win+=1
                    else:loss+=1
                else:
                    if gl<l[gi]:win+=1
                    else:loss+=1
            gi=i;gp=c[i];box=(LL[k][i],HH[k][i])
            if sg==1:tb=tk;cb=c[i];st=0
            else:ts=tk;cs=c[i];st=1
            gh=gl=0.0;out.append((i,sg,box));break
        gh=h[i] if gh==0 else max(gh,h[i]); gl=l[i] if gl==0 else min(gl,l[i])
    return out,(win,loss,drop)

def ribbon(f):
    M=np.array([sma(f.c.values,k) for k in range(10,101,10)]);d=np.diff(M,axis=0)
    return np.where((d<0).all(0),1,np.where((d>0).all(0),-1,0))

# ---- simulator (Lab jaisa: ek waqt 1 trade, din me 2, ek candle me dono = SL)
class Sim:
    def __init__(s,B,inst):
        s.B=B;s.P=bt.INST[inst];s.btc=inst=='BTC'
        d0=B.t[0]//86400;r=[(x*86400+79200) for x in range(int(d0),int(B.t[-1]//86400)+2)]
        wd=[pd.Timestamp(x,unit='s').weekday() for x in r];s.rt=np.array(r);s.rc=np.concatenate([[0],np.cumsum([3 if w==4 else 0 if w>=5 else 1 for w in wd])])
    def nights(s,a,b): return s.rc[np.searchsorted(s.rt,b,side='right')]-s.rc[np.searchsorted(s.rt,a,side='right')]
    def one(s,i0,dr,ep,d,rr,tmax,spr,lim):
        B=s.B;im=min(max(np.searchsorted(B.t,tmax,side='right')-1,i0),i0+20000)
        sl=ep-dr*d;tp=ep+dr*rr*d;H=B.h[i0:im+1];L=B.l[i0:im+1]
        if dr==1:hs=L<=sl;ht=H>=tp
        else:hs=H+spr>=sl;ht=L+spr<=tp
        if lim and len(ht): ht=ht.copy();ht[0]=False
        js=int(np.argmax(hs)) if hs.any() else 10**9;jt=int(np.argmax(ht)) if ht.any() else 10**9
        if js==jt==10**9:j=im-i0;ex=B.c[im]+(spr if dr==-1 else 0)
        elif js<=jt:
            j=js;ob=B.o[i0+j]+(spr if dr==-1 else 0);ex=ob if j>0 and (ob-sl)*dr<0 else sl
        else:j=jt;ex=tp
        tx=int(B.t[i0+j]+B.step);pnl=(ex-ep)*dr
        if dr==-1 and s.P['swapS']:pnl-=s.P['swapS']*s.nights(B.t[i0],tx)
        return pnl/d,tx
    def fills(s,sg,spr): return [bt.fill(s.B,x,spr) for x in sg]
    def run(s,sg,fl,spr,rnd=None):
        busy=-1;pd_={};used=set();tr=[];sh=0 if s.btc else 7200
        for x,f in zip(sg,fl):
            if f is None or x['t']<busy or x.get('key') in used: continue
            i0,ep=f
            if s.B.t[i0]<busy: continue
            day=(s.B.t[i0]+sh)//86400
            if pd_.get(day,0)>=2: continue
            dr=x['dir']
            if rnd is not None: dr=1 if rnd.random()<.5 else -1;ep=s.B.o[i0]+(spr if dr==1 else 0)
            r,tx=s.one(i0,dr,ep,x['d'],x['rr'],x['tmax'],spr,x['k']=='lim')
            pd_[day]=pd_.get(day,0)+1;busy=tx;tr.append((int(s.B.t[i0]),dr,r))
            if x.get('key') is not None: used.add(x['key'])
        return tr

def build(f,tf,spr):
    S={};a=f.atr.values;tc=f.tc.values;c=f.c.values;n=len(c);hold=HOLD[tf];sec=SEC[tf];rb=ribbon(f)
    def mk(i,dr,d,k='mkt',**kw): return dict(k=k,t=int(tc[i]),dir=dr,d=float(d),tmax=int(tc[i]+hold),rib=int(rb[i]),texp=int(tc[i]+sec),**kw)
    av=afstar(f)
    for rr in(1,2):
        S[f'1 AFStar asli (candle band) 1:{rr}']=[mk(kn,dr,1.5*a[kn],rr=rr) for k,kn,dr in av]
        S[f'1x AFStar NAKLI (teer wali candle par entry) 1:{rr}']=[mk(k,dr,1.5*a[k],rr=rr) for k,kn,dr in av]
    mb=lwma(c,30);h,l=f.h.values,f.l.values;pc=np.concatenate([[c[0]],c[:-1]]);A=sma(np.maximum(h,pc)-np.minimum(l,pc),30);ub=mb+2.618*A;lb=mb-2.618*A
    for nm,dd,rr in(('TP beech ki line, SL aadhi doori (2:1)',1.309,2),('TP aadhi, SL aadhi (1:1)',1.309,1),('TP aadhi, SL poori (0.5:1)',2.618,.5)):
        S['2a ATR Bands LIMIT ulta, '+nm]=[mk(i,dr,dd*A[i],'lim',level=lv[i],rr=rr) for i in range(60,n) for dr,lv in((1,lb),(-1,ub)) if (c[i]-lv[i])*dr>0]
    for rr in(1,2): S[f'2b ATR Bands STOP breakout 1:{rr}']=[mk(i,dr,1.5*a[i],'stp',level=lv[i],rr=rr) for i in range(60,n) for dr,lv in((1,ub),(-1,lb)) if (lv[i]-c[i])*dr>spr]
    pv=pivots_sig(f)
    for T,x in(('T1',.618),('T2',1.0),('T3',1.618)):
        o=[]
        for i in range(60,n):
            if not pv[i]: continue
            (_,pa,_),(_,pb,_),(ty,pc_,ic)=pv[i];dr=-ty;ab=(pb-pa)*dr
            if ab<=0: continue
            lv=pc_+dr*(.318*ab+spr);sl=pc_-dr*2*spr;d=(lv-sl)*dr;tp=pc_+dr*x*ab
            if (lv-c[i])*dr<=(spr if dr==1 else 0) or (tp-lv)*dr<=0: continue
            o.append(mk(i,dr,d,'stp',level=lv,rr=(tp-lv)*dr/d,key=(ic,pc_)))
        S[f'3 Auto Targets STOP 0.318, {T}']=o
    fl,ln=bbstop(f);idx=np.where(fl!=0)[0]
    for rr in(1,2):S[f'4 BB-Stop palta 1:{rr}']=[mk(i,int(fl[i]),np.clip((c[i]-ln[i])*fl[i],a[i],3*a[i]),rr=rr) for i in idx]
    o=[]
    for p,i in enumerate(idx):
        x=mk(i,int(fl[i]),np.clip((c[i]-ln[i])*fl[i],a[i],3*a[i]),rr=99.);x['tmax']=int(tc[idx[p+1]]-1) if p+1<len(idx) else int(tc[-1]);o.append(x)
    S['4 BB-Stop palta, agle palte tak hold']=o
    bi,wl=bestind(f)
    for rr in(1,2):S[f'5 Best Indicator box 1:{rr}']=[mk(i,sg,np.clip(c[i]-bx[0] if sg==1 else bx[1]-c[i],a[i],3*a[i]),rr=rr) for i,sg,bx in bi]
    for rr in(1,2):S[f'6 3DMA ribbon line-up 1:{rr}']=[mk(i,int(rb[i]),2*a[i],rr=rr) for i in range(121,n) if rb[i]!=0 and rb[i-1]!=rb[i]]
    for k in list(S):
        if k[0] in'1345' and not k.startswith('1x'): S[k+' + ribbon filter']=[x for x in S[k] if x['rib']==x['dir']]
    return S,wl

def st(tr,rr=None):
    if not tr:return dict(n=0,win=0,avg=0,sum=0,dd=0,pf=0)
    r=np.array([x[2] for x in tr]);e=np.cumsum(r);w=r[r>0].sum();z=-r[r<0].sum()
    aw=r[r>0].mean() if (r>0).any() else 0;al=-r[r<=0].mean() if (r<=0).any() else 0
    return dict(n=len(r),win=round(100*(r>0).mean(),1),be=round(100*al/(aw+al),1) if aw+al else 0,avg=round(r.mean(),3),sum=round(r.sum(),1),dd=round(float((np.maximum.accumulate(np.concatenate([[0],e]))[1:]-e).max()),1),pf=round(w/z,2) if z else None)

def main(inst):
    df,step=bt.load(inst)
    if inst=='OIL': df=df[df.t<LOCK_OIL].reset_index(drop=True)
    P=bt.INST[inst];B=bt.Base(df,step);F=bt.frames(df,step,inst=='BTC');sm=Sim(B,inst);m,s=COST[inst];cut=P['split'];res={}
    print(inst,pd.Timestamp(B.t[0],unit='s'),pd.Timestamp(B.t[-1],unit='s'),len(df),flush=True)
    for tf in('M15','H1'):
        S,wl=build(F[tf],tf,m);res[f'{tf}|WINPCT']=dict(win=wl[0],loss=wl[1],dropped=wl[2])
        print(tf,'Best Indicator screen win%:',round(100*wl[0]/(wl[0]+wl[1]),1),wl,flush=True)
        for nm,sg in S.items():
            sg=[x for x in sg if x['d']>0 and not math.isnan(x['d'])]
            sg.sort(key=lambda x:x['t'])
            fm=sm.fills(sg,m);T=sm.run(sg,fm,m);X=sm.run(sg,sm.fills(sg,s),s)
            sp=lambda t:([x for x in t if x[0]<cut],[x for x in t if x[0]>=cut])
            i,o=sp(T);xi,xo=sp(X);bi=bo=0;ra=[]
            for sd in range(20):
                q=sp(sm.run(sg,fm,m,np.random.default_rng(1000+sd)));z=[np.mean([y[2] for y in w]) if w else 0 for w in q];bi+=st(i)['avg']>z[0];bo+=st(o)['avg']>z[1];ra.append(z)
            a=st(T);I=st(i);O=st(o);XI=st(xi);XO=st(xo)
            ok=I['avg']>0 and O['avg']>0 and XI['avg']>0 and XO['avg']>0
            res[f'{tf}|{nm}']=dict(all=a,IS=I,OOS=O,sIS=XI,sOOS=XO,beat=[int(bi),int(bo)],both=bool(ok))
            print(f"{'**' if ok and bi>=19 and bo>=19 else '+ ' if ok else '  '}{tf:3s} {nm:62s} n={a['n']:5d} win={a['win']:5} be={a.get('be',0):5} avg={a['avg']:+.3f} sum={a['sum']:+7.1f} dd={a['dd']:6.1f} | {I['avg']:+.3f} {O['avg']:+.3f} | stress {XI['avg']:+.3f} {XO['avg']:+.3f} | beat {bi}/{bo}",flush=True)
    json.dump(res,open(os.path.join(HERE,f'results-{inst}.json'),'w'),indent=1,default=float)
if __name__=='__main__': main(sys.argv[1])
