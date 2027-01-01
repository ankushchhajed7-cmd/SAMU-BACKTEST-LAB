# python3 research/grid-30/check-day10.py  -> results/day10-python.json
# Day 10 ke chaaron idea (G069-G072) ki alag ginti. engine.mjs / kit.mjs / ideas ka code istemaal nahi (data aur khaate ka dhaancha purani check-day05 / 08 / 08b / 09 wali Python ka). Sirf jaanch: niyam nahi badle. LOCK (1 Jul 2026 se) nahi padha jaata.
import importlib.util, json, os, math
from multiprocessing import Pool
HERE=os.path.dirname(os.path.abspath(__file__)); sp=importlib.util.spec_from_file_location('d9',os.path.join(HERE,'check-day09.py')); d9=importlib.util.module_from_spec(sp); sp.loader.exec_module(d9)
b8=d9.b8; d8=d9.d8; Eng=b8.Eng; ATR=b8.ATR; DI=b8.DI; CL=b8.CL; SP=b8.SP; rnd=b8.rnd; sma=b8.sma; DAY=86400
def band(a,m,o,why):
    for p in m.pos[:]: a.shut(p,o,why)
class DinSell(Eng):                              # G069 ka teesra engine: neeche ke trend me 07-20 UTC SELL
    def __init__(m): super().__init__(); m.dn=None; m.k=1; m.end=0
    def flat(m,t,why): m.pend.clear()
    def bar(m,a,i,t,o):
        if m.pos:
            if t>=m.end: band(a,m,o,'time')
            return
        if not b8.day7(m,t): return
        d=DI[i]
        if d<99 or CL[d]>sma(d,100): return
        w=ATR[d]/2; m.k=min(5,rnd(30/w))
        if not m.k: return
        m.end=t//DAY*DAY+72000; a.sell(m,o,o+w+SP)
        for lv in (o-ATR[d]/4,o-ATR[d]/2): m.pend.append((-1,lv,lv+w+SP))
