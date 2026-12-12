# STATE — SAMU Backtest Lab

## Current version
**v0.9.25** (branch `feature-v0.9.25`), 11 Dec 2026 — GOLD KILLER Shield test 6: B58 BSADF explosive gate — 6 saal apne spread par +$3.7k behtar par $0.26 spread par −$1.7k bura, 101 din par asar nahi → FAIL (⭐⭐⭐ nahi)

**Gold M1 2021–2026 (Lab):** `data/dukascopy/XAUUSD_M1_<saal>.csv.gz` (Dukascopy bid + ask, UTC, 26 lakh minute). Naya chahiye to Actions → "Dukascopy XAU data" (workflow_dispatch) ya `data-dukascopy-xau` branch par push.

**OTT forward data:** `research/ott/data/XAUUSD_TD_M5.csv` (Twelve Data XAU/USD M5, UTC) — 2026-11-19 00:00 → 2026-12-04 21:55: poore din 19, 20, 23, 24, 25, 26, 27, 30 Nov + 1, 2, 3, 4 Dec (3,432 bar, 14 din); baaki 7–11 Dec (5 din) agle run (max 4 din/run). 12 Dec run: 1–4 Dec jode; in dino me bhi ~09:00–09:55 UTC bahut chhote-range (lagbhag flat) bars. 11 Dec run: 25/26/27/30 Nov me bhi ~06:45–09:55 UTC flat bars, 30 Nov (Mon) 00:00–06:10 bhi flat. Forward C1 (19 Nov 14:25 se): 58 trade, net −$30, DD $128, PF 0.92 (BUY −2 / SELL −29) → shart 0/7 ⏳ (N1 −$44, N2 +$13). ⚠ 9 Dec: TD ke 19 Nov bars Exness se match nahi (avg $12–20 farq, move-correlation ~0.05) + 23 Nov subah 12 ghante flat bars → feed pakka karna baaki (REPORT Part 3). OTT data warning bataya: 9 Dec 2026. OTT data fail: 0 (12 Dec data mila).

**Gold M1 data (Lab):** `research/gold-killer/data/XAUUSDm_M1.csv.gz` = INVESTOR-ID `data/m1` (11 Dec 2026 17:13 ko dobara check, md5 same `47b75359…`, naya data nahi; pehla bar 10 Aug 2026 20:26, aakhri bar 19 Nov 2026 14:24) · **10 Aug 2026 20:26 → 19 Nov 2026 14:24** (server time), 100,000 bar. Sirf CSV (`.json` nahi).

