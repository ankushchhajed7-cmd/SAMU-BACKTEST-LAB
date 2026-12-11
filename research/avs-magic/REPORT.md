# AVS MAGIC (RSI Divergence) — clone backtest (v0.9.26)

> ⚠ **Sudhaar (Part 2 dekho):** video ke asli trades se milaan me pata chala ki mera clone asli AVS jaise signal **nahi** deta (entry = signal candle ka close hai, breakout STOP nahi; signal ka niyam bhi alag). Isliye Part 1 ka "EA nahi" faisla **sirf mere clone** par hai, asli AVS par nahi.

**Owner (11 Dec 2026):** video + 9 screenshot bheje ("AVS Magic Option - BOT" / "AVS Volume + RSI Divergence 14 5 5 20"), poochha "kya pehle iska backtest kar sakte hain?"
Script: `research/avs-magic/bt.mjs` (`--selftest`) · Results: `results.json`

## Clone ke niyam (screenshots se nikaale)
- **Signal:** RSI(14) par pivot (left 5 / right 5) → regular divergence (TradingView "Divergence Indicator" jaisa, pivots ke beech 5–60 bar). BUY = price lower low + RSI higher low; SELL ulta. Signal pivot ke 5 bar baad pakka (lookahead nahi).
- **SL** = pivot se signal tak ka low (BUY) / high (SELL).
- **Entry:** `STOP` = pivot se signal tak ka high toote tab (panel ka READY → CONSUMED), 12 bar tak valid, SL pehle chhua to cancel · `MKT` = signal ke turant baad.
- **R = |Entry − SL|, T1…T5 = 1R…5R** — har screenshot me exact mila (XAUUSD: E 3667.195 / SL 3648.805 → R 18.39, T1 3685.585 … T5 3759.145; NIFTY C25700: E 270.20 / SL 253 → R 17.2, T1 287.4 … T5 356.2; C25300: R 46).
- Exit: `T1` / `T2` / `T3` poora, ya `SCALE` (⅓ T1, ⅓ T2, ⅓ T3, T1 ke baad SL = entry). 24 ghante baad market par band. SL < $1 skip.
- Volume filter (`VOL`): pivot bar ka tick volume > SMA(20) — sirf Exness data me volume hai.
- **PLACEBO:** wahi entry/SL/TP, par divergence ki shart hata di (har RSI pivot = signal) → divergence ka apna asar naapne ke liye.
- Fill M1 bid/ask par (asli spread); ek minute me SL + TP dono → pehle SL. 0.01 lot ($1 move = $1).

## Data
- Dukascopy XAUUSD M1 bid+ask **2021 → Dec 2026 (6 saal)**, avg spread ~$0.4
- Exness XAUUSDm M1 (INVESTOR-ID) **10 Aug → 19 Nov 2026 (101 din)**, tick volume ke saath

## Nateeja — 6 saal (Dukascopy), M5 (video wala TF)
| Combo | Trade | Win % | Net $ (0.01) | Net R | R / trade | Saal (R) 2021…2026 |
|---|---|---|---|---|---|---|
| STOP · T1 | 3,635 | 46.2 | −727 | −287 | −0.08 | −42 −80 −79 −20 −60 −7 |
| STOP · T2 | 3,210 | 31.6 | −689 | −263 | −0.08 | −60 −82 −28 −21 −58 −13 |
| STOP · T3 | 2,939 | 25.1 | −1,121 | −311 | −0.11 | −55 −85 −48 −19 −44 −60 |
| STOP · SCALE | 3,202 | 46.7 | −493 | −254 | −0.08 | −45 −76 −63 −13 −49 −9 |
| MKT · T1 | 5,220 | 42.7 | −1,408 | −767 | −0.15 | har saal minus |
| MKT · T3 | 4,268 | 22.9 | −1,263 | −643 | −0.15 | har saal minus |

- **48 me se 48 combo R me minus** (M3 / M5 / M15 × STOP / MKT × T1 / T2 / T3 / SCALE × divergence / placebo); $ me sirf 2 placebo (M15 STOP T2/T3) thoda plus. M5 STOP ke 4 combo me 24 me se 24 saal minus.
- Sabse kam bura: M15 STOP T3 (−0.07 R/trade); 2026 me thoda plus (+2.5 R), baaki saal minus.

## Kyon minus? (zero spread jaanch)
Spread hata ke (ask = bid), M5 STOP:
| | Divergence | Placebo (har pivot) |
|---|---|---|
| T1 | **+0.043 R / trade** (PF 1.09) | +0.012 R |
| T3 | +0.020 R | +0.012 R |
| SCALE | +0.032 R | +0.013 R |

→ Divergence me **bahut chhota** asli edge hai (~+0.03 R / trade, placebo se thoda behtar). Par M5 gold par SL sirf ~$6.6 hota hai aur spread ~$0.4 → **kharcha ~0.1 R / trade**, edge ka 3 guna. M15 par zero spread me bhi divergence placebo se behtar nahi.

## Exness 101 din (Aug–Nov 2026)
- M5 STOP: T1 −$183, T2 −$37, T3 −$94, SCALE −$177 (sab R me minus)
- M5 MKT: T1 +$2, T2 +$54, T3 +$27 — par **R me minus** (bade SL wale trade jeete, kismat)
- **Volume filter (> SMA20) ne har M5 combo bura kiya** (jaise STOP T3: −0.09 → −0.20 R / trade)
- BUY side minus, SELL thoda plus — is period me gold gira tha (OTT jaisa hi trend ka asar)

