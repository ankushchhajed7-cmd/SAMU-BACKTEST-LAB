# OTT (Optimized Trend Tracker) — period 7 backtest

**Owner ka sawaal (5 Dec 2026):** "OTT period 7 karke backtest karke batana."
Script: `research/ott/bt.mjs` · Results: `results.json` (160 combo) · Self-test: `node bt.mjs --selftest`

## Setup
- Data: Exness M1 (INVESTOR-ID `data/m1`), gold **11 Aug → 19 Nov 2026** (~100 din), forex 7 major (~26 Aug → 19 Nov)
- OTT: TradingView (Anıl Özekşi) wala — VAR/VIDYA MAvg, **length 7**, percent sweep **0.2 / 0.4 / 0.6 / 1.0 / 1.4** (1.4 = default)
- Timeframe: M5, M15, M30, H1
- Niyam: MAvg OTT[2] ke upar cross = BUY, neeche = SELL. Candle band hone par signal, agli candle ke open par trade. Hamesha market me (ulta signal = band + palat). Koi SL/TP nahi
- 0.01 lot, $10,000, CSV spread (gold ~$0.24–0.26). Swap / slippage nahi
- Walk-forward: data ke pehle 60% (WF1) aur baad ke 40% (WF2) alag-alag

## Gold (XAUUSD) — net $ (0.01 lot)
| TF \ pct | 0.2 | 0.4 | 0.6 | 1.0 | 1.4 |
|---|---|---|---|---|---|
| M5 | −60 | **+424** | +37 | +369 | +153 |
| M15 | +302 | +312 | **+402** | +230 | +41 |
| M30 | +186 | +106 | +188 | +294 | +251 |
| H1 | +58 | −29 | +324 | +131 | −310 |

Sabse achhe 2:
| | M5 · 0.4 | M15 · 0.6 |
|---|---|---|
| Trades | 289 (2.9/din) | 107 (1.1/din) |
| Win % | 32.5 | 32.7 |
| Avg win / loss | +$30.5 / −$12.5 | +$55.2 / −$21.2 |
| PF | 1.17 | 1.26 |
| **Max DD** | **$431** | **$466** |
| Lagatar loss | 10 | 12 |
| Avg / max hold | 8 h / 72 h | 22 h / 102 h |
| WF1 / WF2 | +$159 / +$272 | +$141 / +$259 |
| Mahine | Aug +251, Sep +5, **Oct −168**, Nov +336 | Aug +275, Sep +92, **Oct −330**, Nov +366 |

## Asli baat (dhyaan se)
1. **Saara profit SELL side ka hai.** 20 ke 20 gold combo me BUY side minus (−$121 … −$595), SELL side plus. Is period me gold **$4,389 → $3,706 (−$680)** gira. Sirf SELL karke hold karte (0.01) to +$682 — OTT ke har setting se zyada. Yaani ye trend ka faayda hai, OTT ka apna edge saabit nahi hota.
2. **October har combo me minus** (sideways/chop) — trend-follower ki kamzori yahi hai.
3. **DD ≈ profit:** M5 0.4 me +$424 kamaane ke liye $431 DD. Ek trade me −$40…−$110 tak.
4. **Settings badalte hi result ulat jaata hai** (H1: 0.6 = +$324, 1.4 = −$310) → fragile.
5. Win rate sirf ~25–35% — 10–14 loss lagatar aate hain.
6. **Forex:** paise bahut chhote ($ −105 … +$54), M5 zyada tar minus, **USDJPY har jagah minus**. 160 me se 28 combo dono WF me plus (≥ 30 trade), zyada tar gold ke (downtrend) ya USDCAD/AUDUSD.
7. Default **1.4%** chhote TF ke liye bahut bada — trades kam, hold din-din bhar (Ankush days tak hold nahi karta).

## Faisla
OTT 7 akela **live EA ke laayak abhi nahi**. Agar aage badhna ho:
- Gold M15 · 0.6 (ya M5 · 0.4) ko **filter** ke saath dobara test: H1/H4 trend (sirf trend ki side), ADX > 20 (sideways skip), session filter
- Fixed SL (OTT line) + TP / trailing jodna
- Ek **uptrend wala period** bhi chahiye (naya M1 data) — warna BUY side ki kamzori chhupi rahegi

