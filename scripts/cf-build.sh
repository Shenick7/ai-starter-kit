#!/usr/bin/env bash
set -euo pipefail

# Reproducible Cloudflare Workers build & version-upload script for aikitstart.com.
# Usage:
#   scripts/cf-build.sh                           # build .cf-dist/ only
#   scripts/cf-build.sh --upload                  # build + wrangler versions upload (does NOT promote traffic)
#   scripts/cf-build.sh --upload --message "..."  # build + upload with custom version message

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_ROOT"

UPLOAD=0
SKIP_NEXT_BUILD=0
MESSAGE=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --upload) UPLOAD=1; shift ;;
    --skip-next-build) SKIP_NEXT_BUILD=1; shift ;;
    --message) MESSAGE="$2"; shift 2 ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done

export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-https://aikitstart.com}"
if [[ -z "${DATABASE_URL:-}" && -n "${DATABASE_URL_UNPOOLED:-}" ]]; then
  export DATABASE_URL="$DATABASE_URL_UNPOOLED"
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: Set DATABASE_URL (or DATABASE_URL_UNPOOLED) before running scripts/cf-build.sh." >&2
  exit 1
fi

BUILD_ARGS=()
if [[ "$SKIP_NEXT_BUILD" -eq 1 ]]; then
  BUILD_ARGS+=("--skip-next-build")
fi

node scripts/cf-build.mjs "${BUILD_ARGS[@]}"

if [[ "$UPLOAD" -eq 1 ]]; then
  SHA="$(git rev-parse --short HEAD 2>/dev/null || echo unknown)"
  MSG="${MESSAGE:-Code-first build from ${SHA}}"
  CONFIG_PATH="$REPO_ROOT/.cf-dist/wrangler.jsonc"
  if [[ -d "/workspace/preppal-ugcnet" ]]; then
    (cd /workspace/preppal-ugcnet && npx wrangler versions upload --config "$CONFIG_PATH" --keep-vars --message "$MSG")
  else
    npx wrangler versions upload --config "$CONFIG_PATH" --keep-vars --message "$MSG"
  fi
fi
