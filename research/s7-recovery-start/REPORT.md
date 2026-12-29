# S7 RECOVERY START — lock ke baad recovery kab shuru ho (29 Dec 2026)

Ankush 29 Dec 2026: "पर्सनल एफेक्ट स्ट्रैटेजी 7 ... एकदम परफेक्ट हो गया है ... रिकवरी का स्टार्ट टाइम क्या रखना है यही हमें डिसाइड
करना है। जब मार्केट एक ट्रेंडिंग मूवमेंट में हो तभी रिकवरी स्टार्ट हो ... जब मार्केट में एक वॉल्यूम होगा अच्छा एक साइड में, तभी ये प्रोसेस
स्टार्ट हो।" Recovery ka tarika wahi rakhna hai, sirf shuru hone ka samay. EA nahi badla.

## S7 ka niyam (PERSONAL FX v11.32 code `S7Manage` se pakka)
- Pehla trade aapka (BUY ya SELL 0.01). Ulti taraf $3 (0.01 lot) par LOCK trade, phir usi taraf har $1 par naya trade.
- Naya trade sirf sabse door wale BUY se $1 upar / sabse door wale SELL se $1 neeche. Beech me kuch nahi, har level ek baar.
- Lot = max(0.01, doosri taraf ka kul − is taraf ka kul): palatne ka pehla trade dono taraf barabar (hedge), phir 0.01.
- SAB trade ka kul +$0.25 par lock, trail peak − $0.10, +$0.50 par sab band (S7_TPCapOn true, default). Alag trade band nahi hote, SL nahi.
- `engine.mjs` = yahi niyam; `selftest.mjs` 1027 PASS: purane `both-side-grid` roop D engine (jo EA ke JS mirror se 40/40 mila tha) se
  400 random raste par har band cycle ka $ barabar + wait/fresh ki misaal.

## Naya: lock ke baad ruko
Lock trade khulte hi (dono taraf trade) grid ruk jaata hai. Start niyam "haan" kahe (5m candle band hone par) tab:
`fresh` = levels = purana sabse door level ya start ka bhaav (jo zyada door), wahan se har $1 (mukhya). `dir` = start par signal ki disha me
turant ek trade. `keep` = purane levels, beech ke paar hue level usi bhaav par.

## Data aur tarika
- **BTC:** Dukascopy BTCUSD M1 1 Jul 2025 → 26 Dec 2026, $1 = 100 bhaav (0.01 lot), spread 7 bhaav (pressure-5m jaisa; 18 bhi), swap 0 maana
  (Exness BTC swap Lab me nahi). Volume = Binance BTCUSDT 5m volume + taker buy.
- **US OIL:** Dukascopy LIGHTCMDUSD M1 (volume ke saath) 1 Jan 2025 → 22 Dec 2026, $1 = 0.10, spread 0.014 (0.03 bhi), SELL swap −$0.449/raat (Fri ×3).
- Har 4 ghante par nayi cycle, BUY aur SELL dono, alag-alag, 14 din tak (30 din bhi). 4 alag start samay (offset 0/1/2/3 ghanta) jode.
  BTC 25,264 cycle me 2,383 lock; oil 24,270 cycle me 3,035 lock. Bina lock wali cycle sab niyam me ek jaisi.
- M1 candle andar O→L→H→C (hari) / O→H→L→C (laal). 14 din baad khuli cycle = us pal ka kul (phansi).
- **Random jaanch:** har niyam ke wait waqt ulat-pulat kar dusri lock cycle ko diye (3 seed) — yaani wahi intezaar, bina signal ke.

## Start niyam (sab band 5m candle par, aage ka data nahi)
| Naam | Niyam |
|---|---|
| RB | 5m close pichhle 1 ghante (12 candle) ke high/low se 2×spread bahar |
| RB + TWAP | upar wala + din ke TWAP ki taraf (s6 ka S6-107 jaisa, bina samay khidki) |
| T2 | 15m EMA20 > EMA50 aur 1h EMA20 > EMA50 aur close 15m EMA20 ke upar (ya teeno ulta) |
| MOM | 3 lagatar ek rang ki 5m candle, chaal ≥ 1 ATR(14) |
| ADX | 15m ADX(14) > 25 |
| VOL | 5m volume ≥ 2× pichhle 4 ghante ka ausat aur body ≥ 60% range (ek-tarfa candle) |
| FLOW (BTC) | volume ≥ 1.5× ausat aur taker buy ≥ 60% (BUY candle) / ≤ 40% (SELL candle) |
| Jod | T2+VOL, T2+FLOW, RB+VOL, RB+T2, RB+T2+VOL, ADX+T2+MOM (sab ek hi disha) |
| Sirf ruko | 1 / 4 / 12 ghanta, koi niyam nahi |

