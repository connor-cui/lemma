#!/bin/sh
# Renders quant puzzles #2-#7, version A (logo opener) and B (cold open). Log: social/drafts/render-batch.log
cd "D:/Connor's_Drive/amc-problem-trainer"
for id in ants-triangle two-dice-one-six broken-stick coin-hh nine-or-ten ants-square; do
  node social/scripts/quant-reel.mjs $id 2>&1 | grep -v "^checks" || echo "FAIL $id A"
  node social/scripts/quant-reel.mjs $id --cold 2>&1 | grep -v "^checks" || echo "FAIL $id B"
done
echo BATCH_DONE
