# python3 research/grid-30/check-g012.py  -> results/G012-check.json
# G012 ki alag ginti (engine.mjs ka code istemaal nahi) + sawaal: kamai idea ki hai ya sirf gold ki tezi ki?
# Ye sirf jaanch hai: G012 ke niyam in ankon se nahi badle. LOCK (1 Jul 2026 se) ka data yahan bhi nahi padha jaata.
import gzip, json, os, datetime as dt
HERE=os.path.dirname(os.path.abspath(__file__))
R=os.path.join(HERE,'../../data/dukascopy/XAUUSD_M1_%d.csv.gz')
LOCK=int(dt.datetime(2026,7,1,tzinfo=dt.timezone.utc).timestamp()); SPLIT=int(dt.datetime(2024,1,1,tzinfo=dt.timezone.utc).timestamp())
bars=[]; pc=None
for y in range(2021,2027):
    with gzip.open(R%y,'rt') as f:
        next(f)
        for ln in f:
            p=ln.rstrip('\n').split('\t')
            if len(p)<5: continue
            t=int(p[0])
            if t>=LOCK: break
            o,h,l,c=map(float,p[1:5])
            if h==l and o==c and c==pc: continue
            bars.append((t,o,h,l,c)); pc=c
# Nakli candle (bazaar band, 00:00 UTC, sapaat, aage 6 ghante khaali) hatao: 25 Dec 2026 se official data
nraw=len(bars); bars=[b for i,b in enumerate(bars) if not (i+1<nraw and b[2]==b[3] and (b[0]%86400)//3600==0 and bars[i+1][0]-b[0]>21600)]
def run(spread=0.2,risk=150,n1=20,trail=3,cool=5,maxu=10,hour=7,longonly=False,shortonly=False,always=False):
    # daily candles, day starts 22:00 UTC
    days=[]; cur=None
    for t,o,h,l,c in bars:
        k=(t+7200)//86400
        if k!=cur: days.append([k*86400-7200+86400,o,h,l,c]); cur=k
        else:
            d=days[-1]; d[2]=max(d[2],h); d[3]=min(d[3],l); d[4]=c
    atr=[None]*len(days); s=0
    for i,d in enumerate(days):
        tr=d[2]-d[3] if i==0 else max(d[2],days[i-1][4])-min(d[3],days[i-1][4])
        if i<14:
            s+=tr/14
            if i==13: atr[i]=s
        else: s=s+(tr-s)/14; atr[i]=s
    ns=[round(n1*m) for m in (1,3,6)]
    side=0; pos=[]; sl=best=0; until=0; cash=0; ptr=-1; done=None; peak=mdd=0; ddt=0; lastt=bars[0][0]
    legs={1:0.0,-1:0.0}; hedge=0; nb=0; atSplit=None; stops=0
    def eq(b): return cash+sum((b-e) if side>0 else (e-b-spread) for e in pos)
    def close_all(b):
        nonlocal cash,pos,nb
        pl=sum((b-e) if side>0 else (e-b-spread) for e in pos); cash+=pl; legs[side]+=pl; pos=[]; nb+=1
    for t,o,h,l,c in bars:
        if atSplit is None and t>=SPLIT: atSplit=eqlast
        if pos:
            r=(lastt-79200)//86400*86400+79200+86400
            while r<=t:
                w=(r//86400+3)%7 # 0=Mon
                n=0 if w>=5 else 3 if w==2 else 1
                v=0.30*n*len(pos); cash-=v; legs[side]-=v; r+=86400
        lastt=t
        if pos:   # gap at open
            if (side>0 and o<=sl+1e-9) or (side<0 and o+spread>=sl-1e-9):
                close_all(o); until=t+cool*86400; stops+=1
        if pos: best=max(best,o) if side>0 else min(best,o)
        dn=t//86400; hh=(t%86400)//3600; w=(dn+3)%7
        if hh==hour and dn!=done and w<5:
            done=dn
            while ptr+1<len(days) and days[ptr+1][0]<=t: ptr+=1
            if ptr>=ns[2]+1:
                C=days[ptr][4]; v=sum((C>days[ptr-n][4])-(C<days[ptr-n][4]) for n in ns); a=atr[ptr]
                if always: v=3
                if longonly and v<0: v=0
                if shortonly and v>0: v=0
                sg=(v>0)-(v<0); u=min(maxu,int(risk/a*abs(v)/3+0.5))
                if pos and (sg!=side or u==0): close_all(o)
                if u and (pos or t>=until):
                    if not pos: side=sg; best=o; sl=None
                    z=best-trail*a if side>0 else best+trail*a+spread
                    sl=z if sl is None else (max(sl,z) if side>0 else min(sl,z))
                    while len(pos)>u:
                        e=pos.pop(); pl=(o-e) if side>0 else (e-o-spread); cash+=pl; legs[side]+=pl
                    while len(pos)<u: pos.append(o+spread if side>0 else o)
        if pos:
            if side>0 and l<=sl:
                b=min(sl,o); close_all(b); until=t+cool*86400; stops+=1
            elif side<0 and h+spread>=sl:
                b=max(sl-spread,o); close_all(b); until=t+cool*86400; stops+=1
        # DD on candle path
        for b in ((o,l,h,c) if c>=o else (o,h,l,c)):
            e=eq(b)
            if e>peak: peak=e
            elif peak-e>mdd: mdd=peak-e; ddt=t
        eqlast=eq(c)
    net=eqlast
    return dict(net=round(net,2),IS=round(atSplit,2),OOS=round(net-atSplit,2),dd=round(mdd,2),ddAt=dt.datetime.fromtimestamp(ddt,dt.timezone.utc).date().isoformat(),baskets=nb,stops=stops,buy=round(legs[1],2),sell=round(legs[-1],2),openn=len(pos))
if __name__=='__main__':
    T=[('G012 (wahi niyam)',{}),('Hamesha BUY, wahi lot aur SL',dict(always=True)),('Hamesha BUY, wahi lot, SL nahi',dict(always=True,trail=999)),('Sirf BUY vote',dict(longonly=True)),('Sirf SELL vote',dict(shortonly=True)),
       ('Faisla 03 UTC',dict(hour=3)),('Faisla 10 UTC',dict(hour=10)),('Faisla 13 UTC',dict(hour=13)),('Faisla 16 UTC',dict(hour=16)),('Faisla 19 UTC',dict(hour=19)),
       ('Risk $112.5',dict(risk=112.5)),('Risk $187.5',dict(risk=187.5)),('Max 0.05 lot',dict(maxu=5)),('Spread 0.60',dict(spread=0.6))]
    print('nakli candle hati:',nraw-len(bars)); out={}
    for n,k in T:
        out[n]=run(**k); r=out[n]; print(f"{n:32s} net {r['net']:9.0f}  21-23 {r['IS']:7.0f}  24-26 {r['OOS']:7.0f}  DD {r['dd']:6.0f}  buy {r['buy']:.0f} sell {r['sell']:.0f}  baskets {r['baskets']}")
    json.dump(out,open(os.path.join(HERE,'results/G012-check.json'),'w'),indent=1)
