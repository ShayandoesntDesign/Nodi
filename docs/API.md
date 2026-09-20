# API overview

Nodi is built under the Next.js App Router. API and route logic lives close to the domain it serves.

## API guidelines

- use workspace-aware authorization for every protected route
- reject cross-tenant access server-side
- validate all user input with Zod or equivalent
- preserve clear error responses
- keep request/response contracts documented

## Planned endpoints

- auth: signup, login, logout
- workspaces: create/list/manage
- forms: create/list/get/update/publish
- submissions: create and process
- requests: get/list/update/assign
- tasks: create/update/complete
- workflows: create/list/run

## Security principles

- no client-only trust boundary
- no direct object access across workspaces
- validate before persistence
- sanitize outputs for public forms
