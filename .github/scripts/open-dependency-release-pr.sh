#!/usr/bin/env bash
# Opens the draft promotion pull request for a merged Dependabot group: creates BRANCH at the
# group's merge commit on dev (a fixed snapshot) and opens a pull request from it into main whose
# title mirrors the group's scope, so the release classifies it the same way. Refuses an
# unrecognized group, a merge commit dev does not contain, or a branch at another commit.
# Env: BRANCH, GH_TOKEN (the App token), HEAD_REF, MERGE_SHA, REPO (owner/name), SOURCE_PR (URL),
# SOURCE_TITLE.
set -euo pipefail

case "$HEAD_REF" in
  dependabot/npm_and_yarn/dev/npm-dependencies-*)
    ecosystem='npm'
    group='npm-dependencies'
    ;;
  dependabot/github_actions/dev/github-actions-*)
    ecosystem='github-actions'
    group='github-actions'
    ;;
  *)
    echo "Refusing an unrecognized Dependabot group branch: $HEAD_REF" >&2
    exit 1
    ;;
esac

# The promotion title mirrors the source scope so release classification is preserved.
case "$ecosystem ${SOURCE_TITLE%%:*}" in
  'npm chore(deps)')
    release_title='chore(deps): release dependency updates'
    ;;
  'npm chore(deps-dev)')
    release_title='chore(deps-dev): release development dependency updates'
    ;;
  'github-actions ci(deps)')
    release_title='ci(deps): release github actions updates'
    ;;
  *)
    echo "Refusing $HEAD_REF because its title scope is not valid for the $ecosystem group: $SOURCE_TITLE" >&2
    exit 1
    ;;
esac

if [[ ! "$MERGE_SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Refusing to promote without a resolved merge commit." >&2
  exit 1
fi

dev_status="$(gh api "repos/$REPO/compare/$MERGE_SHA...dev" --jq '.status')"
if [[ "$dev_status" != 'identical' && "$dev_status" != 'ahead' ]]; then
  echo "Refusing to promote $MERGE_SHA because dev does not contain it ($dev_status)." >&2
  exit 1
fi

main_status="$(gh api "repos/$REPO/compare/main...$MERGE_SHA" --jq '.status')"
if [[ "$main_status" == 'identical' || "$main_status" == 'behind' ]]; then
  echo "main already contains $MERGE_SHA; there is nothing to promote."
  exit 0
fi

refs="$(gh api "repos/$REPO/git/matching-refs/heads/$BRANCH")"
existing_sha="$(jq -r --arg ref "refs/heads/$BRANCH" \
  '[.[] | select(.ref == $ref)][0].object.sha // empty' <<<"$refs")"
if [[ -n "$existing_sha" && "$existing_sha" != "$MERGE_SHA" ]]; then
  echo "Refusing to reuse $BRANCH because it points at $existing_sha instead of $MERGE_SHA." >&2
  exit 1
fi

owner="${REPO%%/*}"
matching_prs="$(gh api \
  --method GET \
  "repos/$REPO/pulls" \
  -f state=open \
  -f base=main \
  -f head="$owner:$BRANCH")"
valid_pr_count="$(jq \
  --arg repo "$REPO" \
  --arg branch "$BRANCH" \
  --arg sha "$MERGE_SHA" \
  '[.[] | select(.head.repo.full_name == $repo and .head.ref == $branch and .head.sha == $sha)] | length' \
  <<<"$matching_prs")"
if [[ "$valid_pr_count" -gt 0 ]]; then
  echo "A promotion PR for $BRANCH at $MERGE_SHA already exists."
  exit 0
fi

if [[ -z "$existing_sha" ]]; then
  gh api \
    --method POST \
    "repos/$REPO/git/refs" \
    -f ref="refs/heads/$BRANCH" \
    -f sha="$MERGE_SHA" \
    >/dev/null
fi

pr_url="$(gh pr create \
  --repo "$REPO" \
  --base main \
  --head "$BRANCH" \
  --draft \
  --title "$release_title" \
  --body "Promotes \`dev\` at \`$MERGE_SHA\`, the fixed snapshot taken when the \`$ecosystem\` \`$group\` updates in $SOURCE_PR merged.

This snapshot contains every commit on \`dev\` at that point, not only the dependency updates, and it does not follow later \`dev\` commits. Review the full diff, then mark it ready for review and merge it to release.")"
echo "Created $ecosystem promotion PR $pr_url from $BRANCH at $MERGE_SHA to main."
