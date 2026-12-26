# AMCBTC EA ki jaanch (bina MT5)
- `build.py` EA file ka `<LOGIC>` hissa C++ me badalta hai, `shim.h` = nakli MT5 + broker.
- `python3 tests/amcbtc/build.py "ea/AMCBTC v1.00.mq5" ea.cpp InpTrailStep=0.01 InpMaxDDUsd=0 InpMaxSpread=0 && g++ -O2 -I tests/amcbtc -o ea ea.cpp && ./ea ticks.bin <from> [restart_sec] [spread] > ea.csv`
- `cmp.py bt.csv ea.csv` = `research/btc-swing-trail/bt.c --tick --quick --trades` ke trade se milao.
- `dash.py "ea/AMCBTC v1.00.mq5" out/` = dashboard ke PNG, text chadhne ki jaanch.
- Compile: INVESTOR-ID > Actions > Compile MQ5 (repo, branch, path).
