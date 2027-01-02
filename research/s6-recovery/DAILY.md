# S6 recovery — US OIL roz ki tracking ("100% मज़बूत पल", paper)

Apne aap bharti hai: workflow **S6 OIL daily** roz 02:30 UTC (8:00 IST) pichhle din ka Dukascopy LIGHTCMDUSD M1 laakar ye table dobara banata hai. Koi trade nahi, sirf paper.

Niyam (strong.mjs): 1h close>EMA20>EMA50 · 15m/5m close EMA20 ke upar · 3 hari 5m · RSI14 60–75 = BUY (SELL ulta). 0.01 lot = 10 bbl (USOILm, $0.10 chaal = $1), TP +$0.50, SL −$3, max 3 ghante, ek waqt ek trade. $ = asli Dukascopy spread ke saath.

| Din (IST) | Signal | Trade | TP | SL | 3h band | $ | BUY / SELL | Ulti disha $ | Kul $ |
|---|---|---|---|---|---|---|---|---|---|
| [2026-12-12](out/daily/2026-12-12/REPORT.md) | 3 | 2 | 1 | 1 | 0 | -2.5 | 0 / 2 | 1 | -2.50 |
| [2026-12-14](out/daily/2026-12-14/REPORT.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | -2.50 |
| [2026-12-15](out/daily/2026-12-15/REPORT.md) | 13 | 11 | 9 | 2 | 0 | -1.5 | 2 / 9 | -1.5 | -4.00 |
| [2026-12-16](out/daily/2026-12-16/REPORT.md) | 10 | 10 | 6 | 4 | 0 | -9 | 3 / 7 | -2 | -13.00 |
| [2026-12-17](out/daily/2026-12-17/REPORT.md) | 22 | 17 | 16 | 1 | 0 | 5 | 17 / 0 | -26.5 | -8.00 |
| [2026-12-18](out/daily/2026-12-18/REPORT.md) | 2 | 2 | 1 | 1 | 0 | -2.5 | 2 / 0 | -2.5 | -10.50 |
| [2026-12-19](out/daily/2026-12-19/REPORT.md) | 0 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | -10.50 |
| [2026-12-21](out/daily/2026-12-21/REPORT.md) | 5 | 5 | 4 | 1 | 0 | -1 | 5 / 0 | 2.5 | -11.50 |
| [2026-12-22](out/daily/2026-12-22/REPORT.md) | 15 | 14 | 12 | 2 | 0 | 0 | 14 / 0 | -14 | -11.50 |
| [2026-12-23](out/daily/2026-12-23/REPORT.md) | 2 | 1 | 1 | 0 | 0 | 0.5 | 1 / 0 | 0.5 | -11.00 |
| [2026-12-24](out/daily/2026-12-24/REPORT.md) | 15 | 12 | 7 | 5 | 0 | -11.5 | 0 / 12 | 6 | -22.50 |
| [2026-12-28](out/daily/2026-12-28/REPORT.md) | 1 | 1 | 1 | 0 | 0 | 0.5 | 0 / 1 | 0.5 | -22.00 |
| [2026-12-29](out/daily/2026-12-29/REPORT.md) | 10 | 8 | 5 | 3 | 0 | -6.5 | 0 / 8 | -6.5 | -28.50 |
| [2026-12-30](out/daily/2026-12-30/REPORT.md) | 31 | 19 | 14 | 5 | 0 | -8 | 0 / 19 | -6.41 | -36.50 |
| [2026-12-31](out/daily/2026-12-31/REPORT.md) | 8 | 7 | 5 | 2 | 0 | -3.5 | 4 / 3 | 0 | -40.00 |

## Bina repo access ke padhna (routine / koi bhi session)

Repo public hai, isliye login nahi chahiye:

```bash
curl -s https://raw.githubusercontent.com/ankushchhajed7-cmd/samu-backtest-lab/main/research/s6-recovery/data/daily/index.json      # kaunse din, kitne bar, poora ya adhoora
curl -s https://raw.githubusercontent.com/ankushchhajed7-cmd/samu-backtest-lab/main/research/s6-recovery/DAILY.md                    # ye table
curl -s https://raw.githubusercontent.com/ankushchhajed7-cmd/samu-backtest-lab/main/research/s6-recovery/out/daily/2026-12-17/REPORT.md   # ek IST din ka report (+ result.json)
curl -s https://raw.githubusercontent.com/ankushchhajed7-cmd/samu-backtest-lab/main/research/s6-recovery/data/daily/2026-12-17-bid.csv.gz | gunzip | head   # ek UTC din ka M1 bid (+ -ask)
# ya poora repo: git clone --depth 1 https://github.com/ankushchhajed7-cmd/samu-backtest-lab
```

Data files UTC din ke hisaab se hain (IST din = pichhle UTC din 18:30 se is UTC din 18:30 tak). Reports IST din ke hisaab se.
