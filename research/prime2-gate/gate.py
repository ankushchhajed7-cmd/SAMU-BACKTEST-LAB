# history gate: pichhle K band signal ka ausat R > 0 -> lo, warna chhodo. chalao: python3 gate.py trades.json
import json,sys,random,statistics as st
def gate(ev,K,key):
    # ev: [{t,te,r,pair,dir}] t = entry, te = nateeja pata chalne ka samay
    hist={};pend=[];take=[];skip=[]
    for e in sorted(ev,key=lambda x:x['t']):
        keep=[]
        for p in pend:
            (hist.setdefault(key(p),[]).append(p['r']) if p['te']<=e['t'] else keep.append(p))
        pend=keep
        h=hist.get(key(e),[])
        if len(h)>=K:(take if sum(h[-K:])>0 else skip).append(e['r'])
        pend.append(e)
    return take,skip
m=lambda a:sum(a)/len(a) if a else float('nan')
def selftest():
    ev=[dict(t=i,te=i+.5,r=1.0 if i<50 else -1.0,pair='X',dir=1) for i in range(100)]
    a,b=gate(ev,10,lambda e:e['pair']);assert len(a)+len(b)==90 and a[:40]==[1.0]*40 and b[-1]==-1.0
    ev=[dict(t=i,te=i+1000,r=1.0,pair='X',dir=1) for i in range(50)]
    a,b=gate(ev,10,lambda e:e['pair']);assert not a and not b   # nateeja abhi pata nahi = gina nahi (aage jhaankna nahi)
    print('selftest OK')
if sys.argv[1]=='--selftest':selftest();sys.exit()
D=json.load(open(sys.argv[1]));rng=random.Random(7);out={}
for name,ev in D.items():
    print(f"== {name}: {len(ev)} signal, ausat {m([e['r'] for e in ev]):+.3f} R")
    for kn,key in(('pair+disha',lambda e:(e['pair'],e['dir'])),('pair',lambda e:e['pair'])):
        for K in(30,50,100):
            a,b=gate(ev,K,key)
            if len(a)<20 or len(b)<20:print(f'  {kn:11s} K={K:3d} kam ginti lo {len(a)} chhodo {len(b)}');continue
            d=m(a)-m(b);n=300 if len(ev)>5000 else 1000;c=0
            g={}
            for i,e in enumerate(ev):g.setdefault(key(e),[]).append(i)
            for _ in range(n):
                x=[dict(e) for e in ev]
                for ix in g.values():
                    rs=[ev[i]['r'] for i in ix];rng.shuffle(rs)
                    for i,r in zip(ix,rs):x[i]['r']=r
                p,q=gate(x,K,key)
                if p and q and m(p)-m(q)>=d:c+=1
            print(f'  {kn:11s} K={K:3d} lo {len(a):5d} {m(a):+.3f}R | chhodo {len(b):5d} {m(b):+.3f}R | farq {d:+.3f} | kismat se itna ya zyada {100*c/n:.0f}%')
            out[f'{name}|{kn}|{K}']=dict(lo=len(a),loR=round(m(a),4),ch=len(b),chR=round(m(b),4),p=round(c/n,3))
json.dump(out,open('results.json','w'),indent=1)
