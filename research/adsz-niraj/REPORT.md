# Confluence by Niraj + Adaptive Demand & Supply Zones (ADSZ) — BTC + gold 5m (29 Dec 2026)

Ankush (29 Dec 2026): "नीरज इंडिकेटर प्लस ADZ इंडिकेटर दोनों का कॉम्बिनेशन करके अगर हमने ट्रेड लिया तो कैसे रहेगा बताना" — ADZ / ADSZ = "Adaptive demand and supply zone".

## Indicator kaun sa
- TradingView par is naam ka script: **"Adaptive Demand & Supply Zones" (chetasmahajan)**, aur usi ka bada roop **"Ghost Zones GTI - Adaptive Demand & Supply Zones"** (open-source, ~1.7K like). Original "protected" hai; Ghost Zones ka code page par padhne me nahi aaya. **Isliye zone page par likhe ganit se banaye** (`zones.mjs`), code se nahi.
- Ganit (page se): EffVol = slope × saalana ATR%, σ = Price × EffVol / (100 × √252) → yaani **σ = slope × ATR**.
  - **Strong zone** = Open ± σ, chaudai σ/4. **Weak zone** = Open ± σ/(2√2), chaudai σ/(4 × 1.618).
  - **Daily**: ATR 20, slope 0.69, din ka open. **Weekly**: ATR 5, slope 0.68, Monday ka open.
  - Open ke neeche = DEMAND (BUY), upar = SUPPLY (SELL). Har din 8 zone (DS, DW, WS, WW × do taraf).
- Hamari maan: zone level ke beech me; ATR pichhle **band** din / hafte ka (lookahead nahi); din 00:00 UTC (Exness GMT+0), gold ki Sunday shaam Monday me jodi. Page ke ICT hisse (FVG, BOS, liquidity) shaamil nahi — wo ADSZ zone ganit se alag hain.
- **Jaanch:** `check_zones.py` (alag Python) — gold 424 + BTC 400 zone level, **0 alag**. `bt.mjs --selftest` 11 PASS.

## Kya jaancha (Niraj ka signal, entry, spread, SL/TP = `research/confluence-niraj` wala hi code)
- Data: BTC Binance 1m **3 Feb 2025 → 29 Dec 2026** (pehle 5 hafte weekly ATR ke liye), gold Dukascopy M1 **1 Jan 2025 → 4 Dec 2026** (2024 sirf zone garam karne ke liye). Niraj akela bhi isi khidki me dobara gina.
- Entry agli 5m candle ke open par, spread BTC $7 / gold 0.20, 0.01 lot. Random = usi samay sikke ki disha, 20 seed ("beat" = 20 me se kitne random seed se net behtar).
- **A — Niraj + zone filter:** BUY sirf jab pichhli 3 candle me bhaav demand zone ko chhua aur close zone ke neeche nahi gaya; SELL ulta. Zone set: ALL (8), STRONG (DS+WS), DAILY, WEEKLY; `_NEAR` = zone se 0.25σ tak paas bhi chalega. **WRONG_SIDE** = Niraj BUY supply zone par (control).
- **B — sirf zone LIMIT (Niraj ke bina):** har zone par din me pehli baar LIMIT, SL zone ke paar σ/8, TP 1R/2R/3R, OPEN (din / hafte ka open), +$0.25/−$2.
- **C — Niraj ki disha + zone par LIMIT** (der wali entry ka ilaaj?): Niraj signal ke baad 1 ghante tak paas wale same-side zone (2R ke andar) par LIMIT. Control **HALF_R** = bina zone 0.5R peeche LIMIT.
- **D — control:** DISCOUNT (BUY sirf din ke open ke neeche) aur **FAKE_k** (nakli strong zone open ∓ k·σ par, k 0.25…2; asli = 1).
- Exit: Niraj ka R (TP1 / TP2 / TP3) aur Ankush ka +$0.25 / −$2 (zaroori jeet 88.9%).

