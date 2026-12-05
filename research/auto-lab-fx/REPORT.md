# SAMU AUTO LAB FX — leaderboard backtest (5 Dec 2026)

**Idea:** Instagram reel "Market Lab" (Claude agents sab chart par kai strategy test karein, jo profitable ho wahi trade de) ka forex version — EA banane se PEHLE Lab me test (owner: "ye banane se pehle iska back test kar sakte hain?").

**Data:** Exness M1 (INVESTOR-ID `data/m1`, CSV spread), 13 Aug → 19 Nov 2026, 8 symbol: EURUSD, GBPUSD, USDJPY, AUDUSD, USDCAD, USDCHF, NZDUSD, XAUUSD.
**Script:** `research/auto-lab-fx/bt.mjs` · result: `results.json`

## Niyam
- M1 → M15 candle. Signal band (closed) M15 candle par, entry agle M15 ke open par (BUY = ask, SELL = bid). SL / TP har M1 bar par check, ek hi bar me dono = SL (conservative).
- SL = 1.5 × ATR(14), TP = 2.0 × ATR(14), max 12 ghante, Friday 21:00 (server) band. Friday 19:00 ke baad / weekend / Monday 01:00 se pehle naya trade nahi. Spread > 3 × median = skip. 0.01 lot, $ me.
- Trend = M15 EMA50 vs EMA200. 5 strategy (parameter pehle se tay, data dekh kar nahi badle):
  1. **TREND_PULLBACK** — trend me EMA20 tak wapas aaya, candle wapas trend side close
  2. **BREAKOUT_20** — 20 candle high / low toota, trend ki side
  3. **RSI_TREND** — trend me RSI 40 ke upar wapas (buy) / 60 ke neeche (sell)
  4. **SWEEP_REVERSAL** — 20 candle low / high tod ke wapas andar close (stop hunt)
  5. **EMA_CROSS** — EMA9 / EMA21 cross, trend ki side
- **Leaderboard (video jaisa):** pehla hissa **IS = 13 Aug → 19 Oct** par chuno (trades ≥ 12, PF ≥ 1.2, net > 0). Doosra hissa **OOS = 20 Oct → 19 Nov** chunte waqt dekha hi nahi = imaandaar test.

## Nateeja

| | Trades | Win % | Net ($, 0.01) | PF | Max DD |
|---|---|---|---|---|---|
| Sab 40 combo — IS | 5,288 | 37.2 | −421 | 0.94 | 676 |
| Sab 40 combo — OOS | 2,793 | 38.9 | −178 | 0.95 | 644 |
| **Leaderboard chuna (IS)** — USDJPY SWEEP + AUDUSD EMA_CROSS | 239 | 46.0 | +22 | 1.22 | 12 |
| **Wahi 2, OOS (asli test)** | 127 | 37.8 | **−15** | 0.76 | 21 |
| OOS ke pehle 25 trade (paper jaisa) | 25 | 32.0 | −5.8 | 0.56 | 7 |

- Forex 7 pair akele: IS −$439, OOS −$182 — har strategy, har pair milakar minus.
- **Leaderboard ne jo chuna wo agle mahine haar gaya** (+$22 → −$15). Yahi overfitting / selection bias hai jo reel me chhupa hai ("only what beat the market is kept").
- Dono hisse plus sirf 4 / 40 combo: AUDUSD RSI_TREND (+3 / +5), AUDUSD EMA_CROSS (+6 / +5), XAUUSD RSI_TREND (+92 / +10), **XAUUSD TREND_PULLBACK (+149 / +146, PF 1.12 / 1.25, DD $185)**. 40 me 4 itna to tukke se bhi aata hai.
- XAUUSD TREND_PULLBACK akela dikhne wala: dono hisse plus, lekin PF kam aur DD bada (0.01 lot par $185) — 2026 ka gold ka tez trend iski wajah ho sakta hai. Live / paper me alag se dekhna padega.

### SL / TP badal kar (sirf jaanch, chunav ke liye nahi)
| SL / TP (× ATR) | IS net | OOS net | Leaderboard OOS |
|---|---|---|---|
| 1.5 / 2.0 (default) | −421 | −178 | −15 (2 combo) |
| 1.5 / 1.5 | −501 | −52 | +2 (1 combo) |
| 1.5 / 3.0 | −507 | −148 | +102 (2 combo, gold) |
| 1.0 / 1.0 | −773 | −196 | 0 combo pass |

Har SL / TP par poora system minus. Kisi ek variant ka plus OOS us variant ko chunne ke baad dikha — wo bhi overfitting.

## Faisla (owner ka baaki)
- Ye 5 strategy + leaderboard wala auto EA **real ke laayak nahi**.
- Agar banana ho: sirf PAPER mode, XAUUSD TREND_PULLBACK (+ leaderboard roz khud update), 25 paper trade ke baad dobara dekhna.
