# SAMU Backtest Lab — 5m PRESSURE part 2: EXIT TEST (Ankush 26 Dec 2026: "हाँ, exit test करो")
# Sawaal: BTC par chhota fixed TP ki jagah S7 jaisa lock + trailing ($0.25 lock, $0.10 trail) behtar hai?
# Data: Binance BTCUSDT 1-second klines (GitHub Actions workflow pressure5m-exit.yml me download, repo me nahi rakhte).
#       Binance bhaav = Exness bid, ask = bid + spread. 0.01 lot: $1 bhaav = $0.01.
# Entry: har 5 min (UTC :00, :05 ...) ke pehle second ke open par, ek waqt ek trade. Entry me koi hunar nahi
#        (pichhle test me koi dabaav-signal random se behtar nahi tha), isliye SAB BUY aur SAB SELL dono chala ke
#        aadha-aadha: disha ka asar hat jaata hai, sirf exit ka asar bachta hai.
# Exit: fixed TP (net) ya trailing: P&L >= trigger -> lock; stop = max(floor, peak - trail); stop chhua -> band;
#       cap (jaise S7 $0.50) chhua -> band. Phir bhi nahi to time-out (15 min / 60 min / 24 ghante) par.
#       Ek second ke andar: stop pehle (pichhle second tak ke peak se), phir cap, phir peak update.
# Chalao: python3 -I exit.py <zip folder> <out.json>   |   python3 -I exit.py --selftest
import sys, os, json, glob, zipfile, io, time
import numpy as np

LOT = 0.01
S7_LOCK = 3.0
SPREADS = [7.0, 3.5]
TOS = [15, 60, 1440]
EXITS = [
    ('FIX 0.10', ('fix', 0.10)),
    ('FIX 0.20', ('fix', 0.20)),
    ('FIX 0.30', ('fix', 0.30)),
    ('FIX 0.50', ('fix', 0.50)),
    ('S7: lock 0.25, trail 0.10, cap 0.50', ('trail', 0.25, 0.25, 0.10, 0.50)),
    ('lock 0.25, trail 0.10, cap nahi', ('trail', 0.25, 0.25, 0.10, None)),
    ('lock 0.25, trail 0.10, cap 1.00', ('trail', 0.25, 0.25, 0.10, 1.00)),
    ('v11.25: +0.35 par lock 0.25, trail 0.10', ('trail', 0.35, 0.25, 0.10, None)),
    ('lock 0.10, trail 0.05', ('trail', 0.15, 0.10, 0.05, None)),
    ('lock 0.10, trail 0.10', ('trail', 0.20, 0.10, 0.10, None)),
    ('lock 0.25, trail 0.20', ('trail', 0.25, 0.25, 0.20, None)),
    ('+0.50 par lock 0.30, trail 0.20', ('trail', 0.50, 0.30, 0.20, None)),
    ('+1.00 par lock 0.50, trail 0.50', ('trail', 1.00, 0.50, 0.50, None)),
]

D = {}


