# ASIA GHAR (Market Profile) — nateeja, gold + US OIL

**Ankush, 29 Dec 2026.** Niyam aur paas ki shart `README.md` me, nateeja dekhne se pehle likhi (commit `06750cd`).

## Jawab (short)
1. **GOLD par charon roop FAIL.** Kamai sirf 2024 ke baad ki; 2021–23 me charon minus.
2. **US OIL par C (4H trend + ghar se 20% door tikna) likhi hui charon shart PASS:** 146 trade, PF 1.25, +$157, DD $79 (0.01 lot, 21 mahine). **Par bharosa nahi:** wahi roop 2014–24 ke 11 saal me PF 1.05 aur dugne spread par minus; aur sirf sikke se bhi 8 me se kam se kam 1 khaana 16% baar paas ho jaata. Isliye **sirf paper, EA nahi**.
3. **Market Profile ka Value Area khaas nahi:** gold par nakli ghar se 9 / 20 (sikke jitna), US OIL par 16 / 20 (18 chahiye tha). Saada Asia high–low hi kaafi hai.
4. **"Jis taraf ghar toota, trade usi taraf" (A):** disha sikke se alag nahi — gold 57%, US OIL 45%.
5. 4H trend filter ki madad asli lagti hai: gold par trend ke saath +0.043 R, khilaaf −0.094 R. Par akela kaafi nahi.

## Nateeja (spread kaatkar, 0.01 lot)
| | Trade | Jeet% | avg R | PF | Kul $ | DD $ | Hissa 1 / 2 (avg R) | Dugna spread (kul R) | Sikke se behtar | Faisla |
|---|---|---|---|---|---|---|---|---|---|---|
| GOLD A | 1,305 | 38.4 | −0.045 | 0.92 | +792 | 532 | −0.106 / +0.034 | −95.4 | 57% | FAIL |
| GOLD B | 573 | 42.2 | +0.043 | 1.08 | +559 | 288 | −0.024 / +0.129 | +5.6 | 91% | FAIL |
| GOLD C | 488 | 48.0 | +0.055 | 1.13 | +499 | 250 | −0.041 / +0.186 | +11.6 | 96% | FAIL |
| GOLD D | 625 | 35.0 | −0.038 | 0.94 | +115 | 510 | −0.090 / +0.024 | −53.0 | 60% | FAIL |
| US OIL A | 439 | 36.7 | +0.005 | 1.01 | +32 | 152 | −0.007 / +0.021 | −12.7 | 45% | FAIL |
| US OIL B | 170 | 39.4 | +0.114 | 1.20 | +153 | 57 | +0.033 / +0.200 | +13.7 | 75% | WATCH |
| **US OIL C** | 146 | 47.9 | +0.118 | 1.25 | +157 | 79 | +0.066 / +0.182 | +12.5 | 93% | **PASS (kagaz par)** |
| US OIL D | 179 | 36.9 | +0.075 | 1.12 | +26 | 106 | +0.005 / +0.147 | +8.3 | 82% | FAIL |
| US OIL H1 2014–24 A | 2,668 | 37.0 | −0.042 | 0.93 | −316 | 422 | −0.061 / −0.020 | −205.3 | 26% | FAIL |
| US OIL H1 2014–24 B | 1,161 | 36.9 | −0.046 | 0.92 | −249 | 299 | −0.073 / −0.014 | −100.9 | 44% | FAIL |
| US OIL H1 2014–24 C | 935 | 43.9 | +0.023 | 1.05 | +102 | 183 | −0.001 / +0.052 | −2.5 | 73% | FAIL |

PF aur avg R = har trade ka jokhim barabar. Gold A / D me $ plus par R minus: mehange gold (2025–26) ke bade trade $ ko upar kheenchte hain.

GOLD B saal (avg R): 2021 +0.151 · 2022 −0.114 · 2023 −0.084 · 2024 +0.054 · 2025 +0.107 · 2026 (Jun) +0.335.

## Bahar ke daave se milaan
GitHub Akinchan-Jain-7 (Exness, Dec 2024 → Nov 2026): 183 trade, +0.21 R, 54% jeet, PF 1.54. Hamara GOLD B Dec 2024 → Jun 2026: **153 trade, +0.207 R, 54.9%, PF 1.54** — daava sahi hai. Par usi niyam ka 2021 → Nov 2024: **420 trade, −0.017 R, PF 0.97**. Yaani woh ek achha daur tha, pakka niyam nahi.

## Dhyaan
- **SL bada:** gold ka aam jokhim $7 (2024 ke baad $12), Dec 2024 ke baad B ka $20; sabse bura ek trade **−$188** (23 Mar 2026, ghar $310 chauda). US OIL C ka aam jokhim $6.3, sabse bura −$35. Scalping nahi hai.
- US OIL C = mahine me ~7 trade, ~$7.5.
- Ghar tootne ke 2 ghante baad bhaav wapas andar: gold 38%, US OIL 36% (M15 close ke baad gina).
- H1 roop sahi nakal hai ya nahi: 2025 → Sep 2026 par H1 roop ka C PF 1.52 (M15 ka 1.25), isliye 11 saal ka kamzor nateeja asli chetavni hai.
- Padosi setting: US OIL C ki saaton padosi kul plus (PF 1.12–1.40), par ghar 08:00 tak lo to 2025 minus.

## Jaanch
- `bt.py --selftest` 9 PASS (aage ka data hatao to bhi wahi signal, SL pehle, gap, ask / bid, LOCK).
- `check.mjs` alag Node code: 11 / 11 khaane, saare 8,689 trade bilkul same.
- `luck.py` nateeja dekhne ke baad joda (kismat ki ginti, H1 milaan, bahar ka daava).
- LOCK: gold 1 Jul 2026 se, US OIL 1 Oct 2026 se aage ka data nahi khola. US OIL C ke liye yeh anadekha data ek baar ki pareeksha ke kaam aa sakta hai (Ankush ki haan par).
