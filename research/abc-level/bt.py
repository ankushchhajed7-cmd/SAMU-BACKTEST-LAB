# ABC LEVEL (D = B x C / A) — Ankush ka bheja video, 26 Dec 2026: "US ऑयल और गोल्ड दोनों पे बैक टेस्ट करना"
# Chalana: python3 -I research/abc-level/bt.py            -> results.json + run-output.txt
#          python3 -I research/abc-level/bt.py --selftest
# NIYAM (nateeja dekhne se PEHLE tay; MAIN = M15, swing 3 ATR, entry C pakka hote hi, RR >= 1.5):
#  1. Swing: ZigZag sirf BAND candle par. Chhor (high/low) tab pakka jab close us se k x ATR14 palat jaye -> point baad me nahi badalta (no repaint).
#  2. BUY: A = low, B = high, C = usse upar wala low (C > A). SELL ulta. D = B * C / A.
#  3. Entry: C pakka hone wali candle band -> agli M1 candle ka open (BUY ask, SELL bid).
#  4. SL = C ke paar 0.1 ATR. TP = D. Filter: (D - entry) / (entry - SL) >= 1.5.
#  5. Ek waqt me ek trade. Time stop 480 candle. Ek M1 me SL aur TP dono -> SL maana. Gap par bura bhaav.
#  6. Bhaav = bid, ask = bid + spread. R = munafa / SL ki doori (spread + swap shaamil).
# JAANCH: (a) disha ka sikka: wahi samay, wahi SL/TP doori, 2000 baar  (b) barabari ki jeet% = SL / (SL + TP)
#         (c) kya D khaas hai? C + 0.5 … 1.5 guna AB ke level se tulna   (d) D se ULTA trade (reversal)
# LOCK (GRID 30 ka niyam maana): gold 1 Jul 2026 se, US OIL 1 Oct 2026 se aage ka data NAHI khola.
import gzip, json, os, sys, io
import numpy as np, pandas as pd
from numba import njit

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
U = lambda s: int(pd.Timestamp(s, tz='UTC').timestamp())
INST = {
    'GOLD':  dict(spread=0.25, stress=0.40, swL=0.0, swS=0.0, xL=-0.30, xS=-0.30, triple=2, usd=1.0,  split=U('2024-01-01'), lock=U('2026-07-01'), step=60, isl='2021–23', oosl='2024–Jun 26', label='XAUUSD M1 2021-01 → 2026-06-30'),
    'OIL':   dict(spread=0.014, stress=0.03, swL=0.0, swS=-0.0449, xL=0.0, xS=-0.0449, triple=4, usd=10.0, split=U('2026-01-01'), lock=U('2026-10-01'), step=60, isl='2025', oosl='Jan–Sep 26', label='US OIL M1 2025-01 → 2026-09-30'),
    'OILH1': dict(spread=0.014, stress=0.03, swL=0.0, swS=-0.0449, xL=0.0, xS=-0.0449, triple=4, usd=10.0, split=U('2020-01-01'), lock=U('2025-01-01'), step=3600, isl='2014–19', oosl='2020–24', label='US OIL H1 2014 → 2024'),
}
TFS = {'M5': 300, 'M15': 900, 'H1': 3600}
KS = [2.0, 3.0, 4.0, 5.0]
MAIN = ('M15', 3.0, 1.5)
MULT = [round(0.5 + 0.1 * i, 1) for i in range(11)]
HOLD = 480; BUF = 0.1