## BTC (spread 7, 4 start samay, 2,383 lock) — `agg-output.txt`
| Niyam | $ / lock | random (wahi wait) | random se behtar | phansi (14 din) | ausat sabse neeche | sabse bura | max lot | $ / har cycle |
|---|---|---|---|---|---|---|---|---|
| **TURANT (abhi ka S7)** | **−5.36** | | | 9 | −30.0 | **−6,487** | 1.71 | **−0.15** |
| sirf ruko 1 ghanta | −3.60 | | | 7 | −28.9 | −2,590 | 1.43 | +0.01 |
| sirf ruko 12 ghanta | −1.42 | | | 6 | −22.0 | −1,441 | 1.27 | +0.22 |
| RB 1h range break | −5.46 | −3.71 | 2/4 | 9 | −28.8 | −6,421 | 1.57 | −0.16 |
| T2 EMA trend | −2.88 | −4.24 | 2/4 | 7 | −25.6 | −2,606 | 1.43 | +0.08 |
| FLOW | −3.03 | −3.65 | 3/4 | 8 | −24.8 | −2,606 | 1.40 | +0.07 |
| **T2 + VOL** | **−1.08** | −2.53 | **4/4** | **6** | −21.7 | −1,564 | 1.40 | **+0.25** |
| T2 + FLOW | −1.16 | −4.57 | 4/4 | 6 | −21.6 | −1,564 | 1.40 | +0.24 |
| RB + VOL | −1.44 | −4.02 | 3/4 | 7 | −23.9 | −1,622 | 1.40 | +0.22 |
| ADX + T2 + MOM | −1.54 | −3.34 | 3/4 | 6 | −22.6 | −2,212 | 1.01 | +0.21 |
- Lock wali cycle 99.5%+ plus me band hoti hai (+$0.25 se +$0.50), par 1,000 me 2–4 cycle 14 din tak phansi, aur unka −$1,000 se −$6,500
  (0.01 se shuru, lot 1.4–1.7 tak) baaki sab kamai kha jaata hai. Sab farak isi phansi cycle ka hai.
- Spread 18: T2+VOL +0.12/lock (turant −10.74). 30 din horizon: T2+VOL −0.65, RB+T2 +0.48, sirf ruko 12h +0.47, turant −27.51.
- `dir` mode (start par disha me trade): koi niyam lagatar aage nahi (ADX +0.47, T2+FLOW +0.47, par RB −13.9). `keep`: T2+FLOW +0.48, baaki minus.

## US OIL (spread 0.014, swap ke saath, 4 start samay, 3,035 lock)
| Niyam | $ / lock | random (wahi wait) | random se behtar | phansi | sabse bura | max lot | $ / har cycle |
|---|---|---|---|---|---|---|---|
| **TURANT (abhi ka S7)** | **−8.54** | | | 32 | **−15,324** | 3.23 | **−0.73** |
| sirf ruko 1 ghanta | −3.86 | | | 30 | −2,886 | 1.44 | −0.14 |
| sirf ruko 12 ghanta | −3.72 | | | 35 | −4,017 | 1.78 | −0.13 |
| **RB 1h range break** | **−3.26** | −3.98 | 2/4 | **24** | −2,324 | 1.46 | **−0.07** |
| RB + T2 | −3.54 | −5.42 | 3/4 | 25 | −4,972 | 2.15 | −0.11 |
| T2 + VOL | −5.02 | −7.72 | 4/4 | 34 | −3,950 | 2.07 | −0.29 |
| VOL | −8.39 | −4.65 | 1/4 | 37 | −9,969 | 2.40 | −0.71 |
- Spread 0.03 (sirf offset 0): sab aur bure; sabse kam bura sirf 12h ruko −3.93, phir ADX −4.57, RB+T2 −4.67; turant −7.34.
- **Oil par koi bhi niyam S7 ko plus nahi karta.** SELL lock ki raat ki swap aur oil ka upar-neeche chalna cycle phansata hai.

## Imaandar faisla
1. **Lock ke turant baad recovery shuru karna sabse bura hai**, BTC aur oil dono par. Ruk kar shuru karne se phansi cycle kam aur sabse bura
   floating bahut chhota (BTC −6,487 → ~−1,500, oil −15,324 → ~−2,300).
2. **Zyaadatar fayda rukne se aata hai, signal se kam.** Wahi wait random samay par dene se bhi lagbhag utna hi fayda (oil me RB random se
   sirf 2/4 baar behtar).
3. **BTC par ek niyam sabse accha aur lagatar:** T2 + VOL (trend + ek-tarfa volume) — 4/4 start samay me random se behtar, sabse kam phansi
   (6), har cycle +$0.25 vs turant −$0.15. Par "sirf 12 ghanta ruko" (+$0.22) bhi lagbhag utna hi hai, yaani signal ka asli fayda chhota hai.
