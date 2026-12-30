# python3 research/grid-30/check-day08b.py  -> results/khep2-python.json
# Day 8 ki badi khep ke 6/6 wale paanch idea (G059, G060, G062, G063, G064) ki alag ginti. engine.mjs / kit.mjs / ideas ka code istemaal nahi. LOCK (1 Jul 2026 se) nahi padha jaata.
import importlib.util, json, os, datetime as dt
from multiprocessing import Pool
HERE=os.path.dirname(os.path.abspath(__file__)); sp=importlib.util.spec_from_file_location('d8',os.path.join(HERE,'check-day08.py')); d8=importlib.util.module_from_spec(sp); sp.loader.exec_module(d8)
d5=d8.d5; Eng=d5.Eng; SP=d5.SP; E=d5.E; bars=d5.bars; D=d5.D; ATR=d5.ATR; DI=d5.DI; rnd=d5.rnd; DAY=86400
CL=[q[4] for q in D]; sma=lambda d,n:sum(CL[d-n+1:d+1])/n; A5=d8.wilder(D,5); A50=d8.wilder(D,50)
KA=[None]*len(D); e=None
for i in range(10,len(D)):
    q=sum(abs(CL[j]-CL[j-1]) for j in range(i-9,i+1)); er=abs(CL[i]-CL[i-10])/q if q else 0; c=(er*(2/3-2/31)+2/31)**2; e=CL[i] if e is None else e+c*(CL[i]-e); KA[i]=e
class P(d5.P): __slots__=('tp','tag')
class Acc(d8.Acc):                               # + TP, + poore khaate ka stop (eqs)
    eqs=None; off=False
    def buy(a,m,b,sl,tp=None,tag=0): return [a.new(m,1,b+SP,sl,tp,tag) for _ in range(getattr(m,'k',1))][-1]
    def sell(a,m,b,sl,tp=None,tag=0): return [a.new(m,-1,b,sl,tp,tag) for _ in range(getattr(m,'k',1))][-1]
    def new(a,m,s,e,sl,tp,tag): p=P(s,e,sl,m); p.tp=tp; p.tag=tag; m.pos.append(p); return p
    def seg(a,x,to,gap):
        while True:
            d=1 if to>x else -1 if to<x else 0; best=None; ev=None; up=lambda lv:(lv<=to+E and lv>=x-E) if d>0 else (lv>=to-E and lv<=x+E)
            pas=lambda lv:best is None or (lv<best if d>0 else lv>best)
            for m in a.es:
                for p in m.pos:
                    lv=p.sl if p.s>0 else p.sl-SP
                    if (x<=lv+E if p.s>0 else x>=lv-E): best=x; ev=('sl',p); break
                    if d==-p.s and up(lv) and pas(lv): best=lv; ev=('sl',p)
                    if p.tp is not None:
                        lv=p.tp if p.s>0 else p.tp-SP
                        if (x>=lv-E if p.s>0 else x<=lv+E): best=x; ev=('tp',p); break
                        if d==p.s and up(lv) and pas(lv): best=lv; ev=('tp',p)
                else:
                    for q in m.pend:
                        w=q[0] if len(q)==3 else -q[0]
                        if d==w and up(q[1]) and pas(q[1]): best=q[1]; ev=('o',q,m)
                    continue
                break
            if a.eqs is not None and any(m.pos for m in a.es):
                v=a.eq(x); K=sum(p.s for m in a.es for p in m.pos)
                if v<=a.eqs+E: best=x; ev=('eq',)
                elif d and K*d<0 and up(x+(a.eqs-v)/K) and pas(x+(a.eqs-v)/K): best=x+(a.eqs-v)/K; ev=('eq',)
            if ev is None: return
            soft=ev[0]=='tp' or (ev[0]=='o' and len(ev[1])>3); x=best if (not gap or soft) else to; a.mark(x)
            if ev[0]=='eq':
                a.eqs=None; a.off=True
                for m in a.es:
                    for p in m.pos[:]: a.shut(p,x,'eq')
                    m.pend.clear()
                continue
            if ev[0]!='o':
                p=ev[1]; m=p.own; grp=[q for q in m.pos if q.tag==p.tag and q.tp==p.tp] if ev[0]=='tp' else [p]
                for q in grp: a.shut(q,x,ev[0])
                if ev[0]=='tp' and hasattr(m,'mila'): m.mila(p.tag)
                continue
            m=ev[2]; q=ev[1]; m.pend.remove(q); first=not m.pos; p=(a.buy if q[0]>0 else a.sell)(m,x,q[2],*(m.extra(1) if hasattr(m,'extra') else ()))
            z=(max if q[0]>0 else min)(r.sl for r in m.pos)
            for r in m.pos: r.sl=z
            if first and hasattr(m,'pehla'): m.pehla(p,x)
            if hasattr(m,'bhara'): m.bhara(a,x)