# ---------- data ----------
def load(inst):
    P = INST[inst]
    if inst == 'GOLD':
        d = pd.concat([pd.read_csv(f'{ROOT}/data/dukascopy/XAUUSD_M1_{y}.csv.gz', sep='\t', usecols=['time', 'bo', 'bh', 'bl', 'bc']) for y in range(2021, 2027)])
        d.columns = ['t', 'o', 'h', 'l', 'c']
    else:
        f = 'research/s6-recovery/data/oil-2025-01-01_2026-12-23-bid.csv.gz' if inst == 'OIL' else 'research/ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz'
        d = pd.read_csv(f'{ROOT}/{f}'); d.columns = ['t', 'o', 'h', 'l', 'c']; d.t = d.t // 1000
    d = d[d.t < P['lock']].dropna().sort_values('t').drop_duplicates('t')
    # sapaat bhari hui candle (bazaar band) hatao, phir 00:00 UTC ki nakli candle (Lab ka niyam, grid-30/engine.mjs)
    pc = d.c.shift(1); d = d[~((d.h == d.l) & (d.o == d.c) & (d.c == pc))]
    nxt = d.t.shift(-1); fake = (d.h == d.l) & ((d.t % 86400) // 3600 == 0) & (nxt - d.t > 6 * 3600)
    return d[~fake].reset_index(drop=True)

def resample(d, sec):
    k = (d.t // sec) * sec; g = d.groupby(k)
    f = pd.DataFrame({'o': g.o.first(), 'h': g.h.max(), 'l': g.l.min(), 'c': g.c.last()}); f['t'] = f.index.values.astype(np.int64)
    return f.reset_index(drop=True)

@njit(cache=False)
def wilder(h, l, c, n):
    r = np.full(len(c), np.nan); a = 0.0
    for i in range(len(c)):
        tr = h[i] - l[i] if i == 0 else max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1]))
        if i < n:
            a += tr / n
            if i == n - 1: r[i] = a
        else:
            a += (tr - a) / n; r[i] = a
    return r

@njit(cache=False)
def zigzag(h, l, c, atr, k):
    # lautata: (pivot candle, bhaav, +1 high / -1 low, kis candle par pakka hua)
    n = len(c); pi = np.empty(n, np.int64); pp = np.empty(n); pd_ = np.empty(n, np.int64); pc = np.empty(n, np.int64); m = 0
    s = 0
    while s < n and np.isnan(atr[s]): s += 1
    if s >= n: return pi[:0], pp[:0], pd_[:0], pc[:0]
    d = 0; hi = h[s]; hii = s; lo = l[s]; loi = s
    for i in range(s + 1, n):
        th = k * atr[i]
        if d >= 0 and h[i] > hi: hi = h[i]; hii = i
        if d <= 0 and l[i] < lo: lo = l[i]; loi = i
        if d >= 0 and hi - c[i] >= th:
            pi[m] = hii; pp[m] = hi; pd_[m] = 1; pc[m] = i; m += 1; d = -1
            j0 = hii + 1 if hii < i else i
            lo = l[j0]; loi = j0
            for j in range(j0, i + 1):
                if l[j] < lo: lo = l[j]; loi = j
        elif d <= 0 and c[i] - lo >= th:
            pi[m] = loi; pp[m] = lo; pd_[m] = -1; pc[m] = i; m += 1; d = 1
            j0 = loi + 1 if loi < i else i
            hi = h[j0]; hii = j0
            for j in range(j0, i + 1):
                if h[j] > hi: hi = h[j]; hii = j
    return pi[:m], pp[:m], pd_[:m], pc[:m]

# ---------- simulator (dr = +1 BUY / -1 SELL) ----------
@njit(cache=False)
def walk(T, O, H, L, C, i0, dr, ep, sl, tp, tmax, spr, tp_from):
    # lautata (exit bhaav, exit candle, kya: 1 TP, -1 SL, 0 samay)
    n = len(T); i = i0
    while i < n and T[i] <= tmax:
        if dr == 1:
            if L[i] <= sl: return (O[i] if (i > i0 and O[i] < sl) else sl), i, -1
            if i >= tp_from and H[i] >= tp: return tp, i, 1
        else:
            if H[i] + spr >= sl: return (O[i] + spr if (i > i0 and O[i] + spr > sl) else sl), i, -1
            if i >= tp_from and L[i] + spr <= tp: return tp, i, 1
        i += 1
    i = max(i - 1, i0)
    return (C[i] if dr == 1 else C[i] + spr), i, 0

@njit(cache=False)
def first_touch(T, O, H, L, i0, up, lev, stop, tmax, add):
    # pehli candle jahan bhaav lev chhue (up: H + add >= lev, warna L + add <= lev), us se pehle / usi me stop toote to -1
    n = len(T); i = i0
    while i < n and T[i] <= tmax:
        if up:
            if L[i] <= stop: return -1
            if H[i] + add >= lev: return i
        else:
            if H[i] >= stop: return -1
            if L[i] + add <= lev: return i
        i += 1
    return -1

def nights(t0, t1, triple):
    a = (t0 - 79200) // 86400 + 1; b = (t1 - 79200) // 86400; n = 0
    for r in range(int(a), int(b) + 1):
        wd = (r + 3) % 7   # 1 Jan 1970 = Guruvaar (3)
        n += 0 if wd >= 5 else (3 if wd == triple else 1)
    return n

