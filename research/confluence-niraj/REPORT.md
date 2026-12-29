# Confluence by Niraj (TradingView) — BTC + gold 5m backtest (29 Dec 2026)

Ankush (29 Dec 2026): indicator file bheji, "Backtest करो"।
Indicator © NSFX, license CC BY-NC-SA 4.0 — **sirf apni research ke liye, bechne wale EA / app me nahi**।
File ke neeche likha hai ki upload kata tha aur aakhri hissa (alert / dashboard) kisi ne dobara banaya; signal ka logic usse upar hai, wahi port kiya।

## Kya jaancha
- **Signal** (`ind.mjs`, default inputs): (1) RSI 14 ki Kalman fast / slow line ka cross (pichhli candle par), (2) Adaptive RSI 14 bana (Kalman signal + uski Supertrend) / 2 ka cross, (3) swing 5 ka high / low toota (BOS / CHoCH)। Teeno 5 candle ke andar ek taraf → confluence ki pehli candle par BUY / SELL। ADX filter band।
- **Do roop:** HTF filter band (default) aur HTF 4H chalu (pichhli band 4H candle ki value, lookahead nahi)। 4H candle UTC 00/04/08… se।
- **Data:** BTC = Binance BTCUSDT 1m, 1 Jan 2025 → 29 Dec 2026 06:00 UTC. Gold = Dukascopy XAUUSD M1 bid, 2 Jan 2025 → 4 Dec 2026 (sapaat / nakli 00:00 candle hatayi, GRID 30 jaisa)। 5m candle M1 se bani।
- **Entry:** signal wali 5m candle band hone ke baad **agli candle ka open** (indicator chart par close[1] likhta hai, yaani do candle purana bhaav)। BUY ask par, SELL bid par। Spread BTC $7, gold 0.20 (Exness)। 0.01 lot।
- **Exit (a) indicator ka apna:** SL doori = min(swing + 0.25 ATR, 1.5 ATR) = R; TP1 = 1R, TP2 = 2R, TP3 = 3R (teen alag test, poora trade ek TP par)। SL / TP asli fill bhaav se naape।
- **Exit (b) Ankush ka niyam:** +$0.25 net ya −$2 net (0.01 lot)। Brake-even jeet **88.9%**।
- Ek minute me SL aur TP dono chhue → SL maana (saavdhaan)। (b) ke liye doosra roop "open se jo paas" (`results-*-near.json`)।
- **Random:** usi samay, usi R doori se, sikke ki disha, 20 seed ka ausat (net me sabse bura … sabse achha)। **ULTA** = signal ki ulti disha।
- Har signal alag trade gina (ek saath khule ho sakte hain)। Max DD = band trade ke kul P/L se।
- **Jaanch:** `run.mjs --selftest` 7 PASS; `check.py` = alag Python port seedha Pine se — BTC 5,456 / 1,955 aur gold 3,567 / 1,343 signal, samay + disha + risk **sab bilkul same**।

