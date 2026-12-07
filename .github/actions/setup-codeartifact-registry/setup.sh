#!/usr/bin/env bash
# Template: script of the setup-codeartifact-registry composite action. Copy unchanged.
# Routes npm scopes to an AWS CodeArtifact npm repository: writes each scope's registry and a
# short-lived token to the npm user config (~/.npmrc, or $NPM_CONFIG_USERCONFIG). npm reads it
# (for example `npm audit signatures`), and pnpm reads it for registry and auth settings.
# Nothing is written to the repository. Inputs arrive through the environment (action.yml).
set -euo pipefail
set -f # scopes are word-split below; never glob-expand them

missing=()
for name in REGISTRY_SCOPES CODEARTIFACT_DOMAIN CODEARTIFACT_DOMAIN_OWNER CODEARTIFACT_REPOSITORY CODEARTIFACT_REGION; do
  [[ -n "${!name:-}" ]] || missing+=("$name")
done
if ((${#missing[@]})); then
  echo "::error::Private registry settings are empty: ${missing[*]}. Set the CODEARTIFACT_* repository or organization variables (private-registry reference)."
  exit 1
fi

# Credentials from the action's role step when it ran; otherwise the job's current credentials.
if [[ -n "${ROLE_ACCESS_KEY_ID:-}" ]]; then
  export AWS_ACCESS_KEY_ID="$ROLE_ACCESS_KEY_ID"
  export AWS_SECRET_ACCESS_KEY="$ROLE_SECRET_ACCESS_KEY"
  export AWS_SESSION_TOKEN="$ROLE_SESSION_TOKEN"
fi

if ! caller="$(aws sts get-caller-identity --query Arn --output text)"; then
  echo '::error::No usable AWS credentials for the private registry. Pass role-arn, or assume a role with CodeArtifact access before this step.'
  exit 1
fi
echo "AWS identity: $caller"

if ! token="$(aws codeartifact get-authorization-token \
  --domain "$CODEARTIFACT_DOMAIN" \
  --domain-owner "$CODEARTIFACT_DOMAIN_OWNER" \
  --region "$CODEARTIFACT_REGION" \
  --query authorizationToken \
  --output text)"; then
  echo "::error::Could not get a CodeArtifact token for domain $CODEARTIFACT_DOMAIN. The identity above needs codeartifact:GetAuthorizationToken and sts:GetServiceBearerToken."
  exit 1
fi
echo "::add-mask::$token"

if ! endpoint="$(aws codeartifact get-repository-endpoint \
  --domain "$CODEARTIFACT_DOMAIN" \
  --domain-owner "$CODEARTIFACT_DOMAIN_OWNER" \
  --repository "$CODEARTIFACT_REPOSITORY" \
  --region "$CODEARTIFACT_REGION" \
  --format npm \
  --query repositoryEndpoint \
  --output text)"; then
  echo "::error::Could not read the npm endpoint of CodeArtifact repository $CODEARTIFACT_REPOSITORY. The identity above needs codeartifact:GetRepositoryEndpoint."
  exit 1
fi
if [[ "$endpoint" != https://*/ ]]; then
  echo "::error::CodeArtifact returned an invalid npm endpoint for $CODEARTIFACT_REPOSITORY: '$endpoint'."
  exit 1
fi

# REGISTRY_SCOPES is word-split on purpose: one scope per word.
# shellcheck disable=SC2086
for scope in $REGISTRY_SCOPES; do
  if [[ ! "$scope" =~ ^@[a-z0-9][a-z0-9._-]*$ ]]; then
    echo "::error::'$scope' is not an npm scope (expected a form like @example)."
    exit 1
  fi
  npm config set "$scope:registry" "$endpoint" --location=user
done
npm config set "//${endpoint#https://}:_authToken" "$token" --location=user

echo "Routed $REGISTRY_SCOPES to CodeArtifact repository $CODEARTIFACT_REPOSITORY (token masked)."
