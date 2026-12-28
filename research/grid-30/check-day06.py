# python3 research/grid-30/check-day06.py  -> results/G021-check.json
# Day 6 ki alag ginti (engine.mjs / ideas ka code istemaal nahi; hisaab ka dhaancha check-day05.py wala Python). Sirf jaanch: niyam nahi badle. LOCK (1 Jul 2026 se) nahi padha jaata.
# Sawaal: G021 ka sudhaar kahan se aaya? (dono engine akele, hamesha BUY = bina 100-din filter, ek saath poora lot = bina dheemi shuruaat, faisle ka ghanta)
import importlib.util, json, os
HERE=os.path.dirname(os.path.abspath(__file__)); sp=importlib.util.spec_from_file_location('d5',os.path.join(HERE,'check-day05.py')); d5=importlib.util.module_from_spec(sp); sp.loader.exec_module(d5)
D,ATR,DI,rnd=d5.D,d5.ATR,d5.DI,d5.rnd
class Slow(d5.Eng):                              # 100 din ausat ke upar: 0.01 se shuru, jeet me roz 1 aur, SL best − 2 ATR
    def __init__(m,filt=True,dheere=True,hour=7,risk=75): super().__init__(); m.f=filt; m.dh=dheere; m.hr=hour; m.rk=risk; m.dn=None; m.best=m.sl=0; m.till=0
    def flat(m,t,why):
        if why=='sl': m.till=t+5*86400
    def bar(m,a,i,t,o):
        if m.pos: m.best=max(m.best,o)
        day=t//86400
        if day==m.dn or t%86400//3600!=m.hr or (day+3)%7>4: return
        m.dn=day; d=DI[i]
        if d<99: return
        if m.f and D[d][4]<=sum(q[4] for q in D[d-99:d+1])/100:
            for p in m.pos[:]: a.shut(p,o,'trend')
            return
        u=min(10,rnd(m.rk/ATR[d]))
        while len(m.pos)>u: a.shut(m.pos[-1],o,'budget')
        if not u: return
        if not m.pos:
            if t<m.till: return
            m.best=o; m.sl=-1e9
        m.sl=max(m.sl,m.best-2*ATR[d])
        if not m.dh:
            while len(m.pos)<u: a.buy(m,o,m.sl)
        elif not m.pos or (len(m.pos)<u and sum(p.pl(o)-p.sw for p in m.pos)>0 and o>m.pos[-1].e): a.buy(m,o,m.sl)
        for p in m.pos: p.sl=m.sl
if __name__=='__main__':
    def go(n,*es):
        r=d5.Acc(list(es)).run(); print(f"{n:46s} net {r['net']:9.2f}  21-23 {r['IS']:9.2f}  24-26 {r['OOS']:9.2f}  DD {r['dd']:8.2f} {r['ddAt']}  PF {r['pf']}  basket {r['baskets']} jeet {r['win']}",flush=True); return n,r
    N=d5.NYL; o=dict([go('G021 (wahi niyam)',Slow(),N()),go('Sirf dheemi seedhi',Slow()),go('Sirf New York engine',N()),
        go('Bina 100 din filter (hamesha BUY) + NY',Slow(filt=False),N()),go('Poora lot ek saath (dheemi shuruaat nahi) + NY',Slow(dheere=False),N()),
        *[go(f'G021, seedhi ka faisla {h} UTC par',Slow(hour=h),N()) for h in (10,13,16,19)]])
    json.dump(o,open(os.path.join(HERE,'results/G021-check.json'),'w'),indent=1)
