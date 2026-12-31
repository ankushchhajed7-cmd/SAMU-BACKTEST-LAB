"""Backtest of rules.py on Dukascopy XAUUSD M1 (bid + ask), 2021 -> Dec 2026.
Run: python3 research/gold-voice-signal/bt.py   (from Lab root)
Live behaviour copied: checks after each closed H1 bar, entry ~10 min later (GitHub run + push),
new signals only 8:00-23:00 IST Mon-Fri, a 9:00-10:00 IST signal waits until 10:00 IST.
0.01 lot: $1 price move = $1. Real bid/ask from Dukascopy (avg spread ~0.40, his broker ~0.20)."""
import sys, json, glob, os
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rules

def load():
    parts = []
    for f in sorted(glob.glob("data/dukascopy/XAUUSD_M1_*.csv.gz")):
        parts.append(pd.read_csv(f, sep="\t"))
    m = pd.concat(parts).drop_duplicates("time").sort_values("time")
    m.index = pd.to_datetime(m.time, unit="s", utc=True)
    return m

def run(m1, mode="MARKET", limit_off=5.0, label=""):
    rules.P["MODE"] = mode
    h1 = rules.resample(m1.rename(columns={"bo": "o", "bh": "h", "bl": "l", "bc": "c"})[["o", "h", "l", "c"]], "1h")
    ind = rules.indicators(h1)
    ts = m1.index.values.astype("datetime64[s]").astype(np.int64)
    bh, bl, ah, al = m1.bh.values, m1.bl.values, m1.ah.values, m1.al.values
    bo, ao = m1.bo.values, m1.ao.values
    rows = list(ind.itertuples())
    times = (ind.index + pd.Timedelta("1h"))  # close time
    trades = []; busy_until = 0; i = 0
    tsec = times.values.astype("datetime64[s]").astype(np.int64)
    while i < len(rows):
        t = tsec[i]
        if t < busy_until: i += 1; continue
        ist = times[i].tz_convert("Asia/Kolkata")
        if ist.weekday() >= 5 or not (8 <= ist.hour < 23) or (ist.weekday() == 4 and ist.hour >= 22):
            i += 1; continue
        side = rules.entry_signal(rows[i])
        if not side: i += 1; continue
        delay = 600
        if ist.hour == 9: delay = int((ist.replace(hour=10, minute=0) - ist).total_seconds()) + 600
        k = np.searchsorted(ts, t + delay)
        if k >= len(ts): break
        price = ao[k] if side == "BUY" else bo[k]
        entry = price
        if mode == "LIMIT":
            entry = price - limit_off if side == "BUY" else price + limit_off
            kend = np.searchsorted(ts, ts[k] + rules.P["LIMIT_HOURS"] * 3600)
            seg = al[k:kend] if side == "BUY" else bh[k:kend]
            hit = np.nonzero(seg <= entry)[0] if side == "BUY" else np.nonzero(seg >= entry)[0]
            if len(hit) == 0:
                trades.append(dict(t=int(ts[k]), side=side, res="CANCEL", pnl=0.0, hold=0)); busy_until = ts[min(kend, len(ts) - 1)]; i = np.searchsorted(tsec, busy_until); continue
            k = k + hit[0]
        tp, sl = rules.levels(side, entry, rows[i])
        # walk forward: exits checked minute by minute; EXIT at each later H1 close
        j = k; res = None; exit_px = None
        hidx = i + 1
        while j < len(ts) and res is None:
            nxt = tsec[hidx] if hidx < len(tsec) else ts[-1] + 1
            jend = np.searchsorted(ts, nxt)
            if side == "BUY":
                s_hit = np.nonzero(bl[j:jend] <= sl)[0]; t_hit = np.nonzero(bh[j:jend] >= tp)[0]
            else:
                s_hit = np.nonzero(ah[j:jend] >= sl)[0]; t_hit = np.nonzero(al[j:jend] <= tp)[0]
            fs = s_hit[0] if len(s_hit) else 1e18; ft = t_hit[0] if len(t_hit) else 1e18
            if fs < 1e18 or ft < 1e18:
                if fs <= ft: res, exit_px, j = "SL", sl, j + int(fs)
                else: res, exit_px, j = "TP", tp, j + int(ft)
                break
            j = jend
            if hidx < len(rows) and rules.exit_signal(side, rows[hidx]):
                kk = np.searchsorted(ts, tsec[hidx] + 600)
                if kk < len(ts):
                    res, j = "EXIT", kk; exit_px = bo[kk] if side == "BUY" else ao[kk]
                break
            hidx += 1
        if res is None: break
        pnl = (exit_px - entry) if side == "BUY" else (entry - exit_px)
        trades.append(dict(t=int(ts[k]), side=side, res=res, pnl=round(pnl, 2), hold=round((ts[j] - ts[k]) / 3600, 1)))
        busy_until = ts[j] + 3600
        i = np.searchsorted(tsec, busy_until)
    df = pd.DataFrame(trades)
    return summarize(df, label)

def summarize(df, label):
    d = df[df.res != "CANCEL"].copy()
    d["year"] = pd.to_datetime(d.t, unit="s").dt.year
    eq = d.pnl.cumsum(); dd = float((eq.cummax() - eq).max()) if len(eq) else 0
    out = dict(label=label, trades=int(len(d)), cancels=int((df.res == "CANCEL").sum()) if len(df) else 0,
               tp=int((d.res == "TP").sum()), sl=int((d.res == "SL").sum()), exit=int((d.res == "EXIT").sum()),
               win_pct=round(100 * (d.pnl > 0).mean(), 1) if len(d) else 0, net=round(float(d.pnl.sum()), 2), max_dd=round(dd, 2),
               avg_hold_h=round(float(d.hold.mean()), 1) if len(d) else 0,
               per_year={int(y): round(float(g.pnl.sum()), 2) for y, g in d.groupby("year")},
               trades_per_year={int(y): int(len(g)) for y, g in d.groupby("year")})
    return out, df

if __name__ == "__main__":
    m1 = load()
    print("M1 rows", len(m1), m1.index[0], m1.index[-1])
    res = {}
    for mode in ("MARKET", "LIMIT"):
        s, df = run(m1, mode, label=mode)
        res[mode] = s
        df.to_csv(f"research/gold-voice-signal/trades-{mode.lower()}.csv", index=False)
        print(json.dumps(s, ensure_ascii=False))
    json.dump(res, open("research/gold-voice-signal/results.json", "w"), indent=1)
