# AT FLOW RADAR — backtest report (15 Dec 2026)

Video: "See Big Orders Before the Candle Forms! AT Flow Radar Full Guide (FREE Tool)" — Akshay Tambade (AT Trading Academy), 14 Dec 2026. Ankush ne kaha: "pehle SAMU Backtest Lab me backtest, phir batana, kuch galat info mat dena."

## Faisla (seedha)
**Video wali strategy (MT5 me jitni ban sakti hai) 6 saal gold par har saal minus hai. 168 settings me se video wali disha ki ek bhi setting asli spread par plus nahi. EA banane layak nahi.**

Ek chhoti baat mili: signal ka **ULTA** (whale burst ke khilaaf trade) kuch settings me halka plus hai, par wo sirf 2024–2026 me aaya, 2021–2023 me lagbhag zero/minus tha, Dukascopy ke asli spread par lagbhag zero ho jata hai, aur paas ki settings me aadhi minus hain. Ise edge nahi maana ja sakta.

## Video ke niyam (transcript se)
1. Jagah: 1H / 15m trend (EMA 50), trend ki side OB ya FVG zone. "Zone nahi to trade nahi."
2. Flow: zone me low ke neeche SELL SWEEP (stop hunt) → ABSORPTION (selling par price nahi gira) → BUY WHALE / BUY BURST (+ AI council BUY) = entry.
3. SL sweep ke low se thoda neeche, TP agli liquidity / ulta zone, TP1 par aadha band + SL entry par. SELL ulta.
4. Confluence score 0–100 ≥ 50 (order size 20–30, sweep +10, 30s delta +15 / −5, 3s momentum +10, same zone +20 / ulta zone −20, EMA50 trend +15 / −10, council +10 / −15).
5. Filter: weekend nahi, badi news se 15 min pehle / baad nahi, range ke beech whale shor hai.

## MT5 me kya ban sakta hai, kya nahi
Retail MT5 XAUUSD (CFD) me asli order flow nahi hota: na aggressor side (kaun aakramak), na order book, na exchange ke trades. Video khud gold ke liye futures order flow ko "proxy" bolta hai aur kehta hai price MT5 broker se alag ho sakta hai. Isliye **whale, absorption, iceberg, pulled wall, delta aur AI council ka asli data backtest me nahi hai**. Unki jagah price se proxy liye:

| Video | Yahan (proxy) |
|---|---|
| Whale / Burst | M5 "displacement" bar: range ≥ 1.5× (ya 2×) pichhle 20 M5 ka avg, close upar ke 30% me |
| Absorption | sweep bar ka wick neeche, close wapas swept low ke upar |
| 30s delta | pichhle 3 M5 close ki disha (+15 / −5) |
| 3s momentum | trigger bar close top 20% (+10) / top 30% (+5) |
| AI council | nahi (0) |
| Zone, EMA50, sweep, SL, TP, aadha + BE, news, weekend | video jaisa |

Score ka asar: trend filter ON par score hamesha ≥ 65 aata hai (zone 20 + sweep 10 + trend 15 + burst 20+), isliye "score ≥ 50" khud kuch nahi chhaanta.

## Data aur model
- Dukascopy XAUUSD M1 bid + ask, 2021-01-03 → 2026-12-04, 26 lakh bar (`data/dukascopy`).
- Signal M5 close par, entry agle M1 open par (BUY ask / SELL bid). SL/TP M1 par, gap me open par; ek hi M1 me SL aur TP dono = SL maana (conservative).
- Zone sirf band hue M15/H1 bar se, trend sirf band hue H1 bar se (lookahead nahi).
- 0.01 lot ($1 per $1). Max 3 trade/din, ek waqt ek trade, Friday 18:00 UTC ke baad naya nahi, 24 ghante baad band.
- News block: NFP (pehla Friday 12:15–13:45 UTC), FOMC (17:45–19:15 UTC, tareekhein approx). CPI nahi.
- Kharcha 3 tarah: **DK** = Dukascopy asli spread (avg ~$0.41), **FX** = fixed $0.26 (Exness jaisa), **ZERO** = spread 0 (sirf yeh dekhne ke liye ki kachcha edge hai ya nahi).
- In-sample (IS) = 2021–2023, isi par settings chuni. Out-of-sample (OOS) = 2024 → 4 Dec 2026, sirf jaanch.
- R = risk ke hisaab se nateeja (1R = SL jitna). Gold 2024–2026 me mehnga hua, isliye $ me naye saal bade dikhte hain; R se saal barabar tulte hain.

## Part 1 — video default + controls (`run.mjs`, `result.txt`)
Video default = M15 zone, trend ON, score 50, TP agli liquidity (min 1R) par aadha + BE, baaki 2× TP1.

