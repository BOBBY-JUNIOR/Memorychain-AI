#!/bin/bash
set -e

echo "🚀 Deploying MemoryChain memory_registry to Sui..."

cd "$(dirname "$0")/../contracts/memory_registry"

# Check Sui CLI
if ! command -v sui &> /dev/null; then
  echo "❌ Sui CLI not found. Install: https://docs.sui.io/guides/developer/getting-started/sui-install"
  exit 1
fi

# Build
echo "📦 Building Move package..."
sui move build

# Get network from env
NETWORK=${SUI_NETWORK:-testnet}
echo "🌐 Deploying to $NETWORK..."

# Publish
RESULT=$(sui client publish \
  --gas-budget 100000000 \
  --json 2>&1)

PACKAGE_ID=$(echo "$RESULT" | python3 -c "
import json, sys
data = json.load(sys.stdin)
for change in data.get('objectChanges', []):
    if change.get('type') == 'published':
        print(change.get('packageId', ''))
        break
" 2>/dev/null || echo "")

if [ -z "$PACKAGE_ID" ]; then
  echo "⚠️  Could not auto-extract package ID. Check output above."
  echo "📋 Full result:"
  echo "$RESULT"
else
  echo ""
  echo "✅ Deployed successfully!"
  echo "📦 Package ID: $PACKAGE_ID"
  echo ""
  echo "👉 Add to .env.local:"
  echo "   SUI_PACKAGE_ID=\"$PACKAGE_ID\""
fi
