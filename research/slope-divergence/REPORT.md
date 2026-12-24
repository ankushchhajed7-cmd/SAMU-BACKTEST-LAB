# SLOPE DIVERGENCE (QN SDD) — kya gold sach me palatta hai?

**Ankush, 24 Dec 2026:** TradingView ka "Slope Divergence Dynamics" (© QuantNomad, MPL 2.0) bheja; sawaal: ±25 / ±50 ke baad gold palatta hai ya nahi.

## Jawab: NAHI (akela signal ke roop me FAIL)
- Signal ke 20 candle baad gold signal ki taraf **45–56%** baar gaya; bina signal ki aam candle me **46–50%**. 5 timeframe × 2 level × 4 doori = 40 jaanch me **ek bhi pakki nahi** (95% had me hamesha 0 shaamil).
- Trade banakar 40 setup: **PASS 0**, WATCH 6, FAIL 34. US OIL 40 setup: PASS 0, WATCH 1, FAIL 39.
- EA nahi bana.

Script `bt.mjs` (niyam upar comment me, test se PEHLE likhe) · `node research/slope-divergence/bt.mjs XAUUSD | USOIL | --selftest` · `monkey.mjs` · `check.py` · Data `results-*.json`

## Setup
- Gold Dukascopy M1 **3 Jan 2021 → 30 Jun 2026** (291 nakli 00:00 candle hata kar), US OIL M1 1 Jan 2025 → 30 Sep 2026. **GRID 30 ka LOCK data (gold 1 Jul 2026+, oil 1 Oct 2026+) NAHI khola.**
- Indicator default: RSI 14, slope 20. Candle band hone par ±25 / ±50 par pahunche = signal; +SDD BUY, −SDD SELL.
- Trade: agli candle ke open par 0.01 lot, ek samay ek, SL 1.5 ATR, TP 1.5 ya 3 ATR, 40 candle me band. Spread gold 0.20 (stress 0.40), swap −$0.30 / raat; oil 0.014 (0.05). Slippage nahi gina.
- Faisla: GRID 30 wali 6 jaanch.

## A. Gold — signal ke 20 candle baad
"Aam" = usi saal ki saari candle. "Extra" = aam se kitna zyada (ATR me); 95% had me 0 ho to saabit nahi.

| TF | Level | Signal | Palta | Aam | Extra (95% had) |
|---|---|---|---|---|---|
| M5 | ±25 | 9,513 | 50.4% | 49.8% | +0.01 (−0.07 … +0.09) |
| M5 | ±50 | 2,381 | 50.0% | 49.6% | +0.04 (−0.10 … +0.18) |
| M15 | ±25 | 3,277 | 49.8% | 49.6% | −0.08 (−0.23 … +0.07) |
| M15 | ±50 | 890 | 48.0% | 49.4% | −0.13 (−0.37 … +0.12) |
| M30 | ±25 | 1,611 | 52.0% | 49.3% | −0.09 (−0.29 … +0.12) |
| M30 | ±50 | 465 | 55.7% | 48.8% | +0.13 (−0.20 … +0.48) |
| H1 | ±25 | 822 | 51.5% | 49.2% | +0.06 (−0.19 … +0.30) |
| H1 | ±50 | 242 | 50.0% | 48.5% | +0.21 (−0.22 … +0.67) |
| H4 | ±25 | 239 | 44.8% | 48.3% | −0.31 (−0.71 … +0.10) |
| H4 | ±50 | 56 | 44.6% | 46.3% | −0.01 (−0.85 … +0.83) |

Strong (±50) bhi ±25 se bharose laayak behtar nahi.

## B. Gold — sab signal par trade (0.01 lot, 5.5 saal)
| TF | Level | TP 1:1 net / DD | TP 1:2 net / DD |
|---|---|---|---|
| M5 | ±25 | −$1,742 / $1,923 | −$2,534 / $2,556 |
| M5 | ±50 | −$393 / $484 | −$582 / $767 |
| M15 | ±25 | −$1,169 / $1,465 | −$2,324 / $2,491 |
| M15 | ±50 | −$382 / $458 | −$804 / $882 |
| M30 | ±25 | +$171 / $589 | +$465 / $640 |
| M30 | ±50 | +$265 / $251 | +$97 / $310 |
| H1 | ±25 | +$552 / $357 | **+$1,183 / $529** |
| H1 | ±50 | +$87 / $315 | +$97 / $493 |
| H4 | ±25 | −$636 / $794 | −$136 / $740 |
| H4 | ±50 | +$211 / $248 | +$113 / $364 |

EMA200 ki taraf wala filter (20 setup): 15 minus, sirf 5 plus.

### Sabse achha dikhne wala: H1 ±25, TP 1:2 (3/6 FAIL)
- 2021 −$13 · 2022 −$7 · 2023 −$98 · 2024 +$380 · 2025 +$152 · 2026 (Jun tak) +$768. Pehle 3 saal kuch nahi, kamai baad ki badi chaal se; DD $529 bhi 2026 me.
- Bandar test (signal ko samay me kahin bhi khiska kar 300 baar): itna net sirf 2.3% baar. Akele me achha lagta, par yeh 40 me se chuna hua sabse achha hai, to 40 me 1 aisa kismat se bhi milta hai.
- **Wahi niyam US OIL par −$373** (DD $402).

### WATCH wale 6
H1 ±25 TP 1:1 EMA200 filter: 5/6, +$177, DD $203, 104 trade (bandar test me net P73, 2026 −$50, US OIL −$216). H4 ±50 TP 1:1: 4/6, +$211, DD $248, 52 trade. Baaki 4 me 9–39 trade, itne kam par kuch nahi keh sakte.

## Samajh
Divergence batata hai ki chaal dheemi pad rahi hai, par dheemi padna aur palatna alag baat hai. Chhote TF par dikkat sirf spread ki nahi: spread 0 maan kar bhi M15 ke chaaro "sab signal" setup minus aur M5 ke 4 me se 3 minus hain.

## Jaanch
- `--selftest` 7 PASS (Pearson haath se, pehla maan 34vi candle, lookahead nahi).
- Alag Python code se (`check.py`): gold H1 ±25 → 822 signal, palta 51.5%, net **$1,183.31** — bilkul same.

## Seemayein
- TradingView par gold ka feed / H4 candle ka samay thoda alag ho sakta hai, to signal 1–1 nahi milenge.
- Candle ke andar ka raasta M1 se andaza (hari O→L→H→C). Pine code TradingView par nahi chalaya, formula JS me dobara likha.
