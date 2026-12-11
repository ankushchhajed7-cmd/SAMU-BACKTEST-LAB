# SAMU SIGNAL LAB — apna BUY/SELL indicator (v0.9.28)

**Owner (11 Dec 2026):** "market ke achhe indicator (YouTube wala Linear Regression wagairah) se ek achha indicator banao, buy/sell signal dikhe, sirf TP1 rakhenge; kuch din backtest, phir EA."
Script: `bt.mjs` (`--sym XAUUSD|USDJPY`, `SLK=…` env) · Raw: `result-XAUUSD.txt`, `result-XAUUSD-wide.txt`, `result-USDJPY.txt`, `results-*.json`
Indicator: `indicators/SAMU Signal v1.00.pine`

## Kya aazmaya
Niyam (M5): UT Bot Alerts (key 1/2/3, ATR 10 aur 1), **UT Bot + LinReg candles** (YouTube / TradingView ka mashhoor combo: LinReg(11) close vs uski SMA(7)), Supertrend (10/3, 10/2, 14/4), EMA 9×21 + EMA200, LinReg 20/50 slope, Hull 55, random (tulna).
Trade: signal candle band → agle minute open par entry (spread sahit), **SL = k × ATR(14)**, **sirf ek TP1 = t × SL**, ek samay ek trade (ya ulta signal par palat), 24 ghante baad band.
Grid: k = 1, 1.5, 2, 3 (phir 3, 5, 8, 12) × t = 0.5, 1, 1.5, 2 × ignore / rev.
Chunav (IS) aur jaanch (OOS) alag: gold IS 2021–2024 / OOS 2025–2026 · USDJPY IS 2024–2025 / OOS 2026.

## Nateeja
| | Combo | IS aur OOS dono plus |
|---|---|---|
| Gold, SL 1–3 × ATR | 512 | **0** |
| Gold, SL 3–12 × ATR | 512 | **0** |
| USDJPY, SL 1.5–12 × ATR | 640 | **0** |

- Chhota SL ($3–6 gold) par har niyam ~ −0.1 R / trade: spread hi kha jaata hai.
- Bada SL par sab **~0 ke paas** (na faayda, na bada nuksan). Sabse kareeb:

| Gold, poore 6 saal | Trade | Jeet | Kul R | Saal (R) 2021…2026 |
|---|---|---|---|---|
| UT a1 c10 + LinReg, SL 8×ATR, TP1 1.5R | 2,704 | 44.3% | −6.8 | +5.5 / +6.5 / −21.9 / −24.3 / −2.7 / +30.1 |
| LinReg 20 slope, SL 12×ATR, TP1 1.5R | 2,334 | 48.9% | −9.2 | −7.4 / +25.7 / +20.3 / −33.5 / −12.5 / −1.9 |

USDJPY par yahi dono −128 R aur −82 R (3 saal).
Random baseline bahut zyada minus (−0.28 R) aaya — par woh shant (raat / weekend ke paas) candle par bhi trade leta hai jahan ATR chhota aur spread bada; isliye tulna puri barabar nahi, iska "indicator random se behtar" matlab nahi nikalna.

## Faisla
- Mashhoor free indicators (UT Bot, LinReg, Supertrend, EMA, Hull) me **koi bhi 6 saal gold / 3 saal USDJPY par TP1 ke saath pakka plus nahi**.
- Owner ke kehne par **SAMU Signal v1.00** (TradingView) banaya — sabse kareeb wala niyam (UT a1 c10 + LinReg, SL 8×ATR14, TP1 1.5R) default, sab setting badal sakte hain; chart par score table (trade, TP1 ✓, SL ✗, jeet %, kul R) taaki forward test ho sake. **EA abhi nahi** — forward test + Lab me plus aane ke baad hi.
- Indicator ka score table close par entry leta hai aur spread nahi ginta → Lab se thoda behtar dikhega.
