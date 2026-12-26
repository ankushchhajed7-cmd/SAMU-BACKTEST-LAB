# 5m PRESSURE — "TP tak hold" jaanch: time-out 24 ghante, koi SL nahi (aapka S7 jaisa: trade ko chhodte nahi)
# Sawaal: kitne trade TP tak pahunchte hain, kitni der me, beech me kitna ulta jaata hai (−$3 = S7 lock shuru),
#         aur 24 ghante me bhi TP na mile to kya haal.
# Chalao: python3 -I hold.py <data.csv.gz> [out.json]
import sys, json
import os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bt

W = 1440
SP = bt.MAIN_SPREAD


def sim_hold(m, ent, dirs, tp, sp, chunk=8000):
    n = len(m['o']); keep = ent + W < n; ent = ent[keep]; dirs = dirs[keep]
    mv = tp / bt.LOT_MULT
    exit_idx = np.empty(len(ent), np.int64); pnl = np.empty(len(ent)); hit = np.empty(len(ent), bool); mae = np.empty(len(ent))
    for s in range(0, len(ent), chunk):
        e = ent[s:s + chunk]; d = dirs[s:s + chunk]; buy = d > 0
        idx = e[:, None] + np.arange(W); H = m['h'][idx]; L = m['l'][idx]
        ep = np.where(buy, m['o'][e] + sp, m['o'][e])
        hh = np.where(buy[:, None], H >= (ep + mv)[:, None], (L + sp) <= (ep - mv)[:, None])
        ah = hh.any(1); fi = np.where(ah, hh.argmax(1), W - 1)
        ce = m['c'][e + W - 1]
        pnl[s:s + chunk] = np.where(ah, tp, np.where(buy, ce - ep, ep - (ce + sp)) * bt.LOT_MULT)
        adv = np.where(buy[:, None], L - ep[:, None], ep[:, None] - (H + sp))
        adv = np.where(np.arange(W)[None, :] <= fi[:, None], adv, np.inf)
        mae[s:s + chunk] = adv.min(1) * bt.LOT_MULT
        exit_idx[s:s + chunk] = e + fi; hit[s:s + chunk] = ah
    take = np.zeros(len(ent), bool); busy = -1
    for j in range(len(ent)):
        if ent[j] > busy:
            take[j] = True; busy = exit_idx[j]
    mins = (exit_idx - ent + 1)[take]
    p = pnl[take]; h = hit[take]; ma = mae[take]
    return dict(n=int(take.sum()), tp_hit=round(100 * float(h.mean()), 2),
                mins_median=float(np.median(mins[h])) if h.any() else None,
                mins_p90=float(np.percentile(mins[h], 90)) if h.any() else None,
                avg=round(float(p.mean()), 4), total=round(float(p.sum()), 2),
                not_hit_avg=round(float(p[~h].mean()), 2) if (~h).any() else 0.0,
                worst=round(float(p.min()), 2), mae_worst=round(float(ma.min()), 2),
                mae_p99=round(float(np.percentile(ma, 1)), 2),
                s7_lock_pct=round(100 * float((ma <= -bt.S7_LOCK_USD).mean()), 2),
                minus10_pct=round(100 * float((ma <= -10).mean()), 2))


def main():
    m = bt.load(sys.argv[1]); f = bt.build5(m); F = bt.features(f); S = bt.signals_5m(f, F)
    nxt = np.append(f['i1'][1:], -1); contig = np.append((f['t'][1:] - f['t'][:-1]) == 300, False)
    sets = {}
    for name, sign in [('B4 taker>=0.56 + volume 1.5x', -1), ('B5 3 lagatar same rang', -1),
                       ('B3 taker BUY >=0.58', 1), ('B1 body>=60% + close kinare', 1)]:
        d = S[name]; ok = (d != 0) & contig
        sets[name + (' (ULTA)' if sign < 0 else ' (follow)')] = (nxt[ok], sign * d[ok])
    allent = nxt[contig]
    rs = np.random.default_rng(7)
    sets['CONTROL har candle random disha'] = (allent, rs.choice([-1, 1], size=len(allent)))
    out = {}
    for name, (e, d) in sets.items():
        for tp in bt.TPS:
            out[f'{name} | TP {tp:.2f}'] = sim_hold(m, e, d, tp, SP)
            print(name, tp, out[f'{name} | TP {tp:.2f}'], flush=True)
    json.dump(dict(spread=SP, hold_minutes=W, rows=out), open(sys.argv[2] if len(sys.argv) > 2 else 'results-hold.json', 'w'), indent=1)


if __name__ == '__main__':
    main()
