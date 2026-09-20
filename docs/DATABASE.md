# Database design

Nodi uses Prisma with a relational database. For local Day 0 development this repository uses a SQLite file-based database to keep setup simple and reproducible.

## Planned domain model

- User
- Workspace
- WorkspaceMember
- Form
- FormField
- Submission
- Request
- Workflow
- WorkflowStep
- WorkflowExecution
- WorkflowStepExecution
- Task
- Activity

## Key design rules

- every workspace-owned object has a workspaceId
- membership controls access to all workspace business data
- foreign keys are explicit and auditable
- timestamps are always present on core domain records
- requests and submissions are kept linked for traceability

## Local setup

Set DATABASE_URL to a local SQLite file in .env, for example:

DATABASE_URL="file:./dev.db"

This is appropriate for a clean development foundation while preserving the intended relational model.
