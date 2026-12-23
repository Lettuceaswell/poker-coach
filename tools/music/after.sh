#!/bin/bash
# wait for the XL download to end, then make the XL takes
while systemctl --user is-active -q ace-download; do sleep 2; done
exec "$(dirname "$0")/gen.py" "$1" --model xl --seeds 11,33
