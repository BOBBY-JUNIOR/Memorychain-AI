# 🧠 MemoryChain AI

> Permanent AI memory powered by **Walrus** decentralized storage and **Sui** blockchain, with enterprise RPC by **Tatum**.

Built for the **Tatum × Walrus Hackathon** — May/June 2026.

[![Tatum](https://img.shields.io/badge/RPC-Tatum-blue)](https://tatum.io)
[![Walrus](https://img.shields.io/badge/Storage-Walrus-purple)](https://walrus.xyz)
[![Sui](https://img.shields.io/badge/Chain-Sui%20Mainnet-teal)](https://sui.io)

---

## ✨ What is MemoryChain AI?

Every important fact from your AI conversations is:
1. **Extracted** by an LLM
2. **Stored on Walrus** — decentralized blob storage
3. **Registered on Sui** — ownership + hash locked on-chain via Move contract
4. **Semantically searchable** — pgvector cosine similarity injects relevant memories into every new chat

---

## 🚀 Quick Start (5 minutes)

### 1. Clone & Install

```bash
git clone <your-repo>
cd memorychain
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local` and fill in:

```env
TATUM_API_KEY="your-tatum-api-key"        # https://dashboard.tatum.io
DATABASE_URL="postgresql://..."           # Supabase or local postgres
OPENAI_API_KEY="sk-..."                   # https://platform.openai.com
SUI_NETWORK="mainnet"
SUI_PACKAGE_ID="0x..."                    # Optional: deploy contract first
```

### 3. Start Database

```bash
# Option A: Docker (recommended)
docker-compose up postgres -d
bash scripts/setup-db.sh

# Option B: Supabase
# Just set DATABASE_URL from Supabase dashboard, then:
npm run db:push
```

### 4. Run

```bash
npm run dev
# Open http://localhost:3000
```

### 5. Deploy Smart Contract (optional, for full on-chain verification)

```bash
# Install Sui CLI first: https://docs.sui.io/guides/developer/getting-started/sui-install
chmod +x scripts/deploy-contract.sh
./scripts/deploy-contract.sh
# Copy the printed Package ID into SUI_PACKAGE_ID in .env.local
```

---

## 🐳 Docker Deploy

```bash
# Full stack
docker-compose up -d

# DB init
docker exec -it memorychain-app npx prisma db push
```

---

## ☁️ Vercel + Supabase Deploy

```bash
# 1. Create Supabase project → copy DATABASE_URL
# 2. Push schema
npx prisma db push

# 3. Deploy to Vercel
vercel --prod

# 4. Add all .env.local variables in Vercel dashboard
```

---

## 🏗️ Architecture

```
User → Chat → Memory Extraction (LLM)
                    ↓
              Walrus (blob storage)
                    ↓
              Sui Move Contract (ownership)
                    ↓
              PostgreSQL + pgvector (search)
                    ↓
              Next Chat → inject top-5 memories into system prompt
```

---

## 📁 Structure

```
app/
  api/
    chat/route.ts           # Streaming chat + memory injection
    sui-info/route.ts       # Live Tatum RPC status
    memory/
      save/route.ts         # Save → Walrus + Sui + DB
      search/route.ts       # Semantic vector search
      list/route.ts         # List & filter
      verify/route.ts       # Walrus + Sui verification
  dashboard/
    page.tsx                # Chat interface
    explorer/page.tsx       # Memory grid
    analytics/page.tsx      # Charts
    profile/page.tsx        # Wallet profile
services/
  sui.ts                    # Tatum-powered Sui RPC client
  walrus.ts                 # Walrus storage
  memory.ts                 # Core business logic
lib/
  openai.ts                 # LLM + embeddings + extraction
  prisma.ts                 # DB client
contracts/
  memory_registry/          # Sui Move contract
scripts/
  deploy-contract.sh
  setup-db.sh
```

---

## 🌐 Environment Variables

| Variable | Required | Description |
|---|---|---|
| `TATUM_API_KEY` | ✅ | Free at dashboard.tatum.io |
| `DATABASE_URL` | ✅ | PostgreSQL + pgvector |
| `OPENAI_API_KEY` | ✅ | Chat + embeddings |
| `SUI_NETWORK` | ✅ | `mainnet` or `testnet` |
| `SUI_PACKAGE_ID` | Optional | Deployed Move contract |
| `SUI_ADMIN_PRIVATE_KEY` | Optional | For server-side Sui txs |
| `WALRUS_USE_MOCK` | Optional | `true` for local testing |

---

MIT License — Tatum × Walrus Hackathon 🏆
