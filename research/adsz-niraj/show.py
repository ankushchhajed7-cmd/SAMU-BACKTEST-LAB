import json,sys
for sym in ['BTC','GOLD']:
    d=json.load(open(f'research/adsz-niraj/results-{sym}.json'))
    print(f"\n## {sym}  {d['from'][:10]} -> {d['to'][:10]}")
    for part in ['A_off','A_htf4h','B_zoneLimit','C_off','C_htf4h','D_control']:
        print(f"\n### {part}\n|group|exit|n|win%|rnd win%|net|rnd net (worst..best)|beat/20|PF|DD|2025|2026|")
        print("|---|---|---|---|---|---|---|---|---|---|---|---|")
        for g,v in d[part].items():
            for e,x in v.items():
                if not isinstance(x,dict): continue
                r=x['real']; a=x['random']
                if not r.get('n'): print(f"|{g}|{e}|0|"); continue
                y=r['byYear']; f=lambda k: f"{y[k]['net']} ({y[k]['n']})" if k in y else '-'
                print(f"|{g}|{e}|{r['n']}|{r['win']}|{a.get('win')}|{r['net']}|{a.get('net')} ({a.get('netWorst')}..{a.get('netBest')})|{a.get('beat')}|{r['pf']}|{r['maxDD']}|{f('2025')}|{f('2026')}|")
