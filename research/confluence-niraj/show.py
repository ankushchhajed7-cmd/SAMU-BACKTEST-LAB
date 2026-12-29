# Natije ki chhoti table: python3 -I research/confluence-niraj/show.py results-BTC.json
import json, sys
d = json.load(open(sys.argv[1]))
print(d['from'], '->', d['to'], 'spread', d['spread'])
for k in ['off', 'htf4h']:
    r = d[k]; print(f"\n== {k}: signals {r['signals']} (BUY {r['buys']}), din {r['days']}")
    for e in ['TP1', 'TP2', 'TP3', 'MY']:
        x = r[e]; R = x['real']; Q = x['random']; U = x['ulta']
        yr = ' '.join(f"{y}:{v['win']}%/{v['net']}" for y, v in R['byYear'].items())
        ryr = ' '.join(f"{y}:{v['win']}%/{v['net']}" for y, v in Q['byYear'].items())
        print(f"{e:4s} REAL n{R['n']} win {R['win']} net {R['net']} PF {R['pf']} DD {R['maxDD']} /din {R['perDay']} avgR {R.get('avgR')} amb {R['amb']} | {yr}")
        print(f"     RAND win {Q['win']} net {Q['net']} PF {Q['pf']} DD {Q['maxDD']} (net {Q['netWorst']}..{Q['netBest']}) | {ryr}")
        print(f"     ULTA win {U['win']} net {U['net']} PF {U['pf']}")
        if 'chart' in x:
            C = x['chart']; L = x['chartLvl']
            print(f"     CHART(close[1], spread 0) win {C['win']} net {C['net']} PF {C['pf']} | chhape bhaav + asli entry win {L['win']} net {L['net']} PF {L['pf']} | R median ${x['riskMedianUsd']} spread {x['spreadPctOfRisk']}% of R")
