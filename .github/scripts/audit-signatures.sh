#!/usr/bin/env bash
# Template: shared script (.github/scripts/audit-signatures.sh). Copy unchanged.
# Use when: verify.yml's quality job, after the install, in every Node repository. Packages from a
# private registry resolve through the npm user config that setup-codeartifact-registry writes.
#
# Verifies registry signatures and provenance attestations of installed packages.
# Retries registry faults (transport errors and invalid registry responses) with backoff.
# Any other failure, including an invalid signature or attestation, fails on the first attempt.
# When the last attempt fails on an invalid response, prints that response for reporting.
set -euo pipefail

retryable='ECONNRESET|ETIMEDOUT|EAI_AGAIN|ECONNREFUSED|socket hang up|E50[0-9]|FETCH_ERROR|invalid json response body'
max_attempts=3
log="${RUNNER_TEMP:?}/audit-signatures.log"

for attempt in $(seq 1 "$max_attempts"); do
  if npm audit signatures >"$log" 2>&1; then
    cat "$log"
    exit 0
  fi
  cat "$log"

  # A signature or attestation failure is not retryable: fail now.
  if ! grep -Eq "$retryable" "$log"; then
    exit 1
  fi

  if (( attempt == max_attempts )); then
    url="$(grep -o 'invalid json response body at [^ ]*' "$log" | head -n 1 | awk '{print $NF}' || true)"
    if [[ "$url" == https://* ]]; then
      echo "::group::Registry response for $url"
      curl --silent --show-error --max-time 30 --dump-header - \
        --output "$RUNNER_TEMP/registry-body" "$url" || true
      echo 'Body (first 200 bytes):'
      head -c 200 "$RUNNER_TEMP/registry-body" || true
      echo
      echo '::endgroup::'
      echo "::error::The registry returned an invalid response for $url on all $max_attempts attempts."
    else
      echo "::error::Signature verification hit registry faults on all $max_attempts attempts."
    fi
    exit 1
  fi

  delay=$((15 * attempt))
  echo "::warning::Registry fault on attempt $attempt. Retrying in ${delay}s."
  sleep "$delay"
done
