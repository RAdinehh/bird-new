#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."

echo "🔍 [1/2] Fast check: TypeScript..."
npx tsc --noEmit --incremental --tsBuildInfoFile ./node_modules/.cache/.tsconfig.tsbuildinfo
echo "✅ TypeScript passed"

echo "🛡️ [2/2] Fast check: Architecture & Ratchet Guards..."
npm run verify:guards
echo "✅ All pre-commit gates passed"
