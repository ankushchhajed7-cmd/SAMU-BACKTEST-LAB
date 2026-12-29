"""SAMU Backtest Lab — Council: पक्के signal पर पीछे न भागें, गहरे LIMIT से entry (29 Dec 2026).
Sawaal: jab 5-6 agent saath hon (chaal pehle ho chuki), to kya bhaav ke wapas aane ka intezaar (LIMIT k ATR peeche) se nateeja palatta hai?
Har पक्का signal: LIMIT = px − d·k·ATR(5m), 30 min me na bhare to radd. Bhara to: +1 ATR munafa pehle ya −1 ATR nuksaan pehle (4 ghante; munafa/nuksaan
entry ke bhaav se, spread entry me hi: BUY ask par bharta hai = bid E − spread tak aana chahiye).
Control: wahi samay, ULTI disha ka wahi LIMIT (dono ka ausat = random).
Chalao: python3 research/council-agents/limit.py rows.jsonl m1.csv.gz[,m1b.csv] SP"""
import json, sys, gzip, bisect
rows_f, m1_f, SP = sys.argv[1], sys.argv[2], float(sys.argv[3])
T, Hh, Ll = [], [], []
seen = {}
for f in m1_f.split(','):
    op = gzip.open if f.endswith('.gz') else open
    for ln in op(f, 'rt'):
        if not ln[:1].isdigit(): continue
        v = ln.replace('\t', ',').split(',')
        t = int(float(v[0])); t = t if t > 1e11 else t * 1000
        seen[t] = (float(v[2]), float(v[3]))
for t in sorted(seen): T.append(t); Hh.append(seen[t][0]); Ll.append(seen[t][1])
R = [json.loads(l) for l in open(rows_f)]
Y26 = 1767225600000

def run(r, d, k):
    px, A = r['px'], r['A']; i0 = bisect.bisect_left(T, r['t'] + 120000)   # 2:00 ke baad wali 1m candle
    E = px - d * k * A if k > 0 else px + (SP if d > 0 else 0)            # k=0: abhi MARKET (BUY ask = px + SP)
    if k == 0: E = px + SP if d > 0 else px                              # BUY ask par, SELL bid par
    fi = None
    if k == 0: fi = i0
    else:
        for i in range(i0, min(len(T), i0 + 30)):
            if T[i] - T[i0] > 30 * 60000: break
            if (d > 0 and Ll[i] <= E - SP) or (d < 0 and Hh[i] >= E + SP * 0 and Hh[i] >= E): fi = i; break
    if fi is None: return None
    # SELL limit bid E par bharta; exit ask = bid + SP. BUY limit ask E par; exit bid.
    if d > 0: win, lose = E + A, E - A                     # bid
    else: win, lose = E - A - SP, E + A - SP               # bid (ask = bid + SP: munafa A ke liye ask <= E - A)
    for i in range(fi + (0 if k == 0 else 1), min(len(T), fi + 240)):
        w = Hh[i] >= win if d > 0 else Ll[i] <= win
        l = Ll[i] <= lose if d > 0 else Hh[i] >= lose
        if w and l: return -1
        if w: return 1
        if l: return -1
    return 0

def agg(sel, k):
    out = {}
    for P in ('A', 'B'):
        S = [r for r in R if sel(r) and ((r['t'] < Y26) == (P == 'A'))]
        n = f = w = l = cf = cw = cl = 0
        for r in S:
            n += 1
            o = run(r, r['d'], k)
            if o is not None:
                f += 1; w += o > 0; l += o < 0
            c = run(r, -r['d'], k)
            if c is not None:
                cf += 1; cw += c > 0; cl += c < 0
        out[P] = {'n': n, 'fill': round(100 * f / max(1, n), 1), 'win': round(100 * w / max(1, w + l), 1), 'ctrl': round(100 * cw / max(1, cw + cl), 1)}
    return out

res = {}
for k in (0, 0.35, 0.7, 1.0, 1.5):
    res[f'पक्का k={k}'] = agg(lambda r: r['q'] == 'ok', k)
    print(f'पक्का k={k}', res[f'पक्का k={k}'], flush=True)
print(json.dumps(res, ensure_ascii=False))
