"""Gold $20 signal rules (written from the "Gold $20 signal" routine prompt).
Same file is used by the Lab backtest and by GOLD-SIGNAL-VOICE live analysis.

Input: H1 bid candles (pandas DataFrame, UTC index, columns o h l c), last row = last CLOSED hour.
Rules (one trade at a time, TP = entry +/- $20):
  D1 trend : D1 close vs EMA20(D1) and EMA20 rising/falling over 3 days
  H4 trend : H4 close > EMA20 > EMA50 (BUY) / mirror (SELL)
  Volatility: ATR14(D1) >= MIN_ATR_D1 ($20 move must be normal in 1-2 days)
  H1 trigger: close beyond EMA20(H1) and RSI14(H1) not stretched
  SL       : beyond the last 12 H1 bars' swing, distance clamped to $15-25
  EXIT     : H4 close back through EMA50(H4) against the trade
"""
import pandas as pd

P = dict(MIN_ATR_D1=25.0, RSI_BUY=(45, 68), RSI_SELL=(32, 55), SWING_BARS=12,
         SL_MIN=15.0, SL_MAX=25.0, TP=20.0, MODE="MARKET", LIMIT_HOURS=24)


def ema(s, n):
    return s.ewm(span=n, adjust=False).mean()


def rsi(c, n=14):
    d = c.diff()
    up = d.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean()
    dn = (-d.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    return 100 - 100 / (1 + up / dn)


def atr(df, n=14):
    pc = df.c.shift()
    tr = pd.concat([df.h - df.l, (df.h - pc).abs(), (df.l - pc).abs()], axis=1).max(axis=1)
    return tr.ewm(alpha=1 / n, adjust=False).mean()


def resample(h1, rule, offset=None):
    r = h1.resample(rule, offset=offset, label="left", closed="left")
    return pd.DataFrame({"o": r.o.first(), "h": r.h.max(), "l": r.l.min(), "c": r.c.last()}).dropna()


def indicators(h1):
    """Columns aligned on H1 rows; higher timeframes use only CLOSED bars (no look-ahead)."""
    out = pd.DataFrame(index=h1.index)
    out["c"] = h1.c
    out["ema20"] = ema(h1.c, 20)
    out["rsi"] = rsi(h1.c)
    out["swl"] = h1.l.rolling(P["SWING_BARS"]).min()
    out["swh"] = h1.h.rolling(P["SWING_BARS"]).max()
    # D1 bars start 22:00 UTC (New York close, like MT5 brokers)
    d1 = resample(h1, "24h", offset="22h")
    d1["ema20"] = ema(d1.c, 20); d1["atr"] = atr(d1)
    d1["up"] = (d1.c > d1.ema20) & (d1.ema20 > d1.ema20.shift(3))
    d1["dn"] = (d1.c < d1.ema20) & (d1.ema20 < d1.ema20.shift(3))
    h4 = resample(h1, "4h")
    h4["e20"] = ema(h4.c, 20); h4["e50"] = ema(h4.c, 50)
    h4["up"] = (h4.c > h4.e20) & (h4.e20 > h4.e50)
    h4["dn"] = (h4.c < h4.e20) & (h4.e20 < h4.e50)
    h4["c4"] = h4.c
    # a bar is known only after it closes: shift index to its close time
    d1.index = d1.index + pd.Timedelta("1D"); h4.index = h4.index + pd.Timedelta("4h")
    t = h1.index + pd.Timedelta("1h")  # close time of each H1 row
    for name, src, cols in (("d1", d1, ["up", "dn", "atr"]), ("h4", h4, ["up", "dn", "e50", "c4"])):
        j = src[cols].reindex(t, method="ffill")
        for col in cols:
            out[f"{name}_{col}"] = j[col].values
    return out


def entry_signal(row):
    """Return 'BUY', 'SELL' or None for the last closed H1 row."""
    if pd.isna(row.d1_atr) or row.d1_atr < P["MIN_ATR_D1"]:
        return None
    if row.d1_up and row.h4_up and row.c > row.ema20 and P["RSI_BUY"][0] <= row.rsi <= P["RSI_BUY"][1]:
        return "BUY"
    if row.d1_dn and row.h4_dn and row.c < row.ema20 and P["RSI_SELL"][0] <= row.rsi <= P["RSI_SELL"][1]:
        return "SELL"
    return None


def levels(side, entry, row):
    if side == "BUY":
        dist = entry - (row.swl - 1.0)
    else:
        dist = (row.swh + 1.0) - entry
    dist = min(max(dist, P["SL_MIN"]), P["SL_MAX"])
    sl = entry - dist if side == "BUY" else entry + dist
    tp = entry + P["TP"] if side == "BUY" else entry - P["TP"]
    return round(tp, 2), round(sl, 2)


def exit_signal(side, row):
    """Structure broken: H4 closed back through EMA50 against the trade."""
    if pd.isna(row.h4_e50):
        return False
    return (side == "BUY" and row.h4_c4 < row.h4_e50) or (side == "SELL" and row.h4_c4 > row.h4_e50)
