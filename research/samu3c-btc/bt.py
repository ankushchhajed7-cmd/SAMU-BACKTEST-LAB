"""SAMU 3C (v1.05 default inputs, Python port from GOLD-SIGNAL-VOICE tools/samu3c.py) on BTCUSD and XAUUSD 15m.
Counts signals per day, which of TP1 / SL the price touched first, and the $ move at the yellow exit."""
import sys, json, gzip, numpy as np, pandas as pd
sys.path.insert(0, sys.argv[1])
import samu3c as S
LAB = sys.argv[2]

def load(path, vol=None):
    d = pd.read_csv(path); d.index = pd.to_datetime(d.time, unit="s", utc=True)
    d = d.rename(columns=dict(o="o", h="h", l="l", c="c"))[list("ohlc")]
    if vol is not None:
        v = pd.read_csv(vol); v.index = pd.to_datetime(v.time, unit="s", utc=True)
        d["v"] = v.vol.resample("15min").sum().reindex(d.index).fillna(0)
    else:
        d["v"] = (d.h - d.l)
    return d[~d.index.duplicated()].sort_index()

def stats(name, df, session, spread):
    S.SESSION = session
    r = S.compute(df)
    trades = []; cur = None
    for t, row in r.iterrows():
        if cur is not None:
            if row.tp_new and not cur.get("first"): cur["first"] = "BOTH" if row.sl_new else "TP"
            elif row.sl_new and not cur.get("first"): cur["first"] = "SL"
            if row.go_yellow:
                cur["exit"] = row.c; cur["pnl"] = (row.c - cur["e"]) * cur["d"]; trades.append(cur); cur = None
        if row.start_buy or row.start_sell:
            cur = dict(t=t, d=1 if row.start_buy else -1, e=row.entry, tp=row.tp, sl=row.sl, risk=abs(row.entry - row.sl))
    T = pd.DataFrame(trades)
    days = (df.index[-1] - df.index[0]).days
    n = len(T); f = T["first"].fillna("NONE").value_counts().to_dict()
    tp = f.get("TP", 0); sl = f.get("SL", 0)
    # TP1/SL bracket result in R (1R = risk), both-same-candle counted as SL (worst case), none = exit at yellow
    R = []
    for _, x in T.iterrows():
        if x["first"] == "TP": R.append(1.0)
        elif x["first"] in ("SL", "BOTH"): R.append(-1.0)
        else: R.append(x.pnl / x.risk if x.risk > 0 else 0)
    T["R"] = R
    T["bracket_usd"] = T.R * T.risk - spread
    T["hold_usd"] = T.pnl - spread
    yrs = T.groupby(T.t.dt.year)
    out = dict(market=name, bars=len(df), start=str(df.index[0]), end=str(df.index[-1]), days=days, trades=n,
               per_day=round(n / days, 2), tp_first=tp, sl_first=sl, both_same_candle=f.get("BOTH", 0), none=f.get("NONE", 0),
               tp_pct=round(100 * tp / max(1, tp + sl + f.get("BOTH", 0)), 1), avg_risk_usd=round(T.risk.mean(), 1),
               spread_usd=spread, bracket_total_usd=round(T.bracket_usd.sum(), 0), hold_to_yellow_total_usd=round(T.hold_usd.sum(), 0),
               hold_win_pct=round(100 * (T.hold_usd > 0).mean(), 1), yellow_pct=round(100 * (r.st == 0).mean(), 1),
               by_year={int(y): dict(trades=len(g), bracket_usd=round(g.bracket_usd.sum(), 0), hold_usd=round(g.hold_usd.sum(), 0)) for y, g in yrs},
               weekend_trades=int((T.t.dt.dayofweek >= 5).sum()),
               ist_7_23_pct=round(100 * ((T.t + pd.Timedelta(minutes=15)).dt.tz_convert("Asia/Kolkata").dt.hour.between(7, 22)).mean(), 1))
    return out

btc = load(f"{LAB}/data/dukascopy-scr/BTCUSD_M15.csv.gz", f"{LAB}/data/binance-flow/BTCUSDT_5m.csv.gz")
xau = load(f"{LAB}/data/dukascopy-scr/XAUUSD_M15.csv.gz")
res = [stats("BTCUSD 15m", btc, "UTC", 20.0), stats("XAUUSD 15m", xau, "NY17", 0.20)]
print(json.dumps(res, indent=1))
json.dump(res, open("results.json", "w"), indent=1)
