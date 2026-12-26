# Alag Python se jaanch: bt.c ki har trade dobara gino (ZigZag bhi alag: har candle band hone par pichhli 700 candle par poora MT5 ZigZag).
# python3 -I check.py data.bin <from> <to> trades.csv <sl> <trail>
import sys, csv
import numpy as np
f, t0, t1, tr, SL, TR = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], float(sys.argv[5]), float(sys.argv[6])
SP, DAY = 7.0, 5.0
if len(sys.argv) > 7:   # tick file
    k = np.fromfile(f, dtype=[('t', '<u4'), ('ms', '<u2'), ('z', '<u2'), ('p', '<f4')]); a = {'t': k['t'], 'o': k['p'], 'h': k['p'], 'l': k['p'], 'c': k['p']}
else: a = np.fromfile(f, dtype=[('t', '<u4'), ('o', '<f4'), ('h', '<f4'), ('l', '<f4'), ('c', '<f4')])
T = a['t'].astype(np.int64)

def bars(tf):
    b = T // tf * tf; s = np.flatnonzero(np.r_[True, b[1:] != b[:-1]])
    return b[s], np.maximum.reduceat(a['h'], s).astype(float), np.minimum.reduceat(a['l'], s).astype(float), T[np.r_[s[1:], len(T) - 1]]

def zz(H, L, D=12, dev=0.05, B=3):
    n = len(H); hm = [0.0] * n; lm = [0.0] * n; ll = lh = 0.0
    for i in range(D - 1, n):
        v = min(L[i - D + 1:i + 1])
        if v == ll: v = 0
        else:
            ll = v
            if L[i] - v > dev: v = 0
            else:
                for k in range(1, B + 1):
                    if lm[i - k] and lm[i - k] > v: lm[i - k] = 0.0
        lm[i] = v if L[i] == v else 0.0
        v = max(H[i - D + 1:i + 1])
        if v == lh: v = 0
        else:
            lh = v
            if v - H[i] > dev: v = 0
            else:
                for k in range(1, B + 1):
                    if hm[i - k] and hm[i - k] < v: hm[i - k] = 0.0
        hm[i] = v if H[i] == v else 0.0
    st, hp, lp = 0, -1, -1
    for i in range(D - 1, n):
        if st == 0:
            if hm[i]: hp, st = i, -1
            if lm[i]: lp, st = i, 1
        elif st == 1:
            if lm[i] and lm[i] < L[lp] and not hm[i]: lp = i
            if hm[i] and not lm[i]: hp, st = i, -1
        else:
            if hm[i] and hm[i] > H[hp] and not lm[i]: hp = i
            if lm[i] and not hm[i]: lp, st = i, 1
    return st, hp, lp

ev = []
for name, tf in (('M15', 900), ('M30', 1800), ('H1', 3600)):
    bt, H, L, end = bars(tf); H = H.tolist(); L = L.tolist(); seenH = seenL = 0; W = 700
    i0 = max(W, int(np.searchsorted(end, t0)) - 40)
    for i in range(i0, len(bt) - 1):
        if end[i] >= t1: break
        s = i - W + 1; st, hp, lp = zz(H[s:i + 1], L[s:i + 1])
        if st == 1 and hp >= 0 and bt[s + hp] > seenH:
            seenH = bt[s + hp]
            if end[i] >= t0 and i > i0: ev.append((int(end[i]), name, 1, H[s + hp]))
        if st == -1 and lp >= 0 and bt[s + lp] > seenL:
            seenL = bt[s + lp]
            if end[i] >= t0 and i > i0: ev.append((int(end[i]), name, 0, L[s + lp]))
ev.sort(key=lambda e: e[0])
i, j = np.searchsorted(T, [t0, t1]); O, Hh, Ll, C = (a[k][i:j].astype(float).tolist() for k in 'ohlc'); TT = T[i:j].tolist()
pend, pos, done, e, dn, lossday, halt = [], {}, [], 0, None, 0.0, False
def close(k, px, t):
    global lossday, halt
    p = pos.pop(k); pl = (px - p[1] if p[0] else p[1] - px) * 0.01; lossday += pl; done.append((p[3], t, k, 'BUY' if p[0] else 'SELL', p[1], px, pl))
    if lossday <= -DAY + 0.005: halt = True
for q in range(len(TT)):
    t, o, h, l, c = TT[q], O[q], Hh[q], Ll[q], C[q]
    if t // 86400 != dn: dn, lossday, halt = t // 86400, 0.0, False
    if pend: pend = [x for x in pend if x[3] > t] if any(x[3] <= t for x in pend) else pend
    while e < len(ev) and ev[e][0] <= t:
        _, tf, b, px = ev[e]; e += 1
        if (b and px > o + SP) or (not b and px < o): pend.append((px, b, tf, t + 72 * 3600))
    for k in list(pos):
        b, op, sl, ot = pos[k]
        if b and l <= sl: close(k, min(o, sl), t)
        elif not b and h + SP >= sl: close(k, max(o + SP, sl), t)
    hit = [x for x in pend if (x[1] and h + SP >= x[0]) or (not x[1] and l <= x[0])]
    if hit:
        pend = [x for x in pend if x not in hit]
        for px, b, tf, _ in sorted(hit, key=lambda x: (-x[1], x[0] if x[1] else -x[0])):
            if halt or tf in pos: continue
            f_ = max(px, o + SP) if b else min(px, o); pos[tf] = [b, f_, f_ - SL if b else f_ + SL, t]
            if (b and c <= f_ - SL) or (not b and c + SP >= f_ + SL): close(tf, c if b else c + SP, t)
    for p in pos.values():
        g = (c if p[3] == t else h) if p[0] else (c if p[3] == t else l) + SP
        if p[0] and g - p[1] >= TR: p[2] = max(p[2], g - TR)
        if not p[0] and p[1] - g >= TR: p[2] = min(p[2], g + TR)
R = [r for r in csv.DictReader(open(tr)) if r['why'] != 'END']
A = {(int(r['open']), r['tf'], r['side']): float(r['pl']) for r in R}; B = {(x[0], x[2], x[3]): x[6] for x in done}
same = sum(1 for k in A if k in B and abs(A[k] - B[k]) < 0.011)
print(f'bt.c {len(A)} trade ${sum(A.values()):.2f} | python {len(B)} trade ${sum(B.values()):.2f} | bilkul same {same}')
sys.exit(0 if same >= 0.99 * max(len(A), len(B)) else 1)