## Dhyaan dene wali baat
1. Screenshots me sirf **jeete hue trade** dikhte hain (T2/T3/T5 hit). 6 saal me win % T3 par ~25% hai — 4 me se 3 trade SL.
2. Ankush ke screenshots **NIFTY / CRUDE / SILVER option premium** ke hain. Option premium ka data Lab me nahi hai — wahan alag result ho sakta hai (premium chart par move bade, spread alag). Yeh report sirf **XAUUSD** ka hai.
3. Clone ke entry/SL niyam screenshots se andaaze hain (R-multiple targets pakke hain). Asli AVS code me thoda farq ho sakta hai.

## Faisla (sirf mere clone ka)
XAUUSD par mera RSI-divergence clone **EA ke laayak nahi** — 6 saal, har TF, har exit minus; edge spread se chhota.
Aage agar karna ho:
- Bada TF (H1) ya bada SL (ATR based) taaki spread ka hissa chhota ho
- Option premium (NIFTY) ka data mile to wahan alag test
- Trend filter (sirf trend ki side divergence)

---

# Part 2 — video ke ASLI trades, asli gold data par (v0.9.26)

**Owner (11 Dec 2026):** "video gold ka hai, ek-ek second dekho, galat diagnosis se achhi cheez haath se na nikle."
Script: `research/avs-magic/video-trades.mjs`

## Kaise
- Video (244 sec, TradingView Replay, OANDA XAUUSD M5, 18–19 Nov 2026) ka har 3 second frame padha → 11 setup (A–K) ke SELL/BUY, ENTRY, SL.
- Chart time = **IST** (A: 16:30 IST candle ka Dukascopy close 3767.42 = ENTRY 3767.435).
- **ENTRY = signal candle ka close** (A, B, C, F, H, J me 0.01–0.4 ka farq) — mere clone ka STOP entry galat tha.
- Har trade: Dukascopy M1 par dekha ki SL se pehle kitna R gaya (T_k = ENTRY ± k·R). OANDA ≈ bid + 0.2; offset 0 / 0.5 par bhi same nateeja.
- K ka nateeja video me nahi (video khatam), isliye 10 trade gine.

## 10 trade
| # | Side | Signal (IST) | ENTRY | SL | R | SL se pehle max | Nateeja |
|---|---|---|---|---|---|---|---|
| A | SELL | 18 Nov 16:30 | 3767.435 | 3774.770 | 7.34 | 3.37R | T3, phir SL |
| B | SELL | 18 Nov 18:05 | 3756.530 | 3767.430 | 10.90 | 1.26R | T1, phir SL |
| C | BUY | 18 Nov 19:00 | 3778.745 | 3769.830 | 8.91 | 1.32R | T1, phir SL |
| D | SELL | 18 Nov 20:30 | 3761.595 | 3770.310 | 8.72 | 5.14R | **T5** |
| E | SELL | 18 Nov 23:15 | 3736.320 | 3743.640 | 7.32 | 2.25R | T2, phir SL |
| F | BUY | 19 Nov 04:45 | 3735.830 | 3730.205 | 5.63 | 4.05R | T4, phir SL |
| G | SELL | 19 Nov 07:00 | 3740.515 | 3750.785 | 10.27 | 0.26R | **SL** |
| H | SELL | 19 Nov 08:00 | 3742.900 | 3749.345 | 6.44 | 5.40R | **T5** |
| I | BUY | 19 Nov 10:35 | 3733.155 | 3720.545 | 12.61 | 0.89R | **SL** |
| J | SELL | 19 Nov 12:15 | 3731.530 | 3734.380 | 2.85 | 1.18R | T1, phir SL |

**T1 chhua: 8 / 10** (seller ka "8 me 7" isi tarah gina hoga). Net R (spread se pehle):
| Exit plan | Net R | Ausat / trade |
|---|---|---|
| Poora T1 par | **+6.0 R** | +0.60 R |
| Poora T2 par | +5.0 R | +0.50 R |
| Poora T3 par | +6.0 R | +0.60 R |
| ⅓ T1 + ⅓ T2 + ⅓ T3, T1 ke baad SL = entry | **+8.0 R** | +0.80 R |

Spread ~$0.3 / R ~$8 ≈ 0.04 R / trade — asar chhota.

## Iska matlab
1. **Video ke din asli AVS ne sach me achha kiya** — har exit plan plus. Meri pehli report ka "kaam nahi karta" asli AVS par lagu nahi.
2. Mera clone in 2 din me in me se ek bhi signal nahi deta → mera 6 saal ka test **galat indicator** ka tha.
3. Par 10 trade, 1.5 din, gold ~$60 gira (7/10 SELL) — trend wale din signal-indicator achhe dikhte hain. Pakka faisla ke liye **100+ asli AVS signal** alag-alag mahino (sideways bhi) chahiye.

## Agla kadam
- Ankush Replay me 2–3 mahine (gold M5) chalaye, har signal ka ENTRY / SL / samay likhe (ya screen record) → `video-trades.mjs` ki list me daal ke yahi jaanch apne aap.
- Zyada signal milne par asli niyam (signal + SL) nikaal ke naya clone → tab 6 saal backtest.
