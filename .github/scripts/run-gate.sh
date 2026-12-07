#!/usr/bin/env bash
# Template: shared script (.github/scripts/run-gate.sh). Copy unchanged.
# Use when: every blocking step that runs a root script in a job that checks out the repository.
# Usage: bash .github/scripts/run-gate.sh <command> [args...]
# Env: GATE_HINT (optional): how to fix the failure, added to the error.
#
# Runs the command unchanged (its own output and annotations still appear) and, when it fails,
# adds one error annotation that names the command to reproduce locally. The exit code passes
# through, so the step still fails.
set -euo pipefail

if (($# == 0)); then
  echo '::error::run-gate.sh needs a command to run.'
  exit 1
fi

status=0
"$@" || status=$?
if ((status != 0)); then
  echo "::error title=$1 failed::'$*' exited with code $status. Reproduce locally with: $*.${GATE_HINT:+ $GATE_HINT}"
fi
exit "$status"
