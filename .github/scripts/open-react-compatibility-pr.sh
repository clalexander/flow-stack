#!/usr/bin/env bash
# Opens the React compatibility pull request that react-major-support.yml prepares: commits the
# updated package.json and README.md on BRANCH from the checked-out dev, pushes it with the App
# token, and opens a PR into dev. Refuses when dev moved or BRANCH holds unexpected work.
# Env: APP_SLUG, BRANCH, CANDIDATE_REACT_MAJOR, GH_TOKEN (the App token), LATEST_REACT_VERSION,
# REPO (owner/name).
set -euo pipefail

if [[ ! "$CANDIDATE_REACT_MAJOR" =~ ^[0-9]+$ ]]; then
  echo "Refusing an invalid React major: $CANDIDATE_REACT_MAJOR" >&2
  exit 1
fi

base_sha="$(git rev-parse HEAD)"
remote_dev_sha="$(gh api "repos/$REPO/git/ref/heads/dev" --jq '.object.sha')"
if [[ "$base_sha" != "$remote_dev_sha" ]]; then
  echo "Refusing to create $BRANCH because dev moved from $base_sha to $remote_dev_sha." >&2
  exit 1
fi

git switch --create "$BRANCH" "$base_sha"
git add package.json README.md
if git diff --cached --quiet; then
  echo "The updater reported a change but produced no staged compatibility files." >&2
  exit 1
fi

git \
  -c user.name="${APP_SLUG}[bot]" \
  -c user.email="${APP_SLUG}[bot]@users.noreply.github.com" \
  commit -m "feat(react): add React ${CANDIDATE_REACT_MAJOR} compatibility candidate"

generated_sha="$(git rev-parse HEAD)"
generated_tree="$(git rev-parse 'HEAD^{tree}')"
refs="$(gh api "repos/$REPO/git/matching-refs/heads/$BRANCH")"
existing_sha="$(jq -r --arg ref "refs/heads/$BRANCH" \
  '[.[] | select(.ref == $ref)][0].object.sha // empty' <<<"$refs")"

if [[ -n "$existing_sha" ]]; then
  existing_commit="$(gh api "repos/$REPO/git/commits/$existing_sha")"
  existing_parent="$(jq -r '.parents[0].sha // empty' <<<"$existing_commit")"
  existing_tree="$(jq -r '.tree.sha' <<<"$existing_commit")"
  if [[ "$existing_parent" != "$base_sha" || "$existing_tree" != "$generated_tree" ]]; then
    echo "Refusing to overwrite $BRANCH at unexpected commit $existing_sha." >&2
    exit 1
  fi
  branch_sha="$existing_sha"
else
  gh api \
    --method POST \
    "repos/$REPO/git/refs" \
    -f ref="refs/heads/$BRANCH" \
    -f sha="$base_sha" \
    >/dev/null

  bash .github/scripts/with-git-auth.sh git push origin "HEAD:refs/heads/$BRANCH"
  branch_sha="$generated_sha"
fi

owner="${REPO%%/*}"
matching_prs="$(gh api \
  --method GET \
  "repos/$REPO/pulls" \
  -f state=open \
  -f base=dev \
  -f head="$owner:$BRANCH")"
valid_pr_count="$(jq \
  --arg repo "$REPO" \
  --arg branch "$BRANCH" \
  --arg sha "$branch_sha" \
  '[.[] | select(.head.repo.full_name == $repo and .head.ref == $branch and .head.sha == $sha)] | length' \
  <<<"$matching_prs")"
if [[ "$valid_pr_count" -gt 0 ]]; then
  echo "React compatibility PR already exists for $BRANCH at $branch_sha."
  exit 0
fi

pr_url="$(gh pr create \
  --repo "$REPO" \
  --base dev \
  --head "$BRANCH" \
  --title "feat(react): add React ${CANDIDATE_REACT_MAJOR} compatibility candidate" \
  --body "React ${LATEST_REACT_VERSION} is available on npm. This PR updates Flow Stack's peer dependency range and compatibility documentation to evaluate React ${CANDIDATE_REACT_MAJOR} support.

Merge this only after the compatibility matrix passes and the public API/runtime behavior is verified.")"
echo "Created React compatibility PR $pr_url from $BRANCH at $branch_sha to dev."