class Mkt:
    def __init__(s, inst):
        s.inst = inst; s.P = INST[inst]; d = load(inst); s.d = d
        s.T = d.t.values.astype(np.int64); s.O, s.H, s.L, s.C = (d[x].values.astype(float) for x in 'ohlc'); s.fr = {}
    def frame(s, tf):
        if tf not in s.fr:
            f = resample(s.d, TFS[tf]); f['atr'] = wilder(f.h.values, f.l.values, f.c.values, 14); s.fr[tf] = f
        return s.fr[tf]

def setups(M, tf, k):
    f = M.frame(tf); sec = TFS[tf]
    pi, pp, pdn, pc = zigzag(f.h.values, f.l.values, f.c.values, f.atr.values, k)
    out = []; ft = f.t.values; at = f.atr.values
    for j in range(2, len(pi)):
        A, B, C = pp[j - 2], pp[j - 1], pp[j]; dr = 1 if pdn[j] == -1 else -1
        if (C - A) * dr <= 0: continue
        a = at[pc[j]]; tc = int(ft[pc[j]]) + sec; i0 = int(np.searchsorted(M.T, tc))
        if i0 >= len(M.T): continue
        out.append(dict(A=A, B=B, C=C, D=B * C / A, dr=dr, atr=a, i0=i0, tc=tc, tmax=tc + HOLD * sec, sl=C - dr * BUF * a,
                        tA=int(ft[pi[j - 2]]), tB=int(ft[pi[j - 1]]), tC=int(ft[pi[j]]), nxt=(pp[j + 1] if j + 1 < len(pi) else np.nan), retr=(B - C) / (B - A)))
    return out

def trade(M, s, spr, stress=False, flip=False, tp=None, mode='conf'):
    dr = s['dr']; i0 = s['i0']; P = M.P; T = M.T
    if mode == 'break':
        i0 = first_touch(T, M.O, M.H, M.L, i0, dr == 1, s['B'], s['sl'], s['tmax'], spr if dr == 1 else 0.0)
        if i0 < 0: return None
        ob = M.O[i0] + (spr if dr == 1 else 0); ep = max(s['B'], ob) if dr == 1 else min(s['B'], ob); tpf = i0 + 1
    else:
        ep = M.O[i0] + (spr if dr == 1 else 0); tpf = i0
    sl = s['sl']; tp = s['D'] if tp is None else tp
    risk = (ep - sl) * dr; gain = (tp - ep) * dr
    if risk <= 0 or gain <= 0: return None
    if flip:
        dr = -dr; ep = M.O[i0] + (spr if dr == 1 else 0); sl = ep - dr * risk; tp = ep + dr * gain
    ex, ix, why = walk(T, M.O, M.H, M.L, M.C, i0, dr, ep, sl, tp, s['tmax'], spr, tpf)
    sw = (P['xL'] if dr == 1 else P['xS']) if stress else (P['swL'] if dr == 1 else P['swS'])
    pnl = (ex - ep) * dr + (sw * nights(int(T[i0]), int(T[ix]) + P['step'], P['triple']) if sw else 0)
    return dict(t=int(T[i0]), tx=int(T[ix]) + P['step'], dr=dr, ep=ep, sl=sl, tp=tp, ex=ex, why=why, pnl=pnl, R=pnl / risk, risk=risk, rr=gain / risk)

def seq(M, S, spr, minrr, stress=False, mode='conf'):
    busy = -1; out = []
    for s in S:
        if s['tc'] < busy: continue
        r = trade(M, s, spr, stress, mode=mode)
        if r is None or r['rr'] < minrr or r['t'] < busy: continue
        r['s'] = s; out.append(r); busy = r['tx']
    return out

def stat(tr, usd):
    if not tr: return dict(n=0)
    R = np.array([x['R'] for x in tr]); p = np.array([x['pnl'] for x in tr]) * usd; eq = np.cumsum(p); pk = np.maximum.accumulate(np.r_[0, eq])[1:]
    er = np.cumsum(R); pr = np.maximum.accumulate(np.r_[0, er])[1:]
    dec = [x for x in tr if x['why'] != 0]; fair = np.mean([1 / (1 + x['rr']) for x in tr]); se = R.std(ddof=1) / np.sqrt(len(R)) if len(R) > 1 else np.nan
    g = p[p > 0].sum(); b = -p[p < 0].sum()
    return dict(n=len(tr), win=round(100 * float((R > 0).mean()), 1), tp=round(100 * float(np.mean([x['why'] == 1 for x in tr])), 1), fair=round(100 * float(fair), 1),
                avgR=round(float(R.mean()), 3), t=round(float(R.mean() / se), 2) if se and se > 0 else None, sumR=round(float(R.sum()), 1), ddR=round(float((pr - er).max()), 1),
                usd=round(float(p.sum()), 0), ddUsd=round(float((pk - eq).max()), 0), pf=round(float(g / b), 2) if b > 0 else None, avgRR=round(float(np.mean([x['rr'] for x in tr])), 2),
                holdH=round(float(np.median([(x['tx'] - x['t']) / 3600 for x in tr])), 1))

