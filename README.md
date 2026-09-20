# Nodi

Nodi is a workflow-first SaaS foundation for request-driven service businesses.

Core principle:

> Every request should have a path to completion.

Core flow:

Request → Process → Action → Outcome

## Tech stack

- Next.js
- TypeScript
- Tailwind CSS
- Prisma ORM
- SQLite for local development foundation
- Vitest for smoke tests

## Current status

This repository is the Day 0 engineering foundation. It establishes the project structure, documentation, working app shell, database foundation, tooling, and a verifiable baseline for V1 implementation.

## Local setup

1. Clone the repository.
2. Copy `.env.example` to `.env` if needed.
3. Install dependencies:

```bash
npm install
```

4. Generate the Prisma client:

```bash
npx prisma generate
```

5. Push the Prisma schema to the local database:

```bash
npx prisma db push
```

6. Start the dev server:

```bash
npm run dev
```

Open http://localhost:3000

## Commands

```bash
npm run dev
npm run build
npm run lint
npm test
npx tsc --noEmit
npx prisma studio
```

## Project structure

- `app/` — application routes and shell
- `docs/` — architecture, product, and system documentation
- `prisma/` — Prisma schema and migrations
- `src/lib/` — shared business logic and helpers
- `tests/` — smoke tests

## Important decisions

- The project is intentionally modular and monolithic.
- Local Day 0 setup uses SQLite for portability, while the product direction remains compatible with PostgreSQL-backed production deployment.
- Workspace-level multi-tenancy is treated as a first-class design requirement.
