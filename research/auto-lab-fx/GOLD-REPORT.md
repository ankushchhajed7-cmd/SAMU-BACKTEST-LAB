# XAUUSD TREND_PULLBACK — 6 saal ka poora backtest (5 Dec 2026, Lab v0.9.19)

**Sawaal (owner):** Exness ke 3 mahine (Aug–Nov 2026) me gold TREND_PULLBACK dono hisson me plus tha. Kya ye asli edge hai ya sirf 2026 ka gold trend? "Perfect backtest, koi drawback nahi, jo result do wo sahi do."

**Jawab: Asli edge NAHI hai. 2021–2026 ke har saal me minus. EA banane ke laayak nahi.**

## Data
- **Dukascopy XAUUSD M1, bid + ask dono** (asli spread har minute), 3 Jan 2021 → 4 Dec 2026, **26,01,878 minute** (`data/dukascopy/`, GitHub Actions `dukascopy-xau.yml` + `dk-merge.mjs`).
- Poornata check: Mon–Fri me data na hone wale din sirf market chhutti (1 Jan, Good Friday, 24 Dec 2021); 600 minute se kam wala koi din nahi; ask < bid kabhi nahi.
- **Exness se milaan** (17 Aug → 19 Nov 2026, same niyam): M15 close ka average farak $0.22; Exness 282 trade +$231 (PF 1.12), Dukascopy 304 trade +$194 (PF 1.10); 77% entry bilkul same candle + side. → Dukascopy data Exness jaisa hi result deta hai.

## Niyam (engine.mjs — wahi jo leaderboard test me, koi parameter yahan nahi chuna)
M15 trend = EMA50 vs EMA200; trend me candle EMA20 ko chhoo kar wapas trend side close → agle M15 ke open par entry (BUY ask, SELL bid). SL 1.5 × ATR(14), TP 2 × ATR, max 12 ghante, Friday 21:00 UTC band, Friday 19:00 ke baad / weekend / Monday 01:00 se pehle / data gap ke baad naya trade nahi, spread > 3 × median skip. SL / TP har M1 minute par (bid / ask alag); ek minute me dono = SL; gap me minute ke open par. 0.01 lot.
**Main kharcha:** Dukascopy ka asli spread, kabhi Exness ke $0.24 se kam nahi.

## Saal-wise (main)

| Saal | Trades | Win % | Net ($, 0.01) | PF | Max DD |
|---|---|---|---|---|---|
| 2021 | 1,143 | 35.7 | −592 | 0.73 | 645 |
| 2022 | 1,221 | 37.4 | −397 | 0.84 | 402 |
| 2023 | 1,208 | 38.2 | −394 | 0.81 | 439 |
| 2024 | 1,141 | 39.8 | −249 | 0.91 | 345 |
| 2025 | 1,126 | 40.9 | −225 | 0.96 | 366 |
| 2026 (4 Dec tak) | 1,040 | 42.0 | −1,111 | 0.88 | 1,378 |
| **Kul** | **6,879** | **38.9** | **−2,969** | **0.87** | **3,242** |

- 24 me se sirf **3 quarter plus** (2024 Q4 +$20, 2025 Q4 +$6, 2026 Q4 +$104). 72 me se 16 mahine plus.
- Aug–Nov 2026 ka plus (jo pehle test me dikha) isi chhote plus daur ka hissa hai — 2026 Q1 −$822, Q2 −$353 tha.
- BUY: −$1,633 (PF 0.87) · SELL: −$1,336 (PF 0.88). Koi side bachati nahi.
- Exit: TP 2,535 (+$20,108) · SL 4,102 (−$23,320) · time 242 (+$243).
- Sabse lambi haar ki line 16 trade. Monte Carlo (trade order 2,000 baar shuffle) max DD 0.01 lot par: aam $3,109, 95% $3,371.
- Ek minute me SL + TP dono: sirf 6 trade (SL gine) — result par asar nahi. 709 trade 22:00 UTC (swap) paar karte hain — swap wale account par nuksan aur badhega (yahan swap nahi joda).

## Kharcha badal kar

| Kharcha | Net (6 saal) | PF |
|---|---|---|
| Exness jaisa **fixed $0.24** (sabse sasta) | −1,061 | 0.95 |
| Dukascopy asli spread | −2,969 | 0.87 |
| **Main: asli, min $0.24** | **−2,969** | **0.87** |
| + slippage $0.05 / side | −3,756 | 0.84 |
| + slippage $0.10 / side | −4,556 | 0.82 |
| min spread $0.40 | −3,294 | 0.86 |

Sabse saste kharche par bhi 6 me se 5 saal minus (sirf 2025 +$129, PF 1.03).

## Kya pullback niyam kuch jodta hai? (null model)
Wahi trend side, wahi SL / TP / time / filter, lekin entry **random candle** par (trade ginti barabar, 200 baar):
random ka median −$2,553, 10%–90% = −$3,297 … −$1,834. Strategy −$2,969. **200 me se 150 random run strategy jitne ya behtar** (p = 0.75). → EMA20 pullback ka niyam random entry se behtar nahi.

## Parameter badal kar (chunne ke liye nahi — sirf dekhna ki default akela bad-kismat to nahi)
EMA {10, 20, 30, 50} × SL {1, 1.5, 2} × TP {1, 1.5, 2, 3} × hold {6, 12, 24 h} = 144 combo:
- Main kharche par: **144 me 0 plus**, PF median 0.85, sabse acha bhi −$1,317. Kisi combo me 2+ saal plus nahi.
- Sabse saste (fixed $0.24) par: 144 me 2 plus (sabse acha PF 1.01, +$339 6 saal me, DD $1,116), kisi me 3+ saal plus nahi.

## Faisla
**Final mat karo.** Gold TREND_PULLBACK 6 saal, har kharche, har parameter par minus; random entry se behtar nahi. Aug–Nov 2026 ka plus ek chhota achha daur tha, edge nahi. Is strategy ka EA (paper ya real) nahi banana chahiye.

Files: `gold.mjs` (poora test), `gold-results.json` (sab number + 144 × 2 grid + mahine ki equity), `engine.mjs` (niyam).