def day7(m,t):
    q=t//DAY
    if q==m.dn or t%DAY//3600!=7 or (q+3)%7>4: return False
    m.dn=q; return True
class Daily(Eng):                                # roz ek faisla wali BUY seedhi
    cool=0
    def __init__(m): super().__init__(); m.dn=None; m.best=0; m.sl=0; m.till=0
    def flat(m,t,why):
        if why=='sl': m.till=t+m.cool*DAY
    def bar(m,a,i,t,o):
        if m.pos: m.best=max(m.best,o)
        if not day7(m,t): return
        w=m.want(DI[i],o)
        if w is None: return
        u,line,wait=w
        if not u:
            for p in m.pos[:]: a.shut(p,o,'trend')
            return
        while len(m.pos)>u: a.shut(m.pos[-1],o,'budget')
        if not m.pos:
            if t<m.till or wait: return
            m.best=o; m.sl=-1e9
        m.sl=max(m.sl,line(m.best))
        if m.sl>=o:
            for p in m.pos[:]: a.shut(p,o,'sl')
            return
        if not wait and (not m.pos or (len(m.pos)<u and sum(p.pl(o)-p.sw for p in m.pos)>0 and o>m.pos[-1].e)): a.buy(m,o,m.sl)
        for p in m.pos: p.sl=m.sl
class Adapt(Daily):                              # G059
    cool=3
    def want(m,d,o):
        if d<40: return None
        k=KA[d]-KA[d-1]
        return (0,0,0) if k<0 else (min(6,rnd(75/ATR[d])),lambda b:KA[d]-1.5*ATR[d],not(k>.05*ATR[d] and CL[d]>KA[d]))
class Storm(Daily):                              # G062
    cool=5
    def want(m,d,o):
        if d<50: return None
        v=A5[d]/A50[d]
        return (0,0,0) if v>1.6 or CL[d]<=CL[d-40] else (min(8,rnd(100/ATR[d])),lambda b:b-2.5*ATR[d],v>=1.2)
