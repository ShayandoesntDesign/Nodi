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


<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
