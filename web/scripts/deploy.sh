#!/usr/bin/env bash
# Deploys what is on `dev` (kept equal to main by the GitHub workflow) to
# the Blocks dev environment. Run from anywhere: `npm run deploy` in web/.
set -euo pipefail
cd "$(dirname "$0")/.."

git fetch -q origin main dev
if [ "$(git rev-parse origin/main)" != "$(git rev-parse origin/dev)" ]; then
  echo "dev isn't at main yet. Wait for the 'main' GitHub workflow to finish (or check why it failed), then run this again." >&2
  exit 1
fi

# Deploys run on the project session; sign in again once it has expired.
status=$(BLOCKS_NO_UPDATE_CHECK=1 blocks auth status --json 2>/dev/null || echo '{}')
if ! node -e 'const s = JSON.parse(process.argv[1]); process.exit(s.projectAccessToken === "valid" || s.projectRefreshToken === "valid" ? 0 : 1)' "$status"; then
  echo "Signing in to Blocks (approve in the browser)…"
  blocks login
fi

BLOCKS_NO_UPDATE_CHECK=1 BLOCKS_STRICT_FLAGS=1 blocks release deploy --yes --wait --timeout 900
