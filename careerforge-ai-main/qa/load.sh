set -eu
mkdir -p qa/results
unset HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy WS_PROXY WSS_PROXY ws_proxy wss_proxy NODE_USE_ENV_PROXY
if (echo >/dev/tcp/127.0.0.1/9011) 2>/dev/null; then echo "Port 9011 in use"; exit 1; fi
java -XX:ActiveProcessorCount=4 -jar "${DB_JAR:?Set DB_JAR to Firebase RTDB emulator jar}" --host 127.0.0.1 --port 9011 >qa/results/db$1 2>&1 & j=$!
trap 'kill $j ${s:-} || true' EXIT
for i in {1..25}; do curl -s -o /dev/null 'http://127.0.0.1:9011/.json?ns=demo-cf' && break; sleep 1; done
node qa/server.mjs --$1 >qa/results/server$1 2>&1 & s=$!
for i in {1..35}; do grep -q ready qa/results/server$1 && break; kill -0 $s || exit 1; sleep 1; done
k6 run -q --no-usage-report --summary-export=qa/results/load$1.json qa/load.js >qa/results/res$1 2>&1
