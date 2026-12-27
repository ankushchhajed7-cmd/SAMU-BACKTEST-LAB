# AMCBTC EA ki jaanch (bina MT5)
- `build.py` EA file ka `<LOGIC>` hissa C++ me badalta hai, `shim.h` = nakli MT5 + broker.
- `python3 tests/amcbtc/build.py "ea/AMCBTC v1.00.mq5" ea.cpp InpTrailStep=0.01 InpMaxDDUsd=0 InpMaxSpread=0 && g++ -O2 -I tests/amcbtc -o ea ea.cpp && ./ea ticks.bin <from> [restart_sec] [spread] > ea.csv`
- `cmp.py bt.csv ea.csv` = `research/btc-swing-trail/bt.c --tick --quick --trades` ke trade se milao.
- `dash.py "ea/AMCBTC v1.00.mq5" out/` = dashboard ke PNG, text chadhne ki jaanch.
- Compile: INVESTOR-ID > Actions > Compile MQ5 (repo, branch, path).
- `dup.py old.csv new.csv [new50.csv]` = trade, net, DD, aur ek hi pal me ek taraf ke double / triple bhare trade ki ginti.
- Asli BTC tick par purana vs naya: `tests/amcbtc/run.json` badal kar `feature-v*` par push → `.github/workflows/amcbtc-test.yml` → `tests/amcbtc/out/run-output.txt`.
- build.py har tick ke baad ginta hai: ek hi bhaav (20 ke andar) par ek hi taraf ke 2+ order / khule trade ("EK BHAAV PAR 2+"). v1.01 me ye 0 hona chahiye.