## Nateeja (0.01 lot, $; HTF band jab tak na likha ho)
| | roop | trade | jeet % | random % | net | beat/20 | Max DD | 2025 / 2026 |
|---|---|---|---|---|---|---|---|---|
|BTC|Niraj akela TP1|5205|46.97|47.49|−434|6|521|−385 / −49|
|BTC|+ zone ALL TP1|1138|47.72|48.19|−79|9|173|−117 / +38|
|BTC|+ zone STRONG TP1|300|46.33|47.57|−5|11|36|+1 / −5|
|BTC|HTF 4H + zone ALL TP1|203|49.26|49.31|−40|1|64|−55 / +15|
|BTC|zone ALL, +$0.25/−$2|1138|80.58|82.59|−213|0|218|−108 / −105|
|GOLD|Niraj akela TP1|3569|48.64|48.00|−369|13|721|−132 / −237|
|GOLD|+ zone ALL TP1|855|50.64|47.23|+131|18|155|−32 / +164|
|GOLD|+ zone STRONG TP1|258|53.88|48.37|+228|20|98|+26 / +202|
|GOLD|**+ WEEKLY_NEAR TP1**|746|52.55|47.90|**+314**|20|94|+62 / +252|
|GOLD|+ WEEKLY_NEAR TP3|746|27.75|24.99|+393|15|198|+234 / +159|
|GOLD|+ zone ALL TP2|855|32.87|31.08|−258|15|524|−69 / −188|
|GOLD|HTF 4H + zone ALL TP1|151|47.68|47.55|−84|3|117|−8 / −76|
|GOLD|zone ALL, +$0.25/−$2|855|68.77|66.97|−384|17|387|−143 / −240|
|GOLD|control FAKE 0.5σ TP1|368|50.00|46.89|+141|20|79|−20 / +160|
|GOLD|control DISCOUNT TP1|992|47.38|47.22|−224|11|317|−156 / −68|
|BTC|C: Niraj + zone LIMIT TP1|373|47.18|47.17|−46|6|71|−17 / −29|
|GOLD|C: Niraj + zone LIMIT TP1|320|40.63|48.17|−348|0|348|−100 / −248|
|BTC|B: sirf zone LIMIT ALL TP1|1925|50.03|49.27|+108|20|461|+22 / +87|
|GOLD|B: sirf zone LIMIT ALL TP1|1533|46.44|49.00|−2,120|1|2,463|−799 / −1,321|

Poori table: `python3 research/adsz-niraj/show.py` (results-BTC.json, results-GOLD.json).

## Matlab
1. **BTC: zone se koi fayda nahi.** Har zone set aur HTF ke saath jeet random ke barabar ya kam.
2. **Gold: TP1 par zone ke saath jeet 2–5% badhi** (har zone set me, random 18–20/20 se aage), WRONG_SIDE par nahi badhi (48.2 vs 48.2). Sabse achha roop **WEEKLY_NEAR TP1: 746 trade (~1.1 / din), 52.6% vs 47.9%, +$314, DD $94, dono saal plus**.
3. **Par pakka nahi:** (a) plus zyaadatar 2026 se; (b) TP2 / TP3 par zyaadatar fayda gayab; (c) HTF 4H ke saath kuch nahi; (d) **nakli zone (open − 0.5σ) par bhi utna hi sudhaar** (50.0 vs 46.9) — yaani zone ki jagah khaas nahi, asal baat "Niraj signal din ke open se thoda peeche aane ke baad"; (e) ~300 roop dekhe, sabse achha chunne ka sanyog.
4. **+$0.25 / −$2: har roop minus** — BTC ~81%, gold ~69% vs 88.9% zaroori.
5. **LIMIT se der wali entry theek nahi hui:** zone par LIMIT ke baad gold 40.6% (random 48.2%), BTC random barabar; bina zone 0.5R peeche (HALF_R) bhi bura. Jo LIMIT bharte hain wo aksar ulti chaal wale hote hain.
6. **Sirf zone LIMIT (bina Niraj):** BTC random ke paas (DS TP1 +$144 chhota), gold saaf minus (−$2,120).
7. Pehle run me weekly zone ka LIMIT tab bhi bhar jaata tha jab bhaav pehle se zone ke paar tha (nakli +$7–11k) — `limitTrade` me "zinda" shart lagaakar theek kiya, selftest me jaanch jodi.

**Faisla:** SAMU FX PRIME me jodne layak nahi. Gold + WEEKLY_NEAR TP1 sirf **WATCH** (aage gold ka naya data aane par ek baar dobara, Ankush ki haan par). App / EA me koi badlav nahi.

## Files
`zones.mjs` (ADSZ zone), `bt.mjs` (backtest A/B/C/D, `--selftest`), `show.py` (table), `dump_zones.mjs` + `check_zones.py` (alag Python zone jaanch), `results-BTC.json`, `results-GOLD.json`.
Chalao: `node research/adsz-niraj/bt.mjs BTC <btc-m1.csv.gz> research/council-agents/data/btc-m1-recent.csv` (BTC 1m file branch `feature-pressure5m-data`: `research/pressure-5m/data/btc-m1-2025-01_2026-12-25.csv.gz`), `node research/adsz-niraj/bt.mjs GOLD data/dukascopy/XAUUSD_M1_2024.csv.gz data/dukascopy/XAUUSD_M1_2025.csv.gz data/dukascopy/XAUUSD_M1_2026.csv.gz`.
