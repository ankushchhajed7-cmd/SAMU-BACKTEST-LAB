# python3 dup.py old.csv new.csv [new50.csv] — ek hi second me, ek hi taraf, 20 ke andar ke entry wale trade = "ek bhaav par double"
import csv, sys
from collections import defaultdict
def load(p): return [dict(r, open=int(r['open']), entry=float(r['entry']), pl=float(r['pl'])) for r in csv.DictReader(open(p))]
def stats(T):
    net = pk = dd = 0
    for t in sorted(T, key=lambda t: int(t['close'])): net += t['pl']; pk = max(pk, net); dd = max(dd, pk - net)
    g = defaultdict(list)
    for t in T: g[(t['open'] // 2, t['side'])].append(t)
    extra = sum(len(v) - 1 for v in g.values() if len(v) > 1 and max(x['entry'] for x in v) - min(x['entry'] for x in v) < 40)
    win = sum(1 for t in T if t['pl'] > 0)
    return len(T), net, dd, extra, 100 * win / max(1, len(T))
alt = sys.argv[4] if len(sys.argv) > 4 else '?'
for nm, p in zip(('purana', 'naya (default)', f'naya (InpSamePx {alt})'), sys.argv[1:4]):
    n, net, dd, ex, w = stats(load(p))
    print(f'{nm}: {n} trade, net ${net:.2f}, DD ${dd:.2f}, jeet {w:.1f}%, ek saath double/triple bhare (extra trade): {ex}')
