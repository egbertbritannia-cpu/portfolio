# Ghost Project — Team Introduction Website (Phase 1 MVP)

A read-only Team Introduction Website showcasing a 4-role core software delivery team (`PM`, `BA`, `FE`, `BE`).

## Workspace Layout

```text
ghost_project/
├── package.json                  # npm workspaces root (backend, frontend, e2e)
├── docs/
│   └── architecture/
│       └── api-contract.md       # Locked HTTP API & Member schema contract
├── backend/                      # Express 5 + Zod 4 + TypeScript backend API (M1)
│   ├── public/avatars/           # Lightweight SVG avatars (pm, ba, fe, be)
│   └── src/
│       ├── data/members.seed.json
│       ├── schemas/member.ts
│       ├── repositories/memberRepo.ts
│       ├── routes/members.ts
│       ├── app.ts
│       ├── index.ts
│       └── __tests__/members.test.ts
├── frontend/                     # React + Vite + Tailwind frontend (M2–M4)
└── e2e/                          # Playwright API & UI E2E suite
```

## Prerequisites

- **Node.js**: `>= 20` (tested on `v24.15.0`)
- **npm**: `>= 10` (tested on `11.12.1`)

## Getting Started (M1 Backend)

Install dependencies from the repository root:

```bash
npm install
```

### Development

Start the backend API server (default port `4000`, override with `PORT`):

```bash
npm run dev:backend
```

### Build, Typecheck & Test

Run backend checks directly:

```bash
npm run typecheck:backend
npm run build:backend
npm run test:backend
npm run start:backend
```

Or run across all present workspaces:

```bash
npm run typecheck
npm run build
npm test
```

## API Documentation

See [`docs/architecture/api-contract.md`](docs/architecture/api-contract.md) for the locked `Member` schema, endpoints, status codes, error envelopes, CORS policy, and avatar serving conventions.