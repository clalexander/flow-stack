# Development

Operational documentation for building, verifying, and releasing Flow Stack.

## Contents

- [Continuous integration](./ci.md): workflow topology, the required checks, the compatibility matrix, example builds, the docs site and its Pages deployment, supply-chain audits, and dependency automation.
- [Release operations](./release.md): release classification, prerequisites, the release path, recovery, and rollback.
- [CI modernization plan](../plans/flow-stack-ci-modernization-plan.md): the initiative record describing why the current automation exists.

## Toolchain

- Node: `engines.node` is `>=22.12.0`. Continuous integration tests on Node 22, 24, and 26, and loads the packed package on exactly 22.12.0. `.nvmrc` names Node 26: the runtime of every single-version CI job, including releases, and the recommended local version.
- pnpm: pinned by `packageManager`. Use `corepack enable` rather than installing pnpm globally.
- `pnpm-lock.yaml` is the authoritative lockfile. An ignored `package-lock.json` may exist locally and is not used.

## Local Quality Gates

Run the code checks continuous integration runs, in the same order:

```powershell
pnpm verify
```

It runs `format:check`, `build`, `lint`, `typecheck`, and `test`. `pnpm test:coverage` reports coverage against the thresholds in `vitest.config.ts`; CI does not enforce them yet ([#114](https://github.com/clalexander/flow-stack/issues/114)).

`tsconfig.json` is the one TypeScript project for type checking, linting, and editors: the library, the tests and their config, the build config, and the CI scripts in `.github/scripts/`. `pnpm typecheck` runs `tsc --noEmit` on it, and ESLint finds it through `projectService`, so a TypeScript file outside it is a lint error. The scripts run directly in Node, which needs `.ts` import extensions, so the project allows them; a lint rule keeps `src` on extensionless imports. The project also allows only erasable TypeScript syntax (no enums, namespaces, or parameter properties), which Node can run. `tsconfig.build.json` narrows it to `src` for the tsdown build.

To apply fixes rather than report them:

```powershell
pnpm run lint:fix
pnpm run format
```

## Dependency Updates

`pnpm-workspace.yaml` holds two package-manager policies: compatibility pins through `update.ignoreDeps`, and reviewed `overrides` for transitive advisories without a compatible direct upgrade path. The ignore list suppresses packages only during a bare `pnpm update`; naming a package explicitly, such as `pnpm update react`, still updates it. React majors are owned by the React compatibility watcher described in [ci.md](./ci.md).
