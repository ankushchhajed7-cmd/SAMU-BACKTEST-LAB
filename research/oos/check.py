# R01 ki alag ginti: selection + 9 pareeksha saal, ema4h.json ke ank se jod
import json, os
d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ema4h.json')))['main']; r = d['rows']
s = round(sum(x['exam']['net'] for x in r), 2); print('jod', s, '=', d['all']['net'], '| plus saal', sum(x['exam']['net'] > 0 for x in r), '| pichhle 4 (2023–26)', round(sum(x['exam']['net'] for x in r[-4:]), 2), '| trade', sum(x['exam']['n'] for x in r)); assert abs(s - d['all']['net']) < 0.05
