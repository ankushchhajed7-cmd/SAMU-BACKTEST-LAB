# python3 research/grid-30/check-day09.py  -> results/day09-python.json
# Day 9 ke chaaron idea (G065-G068) ki alag ginti. engine.mjs / kit.mjs / ideas ka code istemaal nahi (data aur khaate ka dhaancha purani check-day05 / 08 / 08b wali Python ka). Sirf jaanch: niyam nahi badle. LOCK (1 Jul 2026 se) nahi padha jaata.
import importlib.util, json, os
from multiprocessing import Pool
HERE=os.path.dirname(os.path.abspath(__file__)); sp=importlib.util.spec_from_file_location('d8b',os.path.join(HERE,'check-day08b.py')); b8=importlib.util.module_from_spec(sp); sp.loader.exec_module(b8)
d8=b8.d8; Eng=b8.Eng; D=b8.D; ATR=b8.ATR; DI=b8.DI; CL=b8.CL; SP=b8.SP; rnd=b8.rnd; sma=b8.sma; DAY=86400
class Cap(Eng):                                  # G065: Noose, par pehla SL 0.01 lot par $150 se door kabhi nahi
    def __init__(m): super().__init__(); m.dn=None; m.k=1
    def flat(m,t,why): m.pend.clear()
    def bar(m,a,i,t,o):
        if m.pos:
            m.best=max(m.best,o)
            for p in m.pos: p.sl=max(p.sl,m.best-m.tr)
            m.tr=max(m.a,m.w-.5*m.a*max(0,(m.best-m.e)//m.a)); return
        if not b8.day7(m,t): return
        d=DI[i]
        if d<99 or CL[d]<max(CL[d-19:d+1]) or CL[d]<=sma(d,100): return
        z=ATR[d]; w=min(3*z,150)
        if w<z: return
        m.k=min(5,rnd(150/w)); m.a=z; m.w=m.tr=w; m.best=o; m.e=a.buy(m,o,o-w).e
        for j in (1,2,3): m.pend.append((1,o+.5*z*j,o+.5*z*j-w))
class Ghadi(Eng):                                # G067: upar ke trend me raat ka BUY, neeche ke trend me din ka SELL
    def __init__(m): super().__init__(); m.d0=None; m.d7=None; m.k=1
    def flat(m,t,why): m.pend.clear()
    def bar(m,a,i,t,o):
        if m.pos:
            if t>=m.end:
                for p in m.pos[:]: a.shut(p,o,'time')
            return
        q=t//DAY; h=t%DAY//3600
        if m.pend and t>=m.end: m.pend.clear()
        if (q+3)%7>4 or h not in (0,7): return
        if h==0:
            if m.d0==q: return
            m.d0=q
        else:
            if m.d7==q: return
            m.d7=q
        d=DI[i]
        if d<99: return
        s=1 if CL[d]>sma(d,100) else -1
        if (s>0)!=(h==0): return
        w=.5*ATR[d]; g=.25*ATR[d]; m.k=min(5,rnd(30/w))
        if not m.k: return
        m.end=q*DAY+(7 if h==0 else 20)*3600; adj=0 if s>0 else SP
        (a.buy if s>0 else a.sell)(m,o,o-s*w+adj)
        for j in (1,2): m.pend.append((s,o+s*g*j,o+s*g*j-s*w+adj))
class Dum(Eng):                                  # G068: 20 din ka high dobara toote
    def __init__(m): super().__init__(); m.dn=None; m.k=1; m.end=0
    def flat(m,t,why): m.pend.clear()
    def pehla(m,p,x): m.best=x
    def bar(m,a,i,t,o):
        if m.pos:
            m.best=max(m.best,o)
            for p in m.pos: p.sl=max(p.sl,m.best-m.w)
            return
        if m.pend and t>=m.end: m.pend.clear()
        if not b8.day7(m,t): return
        d=DI[i]
        if d<99 or CL[d]<=sma(d,100): return
        win=[D[j][2] for j in range(d-19,d+1)]; top=max(win); k=d-19+win.index(top)
        if d-k<3: return
        dn=top-min(D[j][3] for j in range(k+1,d+1)); z=ATR[d]
        if dn<z: return
        w=min(dn,2*z); u=min(5,rnd(75/w))
        if not u or top<=o: return
        m.pend.clear(); m.k=u; m.w=w; m.end=t+(3 if (t//DAY+3)%7==4 else 1)*DAY
        for j in (0,1,2): m.pend.append((1,top+.5*w*j,top+.5*w*j-w))
J={'G065':lambda:[Cap()],'G066':lambda:[b8.Noose(),d8.NYR()],'G067':lambda:[Ghadi()],'G068':lambda:[Dum()]}
def run(n):
    es=J[n](); r=b8.Acc(es).run()
    if len(es)>1: r['hisse']=[round(m.net,2) for m in es]
    return n,r
if __name__=='__main__':
    o={}
    with Pool(2) as Q:
        for n,r in Q.imap(run,J):
            j=json.load(open(os.path.join(HERE,f'results/{n}.json')))['main']; r['engine']={'net':j['net'],'dd':j['maxDD'],'baskets':j['baskets']}; r['farq %']=round(100*(r['net']-j['net'])/abs(j['net']),2); o[n]=r
            print(n,json.dumps(r),flush=True)
    json.dump(o,open(os.path.join(HERE,'results/day09-python.json'),'w'),indent=1)
