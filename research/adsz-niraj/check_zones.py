# Alag Python jaanch: ADSZ zone ke level (din + hafta) zones.mjs se milao. Chalao: python3 -I check_zones.py <dump.json> <m1 csv.gz...>
import sys, gzip, json, math, datetime as dt
dump = json.load(open(sys.argv[1])); sym = dump['sym']
rows = []; last = -1
for f in sys.argv[2:]:
    op = gzip.open if f.endswith('.gz') else open
    for line in op(f, 'rt'):
        if not line[:1].isdigit(): continue
        p = line.replace('\t', ',').split(','); t = int(float(p[0]))
        if t <= last: continue
        o, h, l, c = map(float, p[1:5])
        if not (o > 0 and h > 0 and l > 0 and c > 0): continue
        if h == l and o == c and rows and c == rows[-1][4]: continue
        rows.append((t, o, h, l, c)); last = t
# nakli 00:00 candle hatao (run.mjs jaisa)
rows = [r for i, r in enumerate(rows) if not (i + 1 < len(rows) and r[2] == r[3] and dt.datetime.utcfromtimestamp(r[0]).hour == 0 and rows[i + 1][0] - r[0] > 6 * 3600)]
def dkey(t):
    d = t // 86400
    if sym == 'GOLD' and dt.datetime.utcfromtimestamp(t).weekday() == 6: d += 1
    return d
def agg(keyf):
    out = []
    for t, o, h, l, c in rows:
        k = keyf(t)
        if not out or out[-1][0] != k: out.append([k, o, h, l, c])
        else: out[-1][2] = max(out[-1][2], h); out[-1][3] = min(out[-1][3], l); out[-1][4] = c
    return out
def atr(bars, n):
    res = []; s = None; acc = []
    for i, b in enumerate(bars):
        tr = b[2] - b[3] if i == 0 else max(b[2] - b[3], abs(b[2] - bars[i-1][4]), abs(b[3] - bars[i-1][4]))
        if len(acc) < n:
            acc.append(tr); s = sum(acc) / n if len(acc) == n else None
        else: s = (s * (n - 1) + tr) / n
        res.append(s)
    return res
D = agg(dkey); W = agg(lambda t: (dkey(t) + 3) // 7)
da, wa = atr(D, 20), atr(W, 5); widx = {b[0]: i for i, b in enumerate(W)}
bad = 0; n = 0
for k, v in dump['days'].items():
    k = int(k); i = next((j for j, b in enumerate(D) if b[0] == k), None)
    sd = 0.69 * da[i - 1]; o = D[i][1]
    wi = widx[(k + 3) // 7]; sw = 0.68 * wa[wi - 1]; ow = W[wi][1]
    exp = {'DS': o - sd, 'DW': o - sd / (2 * math.sqrt(2)), 'WS': ow - sw, 'WW': ow - sw / (2 * math.sqrt(2))}
    for lay, mid in v.items():
        n += 1
        if abs(mid - exp[lay]) > 1e-6 * max(1, abs(mid)): bad += 1; print('DIFF', k, lay, mid, exp[lay])
print(f'{sym}: {n} zone level jaanche, {bad} alag')
