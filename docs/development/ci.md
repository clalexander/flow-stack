# Continuous Integration

Flow Stack has one authoritative verification contract. Pull requests and releases both call the same reusable workflow, so the commit that publishes to npm passes exactly the checks a reviewer saw.

## Workflow Topology

| Workflow                  | Trigger                                                                       | Purpose                                                       |
| ------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `ci.yml`                  | Pull requests to any branch, pushes to `dev`, a weekly schedule, and dispatch | Thin caller that runs verification for unprivileged changes   |
| `verify.yml`              | `workflow_call` only                                                          | Owns all quality and compatibility checks                     |
| `pages.yml`               | Called by `release.yml`, and manual dispatch                                  | Builds and deploys the docs site and examples to GitHub Pages |
| `release.yml`             | Push to `main`, and manual dispatch                                           | Verifies, publishes or dry-runs, then deploys Pages           |
| `pr-title.yml`            | `pull_request`                                                                | Validates conventional pull request titles                    |
| `react-major-support.yml` | Monthly schedule and manual dispatch                                          | Proposes support for a new React major                        |
| `dependency-release.yml`  | Pushes to `dev`, and manual dispatch                                          | Promotes merged Dependabot groups                             |

`ci.yml` skips draft pull requests; marking a draft ready for review starts verification. Pushes to `main` are verified by `release.yml`, so `ci.yml` does not run on them and each commit is verified once. The weekly run on the default branch reports advisories published against dependencies that did not change. Only pull request runs are cancelled by a newer run, so every `dev` commit gets a result.

### Workflow Rules

Every workflow follows the same rules, and the `Workflows` job enforces them:

- `permissions: {}` at the workflow level; each job grants only what it uses.
- Every action is pinned to a full commit SHA with its version in a comment. Dependabot updates the pins in the workflows and in `.github/actions/*`.
- Jobs run on `ubuntu-24.04` and set `timeout-minutes`.
- No `${{ }}` expressions inside `run:` scripts; values pass through `env:`.
- Logic longer than a few lines lives in `.github/scripts/` (shellchecked) rather than inline, except in jobs without a checkout.
- Every job that installs the workspace uses `.github/actions/setup-workspace`: pnpm from `packageManager` (no Corepack), Node from `.nvmrc` or the matrix, a pnpm cache, and `pnpm install --frozen-lockfile --ignore-scripts`.

The shared actions and scripts (`setup-workspace`, `install-verified-tool`, `run-gate.sh`, `require-clean-tree.sh`, `audit-signatures.sh`, `with-git-auth.sh`, `advisory-mode.sh`) are copies of shared templates. Keep them identical to the templates apart from each template's `# Template:` line, which the copies leave out, and `setup-workspace`'s private-registry step, which this repository has no use for because it never installs from or publishes to AWS CodeArtifact. A diff against the template then shows drift. `.github/zizmor.yml` comes from a template too; it sets zizmor's Dependabot cooldown threshold to this repository's shortest cooldown (2 days), which zizmor would otherwise expect to be 7. The two installs that deliberately bypass the lockfile (the React swap and the consumer install) carry inline zizmor ignores with their reasons.

## The Verification Contract

`verify.yml` runs nine working jobs and one aggregate. Each blocking step runs through `.github/scripts/run-gate.sh`, so a failure adds one error annotation naming the command to run locally, and each Node job ends with a check that it left the working tree clean.

