# GRID AI — US OIL backtest (23 Dec 2026)

Ankush 23 Dec 2026: SuperTrend ki taraf pehla 0.01 trade, $5 (per 0.01) gap grid, har trade alag TP $3,
4 trade par ulta 50% hedge (0.02), 8 par 0.04 (purana hedge profit lekar band), sab basket +$3 par band,
fir SuperTrend se nayi cycle. Do roop: **A = wahi grid chalta rahe**, **B = hedge ke baad SuperTrend dekho,
ulta ho to trend ki taraf naya grid**. Pair US OIL (0.01 lot = 10 bbl: $5 = bhaav $0.50, $3 = $0.30).

## Data aur maanyataaein
- US OIL (Dukascopy LIGHTCMDUSD) M1 bid **1 Jan 2025 → 23 Dec 2026** (`../s6-recovery/data/`), ask = bid + spread.
  Spread 0.014 (Exness USOILm), 0.03, 0.05. Lamba jokhim test: H1 bid **2014 → 22 Dec 2026** (`../ma-cross/data/`).
- Swap Exness USOILm: long 0, short **−$0.449 / raat per 0.01** (22:00 UTC, Friday 3 raat). Basket me swap gina.
- SuperTrend M15 (ATR 10, ×3), band hui M15 candle se (lookahead nahi). M1 candle ke andar O→L→H→C (hari) / O→H→L→C (laal),
  gap par bharaai open par. Koi SL nahi (Ankush ke niyam me nahi), isliye cycle sirf +$3 par band hoti hai.
- **B ka padhna:** hedge ke turant baad trend dekha; ulta ho to purana block ruk jaata (trade + hedge basket me),
  trend ki taraf naya grid turant market par, naye block ke trade basket me (alag TP nahi), 4 par apna 50% hedge.
  Dusra padhna (naye block ke alag TP) bhi chalaya: −$11,789, phir bhi minus.
- Code: `engine.mjs` (simulator), `run.mjs` (`--selftest`, `--h1`), nateeje `results-m1.json`, `results-h1.json`.

## Mukhya nateeja (2 saal, spread 0.014, swap ke saath)
| Roop | Net | Max DD | Sabse lambi cycle | Band cycle | Sabse bada khula lot | Sabse buri cycle |
|---|---|---|---|---|---|---|
| **A** | **−$9,004** | $22,390 | 415 din | 111 | 1.47 (100 trade) | −$23,945 (2 Jul 2026, abhi bhi khuli −$18,886) |
| **B** | **−$19,673** | $20,391 | Jan 2025 se phansi, 715 din | 9 | 1.71 (137 trade, 23 block) | −$20,418 (abhi khuli) |

Spread 0.03 / 0.05 par bhi lagbhag wahi (A −$9.2k / −$7.3k, B −$19.7k). Bina swap: A +$20,101 (DD $13,090), B −$1,956
→ **short swap is grid ko maar deta hai** (hedge aur SELL cycle har raat swap dete hain).

Kyon: cycle +$3 par band hoti hai, par oil ke bade ek-tarfa move (2025: 80 → 55, Mar 2026: 55 → 119, fir 117 → 67)
me grid 50–100 level gehra chala jaata hai aur 50% hedge ke baad bhi net position ulti hi rehti hai. Ek phansi cycle
saari +$3 wali kamaai kha jaati hai. B me naye block aur hedge milkar basket kabhi +$3 tak nahi pahunchta.

**Faisla A vs B: A kam bura (same grid chalana), par dono paisa nahi banate.**

