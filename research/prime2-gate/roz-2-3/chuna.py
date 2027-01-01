import run as K,numpy as np,pandas as pd
for inst,mult,spr in(('GOLD',1.,.25),('BTC',.01,18.)):
    B,F,sm,*_=K.RB.ctx(inst);E=K.signals(B,F,3600,'BREAK',spr);a=K.sim(B,E,('A',2),spr,False);x=pd.DataFrame(a,columns=['t','r','sl','amb']);x['u']=x.r*mult;x['d']=pd.to_datetime(x.t,unit='s')+pd.Timedelta('5h30min');y=x.d.dt.year
    print(inst,{int(k):(len(g),round(100*(g.u>0).mean(),1),round(g.u.sum())) for k,g in x.groupby(y)})
    z=x[x.d>='2026-01-01'];print(' 2026 SL=target median $%.1f, bada $%.1f'%(z.sl.median()*mult,z.sl.max()*mult));z=x[x.d>='2024-07-15']
    s=m=0
    for u in z.u:s=s+1 if u<0 else 0;m=max(m,s)
    dd=z.d.dt.normalize();alld=pd.date_range(dd.min(),dd.max());alld=alld[alld.dayofweek<5] if inst=='GOLD' else alld;c=dd.value_counts().reindex(alld).fillna(0)
    print(' lagatar haar',m,'| din me signal: 0 =%.0f%%, 1 =%.0f%%, 2+ =%.0f%%'%(100*(c==0).mean(),100*(c==1).mean(),100*(c>=2).mean()),'| sabse lamba khali %d din'%z.d.diff().dt.days.max())
    for d in(1,):pass
