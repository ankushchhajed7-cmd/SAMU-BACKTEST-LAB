# python3 cmp.py bt.csv ea.csv
import csv, sys
A = {(int(r['open']), r['tf'], r['side']): float(r['pl']) for r in csv.DictReader(open(sys.argv[1])) if r.get('why') != 'END'}
B = {(int(r['open']), r['tf'], r['side']): float(r['pl']) for r in csv.DictReader(open(sys.argv[2]))}
same = sum(1 for k in A if k in B and abs(A[k] - B[k]) < 0.02); both = sum(1 for k in A if k in B)
print(f'backtest {len(A)} trade ${sum(A.values()):.2f} | EA {len(B)} trade ${sum(B.values()):.2f} | dono me {both}, P/L bhi same {same} ({100 * same / max(len(A), len(B)):.1f}%)')
if len(sys.argv) > 3:
    d = [k for k in sorted(set(A) | set(B)) if abs(A.get(k, 99) - B.get(k, -99)) > 0.02]
    for k in d[:int(sys.argv[3])]: print(k, A.get(k), B.get(k))
