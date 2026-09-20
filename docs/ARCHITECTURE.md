# Architecture

Nodi is a modular monolith built in Next.js with Prisma and a single relational database. The application keeps business workflows deterministic and workspace-scoped.

## Core principles

- workspace isolation is enforced server-side
- workflows are deterministic and auditable
- form intake is a structured entry point to business action
- request processing is the primary product loop

## Structural outline

- app/ — route handlers and Next.js UI
- components/ — shared UI primitives
- lib/ — utilities, validation, workflow helpers
- prisma/ — schema and migration state
- docs/ — project architecture and operations docs
- tests/ — smoke and integration tests

## Core flow

Request intake starts with a public form, persists a submission, and then creates a business request. The request then moves through deterministic workflow steps, tasks, and activity events.

## Design constraints

- no microservices for V1
- no unnecessary dependencies
- one workspace owns all related data
- server-side security rejects cross-workspace access
- business actions remain traceable and reviewable
