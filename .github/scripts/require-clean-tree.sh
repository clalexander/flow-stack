#!/usr/bin/env bash
# Template: shared script (.github/scripts/require-clean-tree.sh). Copy unchanged.
# Use when: the last step of every Node job in verify.yml.
# Usage: bash .github/scripts/require-clean-tree.sh [path-a-known-step-writes ...]
#
# Fails when the job changed any tracked file, or created an untracked file that .gitignore does
# not cover, outside the paths given. Each excluded path needs a comment at the call site naming
# the step that writes it. Runs locally too: the summary is written only inside GitHub Actions.
set -euo pipefail

pathspec=(.)
for excluded in "$@"; do
  pathspec+=(":(exclude)$excluded")
done

changed="$(git status --porcelain -- "${pathspec[@]}")"
if [[ -z "$changed" ]]; then
  echo 'The working tree is unchanged.'
  exit 0
fi

echo '::error::This job changed the working tree. Run the same command locally and commit the result, or gitignore the generated path.'
echo "$changed"
echo '::group::Diff of changed tracked files'
git --no-pager diff -- "${pathspec[@]}"
echo '::endgroup::'

if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  {
    echo '### Working tree changed'
    echo
    echo '```text'
    echo "$changed"
    echo '```'
  } >>"$GITHUB_STEP_SUMMARY"
fi
exit 1
