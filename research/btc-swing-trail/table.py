# out/results-1s.jsonl -> table (python3 -I table.py)
import json, collections, sys
p = sys.argv[1] if len(sys.argv) > 1 else 'out/results-1s.jsonl'
R = [json.loads(l) for l in open(p)]; rnd = collections.defaultdict(list)
for r in R:
    if r['name'].startswith('RND'): rnd[r['name']].append(r); continue
    if r['name'].startswith('GRID'): continue
    print(f"{r['name']:34} sp{r['spread']:<4} n{r['n']:6} net{r['net']:9.2f} avg{r['avg']:8.4f} win{r['win']:5.1f} pf{r['pf']:6.3f} dd{r['dd']:8.2f} aw{r['avgWin']:5.2f} al{r['avgLoss']:6.2f} w{r['worst']:7.2f} ls{r['maxls']:3} hold{r['holdMin']:6.1f} halt{r['halt']:4} yr", {k: v[1] for k, v in r['year'].items()}, 'tf', {k: v[1] for k, v in r['tf'].items()})
for k, v in rnd.items():
    a = [x['net'] for x in v]; print(k, 'avg/trade', round(sum(a) / sum(x['n'] for x in v), 4), 'net avg', round(sum(a) / len(a), 1), 'min', min(a), 'max', max(a))
print('GRID lat, spread 7: net (DD)')
G = {(r['sl'], r['td']): r for r in R if r['name'].startswith('GRID')}
if G:
    S = sorted({k[0] for k in G}); T = sorted({k[1] for k in G}); print('SL\\TR ' + ''.join(f'{t:>16g}' for t in T))
    for s in S: print(f'{s:<6g}' + ''.join(f"{G[s, t]['net']:9.0f} ({G[s, t]['dd']:4.0f})" for t in T))