def load_zips(folder):
    import pandas as pd
    parts = []
    for z in sorted(glob.glob(os.path.join(folder, '*.zip'))):
        with zipfile.ZipFile(z) as zf:
            for nm in zf.namelist():
                df = pd.read_csv(zf.open(nm), header=None, usecols=[0, 1, 2, 3, 4])
                df = df.apply(pd.to_numeric, errors='coerce').dropna()
                parts.append(df.to_numpy(np.float64))
        print('loaded', z, flush=True)
    a = np.concatenate(parts)
    t = a[:, 0]
    t = np.where(t > 1e14, t // 1_000_000, t // 1000).astype(np.int64)
    o = np.argsort(t, kind='stable'); a = a[o]; t = t[o]
    u = np.concatenate([[True], t[1:] != t[:-1]])
    return dict(t=t[u], o=a[u, 1], h=a[u, 2], l=a[u, 3], c=a[u, 4])


def pnl_paths(i, j, d, sp):
    o, h, l, c = D['o'], D['h'], D['l'], D['c']
    if d > 0:
        e = o[i] + sp
        return e, (h[i:j] - e) * LOT, (l[i:j] - e) * LOT, (c[i:j] - e) * LOT, (o[i:j] - e) * LOT
    e = o[i]
    return e, (e - (l[i:j] + sp)) * LOT, (e - (h[i:j] + sp)) * LOT, (e - (c[i:j] + sp)) * LOT, (e - (o[i:j] + sp)) * LOT


def one_trade(i, d, sp, ex, W):
    """Lautaata (exit index, pnl, mae, kis wajah: 0 tp/stop/cap, 1 time-out)."""
    n = len(D['o']); end = min(i + W, n)
    peak = -np.inf; mae = np.inf; pos = i; seg = 600
    while pos < end:
        j = min(pos + seg, end)
        _, fh, al, cl, op = pnl_paths(i, j, d, sp)
        fh = fh[pos - i:]; al = al[pos - i:]; cl = cl[pos - i:]; op = op[pos - i:]
        if ex[0] == 'fix':
            hit = np.flatnonzero(fh >= ex[1])
            if len(hit):
                k = hit[0]; mae = min(mae, al[:k + 1].min())
                return pos + k, ex[1], mae, 0
        else:
            _, T, F, Dt, C = ex
            pk = np.maximum.accumulate(np.concatenate([[peak], fh]))   # pk[k] = peak tak second k-1
            pprev = pk[:-1]
            act = pprev >= T
            stop = np.maximum(F, pprev - Dt)
            hs = act & (al <= stop)
            hc = (fh >= C) if C is not None else np.zeros(len(fh), bool)
            ks = np.flatnonzero(hs); kc = np.flatnonzero(hc)
            k1 = ks[0] if len(ks) else len(fh); k2 = kc[0] if len(kc) else len(fh)
            if k1 < len(fh) or k2 < len(fh):
                if k1 <= k2:
                    k = k1; p = min(stop[k], op[k])
                else:
                    k = k2; p = C
                mae = min(mae, al[:k + 1].min())
                return pos + k, p, mae, 0
            peak = pk[-1]
        mae = min(mae, al.min())
        pos = j; seg = min(seg * 4, 86400)
    e = D['o'][i] + sp if d > 0 else D['o'][i]
    ce = D['c'][end - 1]
    p = (ce - e) * LOT if d > 0 else (e - (ce + sp)) * LOT
    return end - 1, float(p), mae, 1


def run(args):
    ex_name, ex, to, sp, d = args
    t = D['t']; W = to * 60
    starts = np.flatnonzero((t % 300) == 0)
    res = []; busy = -1; si = 0
    while si < len(starts):
        i = starts[si]
        if i <= busy:
            si = np.searchsorted(starts, busy + 1); continue
        if i + W >= len(t):
            break
        k, p, mae, why = one_trade(i, d, sp, ex, W)
        res.append((t[i], p, mae, why, k - i + 1))
        busy = k; si += 1
    return ex_name, to, sp, d, np.array(res)


def stats(r):
    if len(r) == 0:
        return dict(n=0)
    p = r[:, 1]; mae = r[:, 2]; why = r[:, 3]; dur = r[:, 4]
    eq = np.cumsum(p); dd = float((np.maximum.accumulate(np.insert(eq, 0, 0))[1:] - eq).max())
    w = p > 0
    return dict(n=int(len(p)), win=round(100 * float(w.mean()), 1), avg=round(float(p.mean()), 4),
                total=round(float(p.sum()), 2), avg_win=round(float(p[w].mean()), 3) if w.any() else 0,
                avg_loss=round(float(p[~w].mean()), 3) if (~w).any() else 0, worst=round(float(p.min()), 2),
                dd=round(dd, 2), timeout_pct=round(100 * float(why.mean()), 2),
                timeout_avg=round(float(p[why == 1].mean()), 3) if (why == 1).any() else 0,
                s7_pct=round(100 * float((mae <= -S7_LOCK).mean()), 2), mae_worst=round(float(mae.min()), 2),
                dur_median_s=float(np.median(dur)))


def selftest():
    global D
    # BUY spread 0. bhaav: 100000 -> +30 (peak) -> neeche. lock 0.25 trigger, trail 0.10 => stop 0.25 jab peak 0.30
    n = 50; base = 100000.0
    path = np.full(n, base); path[5:10] = base + np.array([10, 20, 30, 28, 24]); path[10:] = base + 24
    D = dict(t=np.arange(n, dtype=np.int64) * 1 + 300 * 1000, o=path.copy(), h=path.copy(), l=path.copy(), c=path.copy())
    k, p, mae, why = one_trade(0, 1, 0.0, ('trail', 0.25, 0.25, 0.10, None), 40)
    assert why == 0 and abs(p - 0.24) < 1e-9 and k == 9, (k, p, why)   # second 9: open 24 stop 25 se neeche -> 0.24 (gap)
    # fixed TP 0.20 -> second 6
    k, p, mae, why = one_trade(0, 1, 0.0, ('fix', 0.20), 40)
    assert k == 6 and abs(p - 0.20) < 1e-9, (k, p)
    # cap 0.30 -> second 7 par cap
    k, p, mae, why = one_trade(0, 1, 0.0, ('trail', 0.25, 0.25, 0.10, 0.30), 40)
    assert k == 7 and abs(p - 0.30) < 1e-9, (k, p)
    # SELL time-out: bhaav upar gaya, SELL kabhi plus nahi -> time-out close par
    k, p, mae, why = one_trade(0, -1, 1.0, ('fix', 0.10), 20)
    assert why == 1 and k == 19 and abs(p - (-0.25)) < 1e-9, (k, p, why)
    print('selftest PASS (4)')


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        selftest(); sys.exit(0)
    t0 = time.time()
    D = load_zips(sys.argv[1])
    print('bars', len(D['t']), D['t'][0], D['t'][-1], flush=True)
    jobs = [(nm, ex, to, sp, d) for nm, ex in EXITS for to in TOS for sp in SPREADS for d in (1, -1)]
    import multiprocessing as mp
    with mp.get_context('fork').Pool(os.cpu_count()) as pool:
        out = pool.map(run, jobs, chunksize=1)
    tmid = int(np.median(D['t']))
    R = {}
    for nm, to, sp, d, r in out:
        R.setdefault((nm, to, sp), {})[d] = r
    rows = []
    for (nm, to, sp), dd in R.items():
        both = np.concatenate([dd[1], dd[-1]]) if len(dd[1]) and len(dd[-1]) else np.zeros((0, 5))
        both = both[np.argsort(both[:, 0], kind='stable')] if len(both) else both
        h1 = both[both[:, 0] < tmid] if len(both) else both; h2 = both[both[:, 0] >= tmid] if len(both) else both
        rows.append(dict(exit=nm, to=to, spread=sp, both=stats(both), buy=stats(dd[1]), sell=stats(dd[-1]),
                         half1=stats(h1), half2=stats(h2)))
    meta = dict(bars_1s=int(len(D['t'])), from_utc=int(D['t'][0]), to_utc=int(D['t'][-1]), mid_utc=tmid,
                spreads=SPREADS, timeouts=TOS, secs=round(time.time() - t0))
    json.dump(dict(meta=meta, rows=rows), open(sys.argv[2], 'w'), indent=1)
    print('done', meta, flush=True)
