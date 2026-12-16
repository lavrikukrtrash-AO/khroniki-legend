#!/bin/bash
cd /workspace/dnd-quest
mkdir -p logs
{
for t in unit chain romance explicit v041 v05 v051 v052 v054 v055 v056 v057 v058 v060; do echo "== $t"; node tests/$t.test.cjs 2>&1 | tail -2; done
echo "== validate"; node tests/validate.cjs 2>&1 | tail -2
echo "== playthrough"; timeout 600 node tests/playthrough.test.cjs 2>&1 | tail -3
for b in v053 v054 v055 v056 v057 v058 v060; do echo "== $b browser"; timeout 300 node tests/$b.browser.mjs 2>&1 | grep -E 'FAIL|OK|FAILED' | tail -8; done
echo "== previews"; ls tests/*preview* 2>/dev/null && for p in tests/*preview*.mjs; do timeout 300 node $p 2>&1 | tail -2; done
echo DONE
} > logs/run_all_v060.txt 2>&1
