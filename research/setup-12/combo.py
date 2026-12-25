# SETUP 12 — "Trend Duo" jod: S22 (H4 MA50 + D1) + S15 (MACD + EMA200 H1), GOLD + US OIL (+ BTC alag)
# har trade same risk (1R). python3 research/setup-12/combo.py -> combo.json
import sys, os, json, numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bt
legs = [('GOLD', 'S22'), ('GOLD', 'S15'), ('OILH1', 'S22'), ('OILH1', 'S15'), ('BTC', 'S22')]
allt = []; info = {}
for inst in ['GOLD', 'OILH1', 'BTC']:
    P = bt.INST[inst]; df, step = bt.load(inst); B = bt.Base(df, step); F = bt.frames(df, step, inst == 'BTC')
    for sid, name, kind, fn in bt.SETUPS:
        if (inst, sid) not in legs: continue
        for tag, spr in (('main', P['spread']), ('stress', P['stress'])):
            tr = bt.run(B, fn(F, inst == 'BTC'), P, spr)
            for t, d, r in tr: allt.append((t, inst, sid, tag, r))
def summary(rows, a, b, label):
    rows = sorted([x for x in rows if a <= x[0] < b]); r = np.array([x[4] for x in rows])
    if not len(r): return {}
    eq = np.cumsum(r); dd = float(np.max(np.maximum.accumulate(np.concatenate([[0], eq]))[1:] - eq))
    days = (b - a) / 86400 * 5 / 7
    yrs = {}
    for x in rows: yrs.setdefault(pd.Timestamp(x[0], unit='s').year, []).append(x[4])
    # sabse lambi haar ki daud
    ls = cur = 0
    for v in r:
        cur = cur + 1 if v < 0 else 0; ls = max(ls, cur)
    s = dict(label=label, n=len(r), perDay=round(len(r) / days, 2), win=round(100 * float((r > 0).mean()), 1), avgR=round(float(r.mean()), 3), sumR=round(float(r.sum()), 1), ddR=round(dd, 1), maxLossStreak=ls,
             years={y: round(float(np.sum(v)), 1) for y, v in sorted(yrs.items())})
    print(s, flush=True); return s
A = 1609459200; Bend = 1782864000   # 2021-01-01 → 2026-07-01 (gold LOCK tak, sab ek saath)
out = {}
for tag in ('main', 'stress'):
    rows = [x for x in allt if x[3] == tag]
    out[tag] = dict(
        duo_gold_oil=summary([x for x in rows if x[1] != 'BTC'], A, Bend, f'{tag}: GOLD + US OIL, S22 + S15'),
        duo_plus_btc=summary(rows, A, Bend, f'{tag}: GOLD + US OIL + BTC(S22)'),
        s22_only=summary([x for x in rows if x[2] == 'S22'], A, Bend, f'{tag}: sirf S22 teeno'),
        oil_long=summary([x for x in rows if x[1] == 'OILH1'], 1388534400, 1798000000, f'{tag}: US OIL S22 + S15, 2014 → 2026'),
    )
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'combo.json'), 'w'), indent=1)
