#!/usr/bin/env bash
# Finds the merged Dependabot group pull request that dependency-release.yml promotes, and writes
# its details to GITHUB_OUTPUT (number, url, title, head-ref, merge-sha). Writes nothing when there
# is none, so the workflow's later steps skip.
# - push to dev: the pull request whose merge commit is the pushed commit (PUSHED_SHA).
# - workflow_dispatch: the pull request number given (PR_NUMBER), to retry a promotion.
# Only a merged pull request into dev, opened by Dependabot from a branch of this repository for
# the npm-dependencies or github-actions group, qualifies.
# Env: GH_TOKEN, REPO (owner/name), EVENT_NAME, PUSHED_SHA, PR_NUMBER (workflow_dispatch only).
set -euo pipefail

# $repo and $sha are jq variables (passed with --arg), not shell expansions.
# shellcheck disable=SC2016
group_pr='select(.merged_at != null and .base.ref == "dev"
  and .user.login == "dependabot[bot]" and .head.repo.full_name == $repo
  and (.head.ref | startswith("dependabot/npm_and_yarn/dev/npm-dependencies-")
    or startswith("dependabot/github_actions/dev/github-actions-")))'

if [[ "$EVENT_NAME" == workflow_dispatch ]]; then
  if [[ ! "${PR_NUMBER:-}" =~ ^[0-9]+$ ]]; then
    echo "::error::Give the number of a merged Dependabot group pull request."
    exit 1
  fi
  candidates="[$(gh api "repos/$REPO/pulls/$PR_NUMBER")]"
else
  # The squash merge of a pull request is the commit pushed to dev.
  candidates="$(gh api "repos/$REPO/commits/$PUSHED_SHA/pulls")"
  group_pr="$group_pr | select(.merge_commit_sha == \$sha)"
fi

match="$(jq -c --arg repo "$REPO" --arg sha "${PUSHED_SHA:-}" "[.[] | $group_pr][0] // empty" <<<"$candidates")"
if [[ -z "$match" ]]; then
  echo 'No merged Dependabot group pull request to promote.'
  if [[ "$EVENT_NAME" == workflow_dispatch ]]; then
    echo "::error::Pull request #$PR_NUMBER is not a merged Dependabot group pull request into dev."
    exit 1
  fi
  exit 0
fi

{
  echo "number=$(jq -r '.number' <<<"$match")"
  echo "url=$(jq -r '.html_url' <<<"$match")"
  echo "title=$(jq -r '.title' <<<"$match")"
  echo "head-ref=$(jq -r '.head.ref' <<<"$match")"
  echo "merge-sha=$(jq -r '.merge_commit_sha' <<<"$match")"
} >>"$GITHUB_OUTPUT"
echo "Promoting $(jq -r '"#\(.number): \(.title)"' <<<"$match")."