## Gap aur indicator (A, 0.014, swap)
| Badlaav | Net | Max DD | 2025 / 2026 |
|---|---|---|---|
| SuperTrend M15 (asli) | −$9,004 | $22,390 | −6,070 / −2,960 |
| SuperTrend H1 | −$9,004 | $22,390 | same |
| EMA50 H1 | −$9,025 | $22,390 | same |
| EMA200 H1 | −$5,405 | $22,390 | −6,498 / +1,066 |
| ADX>20 + DI H1 | −$5,318 | $22,390 | −6,411 / +1,066 |
| ATR M15 ×1 gap | +$1,107 | $15,620 | −10,557 / +11,610 |
| ATR M15 ×2 gap | +$1,415 | $6,235 | −4,861 / +6,256 |
| ATR H1 ×1 gap | +$8,132 | $8,106 | −6,294 / +14,400 |
| ATR H1 ×1.5 gap | +$68 | $5,425 | −4,042 / +4,091 |
- Indicator badalne se DD nahi badla: phansi cycle ek hi bade move se aati hai, shuruaat ka indicator usse nahi bachaata.
- ATR gap (bada gap jab bazaar tez) DD ko $22k → $5–8k laata hai. ATR H1 ×1 ka +$8k sirf 2026 se, 2025 −$6.3k → pakka nahi.
- B me bhi ATR gap / indicator se har roop minus (−$9k se −$20k).

## Sudhaar ke sujhaav (A, 0.014, swap)
| Sudhaar | Net | Max DD | Note |
|---|---|---|---|
| Hedge 75% | −$8,511 | $10,247 | 2025 se ek cycle phansi |
| Hedge 100% (lock) | −$15,336 | $15,390 | aur bura |
| Max 12 level | −$2,069 | $3,296 | DD 85% kam, par cycle phir bhi phansi (−$2,848 khuli) |
| Max 16 level | −$2,431 | $4,355 | |
| Loss cap $200 | −$6,143 | $6,690 | 133 baar cap, −$20,986 |
| Loss cap $500 | −$1,037 | $2,982 | 46 cap −$16,785, 1,786 cycle ka +$3 |
| Loss cap $1,000 | −$2,720 | $5,262 | |
| News (NFP/FOMC/EIA) par naya trade nahi | −$9,031 | $22,390 | koi farak nahi |
| Gehri cycle +$1 / $0 TP (8 / 12 trade) | −$9,014 | $22,390 | koi farak nahi |
| ATR H1 ×1 + max 16 + ghatta TP | −$1,129 | $3,736 | |
| **ATR H1 ×1 + loss cap $1,000** | **+$396** | **$2,111** | 2025 +$358, 2026 +$26 → sirf barabar |
| ATR H1 ×1 + loss cap $500 | −$2,864 | $3,096 | |
- Spread filter test nahi ho saka (Dukascopy oil spread flat ~0.05). News filter approx samay se (purana calendar nahi).
- Koi samay (ghante) ka niyam nahi joda (Ankush ka niyam).

## 13 saal H1 (2014 → 2026, mota hisaab, SuperTrend H1)
- A: −$71,363, max DD **$81,126** (Apr 2020 oil crash), sabse lambi cycle 2,697 din. B: ek bhi cycle band nahi, −$167,776.

## Imaandar faisla
- **A, B se behtar hai, par dono roop US OIL par swap ke saath paisa nahi banate**, aur DD $20k+ (0.01 base lot par) hai.
- DD ki hadd chahiye to max level (12) ya loss cap zaroori; ATR gap DD sabse zyada ghataata hai. In sab ke saath bhi nateeja
  ≈ $0 (+$396 sabse achha), aur 2025 / 2026 ek jaisa nahi. EA banane layak nateeja nahi; banaana ho to sirf DEMO par.

---
# GOLD (XAUUSD) par wahi test (23 Dec 2026, Ankush: "एक बार इसको गोल्ड पे चेक करना")
- Data: Dukascopy XAUUSD M1 **3 Jan 2021 → 4 Dec 2026** (6 saal, `data/dukascopy`). 0.01 lot = 1 oz → $5 gap = bhaav $5, TP $3 = $3.
- Spread 0.20 (Exness XAUUSDm) aur 0.40 (Dukascopy ausat). Swap 0 maana (Lab me Exness gold swap ka number nahi; stress: dono taraf −$0.5/raat).
- Code: `gold.mjs` (engine same, `unitMult: 1`), nateeje `results-gold.json`. Hisse: 2021–23 / 2024–26.