## EA
**AurumX Clone v1.00** — samusignal `vps-ea/AurumX Clone v1.00.mq5` (PR #236). Vantage AurumX scalper ka clone, sirf 1 din real 0.01 slippage test. Research: `research/aurumx/REPORT.md` (demo par +, slippage $0.05/side par −)

**AMC Last Candle v1.00** — samusignal repo `vps-ea/AMC Last Candle v1.00.mq5` (PR #232). Lab engine `runLastCandle` same rules: `docs/LASTCANDLE-RULES.md`. Backtest: `research/amc-last-candle/REPORT.md` — EA default 8/8 symbol minus, **live ke laayak nahi**

**Trend Pyramid Grid v1.00** (`ea/Trend Pyramid Grid v1.00.mq5`) — Trend Pyramid ka EA, $10k / 0.03 / COMBO_10, PAPER default. Rules + setup: `docs/PYRAMID-RULES.md` (EA section)

**SAMU Universal EA v1.04** — Friday stop + news filter; VPS Helper se VPS pe (samusignal `vps-ea/`), strategy JSON bhi Helper v1.06 se (`vps-files/step-basket.json` = Step Basket $10 FINAL). Setup: `docs/EA-SETUP.md`

## Version history
| Version | Date | Kya aaya |
|---|---|---|
| v0.9.25 | 11 Dec 2026 | **GOLD KILLER Shield test 6 — B58 BSADF explosive gate** (Idea Bank 17:13 run): naya `research/gold-killer/bsadf.mjs` (ln D1 close, ADF const + 1 lag, rolling 120 / min 20 din, cv95 Monte Carlo = 0.646, zone = 2 din lagaatar, disha = 20 din) + `b58.mjs` driver; `shield.mjs` me `ex` (zone me ulti / dono side nayi basket nahi), `loadDk` export, scorecard `exDays`. Exness 101 din (10 Aug → 19 Nov 2026, sirf 3 zone din): v1.13 $5,659 / DD $3,772 · B58a $5,653 / $3,772 · B58b $5,453 · placebo $5,407. **6 saal Dukascopy:** B58a kul −$27,155 vs −$30,876 (2024 −$3,228 vs −$7,080), placebo −$31,783; **$0.26 spread: −$10,160 vs −$8,448** (2026 blown +1) → **FAIL (⭐⭐⭐ nahi)**. Hard stop 16 me sirf 2 zone din me; 2025 ke 9 hard me 5 BUY (tez girawat) → khatra ghanton ki chaal, D1 bubble nahi. Report `research/gold-killer/SHIELD.md` (Test 6), raw `shield-result-b58.txt`. App code same |
| v0.9.24 | 10 Dec 2026 | **$1 CYCLE Part 2 — neeche se upar close** (Ankush 20:05): `bt.mjs` me `mode: 'bottomUp'` (sabse neeche wali SELL se upar jodte jao, jod ≥ $1 tak sab band), `revUp` (F1 = trough se $1 palat par hi), `mode: 'none'` (F3), `--bu`. **Exness 101 din: F1 727 cycle +$769 ($8.8/din, 42 din $15), floating −$218** (A: +$593 / −$746) · F2 +$558 / −$637 · F3 +$707 / −$235. **Dukascopy har saal naya F1:** +$84 / +$151 / +$39 / +$69 / +$1 / +$436, har saal end par atka cycle −$213 se −$1,709; 2025 bura −$7,735 → −$1,942. Lagataar 6 saal F1: +$127, DD −$3,992. Seekh: SELL jama hone se cycle girte-girte hi band; asli problem upar ki 1–2 atki SELL. Report Part 2 `research/one-dollar-cycle/REPORT.md`. App code same |
| v0.9.23 | 10 Dec 2026 | **$1 CYCLE backtest** (Ankush ka naya idea, 10 Dec): BUY 0.01 → +$1 cycle TP; 98 tak dekhna, phir 97/96/95… $1 gap SELL 0.01; SELLs akeli/jodi/tikdi jo bhi milkar ≥ +$1 saath band; cycle net ≥ +$1 sab band; daily TP $15 (00:00 IST); SL nahi. `research/one-dollar-cycle/bt.mjs` (+ `--selftest`, `--fresh`). **Exness 101 din: 565 cycle +$593 ($6.8/din, 29 din $15 hit), floating −$746.** Dukascopy same khidki +$204 / −$1,483. **6 saal (har saal naya):** +$106 / +$165 / +$45 / +$94 / **$0 (2025: 1 Jan ka cycle saal bhar atka, −$6,806)** / +$481, har saal end par atka cycle minus. Lagataar 6 saal: 147 cycle +$147, DD −$3,990. Jodi rule $1 gap = $1 TP ki wajah se lagbhag kabhi nahi lagta (2 baar). → **FAIL**, agla: cycle SL / max SELL rule Ankush decide kare. Report `research/one-dollar-cycle/REPORT.md`. App code same |
| v0.9.22 | 10 Dec 2026 | **GOLD KILLER Shield test 5 — B55 swing-gated deep bounce** (Idea Bank 17:13 run): `shield.mjs` me `swings()` (M15 fractal n-n, pakka hone ke baad, lookahead nahi), `sw` (deep bounce order sirf basket shuru ke baad ke pakke swing par, price swing se 0.3 ATR se zyada paar nahi), `swingStudy()` base rate + placebo, `--b55` / `--dk --b55`, scorecard me `deepBounce`. Exness 101 din (10 Aug → 19 Nov 2026): v1.13 net $5,659 / DD $3,772 · B55a net $5,106 / DD $3,274 (net −9.8%) · B55b $5,298 / $3,110 · placebo $5,649 / $3,772. **6 saal Dukascopy:** B55a kul −$43,794 vs v1.13 −$30,876 ($0.26: −$28,118 vs −$8,448), hard 19 → 22 → **FAIL (⭐⭐⭐ nahi)**. Swing base rate: pakka swing par +1 ATR palat ~54–59% vs aam bar ~51–59% (edge ~1–3 point). Control note: deep lot 0.10 = 6 saal −$19,171 (hard 14) par 101 din net −12%. Report `research/gold-killer/SHIELD.md` (Test 5), raw `shield-result-b55.txt` + `shield-result-dk-b55.txt`. App code same |
| v0.9.21 | 9 Dec 2026 | **GOLD KILLER Shield test 4 — B53 soft martingale** (Idea Bank 17:13 run): `shield.mjs` me `lin` (lot har level +4/9 × 0.01, Cheevirot 2026) + scorecard me balance DD, equity ÷ balance DD, basket umar P95 + `--dk --b53`. Exness 101 din (10 Aug → 19 Nov 2026): v1.13 net $5,659 / DD $3,772 · B53a net $5,720 / DD $3,516 (WF dono hisse pass) · B53b = same (max L8) · B53c $5,289 / $3,502. DD dichotomy: balance DD $19 vs equity DD $3,772 (~200×). **6 saal Dukascopy:** B53a kul −$34,439 vs v1.13 −$30,876 ($0.26 spread: −$19,530 vs −$8,448), 3 saal behtar / 3 bura → **FAIL (⭐⭐⭐ nahi)**. Seekh: sabse bura loss deep bounce + $4k hard se, seedhi ke aakar se nahi. Report `research/gold-killer/SHIELD.md` (Test 4), raw `shield-result.txt` + `shield-result-dk-b53.txt`. App code same |
| v0.9.20 | 6 Dec 2026 | **GOLD KILLER Shield test 3 — B38 gol number cascade freeze** (Idea Bank 17:13 run): `shield.mjs` me `rf` ($x00/$x50 M1 close 0.5 ATR(M15) paar → ulti side 90 min naya order nahi) + placebo ($x13 / $x37) + `crossStudy` + **`--dk` mode (Dukascopy 2021–2026 saal-dar-saal)**. Exness 101 din: v1.13 net $5,659 / DD $3,772 · B38 net $5,318 / DD $3,772 → **FAIL** (placebo ka asar bhi utna hi bada = raaste ki kismat). **6 saal (Dukascopy, $10k har saal):** v1.13 net 2021 −$3,985 · 2022 +$1,039 · 2023 −$9,419 · 2024 −$7,080 · 2025 −$22,331 · 2026 +$10,900 (hard 19, blown 3); spread $0.26 par bhi 4/6 saal minus. Milaan: same Aug–Nov khidki Dukascopy $5,880 vs Exness $5,659. Report: `research/gold-killer/SHIELD.md`, raw `shield-result.txt` + `shield-result-dk.txt`. App code same |
| v0.9.19 | 5 Dec 2026 | **Gold TREND_PULLBACK 6 saal** (owner: "pehle perfect backtest"): `data/dukascopy/` Dukascopy XAUUSD M1 bid+ask 2021-01-03 → 2026-12-04 (`.github/workflows/dukascopy-xau.yml`, `dk-merge.mjs`, sirf chhutti ke din khaali). `research/auto-lab-fx/engine.mjs` = ek hi niyam (bt.mjs + gold.mjs; gap me minute open par SL/TP, time-exit open par, gap ke baad pehla bar nahi). Exness milaan (Aug–Nov 2026): Exness +$231 / Dukascopy +$194, 77% same entry. **Nateeja:** 6,879 trade −$2,969 (PF 0.87), har saal minus, 24 me 3 quarter plus; fixed $0.24 par bhi −$1,061 (5/6 saal minus); random trend entry se behtar nahi (p 0.75); 144 parameter combo me 0 plus. `GOLD-REPORT.md`. v0.9.18 leaderboard number naye engine se dobara (OOS −$14). **Faisla: EA nahi** |
| v0.9.18 | 5 Dec 2026 | **SAMU AUTO LAB FX backtest** (`research/auto-lab-fx/` bt.mjs + REPORT.md): Instagram "Market Lab" reel ka forex version — 5 strategy (TREND_PULLBACK, BREAKOUT_20, RSI_TREND, SWEEP_REVERSAL, EMA_CROSS) × 8 symbol, M15, SL 1.5 ATR / TP 2 ATR, Exness M1 13 Aug–19 Nov. Leaderboard IS (→19 Oct) par chuna, OOS (20 Oct→19 Nov) par test: chune 2 (USDJPY SWEEP, AUDUSD EMA_CROSS) OOS minus; sab 40 combo minus. (Number v0.9.19 ke engine se `REPORT.md` me update hue.) |
| v0.9.0 | 20 Nov 2026 | **AMC Last Candle engine** (`runLastCandle`, schema `samu-strategy/5`): naye candle (M1…D1) ke open pe pichhli candle GREEN = BUY / RED = SELL / doji skip, har trade alag TP $, ek side ki `avg_after` single atki + naya trade = AVG group (common TP = avg price + $), max trades / side, daily % of balance (target pe close-all), spread, Friday 22:00 IST – Monday 03:30 IST stop, `pnl: base_usd` (USDJPY…). `strategies/amc-last-candle.json` (EA defaults, presets A / NOAVG / AVG5 / TP2, $10k). Strategy screen pe **AMC Last Candle** button + form, Run/Report pe Exits + AVG card. `docs/LASTCANDLE-RULES.md`, `tests/lastcandle.test.js` (23). **Backtest** (Exness M1, 14 Aug – 19 Nov, 8 symbol): EA default sab minus — EURUSD −$959, GBPUSD −$572, AUDUSD −$592, NZDUSD −$718, USDJPY −$459, USDCHF −$677, USDCAD −$478, XAUUSD −$6,084 (−61%). Forex pe 40 trades atak ke ~65% samay EA ruka rehta hai; daily target 85 din me 0–2 baar. Sabse kam bura NOAVG (USDJPY +$147). Report: `research/amc-last-candle/REPORT.md` |
| EA TPG v1.00 | 19 Nov 2026 | **Trend Pyramid Grid v1.00.mq5**: Lab `runPyramid` ke same rules + order (daily target → loss → TP → max loss → recover → SL/trail → add → grid; new bar: Friday → flip → nayi basket turant). Inputs default = `trend-pyramid-10k.json` COMBO_10. PAPER default, restart-safe, broker SL (live), own P/L $10k, margin guard, magic 770400 (`TPG#`), news filter (USD High), trade/paper CSV, full-screen Gold Luxe dashboard. `tests/pyramid-ea.test.js` (30): inputs = JSON, rule order. Compile abhi VPS pe check karna hai (yahan MetaEditor nahi) |
| v0.8.1 | 19 Nov 2026 | **Trend Pyramid $10k (0.03)**: Ankush ka account $10,000, lot **0.03** (Ankush ka faisla). `strategies/trend-pyramid-10k.json` = 0.01 file ka ×3 (TP $45, recover $9, max loss −$60, daily +$90 / −$120), default COMBO_10, balance $10k. Strategy screen pe **Trend Pyramid $10k (0.03)** button. Test: 10k net = 3 × base (31 tests). `bt.js` mein `STRAT` env |
| v0.8.0 | 19 Nov 2026 | **Trend Pyramid engine** (`runPyramid`, schema `samu-strategy/4`): H1 EMA 50/200 trend ki side **turant entry** (koi wait nahi, basket band hote hi agle M1 bar pe nayi), profit side har step pe add (max 5), har add ke baad SL = last add − trail gap, pure mode pehla SL ATR(M15)×1.5, combo mode loss grid (ATR×1, max 2, recover +$3, max loss −$20), basket TP $15, daily +$30 / −$40 ($), trend flip close + reverse, Friday 20:45 close. `strategies/trend-pyramid.json` (7 presets: PURE_2/3/10, COMBO_2/3/8/10, default COMBO_10, balance $1000), Strategy screen pe **Trend Pyramid** button + form (preset ke step/trail/grid/TP), Run/Report pe Exits + adds card, HTML report. `docs/PYRAMID-RULES.md`, `tests/pyramid.test.js` (29), `research/trend-pyramid/` (bt.js + REPORT.md) |
| v0.7.0 | 19 Nov 2026 | **Liquidity Sweep engine** (`runSweep`, schema `samu-strategy/3`): Sumedh Kumar ke QUANT PILOT repo (github.com/sumedhkumar/sumedhkumarQP) ki strategy ka JS port — levels (PDH/PDL, Asia, 4H swing, EQH/EQL), sweep + displacement, rule-based confidence, Guardian (1% risk, max 2, DD 4%, London/NY, cooldown), BE 1R / TP1 50% / trailing / TP2. Presets: **REAL** (M1 fill + CSV spread), **QP** (unka apna backtester, trade-by-trade match), REAL_ALLDAY, REAL_CONF6. `strategies/liquidity-sweep-qp.json` (`default_balance` 10000 → button se load pe RUN balance $10k), Strategy screen pe **Liquidity Sweep (QUANT PILOT)** button + form, Run/Report pe Guardian + exits card, HTML report mein sweep trades (level, confidence). CSV loader ab **tick volume** bhi rakhta hai (`ds.v`, IndexedDB mein bhi). `docs/SWEEP-RULES.md`, `tests/sweep.test.js` (25). Header version fix (v0.6.4 dikh raha tha) |
| v0.9.17 | 5 Dec 2026 | `collect.mjs --skip YYYY-MM-DD` → `research/ott/data/skip-days.txt` (Twelve Data me chhutti / adhoora din dobara na maange). App code same |
| v0.9.16 | 5 Dec 2026 | **OTT forward data log** (owner: "data collect karte rehna, report me save, achha lage to batana"): `collect.mjs` (Twelve Data XAU/USD M5 → `data/XAUUSD_TD_M5.csv`, dedupe, weekend hatao, `--missing` = 19 Nov se chhoote din) + `forward.mjs` (19 Nov ke baad ka data, Exness M1 sirf warmup, spread 250, pehle se tay C1/C2/C3 + padosi N1/N2 + poora grid; REPORT Part 3 block `FWD:START…END` apne aap update; FINAL shart: ≥20 din, C1 ≥60 trade, net>0, PF≥1.2, DD≤net, dono side theek, padosi minus nahi). TD time = UTC = Exness server (19 Nov bars se milaya). M5-model check: C1 Exness par +$432 (M1 +$435). Scheduled task roz 07:47 IST (Tue–Sat). App code same |
| v0.9.15 | 5 Dec 2026 | **OTT 7 + filters** (owner: "filter wala agla test"): `research/ott/filter.mjs` — gold M5/M15 × pct 0.4/0.6/1 × trend (H1/H4 EMA50/200) × ADX 20/25 × SL ATR×1.5/×2 × TP 2R × session 12:30–22:30 IST = 540 combo, M1 par SL/TP, IS 60% / OOS 40%. Best: **M5·0.4·SL ATR×2·TP 2R** +$435, DD $124 (bina filter $431), 4/4 mahine plus — par paas ki settings minus (M15 sab −), **forex 7/7 minus**, IS-plus me se OOS plus sirf 51%. H4 trend = sirf SELL (BUY 0). Faisla: filter se DD ghatta hai, edge nahi → EA nahi; chahe to M5·0.4·SL2·TP2R sirf PAPER. App code same |
| v0.9.14 | 5 Dec 2026 | **OTT period 7 backtest** (owner: "OTT period 7 karke backtest"): `research/ott/bt.mjs` — TradingView OTT (VAR MAvg, cross OTT[2]), stop-and-reverse, 0.01, $10k, CSV spread; gold + 7 forex, M5/M15/M30/H1 × pct 0.2/0.4/0.6/1/1.4 (160 combo), WF 60/40. Gold best: M5·0.4 +$424 (DD $431, PF 1.17), M15·0.6 +$402 (DD $466). **20/20 gold combo me BUY side minus, sirf SELL plus** — gold −$680 gira (SELL & hold +$682 > OTT). October har combo minus. Forex chhota/mixed, USDJPY sab minus. Faisla: akela live ke laayak nahi; agla test trend/ADX filter + SL. Report: `research/ott/REPORT.md`. App code same |
| v0.9.13 | 5 Dec 2026 | **GOLD KILLER Shield test 2 — B37 basket stop** (Idea Bank 17:13 run): `shield.mjs` me `bstop` (side floating ≤ −k × balance → poori side band) + measuring run ($1M). Data INVESTOR-ID se dobara liya — same file (10 Aug → 19 Nov). $10k, 101 din: v1.13 net $5,659 / DD $3,772 (34.2%) · stop 4% net **−$2,213** / DD $2,706 · 3% net −$702 / DD $1,570 · 5% net −$1,378 / DD $2,158 — teeno WF me bhi minus (sirf 3% WF-1 +$309) → **FAIL** (GK ka profit gehri basket ke wapas aane se). Measuring run: sabse buri basket floating −$3,803 → ≤35% DD ke liye ~$10.9k capital. Report: `research/gold-killer/SHIELD.md`. App code same |
| v0.9.12 | 4 Dec 2026 | **GOLD KILLER Shield — pehla asli test** (Idea Bank; owner ne INVESTOR-ID data ki ijazat di): `research/gold-killer/data/XAUUSDm_M1.csv.gz` (INVESTOR-ID `data/m1` ki copy, sirf price) + `shield.mjs` ab default isi file se. 101 din, $10k: v1.13 net $5,659 / DD $3,772 (34.2%) · B22a net $5,266 / DD $3,567 (32.4%), WF-2 DD $691 par net −6.7% → ⭐⭐⭐ nahi · B22b net $4,659 / DD $2,552, max L22 (deep OFF baseline $7,071 se −34%) → fail · deep OFF akele: net $7,071 / DD $3,397, par max L19 aur WF-2 DD 33.8%. B24 MAE: TP-wali basket P95 L8, P05 −$391. Report: `research/gold-killer/SHIELD.md`. App code same |
| v0.9.11 | 4 Dec 2026 | **research/pattern-14** (owner: "PATTERN page ka score nakli nahi, asli data par"): SAMUSIGNAL-AI `src/patternrules.js` ke 14 pattern, har band candle par `analyzeAll()` (250 khidki), order MARKET / LIMIT / STOP wahi Entry / SL / TP, Exness M1 (30 symbol, 101 din), spread ke saath, 5m / 15m / 1H. Kul **edge nahi** (gold 15m ≈ 0R, forex 5m bada minus). Pass shart (30+ fit trade, R ≥ 0.10, pehle 60% / baad 40% dono R ≥ 0.05): **36 / 1228 combo** — XAUUSD: 5m fib, 15m channel, 1H supply/demand. `pattern-stats.json` → SAMUSIGNAL-AI `data/pattern-stats.json` (PATTERN v1.2.0 FINAL sirf in se). Report: `research/pattern-14/REPORT.md`. App code same |
| v0.9.10 | 4 Dec 2026 | **research/gold-killer/shield.mjs** (Idea Bank, EA-STORAGE `7-IDEA-BANK`): GOLD KILLER **v1.13** tester niyam (auto START 09:00/22:30 IST, 60 min, 2 TP, SAFE EXIT $8/5m · $12/15m · L6, kul $5 close, deep L8) + B22 Alpha Engine (`ae`), B24 MAE table, B26 Ulcer / Martin, walk-forward 60/40. **Test nahi chala**: `XAUUSDm_M1.csv.gz` is repo me nahi (INVESTOR-ID me hai, scheduled task ko access nahi). Sirf `--selftest` (synthetic, score ke liye nahi). App code same (APP_VERSION v0.9.0) |
| v0.9.9 | 25 Nov 2026 | **research/gold-killer/history.mjs**: har din har 30-min IST slot par START (60 min, 2 TP, $1 close, deep) ka nateeja + agle 60 min ka move, regime (calm/normal/fast) ke saath → SAMU-GOLD-KILLER-COMMAND `data/history.json` (3245 START, 101 din) |
| v0.9.8 | 25 Nov 2026 | **GOLD KILLER owner idea**: manual START (ek baar calm check) + max 2 TP + session khatam par profit close → akele khatam 0/6/1 (bachav nahi). Lagatar 30m<$5 check + 2 TP + profit close + deep bounce → +$2.7k/+$3.6k/+$3.3k, khatam 0, DD 15–35 % (sabse safe). EA me abhi nahi |
| v0.9.7 | 25 Nov 2026 | **GOLD KILLER care rules**: nayi basket tabhi jab pichhle 30 min ka range < $5 → 3 path +$9.7k / +$18.2k / +$12.0k, khatam 0, DD 36–62 %, baskets 626 → 136. Session-bahar level cap kaam ka nahi. $7+ range par ek path khatam. EA me abhi nahi |
| v0.9.6 | 25 Nov 2026 | **GOLD KILLER deep-basket bounce** (`deep` option): basket L8 par GK levels band, BUY/SELL STOP $2 door se 0.2 lot bounce trade (max 2), kul +$15 par band, −$4k hard. 3 path: +$5.1k / +$2.4k / +$10.7k, account khatam 0 (v1.04: −$18k, 2 baar khatam). DD 46–90 %, hard 5–7 baar. 48 me se chuna (overfit risk). EA me abhi nahi |
| v0.9.5 | 25 Nov 2026 | **GOLD KILLER Strategy 2** (owner idea: $1k DD par band, phir recovery): sim.mjs `rec` option. Move ke saath recovery: har path minus. Bounce (ulti) recovery: +$1.3k…+$7.8k par stop ke nuksan ($35k–77k) ka 5–15 %. Kul minus. Faisla baaki |
| v0.9.4 | 25 Nov 2026 | **SAMU GOLD KILLER v1.04 backtest** (`research/gold-killer/`): M1 sim (Exness 101 din). v1.04 abhi: 2 din (11 Aug, 4 Nov) account khatam. DD reducer variants (gap ×1.15, lot cap 0.10, mult 1.2, max L12, tez-move pause, DD reducer, equity stop, combo): bina stop wale kisi path par khatam; equity stop wale kamai ~0 ya minus. M1 path-sensitive → tick data chahiye. Owner ka faisla baaki (abhi FINAL nahi) |
| v0.9.3 | 25 Nov 2026 | **AurumX duplicate idea** (owner): BUY + SELL STOP dono virtual, asli sirf jo side pichhli K trades me plus. `runDuplicate` in clone.mjs. Vantage spread: sirf-BUY +$277, sirf-SELL +$280 (disha ka edge nahi). Exness kharche par duplicate K=3…20: −$313…−$184 (kam trades = kam nuksan), win ~30 %. Sab minus |
| v0.9.2 | 25 Nov 2026 | **AurumX trend test** (`research/aurumx/REPORT.md` naya section): Exness demo par Clone ke 10 SELL loss ke baad — EMA100/50/20 M1, EMA21/50 M5, EMA21 M15, 2-loss flip: Vantage spread par sab ~+$250, Exness jaise spread ($0.25) + slip $0.05 par sab ~−$750…−$810. Disha nahi, spread asli wajah. clone.mjs: `xSpread`, `flipAfter`, `flipMin` |
| v0.9.1 | 25 Nov 2026 | **AurumX Clone v1.00** EA (samusignal `vps-ea/`): `research/aurumx` clone ke niyam (bina `fast` rule) — 1 din real account 0.01 par slippage naapne ke liye. Suraksha: din loss $3, max 40 trade, spread $0.20. Log `AurumX_Clone_<acc>.csv` (Watcher JournalFiles). Real data aane par yahin `research/aurumx` me milaan. |
| v0.6.8 | 25 Nov 2026 | **AurumX tick clone** (`research/aurumx/`): Vantage demo 26209579 ka AurumX scalper (STOP $0.50 trailing entry, SL $0.50, trail ~$0.40, side = M1 EMA100). Ticks: Watcher v1.11. Asli 749 trade +$130 (10.8 h); clone 24 h +$129 bina slippage, **slippage $0.05/side par −$77, $0.10 par −$277**. Asli trades par $0.10/side → −$20. Real par chalane layak nahi. `research/aurumx/REPORT.md` |
| v0.6.7 | 19 Nov 2026 | **QUAD cancel** (gold + US30 dono par loss). **SAMU AI PRO research** (`research/samu-ai-pro/`): SAMUSIGNAL AI engine ka 28 forex pair backtest (Exness M1, 13 Aug–19 Nov). AI AUTO niyam engine-only: 861 trade, 77.6 % win, −$122.5 (0.01 lot) — break-even 85.7 %. Har TP/SL variant minus. Live AI AUTO 72/74 (97 %) lekin sirf 12–19 Nov (usi hafte engine-only 84.6 %). Report: `research/samu-ai-pro/REPORT.md` |
| v0.6.6 | 19 Nov 2026 | **SAMU Universal EA v1.04**: `filters.friday_stop` (Friday time IST ke baad + weekend nayi basket nahi) + `filters.news` (MT5 calendar High news ± min, sirf live/paper). Banner + info line. `step-basket.json` mein `friday_stop` (off) + EA built-in same. Docs EA-SETUP v1.04. VPS: samusignal `vps-ea/` + Helper v1.06 `vps-files/step-basket.json` (= FINAL) |
| v0.6.5 | 19 Nov 2026 | **Step Basket $10 FINAL** (`strategies/step-basket-10-final.json`): lot table, basket SL 5% ($500), daily target 1% / loss 5%, Friday 14:00 IST (`filters.friday_stop`), news on (backtest mein nahi). Test: 1 mahine +$1,122 · 101 din +$1,138, DD 6.8%. SL $2000 test (20%) alag se: 101 din +$1,243, DD 8.6% — FINAL mein nahi. Lot table abhi owner ka confirm pending |
| v0.6.4 | 19 Nov 2026 | **Step Basket $10** (`strategies/step-basket-10.json` lot table, `step-basket-10-fixed.json` 0.01): pehla trade Supertrend, koi TP nahi, $5 step (neeche SELL / upar BUY), basket +$10, basket SL 5%, daily target 1%, max 20 trades. Step Basket engine mein **Friday stop** (`filters.friday_stop`, IST) + test + form fields. Buttons **Step $10 (lot table)** / **Step $10 (0.01)**. Fix: nayi strategy load hone par RUN ka preset us strategy ka apna (pehle pichhli strategy ka B reh jaata tha) |
| v0.6.3 | 19 Nov 2026 | `strategies/quad-basket-set-c.json` + **QUAD Set C** button. Settings Ankush ne Sheet "QUAD Set B — Settings + aapke badlav" (claude.ai artifact) ke peele column mein bhari |
| v0.6.2 | 19 Nov 2026 | **GRID lock** (`modules.grid.lock_close`, default on): dono side max level bhar jaayein to GRID close (`LOCK`) — pehle hedge mein phans kar mahino atka rehta tha (Set B ka pehla +5% isi bug ki wajah se nakli tha). Naya **`strategies/quad-basket-set-b.json`** + Strategy screen pe **QUAD Set B** button. Form mein "Lock pe close". 2 naye tests |
| v0.6.1 | 19 Nov 2026 | DATA screen pe **⬇ GitHub se Data**: INVESTOR-ID repo ke `data/m1/<SYMBOL>_M1.json` + `.csv.gz` (raw.githubusercontent, gzip → DecompressionStream) → wahi CSV loader; server GMT offset meta se apne aap. Data INVESTOR-ID v1.13 ka **Scan → 📥 M1 Data lao** banata hai (GitHub Actions + MT5 investor login). Symbol yaad rehta hai |
| v0.6.0 | 19 Nov 2026 | **QUAD Basket** (`strategies/quad-basket.json`, schema `samu-strategy/2` portfolio): 4 EA — GRID (BUY+SELL, $3 levels), MARTI (H1 EMA trend + M5 Bollinger, 0.01→0.04), PYRAMID (M15 EMA trend + M5 EMA20, profit pe add, SL breakeven), BREAKOUT (H1 high/low stop orders 13:30–23:30 IST). Common exit: cycle ka band + khula P/L = +$10. DD: EA-wise caps, cycle SL $150, freeze −1%, hard stop −2%, peak −4%, max 20 trades, ATR/Friday filters. Presets = EA on/off (ALL, NO_GRID…). Run/Report pe **EA-wise P/L** table + Trades/din; Trades CSV mein `ea` column; Compare mein Trades/din. Strategy screen: **QUAD Basket (4 EA)** button + QUAD form. Rules: `docs/QUAD-RULES.md`. Tests: `tests/quad.test.js` (25) |
| EA v1.03 | 19 Nov 2026 | **PAPER mode (default)**: `InpLiveTrading = false` → virtual positions (bid/ask se P/L, OrderCalcProfit), broker ko koi order nahi; restart-safe (GV); paper trades CSV `SAMU_UEA_paper_*.csv`; dashboard PAPER P/L + banner; purani asli trade (same magic) ho to warning. Tester mein hamesha normal orders. Ankush: is account pe sirf testing, koi asli trade nahi chahiye |
| EA v1.02 | 19 Nov 2026 | Dashboard theek: v1.01 laptop (150% DPI, chhoti height) pe bahut chhota + overlap tha. Ab DPI factor (dpi/96) + min scale 0.8 + compact layout (info / table jagah na ho to chhupte hain), panels / bars dikhte rang. Bada number = **EA P/L** (sirf is EA: band trades since + khuli basket), $1000 / account equity hataye (Ankush: doosre EA ka +/- bhi dikh raha tha). Base > account equity ho to warning (trade nahi rokta). Buttons upar daayein |
| EA v1.01 | 19 Nov 2026 | Purane account pe safe: **Own P/L mode** (InpOwnMode, InpAllocBalance $1000, InpAllocFrom) — daily % + basket SL sirf is EA ke trades se; **margin guard** (InpMinMarginLevel 300%); **magic clash check** (khuli + 30 din history); dashboard pe EA equity, account equity, margin level. Ankush: VPS pe nayi account ki jagah nahi → purane $1000 account pe lagayenge |
| EA v1.00 | 19 Nov 2026 | `ea/SAMU Universal EA v1.00.mq5`: JSON parser (MQL5\Files), same engine rules, Supertrend (SMA/RMA, closed bar), grid + lot table, presets TP/SL/trailing, TP1 (broker + virtual), daily target/loss 07:00 IST, spread/time filters, built-in strategy fallback (JSON file na ho to), restart-safe state (Global Variables), trade log CSV (app ke Trades CSV jaisa), Gold Luxe dashboard (DPI scale, PAUSE / CLOSE ALL, CONFIG ERROR banner). `tests/ea-config.test.js`, `docs/EA-SETUP.md` |
| v0.5.1 | 19 Nov 2026 | Header mein ⟳ Refresh button: app cache saaf + latest version + reload (data safe). Refresh ke baad toast ("Update ho gaya: purana → naya"). Offline pe refresh nahi. Service worker ab browser HTTP cache bypass karta hai (`no-cache`) |
| v0.5.0 | 19 Nov 2026 | Strategy form editor (30 fields, 8 groups): general, Supertrend, pehla trade TP, grid, lot table (row add/delete + auto-fill N/start/badhat), basket preset (TP/SL/trailing on-off, naya preset copy, preset hatao), daily, costs & filters. Har change turant apply + validate + save; Run screen ke presets bhi update |
| v0.4.0 | 19 Nov 2026 | Compare screen: saved runs list (max 24, duplicate check, select/remove), equity overlay (% return), side-by-side 23 metrics (best green / worst red), mahine-wise P/L per run, warnings (alag range/balance/strategy), Compare HTML export. Report pe "+ Compare", Matrix pe "Sab Compare mein daalo" (Worst-case rows auto-select). Engine `snapshot()` + 3 tests |
| v0.3.0 | 19 Nov 2026 | Report screen: 18 stats (PF, win rate, expectancy, recovery, avg/largest win-loss, streaks, worst floating, green/red days, best/worst day), equity + drawdown % chart, mahine-wise P/L (+total), din-wise P/L (7 AM IST, month filter, TARGET/LOSS stop), baskets/trades list (50/page). Export: HTML report (self-contained, strategy JSON included), trades CSV, daily CSV. Matrix row tap → uska report. Last run reload ke baad bhi bacha rehta hai. Engine `report()` + 5 tests |
| v0.2.0 | 19 Nov 2026 | Engine: M1 OHLC simulation, intrabar path Auto/O→L→H→C/O→H→L→C/Worst-case, CSV ya fixed spread, Supertrend (SMA/RMA ATR, closed bar), Step Basket A/B/C, daily target/loss, 07:00 IST reset. RUN screen (summary, equity, close reasons, last 30 baskets) + A/B/C × path matrix. `docs/ENGINE-RULES.md` |
| v0.1.0 | 19 Nov 2026 | PWA shell (Gold Luxe theme), MT5 M1 CSV loader (UTF-16/UTF-8, tab/comma/semicolon, header ya bina header), Data screen (stats, mahine-wise coverage, gaps, spread, chart), Strategy screen (JSON load/upload/edit/download, validation, A/B/C preset switch), offline service worker, `strategies/step-basket.json` |

## Files
| File | Kaam |
|---|---|
| `index.html` | Poora app (single file) |
| `manifest.json` | PWA install info |
| `sw.js` | Offline cache (network-first, cache fallback) |
| `strategies/step-basket.json` | Step Basket strategy (schema `samu-strategy/1`) |
| `strategies/quad-basket.json` | QUAD Basket 4-EA portfolio (schema `samu-strategy/2`) |
| `docs/QUAD-RULES.md` | QUAD engine ke exact rules (4 EA + TESTER EA parity) |
| `strategies/liquidity-sweep-qp.json` | Liquidity Sweep (QUANT PILOT) strategy (schema `samu-strategy/3`) |
| `docs/SWEEP-RULES.md` | Liquidity Sweep engine ke exact rules + QP/REAL modes |
| `strategies/trend-pyramid.json` | Trend Pyramid strategy (schema `samu-strategy/4`), $1000 / 0.01 |
| `strategies/trend-pyramid-10k.json` | Trend Pyramid, $10,000 / 0.03 (Ankush ka live setup) |
| `docs/PYRAMID-RULES.md` | Trend Pyramid engine ke exact rules |
| `strategies/amc-last-candle.json` | AMC Last Candle (schema `samu-strategy/5`), EA defaults, $10k |
| `docs/LASTCANDLE-RULES.md` | AMC Last Candle engine rules (= EA) |
| `tests/lastcandle.test.js` | AMC Last Candle tests (`node tests/lastcandle.test.js`) |
| `research/ott/` | OTT backtest (bt.mjs, filter.mjs, results.json, filter-results.json, REPORT.md) + forward log (collect.mjs, forward.mjs, forward-results.json, data/XAUUSD_TD_M5.csv) |
| `research/one-dollar-cycle/` | $1 CYCLE backtest (bt.mjs `--fresh` / `--bu` / `--selftest`, results.json, fresh-results.json, bu-results.json, REPORT.md Part 1 + 2) |
| `research/amc-last-candle/` | Backtest script (bt.js), results.json, REPORT.md |
| `tests/pyramid.test.js` | Trend Pyramid tests (`node tests/pyramid.test.js`) |
| `research/trend-pyramid/` | Trend Pyramid backtest script + REPORT.md |
| `tests/sweep.test.js` | Sweep engine tests (`node tests/sweep.test.js`) |
| `tests/quad.test.js` | QUAD engine tests (`node tests/quad.test.js`) |
| `CLAUDE.md` | Kaam ke rules (agle sessions ke liye) |
| `docs/ENGINE-RULES.md` | Engine ke exact rules (EA parity ke liye) |
| `ea/SAMU Universal EA v1.04.mq5` | Universal EA |
| `ea/Trend Pyramid Grid v1.00.mq5` | Trend Pyramid EA ($10k / 0.03 / COMBO_10) |
| `tests/pyramid-ea.test.js` | Trend Pyramid EA inputs = Lab JSON + rule order |
| `docs/EA-SETUP.md` | EA VPS setup, tester, log |
| `tests/ea-config.test.js` | EA ke JSON keys = strategy file (`node tests/ea-config.test.js`) |
| `tests/engine.test.js` | Engine rule tests (`node tests/engine.test.js`, 24 tests) |
| `icons/icon-192.png`, `icons/icon-512.png` | App icons |

## Working rules
- 5-step loop: Discuss → Plan → Build → Verify → GitHub push
- Har build naye branch `feature-vX.Y.Z` pe; main pe kabhi direct push nahi
- **(19 Nov 2026 se) Jo version build + test pass ho jaaye, use bina confirmation PR bana ke main mein merge karna.** Test fail ho ya koi decision baaki ho to merge nahi, pehle Ankush ko batana
- Har push ke saath STATE.md update; files chat mein bhi bhejna
- Jawab Hinglish, mobile ke liye chhote, end mein date + time (IST)
- **App standard (19 Nov 2026 se, har nayi app ke liye):** header mein shuru se hi **⟳ Refresh button** (cache saaf + latest version + reload, data safe) aur **version number** dikhna chahiye
- EA standard: full-screen Gold Luxe dashboard, EA file naam = poora naam + version

## Settings / conventions
- Broker: Exness, symbol XAUUSDm, server GMT+0, point 0.001, contract 100 (0.01 lot pe $1 move = $1)
- IST = server + 5:30. Trading day = 07:00 IST se agle 07:00 IST tak
- Bar times app mein **server time** mein store hote hain (MT5 jaisa)
- Data browser ke IndexedDB mein save rehta hai (reload pe dobara upload nahi)
- Gold daily break (~1h, 20:00–23:59 UTC ke beech shuru) aur weekend gaps "missing" mein count nahi hote

## Decisions (Step Basket)
1. Supertrend (M15, ATR 10, ×3.0, closed bar) sirf **pehle trade** ki direction decide karta hai
2. Pehla trade TP $5 price; doosra trade khulte hi TP hat jaata hai
3. Grid $5: sabse neeche entry se $5 neeche SELL, sabse upar entry se $5 upar BUY
4. Lot table: 1–3 = 0.01, 4–6 = 0.02, 7–9 = 0.03, 10–12 = 0.04; max 12, uske baad sirf TP/SL ka wait
5. Basket presets (on/off pieces):
   - **A**: TP +$10, SL nahi, trailing nahi
   - **B**: SL 1% (basket start ka balance), trailing +$10 start / $5 drop
   - **C**: TP +$10 + SL 1%
   - Final choice data se: teeno ko Worst-case path pe compare karenge
6. Daily target 1% / loss 5% (day-start equity). Hit → sab close, us din band, 07:00 IST reset
7. Reset ke waqt khuli basket chalti rahegi (`open_basket_at_reset: keep`)
8. Swap/commission = 0 (Phase 1)
9. (v0.2.0) Jab tak sirf pehla trade hai aur uska TP laga hai, usi side ka grid trade nahi khulta. Warna spread ki wajah se +$5 pe TP se pehle naya BUY khul jaata aur TP kabhi hit nahi hota
10. (v0.2.0) Nayi basket sirf naye M1 bar ke open pe khulti hai (EA bhi yahi karega)
11. (v0.2.0) Supertrend ATR = SMA (MT5 iATR) default; `rma` option. (19 Nov: Ankush ne default = SMA confirm kiya)
15. (EA v1.03) Default PAPER mode — live chart pe sirf virtual trades; asli trade sirf InpLiveTrading = true se (Ankush ka faisla: backtest / testing account pe koi asli trade nahi)
14. (EA v1.00) EA strategy JSON `MQL5\Files\step-basket.json` se padhta hai (Common folder optional). Config galat ho to live chart pe CONFIG ERROR banner, tester mein init fail
12. (v0.2.0) Max DD = floating equity (bar ke low tak) pe, closed-equity peak se
13. (v0.3.0) Din ka P/L = agle din ki start equity − is din ki start equity (floating shamil), isliye saare din jod ke = net. Mahina = trading day (IST, 7 AM) ka mahina

## Decisions (QUAD Basket, 19 Nov 2026)
1. 4 alag EA, ek common exit: cycle ka **band + khula** P/L = +$10 → chaaro ke saare trades close (Ankush: closed trades bhi gine jaayein)
2. Symbol XAUUSDm, account $10,000. DD control sabse pehli priority, trades din bhar aate rahein (target 30+/din)
3. EA set Claude ne final kiya: GRID + trend-filtered MARTI + PYRAMID (anti-martingale) + H1 BREAKOUT — har market mein kam se kam 2 EA profit mein
4. Cycle SL $150 jodha (v0.6.0): bina iske SL/CAP ka loss cycle mein jamta rehta tha aur cycle din bhar khinchta tha
5. Build ka kram: pehle Lab mein backtest; achha result aaye tabhi 4 live EA + QUAD TESTER EA (PAPER mode default)
6. Synthetic random data pe QUAD loss deta hai (spread ka kharcha) — asli faisla sirf asli XAUUSDm M1 data se

## Step Basket $10 (19 Nov 2026, Ankush ka naya rule)
- Rules: pehla trade (Supertrend M15 direction), $5 neeche → SELL, aur neeche → SELL…; upar wale se $5 upar → BUY. Koi alag TP nahi, sirf basket +$10. Daily target 1% ($10k), basket SL 5%, Friday 14:00 IST ke baad nayi basket nahi, news time avoid (backtest mein news nahi)
- 1 mahina (19 Oct–19 Nov), $10k, Exness CSV spread:
  - **Lot table (0.01×3, 0.02×3, 0.03×3, 0.04 aage), max 20: +$1,111 (+11.1%), DD 4.4%, 147 basket, 97% jeet, 22 trades/din, basket SL 0 baar, 11 target din.** Worst-case same. Spread 300/400 pe bhi +10%
  - 0.01 fixed: −$142 (−1.4%), DD 6.4% — ek basket SL −$510 (6 Nov) ne 1 mahine ki kamai kha li
  - TP $20 (0.01): +6.7% (1 mahina) lekin 101 din −24.9% → nahi
- Lot table, poore 101 din: **+$1,138 (+11.4%)**, DD 6.8%, PF 1.36, 4 basket SL (−$500 ke aaspaas) + 1 daily loss; mahine: 10 Aug–10 Sep −3.2%, 10 Sep–10 Oct +6.6%, 10 Oct–19 Nov +11.9%. Raaste (O→L→H→C / O→H→L→C / Worst) pe bhi +11% se +18%
- Dhyan: sirf 3 mahine ka data; ek basket SL = ~5% ($500). Agla kadam: Universal EA mein Friday stop + PAPER test

## Liquidity Sweep (QUANT PILOT) — pehla backtest (19 Nov 2026)
- Ankush ne Sumedh Kumar ka repo (Python + React "QUANT PILOT", 7 agent, MT5 Windows only) check karwaya, phir Lab mein backtest maanga. Code scan: koi bahar data bhejne wala code nahi (SAFE)
- Data: Exness-MT5Trial17 XAUUSDm M1, 100,000 bars = 10 Aug → 19 Nov 2026 (101 din), $10,000, 1% risk
- **QP preset (unka apna backtester):** 19 trades, **−$463 (−4.6%)**, win 15.8%, PF 0.57, DD 10.3%. Python `run_backtest` se bilkul same 19 trades / −$463.25 (parity OK)
- **REAL (M1 fill + Exness spread):** 28 trades, **−$400 (−4.0%)**, win 21%, PF 0.73, max DD 11.7% ($1,167), lagatar 10 trade bina profit (SL/BE). Mahine: Aug −4.7%, Sep −1.4%, Oct −0.8%, Nov +3.0%. Exits: SL 16 (−$1,457), BE 6, Trailing 4 (+$591), TP2 2 (+$466). 0.32 trades/din. Raaste (Auto/OLHC/OHLC/Worst) se farq nahi
- Spread 0: −3.6% → spread wajah nahi. Session off (Asia bhi): 40 trades −4.1%. Confidence ≥ 6: 34 trades −4.0%, DD 13.1%
- QUANT PILOT ka RR veto bug: rounded prices se RR 1.99 nikalta hai → 18 achhe setups unke backtester mein reject (REAL mein theek kiya, isliye 28 trades)
- Depth 10–25 pips ($1.0–$2.5) unke tests mein gold $2,650 pe socha gaya; abhi gold $3,700–4,600 → sweep window bahut chhota. Agla idea (Ankush ka faisla baaki): depth ko ATR/price ke hisaab se scale karke test

## Trend Pyramid (19 Nov 2026)
- Ankush ne grid EA ke 4 plan mein se Plan 1 (trend grid) + Plan 4 (pyramid) mila ke chuna; shart: EA on hote hi trend ki side turant trade, koi wait nahi. Pure vs combo ka faisla data se
- Ankush (19 Nov): **aage se har backtest is Lab mein hi** (alag chat script nahi)
- 101 din, $1000, CSV spread: **COMBO_10 +$534 (+53%), DD 19%, PF 1.28, chaaro raaste same**; COMBO_8 +$205…+$377; PURE_10 +$242. Step $2–3: Auto ±, Worst −$1,600 se −$2,900 (M1 raasta tight trailing ko naap nahi sakta) → chhota step reject
- Pehle chat ka Twelve Data M5 test (Pure $2 = +$589) galat tha — candle raasta + spread model kamzor. Details: `research/trend-pyramid/REPORT.md`
- **Ankush (19 Nov): account $10,000, lot 0.03.** COMBO_10 (101 din, CSV spread): **+$1,602 (+16.0%), DD $780 (7.0%), worst din −$120, 51 green / 27 red din**, chaaro raaste same. Mahine: Aug −$160 · Sep +$947 · Oct +$261 · Nov +$554. Avg ~$20/din (target 1%/din = $100 se kaafi kam)
- Ankush (19 Nov): "Final karna" → naam **Trend Pyramid Grid v1.00**, EA bana (PAPER default). Agla: compile + PAPER forward test

## Pending / next
- [ ] **$1 CYCLE** (v0.9.24: F1 neeche se upar sabse achha, par lambe me FAIL): Ankush se poochna — upar ki atki SELL ke liye kaunsa rule (cycle SL $X / SELL time-close / max SELL); F1 + woh rule ka naya backtest. Rule ke bina EA nahi
- [x] OTT 7 filter test (v0.9.15): edge nahi mila
- [ ] **OTT forward log** (scheduled task roz): data jodte raho, `forward.mjs` chalao; FINAL shart poori ho tabhi Ankush ko message → FINAL → PAPER EA
- [x] GOLD KILLER Idea Bank test (`research/gold-killer/shield.mjs`) — data Lab me (v0.9.12); test 1: B22 (v0.9.12), test 2: B37 fail (v0.9.13). Har 17:13 run ek naya idea.
- [ ] Gold M1 data 19 Nov 2026 par ruka hai — INVESTOR-ID me naya M1 export ho to Lab test lamba (aur naya walk-forward) ho jaayega.
- [x] Trend Pyramid: Ankush ne final kiya (19 Nov) → EA `Trend Pyramid Grid v1.00.mq5` bana
- [ ] **Trend Pyramid Grid v1.00: VPS pe compile + PAPER dashboard screenshot**, phir 2–4 hafte PAPER forward test; MT5 Strategy Tester (real ticks) vs Lab compare
- **SAMU AI PRO:** AI AUTO demo par 3–4 hafte record (≥ 200 trade, ek kharab hafta milakar); AI-rejected signals ka paper (AI ki asli keemat); tab EA faisla. Real / lot nahi badhana.
- INVESTOR-ID: M1 Data button 2 baar dispatch hota hai (do run, pehla cancel, ~5 min barbaad) — theek karna.
- [ ] Liquidity Sweep: Ankush decide kare — chhod do, ya depth scale (ATR) / TP badal ke naya test; achha nikle tabhi MQL5 EA
- [ ] Universal EA: `filters.friday_stop` support (Step $10 ko VPS pe PAPER chalane ke liye)
- [x] v0.6.1 "GitHub se Data" (INVESTOR-ID v1.13 M1 export) — INVESTOR-ID PR #28 merge + pehla asli run baaki
- [x] QUAD ka pehla asli backtest (19 Nov 2026): Exness-MT5Trial17 XAUUSDm M1, 100,000 bars = 10 Aug → 19 Nov 2026 (101 din; MT5 maxbars 100k pe ruka), $10,000, CSV spread (median 240 pts):
  - ALL Auto: **−$1,561 (−15.6%)**, max DD 16.8%, PF 0.66, 53 trades/din, 296 cycle TP (+$10) vs 24 cycle SL (−$150) + 6 peak stop; 35 green / 52 red din; har mahina minus (Sep ~0)
  - ALL Worst-case: −$3,749 (−37.5%), DD 37.9%
  - Har EA minus (Auto): GRID −667, BREAKOUT −370, MARTI −306, PYRAMID −218. Koi preset (NO_GRID/NO_MARTI/NO_PYRAMID/NO_BREAKOUT) plus mein nahi; sabse kam bura NO_BREAKOUT Auto −6.8% (Worst −28.5%)
  - Spread 0 pe bhi −$887 (−8.9%) → spread se zyada, design mein hi edge nahi. Chhota +$10 TP vs bade loss (cap $50–60, cycle SL $150) ka asantulan
  - Daily −2% hard stop din ka loss rokta hai (worst din −$170), lekin lagatar laal din jud ke DD 17% — "max DD 2%" sirf ek din ka hai, poore period ka nahi
- [x] Ankush: "doosri set file banao" → 2 sweep (258 + 264 settings), pehle 2 mahine (10 Aug–10 Oct) pe chuna, aakhri 40 din (10 Oct–19 Nov) pe check. Sirf ~11% settings in-sample plus; top 12 mein se sirf 2 out-of-sample plus → zyada tar settings ka plus sirf kismat (overfit)
- [x] **Set B** (`quad-basket-set-b.json`): GRID + MARTI; GRID step $8 (tez $10), max 4/side, lock close; MARTI M15 BB(20,2), step $6; cycle SL $150. Poore 101 din: **+$269 (+2.7%)**, max DD 4.8%, PF 1.12, 16 trades/din, Worst-case +$259; mahine +257 / −45 / +274 / −215. Akele GRID −0.5%, akela MARTI −7.2%. Spread 300 pts pe −$100, 400 pe −$570 → bahut patla faayda
- [ ] Set B: live EA se pehle **PAPER forward test** (2–4 hafte) + 6 mahine ka data (MT5 maxbars 100k pe ruka — 2 runs ya M1 export ko 2 hisson mein)
- QUAD (original, lock fix ke baad): −$1,669 (−16.7%) Auto
- [x] **Set C** (Ankush, Sheet se): chaaro EA ON, cycle SL $500, max 25 trades, freeze 5%, hard stop 10%, peak 8%, caps $100, GRID step $6/$8 max 6 lock OFF, MARTI trend H4, PYRAMID SL $10 add $4, BREAKOUT lot 0.01 SL $10, Friday stop 14:30 (Sheet mein time aisa padha gaya). Result: Auto **+$15 (0.1%)**, DD 8.9% ($943), 40 trades/din; **Worst-case −$1,986 (−19.9%), DD 22%**. Worst din −$300, ek cycle −$500 tak. NO_BREAKOUT Auto +4.4% lekin Worst −21%, O→H→L→C −9.4%. PYRAMID ka result raaste par bahut nirbhar (Auto −57, Worst −1,768) → M1 backtest pe bharosa nahi
- [ ] Achha result → 4 live EA (GRID/MARTI/PYRAMID/BREAKOUT) + SAMU QUAD TESTER, naya repo SAMU-QUAD-BASKET
- [x] EA v1.01 VPS pe compile OK + chal raha (19 Nov 13:29 IST, pehli SELL)
- [x] `feature-ea-v1.03` main mein merge (19 Nov, Ankush ke kehne par; v1.02 bhi isi mein)
- [ ] **EA v1.03 compile (VPS Helper → COPY tab) + PAPER dashboard screenshot** — error aaye to v1.04
- [ ] v1.01 ki asli SELL 0.01 XAUUSDm (13:29 IST, magic 770100) haath se band karni hai
- [ ] Account equity confirm karo: agar sach mein ~$53 hai to base $1000 ke saath daily loss $50 = poora account
- [ ] EA v1.02 tester (1 minute OHLC) vs app (Auto path) same data pe compare
- [ ] Parity screen (EA trade log vs app), EA ka log format fix hone ke baad
- [ ] TEST EA v0.90 ka same-side-grid behaviour confirm karna
- [ ] Slippage option (trailing/SL pe)
- [ ] Real MT5 CSV se format confirm karna (abhi synthetic MT5-format data se test hua hai)
- [ ] Phase 2: VPS Helper → MT5 Strategy Tester real-tick report
