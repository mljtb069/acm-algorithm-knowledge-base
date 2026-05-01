#!/usr/bin/env bash
# =============================================================================
# ACM Knowledge Base — Build & Deploy Script
# =============================================================================
# Supports: Windows (Git Bash / WSL), macOS, Linux
# Usage:
#   ./scripts/build.sh              # Check types, run tests, build all packages
#   ./scripts/build.sh --no-tests   # Skip test suite
#   NODE_ENV=production ./scripts/build.sh  # Production build
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_ROOT"

echo "========================================="
echo " ACM Knowledge Base — Build"
echo " Platform: $(uname -s)"
echo " Node:     $(node -v)"
echo " NPM:      $(npm -v)"
echo "========================================="

# Load .env if present
if [ -f "$PROJECT_ROOT/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$PROJECT_ROOT/.env"
  set +a
  echo "[build] Loaded .env (NODE_ENV=${NODE_ENV:-development})"
fi

export NODE_ENV="${NODE_ENV:-development}"

# Step 1: Install dependencies
echo ""
echo "[1/4] Installing dependencies..."
npm ci --prefer-offline 2>/dev/null || npm install

# Step 2: Type checking
echo ""
echo "[2/4] Type checking..."
npx tsc -b --noEmit 2>&1 || {
  echo "[build] WARNING: Type check had issues (non-fatal for dev)"
}

# Step 3: Tests (unless skipped)
SKIP_TESTS=false
for arg in "$@"; do
  case "$arg" in
    --no-tests) SKIP_TESTS=true ;;
  esac
done

if [ "$SKIP_TESTS" = false ] && [ "${SKIP_TESTS:-false}" != "true" ]; then
  echo ""
  echo "[3/4] Running tests..."
  npx vitest run --reporter=verbose || {
    echo "[build] ERROR: Tests failed"
    exit 1
  }
else
  echo ""
  echo "[3/4] Tests skipped"
fi

# Step 4: Build packages
echo ""
echo "[4/4] Building packages..."
echo "  - Building shared..."
npm run build -w shared

echo "  - Building server..."
npm run build -w server

echo "  - Building client..."
npm run build -w client

# Verify build output
echo ""
echo "========================================="
echo " Build Complete"
echo "========================================="

if [ -d "$PROJECT_ROOT/client/dist" ]; then
  echo "  [OK] client/dist/"
fi
if [ -d "$PROJECT_ROOT/server/dist" ]; then
  echo "  [OK] server/dist/"
fi
if [ -d "$PROJECT_ROOT/shared/dist" ]; then
  echo "  [OK] shared/dist/"
fi

echo ""
echo "Next steps:"
echo "  Production: NODE_ENV=production node server/dist/index.js"
echo "  Development: npm run dev"