---

# Part 2 — OTT 7 + filters (v0.9.15)

**Owner (5 Dec 2026):** "Filter wala agla test karke batana."
Script: `research/ott/filter.mjs` (`--selftest`) · Results: `filter-results.json` (540 combo)

## Setup
- Gold M5 / M15 × pct 0.4 / 0.6 / 1.0 (Part 1 ke achhe zone)
- Entry: OTT cross, **sirf jab filter haan bole**. Exit: ulta cross / SL / TP (M1 high-low par; ek M1 me dono → pehle SL)
- Filters (har jodi): **trend** none / H1 / H4 (EMA 50 vs 200, band candle) · **ADX(14)** 0 / 20 / 25 · **SL** ATR(14)×1.5 / ×2 · **TP** none / 2R · **session** sab / 12:30–22:30 IST
- Overfit check: setting **pehle 60% (11 Aug → ~10 Oct) par chuno**, baad ke 40% par dekho

## Har filter akele (6 setting ka average, 0.01 lot)
| Filter | Net | Max DD | BUY side | Baad ke 40% |
|---|---|---|---|---|
| Kuch nahi | +$297 | $489 | −$188 | +$249 |
| H1 trend | +$33 | $229 | −$151 | +$102 |
| H4 trend | +$338 | **$141** | $0 (BUY ek bhi nahi) | +$363 |
| ADX 20 | +$76 | $433 | −$176 | +$16 |
| ADX 25 | −$139 | $327 | −$127 | −$103 |
| SL ATR×1.5 | +$58 | $373 | −$170 | −$26 |
| SL ATR×2 + TP 2R | −$5 | $262 | −$145 | −$38 |
| Session 12:30–22:30 IST | +$230 | $383 | +$31 | +$102 |

## Sabse achha dikhne wala
**M5 · 0.4 · SL ATR×2 · TP 2R** (baaki filter off): net **+$435**, DD **$124** (bina filter $431), 289 trade, PF 1.26, win 37%, avg hold 3.6 h, **chaaro mahine plus** (Aug +162, Sep +107, Oct +112, Nov +53), BUY side +$29.

**Par ye kismat ka spot lagta hai:**
- Paas ki settings minus: M5 0.6 = +$89 / baad ke 40% −$83 · M5 1.0 = −$3 · M15 (0.4 / 0.6 / 1.0) sab −$92 … −$235
- **Forex par 7 / 7 pair minus** (same setting, M5 0.4): EURUSD −$16, GBPUSD −$54, AUDUSD −$22, NZDUSD −$37, USDJPY −$20, USDCHF −$66, USDCAD −$9
- Kharcha +$0.10 / trade (slippage): +$320 · +$0.20: +$261 (patla hota jaata hai)
- Baad ke 40% me BUY side phir bhi −$123

## Overfit test
- 540 me se 89 setting pehle 60% me plus. Unme se baad ke 40% me plus: **45 (51%) — sikka uchhaalne jaisa**
- Pehle 60% ke top-10 me se baad me plus: 5 / 10
- **H4 trend** ka DD kam hai, par isme BUY ek bhi nahi khula — ye sirf "gold neeche jaayega" wala daav hai, OTT ka edge nahi
- Session filter (IST) wala M15 · 0.6 +$637 dikhata hai, par sirf 41 trade — bahut kam

## Faisla (Part 2)
Filter se **DD kam hota hai** (SL+TP ya H4 trend), par **edge nahi banta**. Achha result ek-do setting par atka hai, paas ki settings aur forex par minus. Isliye **OTT 7 ka EA abhi nahi**.
Agar fir bhi dekhna ho: M5 · 0.4 · SL ATR×2 · TP 2R ko sirf **PAPER** me 3–4 hafte (gold), aur naya M1 data (uptrend wala) aate hi Lab me dobara test.

