# Backtest ke trade me stop order apne level se kitni door bhara (0.01 lot, BTC $). Muqabla: Ankush ke asli Exness account ke 71 BTC stop order (slip-real.json)
# python3 -I slip.py events.csv trades.csv.gz
import sys, csv, gzip, bisect, collections, statistics as st
SP = 7.0; ev = collections.defaultdict(list)
for at, tf, hl, px, _ in csv.reader(open(sys.argv[1])): ev[tf, 'BUY' if hl == 'H' else 'SELL'].append((int(at), float(px)))
for f in sys.argv[2:]:
    v = []; miss = 0
    for t in csv.DictReader(gzip.open(f, 'rt')):
        o, p, s = int(t['open']), float(t['entry']), t['side']; L = ev[t['tf'], s]
        i = bisect.bisect_left(L, (o - 72 * 3600, 0)); j = bisect.bisect_right(L, (o, 1e12))
        c = [(p - x if s == 'BUY' else x - p) for _, x in L[i:j]]; c = [x for x in c if -60 < x < 400]
        if c: v.append(min(c, key=abs))
        else: miss += 1
    v.sort(); print(f.split('/')[-1], len(v), 'trade | avg', round(sum(v) / len(v), 2), 'median', round(st.median(v), 2), 'p75', round(v[len(v) * 3 // 4], 1), 'p90', round(v[len(v) * 9 // 10], 1), 'max', round(v[-1], 1), '| level nahi mila', miss)
