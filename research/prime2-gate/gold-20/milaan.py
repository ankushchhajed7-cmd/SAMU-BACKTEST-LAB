# jaanch.py ka alag logic, par Lab ka saaf M1 (band bazaar ki nakli candle hati hui) -> run.py se trade-dar-trade milaan
import os,sys,io,contextlib
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(H,'..','roz-2-3'));sys.argv=['x']
import run as K
B,F,sm,*_=K.RB.ctx('GOLD');E=K.signals(B,F,3600,'BREAK',.25)
src=open(os.path.join(H,'jaanch.py')).read();i=src.index('for f in sorted');j=src.index('M.sort();')
M=list(zip(B.t.tolist(),B.o.tolist(),B.h.tolist(),B.l.tolist(),B.c.tolist()))
g={'__file__':os.path.join(H,'jaanch.py')};exec(src[:i]+src[j:].replace('M.sort();','M.extend(MM);M.sort();'),{**g,'MM':M,'__name__':'x'},g) if False else exec(compile(src[:i]+'M.extend(MM)\n'+src[j:],'jaanch','exec'),(g:={**g,'MM':M}))
for sl in(20,40):
    a=K.sim(B,E,('$',20,sl),.25,False);r=g['go'](20,sl);A={int(x[0]):x[1] for x in a};R={x[0]:x[2] for x in r};s=A.keys()&R.keys()
    print('SL',sl,'run.py',len(A),'jaanch',len(R),'same',len(s),'P/L alag',sum(abs(A[k]-R[k])>.01 for k in s))
