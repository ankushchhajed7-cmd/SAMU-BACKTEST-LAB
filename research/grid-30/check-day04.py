# python3 research/grid-30/check-day04.py  -> results/G016-check.json, results/G013-check.json
# Day 4 ki alag ginti (engine.mjs ka code istemaal nahi). Sirf jaanch: G013 / G016 ke niyam in ankon se nahi badle. LOCK (1 Jul 2026 se) nahi padha jaata.
# G013 ka sawaal: 14 din wali seedhi ka fayda hai ya sirf gold ki tezi? (hamesha BUY se tulna, aur ek hi ghante par faisla)
import gzip, json, os, datetime as dt
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../data/dukascopy/XAUUSD_M1_%d.csv.gz')
ts=lambda y,m:int(dt.datetime(y,m,1,tzinfo=dt.timezone.utc).timestamp()); LOCK=ts(2026,7); SPLIT=ts(2024,1); SP=0.20; SW=0.30
raw=[]; pc=None
for y in range(2021,2027):
    with gzip.open(R%y,'rt') as f:
        next(f)
        for ln in f:
            p=ln.split('\t')
            if len(p)<5: continue
            t=int(p[0])
            if t>=LOCK: break
            o,h,l,c=map(float,p[1:5])
            if h==l and o==c==pc: continue
            raw.append((t,o,h,l,c)); pc=c
bars=[b for i,b in enumerate(raw) if not(i+1<len(raw) and b[2]==b[3] and b[0]%86400<3600 and raw[i+1][0]-b[0]>21600)]
def big(sec,off):
    out=[]; cur=None
    for t,o,h,l,c in bars:
        k=(t+off)//sec
        if k!=cur: out.append([(k+1)*sec-off,o,h,l,c]); cur=k      # [0] = candle band hone ka samay
        else:
            q=out[-1]; q[2]=max(q[2],h); q[3]=min(q[3],l); q[4]=c
    a=[None]*len(out); s=0
    for i,q in enumerate(out):
        tr=q[2]-q[3] if i==0 else max(q[2],out[i-1][4])-min(q[3],out[i-1][4])
        s=s+tr/14 if i<14 else s+(tr-s)/14
        if i>=13: a[i]=s
    return out,a
