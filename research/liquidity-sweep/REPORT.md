# Liquidity Sweep (QUANT PILOT) — 6 saal ka backtest (11 Dec 2026)

Strategy: Sumedh Kumar ka **QUANT PILOT** (github.com/sumedhkumar/sumedhkumarQP). Lab engine `runSweep` (v0.7.0 port, `docs/SWEEP-RULES.md`), default settings, **koi parameter yahan chuna nahi**.
Script: `research/liquidity-sweep/bt6y.js` · raw: `result.txt`, `results.json` · chalane me ~40 sec.

## Data
- **Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04** (`data/dukascopy`, bid + ask, UTC).
- **Exness XAUUSDm M1 10 Aug → 19 Nov 2026** (`research/gold-killer/data`, tick volume + spread) — milaan ke liye.
- $10,000, 1% risk / trade, London + NY, confidence ≥ 7, max 2 open, daily DD 4%.
- Spread: **fixed 240 pts ($0.24, Exness median)**. Dukascopy ka apna spread 2025–26 me $0.79–0.96 avg hai → Guardian ki $0.35 limit har setup rok deti hai (2025, 2026 me 0 trade), isliye main test $0.24 par.

## A. Milaan (pehla 19 Nov test dobara)
| Run | Trades | Net | DD |
|---|---|---|---|
| Exness, CSV spread (19 Nov jaisa) | 28 | **−$400** (bilkul same) | 11.7% |
| Exness, $0.24, tick volume hata ke | 27 | −$307 | 10.7% |
| Dukascopy, same khidki, $0.24 | 26 | −$245 | 7.8% |

Dukascopy me tick volume nahi → "volume spike" +1 nahi milta. Exness par iska asar chhota (1 trade). Dukascopy wahi tasveer deta hai.

## B. Har saal alag ($10k har saal naya, REAL = agle M1 open par fill, $0.24)
| Saal | Gold price | Trades | Net | Win | PF | DD |
|---|---|---|---|---|---|---|
| 2021 | $1,681–1,950 | 152 | −$200 (−2.0%) | 27% | 0.97 | 17.5% |
| 2022 | $1,625–2,047 | 133 | **+$3,049 (+30.5%)** | 32% | 1.48 | 10.4% |
| 2023 | $1,810–2,078 | 126 | **−$2,494 (−24.9%)** | 19% | 0.62 | 27.8% |
| 2024 | $1,992–2,787 | 103 | −$544 (−5.4%) | 24% | 0.88 | 17.1% |
| 2025 | $2,625–4,548 | 104 | −$1,480 (−14.8%) | 23% | 0.73 | 19.3% |
| 2026 (4 Dec tak) | $3,526–5,539 | 64 | −$1,704 (−17.0%) | 17% | 0.49 | 21.0% |
| **Jod** | | 682 | **−$3,373** | | | |

**6 me se sirf 1 saal plus** (2022).

## C. Lagaatar 6 saal (ek hi $10k account)
- REAL: 682 trade, **−$3,558 (−35.6%)**, PF 0.90, **max DD 50.7% ($6,542)**, lagaatar 24 trade bina profit.
- Exits: SL 356 (−$34,316) · Trailing 122 (+$19,615) · TP2 45 (+$11,069) · BE 159 (~0).
- BUY −$2,156 · SELL −$1,403 (dono side minus).
- Confidence ≥ 6: 818 trade, −$4,434 (−44.3%), DD 50.9%.

## D. Doosre preset (har saal, $0.24)
| Preset | 2021 | 2022 | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|
| REAL_CONF6 | −1,342 | +2,407 | −3,103 | −112 | −1,363 | −1,409 |
| REAL_ALLDAY (Asia bhi) | −731 | +2,075 | −3,008 | +387 | −1,811 | −1,518 |
| QP (unka backtester: M5 close fill, **spread 0**) | +871 | +3,165 | −1,375 | +321 | +560 | −1,311 |
| REAL, Dukascopy spread | +85 | +1,336 | −2,460 | +55 | 0 trade | 0 trade |

QP mode jod +$2,231 dikhata hai, par woh **spread 0** maanta hai aur M5 close par fill karta hai — asli broker par aisa nahi hota. Same signals asli fill + $0.24 spread par −$3,373. Matlab jo thoda edge hai, woh spread + fill me khatam.

## Nateeja
1. **FAIL — EA nahi.** Asli fill + Exness jaisa spread: 6 me 5 saal minus, 6 saal me −35.6%, DD 50%.
2. **Depth window (10–25 pips) wajah nahi**: 2021–23 me gold $1,600–2,078 tha (unki setting ke hisaab ka price) — phir bhi 2021 −2%, 2023 −25%. Sirf 2022 achha. Isliye ATR/price se depth scale karne wala idea bhi ummeed kam.
3. Win ~24%, aur TP1 (1:2) ke baad partial + trailing ke bawajood SL ka nuksan bada. Spread $0.24 chhote SL ($1.5–3) ka 10–15% kha jaata hai.
4. Unka demo "synthetic market with planted sweeps" par chalta hai — wahan achha dikhega, asli data par nahi.

## Not modelled
Slippage, swap, commission, news filter, Claude (LLM) Analyst (sirf rule-based score). Dukascopy me tick volume nahi.
