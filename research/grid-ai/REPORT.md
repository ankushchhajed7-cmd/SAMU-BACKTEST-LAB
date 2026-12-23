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
