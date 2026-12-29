# Alag Python port, seedha Pine file se (ind.mjs dekhe bina likha): BUY/SELL signal ke samay aur risk milao.
# Chalao: python3 -I research/confluence-niraj/check.py <m1 file(s)> --js <dump.json> [--htf]
import gzip, json, math, sys
NA = float('nan')
def isna(x): return x != x

def load(files):
    t, o, h, l, c = [], [], [], [], []
    last = -1
    for f in files:
        op = gzip.open if f.endswith('.gz') else open
        with op(f, 'rt') as fh:
            for line in fh:
                if not line[:1].isdigit(): continue
                p = line.replace('\t', ',').split(',')
                tt = int(float(p[0]))
                if tt <= last: continue
                oo, hh, ll, cc = map(float, p[1:5])
                if not (oo > 0 and hh > 0 and ll > 0 and cc > 0): continue
                if hh == ll and oo == cc and c and cc == c[-1]: continue
                t.append(tt); o.append(oo); h.append(hh); l.append(ll); c.append(cc); last = tt
    keep = [not (i + 1 < len(t) and h[i] == l[i] and (t[i] // 3600) % 24 == 0 and t[i + 1] - t[i] > 6 * 3600) for i in range(len(t))]
    return [[a[i] for i in range(len(t)) if keep[i]] for a in (t, o, h, l, c)]

def resample(t, o, h, l, c, sec):
    T, O, H, L, C = [], [], [], [], []
    for i in range(len(t)):
        b = t[i] // sec * sec
        if not T or T[-1] != b: T.append(b); O.append(o[i]); H.append(h[i]); L.append(l[i]); C.append(c[i])
        else: H[-1] = max(H[-1], h[i]); L[-1] = min(L[-1], l[i]); C[-1] = c[i]
    return T, O, H, L, C

class RMA:  # Pine ta.rma as streaming object
    def __init__(s, n): s.n = n; s.v = NA; s.buf = []
    def __call__(s, x):
        s.buf.append(x); s.buf = s.buf[-s.n:]
        if isna(s.v):
            if len(s.buf) == s.n and not any(isna(b) for b in s.buf): s.v = sum(s.buf) / s.n
        else:
            s.v = NA if isna(x) else (x + (s.n - 1) * s.v) / s.n
        return s.v

class RSI:
    def __init__(s, n): s.u = RMA(n); s.d = RMA(n); s.p = NA
    def __call__(s, x):
        ch = NA if isna(s.p) else x - s.p; s.p = x
        a = s.u(NA if isna(ch) else max(ch, 0)); b = s.d(NA if isna(ch) else max(-ch, 0))
        if isna(a) or isna(b): return NA
        return 100.0 if b == 0 else 0.0 if a == 0 else 100 - 100 / (1 + a / b)

class ARSI:
    def __init__(s, n): s.n = n; s.cs = []; s.pu = NA; s.pl = NA; s.num = RMA(n); s.den = RMA(n)
    def __call__(s, x):
        s.cs.append(x); s.cs = s.cs[-(s.n + 1):]
        win = s.cs[-s.n:]
        u = max(win) if len(win) == s.n else NA; lo = min(win) if len(win) == s.n else NA
        d = x - s.cs[-2] if len(s.cs) >= 2 else NA
        cu = (not isna(u) and not isna(s.pu) and u > s.pu); cl = (not isna(lo) and not isna(s.pl) and lo < s.pl)
        diff = (u - lo) if cu else (-(u - lo) if cl else d)
        s.pu, s.pl = u, lo
        nm = s.num(diff); dn = s.den(NA if isna(diff) else abs(diff))
        return nm / dn * 50 + 50 if (not isna(dn) and dn != 0) else 50.0

def htf_vals(T4, C4):
    r, f, sl, a = RSI(14), RMA(9), RMA(45), ARSI(14)
    out = {}
    for t, c in zip(T4, C4):
        rv = r(c); out[t] = (f(rv), sl(rv), a(c), rv)
    return out

def run(files, use_htf):
    t, o, h, l, c = load(files)
    T, O, H, L, C = resample(t, o, h, l, c, 300)
    T4, _, _, _, C4 = resample(t, o, h, l, c, 14400)
    hv = htf_vals(T4, C4)
    n = len(C)
    rsi = RSI(14); atrr = RMA(14); ars = ARSI(14); aatr = RMA(14)
    fX = NA; fP = 1.0; sX = NA; sP = 1.0
    kest = NA; kcov = 1.0
    st = NA; up = True
    hist = {k: [] for k in ('fast', 'slow', 'arsi', 'merged', 'atr')}
    lastSH = lastSL = NA; shBar = slBar = None; procH = procL = None
    bs = dict(b1=9999, s1=9999, b2=9999, s2=9999, b3=9999, s3=9999)
    prevB = prevS = None
    out = []
    def g(k, back): a = hist[k]; return a[-1 - back] if len(a) > back else NA
    for i in range(n):
        rv = rsi(C[i])
        fK = fP / (fP + 0.01); base = rv if isna(fX) else fX; fX = base + fK * (rv - base); fP = (1 - fK) * fP + 0.001
        sK = sP / (sP + 0.01 * 5); base = rv if isna(sX) else sX; sX = base + sK * (rv - base); sP = (1 - sK) * sP + 0.001
        tr = H[i] - L[i] if i == 0 else max(H[i] - L[i], abs(H[i] - C[i - 1]), abs(L[i] - C[i - 1]))
        av = atrr(tr)
        a = ars(C[i])
        if isna(kest): kest = a
        kcov += 0.01; gn = kcov / (kcov + 0.10); kest = kest + gn * (a - kest); kcov = (1 - gn) * kcov
        prevA = g('arsi', 0)
        aa = aatr(NA if isna(prevA) else abs(a - prevA))
        ub, lb = a + 2 * aa, a - 2 * aa
        pst, pup = st, up
        if isna(pst): st = ub; up = True
        else:
            up = True if a > pst else (False if a < pst else pup)
            st = (NA if isna(lb) else max(lb, pst)) if up else (NA if isna(ub) else min(ub, pst))
        mg = kest if isna(st) else (kest + st) / 2
        for k, v in (('fast', fX), ('slow', sX), ('arsi', a), ('merged', mg), ('atr', av)): hist[k].append(v); hist[k] = hist[k][-4:]
        def cmp(x, y, op):
            if isna(x) or isna(y): return False
            return {'>': x > y, '<': x < y, '<=': x <= y, '>=': x >= y}[op]
        rb1 = cmp(g('fast', 1), g('slow', 1), '>') and cmp(g('fast', 2), g('slow', 2), '<=')
        rs1 = cmp(g('fast', 1), g('slow', 1), '<') and cmp(g('fast', 2), g('slow', 2), '>=')
        rb2 = cmp(g('arsi', 1), g('merged', 1), '>') and cmp(g('arsi', 2), g('merged', 2), '<=')
        rs2 = cmp(g('arsi', 1), g('merged', 1), '<') and cmp(g('arsi', 2), g('merged', 2), '>=')
        hf = hs = ha = hr = NA
        if use_htf:
            prev4 = T[i] // 14400 * 14400 - 14400
            # pichhli 4H candle jo data me ho (weekend gap)
            while prev4 not in hv and prev4 > T4[0]: prev4 -= 14400
            if prev4 in hv: hf, hs, ha, hr = hv[prev4]
            b1 = rb1 and cmp(hf, hs, '>'); s1 = rs1 and cmp(hf, hs, '<')
            b2 = rb2 and cmp(ha, 50, '>='); s2 = rs2 and cmp(ha, 50, '<')
            okb3 = cmp(hr, 50, '>'); oks3 = cmp(hr, 50, '<')
        else:
            b1, s1, b2, s2, okb3, oks3 = rb1, rs1, rb2, rs2, True, True
        L5 = 5
        if i >= 2 * L5:
            ch, cl = H[i - L5], L[i - L5]
            okh = all(H[i - k] < ch for k in range(L5)) and all(H[i - k] <= ch for k in range(L5 + 1, 2 * L5 + 1))
            okl = all(L[i - k] > cl for k in range(L5)) and all(L[i - k] >= cl for k in range(L5 + 1, 2 * L5 + 1))
            if okh: lastSH, shBar = ch, i - L5
            if okl: lastSL, slBar = cl, i - L5
        bu = (not isna(lastSH)) and C[i] > lastSH and okb3 and (procH is None or shBar != procH)
        bd = (not isna(lastSL)) and C[i] < lastSL and oks3 and (procL is None or slBar != procL)
        if bu: procH = shBar
        if bd: procL = slBar
        for k, v in (('b1', b1), ('s1', s1), ('b2', b2), ('s2', s2), ('b3', bu), ('s3', bd)): bs[k] = 0 if v else bs[k] + 1
        bc = bs['b1'] <= 5 and bs['b2'] <= 5 and bs['b3'] <= 5
        sc = bs['s1'] <= 5 and bs['s2'] <= 5 and bs['s3'] <= 5
        lg = bc and prevB is False; sh = sc and prevS is False
        prevB, prevS = bc, sc
        a1 = g('atr', 1) if not isna(g('atr', 1)) else av
        if i < 1 or isna(a1): continue
        e = C[i - 1]
        if lg:
            sd = NA if isna(lastSL) else e - (lastSL - a1 * 0.25)
            out.append((T[i], 1, a1 * 1.5 if (isna(sd) or sd <= 0) else min(sd, a1 * 1.5)))
        if sh:
            sd = NA if isna(lastSH) else (lastSH + a1 * 0.25) - e
            out.append((T[i], -1, a1 * 1.5 if (isna(sd) or sd <= 0) else min(sd, a1 * 1.5)))
    return out

if __name__ == '__main__':
    args = sys.argv[1:]
    use_htf = '--htf' in args; args = [a for a in args if a != '--htf']
    j = args.index('--js'); js = json.load(open(args[j + 1])); files = args[:j]
    py = run(files, use_htf)
    jsl = [(s['t'], s['dir'], s['risk']) for s in js]
    same = sum(1 for a, b in zip(py, jsl) if a[0] == b[0] and a[1] == b[1] and abs(a[2] - b[2]) < 1e-6 * max(1, abs(b[2])))
    print(f'python {len(py)} signal, js {len(jsl)} signal, pehle {min(len(py), len(jsl))} me se same: {same}')
    for a, b in zip(py, jsl):
        if not (a[0] == b[0] and a[1] == b[1]): print('pehla farak', a, b); break
