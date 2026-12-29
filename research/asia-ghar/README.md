# ASIA GHAR (Market Profile) — 4 roop, gold + US OIL

**Ankush, 29 Dec 2026:** MT5 mobile ka Market Profile (session ke rang = "ghar") dikhaya: "ek ghar se nikle to doosre ghar me jaate hain ... usi side me trade". Phir 4 roop ke test par "Yes".

**Yeh file nateeja dekhne se PEHLE likhi gayi hai. Nateeja dekhkar niyam ya shart nahi badalni.** Nateeja `REPORT.md` me.

## Sab roop me ek jaisa
- Asia ghar = 00:00–07:00 UTC (5:30–12:30 IST). Sirf Mon–Fri, kam se kam 300 asli M1 candle.
- Signal: 07:00 ke baad ki pehli M15 candle jo deewar ke bahar BAND ho, band hone ka samay 16:00 UTC (9:30 PM IST) se pehle. Sirf wick = kuch nahi.
- Entry agli M1 candle ke open par (BUY ask, SELL bid). SL = ghar ka beech. TP = 2 × SL doori. 16:00 UTC par sab band. Din me 1 trade.
- |signal close − beech| < 2 × spread to trade nahi. Ek M1 me SL + TP dono = SL. Gap par bura bhaav.

## Roop
| | Deewar | Shart |
|---|---|---|
| **A** | Asia high / low | koi nahi (saada breakout) |
| **B** | Asia high / low | 4H trend: 07:00 tak BAND aakhri H4 candle ka close aur EMA20 dono EMA50 ke upar → sirf BUY, dono neeche → sirf SELL. Din ka pehla signal khilaaf ho to din chhodo |
| **C** | Asia high / low | B + lagataar 2 M15 close bahar, doosra kam se kam 0.20 × ghar ki chaudai door |
| **D** | Asia ke Market Profile ka Value Area 70% (MT5 jaisa: M5 candle ginti har bhaav par, row gold 0.10 / oil 0.01) | B wali |

A aur B ke niyam Akinchan-Jain-7/XAUUSD_AsianRangeBreakoutStrategy (GitHub) ke likhe niyam jaise; code apna.

## Data
| | Samay | Spread (stress) | Do hisse |
|---|---|---|---|
| GOLD M1 Dukascopy | 3 Jan 2021 → 30 Jun 2026 | 0.25 (0.50) | 2021–23 / 2024–Jun 26 |
| US OIL M1 Dukascopy | 1 Jan 2025 → 30 Sep 2026 | 0.014 (0.028) | 2025 / Jan–Sep 26 |
| US OIL H1 (lambi jaanch, signal H1 close par, D nahi) | 2014 → 2024 | 0.014 (0.028) | 2014–19 / 2020–24 |

GRID 30 LOCK maana: gold 1 Jul 2026 se, US OIL 1 Oct 2026 se aage ka data nahi khola. Raat paar nahi, isliye swap nahi.

## Paas hone ki shart (sab zaroori)
1. PF (R me, spread kaatkar) ≥ 1.20
2. Dono hisse plus
3. Dugne spread par bhi plus
4. Wahi samay, wahi SL / TP doori, disha sikke se (1000 baar): 90% se behtar

1 + 2 paas, 3 ya 4 me kami = WATCH. Warna FAIL.

**Market Profile ka asli sawaal:** D ki tulna nakli ghar se — utni hi chaudi deewar, Asia high–low ke andar kahin bhi (20 baar). D is se saaf behtar nahi to Value Area me khaas kuch nahi.

Padosi setting (sirf mazbooti dekhne ko, chunne ko nahi): ghar 08:00 tak, SL doosri deewar, TP 1 / 1.5 / 3, C 0.10 / 0.30, D 60% / 80%.