def split(tr, P):
    return dict(all=stat(tr, P['usd']), IS=stat([x for x in tr if x['t'] < P['split']], P['usd']), OOS=stat([x for x in tr if x['t'] >= P['split']], P['usd']))

def coin(M, tr, spr, seeds=2000):
    # wahi samay, wahi SL / TP doori, disha sikke se
    a = np.array([x['R'] for x in tr]); b = []
    for x in tr:
        r = trade(M, x['s'], spr, flip=True); b.append(r['R'] if r else 0.0)
    b = np.array(b); g = np.random.default_rng(7); m = np.array([np.where(g.random(len(a)) < .5, a, b).mean() for _ in range(seeds)])
    return dict(coinAvgR=round(float((a.mean() + b.mean()) / 2), 3), oppositeAvgR=round(float(b.mean()), 3), beat=round(100 * float((a.mean() > m).mean()), 1))

# ---------- kya D khaas hai? ----------
def special(M, S, spr):
    P = M.P; rows = []
    base = [s for s in S if (lambda r: r is not None and r['rr'] >= MAIN[2])(trade(M, s, 0.0))]
    for m in MULT:
        # (1) TP is level par: spread 0, saare setup (ek-waqt-ek nahi) -> sirf level ka dam
        tr = [r for r in (trade(M, s, 0.0, tp=s['C'] * (s['B'] / s['A']) ** m) for s in base) if r]
        hit = np.mean([x['why'] == 1 for x in tr]); fair = np.mean([1 / (1 + x['rr']) for x in tr])
        # (2) level chhune ke baad: 0.15 AB wapas pehle ya 0.15 AB aage pehle?
        back = go = 0
        for s in S:
            lv = s['C'] * (s['B'] / s['A']) ** m; u = s['dr']; w = 0.15 * abs(s['B'] - s['A'])
            if (lv - M.O[s['i0']]) * u <= 0: continue
            i = first_touch(M.T, M.O, M.H, M.L, s['i0'], u == 1, lv, s['C'], s['tmax'], 0.0)
            if i < 0: continue
            ex, ix, why = walk(M.T, M.O, M.H, M.L, M.C, i, -u, lv, lv + u * w, lv - u * w, s['tmax'], 0.0, i + 1)
            if why == 1: back += 1
            elif why == -1: go += 1
        rows.append(dict(m=m, n=len(tr), hit=round(100 * float(hit), 1), fair=round(100 * float(fair), 1), avgR0=round(float(np.mean([x['R'] for x in tr])), 3), touch=back + go, back=round(100 * back / max(1, back + go), 1)))
    q = np.array([np.log(s['nxt'] / s['C']) / np.log(s['B'] / s['A']) for s in S if s['nxt'] == s['nxt']])
    bins = [round(0.05 + 0.1 * i, 2) for i in range(0, 25)]
    hist = [int(((q >= b) & (q < b + 0.1)).sum()) for b in bins]
    mid = int(((q >= .95) & (q < 1.05)).sum()); nb = (int(((q >= .85) & (q < .95)).sum()) + int(((q >= 1.05) & (q < 1.15)).sum())) / 2
    near = lambda x: round(100 * float((np.abs(q - 1) <= x).mean()), 1)
    return dict(rows=rows, legs=len(q), legMid=mid, legNeighbour=nb, near5=near(.05), near10=near(.10), hist=dict(start=bins, count=hist))

