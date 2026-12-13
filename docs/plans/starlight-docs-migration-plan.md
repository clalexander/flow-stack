# Starlight Docs Migration Plan

> Status: IMPLEMENTED, IN REVIEW
>
> Plan version: 1.0
>
> Revision: 3
>
> Last updated: 2026-12-13
>
> Repository/workspace: `clalexander/flow-stack`
>
> Branch: `docs/starlight-migration`, from `dev`
>
> Baseline commit: `b2b83fd5` (`ci: drop the unused CodeArtifact registry action (#127)`)
>
> Working tree: Clean at planning baseline
>
> Canonical location: `docs/plans/starlight-docs-migration-plan.md`
>
> Current phase: All phases implemented in one pull request into `dev`, awaiting maintainer review
>
> Implementation authorization: Granted on 2026-12-13 ("You are authorized to begin. Take this as far as you can, but no further than a PR for me to review.")
>
> Supersedes: None

## Purpose

Replace the Jekyll and Just the Docs site in `docs/site/` with an Astro Starlight site that embeds live examples in its pages, generates as much of its content as the framework allows, and deploys whenever `main` changes.

## Intent and Goals

### Intent

The published docs should show the library working, not only describe it, and should never fall behind the code on `main`.

### Goals

1. Embed interactive examples directly in the guides.
2. Generate the API reference from the library's TSDoc instead of maintaining it by hand.
3. Give the site a modern look with light and dark modes.
4. Deploy on every push to `main`: from the release tag when the push publishes a release, otherwise from the pushed commit.
5. Keep GitHub Pages hosting and the published URLs of the standalone examples.

### Success Outcomes

- Every guide that teaches a behavior has a live demo of it, with the demo's own source on the page.
- The API reference changes only through TSDoc in `src/`.
- A pull request that breaks the docs build or an internal link fails `Verify / Verification`.

## Scope

### In Scope

- A new workspace package, `@flow-stack/docs`, in `apps/docs`.
- Content migration of every `docs/site/` page, reorganized into Starlight sections.
- Live demos for the quick start, core concepts, transitions, and guards.
- A generated API reference, with comment-only TSDoc improvements where the generated pages would mislead.
- CI: a docs build in `verify.yml`, a reusable `pages.yml`, and a Pages deployment in `release.yml`.
- Maintainer documentation updates.

### Out of Scope

