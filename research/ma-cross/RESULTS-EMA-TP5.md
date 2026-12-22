# US OIL — Swap जोड़कर दोबारा + EMA 21–200 में "दिन में 1–2 trade, $5 TP" (22 Dec 2026)

Ankush (22 Dec 2026):
1. MT5 USOILm Specification की recording: Swap type "In points", **Swap long 0, Swap short −44.9**, Mon–Thu ×1, **Friday ×3**। (Contract size 1000 coordinator ने उसी recording से पढ़ा।) 0.01 lot = 10 barrel, 1 point = 0.001 → **SELL पर −$0.449 हर रात, BUY पर 0**। Rollover 22:00 UTC (quotes 21:59–23:01 बंद)।
2. "मुझे ऐसी सेटिंग बना के देना, दिन में कम से कम 1 ट्रेड तो भी मिले, $5 का प्रॉफिट निकले ... 21 से लेके 200 तक, कोई भी एक अच्छा सा आप EMA फाइंड आउट करो"।

मान लिया: आज का swap पूरे पुराने समय पर लगाया (असल में swap समय के साथ बदलता है)।

## 1) Swap के साथ 1h / 4h / 1 दिन (13 साल, spread 0.014)
| Setting | बिना swap | swap के साथ | swap का ख़र्च | DD | spread 0.05 + swap |
|---|---|---|---|---|---|
| **4h MA 50 + 1 दिन filter + MA 20 exit ⭐** | +$1,254 | **+$1,036** | −$218 | $333 | +$819 |
| 4h MA 20 + filter, उल्टा cross | +$1,317 | +$877 | −$440 | $507 | +$523 |
| 4h MA 50 + filter, उल्टा cross | +$1,200 | +$800 | −$400 | $590 | +$583 |
| 1h MA 50 + 4h filter | +$1,050 | +$621 | −$429 | $562 | −$185 |
| 1h MA 200 बिना filter | +$807 | −$162 | −$969 | $1,209 | −$1,009 |
| 1 दिन MA 20 बिना filter | +$1,191 | +$170 | −$1,021 | $1,248 | +$35 |
| 1 दिन MA 50 बिना filter | +$995 | −$10 | −$1,004 | $1,080 | −$97 |

- जो setting हमेशा trade में रहती हैं (बिना filter, उल्टे cross पर पलटना), उन्हें swap सबसे ज़्यादा खाता है।
- ⭐ अब भी सबसे अच्छा: 13 साल में +$1,036, दोनों आधे plus (+$264 / +$771), पिछले 2 साल +$335. साल-वार minus: 2015 −$9, 2017 −$93, 2018 −$15, 2025 −$3.
- swap के साथ plus setting (SMA, 0.014): 1h 5/30, 4h 10/30, 1 दिन 13/30.

## 2) EMA 21 से 200, $5 TP, दिन में 1–2 trade
नियम (तरीका B): candle EMA के पार **बंद** → अगली candle पर entry, BUY + SELL; TP $5; TP न लगे तो उल्टे cross पर exit. Filter रूप: बड़ा chart (15m → 1h, 30m → 4h, 1h → 4h) उसी तरफ़। Swap साथ में।
EMA: 21, 25, 30, … 90, 100, 110, … 200 (26 period)। Chart: 15m और 30m (2 साल, 1 Jan 2025 → 22 Dec 2026, 616 दिन), 1h (13 साल)।

| Chart | plus setting (0.014) | दिन में trade | सबसे अच्छा |
|---|---|---|---|
| 15m | 3 / 52 | filter के साथ 1.1–4.4, बिना 2.7–9.6 | **EMA 190 + 1h filter: +$93, 1.1 trade/दिन** |
| 30m | 1 / 52 | filter के साथ 0.6–2.2, बिना 1.3–4.6 | EMA 110 + 4h filter: +$47, 0.8 trade/दिन |
| 1h | 0 / 52 | filter के साथ 0.3–1.0, बिना 0.7–2.3 | सब minus (13 साल) |

**सबसे कम बुरा: 15m, EMA 190, 1h trend filter, TP $5**
- 2 साल में 678 trade (दिन में ~1.1), TP लगे 33.5%, औसत जीत $4.8, औसत loss −$2.35, सबसे बड़ा loss −$36.
- Spread 0.014: **+$93** (DD $89). Spread 0.03: −$36. Spread 0.05: −$172.
- 2025: −$27, 2026: +$116. 24 में से 14 महीने plus.
- आस-पास: EMA 200 +$54, EMA 180 +$2, EMA 170 −$33 → किनारे पर है, पक्का नहीं.

**निष्कर्ष:** दिन में 1–2 trade और $5 TP वाली कोई भी EMA setting भरोसे से plus नहीं है। जो थोड़ी plus दिखती है वह सिर्फ़ बहुत कम spread (0.014) पर, सिर्फ़ 2026 में, और 2 साल में ~$93 (महीने का ~$4) है। EA नहीं बना।

## चलाना
```
node research/ma-cross/ema-tp5.mjs --selftest
D=research/s6-recovery/data
node research/ma-cross/ema-tp5.mjs --m1 $D/oil-2025-01-01_2026-12-22-bid.csv.gz $(ls $D/daily/*-bid.csv.gz | sed 's/^/--m1 /') --h1 research/ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz --out research/ma-cross
node research/ma-cross/htf.mjs --h1 research/ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz --out research/ma-cross   # swap false/true dono
```
