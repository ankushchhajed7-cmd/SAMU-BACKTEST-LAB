# Alag Python code se ek setting ki jaanch (bt.mjs ka code nahi chhua): 3 EMA (E3A) + TP 3 ATR / SL 1.5 ATR, US OIL Exness swap.
# Chalaana: node research/ema-9-21-50/dump.mjs OIL-13Y 240 /tmp/oil4h.csv && python3 -I research/ema-9-21-50/check.py /tmp/oil4h.csv
import sys, csv, datetime as dt
rows = list(csv.DictReader(open(sys.argv[1])))
t = [float(r['t']) for r in rows]; o = [float(r['o']) for r in rows]; h = [float(r['h']) for r in rows]; l = [float(r['l']) for r in rows]; c = [float(r['c']) for r in rows]
n = len(c); SP, UV, SWS = 0.014, 10, -0.449
def ema(v, p):  # grid-30 jaisa: pehla bhaav se shuru, p ke baad maanya
    out, e, k = [None] * len(v), None, 2 / (p + 1)
    for i, x in enumerate(v):
        e = x if e is None else e + k * (x - e)
        if i >= p: out[i] = e
    return out
def atr(p=14):  # Wilder
    out, a = [None] * n, 0.0
    for i in range(n):
        tr = h[i] - l[i] if i == 0 else max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1]))
        if i < p:
            a += tr / p
            if i == p - 1: out[i] = a
        else:
            a += (tr - a) / p; out[i] = a
    return out
e9, e21, e50, A = ema(c, 9), ema(c, 21), ema(c, 50), atr()
DAY, HR = 86400000, 3600000
def nights(E, X):
    k, r = 0, (E // DAY) * DAY + 22 * HR
    while r < X:
        if r > E:
            wd = dt.datetime.fromtimestamp(r / 1000, dt.timezone.utc).weekday()  # Mon 0 … Fri 4
            k += 3 if wd == 4 else (0 if wd >= 5 else 1)
        r += DAY
    return k
pos, pnl = None, []
def close(px, T):
    global pos
    d, E, T0 = pos['d'], pos['e'], pos['T']
    pnl.append((px - E if d == 1 else E - px) * UV + (nights(T0, T) * SWS if d == -1 else 0)); pos = None
for i in range(1, n):
    if pos:
        d = pos['d']
        if d == 1:
            if o[i] <= pos['sl']: close(o[i], t[i])
            elif l[i] <= pos['sl']: close(pos['sl'], t[i] + 2 * HR)
            elif h[i] >= pos['tp']: close(max(o[i], pos['tp']) if o[i] >= pos['tp'] else pos['tp'], t[i] + 2 * HR)
        else:
            if o[i] + SP >= pos['sl']: close(o[i] + SP, t[i])
            elif h[i] + SP >= pos['sl']: close(pos['sl'], t[i] + 2 * HR)
            elif l[i] + SP <= pos['tp']: close(o[i] + SP if o[i] + SP <= pos['tp'] else pos['tp'], t[i] + 2 * HR)
    if i + 1 >= n or e50[i - 1] is None or A[i] is None: continue
    if pos: continue
    up = e9[i] > e21[i] and not e9[i - 1] > e21[i - 1]
    dn = e9[i] < e21[i] and not e9[i - 1] < e21[i - 1]
    sig = 1 if (up and c[i] > e50[i]) else (-1 if (dn and c[i] < e50[i]) else 0)
    if sig:
        E = o[i + 1] + SP if sig == 1 else o[i + 1]
        pos = {'d': sig, 'e': E, 'T': t[i + 1], 'sl': E - sig * 1.5 * A[i], 'tp': E + sig * 3 * A[i]}
if pos: close(c[-1] if pos['d'] == 1 else c[-1] + SP, t[-1])
print('trades', len(pnl), 'net', round(sum(pnl), 2), 'win%', round(100 * sum(1 for x in pnl if x > 0) / len(pnl), 2))
