# Alag Python ginti (bt.mjs ka code nahi): 30m DEMA 5/13/50, 3A, SL 2 ATR + trail 2 ATR, 4h EMA50 filter. python3 -I research/ema-daily/check.py
import gzip, sys, os, math
from datetime import datetime, timezone
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def load(sym):
    rows, prev = [], None
    for line in gzip.open(f'{ROOT}/data/dukascopy-m1/{sym}_M1.csv.gz', 'rt'):
        p = line.strip().split(',')
        try: t, o, h, l, c = int(p[0]), *map(float, p[1:5])
        except Exception: continue
        if h == l and o == c and c == prev: continue
        rows.append((t, o, h, l, c)); prev = c
    return [r for i, r in enumerate(rows) if not (r[2] == r[3] and r[0] % 86400 // 3600 == 0 and i + 1 < len(rows) and rows[i + 1][0] - r[0] > 21600)]
def bars(R, sec):
    out = {}
    for t, o, h, l, c in R:
        k = t - t % sec
        if k in out: b = out[k]; b[1] = max(b[1], h); b[2] = min(b[2], l); b[3] = c
        else: out[k] = [o, h, l, c]
    return [(k, *v) for k, v in out.items()]
def ema(v, n):
    r, e = [], None
    for x in v: e = x if e is None else e + 2 / (n + 1) * (x - e); r.append(e)
    return r
def dema(v, n): a = ema(v, n); b = ema(a, n); return [2 * x - y for x, y in zip(a, b)]
def go(sym, uv, sp, swS):
    R = load(sym); H = bars(R, 1800); G = bars(R, 14400); c = [b[4] for b in H]; a, b, d = dema(c, 5), dema(c, 13), dema(c, 50); ge = ema([x[4] for x in G], 50)
    tr = [H[0][2] - H[0][3]] + [max(H[i][2], H[i - 1][4]) - min(H[i][3], H[i - 1][4]) for i in range(1, len(H))]; A = [None] * len(H); A[13] = sum(tr[:14]) / 14
    for i in range(14, len(H)): A[i] = (A[i - 1] * 13 + tr[i]) / 14
    cut = datetime(2026, 7, 1, tzinfo=timezone.utc).timestamp(); pos = None; T = []; gi = -1
    def close(px, t):
        nights, r = 0, int(pos['t'] // 86400) * 86400 + 79200
        while r < t:
            wd = datetime.fromtimestamp(r, timezone.utc).weekday()
            if r > pos['t']: nights += 3 if wd == 4 else 0 if wd > 4 else 1
            r += 86400
        T.append(((px - pos['e']) if pos['d'] > 0 else (pos['e'] - px)) * uv + (nights * swS if pos['d'] < 0 else 0))
    for i in range(51, len(H)):
        t, o, h, l, cl = H[i]
        if pos:
            if pos['d'] > 0 and l <= pos['sl']: close(min(o, pos['sl']), t + (0 if o <= pos['sl'] else 900)); pos = None
            elif pos and pos['d'] < 0 and h + sp >= pos['sl']: close(max(o + sp, pos['sl']), t + (0 if o + sp >= pos['sl'] else 900)); pos = None
        if i + 1 >= len(H): break
        if pos:
            if pos['d'] > 0: pos['b'] = max(pos['b'], h); pos['sl'] = max(pos['sl'], pos['b'] - 2 * A[i])
            else: pos['b'] = min(pos['b'], l + sp); pos['sl'] = min(pos['sl'], pos['b'] + 2 * A[i])
        while gi + 1 < len(G) and G[gi + 1][0] + 14400 <= t + 1800: gi += 1
        if pos is None and H[i + 1][0] >= cut:
            up, dn = a[i] > b[i] and a[i - 1] <= b[i - 1], a[i] < b[i] and a[i - 1] >= b[i - 1]; big = G[gi][4] - ge[gi]
            s = 1 if up and cl > d[i] and big > 0 else -1 if dn and cl < d[i] and big < 0 else 0
            if s: no = H[i + 1][1]; e = no + sp if s > 0 else no; pos = dict(d=s, e=e, sl=e - s * 2 * A[i], b=no if s > 0 else no + sp, t=H[i + 1][0])
    if pos: close(H[-1][4] + (sp if pos['d'] < 0 else 0), H[-1][0])
    return len(T), round(sum(T), 2), sum(x > 0 for x in T)
bad = 0
for sym, uv, sp, sw, want in (('USOIL', 10, 0.014, -0.449, (142, 62.51)), ('XAUUSD', 1, 0.20, 0, (146, 273.10))):
    n, net, w = go(sym, uv, sp, sw); ok = n == want[0] and abs(net - want[1]) < 0.05; bad += not ok; print('PASS' if ok else 'FAIL', sym, n, 'trade', net, 'jeet', w, '| bt.mjs', want)
sys.exit(bad)
