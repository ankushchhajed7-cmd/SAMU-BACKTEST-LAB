# results-BTC.json se chhoti table: main spread par har signal ka A (2025) / B (2026) avg vs random disha
import json, sys
R = json.load(open(sys.argv[1]))
sp = float(sys.argv[2]) if len(sys.argv) > 2 else R['meta']['main_spread']
rows = [r for r in R['rows'] if r['spread'] == sp]
print(f"spread ${sp}  | sig | tp | to | n/day | win% | avgA vs randA | avgB vs randB | edgeA edgeB | total | worst | DD | S7%")
out = []
for r in rows:
    if 'rand' not in r: continue
    a, b, x = r['A'], r['B'], r['rand']
    if a.get('n', 0) == 0 or b.get('n', 0) == 0: continue
    ea = a['avg'] - x['a_mean']; eb = b['avg'] - x['b_mean']
    out.append((min(ea, eb), r, ea, eb))
out.sort(key=lambda z: -z[0])
for m, r, ea, eb in out[:int(sys.argv[3]) if len(sys.argv) > 3 else 25]:
    a, b, x, al = r['A'], r['B'], r['rand'], r['all']
    print(f"{r['sig'][:42]:42s} {r['tp']:.2f} {r['to']:3d} | {al['perday']:5} | {al['win']:5} | {a['avg']:+.4f} vs {x['a_mean']:+.4f} (p95 {x['a_p95']:+.4f}) | {b['avg']:+.4f} vs {x['b_mean']:+.4f} (p95 {x['b_p95']:+.4f}) | {ea:+.4f} {eb:+.4f} | {al['total']:+8.2f} | {al['worst']:+6.2f} | {al['dd']:6.2f} | {al['s7']}")
