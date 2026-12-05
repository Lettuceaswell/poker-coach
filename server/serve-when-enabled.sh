#!/usr/bin/env bash
# Waits (up to 3 h) for Levi to enable Tailscale Serve, then publishes the sync server on the tailnet and checks it.
LOG=/tmp/poker-serve.log; : > $LOG
for i in $(seq 1 360); do
  if timeout 20 tailscale serve --bg --set-path /poker-sync http://127.0.0.1:3200 >>$LOG 2>&1; then
    echo "SERVE ON $(date)" >>$LOG; sleep 5
    curl -s -m 20 https://bigoma.tailc050cc.ts.net/poker-sync/api/health >>$LOG 2>&1; echo >>$LOG
    curl -s -m 20 -i -X OPTIONS -H 'Origin: https://lettuceaswell.github.io' -H 'Access-Control-Request-Method: PUT' -H 'Access-Control-Request-Headers: authorization,content-type' https://bigoma.tailc050cc.ts.net/poker-sync/api/snapshot | grep -i '^access-control\|^HTTP' >>$LOG 2>&1
    tailscale serve status >>$LOG 2>&1
    exit 0
  fi
  sleep 30
done
echo "GAVE UP $(date)" >>$LOG
