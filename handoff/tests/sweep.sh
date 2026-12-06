#!/bin/bash
cd /tmp/claude-0/-home-claude/4fe2af88-41a6-5eae-88c9-2ceb8a2f0b3a/scratchpad
bash srv.sh
: > sweep.txt
for det in lite auto detail; do for out in simple full; do for art in 0 1; do for lock in 30 60; do
 CFG="{\"detail\":\"$det\",\"street\":\"$out\"}"
 EX="xvLock=$lock;xvOutside=$out;xvNoArt=$art;xvNoArtAuto=0;xvGfx=soft;xv:v3:config=$CFG"
 echo "### det=$det out=$out noArt=$art lock=$lock" >> sweep.txt
 EXTRA="$EX" timeout 200 node tsim5.js 4 300 16000 mid 2>&1 | grep -E "^  (all|fwd|turn) |errs" | cut -c1-200 >> sweep.txt
done; done; done; done
echo DONE >> sweep.txt
