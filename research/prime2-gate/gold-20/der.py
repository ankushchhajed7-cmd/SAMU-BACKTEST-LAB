# signal der se mile to: jaanch har 15 min (:04 :19 :34 :49), message +2 min, user +`der` min me market par. Target $20 (apni entry se), 4H palte to EXIT (wo bhi utni hi der se).
# Sirf 7-23 IST me naya signal. Jaanch ke waqt tak bhaav signal ke target ko chhoo chuka ho to signal chhoda.
import os,sys,numpy as np,pandas as pd
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(H,'..','roz-2-3'));sys.argv=['x']
import run as K
B,F,sm,*_=K.RB.ctx('GOLD');S=.25;n=len(B.t);E=K.signals(B,F,3600,'BREAK',S);f4=F['H4'];D=K.L.bbdir(f4.c.values);tc=f4.tc.values
def check(t):   # agli jaanch ka samay
    m=t//60;k=m//15*15+4
    while k<=m:k+=15
    return k*60
def go(der,ghante=True,turant=False):
    T=[];busy=-1;miss=0
    for j,dr,p,a in E:
        if B.t[j]<=busy:continue
        if turant:i,e=j,p
        else:
            c=check(B.t[j]);h=((c+19800)//3600)%24
            if ghante and not 7<=h<23:continue
            ci=np.searchsorted(B.t,c)
            if ci>=n:break
            hit=(B.h[j:ci]>=p+20).any() if dr>0 else (B.l[j:ci]+S<=p-20).any()
            if hit:miss+=1;busy=c;continue
            i=np.searchsorted(B.t,c+(2+der)*60)
            if i>=n or B.t[i]-c>7200:continue
            e=B.o[i]+(S if dr>0 else 0)
        u=tc[(D==-dr)&(tc>B.t[i])];x=(check(u[0])+(2+der)*60 if not turant else u[0]) if len(u) else B.t[-1];xi=min(np.searchsorted(B.t,x),n-1);t=e+dr*20
        h=B.h[i:xi]>=t if dr>0 else B.l[i:xi]+S<=t
        if h.any():q=i+int(np.argmax(h));r=20.
        else:q=xi;r=(B.o[xi]+(0 if dr>0 else S)-e)*dr
        T.append((B.t[i],r));busy=B.t[q]
    T=np.array(T);a,b=T[T[:,0]<K.CUT][:,1],T[T[:,0]>=K.CUT][:,1];cu=np.cumsum(T[:,1]);dd=(np.maximum.accumulate(np.r_[0,cu])[1:]-cu).max();wk=(B.t[-1]-K.CUT)/604800
    return f'{len(a)} trade {100*(a>0).mean():.0f}% ${a.sum():+.0f} | {len(b)} trade ({len(b)/wk:.1f}/hafta) {100*(b>0).mean():.0f}% ${b.sum():+.0f} | DD ${dd:.0f} | sabse bura ${T[:,1].min():.0f} | signal chhoda {miss}'
print('turant (backtest wala)     ',go(0,turant=True))
for d in(0,3,10,20):print(f'jaanch 15 min + user {d:2d} min  ',go(d))
