# ASIA GHAR — do sawaal: (1) 8 khaano me se kam se kam 1 kismat se paas hona kitna aam hai? (2) OIL C ka 21 mahine wala paas 11 saal ke H1 data se kyon alag hai?
# Yeh jaanch nateeja dekhne ke BAAD jodi gayi; paas ki shart README wali hi hai. Chalana: python3 -I research/asia-ghar/luck.py
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, pandas as pd, bt
out = {}
def ok(R, S, h):                       # shart 1, 2, 3 (4 = disha ka sikka, sikke ki duniya me 10% ko hi milta)
    g = R[R > 0].sum(); b = -R[R < 0].sum(); return b > 0 and g / b >= 1.2 and R[h].sum() > 0 and R[~h].sum() > 0 and S.sum() > 0
cells = {}; Ms = {}
for inst in ('GOLD', 'OIL'):
    M = Ms[inst] = bt.Mkt(inst); P = M.P
    for k in 'ABCD':
        a, b, sa, sb = (bt.run(M, k, spr=s, flip=f) for s, f in ((P['spr'], False), (P['spr'], True), (2 * P['spr'], False), (2 * P['spr'], True)))
        # dugne spread par koi trade SL doori se gir sakta hai: sirf saanjhe din
        ds = [set(x['t'] for x in q) for q in (a, b, sa, sb)]; c = set.intersection(*ds); f = lambda q: np.array([x['R'] for x in q if x['t'] in c])
        t = np.array([x['t'] for x in a if x['t'] in c]); cells[inst, k] = (f(a), f(b), f(sa), f(sb), t < P['split'], t // 86400)
rng = np.random.default_rng(11); N = 4000; hit = {c: 0 for c in cells}; any_ = 0
# ek din ek sikka per bazaar (B, C, D ek hi din par jude hue hain, isliye alag sikke se kismat zyada dikhti)
for _ in range(N):
    coin = {i: rng.random(30000) < .5 for i in ('GOLD', 'OIL')}; got = False
    for c, (a, b, sa, sb, h, d) in cells.items():
        m = coin[c[0]][d % 30000]; R = np.where(m, a, b); S = np.where(m, sa, sb); mean = R.mean()
        mu = (a.mean() + b.mean()) / 2; sd = np.sqrt((((a - b) / 2) ** 2).sum()) / len(a)     # sikke ka phailaav (90% wali shart)
        if ok(R, S, h) and mean > mu + 1.2816 * sd: hit[c] += 1; got = True
    any_ += got
out['anyPassByLuck'] = round(100 * any_ / N, 1); out['eachPassByLuck'] = {'-'.join(c): round(100 * v / N, 1) for c, v in hit.items()}
print('sikke ki disha se kam se kam 1 khaana paas:', out['anyPassByLuck'], '%', out['eachPassByLuck'])
# (2) OIL 2025–Sep 26 par H1 wala roop (signal H1 close, exit H1 candle) — kya H1 jaanch M15 ki sahi nakal hai?
bt.INST['OILH1'] = dict(bt.INST['OILH1'], lock=bt.U('2026-10-01'), split=bt.U('2026-01-01')); MH = bt.Mkt('OILH1')
MH.days = {d: None for d in MH.days if d >= bt.U('2025-01-01') // 86400}
for k in 'ABC':
    r = bt.parts(bt.run(MH, k), MH.P); out[f'oilH1style2025_26_{k}'] = r; print('OIL 2025–Sep 26, H1 roop', k, r['all'], '|', r['h1'].get('avgR'), r['h2'].get('avgR'))
# (3) GOLD B: GitHub wale daave ki avadhi (Dec 2024 se) banaam us se pehle
tr = bt.run(Ms['GOLD'], 'B'); cut = bt.U('2024-12-01')
for n, q in (('Dec 2024 -> Jun 2026', [x for x in tr if x['t'] >= cut]), ('2021 -> Nov 2024', [x for x in tr if x['t'] < cut])):
    out['goldB ' + n] = bt.stat(q, 1.0); print('GOLD B', n, out['goldB ' + n])
# (4) ghar tootne ke baad: 2 ghante me wapas andar? (gold A, pehla M15 close bahar)
for inst, M in Ms.items():
    back = tot = 0
    for d in M.days:
        D = M.day(d, 7)
        if D is None: continue
        dr, i = bt.signal(M, D, D['hi'], D['lo'], False, 0)
        if not dr or i + 8 >= len(M.sf): continue
        c = M.sf.c.values[i + 8]; tot += 1; back += D['lo'] <= c <= D['hi']
    out['backIn2h ' + inst] = [int(back), tot]; print(inst, 'tootne ke 2 ghante baad wapas ghar me:', back, '/', tot, round(100 * back / tot, 1), '%')
json.dump(out, open(os.path.join(bt.HERE, 'luck.json'), 'w'), indent=1, default=float, ensure_ascii=False)
