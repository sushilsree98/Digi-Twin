# Contributing to Digi-Twin

Thank you for your interest in contributing! This document explains how to get started.

---

## Code of conduct

Be kind, patient, and constructive. We welcome contributors of all skill levels.  
Harassment, discrimination, or personal attacks of any kind will not be tolerated.

---

## Ways to contribute

- **Bug reports** — open an issue with steps to reproduce
- **Feature requests** — open an issue describing the use case
- **Bug fixes** — pick an issue labeled `good first issue` or `bug`
- **Features** — discuss in an issue before opening a large PR
- **Docs / examples** — always welcome

---

## Local development setup

```bash
# Prerequisites: Node >= 20, pnpm >= 9, Docker (for Postgres)
git clone https://github.com/your-org/digi-twin-monorepo.git
cd digi-twin-monorepo

# Install dependencies
pnpm install

# Start Postgres only
docker compose up postgres -d

# Copy and configure env
cp .env.example .env
# Set DATABASE_URL=postgresql://digitwin:digitwin_secret@localhost:5432/digitwin_db

# Push schema + seed
cd apps/api && pnpm db:push && pnpm db:seed && cd ../..

# Start dev servers
pnpm dev
```

---

## Project structure

```
apps/web/         Next.js frontend
  src/
    app/          Next.js App Router pages
    components/   Reusable UI components
      ui/         Primitive components (button, input, dialog…)
      viewer/     3D viewer components (ModelViewer, TagForm, TagPanel…)
      dashboard/  Dashboard listing components
    context/      React contexts (auth)
    lib/          API client, utilities

apps/api/         Express REST API
  src/
    db/           Prisma client + seed
    middleware/   auth, validate, upload, errorHandler
    routes/       auth, dashboards, models, tags
  prisma/
    schema.prisma Prisma schema
    migrations/   SQL migrations

packages/shared/  Shared Zod schemas + TypeScript types
  src/
    schemas/      auth, dashboard, model, tag, api
```

---

## Commit convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(scope): short description

[optional body]
[optional footer]
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`

Examples:
```
feat(viewer): add tag color picker
fix(api): handle missing file extension in upload
docs: update quickstart instructions
chore(deps): bump three to 0.171.0
```

---

## Pull request process

1. **Fork** the repo and create a branch from `main`:
   ```bash
   git checkout -b feat/my-feature
   ```

2. **Make your changes** — keep PRs focused; one feature/fix per PR.

3. **Type-check before pushing:**
   ```bash
   pnpm typecheck
   ```

4. **Write a clear PR description** explaining *what* changed and *why*.

5. **Link related issues** using `Closes #123` in the PR description.

6. **Be responsive** to review comments.

---

## Adding a new API endpoint

1. Add the Zod schema to `packages/shared/src/schemas/`
2. Run `pnpm --filter @digi-twin/shared build`
3. Add the Prisma model/migration if schema changes: `pnpm db:push` (dev) or create a migration
4. Add the Express route in `apps/api/src/routes/`
5. Mount it in `apps/api/src/index.ts`
6. Update `apps/web/src/lib/api.ts` with the new client function
7. Update the API reference in `README.md`

---

## Adding a new UI component

1. Place primitive components in `apps/web/src/components/ui/`
2. Place feature-specific components in the relevant subfolder (`viewer/`, `dashboard/`, etc.)
3. Follow existing naming conventions (`kebab-case` filenames, `PascalCase` component names)
4. Keep components focused — prefer composition over large monolithic components

---

## Questions?

Open a [GitHub Discussion](https://github.com/your-org/digi-twin-monorepo/discussions) for design questions or ideas.
