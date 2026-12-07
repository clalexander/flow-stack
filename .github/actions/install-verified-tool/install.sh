#!/usr/bin/env bash
# Template: script of the install-verified-tool composite action. Copy unchanged.
# Downloads a release archive, verifies its SHA-256 against the pinned value, and installs one
# binary from it into $RUNNER_TEMP/bin, which it adds to PATH for the job's later steps.
# Inputs arrive through the environment: TOOL_NAME, TOOL_URL, TOOL_SHA256.
set -euo pipefail

bin="$RUNNER_TEMP/bin"
archive="$RUNNER_TEMP/${TOOL_URL##*/}"
dir="$RUNNER_TEMP/$TOOL_NAME-extract"
mkdir -p "$bin" "$dir"

if ! curl --fail --silent --show-error --location --retry 3 --output "$archive" "$TOOL_URL"; then
  echo "::error::Could not download $TOOL_NAME from $TOOL_URL."
  exit 1
fi

if ! echo "$TOOL_SHA256  $archive" | sha256sum --check --strict --status; then
  echo "::error::The SHA-256 of $TOOL_NAME does not match the pinned value. Change the version and the checksum together, from the release's published checksums."
  echo "Expected: $TOOL_SHA256"
  echo "Actual:   $(sha256sum "$archive" | cut -d ' ' -f 1)"
  exit 1
fi

case "$archive" in
  *.zip) unzip -q "$archive" -d "$dir" ;;
  *) tar -xzf "$archive" -C "$dir" ;;
esac

binary="$(find "$dir" -type f -name "$TOOL_NAME" -print -quit)"
if [[ -z "$binary" ]]; then
  echo "::error::The $TOOL_NAME archive contains no file named $TOOL_NAME."
  exit 1
fi

install -m 0755 "$binary" "$bin/$TOOL_NAME"
echo "$bin" >>"$GITHUB_PATH"
echo "Installed $TOOL_NAME from $TOOL_URL (SHA-256 verified)."
