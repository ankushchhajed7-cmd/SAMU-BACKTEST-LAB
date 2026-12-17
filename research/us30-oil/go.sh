#!/usr/bin/env bash
# Ek command me US30 -> US OIL jaanch: bash research/us30-oil/go.sh 2026-12-17T17:30:00Z 2026-12-18T14:30:00Z [20]
# (repo ki jad se chalao; git push + gh chahiye). run-us30-oil par run.json likhta, workflow ka intezaar, report dikhata.
set -e
FROM=$1; TO=$2; N=${3:-20}
[ -z "$FROM" ] || [ -z "$TO" ] && { echo "use: go.sh FROM TO [N]"; exit 1; }
git fetch -q origin run-us30-oil main
git checkout -q -B run-us30-oil origin/run-us30-oil
git merge -q --no-edit origin/main || true
printf '{"from": "%s", "to": "%s", "n": %s, "run": %s}\n' "$FROM" "$TO" "$N" "$(date +%s)" > research/us30-oil/run.json
git add research/us30-oil/run.json && git commit -qm "us30-oil: run $FROM -> $TO" && git -c push.negotiate=true push -q origin run-us30-oil
SHA=$(git rev-parse HEAD); echo "pushed $SHA, workflow ka intezaar..."
for i in $(seq 1 60); do
  sleep 20
  R=$(gh api "repos/ankushchhajed7-cmd/samu-backtest-lab/actions/runs?branch=run-us30-oil&per_page=5" --jq ".workflow_runs[] | select(.head_sha==\"$SHA\") | .status + \" \" + (.conclusion // \"-\")" | head -1)
  echo "$i: ${R:-abhi shuru nahi}"
  case "$R" in "completed success") break;; "completed "*) echo "WORKFLOW FAIL - Actions log dekho"; exit 2;; esac
done
git pull -q origin run-us30-oil
TAG=$(echo "$FROM" | tr -d ':' | cut -c1-15)
cat "research/us30-oil/out/$TAG/REPORT.md"