| Roop (spread 0.20) | Net | Max DD | Sabse buri cycle | Note |
|---|---|---|---|---|
| **A** | −$45,355 | **$756,106** | −$1,478,723 (28 Jan 2026), 772 trade, 11.55 lot | Dec 2022 ki SELL cycle (gold ~1,800) aaj tak khuli, gold 5,597 tak gaya |
| A + ATR H1 gap | +$51,848 | $467,021 | −$917,827 | wahi phansi cycle |
| A + max 12 level | −$10,235 | $23,212 | −$23,227 (khuli) | |
| A + ATR H1 + cap $1,000 | −$13,458 | $16,441 | | 68 baar cap, −$47,835 |
| **B** | −$1,376 | $4,082 | −$4,157 (khuli) | Oct 2022 ki cycle 1,515 din se khuli |
| B + ATR H1 gap | +$1,702 | $2,095 | | sabse lambi cycle 731 din |
| B + cap $1,000 | +$225 | $1,084 | | Nov 2022 se BUY = SELL lock, 4 saal koi trade nahi |
- **B ka chhota DD dhokha hai:** naye grid aur hedge milkar BUY aur SELL barabar ho jaate hain (lock). Basket na +$3 tak jaata,
  na neeche; EA saalon tak bina trade ke ek khuli cycle me baitha rehta hai. Kamaai nahi, sirf paisa band.
- Indicator (ST H1, EMA200) se bhi koi roop theek nahi hua. Spread 0.40 par lagbhag same.

## US OIL se tulna
- **A:** gold par aur bura. Gold ka 2023–26 ka lagatar upar jaana ek SELL cycle ko 772 level gehra le gaya (US OIL par 100 level).
- **B:** gold par number chhote, par wajah lock hai, munafa nahi. US OIL par B sabse bura tha (−$19,673).
- Dono pair par ek hi baat: bina hadd ke grid ek bade trend me phans jaata hai. Hadd (max level / loss cap) lagao to nateeja ≈ $0 ya minus.

**Gold faisla:** GRID AI gold par bhi kaam nahi karta. A sabse khatarnak hai (khata khatam), aur B lock me phans kar trading band kar deta hai.

---
# GOLD par roop C aur v2 (23 Dec 2026, Ankush: "सिर्फ gold पे चेक करना")
- **C (Ankush ka roop):** SuperTrend se pehla 0.01, $5 gap, 4 trade par **100% hedge** (0.04). Us block ke 4 trade ka
  ek common TP: unka jod +$3 to wahi 4 band (hedge khula rehta). Hedge ke baad trend dekha: wahi trend to agle level se
  same lot ka naya block; trend ulta to trend ki taraf turant naya block **dugne lot** (0.02, 0.04 ...). Poore basket ka jod +$3 = cycle band.
- **v2 (sujhaav):** cycle sirf H1 ADX < 20 par shuru, ADX > 25 par naya level nahi, ATR H1 gap, max 6 level, hedge nahi,
  doosre trade se basket +$3; 6 level bhare + H1 SuperTrend ulta = poori cycle band. Loss cap input.
- Data: Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04, spread 0.20, swap 0. Code `cv2.mjs gold`, nateeje `results-cv2-gold.json`.

| Roop | Net | Max DD | Sabse bada khula lot | 2021–23 / 2024–26 |
|---|---|---|---|---|
| A (asli) | −$45,355 | $756,106 | 11.55 | +4,063 / −49,418 |
| **C** | **−$1,335** | **$13,860** (28 Jan 2026) | 5.08 (ek block 0.64 tak) | +4,689 / −5,995 |
| C + ATR H1 gap | −$1,810 | $18,419 | 21.72 (block 1.28) | +5,142 / −6,906 |
| C + cap $1,000 | −$2,534 | $5,005 | 1.56 | +1,579 / −4,126 |
| **v2** | **−$2,467** | **$2,878** | 0.06 | −709 / −1,756 |
| v2 + cap $300 | −$2,331 | $2,916 | 0.06 | −709 / −1,620 |
| v2 $5 gap + cap $300 | −$3,241 | $5,202 | 0.06 | +93 / −3,323 |
- **C:** A se bahut surakshit (DD $756k → $13.9k), par lot har ulte trend par dugna hota hai: ek block 0.64 tak gaya
  (0.01 → 0.02 → ... → 0.64), kul 5.08 lot khula. 2021–23 plus, 2024–26 minus; 23 Dec ko ek cycle −$6,645 par khuli.
