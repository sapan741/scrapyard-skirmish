#!/bin/bash
# Load test against a local game server: ROOMS rooms x PER players for SECS seconds.
# usage: tools/tests/load-local.sh ROOMS PER SECS   (run from the repo root; needs npm install in server/)
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
cd "$ROOT/server"
MAX_PER_IP=5000 MAX_ROOMS=200 PORT=8090 node index.mjs >/tmp/srv.log 2>&1 &
SP=$!; sleep 1
( prev=0; for i in $(seq 1 $(( $3 + 10 ))); do
    t=$(awk '{print $14+$15}' /proc/$SP/stat 2>/dev/null); r=$(awk '/VmRSS/{print $2}' /proc/$SP/status 2>/dev/null)
    [ -n "$t" ] && echo "$i $(( t - prev )) $r" >> /tmp/cpu.log; prev=$t; sleep 1; done ) &
MP=$!; : > /tmp/cpu.log
node "$ROOT/tools/tests/load-bots.mjs" ws://127.0.0.1:8090 $1 $2 $3
kill $MP 2>/dev/null; kill $SP 2>/dev/null
# CPU: jiffies per second (100 = one full core, Linux only); RSS in MB
awk 'NR>8 {c+=$2; n++; if ($3>m) m=$3} END {printf "server cpu avg %.0f%% of one core, peak RSS %d MB\n", c/n, m/1024}' /tmp/cpu.log