class Book:
    # pos = [side, entry, sl, t, swap]; SL hi akela intrabar event hai (dono strategy me TP / pending nahi)
    def __init__(s): s.pos=[]; s.cash=0.0; s.peak=s.mdd=0.0; s.ddt=0; s.split=None; s.eqc=0.0; s.lt=None; s.sw=0.0; s.day={}
    def pl(s,p,b): return b-p[1] if p[0]>0 else p[1]-b-SP
    def eq(s,b): return s.cash+sum(s.pl(p,b) for p in s.pos)
    def mark(s,b,t):
        e=s.eq(b)
        if e>s.peak: s.peak=e
        elif s.peak-e>s.mdd: s.mdd=s.peak-e; s.ddt=t
    def swap(s,t):
        if s.pos:
            r=(s.lt-79200)//86400*86400+79200+86400
            while r<=t:
                w=(r//86400+3)%7; n=0 if w>4 else 3 if w==2 else 1; v=SW*n*len(s.pos); [p.__setitem__(4,p[4]+SW*n) for p in s.pos]; s.cash-=v; s.sw-=v; r+=86400
        s.lt=t
    def out(s): return dict(net=round(s.eqc,2),IS=round(s.split,2),OOS=round(s.eqc-s.split,2),dd=round(s.mdd,2),ddAt=str(dt.datetime.fromtimestamp(s.ddt,dt.timezone.utc).date()),swap=round(s.sw,2))
def drive(on_bar,on_stop):
    B=Book()
    for t,o,h,l,c in bars:
        if B.split is None and t>=SPLIT: B.split=B.eqc
        B.swap(t)
        def hit(b):   # is bhaav par jin ka SL laga
            for p in [p for p in B.pos if (b<=p[2]+1e-9 if p[0]>0 else b+SP>=p[2]-1e-9)]: yield p
        for p in list(hit(o)): B.cash+=B.pl(p,o); B.pos.remove(p); on_stop(B,p,t,B.pl(p,o))
        B.mark(o,t); on_bar(B,t,o)
        for x in ((o,l,h,c) if c>=o else (o,h,l,c)):
            hs=sorted(hit(x),key=lambda p:-p[2] if p[0]>0 else p[2])
            for p in hs:
                b=min(o,p[2]) if p[0]>0 else max(o,p[2]-SP)
                B.mark(b,t); v=B.pl(p,b); B.cash+=v; B.pos.remove(p); on_stop(B,p,t,v)
            B.mark(x,t)
        B.eqc=B.day[t//86400]=B.eq(c)
    return B
def g016(w=3,pad=.25,maxd=4,levels=4,cap=2):
    H,A=big(14400,0); st=dict(k=-1,last=-1,wk=None,bad=0,bpl=0.0,n=0,win=0); hi=[]; lo=[]
    week=lambda t:((t+7200)//86400+3)//7
    def flat(t):
        if week(t)!=st['wk']: st['wk']=week(t); st['bad']=0
        st['bad']+=st['bpl']<0; st['n']+=1; st['win']+=st['bpl']>0; st['bpl']=0.0
    def stop(B,p,t,v):
        st['bpl']+=v
        if not B.pos: flat(t)
    def bar(B,t,o):
        while st['k']+1<len(H) and H[st['k']+1][0]<=t: st['k']+=1
        k=st['k']
        if k==st['last'] or k<20: return
        st['last']=k; j=k-w; win=H[j-w:j]; aft=H[j+1:k+1]
        sh=all(q[2]<H[j][2] for q in win) and all(q[2]<=H[j][2] for q in aft); sl_=all(q[3]>H[j][3] for q in win) and all(q[3]>=H[j][3] for q in aft)
        if sh: hi.append(H[j][2])
        if sl_: lo.append(H[j][3])
        if len(hi)<2 or len(lo)<2: return
        s=1 if sl_ and hi[-1]>hi[-2] and lo[-1]>lo[-2] else -1 if sh and hi[-1]<hi[-2] and lo[-1]<lo[-2] else 0
        if not s: return
        a=A[k]; sl=lo[-1]-pad*a if s>0 else hi[-1]+pad*a+SP; dist=o-sl if s>0 else sl-(o+SP)
        if B.pos and B.pos[0][0]!=s:
            for p in B.pos: st['bpl']+=B.pl(p,o)
            B.cash+=sum(B.pl(p,o) for p in B.pos); B.pos.clear(); flat(t)
        if B.pos:
            for p in B.pos: p[2]=max(p[2],sl) if s>0 else min(p[2],sl)
            if len(B.pos)>=levels or sum(B.pl(p,o)-p[4] for p in B.pos)<=0: return
        elif week(t)==st['wk'] and st['bad']>=cap: return
        if not .5*a<=dist<=maxd*a: return
        B.pos.append([s,o+SP if s>0 else o,B.pos[0][2] if B.pos else sl,t,0.0])
    # swap bhi basket ke nateeje me ginna hai
    B0=Book.swap
    def sw(s,t):
        c=s.cash; B0(s,t); st['bpl']+=s.cash-c
    Book.swap=sw
    try: B=drive(bar,stop)
    finally: Book.swap=B0
    e=lambda y,m,d:round(B.day[int(dt.datetime(y,m,d,tzinfo=dt.timezone.utc).timestamp())//86400],2)
    return dict(B.out(),baskets=st['n'],win=st['win'],din_ke_ant_equity={'2026-01-28':e(2026,1,28),'2026-01-30':e(2026,1,30)}) # 4 level wali basket ka khula profit 2 din me wapas
def g013(always=False,hour=None,n1=20,risk=150,maxn=10,life=14,slm=2):
    D,A=big(86400,7200); st=dict(k=-1,done=None,n=0); HR=[7,10,13,16,19]; ns=[round(n1*m) for m in (1,3,6)]
    def stop(B,p,t,v): st['n']+=1
    def shut(B,p,o): B.cash+=B.pl(p,o); B.pos.remove(p); st['n']+=1
    def bar(B,t,o):
        for p in [p for p in B.pos if t-p[3]>=life*86400]: shut(B,p,o)
        dn=t//86400; wd=(dn+3)%7
        if wd>4 or dn==st['done'] or t%86400//3600!=(HR[wd] if hour is None else hour): return
        st['done']=dn
        while st['k']+1<len(D) and D[st['k']+1][0]<=t: st['k']+=1
        k=st['k']
        if k<ns[2]+1: return
        a=A[k]; cap=min(maxn,int(risk/a+.5))
        while len(B.pos)>cap: shut(B,B.pos[0],o)
        v=sum((D[k][4]>D[k-n][4])-(D[k][4]<D[k-n][4]) for n in ns)
        if (v<=0 and not always) or len(B.pos)>=cap: return
        B.pos.append([1,o+SP,o+SP-slm*a,t,0.0])
    B=drive(bar,stop); return dict(B.out(),trades=st['n'],open=len(B.pos))
if __name__=='__main__':
    show=lambda n,r:print(f"{n:34s} net {r['net']:9.2f}  21-23 {r['IS']:9.2f}  24-26 {r['OOS']:9.2f}  DD {r['dd']:8.2f} {r['ddAt']}  {({k:v for k,v in r.items() if k in('baskets','win','trades')})}")
    r=g016(); show('G016',r); json.dump({'G016 (wahi niyam)':r},open(os.path.join(HERE,'results/G016-check.json'),'w'),indent=1)
    out={}
    for n,k in [('G013 (wahi niyam)',{}),('Hamesha BUY, wahi seedhi',dict(always=True)),('Faisla roz 07 UTC',dict(hour=7)),('Faisla roz 13 UTC',dict(hour=13)),('Faisla roz 19 UTC',dict(hour=19))]: out[n]=g013(**k); show(n,out[n])
    json.dump(out,open(os.path.join(HERE,'results/G013-check.json'),'w'),indent=1)