def reversal(M, S, spr):
    # D par LIMIT ulta trade: SL 0.25 AB, TP 0.375 AB (1.5R), C toota ya samay khatam -> order cancel
    out = []; busy = -1; P = M.P
    for s in S:
        if s['tc'] < busy: continue
        u = s['dr']; dr = -u; D = s['D']; AB = abs(s['B'] - s['A'])
        if (D - M.O[s['i0']]) * u <= 0: continue
        i = first_touch(M.T, M.O, M.H, M.L, s['i0'], u == 1, D, s['C'], s['tmax'], spr if dr == 1 else 0.0)
        if i < 0: continue
        ob = M.O[i] + (spr if dr == 1 else 0); ep = min(D, ob) if dr == 1 else max(D, ob); sl = D - dr * .25 * AB; tp = D + dr * .375 * AB; risk = (ep - sl) * dr
        if risk <= 0: continue
        ex, ix, why = walk(M.T, M.O, M.H, M.L, M.C, i, dr, ep, sl, tp, int(M.T[i]) + HOLD * 900, spr, i + 1)
        sw = P['swL'] if dr == 1 else P['swS']; pnl = (ex - ep) * dr + (sw * nights(int(M.T[i]), int(M.T[ix]) + P['step'], P['triple']) if sw else 0)
        r = dict(t=int(M.T[i]), tx=int(M.T[ix]) + P['step'], dr=dr, ep=ep, sl=sl, tp=tp, ex=ex, why=why, pnl=pnl, R=pnl / risk, risk=risk, rr=(tp - ep) * dr / risk, s=s); out.append(r); busy = r['tx']
    return out

# ---------- selftest ----------
def selftest():
    ok = 0
    def chk(n, c):
        nonlocal ok
        print(('PASS ' if c else 'FAIL ') + n); ok += bool(c); assert c, n
    chk('video upar: D 24424.29', abs(24332.25 * 24227.85 / 24136.55 - 24424.29) < .01)
    chk('video neeche: D 23861.10', abs(23973.85 * 24052.95 / 24166.60 - 23861.10) < .02)
    c = np.array([10, 10, 11, 12, 13, 14, 13, 12, 11.5, 12.5, 13.5, 15, 16, 15, 13.]); h = c + .1; l = c - .1; a = np.ones(len(c))
    pi, pp, d, pc = zigzag(h, l, c, a, 2.0)
    chk('zigzag pivot', list(pi) == [0, 5, 8, 12] and list(d) == [-1, 1, -1, 1] and np.allclose(pp, [9.9, 14.1, 11.4, 16.1]))
    chk('zigzag pakka baad me hi', bool(np.all(pc > pi)))
    r = np.random.default_rng(1).normal(0, 1, 4000).cumsum() + 500; H = r + .5; L = r - .5; at = wilder(H, L, r, 14)
    full = zigzag(H, L, r, at, 3.0); cut = zigzag(H[:2500], L[:2500], r[:2500], at[:2500], 3.0); m = len(cut[0])
    chk('no repaint: aadhe data ke pivot poore data me same', all(np.array_equal(cut[j], full[j][:m]) for j in range(4)) and np.all(full[3][m:] >= 2500))
    T = np.arange(5) * 60; O = np.array([100, 100, 100, 95, 95.]); Hh = O + 1; Ll = O - 1
    chk('SL pehle (ek candle me dono)', walk(T, O, Hh, Ll, O, 0, 1, 100., 99.5, 100.5, 999, 0., 0)[2] == -1)
    chk('gap par bura bhaav', walk(T, O, Hh, Ll, O, 0, 1, 100., 97., 110., 999, 0., 0)[:2] == (95., 3))
    chk('SELL SL ask par', walk(T, O, Hh, Ll, O, 0, -1, 100., 101.2, 90., 999, .3, 0)[2] == -1 and walk(T, O, Hh, Ll, O, 0, -1, 100., 101.2, 90., 999, .1, 0)[2] == 0)
    chk('raat ginti: Shukravaar 3x (oil), Budhvaar 3x (gold)', nights(U('2026-12-18 20:00'), U('2026-12-18 23:00'), 4) == 3 and nights(U('2026-12-16 20:00'), U('2026-12-16 23:00'), 2) == 3 and nights(U('2026-12-19 20:00'), U('2026-12-19 23:00'), 4) == 0)
    print(f'selftest {ok} PASS')

