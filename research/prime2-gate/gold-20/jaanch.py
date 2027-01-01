# alag code: seedha CSV se, minute-dar-minute loop. TP $20 / SL $40, aur samay 7-23 IST wala roop
import gzip,glob,os,datetime as dt,sys
H=os.path.dirname(os.path.abspath(__file__));M=[]
for f in sorted(glob.glob(os.path.join(H,'..','..','..','data','dukascopy','XAUUSD_M1_*.csv.gz'))):
    L=gzip.open(f,'rt').read().strip().split('\n');h=L[0].split('\t');ix=[h.index(k) for k in('time','bo','bh','bl','bc')]
    for l in L[1:]:
        v=l.split('\t');t=int(v[ix[0]])
        if t<1782864000:M.append((t,*(float(v[i]) for i in ix[1:])))
M.sort();S=.25
def go(TP,SL,ghante=None,night_hold=True):
    h1=[];h4=[];cur=None;c4=None;up=dn=None;tr=0;pos=None;lv=None;out=[]
    c4s=[];bu=bd=use=None
    for t,o,h,l,c in M:
        k=t//3600
        if cur is None or k!=cur[0]:
            if cur is not None:
                h1.append((cur[2],cur[3]))
                if len(h1)>20:h1.pop(0)
            q=t//14400
            if c4 is None or q!=c4[0]:
                if c4 is not None:
                    c4s.append(c4[1])
                    if len(c4s)>20:c4s.pop(0)
                    if len(c4s)==20:
                        m=sum(c4s)/20;sd=(sum((x-m)**2 for x in c4s)/20)**.5;u,d=m+2*sd,m-2*sd
                        if bu is not None:
                            tr=1 if c4[1]>bu else -1 if c4[1]<bd else tr
                            if tr>0 and d<bd:d=bd
                            if tr<0 and u>bu:u=bu
                        bu,bd=u,d
                c4=[q,c]
            cur=[k,o,h,l,c];lv=(max(x[0] for x in h1),min(x[1] for x in h1)) if len(h1)==20 else None
        else:cur[2]=max(cur[2],h);cur[3]=min(cur[3],l);cur[4]=c
        c4[1]=c;new=False
        tuta=lv and tr and use!=k and (h>=lv[0] if tr>0 else l<=lv[1])   # is ghante ka pehla tootna hi signal
        if tuta:use=k
        if tuta and pos is None:
            ok=ghante is None or ghante[0]<=dt.datetime.utcfromtimestamp(t+19800).hour<ghante[1]
            if ok and tr>0 and h>=lv[0]:p=max(lv[0],o)+S;pos=(1,p,t);new=True
            elif ok and tr<0 and l<=lv[1]:p=min(lv[1],o);pos=(-1,p,t);new=True
        if pos:
            d,p,t0=pos;hi,lo,op=(h,l,o) if d>0 else (h+S,l+S,o+S)
            sl,tp=p-d*SL,p+d*TP
            if (lo<=sl if d>0 else hi>=sl):x=op if (not new and (op-sl)*d<0) else sl;out.append((t0,d,(x-p)*d,t));pos=None
            elif (hi>=tp if d>0 else lo<=tp):out.append((t0,d,TP,t));pos=None
    return out
CUT=1721001600
for nm,a in(('TP20 SL40 24 ghante',(20,40)),('TP20 SL20 24 ghante',(20,20)),('TP20 SL40 7-23 IST',(20,40,(7,23))),('TP20 SL20 7-23 IST',(20,20,(7,23)))):
    r=go(*a)
    for lab,z in(('2021-Jul24',[x for x in r if x[0]<CUT]),('baad',[x for x in r if x[0]>=CUT])):
        e=pk=dd=0;run=mr=0
        for x in z:
            e+=x[2];pk=max(pk,e);dd=max(dd,pk-e);run=run+1 if x[2]<0 else 0;mr=max(mr,run)
        hd=sorted((x[3]-x[0])/3600 for x in z);b=[x for x in z if x[1]>0];s=[x for x in z if x[1]<0];w=lambda q:100*sum(x[2]>0 for x in q)/max(1,len(q))
        days=len({(x[0]+19800)//86400 for x in z});print(f"{nm:22s} {lab:10s} {len(z)} trade jeet {w(z):.1f}% ${e:+.0f} DD {dd:.0f} lagatar haar {mr} | hold median {hd[len(hd)//2]:.0f}h 90% {hd[int(.9*len(hd))]:.0f}h | BUY {len(b)} {w(b):.0f}% ${sum(x[2] for x in b):+.0f} SELL {len(s)} {w(s):.0f}% ${sum(x[2] for x in s):+.0f} | signal wale din {days}")
