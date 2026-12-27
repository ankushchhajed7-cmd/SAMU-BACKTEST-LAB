# python3 research/grid-30/check-day05.py  -> results/G017-check.json, results/G018-check.json
# Day 5 ki alag ginti (engine.mjs / ideas ka code istemaal nahi). Sirf jaanch: G017 / G018 ke niyam in ankon se nahi badle. LOCK (1 Jul 2026 se) nahi padha jaata.
# Sawaal: (1) G017 me do engine jodne se kya mila? (akela-akela, aur hamesha BUY se tulna)  (2) G018 me deewar ka asar kitna? (bina deewar, bina 100-din filter)
import gzip, json, os, math, datetime as dt
from zoneinfo import ZoneInfo
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(HERE,'../../data/dukascopy/XAUUSD_M1_%d.csv.gz'); NY=ZoneInfo('America/New_York'); UTC=dt.timezone.utc
ts=lambda y,m:int(dt.datetime(y,m,1,tzinfo=UTC).timestamp()); LOCK=ts(2026,7); SPLIT=ts(2024,1); SP=0.20; SW=0.30; E=1e-9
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
D=[]; cur=None                                   # D1 candle 22:00 UTC se; [band hone ka samay, o,h,l,c]
for t,o,h,l,c in bars:
    k=(t+7200)//86400
    if k!=cur: D.append([(k+1)*86400-7200,o,h,l,c]); cur=k
    else: q=D[-1]; q[2]=max(q[2],h); q[3]=min(q[3],l); q[4]=c
ATR=[None]*len(D); s=0
for i,q in enumerate(D):
    tr=q[2]-q[3] if i==0 else max(q[2],D[i-1][4])-min(q[3],D[i-1][4]); s=s+tr/14 if i<14 else s+(tr-s)/14
    if i>=13: ATR[i]=s
DI=[]; k=-1                                      # har bar par aakhri BAND D1 ka number
for b in bars:
    while k+1<len(D) and D[k+1][0]<=b[0]: k+=1
    DI.append(k)
nyc={}
def nyoff(t):                                    # New York ka asli calendar (zoneinfo), ghante ke hisaab se
    h=t//3600
    if h not in nyc: nyc[h]=int(dt.datetime.fromtimestamp(h*3600,UTC).astimezone(NY).utcoffset().total_seconds())
    return nyc[h]
rnd=lambda v:math.floor(v+.5)

class P:                                         # ek trade: side, entry, sl (BUY: bid par, SELL: ask par)
    __slots__=('s','e','sl','own','sw')
    def __init__(p,s,e,sl,own): p.s=s; p.e=e; p.sl=sl; p.own=own; p.sw=0.0
    def pl(p,b): return b-p.e if p.s>0 else p.e-b-SP
class Eng:                                       # ek system
    def __init__(m): m.pos=[]; m.pend=[]; m.net=0.0; m.bk=0.0; m.n=0; m.win=0; m.gp=m.gl=0.0
    def flat(m,t,why): pass
