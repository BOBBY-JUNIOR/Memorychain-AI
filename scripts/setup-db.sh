#!/bin/bash
# Run after docker-compose up to initialize the database
set -e

echo "⚙️  Setting up MemoryChain database..."

# Wait for postgres
until docker exec memorychain-postgres pg_isready -U memorychain > /dev/null 2>&1; do
  echo "Waiting for Postgres..."
  sleep 2
done

echo "✅ Postgres ready"

# Enable pgvector
docker exec memorychain-postgres psql -U memorychain -d memorychain -c "CREATE EXTENSION IF NOT EXISTS vector;" 2>/dev/null || true
echo "✅ pgvector enabled"

# Push Prisma schema
npm run db:push
echo "✅ Schema pushed"

echo ""
echo "🎉 Database ready! Run: npm run dev"
