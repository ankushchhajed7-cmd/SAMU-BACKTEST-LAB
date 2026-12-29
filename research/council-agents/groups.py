"""SAMU Backtest Lab — Council GROUP vote (Ankush 29 Dec 2026): "जो एक ही भाव मापते ... उनका एक ग्रुप बना के उसे एक ही एजेंट में डालो ... उसके पीछे सब एजेंट ... इनका हम वोट लेंगे"।
Group (har ek alag jaankari), har group ka EK vote (andar ke sub-agent ki majority):
  G1 अभी का दबाव   = Price Action + Order Flow + Volume Scout        (≥2 ek taraf aur baaki ulta nahi)
  G2 चाल (5m–1H)   = Trend Navigator + Momentum + 5m EMA200
  G3 बड़ा timeframe = 1H EMA200 + 4H EMA50 (dhalaan)               (dono ek taraf)
  G4 Level         = Smart Money + kal ka high / low toota
  G5 पीछा रोक      = 1 ghante me 2 ATR+ chaal ya Bollinger |%B| ≥ 1  → us chaal ke ULTA vote
  (News / Risk = rok, Regime = sirf haalat, vote nahi)
Nateeja: h1 (+1 ATR pehle / −1 ATR, random se farak) aur Ankush ka asli niyam k25 (+$0.25 saaf pehle ya −$2 lock pehle; brake-even jeet 88.9%).
Chalao: python3 research/council-agents/groups.py rows.jsonl"""
import json, sys
R = [json.loads(l) for l in open(sys.argv[1])]
Y26 = 1767225600000
sg = lambda v: (v > 0) - (v < 0)
def maj(vals, need=2):
    s = sum(vals); p = sum(1 for v in vals if v > 0); m = sum(1 for v in vals if v < 0)
    if p >= need and m == 0: return 1
    if m >= need and p == 0: return -1
    return 0
def groups(r):
    g1 = maj([r['pa'], r['of'], r['vol']])
    g2 = maj([r['trend'], r['mom'], r['m5e200']])
    g3 = r['h1e200'] if r['h1e200'] and r['h1e200'] == r['h4e50'] else 0
    g4 = maj([r['sm'], r['pdhl']], need=1)
    up = r['r60'] >= 2 or r['bb'] >= 1; dn = r['r60'] <= -2 or r['bb'] <= -1
    g5 = -1 if up and not dn else 1 if dn and not up else 0
    return g1, g2, g3, g4, g5

def stat(rows, dirf):
    n = w = l = rw = rl = kw = kl = rkw = rkl = 0
    for r in rows:
        d = dirf(r)
        if not d: continue
        n += 1
        h = r['hb'] if d > 0 else r['hs']; w += h > 0; l += h < 0
        for hh in (r['hb'], r['hs']): rw += .5 * (hh > 0); rl += .5 * (hh < 0)
        k = r['kb'] if d > 0 else r['ks']; kw += k > 0; kl += k < 0
        for kk in (r['kb'], r['ks']): rkw += .5 * (kk > 0); rkl += .5 * (kk < 0)
    if not n: return None
    wp = 100 * w / max(1, w + l); rp = 100 * rw / max(1, rw + rl)
    kp = 100 * kw / max(1, kw + kl); rkp = 100 * rkw / max(1, rkw + rkl)
    ev = (0.25 * kw - 2 * kl) / n   # $ har trade (0.01 lot), 8 ghante me na pahuncha = 0
    return {'n': n, 'win': round(wp, 1), 'edge': round(wp - rp, 1), 'k25': round(kp, 1), 'k25rand': round(rkp, 1), 'ev': round(ev, 3)}

for r in R: r['G'] = groups(r)
def master(r, need, veto5=True, must=()):
    g = r['G']; v = list(g)
    s = sum(v)
    d = sg(s)
    if not d: return 0
    agree = sum(1 for x in v if x == d); against = sum(1 for x in v if x == -d)
    if agree < need or against: return 0
    if veto5 and g[4] == -d: return 0
    for i in must:
        if g[i] != d: return 0
    return d
RULES = {
    'आज का 5 पक्का (council)': (lambda r: r['q'] == 'ok', lambda r: r['d']),
    'council har candle (sab faisle)': (lambda r: True, lambda r: r['d']),
    'G1 दबाव अकेला': (lambda r: True, lambda r: r['G'][0]),
    'G2 चाल अकेला': (lambda r: True, lambda r: r['G'][1]),
    'G3 बड़ा timeframe अकेला': (lambda r: True, lambda r: r['G'][2]),
    'G4 Level अकेला': (lambda r: True, lambda r: r['G'][3]),
    'G5 पीछा रोक अकेला (ulta)': (lambda r: True, lambda r: r['G'][4]),
    'ग्रुप: 3+ ग्रुप साथ, कोई ulta nahi': (lambda r: True, lambda r: master(r, 3, False)),
    'ग्रुप: 3+ साथ + पीछा रोक ulta nahi': (lambda r: True, lambda r: master(r, 3, True)),
    'ग्रुप: 4+ साथ, कोई ulta nahi': (lambda r: True, lambda r: master(r, 4, False)),
    'ग्रुप: 2+ साथ (G3 zaroori) + पीछा रोक ulta nahi': (lambda r: True, lambda r: master(r, 2, True, (2,))),
    'ग्रुप: G5 + G3 saath (thakaan, bade trend ki taraf)': (lambda r: True, lambda r: r['G'][4] if r['G'][4] and r['G'][4] == r['G'][2] else 0),
}
out = {}
print(f"{'niyam':52s} {'2025: n  win edge | k25 (rand) ev$':40s} || 2026")
for k, (sel, f) in RULES.items():
    a = stat([r for r in R if r['t'] < Y26 and sel(r)], f); b = stat([r for r in R if r['t'] >= Y26 and sel(r)], f)
    out[k] = {'A': a, 'B': b}
    fm = lambda s: '—' if not s else f"{s['n']:>6} {s['win']:5.1f} {s['edge']:+5.1f} | {s['k25']:5.1f} ({s['k25rand']:5.1f}) {s['ev']:+.3f}"
    print(f"{k[:52]:52s} {fm(a)} || {fm(b)}")
if len(sys.argv) > 2: json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
