# SAMU 3C on BTCUSD 15m (check, 1 Jan 2027)

Ankush (1 Jan 2027, 10:40 AM IST): "इंडिकेटर में BTC का भी सिग्नल का मैसेज आए, वॉइस मैसेज ... तो देखना, चेक करना।"
Only a check, no build. SAMU 3 Color Scalper v1.05 default inputs, Python port `GOLD-SIGNAL-VOICE/tools/samu3c.py`
(checked 100% same as the Pine code on gold 15m with PineTS). BTC daily/weekly zone candles from 00:00 UTC (TradingView crypto).
Data: Dukascopy 15m (`data/dukascopy-scr/`), BTC volume from Binance BTCUSDT 5m (`data/binance-flow/`).
Per Ankush's earlier word on this indicator (no P/L backtest, he tests live himself), only counts are reported, no $ result.

| | BTCUSD 15m | XAUUSD 15m |
|---|---|---|
| Period | 2024-07-01 to 2026-12-26 | 2024-07-01 to 2026-12-24 |
| Signals (BUY+SELL) | 2130 | 1502 |
| Signals per day | 2.35 | 1.66 |
| TP1 touched first | 1063 (54.4%) | 743 (54.0%) |
| SL touched first | 882 | 629 |
| TP1 and SL in same candle | 10 | 5 |
| Neither before yellow | 175 | 125 |
| Average SL distance | $411.5 | $11.0 |
| Yellow (no trade) time | 26.5% | 29.0% |
| Signals on Sat/Sun | 594 | 38 |
| Signals 7 AM - 11 PM IST | 68.6% | 75.7% |

Live data (GitHub runner, 1 Jan 2027 05:15 UTC): Dukascopy BTCUSD 15m stopped at 31 Dec 14:45 UTC (not 24x7, holiday) -> not usable.
Coinbase Exchange public candles (BTC-USD, 900 s, 300 per call, volume) fresh to the last closed 15m candle; Kraken XBTUSD 15m also fresh
(only 720 candles); Binance.US answers but volume 0 at that time.
