# Release Operations

Flow Stack publishes to public npm with semantic-release. Versioning, changelog entries, tags, and GitHub releases are generated. Do not edit the version in `package.json` or write `CHANGELOG.md` entries by hand.

## Release Model

Releases run from `main`. Work integrates through `dev` first.

Work pull requests are squash merged, so the pull request title becomes the commit subject, and that subject determines the release once it reaches `main`. A careless title changes what ships. Promotion and sync pull requests use merge commits instead (see [Merge Methods](#merge-methods)).

## Release Classification

| Commit subject                                                      | Result        |
| ------------------------------------------------------------------- | ------------- |
| `feat: ...`                                                         | minor release |
| `fix: ...` or `perf: ...`                                           | patch release |
| `chore(deps): ...`                                                  | patch release |
| `chore(deps-dev): ...`                                              | no release    |
| `ci: ...` or `test: ...`                                            | no release    |
| `chore(release): ...`                                               | no release    |
| `!` in a conventional commit header, or a `BREAKING CHANGE:` footer | major release |

Types such as `docs`, `refactor`, `style`, and `build` do not trigger a release on their own.

The repository keeps an inactive release-rule template beside the active rules in `release.config.mjs`:

```js
// For pre-1.0 projects, uncomment to classify breaking changes as minor releases.
// { breaking: true, release: 'minor' },
```

It is guidance for a future pre-1.0 project, not Flow Stack policy. Do not uncomment it here without a separately reviewed release-policy change.

## Merge Methods

| Pull request                                       | Base   | Merge method | Why                                                                                    |
| -------------------------------------------------- | ------ | ------------ | -------------------------------------------------------------------------------------- |
| Work: features, fixes, CI, docs, Dependabot groups | `dev`  | Squash       | The title becomes the one commit subject that semantic-release classifies              |
| Hotfix                                             | `main` | Squash       | The title is the release subject                                                       |
| Promotion from a `release/*` snapshot              | `main` | Merge commit | `main` gains the `dev` commits themselves, so each is classified by its own subject    |
| Sync from `main`                                   | `dev`  | Merge commit | `dev` gains `main`'s merge and release commits unchanged, so `main` is no longer ahead |

Squashing a promotion or sync pull request replaces its commits with one new commit, so the branches stop sharing history. The release analysis then sees the pull request title instead of the promoted commits, and later promotions and syncs carry the same changes again.

Repository settings back this up: rebase merging is disabled, and a squash merge always takes its subject from the pull request title, even when the pull request has a single commit.

## Promotion

Changes reach `main` through a pull request from a fixed `release/*` snapshot of `dev`, never from `dev` itself, so commits that land on `dev` during review do not join the promotion.

- **Dependency groups** promote automatically through `release/dependencies-<number>` ([Promotion To `main`](./ci.md#promotion-to-main)).
- **Everything else** is promoted manually:
  1. Create the snapshot at the `dev` commit to release: `git push origin <dev-commit>:refs/heads/release/<topic>`.
  2. Open a pull request from `release/<topic>` to `main`. It carries every commit on `dev` up to that point, so review the full diff.
  3. After `Verification` passes, merge it with a merge commit, then delete the branch.
  4. Merge the sync pull request into `dev` with a merge commit ([Back-Merge](#back-merge)).

### Extending a Promotion

When an open promotion must also carry later `dev` commits, fast-forward its branch, with maintainer approval:

1. Confirm the new commit contains the current snapshot: `git merge-base --is-ancestor <branch-commit> <dev-commit>` exits 0.
2. Push without force: `git push origin <dev-commit>:refs/heads/<branch>`. Git rejects the push if it is not a fast-forward.
3. Record the old and new commits in a pull request comment.

Never rebase, reset, or force-push a promotion branch: a rewritten snapshot no longer matches what was reviewed and verified.

## Prerequisites

The release path depends on external configuration that lives outside this repository:

- A GitHub App installed on this repository, exposed as the Actions variable `RELEASE_AUTOMATION_CLIENT_ID` (the App's Client ID, which is not a secret) and the secret `RELEASE_AUTOMATION_PRIVATE_KEY`.
- An `npm` environment restricted to `main`, with no required reviewers and no environment secrets. Approving the pull request into `main` is the release approval, so the release job does not wait for a second one.
- An npm trusted publisher for this repository, workflow `release.yml`, and environment `npm`.

No long-lived npm token exists. Publication authenticates through GitHub OIDC. If publishing fails, fix the trusted publisher configuration; do not add a token.

Setup steps are recorded in the manual configuration runbook of the [CI modernization plan](../plans/flow-stack-ci-modernization-plan.md).

## The Release Path

1. A pull request merges to `main`.
2. `release.yml` runs the reusable verification workflow. Nothing else starts until `Verification` succeeds.
3. The release job runs in the `npm` environment, which only `main` may use and which the npm trusted publisher names. It does not wait for approval: the merged pull request was the approval.
4. A short-lived App token is minted and passed only to semantic-release, using process-scoped Git authentication.
5. semantic-release analyzes commits and, when a release is warranted, publishes to npm with provenance, commits the version and changelog, creates the tag, and publishes the GitHub release.
6. A back-merge pull request from `main` into `dev` is opened so the release commit returns to the integration branch.
7. The docs site deploys to GitHub Pages: from the new tag when a release was published, otherwise from the pushed commit ([GitHub Pages](./ci.md#github-pages)).

If no commit warrants a release, the run publishes nothing; it still deploys the docs.

The release jobs run on the Node version in `.nvmrc`. Pull request verification runs the same release tooling on that version, so an upgrade that the release runtime cannot run fails before it reaches `main`.

The release commit is `chore(release): <version>`, which is classified as non-releasing, so it cannot cause a second release. It does re-trigger the workflow once. That run verifies, then skips the release, back-merge, and Pages jobs, preventing a second release attempt, a duplicate synchronization, and a second deployment of the same tag.

## Dry Run

Use **Actions → Release → Run workflow** from `main` with `dry-run` enabled.

The dry run is mechanically incapable of publishing. It runs in a separate job with no npm environment, no OIDC permission, and no App credentials, and it points semantic-release at a local bare clone with only the analysis plugins loaded. It reports the version that would be released.

## Back-Merge

The post-release sync pull request opens only when `main` is ahead of `dev`. Any open same-repository pull request from `main` to `dev` is the existing synchronization, regardless of the PR's observed head SHA, so the step is a no-op. Merge it promptly so `dev` does not drift.

## Hotfixes

1. Branch from `main`.
2. Open a pull request into `main` with a conventional title, usually `fix: ...`.
3. Merge after `Verification` passes and the release publishes.
4. Merge the resulting sync pull request back into `dev`.

## Failure Recovery

| Failure                                             | Effect                                       | Action                                                                      |
| --------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------- |
| Verification fails                                  | Nothing is published                         | Fix the code and merge again                                                |
| Fixable advisory, audit error, or signature failure | Release blocked before mutation              | Resolve the advisory or add a reviewed override                             |
| App token creation fails                            | No mutation occurs                           | Check App installation, variable, and secret; do not substitute a token     |
| npm OIDC failure                                    | Publish fails with no fallback               | Correct the trusted publisher or environment, then re-run                   |
| Publish succeeded, commit failed                    | npm has the version, `main` lacks the commit | Do not unpublish. Reconcile the repository, then release a corrective patch |
| Promotion branch moved                              | Workflow refuses to overwrite or delete      | Investigate manually; the exact commit is reported in the log               |
| Release job failed after tagging                    | The docs site is not deployed                | Dispatch Pages from `main` with the tag as `ref`                            |

## Rollback Policy

Never unpublish a released version as routine rollback. Use one of:

- a corrective patch release, or
- `npm deprecate` with a message pointing at the fixed version.

Unpublishing breaks consumers and lockfiles.

## App Key Rotation

1. Generate a new private key in the App settings.
2. Replace the `RELEASE_AUTOMATION_PRIVATE_KEY` secret.
3. Confirm the next run that creates an App token succeeds: a release, a dependency release pull request, or a React compatibility pull request. A dry run does not create one.
4. Delete the old key.

Record the owner and rotation date in maintainer records, not in this repository.

## Verifying External Configuration

Non-secret evidence worth confirming after any change to the release path:

- the App's installed repository and permission list;
- the Actions variable and secret names, never their values;
- the `npm` environment branch restriction (`main` only) and that it has no required reviewers;
- the npm trusted publisher repository, workflow, and environment;
- required checks and bypass actors on `main` and `dev`;
- that squash merging and merge commits are enabled, rebase merging is disabled, and squash merges take their subject from the pull request title;
- the actor and checks on the most recent generated pull request;
- the provenance attestation on the most recent published version.
