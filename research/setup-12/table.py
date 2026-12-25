# results-*.json se RESULTS.md ki badi table (avgR IS / OOS, random disha se kitni baar behtar)
import json, os
H = os.path.dirname(os.path.abspath(__file__))
R = {k: json.load(open(os.path.join(H, f'results-{k}.json'))) for k in ['OIL', 'OILH1', 'GOLD', 'BTC']}
ids = list(R['GOLD']['setups'].keys())
print('| # | Setup | US OIL 2025 / 2026 | US OIL 13 saal (2014–20 / 2021–26) | GOLD (2021–23 / 2024–26) | BTC (2021–23 / 2024–26) | trade/din (gold) |')
print('|---|---|---|---|---|---|---|')
def cell(inst, sid):
    s = R[inst]['setups'].get(sid)
    if not s: return '—'
    m = s['main']; i = m['IS'].get('avgR'); o = m['OOS'].get('avgR')
    if i is None or o is None: return '—'
    tag = ' ✅' if (i > 0 and o > 0) else ''
    return f"{i:+.2f} / {o:+.2f}{tag}"
for sid in ids:
    nm = R['GOLD']['setups'][sid]['name']
    print(f"| {sid} | {nm} | {cell('OIL', sid)} | {cell('OILH1', sid)} | {cell('GOLD', sid)} | {cell('BTC', sid)} | {R['GOLD']['setups'][sid]['main']['all'].get('perDay', 0)} |")