class Batua(Eng):                                # G070: poori basket ka ek batua $150
    def __init__(m): super().__init__(); m.dn=None; m.k=1; m.lv=0; m.bura=0
    def bar(m,a,i,t,o):
        if m.pos:
            m.top=max(m.top,o); z=max(m.a,m.w-.5*m.a*max(0,(m.top-m.b0)//m.a)); m.sl=max(m.sl,m.top-z)
            for p in m.pos: p.sl=m.sl
            if m.lv<6 and o>=m.akh+.5*m.a and o>m.sl:
                jaega=sum(p.e-m.sl for p in m.pos); jagah=min(75,150-jaega); u=min(5,int((jagah/(o+SP-m.sl))+1e-9)) if jagah>0 else 0
                if u: m.k=u; a.buy(m,o,m.sl); m.lv+=1; m.akh=o; m.bura=max(m.bura,sum(p.e-m.sl for p in m.pos))
            return
        if not b8.day7(m,t): return
        d=DI[i]
        if d<99 or CL[d]<max(CL[d-19:d+1]) or CL[d]<=sma(d,100): return
        m.a=ATR[d]; m.w=min(3*m.a,150-SP)
        if m.w<m.a: return
        m.b0=m.top=m.akh=o; m.sl=o-m.w; m.k=max(1,min(5,int(75/(m.w+SP)+1e-9))); m.lv=1; a.buy(m,o,m.sl); m.bura=max(m.bura,sum(p.e-m.sl for p in m.pos))
class Eent(Eng):                                 # G071: eent
    def __init__(m): super().__init__(); m.k=1; m.lo=m.hi=None; m.tr=0; m.nayi=False; m.lv=0
    def flat(m,t,why): m.nayi=True                # agli ginti band hone ke bhaav se
    def bar(m,a,i,t,o):
        d=DI[i]
        if d<99: return
        s=1 if CL[d]>sma(d,100) else -1; h=t%DAY/3600; khula=1<=h<20 and (t//DAY+3)%7<5
        if m.pos:
            if khula and s!=m.s: band(a,m,o,'trend'); m.lo=m.hi=o; m.nayi=False; return
            m.best=max(m.best,o) if m.s>0 else min(m.best,o); n=math.floor(m.s*(m.best-m.b0)/m.e+1e-9); z=m.b0+m.s*(n-2)*m.e+(0 if m.s>0 else SP)
            for p in m.pos: p.sl=max(p.sl,z) if m.s>0 else min(p.sl,z)
            if m.lv<5 and m.s*(o-m.akh)>=m.e-1e-9: (a.buy if m.s>0 else a.sell)(m,o,m.pos[0].sl); m.lv+=1; m.akh=o
            return
        if m.nayi: m.lo=m.hi=m.band_bhaav; m.nayi=False
        if s!=m.tr: m.tr=s; m.lo=m.hi=o
        m.lo=min(m.lo,o); m.hi=max(m.hi,o)
        if not khula: return
        e=ATR[d]/2
        if (o<m.lo+2*e if s>0 else o>m.hi-2*e): return
        m.k=min(5,rnd(25/e))
        if not m.k: m.lo=m.hi=o; return
        m.e=e; m.s=s; m.b0=m.best=m.akh=o; m.lv=1; (a.buy if s>0 else a.sell)(m,o,o-s*2*e+(0 if s>0 else SP))
def line(d,n=60):                                # seedhi line: numpy nahi, seedha jod-ghata
    y=CL[d-n+1:d+1]; X=range(n); sx=sum(X); sy=sum(y); sxx=sum(i*i for i in X); sxy=sum(i*v for i,v in zip(X,y)); k=(n*sxy-sx*sy)/(n*sxx-sx*sx); c=(sy-k*sx)/n
    er=sum((v-c-k*i)**2 for i,v in zip(X,y)); tot=sum((v-sy/n)**2 for v in y); return k,1-er/tot,math.sqrt(er/n),c+k*(n-1)
class Lakeer(Eng):                               # G072
    def __init__(m): super().__init__(); m.dn=None; m.k=1
    def flat(m,t,why): m.pend.clear()
    def pehla(m,p,x): m.best=x
    def bar(m,a,i,t,o):
        if m.pos:
            m.best=max(m.best,o) if m.s>0 else min(m.best,o); z=m.best-m.s*2*m.a+(0 if m.s>0 else SP)
            for p in m.pos: p.sl=max(p.sl,z) if m.s>0 else min(p.sl,z)
        if not b8.day7(m,t): return
        d=DI[i]
        if d<59: return
        k,r2,sd,L=line(d); s=1 if k>0 else -1
        if m.pos:
            if s!=m.s or r2<.4: band(a,m,o,'trend')
            return
        q=s*(o-L)/sd
        if r2<.6 or not -1.5<=q<=.5: return
        m.a=ATR[d]; w=1.5*m.a; m.k=min(5,rnd(75/w))
        if not m.k: return
        m.s=s; m.best=o; adj=0 if s>0 else SP; (a.buy if s>0 else a.sell)(m,o,o-s*w+adj)
        for j in (.5,1): lv=o+s*j*m.a; m.pend.append((s,lv,lv-s*w+adj))
class Acc(b8.Acc):                               # + band hone ka bhaav yaad (G071 ko chahiye)
    def shut(a,p,b,why): p.own.band_bhaav=b; super().shut(p,b,why)
J={'G069':lambda:[d9.Cap(),d8.NYR(),DinSell()],'G070':lambda:[Batua()],'G071':lambda:[Eent()],'G072':lambda:[Lakeer()]}
def run(n):
    es=J[n](); r=Acc(es).run()
    if len(es)>1: r['hisse']=[round(m.net,2) for m in es]
    if n=='G070': r['SL par sabse bura basket loss']=round(es[0].bura,2)
    return n,r
if __name__=='__main__':
    o={}
    with Pool(2) as Q:
        for n,r in Q.imap(run,J):
            j=json.load(open(os.path.join(HERE,f'results/{n}.json')))['main']; r['engine']={'net':j['net'],'dd':j['maxDD'],'baskets':j['baskets']}; r['farq %']=round(100*(r['net']-j['net'])/abs(j['net']),2); o[n]=r
            print(n,json.dumps(r),flush=True)
    json.dump(o,open(os.path.join(HERE,'results/day10-python.json'),'w'),indent=1)
