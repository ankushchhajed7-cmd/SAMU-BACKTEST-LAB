# AVS MAGIC (RSI Divergence) — clone backtest (v0.9.26)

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

## Faisla
XAUUSD par AVS-jaisa RSI divergence **EA ke laayak nahi** — 6 saal, har TF, har exit minus; edge spread se chhota.
Aage agar karna ho:
- Bada TF (H1) ya bada SL (ATR based) taaki spread ka hissa chhota ho
- Option premium (NIFTY) ka data mile to wahan alag test
- Trend filter (sirf trend ki side divergence)
