#!/bin/sh
cd "D:/Connor's_Drive/amc-problem-trainer"
for id in product-even coin-hth first-bigger sum7-different product-square coin-hhh all-different; do
  node social/scripts/quant-reel.mjs $id 2>&1 | grep -v "^checks" || echo "FAIL $id A"
  node social/scripts/quant-reel.mjs $id --cold 2>&1 | grep -v "^checks" || echo "FAIL $id B"
done
echo BATCH_DONE
