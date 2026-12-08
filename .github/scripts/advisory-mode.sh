#!/usr/bin/env bash
# Template: shared script (.github/scripts/advisory-mode.sh). Copy unchanged.
# Use when: ci.yml in a Node repository, to choose how verify.yml treats fixable advisories.
# Env: EVENT_NAME (github.event_name), BASE_REF (github.base_ref), PRODUCTION_BRANCH (default:
# main, the branch that releases or deploys).
# Requires: the checkout of the pull request's merge commit with fetch-depth: 2.
#
# Writes mode=report to GITHUB_OUTPUT for a pull request into a branch other than the production
# branch that changes no dependency files, and mode=block for everything else. An advisory
# published against unchanged dependencies then warns on unrelated pull requests into an
# undeployed branch, while the production branch, releases, scheduled runs, and every dependency
# change stay gated. When the changed files cannot be listed, the mode is block.
set -euo pipefail

production="${PRODUCTION_BRANCH:-main}"
mode=block
reason="Fixable advisories block on $EVENT_NAME runs."

if [[ "$EVENT_NAME" == pull_request ]]; then
  if [[ -z "${BASE_REF:-}" || "$BASE_REF" == "$production" ]]; then
    reason="Fixable advisories block: this pull request targets $production."
  # The merge commit's first parent is the base branch, so this is exactly what the PR changes.
  elif changed="$(git diff --name-only HEAD^1 HEAD -- pnpm-lock.yaml pnpm-workspace.yaml ':(glob)**/package.json')"; then
    if [[ -z "$changed" ]]; then
      mode=report
      reason="Fixable advisories only warn: this pull request into $BASE_REF changes no dependency files."
    else
      reason="Fixable advisories block: this pull request changes dependency files (${changed//$'\n'/, })."
    fi
  else
    reason='Fixable advisories block: the files this pull request changes could not be listed.'
    echo "::warning::$reason"
  fi
fi

echo "$reason"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "mode=$mode" >>"$GITHUB_OUTPUT"
else
  echo "mode=$mode"
fi
