# SAFE GRID — GOLD KILLER v1.20 ko kam ghate wala banana (15 Dec 2026)

**Sawal (Ankush, 15 Dec):** asli paisa grid se banta hai, par $50–60 ki chaal poora khata saaf kar deti hai. Grid ki aisi strategy chahiye jo thoda surakshit chale.

**Data:** Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04, spread fixed $0.26 (aur $0.35 jaanch). Engine `safegrid.mjs` = trend3.mjs A (v1.20) ka hi raasta (2021 net 1,961 dono me same, `--selftest`).
**Khata:** 1,005 USC (Ankush ka cent account). 0.01 lot = 1 USC per $1. Equity 0 → "khata khatam" gina, phir 1,005 se.
**Nahi jaancha:** news rok, slippage, swap, 5–15 Dec ka live samay.

## 1. Bada ghata kahan se (v1.20, 6 saal, `--why`)
- 21,052 START: **61 baar −1,500 hadd = −91,486**; baaki saare START **+121,396**.
- Float −500 tak gaye 193 START: 132 wapas plus aaye par unka kul fayda sirf **+2,163**. Yani gehri basket ko bachana lagbhag kuch nahi kamata.
- Hadd wale 61: 48 TREND din, START se $30–50 ki chaal, 35 baar 4–24 ghante chale, level 17–19 sabse zyada.
- L10 ya usse gehri gayi basket ka kul jod minus (L14–L21 akele −84k).

## 2. Pehla daur (109 combo, `--grid`) — IS 2021–23 par chuna, OOS 2024–26 par jaancha
Hadd 300/500/700 × level 8/10/12/22 × lot pair/third/flat × ATR gap 0/0.5/1.
- v1.20: IS 1 baar khata khatam, OOS **11 baar**.
- IS me khata bacha aur DD ≤ 60%: 13 combo. **IS + OOS dono me khata bacha + plus: 0/109.**
- Flat / third lot aur ATR gap: kamai kam, khata phir bhi khatam.

## 3. Doosra daur (`--grid2`)
- Hadd ke baad 24 / 72 ghante rukna: **nuksan** (net kam, khata phir bhi khatam).
- Din ki hadd 300 USC: thoda fayda (minus saal kam).
- Hadd = equity ka 20% / 30%: OOS me 2–3 baar khata khatam.
- **Hadd 200 + L10:** IS aur OOS dono me khata nahi khatam (pehla combo jo dono me bacha).

## 4. Aakhri jaanch — 2021 → 2026 LAGATAAR, 1,005 USC se (`--final`)
| | Net 6 saal | Khata khatam | Sabse bada DD | Hadd lagi | Bura START | Minus saal |
|---|---|---|---|---|---|---|
| v1.20 (hadd 1,500, L22) | +30,493 | **9** | 12,351 | 55 | −1,508 | 2 |
| **Hadd 200 + L10 + din 300** | **+21,962** | **0** | 2,135 (87%) | 485 | −494 | **0** |
| Hadd 200 + L10 | +22,953 | 0 | 2,278 (86%) | 496 | −494 | 1 |
| Padosi hadd 150 / 250 | +18–22k | 1–2 | 2,500–2,900 | | | 1–3 |
| Spread $0.35: v1.20 | +19,063 | 16 | | | | 3 |
| **Spread $0.35: hadd 200 + L10 + din 300** | +8,558 | **6** | | | | 4 |

Saal-wise (hadd 200 + L10 + din 300, $0.26): 2021 +285 · 2022 +119 · 2023 +78 · 2024 +1,706 · 2025 +5,025 · 2026 +14,749.

## Kya seekha (seedhi baat)
1. Sabse bada sudhar: **level 10 par roko + chhoti hadd (200)**. v1.20 ka 9 baar khata khatam → 0, bura START −1,508 → −494.
2. Par yeh **surakshit nahi**: DD 87% tak gaya (1,005 khata lagbhag khatam hone ke paas), padosi hadd 150 / 250 par 1–2 baar khatam, aur spread $0.35 par 6 baar khatam.
3. 2021–23 me kamai bahut kam (+482 teen saal me). Badi kamai 2025–26 ke tez gold me — har saal aisa nahi hoga.
4. Bura START −494 (hadd 200 se zyada): bar ke khulne par bhaav ki chhalaang hadd ke paar le jaati hai.
5. 1,005 USC par koi bhi combo dono hisson me aur mehenge spread par khata nahi bacha paya. Asli ilaaj: **bada khata (~3,000 USC) ya kam jokhim**.

**Faisla:** koi EA nahi badla. Agar Ankush chahe: hadd 200 + L10 + din hadd 300 ko GOLD KILLER v1.21 banakar pehle demo par.

Files: `safegrid.mjs` (`--selftest`, `--why`, `--grid`, `--grid2`, `--final`), raw `safegrid-why.txt`, `safegrid-grid.txt`, `safegrid-grid2.txt`, `safegrid-final.txt`, `*-results.json`.
