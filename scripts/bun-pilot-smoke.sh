#!/usr/bin/env bash
# Run against an already-started pilot server with the demo seed loaded. Checks HTTP behavior
# only; `bun run check:bun-runtime` checks that dev, build and start run on Bun.
set -euo pipefail

base_url=${1:-http://localhost:3000}
body=$(mktemp)
trap 'rm -f "$body"' EXIT

check() {
  local path=$1 expected_status=$2 expected_body=$3 status
  shift 3
  status=$(curl -sS --max-time 30 -o "$body" -w '%{http_code}' "$@" "$base_url$path")
  if [[ "$status" != "$expected_status" ]] || ! grep -Fq "$expected_body" "$body"; then
    printf '%s: expected HTTP %s with %s, got HTTP %s\n' \
      "$path" "$expected_status" "$expected_body" "$status" >&2
    return 1
  fi
  printf '%s: HTTP %s OK\n' "$path" "$status"
}

check / 200 'Duck Marketplace'
check /products 200 'Sample Seller'
check /api/graphql 200 '{"data":{"hello":"Hello from Duck GraphQL!"}}' \
  -H 'Content-Type: application/json' --data '{"query":"{ hello }"}'
check /api/protected 401 '{"error":"Unauthorized"}'
