# python3 research/grid-30/check-day07.py  -> results/G025-check.json
# Day 7 ki alag ginti (engine.mjs / ideas ka code istemaal nahi; dhaancha check-day05.py / check-day06.py wala Python). Sirf jaanch: niyam nahi badle. LOCK (1 Jul 2026 se) nahi padha jaata.
# Sawaal: G025 ka sudhaar "barabar daanv" ka hai ya sirf bade lot ka? (NY ka lot har din same = 0.02 / 0.03 se tulna, sirf NY, hamesha BUY, faisle ka ghanta)
import importlib.util, json, os
HERE=os.path.dirname(os.path.abspath(__file__)); sp=importlib.util.spec_from_file_location('d6',os.path.join(HERE,'check-day06.py')); d6=importlib.util.module_from_spec(sp); sp.loader.exec_module(d6); d5=d6.d5; Slow=d6.Slow
class NYR(d5.NYL):                                # NY seedhi; lot = $risk / SL ki doori (k tukde 0.01 ke), ya fix = har din same lot
    def __init__(m,risk=20,fix=None): super().__init__(); m.rk=risk; m.fix=fix; m.log=[]; m.k=1
    def bar(m,a,i,t,o):
        was=getattr(m,'set',False); d0=m.d; super().bar(a,i,t,o)
        if m.pend and not m.pos and (not was or m.d!=d0) and m.set: # order abhi-abhi lage: ab lot tay karo
            w=m.hi-m.lo; k=m.fix or min(5,d5.rnd(m.rk/w)); m.k=k; m.log.append((t,w,k))
            if not k: m.pend.clear()
class Acc(d5.Acc):                                # k x 0.01 = ek order, ek hi bhaav par poora bharta hai (gap me bhi)
    def buy(a,m,b,sl): return [d5.Acc.buy(a,m,b,sl) for _ in range(getattr(m,'k',1))][-1]
    def sell(a,m,b,sl): return [d5.Acc.sell(a,m,b,sl) for _ in range(getattr(m,'k',1))][-1]
if __name__=='__main__':
    def go(n,*es):
        r=Acc(list(es)).run()
        print(f"{n:46s} net {r['net']:9.2f}  21-23 {r['IS']:9.2f}  24-26 {r['OOS']:9.2f}  DD {r['dd']:8.2f} {r['ddAt']}  PF {r['pf']}  basket {r['baskets']} jeet {r['win']}",flush=True); return n,r
    ny=NYR(); o=dict([go('G025 (wahi niyam)',Slow(),ny)])
    by={}
    for t,w,k in ny.log: by.setdefault(d5.dt.datetime.fromtimestamp(t,d5.UTC).year,[]).append((w,k))
    o['NY ka daayra aur lot']={str(y):dict(din=len(v),daayra_beech=round(sorted(q[0] for q in v)[len(v)//2],2),lot_ausat=round(sum(q[1] for q in v)/len(v)/100,4),chhutti=sum(q[1]==0 for q in v)) for y,v in by.items()}; print(json.dumps(o['NY ka daayra aur lot']))
    o.update([go('Sirf New York engine, barabar daanv $20',NYR()),go('Sirf New York engine, har din 0.01 (G010)',NYR(fix=1)),go('Seedhi + NY har din 0.02',Slow(),NYR(fix=2)),go('Seedhi + NY har din 0.03',Slow(),NYR(fix=3)),
        go('Hamesha BUY (100 din filter nahi) + NY $20',Slow(filt=False),NYR()),*[go(f'G025, seedhi ka faisla {h} UTC par',Slow(hour=h),NYR()) for h in (10,13,16,19)]])
    json.dump(o,open(os.path.join(HERE,'results/G025-check.json'),'w'),indent=1)
