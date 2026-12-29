"""SAMU Backtest Lab — Council agents: har agent / niyam ka hisaab (Ankush 29 Dec 2026).
rows.jsonl (run.mjs) padhkar: jeet %, wahi samay par random disha se farak, 2025 (A) aur 2026 (B) alag, agent aapas me kitne milte (nakal).
Chalao: python3 research/council-agents/analyze.py rows.jsonl [out.json]"""
import json, sys, math
from collections import defaultdict
F = sys.argv[1] if len(sys.argv) > 1 else 'rows.jsonl'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'research/council-agents/results.json'
R = [json.loads(l) for l in open(F)]
Y26 = 1767225600000  # 2026-01-01 UTC
import os
SP = float(os.environ.get('SP', 7))
VOT = ['trend', 'pa', 'mom', 'of', 'sm', 'vol']

def per(r): return 'A' if r['t'] < Y26 else 'B'

def stat(rows, dirf):
    """rows + har row ki disha (1/-1/0). Nateeja: n, h1 jeet %, random (wahi samay dono disha ka ausat), s6 jeet %, f60 (spread kaat ke) $"""
    n = w = l = rw = rl = s6w = s6l = rs6 = 0; f60 = 0.0; nf = 0; f15 = 0.0
    for r in rows:
        d = dirf(r)
        if not d: continue
        n += 1
        h = r['hb'] if d > 0 else r['hs']
        if h > 0: w += 1
        elif h < 0: l += 1
        # random: dono disha ka ausat
        for hh in (r['hb'], r['hs']):
            if hh > 0: rw += .5
            elif hh < 0: rl += .5
        s = r['sb'] if d > 0 else r['ss']
        if s > 0: s6w += 1
        elif s < 0: s6l += 1
        rs6 += .5 * ((r['sb'] > 0) + (r['ss'] > 0))
        if r['f60'] is not None: f60 += d * r['f60'] - SP; nf += 1
        if r['f15'] is not None: f15 += d * r['f15'] - SP
    if not n: return None
    wp = 100 * w / max(1, w + l); rp = 100 * rw / max(1, rw + rl)
    return {'n': n, 'win': round(wp, 1), 'rand': round(rp, 1), 'edge': round(wp - rp, 1), 's6': round(100 * s6w / max(1, s6w + s6l), 1),
            's6rand': round(100 * rs6 / n, 1), 'f60': round(f60 / max(1, nf), 1), 'f15': round(f15 / n, 1)}

def both(name, sel, dirf):
    a = stat([r for r in R if per(r) == 'A' and sel(r)], dirf); b = stat([r for r in R if per(r) == 'B' and sel(r)], dirf)
    return {'rule': name, 'A': a, 'B': b}

ALL = lambda r: True
res = []
# ---- Council khud ----
res.append(both('Council faisla (har candle, sab)', ALL, lambda r: r['d']))
res.append(both('Council ✅ पक्का (5-6 वोट)', lambda r: r['q'] == 'ok', lambda r: r['d']))
res.append(both('Council 6/6', lambda r: r['n'] == 6 and r['q'] == 'ok', lambda r: r['d']))
res.append(both('Council 5/6', lambda r: r['n'] == 5 and r['q'] == 'ok', lambda r: r['d']))
res.append(both('Council ⚠ कमज़ोर', lambda r: r['q'] == 'weak', lambda r: r['d']))
for ty in ('MARKET', 'LIMIT', 'STOP'):
    res.append(both(f'पक्का + {ty}', lambda r, ty=ty: r['q'] == 'ok' and r['ty'] == ty, lambda r: r['d']))
res.append(both('पक्का ULTA (fade)', lambda r: r['q'] == 'ok', lambda r: -r['d']))
# ---- har agent ----
for k in VOT:
    res.append(both(f'agent {k} (साथ)', ALL, lambda r, k=k: r[k]))
    res.append(both(f'agent {k} ULTA', ALL, lambda r, k=k: -r[k]))
