# SAMU AUTO LAB FX — leaderboard backtest (5 Dec 2026, v0.9.19 engine)

**Idea:** Instagram reel "Market Lab" (Claude agents sab chart par kai strategy test karein, jo profitable ho wahi trade de) ka forex version — EA banane se PEHLE Lab me test (owner: "ye banane se pehle iska back test kar sakte hain?").

**Data:** Exness M1 (INVESTOR-ID `data/m1`, CSV spread), 13 Aug → 19 Nov 2026, 8 symbol: EURUSD, GBPUSD, USDJPY, AUDUSD, USDCAD, USDCHF, NZDUSD, XAUUSD.
**Script:** `bt.mjs` (niyam `engine.mjs` me — gold.mjs aur aage EA bhi wahi) · result: `results.json`
**Gold ka 6 saal ka alag jaanch:** `GOLD-REPORT.md`

> v0.9.18 ke number v0.9.19 me thode badle: engine me fill aur sakht kiye (gap me minute ke open par SL / TP, time-exit minute ke open par, weekend / data gap ke baad pehla bar nahi). Neeche sab number naye engine ke hain.

## Niyam
- M1 → M15 candle. Signal band (closed) M15 candle par, entry agle M15 ke pehle minute ke open par (BUY = ask, SELL = bid). SL / TP har M1 bar par check; ek hi minute me dono = SL; minute ka open hi SL / TP ke paar (gap) = us open par band.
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
| Sab 40 combo — IS | 5,628 | 37.2 | −720 | 0.90 | 820 |
| Sab 40 combo — OOS | 2,992 | 38.9 | −215 | 0.94 | 640 |
| **Leaderboard chuna (IS)** — USDJPY SWEEP + AUDUSD EMA_CROSS | 246 | 45.9 | +24 | 1.22 | 11 |
| **Wahi 2, OOS (asli test)** | 134 | 38.1 | **−14** | 0.78 | 21 |
| OOS ke pehle 25 trade (paper jaisa) | 25 | 28.0 | −6.6 | 0.50 | 8 |

- Forex 7 pair akele: IS −$480, OOS −$199.
- **Leaderboard ne jo chuna wo agle mahine haar gaya** (+$24 → −$14). OOS hafte: −7.3, −0.3, −4.2, −4.5, +2.2. Yahi selection bias hai jo reel me chhupa hai ("only what beat the market is kept").
- Dono hisse plus sirf 4 / 40 combo: AUDUSD RSI_TREND (+3 / +6), AUDUSD EMA_CROSS (+6 / +5), XAUUSD RSI_TREND (+77 / +23), XAUUSD TREND_PULLBACK (+86 / +174). 40 me 4 itna to tukke se bhi aata hai.
- XAUUSD TREND_PULLBACK ko 2021–2026 (6 saal) par alag se jaancha → **har saal minus** (`GOLD-REPORT.md`).

### SL / TP badal kar (sirf jaanch, chunav ke liye nahi)
| SL / TP (× ATR) | IS net | OOS net | Leaderboard OOS |
|---|---|---|---|
| 1.5 / 2.0 (default) | −720 | −215 | −14 (2 combo) |
| 1.5 / 1.5 | −758 | −161 | +2 (1 combo) |
| 1.5 / 3.0 | −667 | −149 | +118 (2 combo, ek gold) |
| 1.0 / 1.0 | −956 | −232 | 0 combo pass |

Har SL / TP par poora system minus. Kisi ek variant ka plus OOS us variant ko chunne ke baad dikha — wo bhi overfitting.

## Faisla
- Ye 5 strategy + leaderboard wala auto EA **real ke laayak nahi**, aur gold TREND_PULLBACK bhi 6 saal ke test me fail (`GOLD-REPORT.md`). EA nahi banaya.
