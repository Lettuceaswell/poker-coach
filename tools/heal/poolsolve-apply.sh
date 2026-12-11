#!/bin/bash
# HEAL A-POOLSOLVE morning step: put the overnight vs-this-table preflop file into data/ on this branch and run the checks.
#   tools/heal/poolsolve-apply.sh [final=out/final] [--commit]
# 1. refuses if the merge is missing, the seed units are still running, or the stamp is not rake 5% cap 6 BB + limp lock 1;
# 2. copies preflop-8-pool.{bin,vis} into data/, packs data/preflop-8-pool.{bin,vis}.gz (gzip -9), writes the stamp to
#    data/preflop-8-pool.stamp.json and the merge log to data/preflop-8-pool.log;
# 3. runs: run7-poolsolve-test --data, run7-pool-test, pool-spots.js (five sourced directions), pool-answer-browser-test,
#    and tools/heal/poolsolve-firstin-test.js (decides whether the first-in guard, js/app.js clubFirstIn, can be lifted);
# 4. writes everything to heal/A-POOLSOLVE/after/ and prints before vs after. --commit commits the data files + after/ only
#    when the four hard checks pass (the first-in and spot verdicts are reported, not required to commit).
# The first-in guard itself is NOT edited here: lifting it is a separate, reviewed js/app.js change.
set -u
cd "$(dirname "$0")/../.."
FINAL=out/final; COMMIT=0
for a in "$@"; do case $a in --commit) COMMIT=1;; *) FINAL=$a;; esac; done
A=heal/A-POOLSOLVE/after; B=heal/A-POOLSOLVE/before
CPU="${CPU:-taskset -c 8-13}"
die() { echo "STOP: $*"; exit 2; }
systemctl --user is-active --quiet 'heal-poolsolve-s2*' && die "seed units still running (systemctl --user list-units 'heal-poolsolve-*')"
systemctl --user is-active --quiet heal-poolsolve-finish && die "merge still running (heal-poolsolve-finish)"
[ -f $FINAL/preflop-8-pool.bin ] && [ -f $FINAL/preflop-8-pool.vis ] && [ -f $FINAL/preflop-8-pool.stamp.json ] || die "no merged output in $FINAL (see $FINAL/merge.txt; merge by hand: POOL_P=0.9 POOL_RAKE_CAP=6 POOL_OUT=$FINAL node tools/solve-pool.js merge out/run 201 202 203 204 205 206)"
node -e "
const s=JSON.parse(require('fs').readFileSync('$FINAL/preflop-8-pool.stamp.json','utf8'));
const bad=[]; if(s.rake.pct!==0.05) bad.push('rake pct '+s.rake.pct); if(s.rake.capBB!==6) bad.push('rake cap '+s.rake.capBB);
if(s.limpLock!==1) bad.push('limp lock '+s.limpLock); if(s.dirty) bad.push('solve files were dirty at merge');
console.log('stamp: commit '+(s.commit||'').slice(0,10)+' seeds '+s.seeds+' minutes '+s.minutes+' total it '+s.totalIterations+' rake '+s.rake.pct+'/'+s.rake.capBB+' BB limpLock '+s.limpLock);
if(bad.length){console.log('stamp problems: '+bad.join(', ')); process.exit(1);}" || die "stamp check failed"
RUN=$(dirname $FINAL)/run
for s in $(node -e "console.log(JSON.parse(require('fs').readFileSync('$FINAL/preflop-8-pool.stamp.json','utf8')).seeds.join(' '))"); do grep -q '^done' $RUN/seed$s.log 2>/dev/null || echo "warning: seed $s has no 'done' line in $RUN (last checkpoint used)"; done

cp $FINAL/preflop-8-pool.bin $FINAL/preflop-8-pool.vis data/
gzip -9 -n -c data/preflop-8-pool.bin > data/preflop-8-pool.bin.gz
gzip -9 -n -c data/preflop-8-pool.vis > data/preflop-8-pool.vis.gz
cp $FINAL/preflop-8-pool.stamp.json data/preflop-8-pool.stamp.json
{ cat $FINAL/preflop-8-pool.log; echo; echo "applied $(date -Is) by tools/heal/poolsolve-apply.sh from $FINAL"; echo "gz sizes: $(stat -c '%n %s' data/preflop-8-pool.bin.gz data/preflop-8-pool.vis.gz | tr '\n' ';')"; } > data/preflop-8-pool.log
ls -l data/preflop-8-pool.*

mkdir -p $A
hard=0
run() { local name=$1; shift; "$@" > $A/$name.txt 2>&1; local rc=$?; echo "$name exit $rc"; return $rc; }
run run7-poolsolve-test $CPU node tools/run7-poolsolve-test.js --data || hard=1
run run7-pool-test $CPU node tools/run7-pool-test.js || hard=1
run pool-answer-browser-test $CPU timeout 600 node tools/pool-answer-browser-test.js || hard=1
run pool-spots $CPU node tools/pool-spots.js --json $A/pool-spots.json || hard=1
run firstin $CPU node tools/heal/poolsolve-firstin-test.js --json $A/firstin.json; firstin=$?
{ echo "spot table:"; cat $A/pool-spots.txt; echo "first-in:"; cat $A/firstin.txt; } >> data/preflop-8-pool.log

echo; echo "== pool-spots: before -> after =="
node -e "
const f=p=>{try{return JSON.parse(require('fs').readFileSync(p,'utf8'))}catch{return []}};
const b=f('$B/pool-spots.json'), a=f('$A/pool-spots.json');
for (const x of a){const y=b.find(z=>z.id===x.id)||{}; console.log(x.id.padEnd(15),'expect',x.expect.padEnd(11),'before',String(y.got).padEnd(11),y.match?'MATCH   ':'MISMATCH','after',String(x.got).padEnd(11),x.match?'MATCH':'MISMATCH');}
console.log('sourced directions passing: before '+b.filter(x=>x.match).length+'/5, after '+a.filter(x=>x.match).length+'/5');"
echo; echo "== first-in (premiums no longer limp-trapped?) =="
echo "before:"; tail -1 $B/firstin.txt
echo "after:"; cat $A/firstin.txt
echo; echo "== browser answer (BTN, KJo-ish spot) =="; head -1 $A/pool-answer-browser-test.txt | cut -c1-300

echo
if [ $hard -ne 0 ]; then echo "HARD CHECK FAILED: data/ now holds the new file but do not ship it; restore with: git checkout data/preflop-8-pool.bin.gz data/preflop-8-pool.vis.gz data/preflop-8-pool.log; rm -f data/preflop-8-pool.stamp.json; gunzip -kfc data/preflop-8-pool.bin.gz > data/preflop-8-pool.bin; gunzip -kfc data/preflop-8-pool.vis.gz > data/preflop-8-pool.vis"; exit 1; fi
echo "hard checks: all pass. first-in gate: $([ $firstin -eq 0 ] && echo 'PASS (first-in guard may be lifted for UTG..SB; the verdict per seat is in after/firstin.txt)' || echo 'FAIL (keep the guard for the failing seats, see after/firstin.txt)')"
if [ $COMMIT -eq 1 ]; then
  git add data/preflop-8-pool.bin.gz data/preflop-8-pool.vis.gz data/preflop-8-pool.log data/preflop-8-pool.stamp.json $A
  git commit -q -m "HEAL A-POOLSOLVE: vs-this-table preflop re-solve (rake 5% cap 6 BB, limp lock) applied to data/ (B-085)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" && git log --oneline -1
fi
exit 0
