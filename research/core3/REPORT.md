# CORE 3 SHIELD — 3 strategy + risk budget (16 Dec 2026)

Ankush ka maksad (16 Dec 2026): 10,000 cent khate par roz 0.5–1% (pehle 1–2% kaha tha), aur drawdown kabhi tay hadd (2, 5 ya 7%) se upar na jaaye. Top 100 forex robot research ke baad design **A (Core 3 portfolio)** chuna: teen alag strategy, har trade par SL, upar ek risk budget.

**Ek line me:** risk budget kaam karta hai (drawdown har test me hadd ke andar raha, gap ki wajah se 4% hadd par max 4.3%), par **teeno strategy ka edge nahi mila**. Leg T (H1 trend) aur Leg M (raat ki reversion) 6 saal me **har setting par minus**. Leg G (gold breakout + D1 trend) thoda plus (+0.064R, PF 1.16), par sirf 2024–26 me; 2021–23 me lagbhag 0, aur extra kharche par minus. → **pehle se tay shart par teeno FAIL, live EA abhi nahi.** Roz 0.5% ke paas bhi koi setting nahi aayi: sabse achha (sirf G, risk 1%) roz ~0.03%.

## Data aur kharcha
- **Dukascopy M1 bid + ask**, UTC: XAUUSD 3 Jan 2021 → 4 Dec 2026 (`data/dukascopy/`), EURUSD, GBPUSD, EURGBP, AUDCAD 3 Jan 2021 → 11 Dec 2026 (har ek ~26 lakh bar). Forex data branch `data-dukascopy-fx` me hai (`data/dukascopy-fx/<SYM>_M1_<saal>.csv.gz`, workflow "Dukascopy FX data"); chalane se pehle is folder me copy karo.
- Spread: Dukascopy asli (gold avg ~$0.57, EURUSD ~1.2 pip, GBPUSD ~2.8, EURGBP ~3.1, AUDCAD ~5.4 pip (raat aur rollover milakar ausat)). **Stress:** har side extra gold $0.10, forex 0.5 pip. Gold ke liye Exness jaisa fixed $0.26 bhi alag dekha (`gold-only.mjs`).
- Swap nahi gina (T leg 72 ghante tak, baaki din ke andar).
- Fill: entry agle M1 bar ke open par (BUY ask, SELL bid); SL/TP bar ke andar, ek hi bar me dono chhue to **SL pehle**; gap me SL open par (isliye R −1 se neeche ja sakta hai).
- **IS 2021–2023** par chunaav, **OOS 2024–2026** par jaanch. Pass shart (pehle se tay): IS aur OOS dono avgR > 0, OOS ≥ 40 trade, stress me bhi dono > 0.

## Niyam (`lib.mjs`, EA me same)
- **Leg G, XAUUSD:** range 00:00–06:59 UTC; range ATR(D1,14) ka 0.25–1.0 guna ho tabhi; 07:00–12:59 UTC range ke upar (+0.02 ATR) BUY ya neeche SELL, din me pehla breakout hi; SL = range ka doosra sira; TP = k × SL doori; 20:00 UTC band. Trend filter: kal ka D1 close EMA50 ke upar ho to sirf BUY (neeche sirf SELL).
- **Leg T, EURUSD + GBPUSD:** H1 band bar par EMA50 > EMA200, ADX(14) ≥ 22, close EMA20 ke upar wapas (pichhla close neeche) → BUY (ulta SELL). SL 1.5 × ATR(H1,14), TP 2R, max 72 ghante.
- **Leg M, EURGBP + AUDCAD:** M15 bar shuru 23:00–05:45 UTC; close < Bollinger(20, 2) lower aur RSI(14) < 30 → BUY (ulta SELL). TP = BB middle, SL 2 × ATR(M15,14), 07:00 UTC band, raat me ek trade.
- **Sab par:** Friday 18:00 UTC ke baad nayi entry nahi, 20:00 UTC sab band; NFP (pehla Friday) 12:00–14:30 UTC nayi entry nahi.
- **Risk budget:** har entry par risk = min(0.25%, (hadd − 1% buffer) − peak balance se DD − khule trades ka risk). 0.05% se kam bache to trade nahi. Din ka realized loss 1% → us din band, hafte ka 2.5% → hafta band. Max 3 khule, ek symbol ek trade. Budget khatam (hadd lag gayi) = EA ruka; backtest me agle mahine peak = balance se dobara (EA me RESET GUARD button jaisa) aur "stops" me gina.