- **v2:** sabse chhota DD ($2,878), lot kabhi 0.06 se upar nahi. Par 172 baar "trend palta, cycle band" se −$20,948 gaya,
  6,256 cycle ka +$3 usse kam pada. 6 saal me koi bhi saal mazboot plus nahi.

**Gold faisla (C vs v2):** dono minus. C me DD sambhalne layak hai par dugna lot khatarnak hai; v2 sabse surakshit par dheere-dheere ghata.
Abhi koi bhi EA banane layak nahi.

---
# GOLD par roop D: Strategy 1 (sirf BUY grid) + Strategy 2 (recovery SELL) (23 Dec 2026)
- **Strategy 1:** sirf BUY, har $5 neeche 0.01, har BUY ka alag TP $3, TP ke baad wahi level fir khulta. Max 10 BUY khule.
  Koi BUY na bache to bhaav par naya BUY (nayi jagah se grid).
- **Strategy 2:** 4+ BUY khule (sabse upar wala ghate me) aur H1 SuperTrend (10, 3) SELL ho to chaalu: turant ek SELL 0.01,
  fir har $5 neeche ek SELL (max 10), har SELL ka alag TP $3. SELL ka munafa "recovery bank" me; jab bank >= sabse upar
  wale BUY ka ghata, wo BUY band aur bank se ghata kat jaata. H1 trend BUY ho jaaye (ya koi BUY na bache) to naye SELL band,
  khule SELL apne TP par ya barabari (ask <= entry) par band. SL kisi par nahi.
- DD cap (input): khate ka jod peak se itna gire to sab band, 1 din ruko. Data Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04,
  spread 0.20, **swap 0** (Lab me Exness gold swap nahi). Code `d.mjs`, nateeje `results-d-gold.json`.

| Roop | Net | Max DD | Abhi khula | BUY bank se kate | 2021–23 / 2024–26 |
|---|---|---|---|---|---|
| S1 akela (recovery nahi) | **+$4,452** | $21,416 | 10 BUY, −$17,809 | 0 | +612 / +3,685 |
| **D (S1 + S2)** | **−$14,467** | $14,982 | 10 BUY + 10 SELL, −$38,864 | 23 | −818 / −13,645 |
| D + DD cap $1,000 | −$22,693 | $23,054 | — | 902 | 56 cap, −$108,791 |
| D + DD cap $2,000 | −$28,990 | $29,420 | — | 295 | 21 cap, −$87,883 |
| D bank 50% par kaate | −$14,627 | $15,445 | 10 + 10 | 105 | −939 / −13,675 |
| D trigger 6 BUY | −$14,467 | $14,982 | same | 23 | same |
| D ATR H1 gap | −$16,943 | $19,581 | 10 + 10 | 20 | −681 / −16,256 |
- Sabse bada khula lot sirf 0.20 (10 BUY + 10 SELL) — lot kabhi dugna nahi hota, yeh C se achha hai.
- **Par Strategy 2 ulta nuksaan karti hai:** gold ki chhoti giravat me SELL khulte hain, fir gold wapas upar jaata hai
  (2024–25 ki tezi) aur SELL bina SL ke ghate me atak jaate hain. Bank se 6 saal me sirf 23 BUY kate.
- DD cap lagane se nuksaan aur badha: har cap par atka ghata pakka ho jaata hai.
- S1 akela (sirf BUY + 10 level hadd) 6 saal me +$4,452, par DD $21,416 aur aaj 10 BUY −$17,809 par atke (gold 5,597 se gira).

**D faisla:** Strategy 2 is roop me loss cover nahi karti, balki badhati hai. Is sab me sabse kam bura S1 akela hai, par uska DD bhi
bada hai. Koi bhi roop abhi EA banane layak nahi.
