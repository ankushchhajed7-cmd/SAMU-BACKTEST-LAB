"""Council: kuch milan (पक्का + filter, ULTA). Chalao: python3 research/council-agents/combos.py rows.jsonl (SP env)"""
import json,sys
sys.argv=['x',sys.argv[1]]
exec(open('research/council-agents/analyze.py').read().split("ALL = lambda r: True")[0])
OK=lambda r:r['q']=='ok'
tests={
 'पक्का + kal ka high/low toota (saath)':(lambda r:OK(r) and r['pdhl']==r['d'],lambda r:r['d']),
 'पक्का ULTA + 2ATR+ chaal':(lambda r:OK(r) and r['r60']*r['d']>=2,lambda r:-r['d']),
 'पक्का ULTA + khincha |%B|>=1':(lambda r:OK(r) and abs(r['bb'])>=1,lambda r:-r['d']),
 'kal ka high/low toota + 4H saath':(lambda r:r['pdhl']!=0 and r['h4e50']==r['pdhl'],lambda r:r['pdhl']),
 'kal ka high/low toota + 4H ulta':(lambda r:r['pdhl']!=0 and r['h4e50']==-r['pdhl'],lambda r:r['pdhl']),
}
for k,(s,f) in tests.items():
  a=stat([r for r in R if per(r)=='A' and s(r)],f); b=stat([r for r in R if per(r)=='B' and s(r)],f)
  print(f"{k:42s}", a and (a['n'],a['win'],a['rand'],a['edge'],a['s6'],a['s6rand']), '||', b and (b['n'],b['win'],b['rand'],b['edge'],b['s6'],b['s6rand']))
