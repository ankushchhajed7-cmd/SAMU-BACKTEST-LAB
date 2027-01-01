# nateeje ke baad ki jaanch (pehle se likhi shart nahi): signal ko spread / target (1 ATR 1H) ke hisaab se baanto. chalao: python3 cost.py strong2.json
import json,sys
d=json.load(open(sys.argv[1]));m=lambda a:sum(a)/len(a) if a else float('nan');P1=1743465600000;P2=1767225600000
for lo,hi in((0,.05),(.05,.1),(.1,.2),(.2,.4),(.4,99)):
    o=f'{lo*100:3.0f}-{min(hi,9.99)*100:.0f}%'
    for k in('STRONG','random'):
        a=[x for x in d[k] if lo<=x['sp']<hi]
        per=[m([x['r'] for x in a if f(x['t'])]) for f in(lambda t:t<P1,lambda t:P1<=t<P2,lambda t:t>=P2)]
        o+=f" | {k} {len(a):6d} net {m([x['r'] for x in a]):+.3f} (hisse {' '.join(f'{p:+.3f}' for p in per)}) bina spread {m([x['r']+x['sp'] for x in a]):+.3f}"
    print(o)
