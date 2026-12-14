#!/usr/bin/env bash
# Usage: bash .github/scripts/assemble-pages-site.sh
# Run after pnpm docs:build and build-pages-examples.ts.
#
# Assembles the GitHub Pages site in site/: the documentation at the root, and each built example
# under its directory name (/flow-stack/<example>/).
set -euo pipefail

site_dir="site"
docs_dist="apps/docs/dist"
examples_dir="examples"

if [[ ! -d "$docs_dist" ]]; then
  echo "::error::$docs_dist does not exist. Build the docs first with: pnpm docs:build"
  exit 1
fi

# Start empty, so a local rerun does not report its own earlier output as a collision.
rm -rf "$site_dir"
mkdir -p "$site_dir"
cp -R "$docs_dist/." "$site_dir/"

for example in "$examples_dir"/*/; do
  name="$(basename "$example")"
  dist="${example}dist"

  if [[ -d "$dist" ]]; then
    if [[ -e "$site_dir/$name" ]]; then
      echo "::error::Example '$name' would overwrite the docs path /$name/. Rename the example directory or the docs page."
      exit 1
    fi
    mkdir -p "$site_dir/$name"
    cp -R "$dist/." "$site_dir/$name/"
  fi
done
