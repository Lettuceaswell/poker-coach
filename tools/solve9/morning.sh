#!/bin/bash
# Morning after a solve night (2026-12-14): accept, test, and ship only if every gate passes. Log: tools/solve9/morning.log
# Commits manifest.json + the accepted files it lists (rejected files stay untracked), bumps CACHE, pushes to main.
cd "$(dirname "$0")/../.." || exit 1
exec >> tools/solve9/morning.log 2>&1
echo "=== $(date) ==="
while systemctl --user list-units 'poker-rake-*' --no-legend --state=active | grep -q .; do sleep 60; done
git pull -q --rebase origin main || { echo "pull failed"; exit 1; }
node tools/solve9/accept.js || { echo "accept FAILED"; exit 1; }
node tools/solve9/lib-test.js || { echo "lib-test FAILED: not shipped"; git checkout data/club-flop-lib/manifest.json; exit 1; }
node tools/solve9/lib-browser-test.js || { echo "lib-browser-test FAILED: not shipped"; git checkout data/club-flop-lib/manifest.json; exit 1; }
node tools/solve9/status.js | tail -20
n=$(node -e "const m=require('./data/club-flop-lib/manifest.json');const fs=require('fs');fs.writeFileSync('/tmp/poker-accepted.txt',Object.keys(m.files).map(k=>'data/club-flop-lib/'+k).join('\n'));console.log(Object.keys(m.files).length)")
node -e "const fs=require('fs');fs.writeFileSync('sw.js',fs.readFileSync('sw.js','utf8').replace(/(CACHE = 'poker-coach-v)(\\d+)/,(m,a,b)=>a+(+b+1)))"
git add data/club-flop-lib/manifest.json sw.js tools/solve9/rejects.json && git add --pathspec-from-file=/tmp/poker-accepted.txt
git commit -qm "Flop library: solve night 2026-12-14/15 accepted, $n files in the manifest (spec c314e0b2)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" && git push -q origin main && echo "shipped $n files $(git log --oneline -1)"
