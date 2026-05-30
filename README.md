# Digi-Twin

**Map live data onto 3D models — see what your numbers mean in space.**

Digi-Twin is an open-source digital twin platform. Upload any GLTF/GLB model, click a surface to place a tag, and bind it to a static value or a live external API. Temperature on a shelf, price on a cabinet, trends on a nightstand — data lives where the asset lives, not in a spreadsheet row.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)](docker-compose.yml)
[![pnpm](https://img.shields.io/badge/pnpm-workspace-F69220?logo=pnpm&logoColor=white)](pnpm-workspace.yaml)

![Digi-Twin dashboard — 3D isometric room with static, live, table, and chart tags mapped to objects in the scene](docs/images/dashboard-preview.png)

---

## How Digi-Twin helps

Traditional dashboards show numbers in tables and charts, but they rarely answer *where* something is happening. Digi-Twin closes that gap by anchoring data to physical locations inside an interactive 3D scene.

| Use case | What you get |
|----------|--------------|
| **IoT & smart buildings** | See sensor readings (temperature, humidity, occupancy) on the exact room or device in a floor plan |
| **Facility management** | Spot-check asset status, maintenance notes, or alerts on equipment in a plant or warehouse model |
| **Retail & product demos** | Show live price, stock, or ratings on products in a 3D showroom |
| **Operations & monitoring** | Pull metrics from any REST API and display them as values, key-value tables, or sparkline charts on the model |
| **Stakeholder presentations** | Give non-technical audiences an intuitive spatial view instead of raw JSON or dashboards |

**In short:** Digi-Twin turns abstract API responses and static labels into spatial context — so teams can understand, communicate, and act on data faster.

---

## Features

- **Upload GLTF / GLB models** — drag-and-drop or file picker, up to 50 MB
- **Click-to-tag** — click any surface point on the 3D model to place a labeled tag
- **Static tags** — attach a plain text or number value to any point (e.g. room temperature, asset ID)
- **Live API tags** — bind an external REST endpoint; the backend proxies the call and extracts nested JSON paths
- **Rich display modes**
  - **Single value** — one live or static metric (e.g. price `₹ 120`)
  - **Multi-value table** — key-value pairs from one or more API fields (e.g. Value, Rating)
  - **Line chart** — time-series or array data rendered as an inline sparkline or full modal chart
- **Dashboard management** — create, browse, and delete dashboards; each dashboard holds one 3D model
- **Demo out of the box** — new accounts get a sample isometric room with static, live, table, and chart tags pre-configured
- **Mobile responsive** — collapsible sidebar and touch-friendly 3D canvas
- **Single Docker command** — `docker compose up --build` spins up the full stack

---

## Architecture

```
digi-twin-monorepo/
├── apps/
│   ├── web/          Next.js 15 + React Three Fiber (frontend)
│   └── api/          Express + Prisma + PostgreSQL (backend)
├── packages/
│   └── shared/       Shared Zod schemas + TypeScript types
├── docker-compose.yml
└── ...
```

```
Browser → Next.js (port 3000) → /api/v1/* rewrites → Express API (port 3001) → PostgreSQL
                                                                              → /uploads (GLTF files)
                                                                              → External APIs (live tag proxy)
```

---

## Quickstart

> Requires [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/) v2.

```bash
# 1. Clone
git clone https://github.com/your-org/digi-twin-monorepo.git
cd digi-twin-monorepo

# 2. Configure environment
cp .env.example .env
# Edit .env and change JWT_SECRET to a strong random string

# 3. Start everything
docker compose up --build
```

Open **http://localhost:3000** in your browser.

Demo credentials (seeded automatically):

- Email: `demo@digitwin.dev`
- Password: `password123`

The demo account includes a pre-built dashboard with a sample 3D model and live API tags (Fake Store API). **New sign-ups** also receive this sample dashboard automatically — no empty state on first login.

---

## Environment variables

Copy `.env.example` to `.env` and adjust as needed.

| Variable | Default | Description |
|----------|---------|-------------|
| `POSTGRES_USER` | `digitwin` | PostgreSQL username |
| `POSTGRES_PASSWORD` | `digitwin_secret` | PostgreSQL password |
| `POSTGRES_DB` | `digitwin_db` | PostgreSQL database name |
| `JWT_SECRET` | *(change this!)* | Secret for signing JWTs |
| `JWT_EXPIRES_IN` | `7d` | Token expiry |
| `UPLOAD_MAX_SIZE_MB` | `50` | Max upload size in MB |
| `ALLOWED_ORIGIN` | `http://localhost:3000` | CORS allowed origin |
| `WEB_PORT` | `3000` | Host port for the web app |

---

## Local development (without Docker)

Prerequisites: Node.js ≥ 20, pnpm ≥ 9, Docker (only for Postgres).

```bash
# 1. Install dependencies
pnpm install

# 2. Configure env vars (one-time)
cp .env.example .env
cp apps/api/.env.local.example apps/api/.env.local

# 3. Start Postgres in the background
docker compose up postgres -d

# 4. Generate Prisma client, apply migrations, seed demo data
cd apps/api
npx prisma generate
pnpm db:migrate
pnpm db:seed
cd ../..

# 5. Start everything (web + api + shared in watch mode)
pnpm dev
```

- Web: http://localhost:3000
- API: http://localhost:3001
- Prisma Studio: `cd apps/api && pnpm db:studio`

### How env loading works locally

- **Root `.env`** holds shared values (DB credentials, JWT secret, web URL).
- **`apps/api/.env.local`** (gitignored) overrides `DATABASE_URL` to point at
  `localhost:5432` instead of the Docker hostname `postgres:5432`.
- Both files are loaded automatically by [`apps/api/src/index.ts`](apps/api/src/index.ts)
  on startup. In Docker, neither file is used — env vars come from `docker-compose.yml`.

---

## API reference

All routes are prefixed `/api/v1`.

### Auth

| Method | Path | Body | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | `{email, password, name}` | Create account |
| POST | `/auth/login` | `{email, password}` | Login, returns JWT |

### Dashboards *(Bearer required)*

| Method | Path | Description |
|--------|------|-------------|
| GET | `/dashboards` | List all dashboards |
| POST | `/dashboards` | Create dashboard |
| GET | `/dashboards/:id` | Get dashboard with model + tags |
| PATCH | `/dashboards/:id` | Update name/description |
| DELETE | `/dashboards/:id` | Delete dashboard |
| POST | `/dashboards/:id/model` | Upload GLTF/GLB (multipart `file`) |

### Models *(Bearer required)*

| Method | Path | Description |
|--------|------|-------------|
| GET | `/models/:id/file` | Stream the GLTF file |
| GET | `/models/:id/tags` | List tags |
| POST | `/models/:id/tags` | Create tag |

### Tags *(Bearer required)*

| Method | Path | Description |
|--------|------|-------------|
| PATCH | `/tags/:id` | Update tag |
| DELETE | `/tags/:id` | Delete tag |
| GET | `/tags/:id/live` | Proxy API call for live value |

---

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend framework | Next.js 15 (App Router, standalone output) |
| 3D engine | Three.js + React Three Fiber + Drei |
| UI | Tailwind CSS + Radix UI primitives |
| Charts | Chart.js + react-chartjs-2 |
| Forms | React Hook Form + Zod |
| Backend | Express 4 |
| ORM | Prisma 5 |
| Database | PostgreSQL 16 |
| Auth | JWT (bcrypt passwords) |
| File uploads | Multer (local volume) |
| Monorepo | Turborepo + pnpm workspaces |
| Containers | Docker + Docker Compose |

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, code style, and pull request guidelines.

---

## License

[MIT](LICENSE) — free for personal and commercial use.