- Library behavior changes. The focus-on-mount defect found during the migration is tracked in [#128](https://github.com/clalexander/flow-stack/issues/128).
- Pull request preview deployments.
- Versioned docs (one site per major).

### Deferred Possibilities

- Per-version docs once a second major exists.
- Interactive props playgrounds for the viewport.

## Planning Baseline

- `docs/site/` held 19 Markdown pages built by `actions/jekyll-build-pages` with a pinned Just the Docs remote theme. Its five type pages restated the TSDoc by hand.
- `pages.yml` ran on every push to `main`, so it deployed the merge commit before semantic-release had added the new changelog entry.
- Liquid stripped `{{ … }}` from code samples on three pages ([#129](https://github.com/clalexander/flow-stack/issues/129)).
- The examples were reachable only as separate apps at `/flow-stack/basic/` and `/flow-stack/advanced/`.

## Requirement Sources

- The maintainer's requests of 2026-12-13 (three messages) and the decisions recorded below.
- `docs/development/ci.md` and the workflow rules it documents.
- The repository's always-on rules: environment safety, version control, GitHub identity, and development rules.

## Active Requirements

### Functional Requirements

- R1. The docs app lives at `apps/docs` as a workspace package.
- R2. Live examples are embedded in docs pages; the standalone examples stay complete, ready-to-copy apps, and content may repeat between them.
- R3. Use as much automatic Starlight content as possible, replacing hand-written pages where the framework fits better.
- R4. Use the Nova community theme (`starlight-theme-nova`), with dark mode.
- R5. Old URLs keep working.
- R6. Demos pass `autoFocus={false}` until #128 is fixed, each with a comment pointing back to the issue.

### Security and Operational Requirements

- R7. Hosted on GitHub Pages, deployed automatically, built from the release tag when a release is published.
- R8. Docs-only changes on `main` deploy too: the site reflects `main` whenever the code or docs change.
- R9. Workflows keep the repository's rules: least-privilege permissions, SHA-pinned actions, no `${{ }}` in `run:`, never-cancelled deployments.
- R10. Every docs dependency is a devDependency of a private package, so Dependabot groups stay `chore(deps-dev)` and release nothing.

### Testing and Validation Requirements

- R11. The docs build typechecks the docs app, renders every demo on the server, and validates internal links.
- R12. The docs build runs on every pull request through `verify.yml`.
- R13. The build is proven from a clean, CI-style install, not only from a developer's `node_modules`.

### Process Requirements

- R14. Work on a new branch, with the plan under `docs/plans/`.
- R15. Stop at a pull request into `dev` for the maintainer's review.

## Settled Design Decisions

| ID      | Decision                                                                                                                                                                                                                                                                       | Reason                                                                                                                                                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| DEC-001 | Astro Starlight with `starlight-theme-nova`, plus an indigo accent in `apps/docs/src/styles/theme.css`                                                                                                                                                                         | Maintainer choice (R4); Nova is monochrome by default, and the accent ties the demos to the site                                                                                                                                           |
| DEC-002 | Demos import `flow-stack`, aliased to `src/index.ts`                                                                                                                                                                                                                           | The docs show the commit they were built from, with no library build first                                                                                                                                                                 |
| DEC-003 | `LiveExample` renders the demo and, with `source`, the demo file itself through Nova's `CodeFile`                                                                                                                                                                              | The code on the page is the code that runs, so it cannot drift                                                                                                                                                                             |
| DEC-004 | API reference generated by `starlight-typedoc` into a gitignored folder; `@group` tags order runtime exports                                                                                                                                                                   | Replaces five hand-maintained type pages (R3)                                                                                                                                                                                              |
| DEC-005 | The old type pages' curated notes move into TSDoc (reserved action options, read-only state snapshots) or into the guides (type conventions)                                                                                                                                   | Keeps that guidance in the generated reference                                                                                                                                                                                             |
| DEC-006 | Sections: Getting started, Guides, Resources, API reference. Transitions get their own guide                                                                                                                                                                                   | Starlight's autogenerated sidebar; transitions had no page of their own                                                                                                                                                                    |
| DEC-007 | `pages.yml` becomes reusable; `release.yml` calls it after the release job with `ref: needs.release.outputs.tag \|\| github.sha`                                                                                                                                               | One deployment per push to `main`, from the tag when one was published (R7, R8); the run stays on `main`, so the `github-pages` rule holds                                                                                                 |
| DEC-008 | The release commit's own push deploys nothing                                                                                                                                                                                                                                  | Its release job is skipped, and the previous run already deployed its tag                                                                                                                                                                  |
| DEC-009 | Install commands use Starlight `Tabs` rather than Nova's `CodePackageManagers`                                                                                                                                                                                                 | `CodePackageManagers` imports `parse5` at render time, and pnpm does not link it for the docs app, so prerendering could not resolve it                                                                                                    |
| DEC-011 | The Examples section embeds the standalone examples' own components, one page each: `examples/*/src/App.tsx` exports `BasicExample` and `AdvancedExample` with an optional `autoFocus` prop, and `App` renders them full-window. Pages link to the standalone apps by full URL | Maintainer request in review: examples presented within the docs, without a second copy (revision 3 replaced the docs copies of revision 2). The prop lets the docs pass `autoFocus={false}` for #128; full URLs work from a local preview |
| DEC-012 | `LiveExample` shows sources in a native disclosure, collapsed above 60 lines, height-capped when open, with a GitHub link; sources load through `import.meta.glob` with repository-relative paths                                                                              | #132: long sources such as the advanced example overwhelmed the page; Nova's code components cannot collapse                                                                                                                               |
| DEC-010 | Keep `astro` at `^7.5.0` despite an unmet `@astrojs/markdown-satteri` peer from `@astrojs/mdx`                                                                                                                                                                                 | Starlight 0.43, Nova, and the link validator pin the 0.4 line; pinning Astro lower does not resolve it, and the build is unaffected                                                                                                        |

## Target Architecture

- `apps/docs/`: Astro config (`astro.config.mjs`), content in `src/content/docs/`, demos in `src/demos/`, `LiveExample` in `src/components/`, brand CSS in `src/styles/`.
- `verify.yml` `docs` job: `pnpm docs:build`, then the clean-tree guard.
- `pages.yml`: build docs, build examples, assemble (`assemble-pages-site.sh`, which fails on a path collision), upload, deploy.
- `release.yml`: the release job records the tag that semantic-release pushed; the `pages` job deploys it.

## Phases

All phases shipped in one pull request, as authorized.

### Phase 1: Docs App and Theme

Workspace package, Starlight and Nova configuration, redirects for every old URL, brand accent, favicon. Status: done.

### Phase 2: Content and Live Demos

Pages migrated; demos for the quick start, core concepts (toolbar outside the viewport), transitions (preset picker), and guards (unsaved-changes guard); the changelog page renders `CHANGELOG.md`. Revisions 2 and 3: an Examples section with an overview and one page per example, each embedding the standalone app's exported component, and collapsible sources (#132). Status: done.

### Phase 3: Generated API Reference

`starlight-typedoc` wired in; `@group` tags on the eight runtime exports; reserved-option and read-only-state notes in TSDoc. Status: done.

### Phase 4: CI and Deployment

`docs` job in `verify.yml`; reusable `pages.yml`; `pages` job in `release.yml`; collision check in `assemble-pages-site.sh`. Status: done, pending the first run on `main`.

### Phase 5: Removal and Documentation

`docs/site/` deleted; `docs/README.md`, `docs/development/ci.md`, `docs/development/release.md`, `README.md`, and `CONTRIBUTING.md` updated. Status: done.

## Validation Protocol

Run from the repository root:

1. `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm build:examples`.
2. `pnpm docs:build`: typecheck, 96 pages, Pagefind index, and "All internal links are valid".
3. The same docs build in a copy of the tree with a fresh `pnpm install --frozen-lockfile --ignore-scripts` (R13).
4. Redirect pages in `apps/docs/dist` point at `/flow-stack/...` targets.
5. After merge to `main`: the Pages job deploys, the live demos work in both color modes, and the release commit's run skips Pages.

## Follow-Ups

- [#128](https://github.com/clalexander/flow-stack/issues/128): once fixed, remove `autoFocus={false}` from the demos (search for `TODO(#128)`) and the caution in the accessibility guide.
- Revisit DEC-010 when Starlight moves to `@astrojs/markdown-satteri` 0.5.
