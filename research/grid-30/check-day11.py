# python3 research/grid-30/check-day11.py  -> results/day11-python.json
# Day 11 ke chaaron idea (G073-G076) ki alag ginti. engine.mjs / kit.mjs / ideas ka code istemaal nahi (data aur khaate ka dhaancha purani check-day05 / 08 / 08b / 10 wali Python ka). Sirf jaanch: niyam nahi badle. LOCK (1 Jul 2026 se) nahi padha jaata.
import importlib.util, json, os
from multiprocessing import Pool
HERE=os.path.dirname(os.path.abspath(__file__)); sp=importlib.util.spec_from_file_location('d10',os.path.join(HERE,'check-day10.py')); d10=importlib.util.module_from_spec(sp); sp.loader.exec_module(d10)
b8=d10.b8; d8=d10.d8; Eng=b8.Eng; D=b8.D; ATR=b8.ATR; DI=b8.DI; CL=b8.CL; SP=b8.SP; rnd=b8.rnd; sma=b8.sma; DAY=86400; band=d10.band; H4=d8.H4; I4=d8.I4
class Ghanti(Eng):                               # G074: SL samay se kasta hai
    def __init__(m): super().__init__(); m.k=1; m.dn=None; m.c4=-1
    def flat(m,t,why): m.pend.clear()
    def bar(m,a,i,t,o):
        q=I4[i]; nayi=q!=m.c4; m.c4=q
        if m.pos:
            m.best=max(m.best,o)
            for p in m.pos: p.sl=max(p.sl,m.best-m.door)
            if b8.day7(m,t):
                if m.pichh is not None: m.thaka=0 if m.best>m.pichh else m.thaka+1
                m.pichh=m.best; m.door=min(m.w,m.a*max(.5,2.5-.25*m.thaka))
            return
        d=DI[i]
        if not nayi or d<99 or q<59 or CL[d]<=sma(d,100) or H4[q][4]<max(z[4] for z in H4[q-59:q+1]): return
        m.a=ATR[d]; m.w=m.door=min(2.5*m.a,150)
        if m.w<m.a: return
        m.k=min(5,rnd(100/m.w)); m.thaka=0; m.pichh=None; m.best=o; a.buy(m,o,o-m.w)
        for j in (1,2): m.pend.append((1,o+.75*m.a*j,o+.75*m.a*j-m.w))
class Khaai(Eng):                                # G075: weekend ka gap bharna
    def __init__(m): super().__init__(); m.k=1; m.dn=None
    def flat(m,t,why): m.pend.clear()
    def extra(m,g): return (m.tp,0)
    def bar(m,a,i,t,o):
        if m.pos:
            if t>=m.end: band(a,m,o,'time')
            return
        q=t//DAY
        if m.pend and t>=m.end: m.pend.clear()
        if (q+3)%7!=0 or t%DAY>=3600 or q==m.dn: return
        m.dn=q; d=DI[i]
        if d<14 or t-D[d][0]<DAY: return
        gap=abs(o-CL[d])
        if gap<.15*ATR[d] or gap>ATR[d] or gap<5*SP: return
        m.k=min(5,rnd(60/(3*gap)))
        if not m.k: return
        s=-1 if o>CL[d] else 1; adj=0 if s>0 else SP; sl=o-s*1.5*gap+adj; m.tp=o+s*gap+adj; m.end=q*DAY+72000
        (a.buy if s>0 else a.sell)(m,o,sl,m.tp,0)
        for j in (1,2): m.pend.append((s,o-s*.5*gap*j,sl,'L'))
class Choti(Eng):                                # G076: saal ke high se line; m.j = 0 (paas) .. 2 (door). Faisla pehla engine sabke liye leta hai
    def __init__(m,j,dal): super().__init__(); m.k=1; m.j=j; m.dal=dal; dal.append(m); m.dn=None
    def bar(m,a,i,t,o):
        if m.j or not b8.day7(m,t): return
        d=DI[i]
        if d<99: return
        z=ATR[d]; top=max(o,max(q[2] for q in D[max(0,d-249):d+1])); SL=lambda j:top-(j+2)*z; jok=pl=0
        for e in m.dal:
            for p in e.pos: p.sl=max(p.sl,SL(e.j)); jok+=max(0,p.e-p.sl); pl+=p.pl(o)-p.sw
        if pl<0: return
        for e in reversed(m.dal):
            if e.pos or top-o>(e.j+1)*z: continue
            door=o+SP-SL(e.j); u=min(5,max(1,int(50/door+1e-9)),int((150-jok)/door+1e-9))
            if u<1: continue
            e.k=u; a.buy(e,o,SL(e.j)); break
def choti(): dal=[]; return [Choti(j,dal) for j in range(3)]
J={'G073':lambda:[d10.Batua(),d8.NYR(),d8.Shock()],'G074':lambda:[Ghanti()],'G075':lambda:[Khaai()],'G076':choti}
def run(n):
    es=J[n](); r=d10.Acc(es).run()
    if len(es)>1: r['hisse']=[round(m.net,2) for m in es]
    return n,r
if __name__=='__main__':
    o={}
    with Pool(2) as Q:
        for n,r in Q.imap(run,J):
            j=json.load(open(os.path.join(HERE,f'results/{n}.json')))['main']; r['engine']={'net':j['net'],'dd':j['maxDD'],'baskets':j['baskets']}; r['farq %']=round(100*(r['net']-j['net'])/abs(j['net']),2); o[n]=r
            print(n,json.dumps(r),flush=True)
    json.dump(o,open(os.path.join(HERE,'results/day11-python.json'),'w'),indent=1)
