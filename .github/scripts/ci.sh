#!/usr/bin/env bash
# Single place where the checks are defined (job `ci` and the hooks in .claude/).
# Usage: ci.sh [install|quick|full]   Exit: 0 ok, 1 check failed, 2 bad usage.
set -euo pipefail

MODE="${1:-full}"
case "$MODE" in install|quick|full) ;; *) echo "usage: $0 [install|quick|full]" >&2; exit 2 ;; esac
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

if [[ $MODE == install ]]; then
  npm ci --no-audit --no-fund
  exit 0
fi

[[ -d node_modules ]] || npm ci --no-audit --no-fund
for f in *.sh; do bash -n "$f"; done
npm test
echo "ci.sh $MODE: ok"
