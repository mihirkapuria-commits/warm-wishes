# MyWarmWishes – Cloudflare setup

The repository currently contains a React/Vite frontend and an earlier Express prototype.
The production direction is Cloudflare Workers + static assets + D1. Do not deploy the old
Express server as the production API: it contains in-memory demo accounts, plaintext demo
password handling and a hardcoded demo admin password.

## Current scaffold

- Worker entry point: `worker/index.ts`
- Wrangler configuration: `wrangler.jsonc`
- Vite production assets: `dist/`
- D1 migration: `migrations/0001_initial.sql`
- Health endpoint: `GET /api/health`

The Worker currently returns HTTP 501 for application API routes that have not yet been
migrated. This is intentional; it prevents the old prototype endpoints from being mistaken
for production-ready functionality.

## Prerequisites

1. A Cloudflare account.
2. Node.js and npm installed locally.
3. Access to this GitHub repository.
4. Wrangler authenticated to the correct Cloudflare account.

## First-time local setup

```bash
npm install
npx wrangler@latest login
npm run build
npx wrangler@latest dev
```

Open the local URL printed by Wrangler. Test:

```
/api/health
```

Until D1 is created and bound, the health response will show
`"database": "not_configured"`.

## Create the production D1 database

Run:

```bash
npx wrangler@latest d1 create mywarmwishes-db
```

Cloudflare will return a database ID. Add the D1 binding to `wrangler.jsonc`:

```jsonc
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "mywarmwishes-db",
    "database_id": "PASTE_THE_DATABASE_ID_HERE",
    "migrations_dir": "migrations"
  }
]
```

Then apply the initial migration:

```bash
npx wrangler@latest d1 migrations apply mywarmwishes-db --remote
```

Do not paste database IDs or secret values into public chat or commit API keys to GitHub.

## Build and deploy

```bash
npm run build
npx wrangler@latest deploy
```

After deployment, test the Worker URL at `/api/health`.

## Secrets

Provider API keys must be added as encrypted server-side secrets after the provider
management API is implemented. Never put Gemini, Replicate or fal.ai keys in React code,
Vite variables prefixed with `VITE_`, or committed files.

## Next implementation stages

1. Bind D1 and verify the migration.
2. Implement secure admin authentication before exposing provider-management writes.
3. Implement the ranked AI provider list (editable provider name, role and rank dropdown).
4. Add encrypted provider credential storage and provider health tests.
5. Implement Gemini-first fallback orchestration.
6. Migrate customer accounts, wallet ledger, payment verification, image storage and the
   rest of the application before public launch.
