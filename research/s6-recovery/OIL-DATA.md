# S6 recovery — US OIL (WTI) data kaise milta hai (18 Dec 2026)

## Kya chala, kya nahi (18 Dec 2026, Claude session se)
- Twelve Data `WTI/USD`: mana — "Grow ya Venture plan chahiye". Search me `WTI` = W&T Offshore share / LSE ETC, crude ka intraday nahi.
- Alpha Vantage `WTI`: sirf daily / weekly / monthly (aakhri 15 Dec), 5m nahi.
- Dukascopy datafeed, Yahoo `CL=F`: Claude session ke proxy se band (HTTP 403).
- **Chala:** GitHub Actions me `npx dukascopy-node@1.52.0 -i lightcmdusd -t m1 -p bid|ask` (us30-oil workflow wala rasta) — 1 min me data.

## Chalaana (koi bhi session / routine)
1. `git clone https://github.com/ankushchhajed7-cmd/samu-backtest-lab` → branch `feature-s6-recovery-YYYYMMDD` (main se) banao.
2. `research/s6-recovery/oil-run.json` = `{"from":"YYYY-MM-DD","to":"YYYY-MM-DD","days":"YYYY-MM-DD[,..]","run":N}` (from = test din se 3+ din pehle, EMA50 1h garam ho; to = test din + 1) → commit + push.
3. Workflow **S6 OIL data** (~1–2 min) usi branch par commit karta: `research/s6-recovery/data/oil-<from>_<to>-bid.csv.gz` + `-ask.csv.gz` (M1, timestamp ms UTC, o,h,l,c) aur `days` diye to `research/s6-recovery/out/oil-<days>/REPORT.md` + `result.json`.
4. `git pull` → data padho / apna hisaab chalao. Test pass ho to PR banakar main me merge.
- Status: `gh api "repos/ankushchhajed7-cmd/samu-backtest-lab/actions/runs?branch=<branch>&per_page=5"`.
- Contract maana: 0.01 lot = 10 bbl ($0.10 chaal = $1), broker se pakka karna baaki. Dukascopy spread ausat ~0.05 (= $0.50 at 10 bbl).

## Pehla nateeja — "100% मज़बूत पल" (strong.mjs), 0.01 lot, TP +$0.50, SL −$3
| Din (IST) | Spread | Trade | TP | SL/3h | $ | Ulti disha |
|---|---|---|---|---|---|---|
| 17 Dec | nahi | 20 BUY | 19 | 0/1 | +8.36 | 15/20, −7.5 |
| 17 Dec | asli 0.05 | 17 BUY | 16 | 1/0 | +5.00 | 7/17, −26.5 |
| 16 Dec | asli | 7 SELL | 3 | 4/0 | −10.50 | 7/7, +3.5 |
| 15 Dec | asli | 15 SELL | 13 | 2/0 | +0.50 | 11/15, −6.5 |
Teen din asli spread: 39 trade, $ −5.0. 17 Dec trend wala din (78.5 → 81.4) tha. Chhota data — faisla nahi.
