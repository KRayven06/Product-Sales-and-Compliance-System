# ComplyAI — Product Sales & Compliance Analysis System

A full-stack application for AI-powered legal compliance analysis of product features against global regulations (GDPR, CCPA, DPDP, HIPAA, EU AI Act).

## Architecture

```
├── frontend/          ← Next.js (React UI, API calls only)
│   ├── src/
│   │   ├── app/       ← Pages (landing, scanner)
│   │   ├── components/← Reusable UI components
│   │   └── lib/       ← Utils + shared types
│   └── package.json
│
├── backend/           ← Express.js API server
│   ├── src/
│   │   ├── routes/    ← API endpoints
│   │   ├── services/  ← Business logic (Agent pipeline)
│   │   ├── database/  ← DB connection module
│   │   ├── types/     ← TypeScript type definitions
│   │   └── server.ts  ← Entry point
│   ├── database/
│   │   ├── schema.sql ← Database schema
│   │   └── seed.sql   ← Initial law data
│   └── package.json
```

## Quick Start

### 1. Backend

```bash
cd backend
npm install
npm run db:init    # Creates SQLite DB + seeds with law data
npm run dev        # Starts Express server on http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev        # Starts Next.js on http://localhost:3000
```

The frontend proxies `/api/*` requests to the backend via `next.config.mjs` rewrites.

## Database

- **Engine**: SQLite (via `better-sqlite3`)
- **Tables**: `laws`, `law_triggers`, `compliance_reports`, `violations`, `report_history`
- **Schema**: `backend/database/schema.sql`
- **Seed Data**: `backend/database/seed.sql`

## API Endpoints

| Method | Endpoint                      | Description                          |
|--------|-------------------------------|--------------------------------------|
| POST   | `/api/analyze`                | Run full compliance analysis pipeline |
| GET    | `/api/laws`                   | List all laws from database          |
| GET    | `/api/history/:productName`   | Get compliance history for a product |
| GET    | `/health`                     | Server health check                  |
