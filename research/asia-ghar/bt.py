# ASIA GHAR — Asia session ke ghar ka tootna, 4 roop (A saada, B +4H trend, C +tikna, D Market Profile Value Area)
# Niyam aur paas ki shart: README.md (nateeja dekhne se pehle likhi).
# Chalana: python3 -I research/asia-ghar/bt.py [--selftest]   -> results.json, run-output.txt, trades-*.csv
import gzip, io, json, os, sys
import numpy as np, pandas as pd
from numba import njit

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
U = lambda s: int(pd.Timestamp(s, tz='UTC').timestamp())
INST = {
    'GOLD':  dict(spr=0.25, usd=1.0, row=0.10, split=U('2024-01-01'), lock=U('2026-07-01'), sig=900, hh=('2021–23', '2024–Jun 26')),
    'OIL':   dict(spr=0.014, usd=10.0, row=0.01, split=U('2026-01-01'), lock=U('2026-10-01'), sig=900, hh=('2025', 'Jan–Sep 26')),
    'OILH1': dict(spr=0.014, usd=10.0, row=0.01, split=U('2020-01-01'), lock=U('2025-01-01'), sig=3600, hh=('2014–19', '2020–24')),
}
BASE = dict(end=7, sl='mid', tp=2.0, ext=0.20, va=0.70)
EXIT_H = 16