## Leg nateeja (risk se pehle, R me; raw `run-result.txt`, `results.json`)
| Leg | Setting | Trades | Jeet | avgR | PF | IS 21–23 | OOS 24–26 | Stress IS / OOS | Grid me IS+OOS dono plus |
|---|---|---|---|---|---|---|---|---|---|
| G | default (trend nahi, TP 1.5R) | 1,188 | 44.8% | −0.013 | 0.97 | −0.068 | +0.052 | −0.084 / +0.041 | 0/9 |
| G | IS ka best: trend, TP 2R | 687 | 48.2% | **+0.064** | 1.16 | +0.006 | +0.135 | −0.019 / +0.116 | |
| T | default (ADX 22, SL 1.5, TP 2R) | 1,819 | 30.7% | −0.121 | 0.82 | −0.133 | −0.109 | −0.189 / −0.201 | 0/13 |
| T | IS ka best: ADX 20, SL 2, TP 3R | 1,769 | 28.7% | −0.052 | 0.93 | −0.087 | −0.012 | −0.126 / −0.077 | |
| M | default (BB 2, RSI 30, SL 2) | 980 | 38.8% | −0.169 | 0.69 | −0.158 | −0.180 | −0.279 / −0.340 | 0/9 |
| M | IS ka best: SL 2.5 | 980 | 42.1% | −0.154 | 0.68 | −0.151 | −0.158 | −0.247 / −0.267 | |

Saal-wise avgR (IS ka best): G 2021 +0.010 · 2022 +0.093 · 2023 −0.086 · 2024 +0.128 · 2025 +0.078 · 2026 +0.235. T 5/6 saal ke aas-paas 0 ya minus. M 6/6 saal minus.

**Spread 0 par (`diag-result.txt`):** T phir bhi minus (EURUSD −0.092R, GBPUSD −0.041R) = niyam me hi edge nahi. M spread 0 par thoda plus (EURGBP +0.035R, AUDCAD +0.013R) par asli spread hi poora kha jaata hai; Exness cent ka spread Dukascopy se zyada hoga. G spread 0 par +0.10R.

## Portfolio (risk budget, $100 = 10,000 cent se shuru)
| Legs | Hadd | Net 6 saal | Saal | Mahina | Din | Max DD | Hadd kitni baar lagi |
|---|---|---|---|---|---|---|---|
| Default teeno | 5% (budget 4%) | −54.2% | −12.3% | −1.09% | −0.052% | 4.32% | 33 |
| IS ka best teeno | 5% | −37.2% | −7.5% | −0.65% | −0.031% | 4.08% | 27 |
| IS ka best teeno, stress | 5% | −54.4% | −12.4% | −1.10% | −0.053% | 4.02% | 32 |
| Default teeno | 2% (budget 1.5%, risk 0.1%) | −24.0% | −4.5% | −0.38% | −0.018% | 1.73% | 34 |
| IS ka best teeno | 7% (budget 6%) | −34.8% | −6.9% | −0.60% | −0.029% | 6.00% | 11 |

**Sirf Leg G** (trend, TP 2R; `gold-only-result.txt`, budget 4%):
| Spread | Risk/trade | Net 6 saal | Mahina | Din | Max DD | Hadd lagi | Minus mahine |
|---|---|---|---|---|---|---|---|
| Dukascopy | 0.25% | +10.1% | 0.14% | 0.007% | 4.0% | 2 | 32/71 |
| Dukascopy | 1% | +49.8% | 0.58% | 0.027% | 4.0% | 17 | 38/71 |
| Exness jaisa $0.26 | 0.25% | +11.3% | 0.15% | 0.007% | 4.0% | 2 | 31/71 |
| Exness jaisa $0.26 | 1% | +72.6% | 0.78% | 0.037% | 4.0% | 15 | 34/71 |

Dhyan: "hadd lagi" ke baad backtest agle mahine dobara shuru karta hai. Asal me har baar ka matlab hai khata hadd tak gira aur EA ruka; 1% risk par 6 saal me 15–17 baar.

## Seekh
1. **Risk budget sahi kaam karta hai:** drawdown hadd ke paas ruk jaata hai (gap se thoda upar, 4% budget par 4.3% tak). Isliye 5% hadd par buffer 1% rakhna theek hai.
2. **Hadd se kamai nahi banti:** strategy ka edge minus ho to budget bas har kuch mahine me EA rok deta hai (teeno legs: 6 saal me 27–34 baar).
3. **Roz 0.5–1% nahi:** sabse achhi setting (sirf gold, 1% risk) roz ~0.03% aur mahina ~0.6–0.8%, wo bhi 2024–26 ki gold tezi ki wajah se.
4. **Gold breakout + D1 trend** hi ek idea hai jisme kuch jaan hai (5/6 saal plus, spread 0 par +0.10R), par 2021–23 me lagbhag 0 → yeh tezi wale gold par tika ho sakta hai.

## EA
`ea/SAMU Core3 Shield v1.00.mq5` same niyam ke saath bana hai (multi-symbol, ek chart par, full-screen Gold Luxe dashboard, default **SIGNAL ONLY** = koi order nahi). Defaults (`strategies/core3-shield.json`): Leg G chalu, Leg T aur M band (backtest minus). Compile abhi VPS par check karna hai (yahan MetaEditor nahi). Is backtest ke hisaab se **live paisa lagane laayak nahi**; sirf G ko signal-only ya demo par forward test karna ho to Ankush ka faisla.

## Files
`lib.mjs` (niyam), `run.mjs` (legs + grid + portfolio), `diag.mjs` (spread 0 jaanch), `gold-only.mjs` (sirf G), raw: `run-result.txt`, `diag-result.txt`, `gold-only-result.txt`, `results.json`. Test: `tests/core3.test.mjs`.
