#!/usr/bin/env bash
# Ek command me US30 -> US OIL jaanch (UTC; kai khidki comma se, N 0 = saare sanket):
#   bash research/us30-oil/go.sh "2026-12-17T15:37:00Z/2026-12-17T17:30:00Z,2026-12-18T01:30:00Z/2026-12-18T11:30:00Z" 0
# (repo ki jad se chalao; git push + gh chahiye). run-us30-oil par run.json likhta, workflow ka intezaar, report dikhata.
set -e
WIN=$1; N=${2:-0}
[ -z "$WIN" ] && { echo 'use: go.sh "FROM/TO[,FROM/TO]" [N]'; exit 1; }
FROM=${WIN%%/*}
git fetch -q --depth=20 origin +refs/heads/main:refs/remotes/origin/main
if git fetch -q --depth=20 origin +refs/heads/run-us30-oil:refs/remotes/origin/run-us30-oil 2>/dev/null; then
  git checkout -q -B run-us30-oil origin/run-us30-oil
  git checkout -q origin/main -- research/us30-oil/check.mjs research/us30-oil/pressure.mjs research/us30-oil/go.sh .github/workflows/us30-oil-check.yml
else
  git checkout -q -B run-us30-oil origin/main
fi
node -e 'const [w,n,r]=process.argv.slice(1);console.log(JSON.stringify({windows:w.split(",").map(x=>x.split("/")),n:+n,run:+r}))' "$WIN" "$N" "$(date +%s)" > research/us30-oil/run.json
git add research/us30-oil .github/workflows/us30-oil-check.yml && git commit -qm "us30-oil: run $WIN n=$N" && git -c push.negotiate=true push -q origin run-us30-oil
SHA=$(git rev-parse HEAD); echo "pushed $SHA, workflow ka intezaar..."
for i in $(seq 1 60); do
  sleep 20
  R=$(gh api "repos/ankushchhajed7-cmd/samu-backtest-lab/actions/runs?branch=run-us30-oil&per_page=5" --jq ".workflow_runs[] | select(.head_sha==\"$SHA\") | .status + \" \" + (.conclusion // \"-\")" | head -1)
  echo "$i: ${R:-abhi shuru nahi}"
  case "$R" in "completed success") break;; "completed "*) echo "WORKFLOW FAIL - Actions log dekho"; exit 2;; esac
done
git fetch -q --depth=20 origin +refs/heads/run-us30-oil:refs/remotes/origin/run-us30-oil && git checkout -q -B run-us30-oil origin/run-us30-oil
TAG=$(echo "$FROM" | tr -d ':' | cut -c1-15)
cat "research/us30-oil/out/$TAG/REPORT.md"
