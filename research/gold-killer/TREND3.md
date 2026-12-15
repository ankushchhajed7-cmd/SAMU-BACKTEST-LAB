# GOLD KILLER v1.20 — 3 tarike ka backtest (15 Dec 2026)

**Sawal (Ankush, 15 Dec):** gold upar ja raha tha to SELL basket gehri hui, neeche aane par hi cover hoti. Kya trend ke saath trade lena behtar hai? "Teeno ka backtest karo."

## Teeno tarike
| | Niyam |
|---|---|
| **A v1.20** (abhi wala) | START = 15 min window, 1 TP. BUY STOP ask + $0.80 / SELL STOP bid − $0.80 (trailing $0.05). Agla level ulti disha me, gap = max($0.80, 0.3 × 5 min range). Lot 0.01 0.01 0.02 0.02 … max 22. Reducer 4+ trade (naya + sabse ghata ≥ +$1). BUY+SELL kul ≥ +$5 → sab band. Kul ≤ −$1,500 → sab band. Per-trade SL nahi. |
| **B trend ke saath** (Ankush ka idea) | L1 wahi. Naya level sirf chaal ki disha me: sabse upar BUY + gap par naya BUY (neeche SELL ulta). Lot har level 0.01. **Palat ka niyam (Claude ka chuna):** aakhri entry se $1.60 (2 gap) ulta → poori side band. Kul +$5 / −$1,500 wahi, reducer nahi. Jaanch: "B lot badhta" = A jaisa badhta lot. |
| **C trend rok** | A + jab pichhle 30 min ki chaal ≥ 1.5 × ATR(M15) ho (Claude ka chuna naap) → ulti side me koi naya order nahi (L1 bhi nahi). Padosi: k 1.0 / 2.0. |

**Data:** Exness XAUUSDm M1 10 Aug → 19 Nov 2026 (apna spread $0.26) · Dukascopy XAUUSD M1 2021 → 4 Dec 2026 (apna spread aur fixed $0.26; apne spread me rollover par bade spike hain, isliye $0.26 mukhya).
**START:** har :00 / :30 UTC par jab pichhla START poora band ho (teeno same), Sun / Fri 20:00 UTC ke baad / 21:00–23:00 UTC nahi. Bar ke andar O-L-H-C raasta $0.10 kadam me.
**Din ka mizaaj:** efficiency ratio (din ki kul chaal ÷ M15 kadmon ka jod) — upar 1/3 = TREND din, neeche 1/3 = RANGE din.
**Units:** 0.01 lot = $1 per $1. Cent account par yahi ank USC (account ~1,005 USC, −1,500 hadd usse badi).
**Nahi jaancha:** news rok (purana calendar nahi), 5–15 Dec ka live samay (data 4 Dec tak), slippage.

## Nateeja — Dukascopy 6 saal, spread $0.26
| | START | Jeet % | Net | /START | −1,500 lagi | float ≤ −1,000 | Sabse bura saal DD | TREND din | RANGE din |
|---|---|---|---|---|---|---|---|---|---|
| **A v1.20** | 21,056 | 99.7 | **+29,862** | +1.42 | 61 | 88 | 12,421 | −43,633 | +38,203 |
| **B trend ke saath** | 47,630 | 54.6 | **−18,923** | −0.40 | 0 | 0 | 7,907 | −4,918 | −7,006 |
| **C trend rok 1.5** | 19,084 | 99.6 | **+8,726** | +0.46 | 67 | 98 | 13,338 | −43,699 | +33,845 |
| B lot badhta | 48,131 | 54.3 | −34,128 | −0.71 | 0 | 0 | 11,037 | −8,485 | −13,127 |
| C k1.0 | 17,472 | 99.6 | +1,990 | +0.11 | 64 | 86 | 15,583 | −42,576 | +26,797 |
| C k2.0 | 20,004 | 99.7 | +14,384 | +0.72 | 67 | 102 | 14,826 | −45,634 | +34,497 |

Saal-wise net ($0.26): A +1,961 / +6,352 / −4,598 / −10,507 / +5,824 / +30,830 · B −6,598 / −7,391 / −6,436 / −7,882 / −3,856 / +13,240 · C −952 / +1,937 / +1,491 / −11,118 / −339 / +17,707.
Apne (Dukascopy) spread par: A −11,714 · B −126,852 · C −36,627 (teeno minus; B sabse zyada, kyunki chhote trade bahut).

## Exness 101 din (10 Aug → 19 Nov 2026)
| | START | Jeet % | Net | −1,500 lagi | float ≤ −1,000 | DD |
|---|---|---|---|---|---|---|
| A | 2,382 | 99.8 | +5,925 | 5 | 8 | 3,588 |
| B | 3,135 | 67.0 | +1,004 | 0 | 0 | 449 |
| C | 2,276 | 99.8 | +5,191 | 5 | 8 | 3,563 |

Live (3 Dec se, 31 START, 29 jeet, 1 bada loss −467.70 L10) A ke simulation se mel khata hai (jeet bahut, kabhi-kabhi ek bada loss).

## Kya seekha
1. **Ankush ki baat sahi hai:** A ka saara nuksan TREND din par (6 saal −43.6k), RANGE din par kamai (+38.2k).
2. **B (trend ke saath) ilaj nahi:** bada loss khatam (sabse bura session ~−$30), par har din minus — TREND din par bhi (−4.9k). $0.80 par entry aur $1.60 SL gold ke M1 shor me baar-baar kat jaata hai; jeet sirf 55%. 6 me 5 saal minus.
3. **C (trend rok) bhi nahi:** TREND din ka nuksan same (−43.7k), −1,500 hadd zyada baar (67 vs 61), RANGE din ki kamai kam. Rok khulte hi basket aur door se banti hai. Padosi k 1.0 / 2.0 bhi A se neeche.
4. **Extra jaanch (`--cap`, sirf jaankari):** A ki kul hadd −1,500 → −500 karne par 6 saal net +29.9k → +24.5k, par sabse bura saal DD 12.4k → 3.6k (hadd 61 → 196 baar). −1,000: net +33.6k, DD 9.7k. Cent account (~1,005 USC) ke liye −1,500 hadd account se badi hai — ye alag faisla hai, EA me kuch nahi badla.

**Faisla:** B aur C dono nahi. A (v1.20) wahi rahe. Agla kaam (agar Ankush chahe): cent account ke hisaab se kul hadd (−500 / −1,000) ki poori jaanch.

Files: `trend3.mjs` (engine + `--selftest` + `--cap`), raw `trend3-result.txt`, `trend3-cap.txt`.
