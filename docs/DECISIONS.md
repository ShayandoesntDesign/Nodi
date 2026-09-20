# Architecture Decisions

## SQLite for local development

We use a local SQLite database in Day 0 because the current runtime does not expose a working PostgreSQL server or Docker daemon. The schema remains relational and can be migrated to PostgreSQL in production without requiring a redesign.

## Keep the app simple

The product begins with a clean monolithic foundation to maximize reliability and keep the codebase understandable.
