# US OIL — MA cross, बड़े chart: 1h, 4h, 1 दिन (22 Dec 2026)

Ankush (22 Dec 2026): "हमें ये 5 मिनट में चलाना ही नहीं है। ... 1 आवर, 4 आवर और 1 डे, ये हिसाब से एक बार बैक टेस्ट करके बताना।" 5m का नतीजा: `RESULTS.md`.

## छोटा जवाब
- **सबसे अच्छा: 4h chart, MA 50, तरीका A, 1 दिन के trend filter के साथ, exit MA 20 के उल्टे cross पर।** 13 साल में +$1,254, सबसे बड़ी गिरावट (DD) $333, 603 trade (हफ़्ते में ~1)। 13 में से सिर्फ़ 2 साल minus (2017 −$90, 2018 −$4)। Spread 0.05 पर भी +$1,037.
- **तरीका A हर chart पर तरीका B ($5 TP) से बेहतर।** 1h और 4h पर तरीका B लगभग हर setting में minus। 1 दिन पर B थोड़ा plus (+$197) पर कमाई छोटी।
- **4h सबसे भरोसे लायक chart निकला।** 1h पर spread का असर बड़ा (0.05 पर लगभग सब minus)। 1 दिन पर profit है पर 13 में से 7 साल minus और DD बड़ा।

## Data और हिसाब
- US OIL = Dukascopy LIGHTCMDUSD **H1 bid, 2 Jan 2014 → 22 Dec 2026 (13 साल)**, Lab workflow "MA cross data" (`research/ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz`)। 4h और 1 दिन इसी H1 से बने (UTC दिन, Sunday के घंटे Monday में)।
- 0.01 lot = 10 barrel (भाव $0.10 = $1), $5 TP = भाव 0.50. Spread 0.014 / 0.03 / 0.05.
- Entry: candle MA के पार **बंद** हो → अगली candle के open पर, BUY और SELL दोनों।
- Filter = अगले बड़े chart का trend (1h → 4h, 4h → 1 दिन, 1 दिन → हफ़्ता; उस chart का close उसके SMA 50 के ऊपर हो तो सिर्फ़ BUY, नीचे हो तो सिर्फ़ SELL)।
- जल्दी exit: MA 20 का उल्टा close-cross, या ATR(14)×2 trailing.
- आधे: 2014 → Jun 2020 और Jun 2020 → 2026. अलग से "पिछले 2 साल" (2025–26)।
- गिना नहीं: swap, commission, slippage. 2020 का crash (भाव 6.5 तक) और 2022, 2026 के बड़े move data में हैं।

## Chart के हिसाब से (SMA, spread 0.014)
| Chart | तरीका A: plus setting · दोनों आधे plus | तरीका B: plus setting | सबसे अच्छा |
|---|---|---|---|
| 1h | 12/22 · 5 | 0/8 | MA 50 + 4h filter: +$1,050, DD $473 (spread 0.05 पर +$244) |
| **4h** | **14/22 · 11** | 1/8 | **MA 50 + filter + MA 20 exit: +$1,254, DD $333** |
| 1 दिन | 15/22 · 5 | 6/8 | MA 20 बिना filter: +$1,191, DD $886, 7 साल minus |

Spread 0.05 पर: 1h में तरीका A के सिर्फ़ 2/22 plus, 4h में 13/22 plus, 1 दिन में 13/22 plus.

## 4h के आस-पास वाले setting (spread 0.014)
| Setting (तरीका A, 1 दिन filter) | 13 साल · DD · minus साल | spread 0.05 |
|---|---|---|
| MA 50, exit MA 20 cross ⭐ | +$1,254 · $333 · 2 | +$1,037 |
| MA 50, exit उल्टा cross | +$1,200 · $442 · 4 | +$983 |
| MA 20, exit उल्टा cross | +$1,317 · $507 · 4 | +$963 |
| MA 50, ATR trailing | +$562 · $232 · 4 | +$345 |
| MA 100, exit MA 20 cross | +$654 · $275 | — |
| MA 200, exit उल्टा cross | −$624 · $1,198 | −$728 |
| MA 50, तरीका B ($5 TP) | +$45 · $129 | −$156 |

⭐ का साल-वार: 2014 +$180 · 2015 +$10 · 2016 +$141 · 2017 −$90 · 2018 −$4 · 2019 +$7 · 2020 +$53 · 2021 +$102 · 2022 +$308 · 2023 +$92 · 2024 +$48 · 2025 +$22 · 2026 +$385.
जीत 31%, औसत जीत $18.5, औसत loss −$5.4, सबसे बड़ा loss −$35, औसत trade 45 घंटे खुला। पिछले 2 साल: 89 trade, +$373, और 13 साल की सबसे बड़ी गिरावट ($333) इन्हीं 2 साल में आई। EMA वाला रूप कमज़ोर (+$607)।

## Swap
Exness की site पर USOIL का swap नंबर नहीं मिला (वहाँ लिखा है कि swap लग सकता है, Friday को तीन गुना, और कुछ खातों पर swap-free)। इसलिए हिसाब में swap नहीं है। हर trade की रातें गिनीं (Friday = 3):
- ⭐ setting में 13 साल में 1,158 रातें। **0.01 lot पर swap $1.08 प्रति रात से कम हो तो profit बचता है।**
- 1 दिन MA 20 में 4,673 रातें (हमेशा trade खुला), यानी $0.25 प्रति रात से ज़्यादा swap पूरा profit खा जाएगा।
- MT5 में USOILm → Specification में "Swap long / Swap short" देखकर पक्का हो सकता है।

## सावधानी
- 540 setting में से सबसे अच्छा चुना है, इसलिए असल नतीजा कम हो सकता है। भरोसा इसलिए है कि आस-पास के setting भी plus हैं और दोनों आधे plus हैं।
- कमाई धीमी है: ⭐ में औसत ~$96 साल (0.01 lot)। DD $333, यानी $200 के खाते पर 0.01 lot भी भारी।
- EA नहीं बना। पहले demo / paper पर देखना ठीक रहेगा।

## चलाना
```
node research/ma-cross/htf.mjs --selftest
node research/ma-cross/htf.mjs --h1 research/ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz --out research/ma-cross
```
`htf-results.json`: हर row में `tf` (h1/h4/d1), `way`, `ma`, `type`, `exit`, `filter` (none/htf), `spread`, और `all` (साल-वार `byYear`, `nights`, `breakEvenSwap`), `p1`, `p2`, `last2`.

## अपडेट: असली swap जोड़ा (22 Dec 2026 शाम)
Ankush के MT5 से USOILm swap (long 0, short −44.9 points, Friday ×3) जोड़कर ⭐ setting +$1,254 → **+$1,036** (swap −$218), DD $333 वही। पूरा हिसाब: `RESULTS-EMA-TP5.md`.
