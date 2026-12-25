# SETUP 12 — chune hue trend setup ki pakki jaanch: saal-dar-saal, SL padosi (0.67x / 1x / 1.33x), dugna spread
# python3 research/setup-12/robust.py  -> robust.json
import sys, os, json, numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bt
PICK = ['S09', 'S13', 'S15', 'S22', 'S24']
out = {}
for inst in ['GOLD', 'OILH1', 'BTC', 'OIL']:
    P = bt.INST[inst]; df, step = bt.load(inst); B = bt.Base(df, step); F = bt.frames(df, step, inst == 'BTC')
    out[inst] = {}
    for sid, name, kind, fn in bt.SETUPS:
        if sid not in PICK: continue
        sigs = fn(F, inst == 'BTC'); row = {}
        for dm in (0.67, 1.0, 1.33):
            for tag, spr in (('main', P['spread']), ('stress', P['stress'])):
                tr = bt.run(B, sigs, P, spr, dm=dm)
                yrs = {}
                for t, d, r in tr:
                    y = pd.Timestamp(t, unit='s').year; yrs.setdefault(y, []).append(r)
                row[f'{dm}-{tag}'] = dict(n=len(tr), avgR=round(float(np.mean([x[2] for x in tr])), 3) if tr else None,
                                          years={y: [len(v), round(float(np.sum(v)), 1)] for y, v in sorted(yrs.items())})
        out[inst][sid] = row
        m = row['1.0-main']
        print(inst, sid, name, '| 0.67x', row['0.67-main']['avgR'], '1x', m['avgR'], '1.33x', row['1.33-main']['avgR'], '| stress', row['1.0-stress']['avgR'],
              '| saal', ' '.join(f"{y}:{v[1]:+.1f}({v[0]})" for y, v in m['years'].items()), flush=True)
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'robust.json'), 'w'), indent=1)
