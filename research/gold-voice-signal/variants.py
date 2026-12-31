"""A few sensible variants of rules.py, each judged on both halves (2021-23, 2024-26)."""
import sys, os, json, copy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rules, bt
import pandas as pd
base = copy.deepcopy(rules.P)
V = [
 ("V1 MARKET (routine jaisa)", "MARKET", 5, {}),
 ("V2 LIMIT $5 peeche", "LIMIT", 5, {}),
 ("V3 LIMIT $3 peeche", "LIMIT", 3, {}),
 ("V4 LIMIT $5 + ATR>=30", "LIMIT", 5, {"MIN_ATR_D1": 30.0}),
 ("V5 LIMIT $5 + SL hamesha $20", "LIMIT", 5, {"SL_MIN": 20.0, "SL_MAX": 20.0}),
 ("V6 MARKET pullback RSI", "MARKET", 5, {"RSI_BUY": (40, 55), "RSI_SELL": (45, 60)}),
]
m1 = bt.load(); out = []
for name, mode, off, ch in V:
    rules.P.clear(); rules.P.update(copy.deepcopy(base)); rules.P.update(ch)
    s, df = bt.run(m1, mode, off, name)
    d = df[df.res != "CANCEL"]; y = pd.to_datetime(d.t, unit="s").dt.year
    s["half_2021_23"] = round(float(d[y <= 2023].pnl.sum()), 2); s["half_2024_26"] = round(float(d[y >= 2024].pnl.sum()), 2)
    out.append(s)
    print(f'{name:32s} trades {s["trades"]:4d} win {s["win_pct"]:5.1f}% net {s["net"]:8.2f} DD {s["max_dd"]:7.2f} | 21-23 {s["half_2021_23"]:8.2f} 24-26 {s["half_2024_26"]:8.2f} | {s["per_year"]}')
json.dump(out, open("research/gold-voice-signal/variants.json", "w"), indent=1, ensure_ascii=False)
