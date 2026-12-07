#!/usr/bin/env bash
# Asks the site whether it is up: the health check and the home page. A scheduled workflow
# runs it, and a failed run is what tells the owner. It sends two plain GET requests and
# prints only a path and a status, never what the site answered.
set -uo pipefail

base="${1:-}"
[[ -n $base ]] || { echo "usage: uptime.sh <address of the site>"; exit 2; }

body=$(mktemp)
trap 'rm -f "$body"' EXIT
failed=0

# Prints the status of a path and leaves its body in the file; 000 when nothing answered.
ask() {
  curl --silent --output "$body" --write-out '%{http_code}' --max-time 20 \
    --user-agent 'synopsia-uptime (+https://github.com/malenitaa/synopsia)' "$base$1" || true
}

status=$(ask /health)
if [[ $status != 200 ]]; then
  echo "down: /health answered $status"
  failed=1
elif [[ $(cat "$body") != ok ]]; then
  echo "down: /health answered 200 with an unexpected body"
  failed=1
fi

status=$(ask /)
if [[ $status != 200 ]]; then
  echo "down: the home page (/) answered $status"
  failed=1
elif ! grep --quiet synopsia "$body"; then
  echo "down: the home page (/) answered 200 but it is not the site"
  failed=1
fi

[[ $failed == 0 ]] && echo "up: /health and the home page answer"
exit "$failed"
