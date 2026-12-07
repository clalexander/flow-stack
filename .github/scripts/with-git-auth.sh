#!/usr/bin/env bash
# Template: shared script (.github/scripts/with-git-auth.sh). Copy unchanged.
# Use when: a release step pushes commits or tags (version commits, changelogs, tags).
# Usage: GH_TOKEN=<release token> bash .github/scripts/with-git-auth.sh <command> [args...]
#
# Runs the command with GH_TOKEN as git's HTTPS credential for github.com, passed through
# GIT_CONFIG_* environment variables. Checkout uses persist-credentials: false, so the token
# exists only in this process and nothing is written to .git/config.
set -euo pipefail

if [[ -z "${GH_TOKEN:-}" ]]; then
  echo '::error::GH_TOKEN is empty. Pass the release token (for example the GitHub App token) to this step.'
  exit 1
fi
if (($# == 0)); then
  echo '::error::with-git-auth.sh needs a command to run.'
  exit 1
fi

git_auth="$(printf 'x-access-token:%s' "$GH_TOKEN" | base64 -w 0)"
# Only the Actions runner consumes this line; anywhere else it would print the credential.
if [[ "${GITHUB_ACTIONS:-}" == true ]]; then echo "::add-mask::$git_auth"; fi
export GIT_CONFIG_COUNT=1
export GIT_CONFIG_KEY_0=http.https://github.com/.extraheader
export GIT_CONFIG_VALUE_0="AUTHORIZATION: basic $git_auth"

exec "$@"
