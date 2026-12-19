#!/usr/bin/env bash
# Keeps the sync server reachable at https://bigoma.tailc050cc.ts.net/poker-sync (run by poker-sync-route.timer every 15 min).
# Public via Tailscale Funnel once Funnel is enabled on the tailnet (Levi OK'd, 2026-12-18); until then tailnet-only via serve.
# The route vanished once (2026-12-18) and every login broke; this puts it back.
if timeout 15 tailscale funnel --bg --set-path /poker-sync http://127.0.0.1:3200 >/dev/null 2>&1; then echo "funnel on"; exit 0; fi
timeout 15 tailscale serve --bg --set-path /poker-sync http://127.0.0.1:3200 >/dev/null 2>&1 && echo "serve on (funnel not enabled yet)"