class Acc:
    def __init__(a,es): a.es=es; a.cash=0.0; a.pk=a.dd=0.0; a.ddt=0; a.last=None; a.is_=None; a.e=0.0; a.t=0; a.yr={}
    def eq(a,b):
        v=a.cash
        for m in a.es:
            for p in m.pos: v+=p.pl(b)
        return v
    def mark(a,b):
        e=a.eq(b)
        if e>=a.pk: a.pk=e
        elif a.pk-e>a.dd: a.dd=a.pk-e; a.ddt=a.t
    def shut(a,p,b,why):
        m=p.own; v=p.pl(b); m.pos.remove(p); a.cash+=v; m.net+=v; m.bk+=v
        if not m.pos: a.done(m,why)
    def done(a,m,why):
        m.n+=1; m.win+=m.bk>0; m.gp+=max(m.bk,0); m.gl-=min(m.bk,0); m.bk=0.0; m.flat(a.t,why)
    def buy(a,m,b,sl): p=P(1,b+SP,sl,m); m.pos.append(p); return p
    def sell(a,m,b,sl): p=P(-1,b,sl,m); m.pos.append(p); return p
    def seg(a,x,to,gap):                         # x → to; raaste me SL aur STOP order
        while True:
            d=1 if to>x else -1 if to<x else 0; best=None; ev=None
            for m in a.es:
                for p in m.pos:
                    lv=p.sl if p.s>0 else p.sl-SP
                    if (x<=lv+E if p.s>0 else x>=lv-E): best=x; ev=(0,p); break
                    if d==-p.s and (lv>=to-E if d<0 else lv<=to+E) and (best is None or (lv>best if d<0 else lv<best)): best=lv; ev=(0,p)
                else:
                    for q in m.pend:             # (side, bid-star, sl)
                        lv=q[1]
                        if d==q[0] and (lv<=to+E and lv>=x-E if d>0 else lv>=to-E and lv<=x+E) and (best is None or (lv<best if d>0 else lv>best)): best=lv; ev=(1,q,m)
                    continue
                break
            if ev is None: return
            x=to if gap else best; a.mark(x)
            if ev[0]==0: a.shut(ev[1],x,'sl')
            else:
                m=ev[2]; m.pend.remove(ev[1]); (a.buy if ev[1][0]>0 else a.sell)(m,x,ev[1][2])
                z=max(p.sl for p in m.pos) if ev[1][0]>0 else min(p.sl for p in m.pos)
                for p in m.pos: p.sl=z
    def run(a):
        for i,(t,o,h,l,c) in enumerate(bars):
            a.t=t; live=any(m.pos or m.pend for m in a.es)
            if a.is_ is None and t>=SPLIT: a.is_=a.e
            if a.last is not None and live:
                r=a.last//86400*86400+79200
                if r<=a.last: r+=86400
                while r<=t:
                    w=(r//86400+3)%7; n=0 if w>4 else 3 if w==2 else 1
                    for m in a.es: v=SW*n*len(m.pos); a.cash-=v; m.net-=v; m.bk-=v; [setattr(p,'sw',p.sw+SW*n) for p in m.pos]
                    r+=86400
            a.last=t
            if live and i: a.seg(bars[i-1][4],o,True)
            for m in a.es: m.bar(a,i,t,o)
            if any(m.pos or m.pend for m in a.es):
                x=o; a.mark(o); a.seg(o,o,False)
                for z in ((l,h,c) if c>=o else (h,l,c)): a.seg(x,z,False); a.mark(z); x=z
            a.e=a.eq(c); a.yr[dt.datetime.fromtimestamp(t,UTC).year if i%600==0 or i==len(bars)-1 else yy]=a.e; yy=list(a.yr)[-1]
        return dict(net=round(a.e,2),IS=round(a.is_,2),OOS=round(a.e-a.is_,2),dd=round(a.dd,2),ddAt=str(dt.datetime.fromtimestamp(a.ddt,UTC).date()),baskets=sum(m.n for m in a.es),win=sum(m.win for m in a.es),pf=round(sum(m.gp for m in a.es)/max(sum(m.gl for m in a.es),E),2))

class Trend(Eng):                                # 20/60/120 din ke vote; hamesha=True → vote nahi, hamesha 3/3 BUY
    def __init__(m,risk=75,hamesha=False,hour=7): super().__init__(); m.hr=hour; m.risk=risk; m.al=hamesha; m.dn=None; m.side=0; m.best=0; m.sl=0; m.till=0
    def flat(m,t,why):
        if why=='sl': m.till=t+5*86400
    def bar(m,a,i,t,o):
        if m.pos and (o>m.best if m.side>0 else o<m.best): m.best=o
        if t//86400==m.dn or t%86400//3600!=m.hr or (t//86400+3)%7>4: return
        m.dn=t//86400; d=DI[i]
        if d<121: return
        v=3 if m.al else sum((D[d][4]>D[d-n][4])-(D[d][4]<D[d-n][4]) for n in (20,60,120)); s=(v>0)-(v<0); u=min(10,rnd(m.risk/ATR[d]*abs(v)/3))
        if m.pos and (s!=m.side or not u):
            for p in m.pos[:]: a.shut(p,o,'vote')
        if not u or (not m.pos and t<m.till): return
        if not m.pos: m.side=s; m.best=o; m.sl=-1e9*s
        m.sl=max(m.sl,m.best-3*ATR[d]) if s>0 else min(m.sl,m.best+3*ATR[d]+SP)
        while len(m.pos)>u: a.shut(m.pos[-1],o,'vote')
        while len(m.pos)<u: (a.buy if s>0 else a.sell)(m,o,m.sl)
        for p in m.pos: p.sl=m.sl
class NYL(Eng):                                  # 8:00–9:30 NY daayra, 3 level
    def __init__(m): super().__init__(); m.d=None
    def flat(m,t,why): m.pend.clear()
    def off(m,a,o):
        for p in m.pos[:]: a.shut(p,o,'time')
        m.pend.clear()
    def bar(m,a,i,t,o):
        z=t+nyoff(t); d=z//86400; h=z%86400/3600
        if d!=m.d: m.d=d; m.hi=-1e9; m.lo=1e9; m.nb=0; m.set=False; m.off(a,o)
        if h>=16: m.off(a,o); return
        if m.set:
            if not m.pos and m.pend and (h>=14 or (bars[i-1][3]<m.lo if m.side>0 else bars[i-1][2]>m.hi)): m.pend.clear()
            return
        if (d+3)%7>4 or h<8: return
        if h<9.5: m.hi=max(m.hi,bars[i][2]); m.lo=min(m.lo,bars[i][3]); m.nb+=1; return
        m.set=True; k=DI[i]; w=m.hi-m.lo
        if k<20 or m.nb<5 or h>10 or w<=10*SP or w>.75*ATR[k] or o>=m.hi or o<=m.lo: return
        m.side=1 if o>D[k][4] else -1
        for j in range(3): m.pend.append((1,m.hi+w/2*j,m.hi+w/2*j-w) if m.side>0 else (-1,m.lo-w/2*j,m.lo-w/2*j+w+SP))
class Wall(Eng):                                 # G018; deewar=False → lot = $150/ATR; filt=False → 100 din ka ausat nahi
    def __init__(m,deewar=True,filt=True): super().__init__(); m.dw=deewar; m.f=filt; m.dn=None; m.best=m.sl=0; m.till=0; m.pk=0.0; m.w=0
    def flat(m,t,why):
        if why=='sl': m.till=t+5*86400
    def bar(m,a,i,t,o):
        e=a.eq(o); m.pk=max(m.pk,e)
        if m.pos: m.best=max(m.best,o)
        if t//86400==m.dn or t%86400//3600!=7 or (t//86400+3)%7>4: return
        m.dn=t//86400; d=DI[i]
        if d<99: return
        if m.f and D[d][4]<=sum(q[4] for q in D[d-99:d+1])/100:
            for p in m.pos[:]: a.shut(p,o,'trend')
            return
        if not m.pos:
            if t<m.till: return
            m.best=o; m.sl=-1e9
        m.sl=max(m.sl,m.best-2*ATR[d]); one=o-m.sl; room=1000-(m.pk-e)
        u=(0 if room<one else min(10,max(1,int(.3333*room/one)))) if m.dw else min(10,rnd(150/ATR[d]))
        if not u and not m.pos:
            if not m.w: m.w=t
            elif t-m.w>=20*86400: m.pk=e; m.w=0
            return
        m.w=0
        while len(m.pos)>u: a.shut(m.pos[-1],o,'budget')
        if (u>0 if not m.pos else len(m.pos)<u and sum(p.pl(o)-p.sw for p in m.pos)>0 and o>m.pos[-1].e): a.buy(m,o,m.sl)
        for p in m.pos: p.sl=m.sl
if __name__=='__main__':
    def go(n,*es):
        r=Acc(list(es)).run(); print(f"{n:44s} net {r['net']:9.2f}  21-23 {r['IS']:9.2f}  24-26 {r['OOS']:9.2f}  DD {r['dd']:8.2f} {r['ddAt']}  PF {r['pf']}  basket {r['baskets']} jeet {r['win']}",flush=True); return r
    o={'G017 (wahi niyam)':go('G017 (wahi niyam)',Trend(),NYL()),'Sirf Trend engine ($75)':go('Sirf Trend engine ($75)',Trend()),'Sirf New York engine':go('Sirf New York engine',NYL()),
       'Hamesha BUY ($75) + New York':go('Hamesha BUY ($75) + New York',Trend(hamesha=True),NYL()),'Sirf hamesha BUY ($75)':go('Sirf hamesha BUY ($75)',Trend(hamesha=True)),
       **{n:go(n,Trend(hour=h),NYL()) for h in (10,13,16,19) for n in [f'G017, trend ka faisla {h} UTC par']}}
    json.dump(o,open(os.path.join(HERE,'results/G017-check.json'),'w'),indent=1)
    w={'G018 (wahi niyam)':go('G018 (wahi niyam)',Wall()),'Bina deewar (lot = $150/ATR)':go('Bina deewar (lot = $150/ATR)',Wall(deewar=False)),'Deewar, bina 100 din filter (hamesha BUY)':go('Deewar, bina 100 din filter (hamesha BUY)',Wall(filt=False))}
    json.dump(w,open(os.path.join(HERE,'results/G018-check.json'),'w'),indent=1)