1. **Prepare compatibility matrix** derives the supported React majors from package metadata (`.github/scripts/react-matrix.ts`).
2. **Quality** reports all dependency advisories, blocks on fixable advisories (see [Supply-Chain Audits](#supply-chain-audits) for when they only warn) and on signature failures, then checks formatting, builds, lints, and typechecks. It packs the package and uploads the tarball for the consumer job.
3. **Test** runs typecheck, build, and tests across every supported Node major and React major with `fail-fast: false`. Coverage is not enforced yet ([#114](https://github.com/clalexander/flow-stack/issues/114)); when it is, this step runs `pnpm test:coverage`.
4. **Consumer on the minimum Node version** installs the packed tarball with npm on the exact `engines.node` floor (22.12.0), with React 18 and no development tooling, and imports it. The test tooling needs a newer Node 22, so this job checks the promise consumers rely on.
5. **Examples** builds both Vite example packages.
6. **Docs** builds the documentation site exactly as Pages does (`pnpm docs:build`): it typechecks the docs app, generates the API reference, renders the live demos, and fails on a broken internal link.
7. **Release tooling** runs `semantic-release --version` on the release runtime. semantic-release checks its Node engine range first, so a release-tool upgrade that needs a newer runtime fails here instead of at release time.
8. **Workflows** runs shellcheck on the scripts, actionlint on the workflows, and zizmor (online, so pinned SHAs are checked against their repositories) on the workflows and actions. actionlint, zizmor, and gitleaks are downloaded at pinned versions and checked against SHA-256 checksums in `verify.yml`; Dependabot cannot update those, so change a version and its checksum together.
9. **Secrets** scans the full git history with gitleaks.
10. **Verification** is the stable aggregate. It runs with `if: always()`, writes a table of job results to the run summary, and succeeds only when every other job succeeded, so a failed, cancelled, or skipped job fails the check.

`Verification` is a naming contract with branch protection. Renaming that job breaks required status checks.

Verification has read-only repository permission, receives no secrets, and never mutates remote state.

## GitHub Pages

`pages.yml` publishes [the Flow Stack Pages site](https://clalexander.github.io/flow-stack/). The documentation site is the `@flow-stack/docs` workspace package in `apps/docs`, built with [Astro Starlight](https://starlight.astro.build/) and the Nova theme. Its API reference is generated from the library's TSDoc on every build (`starlight-typedoc`), and its guides embed live demos that import the library source, so the site always documents the commit it was built from. Each example under `examples/` is auto-discovered, built with a `/flow-stack/<example-directory>/` base path, and copied to the matching path (`/basic/`, `/advanced/`) alongside the docs; `.github/scripts/assemble-pages-site.sh` fails if an example directory would overwrite a docs page. Adding a new example directory does not require a workflow change.

### When It Deploys

`release.yml` calls `pages.yml` after its release job, so every push to `main` deploys once its release run succeeds, including docs-only changes that release nothing:

- When the run published a release, Pages builds the new tag (for example `v1.2.3`), so the docs match the package on npm, including the new changelog entry.
- Otherwise it builds the pushed commit.

The release commit's own push skips the release job, and therefore Pages: the previous run already deployed its tag. The `github-pages` environment accepts deployments from `main` only, and every deployment runs from `main`, whichever ref it builds. Deployments share the `pages` concurrency group and are never cancelled.

To redeploy without a push, for example after a release run failed after tagging, use **Actions → Pages → Run workflow** from `main`, optionally with a tag or commit in `ref`. Tags from before the Starlight migration have no `apps/docs` and cannot be built.

Pull requests build the docs and the examples through `verify.yml`; they do not create preview deployments. Repository Pages settings must use **GitHub Actions** as the deployment source.

### Working on the Docs

Run the docs locally with live reload, or build them as CI does:

```bash
pnpm docs:dev
pnpm docs:build
```

Restart `pnpm docs:dev` after adding a page. A running dev server does not pick up content pages created after it started, and they fail with `UnknownContentCollectionError: Unexpected error while rendering`. The production build is not affected.

Pages live in `apps/docs/src/content/docs/`: Markdown, or MDX for pages with components. The sidebar groups pages by folder, ordered by each page's `sidebar.order`. Write internal links with the `/flow-stack/` base, such as `/flow-stack/guides/viewport/`; the link validator checks them on every build. Moved pages keep their old URLs through `redirects` in `apps/docs/astro.config.mjs`.

Live demos are React components in `apps/docs/src/demos/`, rendered with `<LiveExample>`. Pass `source`, a repository-relative path such as `apps/docs/src/demos/QuickStartDemo.tsx`, to show the file that runs the demo below it, with a link to it on GitHub; `LiveExample` lists the files it can show. Sources longer than 60 lines start collapsed and scroll within a capped height. Demos import `flow-stack`, which the docs app resolves to `src/index.ts`, so a library change shows in the docs without a build. The standalone examples stay complete apps for consumers to copy, so a demo may repeat some of their code.

The Examples pages embed the standalone examples themselves. Each `examples/*/src/App.tsx` exports its example as a component (`BasicExample`, `AdvancedExample`) that carries its own font and colors, and `App` renders it full-window. The docs import that component through the `@examples` alias and show the whole file as its source, so there is no second copy to keep in step. The pages pass `autoFocus={false}` until [#128](https://github.com/clalexander/flow-stack/issues/128) is fixed, and link to the standalone apps by their full URL, because a local preview serves only the docs.

The API reference is generated into `apps/docs/src/content/docs/api/`, which is gitignored. Change it by changing the TSDoc in `src/`; `@group` tags put runtime exports under Components, Hooks, and Controller.

Build both examples locally with:

```bash
pnpm run build:examples
```

Build the deployment-shaped examples (with Pages base paths) with:

```bash
node .github/scripts/build-pages-examples.ts
```

## Required Checks

Branch rulesets for `main` (`Production branch`) and `dev` (`Integration branch`) require a pull request, with no required approvals and only merge or squash merges, and these checks from GitHub Actions:

- `Verify / Verification`
- `Validate PR title`

A branch does not need to be up to date with its base before merging. Only the release automation App may bypass, and only on `main`, so it can push the release commit. A separate `Default` ruleset blocks deleting and force-pushing both branches.

Promotion pull requests from `release/*` branches skip `Validate PR title`. A skipped required check counts as passing, so promotions stay mergeable.

GitHub only offers checks that have reported recently. If either is missing when configuring a ruleset, run the workflows on a pull request first.

## Compatibility Sources

React support is declared once, in `peerDependencies.react` in `package.json`. `react-dom` must carry the same range. The matrix job parses that range, so the supported majors are never duplicated in workflow YAML.

Node majors are explicit in the compatibility matrix because a minimum version in `engines.node` does not imply which majors to test.

The project runtime is declared once, in `.nvmrc`. Every job that runs on a single Node version reads it, through `setup-workspace` or `node-version-file`: Prepare compatibility matrix, Quality, Examples, Docs, Release tooling, the release and dry-run jobs, Pages, and the React compatibility watcher. They cannot drift apart, and local version managers such as nvm read the same file. Only the test matrix and the consumer job's floor name Node versions. Do not point `node-version-file` at `package.json`: `engines.node` is the range consumers can use, and setup-node resolves a range to the newest matching version cached on the runner, or else the newest it can download, so the runtime would change with runner images instead of with a commit.

The React compatibility watcher checks npm monthly for a newer React major. When one exists, it updates `peerDependencies` and the README compatibility sentence, then opens a pull request to `dev`. It never edits workflow YAML and never changes `devDependencies`, so local development stays on the current baseline while the matrix exercises the candidate.

## Supply-Chain Audits

Quality runs three distinct steps:

- **Report dependency vulnerabilities** runs `pnpm audit` and never blocks. When it finds advisories or errors, it adds a warning annotation and a run summary entry.
- **Check fixable dependency vulnerabilities** runs `pnpm audit --ignore-unfixable`. It blocks everywhere except on a pull request into a branch other than `main` that changes no `package.json`, `pnpm-lock.yaml`, or `pnpm-workspace.yaml`, where it only warns: an advisory published against dependencies the pull request did not change should not stop unrelated work, and `dev` is not deployed, so it can carry the advisory until the next release, which blocks. The `Advisory mode` job in `ci.yml` decides (`.github/scripts/advisory-mode.sh`), and the step's name says which mode ran. Pull requests into `main`, dependency changes, pushes, the weekly run, and releases always block. When it blocks, advisories with an available resolution and audit errors fail verification; advisories without a resolution do not. This needs pnpm 12.16.0 or later: earlier versions always exit 0, so the step could never fail.
- **Check dependency signatures** runs `npm audit signatures` through `.github/scripts/audit-signatures.sh` and blocks. Registry faults (transport errors such as `ECONNRESET`, `ETIMEDOUT`, `EAI_AGAIN`, `ECONNREFUSED`, or a 5xx response, and invalid registry responses such as `FETCH_ERROR` or invalid JSON) are retried up to three attempts, 15 and 30 seconds apart, each with a warning annotation. When the last attempt fails on an invalid response, the step prints that response for reporting. Any other failure, including an invalid signature or attestation, fails on the first attempt.

Vulnerability auditing and signature verification are separate concerns. Do not merge them or rename one to describe the other.

Unfixable advisories still require review for exposure and possible mitigation, dependency removal, or replacement. Passing verification is not evidence that the dependency graph has no known vulnerabilities.

Resolve a transitive advisory with the first option that works:

1. Refresh the lockfile within the existing ranges with `pnpm audit --fix=update`. It also raises every direct dependency's `package.json` range to its locked version. That is a separate change, so revert it together with the matching `specifier` lines in `pnpm-lock.yaml`.
2. When no allowed range reaches a patched version, add a security floor to `overrides` in `pnpm-workspace.yaml`: a patched minimum such as `^7.30.1`, never an exact pin, with a comment naming the advisories and when to remove the floor. Exact pins freeze a version, so later advisories against it stay unfixed.
3. When no compatible fix exists, add the advisory ID to `audit.ignore` in `pnpm-workspace.yaml`, with a comment giving the exposure and the removal condition. Each entry is an accepted risk.

Run locally, `pnpm audit --ignore-unfixable` also adds the advisories it skips to `audit.ignore`. Review that edit rather than committing it as is.

## Dependency Automation

Dependabot targets `dev` and produces at most two routine pull requests:

| Ecosystem        | Group              | Title scope                        | Open PR limit |
| ---------------- | ------------------ | ---------------------------------- | ------------- |
| npm              | `npm-dependencies` | `chore(deps)` or `chore(deps-dev)` | 1             |
| `github-actions` | `github-actions`   | `ci(deps)`                         | 1             |

The npm group keeps Dependabot's own scope. A group containing a production dependency is `chore(deps)` and releases a patch; a development-only group is `chore(deps-dev)` and intentionally releases nothing.

Compatibility holds live in two places and mean different things:

- `.github/dependabot.yml` ignores React majors and specific unsupported version ranges. These entries support version bounds.
- `pnpm-workspace.yaml` lists package names under `update.ignoreDeps`. These entries have no version granularity and apply only to a bare `pnpm update`.

Dependabot reads `.github/dependabot.yml` from the default branch. Changes to grouping take effect only after they land there.

### Release Age

Newly published versions wait before they can enter the lockfile:

- Dependabot `cooldown` delays version updates. npm updates wait 3 days by default: 7 for majors, 3 for minors, and 2 for patches. GitHub Actions updates wait 3 days. A cooldown covers only the dependency being updated, and never security updates.
- `minimumReleaseAge: 2880` in `pnpm-workspace.yaml` requires every resolved version, including transitive ones, to be at least 2 days old, matching the shortest cooldown. Because it is set explicitly, pnpm enforces it strictly: when no old-enough version satisfies a range, installation fails instead of falling back to a newer one.

An exception goes in `minimumReleaseAgeExclude` as an exact version, with a comment giving the reason (typically a security fix that cannot wait). Never exclude a package by name alone.

### Promotion To `main`

Merging either grouped pull request into `dev` pushes its squash commit, and `dependency-release.yml` runs on that push. It looks up the pull request that produced the commit (`.github/scripts/find-dependency-group-pr.sh`) and continues only for a merged Dependabot group pull request from this repository. Then it (`.github/scripts/open-dependency-release-pr.sh`):

1. verifies the merge commit is contained in `dev` and not already contained in `main`;
2. creates `release/dependencies-<source PR number>` at that exact merge commit;
3. opens a draft pull request to `main` whose title mirrors the source scope.

The promotion branch is a fixed snapshot of `dev` at the merge commit. It contains every commit on `dev` at that point, not only the dependency updates, so review the full diff.

An existing branch at an unexpected commit is a hard failure rather than an overwrite. After the promotion pull request merges, the repository setting "Automatically delete head branches" deletes the branch.

To retry a promotion, run the workflow manually with the number of the merged group pull request.

Security updates that GitHub cannot fold into a group use per-dependency branches. Those are intentionally not promoted automatically and require a manual promotion pull request.

## Generated Pull Request Identity

Automated pull requests are created with a GitHub App installation token, not the default workflow token, so they trigger normal checks. Tokens are minted immediately before the step that needs them and are never persisted by checkout.

`dependency-release.yml` runs on `push` to `dev` rather than `pull_request_target`. Since 2026-12-02, GitHub blocks `pull_request_target` in public repositories unless an Actions policy allows it, and a run triggered by Dependabot under `pull_request` cannot read Actions secrets. A push run reads the App key, runs only code already on `dev`, and passes every pull request value through the environment rather than interpolating it into a shell command.

## Local Equivalents

`pnpm verify` runs the code checks of the Quality and Test jobs in the same order: `format:check`, `build`, `lint`, `typecheck`, and `test`. The audits, the examples, the docs build, and the workflow and secret scans run only in CI; run `pnpm docs:build` locally after changing the docs or TSDoc. See [the development guide](./README.md) for the fix commands.