def main():
    buf = io.StringIO()
    def pr(*a): print(*a, flush=True); print(*a, file=buf)
    res = {}
    for inst in ('GOLD', 'OIL', 'OILH1'):
        M = Mkt(inst); P = M.P; spr = P['spread']; out = dict(label=P['label'], bars=len(M.T), first=str(pd.Timestamp(M.T[0], unit='s')), last=str(pd.Timestamp(M.T[-1], unit='s')), spread=spr, isl=P['isl'], oosl=P['oosl'], grid={})
        pr(f"\n===== {inst}: {P['label']} · {len(M.T)} candle · {out['first']} → {out['last']} · spread {spr}")
        tfs = ['H1'] if inst == 'OILH1' else ['M5', 'M15', 'H1']
        pr(f"{'TF k RR':14s} {'n':>5s} {'jeet%':>6s} {'fair%':>6s} {'avgR':>7s} {'t':>6s} {'$0.01':>7s} {'DD$':>6s} {'PF':>5s} | IS avgR  OOS avgR")
        for tf in tfs:
            for k in KS:
                S = setups(M, tf, k)
                for rr in (0.0, 1.5):
                    r = split(seq(M, S, spr, rr), P); out['grid'][f'{tf}|{k:g}|{rr:g}'] = r; a = r['all']
                    if a['n']: pr(f"{tf:4s}{k:g} RR{rr:<5g}   {a['n']:5d} {a['win']:6.1f} {a['fair']:6.1f} {a['avgR']:7.3f} {str(a['t']):>6s} {a['usd']:7.0f} {a['ddUsd']:6.0f} {str(a['pf']):>5s} | {r['IS'].get('avgR')}  {r['OOS'].get('avgR')}{'   <- MAIN' if (tf, k, rr) == MAIN else ''}")
        tf, k, rr = MAIN if inst != 'OILH1' else ('H1', 3.0, 1.5)
        S = setups(M, tf, k); tr = seq(M, S, spr, rr)
        out['main'] = dict(cfg=f'{tf} k{k:g} RR{rr:g}', setups=len(S), **split(tr, P), buy=stat([x for x in tr if x['dr'] == 1], P['usd']), sell=stat([x for x in tr if x['dr'] == -1], P['usd']),
            zero=split(seq(M, S, 0.0, rr), P), stress=split(seq(M, S, P['stress'], rr, True), P), coin=coin(M, tr, spr), brk=split(seq(M, S, spr, 0.0, mode='break'), P), rev=split(reversal(M, S, spr), P), rev0=split(reversal(M, S, 0.0), P),
            years={str(y): stat([x for x in tr if pd.Timestamp(x['t'], unit='s').year == y], P['usd']) for y in sorted({pd.Timestamp(x['t'], unit='s').year for x in tr})}, special=special(M, S, spr))
        m = out['main']; pr(f"MAIN {m['cfg']} setup {m['setups']}")
        for n in ('all', 'IS', 'OOS', 'buy', 'sell'): pr(f'  {n:6s}', m[n])
        for n in ('zero', 'stress', 'brk', 'rev', 'rev0'): pr(f'  {n:6s}', m[n]['all'], '| IS', m[n]['IS'].get('avgR'), 'OOS', m[n]['OOS'].get('avgR'))
        pr('  coin  ', m['coin']); pr('  saal  ', {y: (v['n'], v['avgR'], v['usd']) for y, v in m['years'].items()})
        sp = m['special']; pr(f"  D khaas? leg {sp['legs']}: 0.95–1.05 me {sp['legMid']}, padosi ausat {sp['legNeighbour']}; D ke ±5% me {sp['near5']}%, ±10% me {sp['near10']}%")
        for x in sp['rows']: pr('   ', x)
        with open(f'{HERE}/trades-{inst}.csv', 'w') as f:
            f.write('entry_utc,exit_utc,side,A,B,C,D,entry,sl,tp,exit,why,R,usd_0.01lot\n')
            for x in tr:
                s = x['s']; w = {1: 'TP', -1: 'SL', 0: 'TIME'}[x['why']]
                f.write(f"{pd.Timestamp(x['t'], unit='s')},{pd.Timestamp(x['tx'], unit='s')},{'BUY' if x['dr'] == 1 else 'SELL'},{s['A']:.3f},{s['B']:.3f},{s['C']:.3f},{s['D']:.3f},{x['ep']:.3f},{x['sl']:.3f},{x['tp']:.3f},{x['ex']:.3f},{w},{x['R']:.3f},{x['pnl'] * P['usd']:.2f}\n")
        res[inst] = out
    json.dump(res, open(f'{HERE}/results.json', 'w'), indent=1, default=float); open(f'{HERE}/run-output.txt', 'w').write(buf.getvalue())

if __name__ == '__main__': selftest() if '--selftest' in sys.argv else main()
