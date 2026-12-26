# ABC LEVEL — jo setting plus dikhi wo sach hai ya kismat? (nateeja dekhne ke BAAD chune gaye ummeedwar, isliye kadi jaanch)
# Chalana: python3 research/abc-level/luck.py   -> luck.json + luck-output.txt
import json, os, sys, io
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, pandas as pd
import bt
buf = io.StringIO()
def pr(*a): print(*a, flush=True); print(*a, file=buf)
def ab(M, tr, spr):
    a = np.array([x['R'] for x in tr]); b = np.array([(lambda r: r['R'] if r else 0.0)(bt.trade(M, x['s'], spr, flip=True)) for x in tr]); return a, b
out = {}
for inst, cands in (('GOLD', [('H1', 1.5), ('H1', 2.0), ('H1', 2.5), ('H1', 3.0), ('H1', 3.5)]), ('OIL', [('M15', 3.5), ('M15', 4.0), ('M15', 4.5), ('M15', 5.0), ('M15', 6.0)])):
    M = bt.Mkt(inst); P = M.P; spr = P['spread']; o = out[inst] = dict(cands={})
    # 1) puri 24 setting ka "sabse achha t" — sikke ki disha se kitni baar itna achha mil jata?
    cfg = [(tf, k, rr) for tf in ('M5', 'M15', 'H1') for k in bt.KS for rr in (0.0, 1.5)]; real = []; AB = []
    for tf, k, rr in cfg:
        tr = bt.seq(M, bt.setups(M, tf, k), spr, rr); a, b = ab(M, tr, spr); AB.append((a, b)); real.append(a.mean() / (a.std(ddof=1) / len(a) ** .5))
    g = np.random.default_rng(11); mx = []
    for _ in range(2000):
        best = -9
        for a, b in AB:
            x = np.where(g.random(len(a)) < .5, a, b); best = max(best, x.mean() / (x.std(ddof=1) / len(x) ** .5))
        mx.append(best)
    j = int(np.argmax(real)); o['best'] = dict(cfg='%s k%g RR%g' % cfg[j], t=round(float(real[j]), 2), luckPct=round(100 * float((np.array(mx) >= real[j]).mean()), 1))
    pr(f"\n== {inst}: 24 me sabse achhi {o['best']['cfg']} t={o['best']['t']} · sikke ki disha se bhi itna ya behtar {o['best']['luckPct']}% baar")
    # 2) ummeedwar + padosi
    for tf, k in cands:
        S = bt.setups(M, tf, k); tr = bt.seq(M, S, spr, 1.5); r = bt.split(tr, P); st = bt.split(bt.seq(M, S, P['stress'], 1.5, True), P)
        buy = bt.stat([x for x in tr if x['dr'] == 1], P['usd']); sell = bt.stat([x for x in tr if x['dr'] == -1], P['usd']); c = bt.coin(M, tr, spr)
        yrs = {str(y): (lambda q: (q['n'], q['avgR'], q['usd']))(bt.stat([x for x in tr if pd.Timestamp(x['t'], unit='s').year == y], P['usd'])) for y in sorted({pd.Timestamp(x['t'], unit='s').year for x in tr})}
        srt = sorted((x['pnl'] * P['usd'] for x in tr), reverse=True)
        lv = [(m, round(float(np.mean([q['R'] for q in (bt.trade(M, x['s'], 0.0, tp=x['s']['C'] * (x['s']['B'] / x['s']['A']) ** m) for x in tr) if q])), 3)) for m in (0.6, 0.8, 0.9, 1.0, 1.1, 1.2, 1.5)]
        o['cands'][f'{tf}|{k:g}'] = dict(**r, stress=st, buy=buy, sell=sell, coin=c, years=yrs, top5usd=round(sum(srt[:5]), 0), levels=lv)
        a = r['all']; pr(f"{tf} k{k:g}: n {a['n']} jeet {a['win']}% (barabari {a['fair']}%) avgR {a['avgR']} t {a['t']} ${a['usd']:.0f} DD ${a['ddUsd']:.0f} PF {a['pf']} hold {a['holdH']}h | IS {r['IS']['avgR']} (${r['IS']['usd']:.0f}) OOS {r['OOS']['avgR']} (${r['OOS']['usd']:.0f}) | stress {st['all']['avgR']} ${st['all']['usd']:.0f} | BUY {buy['avgR']} (${buy['usd']:.0f}) SELL {sell['avgR']} (${sell['usd']:.0f}) | sikka {c['coinAvgR']} beat {c['beat']}% | top5 ${sum(srt[:5]):.0f}")
        pr('    saal', yrs); pr('    TP level (AB guna, spread 0):', lv)
json.dump(out, open(os.path.join(bt.HERE, 'luck.json'), 'w'), indent=1, default=float); open(os.path.join(bt.HERE, 'luck-output.txt'), 'w').write(buf.getvalue())
