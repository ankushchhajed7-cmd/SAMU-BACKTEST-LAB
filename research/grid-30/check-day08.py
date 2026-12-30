# python3 research/grid-30/check-day08.py  -> results/G029-check.json, G031-check.json, G032-check.json
# Day 8 ki alag ginti (engine.mjs / ideas ka code istemaal nahi; data aur khaate ka dhaancha check-day05.py / 07.py wala Python, LIMIT order yahan naya). Sirf jaanch: niyam nahi badle. LOCK (1 Jul 2026 se) nahi padha jaata.
# Sawaal: G029 me teesra engine sach me kaam ka hai ya sirf zyada lot ka asar? · G031 me alag-alag nikaas se fayda? · G032 me dhamaake wale din khaas hain ya koi bhi din?
import importlib.util, json, os, sys
from multiprocessing import Pool
HERE=os.path.dirname(os.path.abspath(__file__)); sp=importlib.util.spec_from_file_location('d7',os.path.join(HERE,'check-day07.py')); d7=importlib.util.module_from_spec(sp); sp.loader.exec_module(d7)
d5=d7.d5; Slow=d7.Slow; NYR=d7.NYR; Eng=d5.Eng; SP=d5.SP; E=d5.E; bars=d5.bars; D=d5.D; ATR=d5.ATR; DI=d5.DI; rnd=d5.rnd
def tf(sec):                                     # chhota timeframe: [band hone ka samay, o,h,l,c] + har bar par aakhri BAND candle
    X=[]; cur=None
    for t,o,h,l,c in bars:
        k=t//sec
        if k!=cur: X.append([(k+1)*sec,o,h,l,c]); cur=k
        else: q=X[-1]; q[2]=max(q[2],h); q[3]=min(q[3],l); q[4]=c
    I=[]; k=-1
    for b in bars:
        while k+1<len(X) and X[k+1][0]<=b[0]: k+=1
        I.append(k)
    return X,I
H4,I4=tf(14400); H1,I1=tf(3600)
def wilder(X,n=14):
    r=[None]*len(X); s=0
    for i,q in enumerate(X):
        tr=q[2]-q[3] if i==0 else max(q[2],X[i-1][4])-min(q[3],X[i-1][4]); s=s+tr/n if i<n else s+(tr-s)/n
        if i>=n-1: r[i]=s
    return r
A4=wilder(H4); E50=[]; e=None
for q in D: e=q[4] if e is None else e+(q[4]-e)*2/51; E50.append(e)

class Acc(d7.Acc):                               # d5.Acc + LIMIT order: pend = (side, bid-star, sl) STOP, (side, bid-star, sl, 'L') LIMIT
    def seg(a,x,to,gap):
        while True:
            d=1 if to>x else -1 if to<x else 0; best=None; ev=None
            for m in a.es:
                hit=False
                for p in m.pos:
                    lv=p.sl if p.s>0 else p.sl-SP
                    if (x<=lv+E if p.s>0 else x>=lv-E): best=x; ev=(0,p); hit=True; break
                    if d==-p.s and (lv>=to-E if d<0 else lv<=to+E) and (best is None or (lv>best if d<0 else lv<best)): best=lv; ev=(0,p)
                if hit: break
                for q in m.pend:
                    lv=q[1]; w=q[0] if len(q)==3 else -q[0]
                    if d==w and (lv<=to+E and lv>=x-E if d>0 else lv>=to-E and lv<=x+E) and (best is None or (lv<best if d>0 else lv>best)): best=lv; ev=(1,q,m)
            if ev is None: return
            x=to if gap and not (ev[0]==1 and len(ev[1])>3) else best; a.mark(x)
            if ev[0]==0: a.shut(ev[1],x,'sl'); continue
            m=ev[2]; q=ev[1]; m.pend.remove(q); first=not m.pos; p=(a.buy if q[0]>0 else a.sell)(m,x,q[2])
            z=max(p.sl for p in m.pos) if q[0]>0 else min(p.sl for p in m.pos)
            for r in m.pos: r.sl=z
            if first and hasattr(m,'pehla'): m.pehla(p,x)