---

# Part 3 — Forward data log (v0.9.16 se, apne aap update)

**Owner (5 Dec 2026):** "Iska data collect karte rehna aur report me save karte rehna. Kuch achha lage to batana, use final karenge."

- **Data:** Twelve Data XAU/USD M5 (UTC = Exness server time; 19 Nov ke bars Exness se mila kar check kiye, price ~$1 alag feed) → `data/XAUUSD_TD_M5.csv`. Roz ek scheduled task naya din jodta hai (`collect.mjs`), purane chhoote din bhi (19 Nov se).
- **⚠ Data check (9 Dec 2026, scheduled run):** 19 Nov ke TD bars dobara Exness M1 (M5 bana kar) se milaye → close ka farq har ghante-offset (−3…+3 h) par $12–20 average, bar-move correlation ~0.05 (yaani alag raasta, sirf ~$1 ka farq nahi). TD dobara maangne par same number deta hai (4 Dec bars same). Mon 23 Nov 00:00–09:55 UTC (+ Sun 22:00 se) TD bars lagbhag flat (141 bar, range < $0.5), phir 10:00 par +$43 jump; baaki din 09:00–09:55 UTC bhi flat jaisa. Matlab: forward number TD feed par hain, Exness par nahi — FINAL se pehle feed pakka karna zaroori.
- **Kyun forward:** Part 1–2 ki settings 10 Aug → 19 Nov par chuni gayi. 19 Nov ke baad ka data unhone kabhi nahi dekha → ye asli imtihaan hai.
- **Settings pehle se tay** (`forward.mjs` CANDIDATES, ab badalni nahi): C1 = M5·0.4·SL ATR×2·TP 2R · C2 = M15·0.6·session IST · C3 = M5·0.4 bina filter · N1 / N2 = C1 ke padosi (pct 0.6 / 1.0).
- **Model:** M5 bars (Exness M1 warmup ke liye M5 bana kar), spread fixed 250 pts, SL/TP M5 high/low par. Check: Exness data par M5-model C1 = +$432 (M1-model +$435) → model theek.
- **"Achha" ki shart (sab ek saath):** ≥ 20 din forward · C1 ≥ 60 trade · net > 0 · PF ≥ 1.2 · max DD ≤ net · BUY aur SELL dono me se koi bhi net ke 25% se zyada minus nahi · N1 aur N2 minus nahi. Tab hi Ankush ko message → FINAL → PAPER EA.

<!-- FWD:START -->
_Auto (forward.mjs) · data 2026-11-19 14:25 → 2026-12-11 00:00 UTC · **20 din** · spread fixed 250 pts · SL/TP M5 par_

| ID | Setting | Trades | Net | Max DD | PF | Win | BUY / SELL $ |
|---|---|---|---|---|---|---|---|
| C1 | M5·0.4·SL ATR×2·TP 2R (Part 2 best) | 85 | −$208 | $226 | 0.67 | 24.7% | -121 / -87 |
| C2 | M15·0.6·session 12:30–22:30 IST | 15 | +$15 | $255 | 1.04 | 26.7% | 49 / -34 |
| C3 | M5·0.4 bina filter (baseline) | 85 | −$201 | $459 | 0.78 | 21.2% | -72 / -129 |
| N1 | C1 ka padosi: M5·0.6·SL×2·TP 2R | 61 | −$177 | $188 | 0.66 | 24.6% | -41 / -136 |
| N2 | C1 ka padosi: M5·1.0·SL×2·TP 2R | 42 | −$162 | $277 | 0.57 | 23.8% | -86 / -77 |

Poora grid (sirf jaankari): 535 setting me se plus 131, plus + PF ≥ 1.2: 90

**FINAL shart (C1):** din ≥ 20 ✅ · trades ≥ 60 ✅ · net > 0 ❌ · PF ≥ 1.2 ❌ · DD ≤ net ❌ · BUY aur SELL dono theek ❌ · padosi N1/N2 minus nahi ❌ → **⏳ abhi nahi**
<!-- FWD:END -->