# ---------- data ----------
def clean(d):
    d = d.dropna().sort_values('t').drop_duplicates('t')
    pc = d.c.shift(1); d = d[~((d.h == d.l) & (d.o == d.c) & (d.c == pc))]          # bazaar band wali sapaat candle
    nxt = d.t.shift(-1); fake = (d.h == d.l) & ((d.t % 86400) // 3600 == 0) & (nxt - d.t > 6 * 3600)   # 00:00 ki nakli candle
    return d[~fake].reset_index(drop=True)

def load(inst):
    if inst == 'GOLD':
        d = pd.concat([pd.read_csv(f'{ROOT}/data/dukascopy/XAUUSD_M1_{y}.csv.gz', sep='\t', usecols=['time', 'bo', 'bh', 'bl', 'bc']) for y in range(2021, 2027)])
        d.columns = ['t', 'o', 'h', 'l', 'c']
    else:
        f = 'research/s6-recovery/data/oil-2025-01-01_2026-12-23-bid.csv.gz' if inst == 'OIL' else 'research/ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz'
        d = pd.read_csv(f'{ROOT}/{f}'); d.columns = ['t', 'o', 'h', 'l', 'c']; d.t = d.t // 1000
    return clean(d[d.t < INST[inst]['lock']])

def resample(d, sec):
    k = (d.t // sec) * sec; g = d.groupby(k)
    f = pd.DataFrame({'o': g.o.first(), 'h': g.h.max(), 'l': g.l.min(), 'c': g.c.last()}); f['t'] = f.index.values.astype(np.int64)
    return f.reset_index(drop=True)

def value_area(h, l, row, share):
    """MT5 Market Profile jaisa: har bhaav ki row par kitni candle guzri. POC se dono taraf badhao jab tak share poora na ho."""
    lo = int(np.floor(l.min() / row + 1e-9)); hi = int(np.ceil(h.max() / row - 1e-9)); n = max(1, hi - lo); cnt = np.zeros(n, np.int64)
    for a, b in zip(h, l):
        i0 = int(np.floor(b / row + 1e-9)) - lo; i1 = int(np.ceil(a / row - 1e-9)) - lo
        cnt[i0:max(i1, i0 + 1)] += 1
    top = np.flatnonzero(cnt == cnt.max()); poc = int(top[np.argmin(np.abs(top - (n - 1) / 2))])
    a = b = poc; s = cnt[poc]; need = share * cnt.sum()
    while s < need and (a > 0 or b < n - 1):
        dn = cnt[a - 1] if a > 0 else -1; up = cnt[b + 1] if b < n - 1 else -1
        if up >= dn: b += 1; s += up
        if dn >= up and a > 0: a -= 1; s += dn
    return (lo + a) * row, (lo + b + 1) * row, (lo + poc + 0.5) * row

# ---------- ek trade ----------
@njit(cache=False)
def walk(T, O, H, L, C, i0, dr, sl, tp, tend, spr):
    # (exit bhaav, candle, kya) — SL pehle; BUY bid par nikalta, SELL ask par
    n = len(T); i = i0
    while i < n and T[i] < tend:
        if dr == 1:
            if L[i] <= sl: return (O[i] if (i > i0 and O[i] < sl) else sl), i, -1
            if H[i] >= tp: return tp, i, 1
        else:
            if H[i] + spr >= sl: return (O[i] + spr if (i > i0 and O[i] + spr > sl) else sl), i, -1
            if L[i] + spr <= tp: return tp, i, 1
        i += 1
    i -= 1
    return (C[i] if dr == 1 else C[i] + spr), i, 0

class Mkt:
    def __init__(s, inst):
        s.inst = inst; s.P = INST[inst]; d = load(inst); s.d = d; step = 3600 if inst == 'OILH1' else 60; s.step = step
        s.T = d.t.values.astype(np.int64); s.O, s.H, s.L, s.C = (d[x].values.astype(float) for x in 'ohlc')
        f = resample(d, 14400); f['e20'] = f.c.ewm(span=20, adjust=False).mean(); f['e50'] = f.c.ewm(span=50, adjust=False).mean(); s.h4 = f
        s.sf = resample(d, s.P['sig']); s.m5 = resample(d, 300) if step == 60 else None
        s.days = {}
        dk = s.T // 86400
        for day in np.unique(dk):
            if (day + 3) % 7 >= 5: continue
            s.days[int(day)] = None
    def day(s, day, end):
        """Asia ghar + trend + aage ki signal candle. Sirf wahi jo us waqt pata tha."""
        t0 = day * 86400; te = t0 + end * 3600
        a, b = np.searchsorted(s.T, [t0, te]); need = 300 if s.step == 60 else 5
        if b - a < need: return None
        hi = s.H[a:b].max(); lo = s.L[a:b].min()
        j = int(np.searchsorted(s.h4.t.values, te - 14400, side='right')) - 1            # aakhri band H4: t + 4h <= te
        tr = 0
        if j >= 60:
            c, e2, e5 = s.h4.c.values[j], s.h4.e20.values[j], s.h4.e50.values[j]
            tr = 1 if (c > e5 and e2 > e5) else (-1 if (c < e5 and e2 < e5) else 0)
        sec = s.P['sig']; p, q = np.searchsorted(s.sf.t.values, [te, t0 + EXIT_H * 3600 - sec])   # band hona < 16:00
        return dict(t0=t0, te=te, hi=hi, lo=lo, tr=tr, p=p, q=q)
    def va(s, D, share):
        a, b = np.searchsorted(s.m5.t.values, [D['t0'], D['te']])
        return value_area(s.m5.h.values[a:b], s.m5.l.values[a:b], s.P['row'], share)

def signal(M, D, up, dn, two, ext):
    """(disha, signal candle) — pehli candle jo bahar band ho; two=True: lagataar 2 aur doosri ext x chaudai door"""
    c = M.sf.c.values; t = M.sf.t.values; w = up - dn; sec = M.P['sig']
    for i in range(D['p'], D['q']):
        dr = 1 if c[i] > up else (-1 if c[i] < dn else 0)
        if not dr: continue
        if two:
            if i == D['p'] or t[i] - t[i - 1] != sec: continue
            pr = 1 if c[i - 1] > up else (-1 if c[i - 1] < dn else 0)
            far = (c[i] - up) if dr == 1 else (dn - c[i])
            if pr != dr or far < ext * w: continue
        return dr, i
    return 0, -1

def take(M, D, dr, i, up, dn, spr, cfg, flip=False):
    mid = (up + dn) / 2; ts = int(M.sf.t.values[i]) + M.P['sig']; tend = D['t0'] + EXIT_H * 3600
    if abs(M.sf.c.values[i] - mid) < 2 * M.P['spr']: return None
    i0 = int(np.searchsorted(M.T, ts))
    if i0 >= len(M.T) or M.T[i0] >= tend: return None
    ep = M.O[i0] + (spr if dr == 1 else 0); sl = mid if cfg['sl'] == 'mid' else (dn if dr == 1 else up)
    risk = (ep - sl) * dr
    if risk <= 0: return None
    if flip: dr = -dr; ep = M.O[i0] + (spr if dr == 1 else 0); sl = ep - dr * risk
    tp = ep + dr * cfg['tp'] * risk
    ex, ix, why = walk(M.T, M.O, M.H, M.L, M.C, i0, dr, sl, tp, tend, spr)
    pnl = (ex - ep) * dr
    return dict(t=int(M.T[i0]), tx=int(M.T[ix]) + M.step, dr=dr, up=up, dn=dn, ep=ep, sl=sl, tp=tp, ex=ex, why=why, pnl=pnl, R=pnl / risk, risk=risk)

def run(M, kind, spr=None, flip=False, wall=None, trend='with', **kw):
    cfg = {**BASE, **kw}; spr = M.P['spr'] if spr is None else spr; out = []
    for day in M.days:
        D = M.day(day, cfg['end'])
        if D is None: continue
        up, dn = D['hi'], D['lo']
        if kind == 'D': dn, up, _ = M.va(D, cfg['va'])
        if wall is not None: up, dn = wall(day, D)
        dr, i = signal(M, D, up, dn, kind == 'C', cfg['ext'])
        if not dr: continue
        if kind != 'A':
            if trend == 'with' and dr != D['tr']: continue
            if trend == 'against' and dr != -D['tr']: continue
        r = take(M, D, dr, i, up, dn, spr, cfg, flip)
        if r: r['w'] = up - dn; out.append(r)
    return out

# ---------- ginti ----------
def pf(x): g = x[x > 0].sum(); b = -x[x < 0].sum(); return round(float(g / b), 2) if b > 0 else None
def stat(tr, usd):
    if len(tr) < 2: return dict(n=len(tr))
    R = np.array([x['R'] for x in tr]); p = np.array([x['pnl'] for x in tr]) * usd
    dd = lambda v: float((np.maximum.accumulate(np.r_[0, np.cumsum(v)])[1:] - np.cumsum(v)).max())
    return dict(n=len(tr), win=round(100 * float((R > 0).mean()), 1), avgR=round(float(R.mean()), 3), sumR=round(float(R.sum()), 1), pfR=pf(R), t=round(float(R.mean() / (R.std(ddof=1) / len(R) ** .5)), 2),
                ddR=round(dd(R), 1), usd=round(float(p.sum()), 0), ddUsd=round(dd(p), 0), pfUsd=pf(p), medRisk=round(float(np.median([x['risk'] for x in tr])) * usd, 2), worst=round(float(p.min()), 2),
                tp=round(100 * float(np.mean([x['why'] == 1 for x in tr])), 1), sl=round(100 * float(np.mean([x['why'] == -1 for x in tr])), 1))
def parts(tr, P): return dict(all=stat(tr, P['usd']), h1=stat([x for x in tr if x['t'] < P['split']], P['usd']), h2=stat([x for x in tr if x['t'] >= P['split']], P['usd']))
def coin(a, b, seeds=1000):
    a = np.array([x['R'] for x in a]); b = np.array([x['R'] for x in b]); g = np.random.default_rng(7)
    m = np.array([np.where(g.random(len(a)) < .5, a, b).mean() for _ in range(seeds)])
    return dict(opp=round(float(b.mean()), 3), coin=round(float(m.mean()), 3), beat=round(100 * float((a.mean() > m).mean()), 1))
def fake_ghar(M, share, seed):
    g = np.random.default_rng(1000 + seed)
    def wall(day, D):
        dn, up, _ = M.va(D, share); w = up - dn; lo = D['lo'] + g.random() * max(0.0, D['hi'] - D['lo'] - w); return lo + w, lo
    return wall
def verdict(r):
    a, h1, h2 = r['main']['all'], r['main']['h1'], r['main']['h2']
    c1 = (a.get('pfR') or 0) >= 1.20; c2 = h1.get('sumR', -1) > 0 and h2.get('sumR', -1) > 0; c3 = r['stress']['all'].get('sumR', -1) > 0; c4 = r['coin']['beat'] >= 90
    return dict(pf=c1, halves=c2, stress=c3, coin=c4, final='PASS' if c1 and c2 and c3 and c4 else ('WATCH' if c1 and c2 else 'FAIL'))

NEIGH = {'A': [dict(end=8), dict(sl='opp'), dict(tp=1.0), dict(tp=1.5), dict(tp=3.0)]}
NEIGH['B'] = NEIGH['A']; NEIGH['C'] = NEIGH['A'] + [dict(ext=0.10), dict(ext=0.30)]; NEIGH['D'] = NEIGH['A'] + [dict(va=0.60), dict(va=0.80)]

# ---------- selftest ----------
def selftest():
    ok = 0
    def chk(n, c):
        nonlocal ok
        print(('PASS ' if c else 'FAIL ') + n); assert c, n; ok += 1
    dn, up, poc = value_area(np.array([10, 10, 10, 12.]), np.array([9, 9, 9, 8.]), 1.0, 0.70)
    chk('value area: POC 9–10, phir barabar padosi dono', (dn, up) == (8.0, 11.0) and poc == 9.5)
    dn, up, _ = value_area(np.array([5.0]), np.array([1.0]), 1.0, 1.0); chk('value area 100% = poora ghar', (dn, up) == (1.0, 5.0))
    T = np.arange(5) * 60; O = np.array([100, 100, 100, 95, 95.]); H = O + 1; L = O - 1
    chk('ek candle me dono = SL', walk(T, O, H, L, O, 0, 1, 99.5, 100.5, 9999, 0.)[2] == -1)
    chk('gap par bura bhaav', walk(T, O, H, L, O, 0, 1, 97., 110., 9999, 0.)[:2] == (95., 3))
    chk('SELL ka SL ask par', walk(T, O, H, L, O, 0, -1, 101.2, 90., 9999, .3)[2] == -1 and walk(T, O, H, L, O, 0, -1, 101.2, 90., 9999, .1)[2] == 0)
    chk('16:00 par band', walk(T, O, H, L, O, 0, 1, 50., 150., 180, 0.)[1:] == (2, 0))
    M = Mkt('GOLD'); days = [d for d in M.days if U('2023-03-01') // 86400 <= d < U('2023-04-15') // 86400]
    full = {d: M.day(d, 7) for d in days}
    M2 = Mkt.__new__(Mkt); M2.__dict__.update(M.__dict__); same = True; nsig = 0
    for d in days[::3]:
        if full[d] is None: continue
        up, dn = full[d]['hi'], full[d]['lo']; dr, i = signal(M, full[d], up, dn, False, 0)
        if not dr: continue
        nsig += 1; cut = int(M.sf.t.values[i]) + 900; dd = M.d[M.d.t < cut]                    # signal ke baad ka data hata do
        N = Mkt.__new__(Mkt); N.inst = 'GOLD'; N.P = M.P; N.step = 60; N.d = dd; N.T = dd.t.values.astype(np.int64); N.O, N.H, N.L, N.C = (dd[x].values.astype(float) for x in 'ohlc')
        f = resample(dd, 14400); f['e20'] = f.c.ewm(span=20, adjust=False).mean(); f['e50'] = f.c.ewm(span=50, adjust=False).mean(); N.h4 = f; N.sf = resample(dd, 900); N.m5 = resample(dd, 300)
        D = N.day(d, 7); s2 = signal(N, D, D['hi'], D['lo'], False, 0)
        same &= (D['hi'], D['lo'], D['tr']) == (up, dn, full[d]['tr']) and s2 == (dr, i) and N.va(D, .7) == M.va(full[d], .7)
    chk(f'aage ka data hatao to bhi wahi ghar, trend, signal ({nsig} din)', same and nsig >= 8)
    tr = run(M, 'B'); chk('din me 1 trade, 16:00 se pehle band', len({x['t'] // 86400 for x in tr}) == len(tr) and all(x['tx'] % 86400 <= EXIT_H * 3600 for x in tr))
    chk('LOCK: 1 Jul 2026 se aage kuch nahi', M.T[-1] < U('2026-07-01'))
    print(f'selftest {ok} PASS')

def main():
    buf = io.StringIO(); res = {}
    def pr(*a): print(*a, flush=True); print(*a, file=buf)
    for inst in INST:
        M = Mkt(inst); P = M.P; iso = lambda t: str(pd.Timestamp(int(t), unit='s'))
        good = [D for D in (M.day(d, 7) for d in M.days) if D]
        res[inst] = dict(first=iso(M.T[0]), last=iso(M.T[-1]), bars=len(M.T), days=len(good), medGhar=round(float(np.median([D['hi'] - D['lo'] for D in good])), 3), halves=P['hh'], roop={})
        pr(f"\n===== {inst} · {iso(M.T[0])} → {iso(M.T[-1])} · {len(M.T)} candle · {len(good)} din · ghar ki aam chaudai {res[inst]['medGhar']} · spread {P['spr']}")
        for k in ('A', 'B', 'C') if inst == 'OILH1' else ('A', 'B', 'C', 'D'):
            tr = run(M, k); r = dict(main=parts(tr, P), stress=parts(run(M, k, spr=2 * P['spr']), P), zero=parts(run(M, k, spr=0.0), P), coin=coin(tr, run(M, k, flip=True)),
                buy=stat([x for x in tr if x['dr'] == 1], P['usd']), sell=stat([x for x in tr if x['dr'] == -1], P['usd']),
                years={str(y): stat([x for x in tr if pd.Timestamp(x['t'], unit='s').year == y], P['usd']) for y in sorted({pd.Timestamp(x['t'], unit='s').year for x in tr})})
            if k == 'B': r['against'] = parts(run(M, k, trend='against'), P)
            if k == 'D':
                f = [parts(run(M, 'D', wall=fake_ghar(M, .70, s)), P)['all'] for s in range(20)]
                r['fake'] = dict(avgR=[x['avgR'] for x in f], mean=round(float(np.mean([x['avgR'] for x in f])), 3), n=round(float(np.mean([x['n'] for x in f]))), beat=int(sum(r['main']['all']['avgR'] > x['avgR'] for x in f)))
            r['neigh'] = {'·'.join(f'{a}={b}' for a, b in n.items()): parts(run(M, k, **n), P) for n in NEIGH[k]}
            r['verdict'] = verdict(r); res[inst]['roop'][k] = r
            pr(f"\n[{k}] {r['verdict']['final']}  {r['verdict']}")
            for n in ('all', 'h1', 'h2'): pr(f'  {n:5s}', r['main'][n])
            pr('  stress', r['stress']['all']); pr('  spr 0 ', r['zero']['all']); pr('  coin  ', r['coin']); pr('  BUY   ', r['buy']); pr('  SELL  ', r['sell'])
            pr('  saal  ', {y: (v['n'], v.get('avgR'), v.get('usd')) for y, v in r['years'].items()})
            if 'against' in r: pr('  trend ke khilaaf', r['against']['all'])
            if 'fake' in r: pr('  nakli ghar', r['fake'])
            for n, v in r['neigh'].items(): pr(f'  padosi {n:9s}', v['all'].get('n'), v['all'].get('avgR'), 'PF', v['all'].get('pfR'), '|', v['h1'].get('avgR'), v['h2'].get('avgR'))
            with open(f'{HERE}/trades-{inst}-{k}.csv', 'w') as fo:
                fo.write('entry_utc,exit_utc,side,ghar_upar,ghar_neeche,entry,sl,tp,exit,why,R,usd_0.01lot\n')
                for x in tr: fo.write(f"{iso(x['t'])},{iso(x['tx'])},{'BUY' if x['dr'] == 1 else 'SELL'},{x['up']:.3f},{x['dn']:.3f},{x['ep']:.3f},{x['sl']:.4f},{x['tp']:.4f},{x['ex']:.4f},{ {1: 'TP', -1: 'SL', 0: 'TIME'}[x['why']]},{x['R']:.4f},{x['pnl'] * P['usd']:.2f}\n")
    json.dump(res, open(f'{HERE}/results.json', 'w'), indent=1, default=float, ensure_ascii=False); open(f'{HERE}/run-output.txt', 'w').write(buf.getvalue())

if __name__ == '__main__': selftest() if '--selftest' in sys.argv else main()