| Setting | Kharcha | Trades | Net ($, 0.01) | PF | Avg R | Har saal |
|---|---|---|---|---|---|---|
| VIDEO DEFAULT | DK | 2,588 | −$1,955 | 0.74 | −0.176 | 6/6 minus |
| VIDEO DEFAULT | FX $0.26 | 2,635 | −$1,511 | 0.80 | −0.136 | 6/6 minus |
| VIDEO DEFAULT | ZERO | 2,631 | −$826 | 0.88 | −0.054 | 6/6 minus |
| H1 zone | DK | 2,022 | −$1,303 | 0.77 | −0.167 | 6/6 minus |
| Zone ke bina (control) | DK | 3,573 | −$2,573 | 0.75 | −0.167 | 6/6 minus |
| Random disha (control) | DK | 2,534 | −$734 | 0.89 | −0.094 | 6/6 minus |
| Random disha (control) | ZERO | 2,591 | −$66 | 0.99 | −0.007 | mix |

Matlab:
- Spread 0 par bhi video default minus (−0.054R / trade), jabki **same samay par sikke se disha** lagbhag zero (−0.007R). Yaani video wali disha random se bhi kharab.
- Zone lagane se per-trade nateeja behtar nahi hua (zone ke saath −0.176R, bina zone −0.167R): zone ka fayda nahi dikha, bas trade kam hue.

**Grid 96 settings** (M15/H1 zone × trend on/off × score 50/70 × TP LIQ/2R/1.5R × sweep 12/24 × burst 1.5/2):
- DK: 6 saal plus **0/96**, IS plus 0, IS + OOS dono plus 0.
- FX $0.26: 6 saal plus **0/96**, IS plus 0, dono plus 0.
- ZERO: IS plus 40, par IS + OOS dono plus **0**. IS ke top 5 sab OOS me minus.

## Part 2 — "kuch achha dhundo" (`extra.mjs`, `extra-result.txt`)
72 aur settings: session (poora din / 07–17 UTC London+NY / 12–17 UTC sirf NY) × TP 2R / 3R / LIQ × burst 2 / 2.5 × **video disha / ULTA**, trend ON, sweep 24.
- Video disha: koi bhi IS + OOS dono me plus nahi (IS top 5: H1 07–17 UTC wale OOS me minus).
- ULTA disha (FX $0.26): 5 settings IS + OOS dono plus. Sabse achha **M15, 12–17 UTC, ULTA, 3R**: 203 trade (6 saal me ~34/saal), +$312, PF 1.35, +19.3R (avg +0.095R), DD $144; saal: 2021 +$135, 2022 −$81, 2023 −$6, 2024 +$86, 2025 −$93, 2026 +$272. Wahi DK spread par: +$94, +5.3R, OOS −0.1R.

## Part 3 — kya ULTA pakka hai? (`check.mjs`, `check-result.txt`)
- **Padosi settings** (ULTA, M15, session × TP 2R/3R × burst 1.5/2/2.5/3 × sweep 12/24/36 = 72): R me plus FX par **33/72**, DK par **16/72**. Achha idea hota to padosi bhi zyada tar plus hote.
- ULTA ka plus lagbhag poora **2024–2026 (OOS)** se: jaise allday 3R k2 sweep 12 = IS −8.8R, OOS +85.6R. 2021–2023 me zero ya minus. Yaani ek daur (2024–26 gold ki tezi) ka asar ho sakta hai, pakka niyam nahi.
- **Random disha se tulna** (300 seed, same samay, same R, FX): allday 3R k2: ULTA +41.1R, video −165.4R, random median −70.3R (5–95%: −124R … −4.9R) → random ≥ ULTA 1/300. 12–17 UTC 3R: ULTA +19.3R, random median −9.7R (−43.5R … +22R) → random ≥ ULTA 20/300 (~7%, pakka nahi).
  - Dhyan: ULTA aur video ek doosre ke ulte hain, to "ULTA random se behtar" ka matlab hi hai "video disha random se kharab". Asli seekh yahi hai: **sweep ke baad ka bada burst aksar chalta nahi, palat jata hai**, par itna kam ki spread kha jata hai.
- 168 settings dekhne ke baad 5 plus milna kismat se bhi ho sakta hai (multiple testing).

## Nateeja Ankush ke liye
1. Video wali strategy (MT5 version) **EA ke laayak nahi**: har saal minus, har spread par minus, random se bhi kharab.
2. Order flow wala asli hissa (whale / absorption / iceberg) MT5 gold me milta hi nahi; uske bina video ka "edge" test nahi ho sakta. Video me bhi koi backtest nahi, speaker khud bolta hai simulator ke nateeje hamesha plus nahi.
3. ULTA (12–17 UTC, M15, 3R) halka plus hai par sirf 2024–26 me, asli spread par ~zero, padosi aadhe minus. Chahein to sirf **PAPER** me 1–2 mahine dekh sakte hain; asli paisa nahi. SMC Liquidity Sweep v1.02 me ise jodne ka koi fayda data se nahi dikhta.

## Files
- `bt.mjs` — engine (`--selftest`)
- `run.mjs` → `result.txt`, `results.json` (Part 1 + grid 96)
- `extra.mjs` → `extra-result.txt`, `extra-results.json` (Part 2, 72)
- `check.mjs` → `check-result.txt` (Part 3: padosi + random 300 seed)
