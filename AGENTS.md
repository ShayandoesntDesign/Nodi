# Nodi Engineering Constitution

## Engineering loop

OBSERVE → DOCUMENT → ANALYZE → PLAN → IMPLEMENT → SELF-REVIEW → TEST → FIX → CLEAN → DOCUMENT → VERIFY → CONTINUE

## Rules

1. Inspect before modifying.
2. Never assume completion.
3. Never fabricate functionality.
4. Never replace working architecture unnecessarily.
5. Prefer root-cause fixes.
6. Keep code modular and readable.
7. Keep documentation current.
8. Treat security as a first-class requirement.
9. Maintain strict workspace isolation.
10. Never casually reset or delete databases.
11. Never expose secrets.
12. Avoid unnecessary dependencies.
13. Avoid premature optimization.
14. Avoid microservices for V1.
15. Keep workflow execution deterministic.
16. AI must not directly control production business execution.
17. Test real business flows.
18. Record important architectural decisions.
19. Maintain a technical-debt and issues log.
20. Do not inflate completion percentages.
21. Continue autonomously through normal engineering decisions.
22. Stop only for genuine blockers or dangerous irreversible decisions.

## Local developer guidance

- Use the repository root for project work.
- Prefer clear file-level boundaries.
- Keep business logic explicit and deterministic.
- Keep public APIs and documentation aligned.
- Keep local developer setup reproducible.

# NODI STORAGE RULE — PERMANENT

## Canonical Workspace

The canonical Nodi project location is:

`E:\Nodi`

This is the only approved working directory for Nodi development.

## Storage Requirement

All Nodi-controlled project data must be stored on the E: drive.

This includes:

- source code
- Git repository
- node_modules
- Next.js build output
- Prisma files
- SQLite database
- uploaded project files
- generated files
- logs
- backups
- tests
- documentation
- local development artifacts
- project-specific temporary files

Do not intentionally create or store Nodi project data on C:.

## Database

The Nodi development database must remain on E:.

Do not configure Prisma/SQLite to use a C: path.

## Development

All development commands must be executed from:

`E:\Nodi`

Examples:

```bash
cd /d E:\Nodi
npm run dev
npm test
npm run lint
npx tsc --noEmit
npm run build
```

## Path Discipline

Never introduce hard-coded Nodi paths pointing to:

`C:\Users\...`

or any other C: location.

If a project-specific path is required, prefer a path relative to `E:\Nodi`.

## Existing C: Copy

The old C: repository must not be treated as the canonical Nodi project.

Do not continue development against the old C: copy.

Before deleting the old copy, verify that:

- E:\Nodi contains the complete repository
- Git history is preserved
- database works
- dependencies work
- development server works
- tests pass
- typecheck passes
- lint passes
- production build passes

## Windows/System Exceptions

Nodi cannot control operating-system-level files created by Windows, Node.js, npm, Git, antivirus software, IDEs, or other global system software.

Therefore this rule means:

All Nodi-controlled project storage must be on E:.

Do not claim that every system-level cache or Windows file is on E:.

## Verification

At the beginning of every autonomous development session:

1. Verify current directory.
2. Verify Git repository root.
3. Verify database location.
4. Verify project-specific environment paths.
5. Confirm they point to E:\Nodi.

If a Nodi-specific resource unexpectedly points to C:, correct it before continuing development.

This rule has priority over convenience.

Do not move Nodi back to C: to simplify a development task.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
