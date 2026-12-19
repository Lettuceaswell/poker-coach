#!/bin/bash
# E019 driver: every solve job is its own `systemd-run --user -p MemoryMax=3G -p Nice=19` unit, at most 2 at a time,
# waited on with `systemctl --user is-active`. Phase 1: the mv solves; phase 2: the locked full-game solves.
# Resumable: a job whose row is already in results.jsonl is skipped. Run the driver itself in systemd-run too:
#   systemd-run --user --unit=proof-e019 -p Nice=19 --working-directory=$PWD bash sched.sh <workdir>
HERE="$(cd "$(dirname "$0")" && pwd)"; WORK="${1:?workdir}"; mkdir -p "$WORK"
RES="$HERE/results.jsonl"; touch "$RES"
SPOTS="${E019_SPOTS:-SRP:Qs8s3s LMP:Qs8s3s SRP:Kh9h4c SRP:7s6s3h}"; MEM="${E019_MEM:-3}"  # E019b: the 8 other E004 spots, smallest first, MemoryMax up to 8G
have() { grep -q "\"kind\":\"$1\",\"line\":\"$2\",\"flop\":\"$3\"" "$RES"; }
avail() { awk '/MemAvailable/ {print int($2/1048576)}' /proc/meminfo; }
running() { local n=0; for u in e019-j1 e019-j2; do systemctl --user is-active --quiet "$u" && n=$((n+1)); done; echo $n; }
launch() { # kind line flop
  while true; do
    for u in e019-j1 e019-j2; do
      if ! systemctl --user is-active --quiet "$u"; then
        if [ "$(running)" -ge 1 ] && [ "$(avail)" -lt "$MEM" ]; then break; fi
        systemctl --user reset-failed "$u" 2>/dev/null
        systemd-run --user --unit="$u" -p MemoryMax=${MEM}G -p Nice=19 --working-directory="$HERE" \
          bash -c "node --max-old-space-size=12288 run.mjs job '$WORK' $1 $2 $3 > '$WORK/$1-$2-$3.out' 2> '$WORK/$1-$2-$3.err' && tail -n1 '$WORK/$1-$2-$3.out' >> '$RES'"
        echo "$(date -Is) start $1 $2 $3 on $u (avail $(avail) GB)"; sleep 20; return
      fi
    done
    sleep 30
  done
}
waitall() { while [ "$(running)" -gt 0 ]; do sleep 30; done; }
for sp in $SPOTS; do l=${sp%%:*}; f=${sp##*:}; have mv $l $f || launch mv $l $f; done
waitall
for sp in $SPOTS; do l=${sp%%:*}; f=${sp##*:}; for k in flop0 flop1; do
  if have $k $l $f; then continue; fi
  if ! have mv $l $f; then echo "skip $k $l $f: no mv row"; continue; fi
  launch $k $l $f
done; done
waitall
echo "$(date -Is) all jobs finished"
node "$HERE/run.mjs" analyse