class Ret(Eng):                                  # G009 ke signal; lot = $risk / (1 H4 ATR − spread), ya fix. sides: 1 sirf BUY, -1 sirf SELL, 0 dono
    def __init__(m,risk=20,fix=None,sides=0): super().__init__(); m.rk=risk; m.fix=fix; m.sd=sides; m.k=1; m.last=-1; m.side=0; m.a=0; m.best=0; m.tp=0; m.sp={1:0.0,-1:0.0}
    def flat(m,t,why): m.pend.clear()
    def pehla(m,p,x):
        m.best=x
        for i in range(1,5): m.pend.append((1,p.e+m.a*i-SP,p.e+m.a*i-2*m.a) if m.side>0 else (-1,p.e-m.a*i,p.e-m.a*i+2*m.a))
    def bar(m,a,i,t,o):
        k=I4[i]; d=DI[i]
        if k<30 or d<50: return
        if m.pos:
            if (o>m.best if m.side>0 else o<m.best):
                m.best=o; z=o-2*m.a if m.side>0 else o+2*m.a+SP
                for p in m.pos: p.sl=max(p.sl,z) if m.side>0 else min(p.sl,z)
            return
        if k==m.last: return
        m.last=k; tr=1 if D[d][4]>E50[d] else -1
        if m.pend and (t-m.tp>3*86400 or tr!=m.side): m.pend.clear()
        if (t//86400+3)%7>4: return
        hi=max(q[2] for q in H4[k-20:k]); lo=min(q[3] for q in H4[k-20:k]); up=H4[k][4]>hi and tr>0; dn=H4[k][4]<lo and tr<0
        if not up and not dn: return
        lv=hi if up else lo
        if (o<=lv if up else o>=lv): return
        m.pend.clear(); m.side=1 if up else -1; m.a=A4[k]; m.tp=t; m.k=m.fix or min(5,rnd(m.rk/(m.a-SP)))
        if m.k>0 and m.sd in (0,m.side): m.pend.append((m.side,lv,lv+SP-m.a if up else lv+m.a,'L'))
class Slot(Eng):                                 # G031 ka ek khaana. ek=True → sab 2 ATR par (alag nikaas nahi); filt=False → 100 din filter nahi
    def __init__(m,j,ek=False,filt=True,hour=7): super().__init__(); m.j=j; m.T=2 if ek else (2,1.5,2.5,1,3)[j]; m.f=filt; m.hr=hour; m.dn=None; m.best=0
    def bar(m,a,i,t,o):
        if m.pos: m.best=max(m.best,o)
        day=t//86400
        if day==m.dn or t%86400//3600!=m.hr or (day+3)%7>4: return
        m.dn=day; d=DI[i]
        if d<99: return
        out='trend' if m.f and D[d][4]<=sum(q[4] for q in D[d-99:d+1])/100 else 'budget' if m.j>=min(5,rnd(150/ATR[d])) else None
        if out:
            for p in m.pos[:]: a.shut(p,o,out)
            return
        z=m.best-m.T*ATR[d]
        if m.pos: m.pos[0].sl=max(m.pos[0].sl,z)
        elif D[d][4]>=max(q[4] for q in D[d-9:d+1]): m.best=o; a.buy(m,o,o-m.T*ATR[d])
class Shock(Eng):                                # G032. sd = kitna bada din; sides jaisa upar; lot1 = har din 0.01
    def __init__(m,sd=2,sides=0,lot1=False,lv=3): super().__init__(); m.s=sd; m.sd=sides; m.l1=lot1; m.lv=lv; m.q=None; m.last=-1; m.k=1; m.log=[]
    def flat(m,t,why): m.pend.clear()
    def off(m,a,o):
        for p in m.pos[:]: a.shut(p,o,'time')
        m.pend.clear()
    def bar(m,a,i,t,o):
        q=(t+7200)//86400; s0=q*86400-7200
        if q!=m.q: m.q=q; m.o0=o; m.done=False; m.off(a,o)
        k=I1[i]; new=k!=m.last; m.last=k
        if t-s0>=81000: m.off(a,o); return
        if m.pos or not new or m.done or k<0 or H1[k][0]-3600<s0 or t-s0>72000: return
        d=DI[i]
        if d<49: return
        if getattr(m,'cd',None)!=d: R=[z[4]/z[1]-1 for z in D[d-49:d+1]]; m.cd=d; m.mu=sum(R)/50; m.sg=(sum((z-m.mu)**2 for z in R)/50)**.5
        r=H1[k][4]/m.o0-1; s=1 if r>m.mu+m.s*m.sg else -1 if r<m.mu-m.s*m.sg else 0
        if not s: return
        m.done=True; mv=s*(o-m.o0)
        if mv<=0: return
        w=mv/2; m.k=1 if m.l1 else min(5,rnd(40/w)); m.log.append((t,m.k))
        if not m.k or (m.sd and m.sd!=s): return
        (a.buy if s>0 else a.sell)(m,o,o-w if s>0 else o+w+SP)
        for j in range(1,m.lv): m.pend.append((1,o+mv/4*j,o+mv/4*j-w) if s>0 else (-1,o-mv/4*j,o-mv/4*j+w+SP))
def job(z):
    n,f=z; es=f(); a=Acc(es); r=a.run(); r['ratio']=round(r['net']/((bars[-1][0]-bars[0][0])/86400/365.25)/r['dd'],2)
    if len(es)>1: r['hisse']=[round(m.net,2) for m in es]
    if isinstance(es[0],Shock): r['din']=len(es[0].log); r['chhutti (0.01 bhi bada)']=sum(k==0 for _,k in es[0].log)
    return n,r
five=lambda **k:[Slot(j,**k) for j in range(5)]
J={'G029':[('G029 (wahi niyam)',lambda:[Slow(),NYR(),Ret()]),('G025 (bina teesra engine)',lambda:[Slow(),NYR()]),('G025, daanv 1.5 guna ($112 / $30)',lambda:[Slow(risk=112.5),NYR(risk=30)]),
  ('Sirf Retest engine, $20',lambda:[Ret()]),('Sirf Retest, har baar 0.01 (G009)',lambda:[Ret(fix=1)]),('G029, Retest sirf BUY',lambda:[Slow(),NYR(),Ret(sides=1)]),('G029, Retest sirf SELL',lambda:[Slow(),NYR(),Ret(sides=-1)]),
  ('Hamesha BUY (100 din filter nahi) + NY + Retest',lambda:[Slow(filt=False),NYR(),Ret()]),*[(f'G029, seedhi ka faisla {h} UTC par',lambda h=h:[Slow(hour=h),NYR(),Ret()]) for h in (10,13,16,19)]],
 'G031':[('G031 (wahi niyam)',lambda:five()),('Sab 5 ka SL 2 ATR (alag nikaas nahi)',lambda:five(ek=True)),('Bina 100 din filter',lambda:five(filt=False)),*[(f'G031, faisla {h} UTC par',lambda h=h:five(hour=h)) for h in (10,13,16,19)]],
 'G032':[('G032 (wahi niyam)',lambda:[Shock()]),('Sirf BUY',lambda:[Shock(sides=1)]),('Sirf SELL',lambda:[Shock(sides=-1)]),('Chhote din bhi (1 SD)',lambda:[Shock(sd=1)]),('Aam din (0.5 SD)',lambda:[Shock(sd=.5)]),('Har dhamaake par 0.01 (chhutti nahi)',lambda:[Shock(lot1=True)]),('Seedhi nahi, 1 hi level',lambda:[Shock(lv=1)])]}
ALL=[(g,z) for g in J for z in range(len(J[g]))]
def run(z): return z,job(J[z[0]][z[1]])
if __name__=='__main__':
    out={g:{} for g in J}
    with Pool(2) as P:
        for (g,i),(n,r) in P.imap(run,ALL):
            out[g][n]=r; print(f"{g} {n:48s} net {r['net']:9.2f}  21-23 {r['IS']:9.2f}  24-26 {r['OOS']:9.2f}  DD {r['dd']:8.2f} {r['ddAt']} PF {r['pf']} ratio {r['ratio']} basket {r['baskets']} jeet {r['win']} {r.get('hisse','')} {r.get('din','')} {r.get('chhutti (0.01 bhi bada)','')}",flush=True)
    for g in J: json.dump(out[g],open(os.path.join(HERE,f'results/{g}-check.json'),'w'),indent=1)
