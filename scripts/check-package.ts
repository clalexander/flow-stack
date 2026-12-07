/**
 * Checks the package consumers install, not the source tree. Run after `pnpm build`.
 *
 * - `contents` (`pnpm package:pack`): every entry point that package.json declares is in the
 *   pack list, and the pack holds nothing outside `files` except what npm always includes.
 * - `lint` (`pnpm package:lint`): publint and attw against the tarball pnpm packs, so they see
 *   exactly what is published.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

interface PackageManifest {
  main?: string;
  module?: string;
  types?: string;
  exports?: unknown;
  files?: string[];
}

interface PackResult {
  filename: string;
  files: { path: string }[];
}

// npm packs these whatever "files" says.
const alwaysPacked = /^(package\.json|readme(\.[^/]*)?|licen[cs]e(\.[^/]*)?)$/i;

// Inside node_modules, so the tarball never shows up as a working-tree change.
const packDirectory = resolve('node_modules/.cache/package-lint');

// pnpm sets npm_execpath to its own executable when it runs a script. Spawning that directly
// needs no shell, also on Windows. Outside pnpm, fall back to the pnpm on PATH.
function pnpm(args: string[]): [string, string[]] {
  const execPath = process.env.npm_execpath;
  if (!execPath) return ['pnpm', args];
  return /\.[cm]?js$/.test(execPath)
    ? [process.execPath, [execPath, ...args]]
    : [execPath, args];
}

function pack(args: string[]): PackResult {
  const output = execFileSync(...pnpm(['pack', '--json', ...args]), {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return JSON.parse(output) as PackResult;
}

function collectTargets(value: unknown, targets: Set<string>): void {
  if (typeof value === 'string') {
    targets.add(value.replace(/^\.\//, ''));
  } else if (Array.isArray(value)) {
    for (const item of value) collectTargets(item, targets);
  } else if (typeof value === 'object' && value !== null) {
    for (const item of Object.values(value)) collectTargets(item, targets);
  }
}

function checkContents(): string[] {
  const manifest = JSON.parse(
    readFileSync('package.json', 'utf8'),
  ) as PackageManifest;
  const packed = pack(['--dry-run']).files.map((file) => file.path);
  const packedSet = new Set(packed);

  const targets = new Set<string>();
  collectTargets(
    [manifest.main, manifest.module, manifest.types, manifest.exports],
    targets,
  );
  const errors = [...targets]
    .filter((target) => !packedSet.has(target))
    .map((target) => `Entry point ${target} is not in the pack.`);

  // "files" entries here are plain paths or directories, not globs.
  const allowed = (manifest.files ?? []).map((entry) =>
    entry.replace(/^\.\//, '').replace(/\/$/, ''),
  );
  for (const path of packed) {
    const inFiles = allowed.some(
      (entry) => path === entry || path.startsWith(`${entry}/`),
    );
    if (!inFiles && !alwaysPacked.test(path)) {
      errors.push(`${path} is packed but is not listed in "files".`);
    }
  }
  return errors;
}

// Runs both tools even when the first fails, so one run reports every problem.
function lintTarball(): boolean {
  rmSync(packDirectory, { recursive: true, force: true });
  mkdirSync(packDirectory, { recursive: true });
  try {
    const { filename } = pack(['--pack-destination', packDirectory]);
    const tarball = resolve(packDirectory, filename);
    const checks = [
      ['publint', 'run', tarball, '--strict'],
      ['attw', tarball, '--profile', 'esm-only'],
    ];
    let passed = true;
    for (const args of checks) {
      const { status } = spawnSync(...pnpm(['exec', ...args]), {
        stdio: 'inherit',
      });
      passed &&= status === 0;
    }
    return passed;
  } finally {
    rmSync(packDirectory, { recursive: true, force: true });
  }
}

const mode = process.argv[2];
if (mode === 'contents') {
  const errors = checkContents();
  for (const error of errors) process.stderr.write(`${error}\n`);
  if (errors.length > 0) {
    process.stderr.write('Run pnpm build first, then fix package.json.\n');
    process.exit(1);
  }
  process.stdout.write('The pack holds every entry point and nothing else.\n');
} else if (mode === 'lint') {
  if (!lintTarball()) process.exit(1);
} else {
  process.stderr.write('Usage: node scripts/check-package.ts contents|lint\n');
  process.exit(2);
}