4. **US OIL par koi niyam rukne se saaf behtar nahi** (RB −3.26 vs sirf 1h ruko −3.86, random se 2/4), aur sab minus.
5. Best niyam ke saath bhi 1,000 lock me ~2–3 cycle 14 din phansi (−$1,000+, 0.01 se). S7 ka ye khatra start badalne se khatam nahi hota.

## Kami / bharosa
- M1 candle ki maanyata; BTC swap 0; spread fixed; cycle har 4 ghante alag-alag (asli me ek samay ek cycle, phansi cycle aage ke trade rokti).
- BTC volume Binance ka; EA me MT5 (Exness) tick volume hoga — alag ho sakta hai. FLOW (taker buy) EA me seedha nahi milta.
- Phansi cycle bahut kam (BTC 6–9, oil 24–49) → $/lock ka number in kuch cycle par tika hai; isliye random jaanch aur 4 start samay.

## Files
`engine.mjs` (S7 + ruko niyam), `selftest.mjs` (1027 PASS), `run.mjs` (`node run.mjs BTC 7 4 fresh 14 0`), `agg.mjs`, `agg-output.txt`, `out/*.json`.

## Exness ke asli BTC data par dobara (29 Dec 2026, EA v11.34 banane se pehle)
Ankush: "नया नियम बीटीसी के लिए जोड़ देना". EA ko MT5 me sirf **tick volume** milta hai, upar ki jaanch Dukascopy bhaav + Binance volume par thi. Isliye Exness ki
sarvajanik tick history (ticks.ex2archive.com, BTCUSDm, 11.5 crore tick, 1 Jun 2025 → 28 Dec 2026) se M1 + 5m tick ginti banayi (`exness/agg.c`,
`.github/workflows/exness-ticks.yml`, data branch `data-exness-ticks`). Gold par is ginti ko MT5 ke TICKVOL se milaya: 5m correlation 0.999, 2x wali candle 903 me se 896 same.

**4 start samay, spread 7, 2,752 lock (`exness/sweep-7.txt`):**
| Niyam | $ / lock | random (5 beej, wahi intezaar) | 14 din me shuru hi nahi | shuru hoke phansi | sabse bura | max lot |
|---|---|---|---|---|---|---|
| TURANT (v11.33) | −3.19 | | 0 | 9 | −2,646 | 1.47 |
| T2 + VOL 1.5x tick | −2.07 | −3.03 | 120 | 8 | −2,607 | 1.38 |
| T2 + VOL 1.75x tick | −1.48 | −2.00 | 243 | 9 | −1,634 | 1.08 |
| **T2 + VOL 2x tick (EA v11.34)** | **−0.33** | −2.84 (−5.32…−0.79) | 243 | 9 | **−592** | **0.75** |
| T2 + VOL 2.5x tick | −1.56 | −3.18 | 452 | 5 | −1,543 | 0.75 |
| T2 + VOL 2x **Binance volume** (upar wala niyam) | −2.68 | −2.53 | 0 | 11 | −2,607 | 1.38 |

- **Sudhaar:** upar ka "BTC par T2+VOL sabse accha, 4/4" Binance volume ke saath Exness bhaav par **nahi tika** (random se 2/4). MT5 tick volume wala roop tika (4/4), isliye EA me wahi.
- "Shuru hi nahi" sab Jun–Sep 2025 ke hain, jab Exness ka tick feed alag tha (300–400 tick / min). Oct 2025 se ek bhi nahi.
- 2x sabse accha dikha, par 1.75x / 2.5x −1.5 ke paas: disha pakki (sab TURANT se behtar), $ ka number kismat bhi.

**Oct 2025 → Dec 2026 (aaj jaisa feed, `exness/recent-7.txt`):**
| | lock | $ / lock | 14 din baad khuli | sabse bura | max lot | −$100 se neeche |
|---|---|---|---|---|---|---|
| TURANT | 2,194 | −2.11 | 5 | −1,687 | 1.22 | 74 |
| T2+VOL 2x | 2,194 | −0.12 | 5 | −592 | 0.75 | 64 |
- Dono aadhe behtar: Oct–Apr +0.48 vs −2.26, May–Dec −0.71 vs −1.95. Intezaar median 13 ghante, 90% 53 ghante (Oct–Dec 2026: 17 / 63).
- **Khatra khatam nahi:** phansne wali cycle utni hi (5), sirf unka ghata chhota. Loss hadd nahi. Sirf demo. Cycle ek-doosre par chadhi hui hain (har ghante nayi), isliye 2,194 alag-alag sabut nahi.

**EA code jaanch:** v11.34 ka asli MQL5 S7 hissa C++ nakli broker par, 440 cycle: lock 440/440, shuru ka samay 440/440, band 427/440 (baaki $0.25 trail ke kinare par), kul Lab −$33 / EA −$29.