# ---- naye umeedwar ----
CAND = {
    'h1e200 (1H EMA200 side)': lambda r: r['h1e200'],
    'h4e50 (4H EMA50 side+dhalaan)': lambda r: r['h4e50'],
    'h1e50 (1H EMA50 side)': lambda r: r['h1e50'],
    'm5e200 (5m EMA200 side)': lambda r: r['m5e200'],
    'kal ka high/low toota': lambda r: r['pdhl'],
    'kal ka high/low toota ULTA': lambda r: -r['pdhl'],
    'VWAP side': lambda r: r['vwap'],
    'VWAP ULTA': lambda r: -r['vwap'],
    'BB khincha (|%B|>1) ULTA': lambda r: (-1 if r['bb'] > 1 else 1 if r['bb'] < -1 else 0),
    'BB bahut khincha (|%B|>1.5) ULTA': lambda r: (-1 if r['bb'] > 1.5 else 1 if r['bb'] < -1.5 else 0),
    '1 ghante me 3 ATR+ chaal ULTA': lambda r: (-1 if r['r60'] > 3 else 1 if r['r60'] < -3 else 0),
    'taker 15 min >55% saath': lambda r: (1 if r['tb15'] > .55 else -1 if r['tb15'] < .45 else 0),
    'taker 15 min >55% ULTA': lambda r: (-1 if r['tb15'] > .55 else 1 if r['tb15'] < .45 else 0),
    'taker 60 min >53% saath': lambda r: (1 if r['tb60'] > .53 else -1 if r['tb60'] < .47 else 0),
}
for k, f in CAND.items(): res.append(both('naya: ' + k, ALL, f))
# ---- पक्का + filter ----
OK = lambda r: r['q'] == 'ok'
FIL = {
    'पक्का + 4H EMA50 saath': lambda r: OK(r) and r['h4e50'] == r['d'],
    'पक्का + 4H EMA50 ulta': lambda r: OK(r) and r['h4e50'] == -r['d'],
    'पक्का + 1H EMA200 saath': lambda r: OK(r) and r['h1e200'] == r['d'],
    'पक्का + khincha nahi (|%B|<1)': lambda r: OK(r) and abs(r['bb']) < 1,
    'पक्का + khincha (|%B|>=1)': lambda r: OK(r) and abs(r['bb']) >= 1,
    'पक्का + 1 ghante chaal <2 ATR (disha me)': lambda r: OK(r) and r['r60'] * r['d'] < 2,
    'पक्का + 1 ghante chaal >=2 ATR (peeche bhaagna)': lambda r: OK(r) and r['r60'] * r['d'] >= 2,
    'पक्का + 5m ADX>=25': lambda r: OK(r) and (r['reg'] or 0) >= 25,
    'पक्का + 5m ADX<20': lambda r: OK(r) and (r['reg'] or 0) < 20,
    'पक्का + 1H ADX>=25': lambda r: OK(r) and (r['adx1h'] or 0) >= 25,
    'पक्का + ATR kam (niche 30%)': lambda r: OK(r) and r['atrp'] < .3,
    'पक्का + ATR zyada (upar 30%)': lambda r: OK(r) and r['atrp'] > .7,
    'पक्का + 4H saath + khincha nahi': lambda r: OK(r) and r['h4e50'] == r['d'] and abs(r['bb']) < 1,
}
for k, f in FIL.items(): res.append(both(k, f, lambda r: r['d']))
# ---- nakal: agent aapas me kitne milte (dono ne vote diya to same disha %) ----
corr = {}
for i, a in enumerate(VOT):
    for b in VOT[i + 1:]:
        s = d = 0
        for r in R:
            if r[a] and r[b]:
                if r[a] == r[b]: s += 1
                else: d += 1
        corr[f'{a}-{b}'] = round(100 * s / max(1, s + d), 1)
vote_rate = {k: round(100 * sum(1 for r in R if r[k]) / len(R), 1) for k in VOT}
json.dump({'rows': len(R), 'results': res, 'same_pct': corr, 'vote_rate': vote_rate}, open(OUT, 'w'), ensure_ascii=False, indent=1)
def fmt(s): return '—' if not s else f"{s['n']:>6} {s['win']:5.1f} {s['rand']:5.1f} {s['edge']:+5.1f} | s6 {s['s6']:5.1f}/{s['s6rand']:5.1f} | f60 {s['f60']:+7.1f}"
print('rows', len(R))
print(f"{'rule':48s} {'A 2025: n win rand edge':40s} || B 2026")
for x in res: print(f"{x['rule'][:48]:48s} {fmt(x['A'])} || {fmt(x['B'])}")
print('same %', corr); print('vote rate %', vote_rate)