## Nateeja (0.01 lot, $)
| | roop | exit | trade | /din | jeet % | random % | ulta % | net | random net (bura…achha) | PF | Max DD | 2025 / 2026 net | chart par jeet % |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
|BTC|HTF band|TP1|5456|7.5|46.96|47.97|48.46|−496.61|−316 (−566…−12)|0.91|592|−448 / −49|69.06|
|BTC|HTF band|TP2|5456|7.5|31.14|32.33|33.12|−500.66|−169 (−631…274)|0.93|652|−483 / −18|48.68|
|BTC|HTF band|TP3|5456|7.5|23.35|24.44|25.15|−578.46|−144 (−525…201)|0.93|701|−515 / −63|37.48|
|BTC|HTF band|+$0.25 / −$2|5456|7.5|81.03|82.26|83.30|−964.75|−814 (−909…−659)|0.53|970|−527 / −438||
|BTC|HTF 4H|TP1|1955|2.69|48.13|47.58|47.62|−114.88|−137 (−289…39)|0.94|251|−195 / +80|70.79|
|BTC|HTF 4H|TP2|1955|2.69|32.02|32.31|32.79|−144.77|−78 (−277…148)|0.94|332|−285 / +140|50.74|
|BTC|HTF 4H|TP3|1955|2.69|24.86|24.88|24.65|−78.85|−10 (−155…179)|0.97|294|−243 / +164|39.03|
|BTC|HTF 4H|+$0.25 / −$2|1955|2.69|81.28|81.96|82.86|−334.75|−305 (−355…−245)|0.54|337|−195 / −140||
|GOLD|HTF band|TP1|3567|5.08|48.67|47.91|47.01|−366.11|−744 (−1506…146)|0.97|721|−129 / −237|68.94|
|GOLD|HTF band|TP2|3567|5.08|32.63|32.27|31.65|−628.66|−726 (−1664…498)|0.96|1198|+226 / −854|47.88|
|GOLD|HTF band|TP3|3567|5.08|25.06|24.47|23.72|+137.84|−163 (−1193…1377)|1.01|929|+402 / −265|36.39|
|GOLD|HTF band|+$0.25 / −$2|3567|5.08|69.69|68.75|67.79|−1535.94|−1616 (−1742…−1497)|0.29|1537|−564 / −972||
|GOLD|HTF 4H|TP1|1343|1.91|48.40|47.48|47.58|−1.99|−349 (−1035…12)|1.00|284|−176 / +174|68.50|
|GOLD|HTF 4H|TP2|1343|1.91|34.03|32.17|31.35|+197.19|−386 (−1122…286)|1.03|403|−81 / +278|47.88|
|GOLD|HTF 4H|TP3|1343|1.91|26.06|24.52|23.60|+460.52|−85 (−685…792)|1.07|555|−41 / +502|36.71|
|GOLD|HTF 4H|+$0.25 / −$2|1343|1.91|69.99|69.46|69.40|−571.19|−587 (−647…−547)|0.29|572|−210 / −361||

"Open se jo paas" roop me (b): BTC 81.6% / 82.9% random, gold 79.6% / 78.6% random — phir bhi 88.9% se bahut neeche, sab minus।

## Matlab
1. **Chart par jeet nakli badhi dikhti hai:** close[1] se gine to TP1 ~69% jeet aur bada plus; asli entry (agli candle) aur spread ke saath **~47–49%**। Signal wali candle tak bhaav pehle hi ~0.5R signal ki taraf chal chuka hota hai (BTC median), aur uske baad thoda wapas aata hai।
2. **HTF band (default):** BTC par random aur ULTA se bhi thoda kamzor, gold par random ke barabar। Koi hunar nahi।
3. **HTF 4H:** BTC random jaisa। Gold par teeno TP random se ~1–1.5% behtar aur TP3 +$460, par **2025 teeno me minus, plus sirf 2026 se**, aur random ke sabse achhe seed (+$792) ki had me → pakka nahi (WATCH)।
4. **+$0.25 / −$2:** BTC ~81%, gold 70–80%; zaroori 88.9%; random bhi utna hi — har roop minus। Gold par spread 0.20 = target ka 80%।
5. Signal 1 aur 2 dono RSI se bante hain; asal me 2 hi baat ginta hai (bhaav abhi chala + swing toota)।

**Faisla:** SAMU FX PRIME me agent / group ke roop me lene layak nahi (5m par fayda nahi)। Gold + HTF 4H wala roop sirf dekhne layak, aage data aane par dobara jaanch। EA / app me koi badlav nahi।

## Files
`ind.mjs` (signal), `run.mjs` (backtest, `--selftest`), `show.py` (table), `dump.mjs` + `check.py` (alag Python jaanch), `results-BTC.json`, `results-GOLD.json`, `results-*-near.json`.
Chalao: `node research/confluence-niraj/run.mjs BTC <btc-m1.csv.gz> research/council-agents/data/btc-m1-recent.csv` (BTC 1m file branch `feature-pressure5m-data` par: `research/pressure-5m/data/btc-m1-2025-01_2026-12-25.csv.gz`), `node research/confluence-niraj/run.mjs GOLD data/dukascopy/XAUUSD_M1_2025.csv.gz data/dukascopy/XAUUSD_M1_2026.csv.gz`.
