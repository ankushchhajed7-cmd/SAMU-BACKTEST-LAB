"""Ankush (1 Jan 2027): add BTC to the main daily "$20 profit" voice signal (Gold Signal Voice app).
Same rules as gold (tools/rules.py = rules.py here: D1 EMA20 trend + H4 EMA20>EMA50 + D1 ATR floor + H1 EMA20/RSI trigger),
same no-SL plan as bt_avg.py (each entry its own TP, new entry only after the market goes GAP against the newest open entry,
LIMIT entry OFF away, cancelled after 24 h). Only the $ sizes change, because BTC moves ~14x more $ than gold.
Sizes tested: TP = $300 (about the same % move as gold's $20), $500, $1,000, $2,000 (= $20 profit on 0.01 BTC).
GAP = 2.5 x TP, OFF = TP / 4, MIN_ATR_D1 = 1.5 x TP (gold: 50 / 5 / 30 for TP 20).
Data: Dukascopy BTCUSD 15m (data/dukascopy-scr), bid; ask = bid + SPREAD ($15). Weekdays only (as gold) vs every day.
Run: python3 research/gold-voice-signal/bt_btc.py"""
import sys, os, json
import pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rules
from bt_avg import run
import bt_avg

SPREAD = 15.0
here = os.path.dirname(os.path.abspath(__file__)); lab = os.path.dirname(os.path.dirname(here))
d = pd.read_csv(os.path.join(lab, "data/dukascopy-scr/BTCUSD_M15.csv.gz")); d.index = pd.to_datetime(d.time, unit="s", utc=True)
r = d.resample("1h")
h = pd.DataFrame({"bo": r.o.first(), "bh": r.h.max(), "bl": r.l.min(), "bc": r.c.last()}).dropna()
for k in ("o", "h", "l", "c"): h["a" + k] = h["b" + k] + SPREAD
h = h[["bo", "bh", "bl", "bc", "ao", "ah", "al", "ac"]]
hb = h.rename(columns={"bo": "o", "bh": "h", "bl": "l", "bc": "c"})[["o", "h", "l", "c"]]

def run_days(hh, ii, everyday, **kw):
    if not everyday:
        return run(hh, ii, **kw)
    # every day: same engine, but treat Sat/Sun like weekdays by shifting the weekday check off
    orig = pd.Timestamp.weekday
    try:
        pd.Timestamp.weekday = lambda self: 0
        return run(hh, ii, **kw)
    finally:
        pd.Timestamp.weekday = orig

out = {}
for tp in (300.0, 500.0, 1000.0, 2000.0):
    rules.P["MIN_ATR_D1"] = 1.5 * tp
    ind = rules.indicators(hb)
    for everyday in (False, True):
        for period, a, b in (("Jul 2024-Dec 2026", None, None), ("2024-2025", None, "2026-01-01"), ("2026", "2026-01-01", None)):
            hh = h.loc[a:b] if (a or b) else h; ii = ind.loc[hh.index]
            res = run_days(hh, ii, everyday, mode="LIMIT", off=tp / 4, gap=2.5 * tp, tpd=tp)
            name = f"TP ${int(tp)} | {'har din' if everyday else 'Mon-Fri'} | {period}"
            out[name] = res
            print(f"{name:42s} TP {res['tp_hits']:4d} +${res['realized']:9.0f} | open {res['open_end']:2d} float ${res['floating_end']:9.0f} net ${res['net_end']:9.0f} | max open {res['max_open_together']:2d} worst float ${res['worst_floating']:9.0f} | hold med {res['hold_days_median']}d p90 {res['hold_days_p90']}d max {res['hold_days_max']}d")
json.dump(out, open(os.path.join(here, "btc-results.json"), "w"), indent=1, ensure_ascii=False)
