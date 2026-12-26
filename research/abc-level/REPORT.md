# ABC LEVEL (D = B × C ÷ A) — asli backtest, gold + US OIL

**Ankush, 26 Dec 2026:** video "Mathematical number trading strategy" bheja (NSE 15 min chart), phir "US ऑयल और गोल्ड दोनों पे बैक टेस्ट करना".

## Jawab (short)
1. **Video ka daava (D par bazaar "pin point" ghoomta hai) data me nahi mila.** Swing D ke ±5% me sirf 4.0–5.5% baar khatam hua, aas-paas ke kisi bhi level jitna hi. D chhune ke baad palatne ka % bhi padosi level jaisa.
2. **MAIN setting live ke laayak nahi.** GOLD 5.5 saal +$746 (DD $593, 2021–23 minus). US OIL 21 mahine **−$186** (DD $584). Jeet% wahi jo bina kisi khoobi ke hoti (27.4 vs 25.5, 27.6 vs 26.5).
3. **D se ulta (reversal) trade dono par minus** (gold −$561, US OIL −$212).
4. Kuch bade-swing wali setting plus hain (GOLD H1 2 ATR, US OIL M15 4 ATR), par 24 me se sabse achhi chunne par itna to sikke se bhi 27% / 43% baar mil jata hai. **Sabit nahi, EA nahi bana.**

## Niyam (nateeja dekhne se pehle tay)
- Swing: ZigZag, sirf band candle; chhor tab pakka jab close us se k × ATR14 palte (point baad me nahi badalta).
- BUY: A low, B high, C usse upar wala low. SELL ulta. `D = B × C ÷ A` (= A→B jitna % chala, C se utna hi; AB = CD ka % roop).
- Entry: C pakka hone ki candle band → agli M1 ka open (BUY ask, SELL bid). SL = C ke paar 0.1 ATR. TP = D.
- Filter: TP doori ≥ 1.5 × SL doori. Ek waqt me ek trade. Time stop 480 candle. Ek M1 me SL + TP dono = SL. Gap par bura bhaav.
- **MAIN = M15, k = 3.** Baaki 23 setting sirf padosi jaanch.
- Video me entry, SL aur A-B-C chunne ka niyam nahi bataya; upar wale niyam Claude ke hain.

## Data (sab asli, Dukascopy, repo me pehle se)
| | Samay | Spread | Swap | IS / OOS |
|---|---|---|---|---|
| GOLD M1 | 3 Jan 2021 → 30 Jun 2026 | $0.25 (Exness 240–260 pts) | 0 maana; stress me −0.30/raat | 2021–23 / 2024–Jun 26 |
| US OIL M1 | 1 Jan 2025 → 30 Sep 2026 | 0.014 | SELL −0.0449/raat, Fri 3x | 2025 / Jan–Sep 26 |
| US OIL H1 | 2014 → 2024 | 0.014 | wahi | 2014–19 / 2020–24 |

GRID 30 LOCK maana: gold Jul 2026 se, US OIL Oct 2026 se aage ka data nahi khola. Nakli 00:00 UTC candle hati hui.

## MAIN nateeja (0.01 lot)
| | Trade | Jeet% | Barabari% | avgR | Kul $ | Max DD $ | PF | IS avgR | OOS avgR |
|---|---|---|---|---|---|---|---|---|---|
| GOLD M15 | 839 | 27.4 | 25.5 | +0.022 | +746 | 593 | 1.10 | −0.048 | +0.107 |
| US OIL M15 | 294 | 27.6 | 26.5 | +0.035 | −186 | 584 | 0.91 | −0.036 | +0.132 |
| US OIL H1 (11 saal) | 420 | 29.5 | 27.4 | −0.023 | −354 | 891 | 0.92 | +0.070 | −0.143 |

"Barabari%" = bina kisi khoobi ke, sirf SL aur TP ki doori se jitni jeet honi chahiye.

GOLD saal: 2021 +142 · 2022 −148 · 2023 −143 · 2024 −37 · 2025 +328 · 2026 (Jun tak) +602. Kamai 2025–26 ki tezi ki.

Doosre roop (GOLD / US OIL M15):
- B tootne par entry: +$1,422 avgR +0.004 / +$124 avgR +0.022 (R me ~0; $ sirf mehange gold ke saalon se).
- D par LIMIT ulta trade (SL 0.25 AB, TP 0.375 AB): −$561 / −$212; spread 0 par bhi −$370 / −$175.
- Stress (spread 0.40 + swap / 0.03): GOLD +$497 avgR −0.013 / US OIL −$220.
- Disha ka sikka (wahi samay, wahi SL / TP doori, 2000 baar): GOLD 74.5% se behtar, US OIL 28.1% se.

## Kya D khaas hai?
C ke baad swing A→B ka kitna guna chala:
| | Kul swing | 0.95–1.05 (= D) | Padosi 0.85–0.95 aur 1.05–1.15 ka ausat |
|---|---|---|---|
| GOLD M15 | 2,689 | 128 | 148 |
| US OIL M15 | 851 | 34 | 41.5 |
| US OIL H1 | 1,354 | 75 | 64 |

TP ko C + 0.5 … 1.5 guna AB par rakha (spread 0): hit% har level par barabari% ke barabar. avgR D par ruk kar sabse achha nahi hota; gold me door ka TP thoda behtar (trend). Yaani D sirf ek aam level hai.

## Ummeedwar (baad me chune gaye, `luck.py`)
| | Trade | avgR | Kul $ | DD $ | Dono hisse | Kami |
|---|---|---|---|---|---|---|
| GOLD H1 k2 | 390 | +0.166 | +1,422 | 396 | +0.135 / +0.200 | top 5 trade = $1,169; padosi k2.5 sirf +$80; US OIL H1 k2 11 saal +0.003 |
| US OIL M15 k4 | 188 | +0.221 | +372 | 293 | +0.224 / +0.216 | padosi k4.5 / k5 plus par k6 −$295; gold M15 k4 sirf +0.044; sirf 21 mahine ka data |

24 setting me sabse achhe t (1.75 / 1.72) jitna sikke ki disha se 26.9% / 43.2% baar mila → kismat se alag nahi kah sakte.

## Jaanch
- `bt.py --selftest` 9 PASS (video ke dono hisaab, no-repaint, SL pehle, gap, ask/bid, swap raat).
- `check.mjs`: alag Node code + GRID 30 loader → GOLD 839 / 839, US OIL 294 / 294 trade bilkul same.
- Files: `results.json`, `run-output.txt`, `luck.json`, `luck-output.txt`, `trades-GOLD.csv`, `trades-OIL.csv`, `trades-OILH1.csv`.
