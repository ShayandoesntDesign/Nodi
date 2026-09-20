# Security foundation

## Principles

- authenticate all protected actions
- enforce workspace isolation server-side
- validate all inputs before persistence
- prevent SQL injection via Prisma parameterization
- sanitize and validate public form input
- keep secrets out of the repository
- use least privilege for database and deployment config
- handle errors without leaking internals

## Day 0 priorities

- secure environment config
- no secret leakage
- no direct cross-workspace access
- structured validation layer
- clear audit trail for workflow execution
- minimal attack surface