class Noose(Eng):                                # G060
    def __init__(m): super().__init__(); m.dn=None; m.k=1
    def flat(m,t,why): m.pend.clear()
    def bar(m,a,i,t,o):
        if m.pos:
            m.best=max(m.best,o)
            for p in m.pos: p.sl=max(p.sl,m.best-m.tr)
            m.tr=max(1,3-.5*max(0,(m.best-m.e)//m.a))*m.a; return
        if not day7(m,t): return
        d=DI[i]
        if d<99 or CL[d]<max(CL[d-19:d+1]) or CL[d]<=sma(d,100): return
        z=ATR[d]; m.k=min(5,rnd(150/(3*z)))
        if not m.k: return
        m.a=z; m.tr=3*z; m.best=o; m.e=a.buy(m,o,o-3*z).e
        for j in (1,2,3): m.pend.append((1,o+.5*z*j,o+.5*z*j-3*z))
class Gate(Eng):                                 # G063: mahine ki deewar
    mk=None
    def bar(m,a,i,t,o):
        q=dt.datetime.fromtimestamp(t,d5.UTC).month if t%DAY<3600 or m.mk is None or t-m.lt>1800 else m.mk; m.lt=t
        if q!=m.mk: m.mk=q; a.off=False; a.eqs=a.eq(o)-250
def rok(C):
    class R(C):
        def bar(m,a,i,t,o):
            if not a.off: C.bar(m,a,i,t,o)
    return R
class NY40(d5.NYL):                              # G064 ka New York
    k=1
    def bar(m,a,i,t,o):
        was=getattr(m,'set',False); d0=m.d; super().bar(a,i,t,o)
        if m.pend and not m.pos and (not was or m.d!=d0) and m.set:
            m.k=min(5,rnd(40/(m.hi-m.lo+SP)))
            if not m.k: m.pend.clear()
class Ret40(d8.Ret):
    def __init__(m): super().__init__(fix=1)     # signal wahi, lot neeche $40 se
    def bar(m,a,i,t,o):
        n=len(m.pend); super().bar(a,i,t,o)
        if m.pend and not m.pos and m.pend[0][1:]!=getattr(m,'pq',None):
            m.k=min(5,rnd(40/m.a)); m.pq=m.pend[0][1:]
            if not m.k: m.pend.clear()
class Asia(Eng):                                 # G006 + barabar daanv
    def __init__(m): super().__init__(); m.dn=None; m.wk=None; m.loss=0; m.pl=0; m.k=1
    def flat(m,t,why): m.loss+=m.net-m.n0; m.pend.clear()
    def bar(m,a,i,t,o):
        if m.pos:
            if t>=m.end:
                for p in m.pos[:]: a.shut(p,o,'time')
            return
        q=t//DAY; w=(q+3)//7
        if w!=m.wk: m.wk=w; m.loss=0
        if q==m.dn or (q+3)%7>4 or t%DAY>=3600: return
        m.dn=q; d=DI[i]
        if d<20: return
        z=ATR[d]
        if m.loss<=-z: return
        g=.2*z; m.end=q*DAY+7*3600; m.k=min(5,rnd(40/(1.5/.7*3.5*g)))
        if not m.k: return
        sl=o+SP-3.5*g; m.n0=m.net; a.buy(m,o,sl)
        for j in (1,2): m.pend.append((1,o-g*j,sl,'L'))
class London(Eng):                               # G024 + barabar daanv
    def __init__(m): super().__init__(); m.dn=None; m.wk=None; m.k=1
    def lev(m,j): return m.hi+j*m.w if m.side>0 else m.lo-j*m.w+SP
    def extra(m,g): return (m.lev(g) if g<3 else None,g)
    def bhara(m,a,x):
        for g in (2,3): (a.buy if m.side>0 else a.sell)(m,x,m.pos[0].sl,*m.extra(g))
    def mila(m,g):
        m.got=g
        for r in m.pos: r.sl=r.e if g==1 else m.lev(1)
    def flat(m,t,why): m.pend.clear(); m.bad+=why=='sl' and not m.got
    def off(m,a,o):
        for p in m.pos[:]: a.shut(p,o,'time')
        m.pend.clear()
    def bar(m,a,i,t,o):
        q=t//DAY; h=t%DAY/3600; w=(q+3)//7
        if w!=m.wk: m.wk=w; m.bad=0
        if q!=m.dn: m.dn=q; m.hi=-1e9; m.lo=1e9; m.nb=0; m.set=False; m.off(a,o)
        if h>=20: m.off(a,o); return
        if m.set:
            if not m.pos and m.pend and h>=12: m.pend.clear()
            return
        if (q+3)%7>4: return
        if h<7: m.hi=max(m.hi,bars[i][2]); m.lo=min(m.lo,bars[i][3]); m.nb+=1; return
        m.set=True; d=DI[i]; m.w=m.hi-m.lo
        if d<50 or m.nb<20 or h>7.5 or m.bad>=2 or m.w<=10*SP or m.w>.6*ATR[d] or o>=m.hi or o<=m.lo: return
        m.side=1 if D[d][4]>d8.E50[d] else -1; m.got=0; m.k=min(5,rnd(40/(3*(m.w+SP))))
        if m.k: m.pend.append((1,m.hi,m.hi-m.w) if m.side>0 else (-1,m.lo,m.lo+m.w+SP))
J={'G059':lambda:[Adapt()],'G060':lambda:[Noose()],'G062':lambda:[Storm()],'G063':lambda:[Gate(),rok(d8.Slow)(),rok(d8.NYR)()],'G064':lambda:[Asia(),London(),NY40(),Ret40()],
   'G064 Asia':lambda:[Asia()],'G064 London':lambda:[London()],'G064 New York':lambda:[NY40()],'G064 Retest':lambda:[Ret40()]}
def run(n): return n,Acc(J[n]()).run()
if __name__=='__main__':
    o={}
    with Pool(2) as Q:
        for n,r in Q.imap(run,J):
            o[n]=r; f=os.path.join(HERE,f'results/{n}.json')
            if os.path.exists(f): j=json.load(open(f))['main']; r['engine']={'net':j['net'],'dd':j['maxDD'],'baskets':j['baskets']}; r['farq %']=round(100*(r['net']-j['net'])/abs(j['net']),2)
            print(n,json.dumps(r),flush=True)
    json.dump(o,open(os.path.join(HERE,'results/khep2-python.json'),'w'),indent=1)
