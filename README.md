# Interactive Portfolio Room

An interactive developer portfolio built as an explorable 3D room — walk around a scene, interact with objects, and open project, skill, and contact panels. A recruiter mode offers the same content as a fast, linear page for people who want the proof of work without the game.

**Live:** <https://marcodiaz.me>

![License](https://img.shields.io/badge/license-MIT-blue)
![Node](https://img.shields.io/badge/node-%3E%3D22.12-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![CI](https://github.com/eldmark/game-portafolio/actions/workflows/deploy.yml/badge.svg)

---

## Screenshots

| The room | Hallway to the themed rooms |
| --- | --- |
| ![The main room](assets/images/room.webp) | ![Hallway with one door per CV track](assets/images/hallway.webp) |
| **AI & Machine Learning room** — each node of the network is a project | **Bookshelf** — one book per skill group |
| ![Neural network close-up](assets/images/ai-room.webp) | ![Bookshelf close-up](assets/images/bookshelf.webp) |
| **Project page** | **Recruiter mode** — the same content as one page |
| ![Project page](assets/images/project.webp) | ![Recruiter mode](assets/images/recruiter.webp) |

| Landing | Phone |
| --- | --- |
| ![Landing](assets/images/landing.webp) | ![The room on a phone](assets/images/mobile.webp) |

---

## Features

- **A 3D room to walk through** — React Three Fiber scene; walk with WASD/arrows or a virtual joystick on phones, press E (or tap the action button) at a glowing marker.
- **Five themed rooms, one per CV** — Backend, Full Stack, Systems & Performance, AI & Machine Learning and Data, reached through a hallway of doors. Each has its own centerpiece holding its projects: a NAS with one drive per project, a Linux desktop with project icons, a game console, a neural network, and a data dashboard. An Archive room keeps the rest.
- **Close-ups instead of panels** — the bookshelf (a book per skill group that slides out and opens), the trophy shelf (each trophy links to the project behind it) and the centerpieces zoom the camera in; a project opens as a full page with a container-transform animation.
- **Recruiter mode** (`/#/recruiter`) — one page: results, the five tracks, selected work, experience, achievements, skills and contact.
- **English and Spanish** — i18next for the UI and translated portfolio content.
- **Atmosphere** — a window that follows the visitor's local time (morning, noon, sunset, night), per-room ambience and sound effects generated with Web Audio, a music player with volume controls, and an intro that zooms into Guatemala on the map.
- **Adaptive performance** — resolution and shadows scale down from the measured frame rate; the 3D scene pauses while a full page is open.
- **Full-stack backend** — Express + Prisma + PostgreSQL API serving projects, skills, experiences, posts, goals and trophies; content syncs from `packages/shared` on every deploy.
- **Admin dashboard** — JWT-authenticated CRUD for all portfolio content, including the trophy shapes.
- **Consent-first analytics** — nothing is recorded until the visitor accepts; terms and privacy live in the footer.
- **Auto devlog** — a signed GitHub push webhook generates a live activity feed.
- **Offline-tolerant frontend** — bundled fallback content keeps the site useful if the API is down.
- **CI/CD** — GitHub Actions typechecks, lints and tests with an 85% coverage gate, then builds images, pushes them to GHCR, and the server only pulls and restarts.

---

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, TypeScript, React Router, React Three Fiber, Drei, Zustand, Framer Motion |
| Backend | Node.js, Express, Prisma, PostgreSQL, Zod |
| Infrastructure | Docker, Docker Compose, Nginx, Let's Encrypt, GitHub Actions, GHCR |
| Testing | `node:test` (Node built-in runner) + `tsx` |

### Why this stack

**React + Vite + TypeScript** keep iteration fast while the room, overlays, and recruiter view stay strongly typed. The heaviest views are code-split with `React.lazy`/`Suspense` in [App.tsx](apps/frontend/src/App.tsx) so a visitor does not download the 3D scene, audio, and recruiter mode up front.

**Zustand** is the right size for the global state this app actually has — overlays, audio, tutorial visibility, interaction flags. A heavier store would add ceremony without improving anything.

**React Three Fiber + Drei** make the 3D room the differentiator while staying inside the React component model, so scene pieces can be lazily mounted like any other component.

**Express + Prisma + PostgreSQL** fit a genuinely relational domain (projects, skills, experiences, messages, visits, analytics) with predictable queries and real migrations.

**Docker + GitHub Actions + GHCR** solve a concrete constraint: the production host is a 1 GB VM. Building images on the server would exhaust its RAM and disk, so builds run in CI and the server only pulls ready-made images.

**Fallback-first data loading** — [`usePortfolioData`](apps/frontend/src/lib/usePortfolioData.ts) renders bundled content immediately and hydrates from the API when it responds, so a slow or down backend degrades quietly instead of showing an empty page.

---

## Architecture

```mermaid
flowchart TD
    Browser["🌐 Browser"]
    Nginx["Nginx — host<br/>TLS via Let's Encrypt"]
    Frontend["frontend :8082<br/>Nginx + Vite build"]
    Backend["backend :4000<br/>Express + Prisma"]
    Postgres[("postgres :5432<br/>internal only")]

    Browser -->|HTTPS| Nginx
    Nginx -->|/| Frontend
    Nginx -->|/api/| Backend
    Backend --> Postgres
```

The browser never talks to the backend port directly — all API traffic goes through `/api` on the same origin, which keeps CORS simple and avoids mixed-content issues. Postgres is not published to the host; only the backend reaches it over the Compose network.

Full breakdown — request pipeline, data model, frontend modules, and the reasoning behind each decision: [documentations/architecture.md](documentations/architecture.md).

### Repository layout

```text
.
├── apps
│   ├── backend          # Express + Prisma API
│   │   ├── prisma       # schema, migrations, seed
│   │   ├── src
│   │   └── test
│   └── frontend         # Vite + React client
│       ├── src
│       └── test
├── packages
│   └── shared           # Zod contracts shared by both apps
├── documentations       # public documentation
├── docs                 # internal notes and runbooks
├── docker-compose.yml       # local dev stack (hot reload)
├── docker-compose.prod.yml  # production (GHCR images)
└── .github/workflows/deploy.yml
```

---

## Documentation

| Document | Covers |
| --- | --- |
| [architecture.md](documentations/architecture.md) | Topology, repository layout, backend layers, data model, frontend structure |
| [deployment.md](documentations/deployment.md) | CI/CD pipeline, images, Compose topology, configuration, rollback |
| [api.md](documentations/api.md) | Endpoint reference, response envelope, auth, rate limits, webhooks |
| [security.md](documentations/security.md) | Threat model, auth, validation, network exposure, known limitations |
| [operations.md](documentations/operations.md) | Commands, health checks, database ops, troubleshooting, incident response |

---

## Getting Started

### Prerequisites

- Node.js `>= 22.12.0` (the Docker images use Node 24 LTS)
- npm `>= 10.2.0`
- PostgreSQL (or Docker)

### Setup

```bash
git clone https://github.com/eldmark/game-portafolio.git
cd game-portafolio
npm install

cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env

npm run db:bootstrap   # migrate + seed
npm run dev
```

- Frontend: <http://localhost:3000>
- API: <http://localhost:4000>

> The seed script is destructive — it wipes existing records before recreating them. Use it on development databases only.

Portfolio content (projects, experiences, skills) lives in `packages/shared/src/content.ts`. To push edits to a live database without wiping it, run `npm run db:sync-content --workspace @portfolio/backend` (details in [operations.md](documentations/operations.md#updating-portfolio-content-in-production)). Visual decisions are recorded in [DESIGN.md](DESIGN.md).

### Environment variables

**`apps/backend/.env`**

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Signing secret for admin tokens (HS256) |
| `CORS_ORIGIN` | Comma-separated allowlist of browser origins |
| `RESEND_API_KEY` | Contact form delivery |
| `CONTACT_EMAIL` | Destination inbox |
| `GITHUB_WEBHOOK_SECRET` | HMAC secret for the devlog webhook |

**`apps/frontend/.env`**

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | `http://localhost:4000` locally, `/api` in production |

> In production `VITE_API_URL` must be `/api`. Baking a host and port into the bundle bypasses the reverse proxy and reintroduces CORS problems.

### Docker (local)

```bash
docker compose up -d --build   # or: npm run docker:up
npm run docker:down
```

Hot reload: the frontend runs Vite (HMR) on http://localhost:3000 and the backend runs `tsx watch` on :4000, with `src/` bind-mounted. Edits to `packages/shared/src` are rebuilt automatically. Rebuild (`--build`) after changing dependencies. If file changes are not detected (Docker Desktop on macOS/Windows), set `CHOKIDAR_USEPOLLING=true` in `.env`. Production uses `docker-compose.prod.yml`.

### Routes

`HashRouter` keeps URLs hash-based, so the app stays portable across hosts that do not guarantee SPA rewrite rules: `/#/`, `/#/recruiter`, `/#/admin/login`.

---

## API

Successful responses are `{ "data": ... }`; errors are `{ "error": "message" }`.

Public endpoints cover projects, skills, experiences, posts, goals, trophies, the devlog feed, and aggregate analytics. Writes cover the contact form and session telemetry. Everything under `/admin` requires a bearer token, and `/webhooks/github` requires an HMAC signature.

Full endpoint reference with request and response shapes: [documentations/api.md](documentations/api.md).

---

## Security

The admin surface is scoped to a **single administrator** — the portfolio owner. Every authenticated user shares the same privilege level by design: there are no roles or permission tiers. That is a deliberate trade-off for a personal site and **not** an enterprise IAM design. Do not reuse this auth layer for multi-tenant or multi-role applications.

Headline controls: bcrypt password hashing, HS256 JWTs with a pinned algorithm and 1-hour expiry, per-route rate limiting, Zod validation on every request body, `helmet` headers with an explicit CORS allowlist, an unpublished database, and constant-time HMAC verification on the webhook.

Threat model, control details, and known limitations: [documentations/security.md](documentations/security.md).

---

## Testing

The suite runs on the Node.js built-in test runner with `tsx` for TypeScript, and `c8` for coverage.

```bash
npm test                 # everything
npm run test:coverage    # everything, failing under the coverage thresholds
```

Coverage is measured over **every** source file in scope (`all: true`), not only the files a test happens to import. CI fails below **85%** lines, statements and functions, and **80%** branches.

**Backend** — every route through the real Express app on an ephemeral port (public, admin with JWT, auth, GitHub webhook with HMAC), services, middleware, error mapping and the shared Zod contracts. Prisma and Resend are mocked; no database or network is needed.

**Frontend** — the logic modules: the zustand stores, the API client, rooms and camera focus, consent, time of day, audio settings, the bookshelf layout and the i18n dictionaries. React components and the 3D scene (`*.tsx`) are verified with browser screenshots rather than unit tests.

### Quality commands

```bash
npm test
npm run typecheck
npm run lint
npm run format
```

---

## Deployment

Production runs on a 1 GB VM behind Nginx with Let's Encrypt TLS. Images are **built in CI, never on the server** — a build on the host would exhaust its RAM and disk.

Push to `main` → GitHub Actions builds both images → pushes them to GHCR → the server pulls and recreates containers via [docker-compose.prod.yml](docker-compose.prod.yml).

Pipeline details, required secrets, and rollback: [documentations/deployment.md](documentations/deployment.md). Day-two operations and troubleshooting: [documentations/operations.md](documentations/operations.md).

---

## A Note on Project Sources

This portfolio mixes public personal and academic projects — linked to their repositories — with professional client work whose source cannot be published because it belongs to a company or falls under an NDA.

For private work, the portfolio still exposes what matters for evaluation: architecture summary, stack decisions, technical challenges, deployment notes, and demo media where available. The goal is to be explicit about code ownership boundaries rather than present confidential work as public.

---

## Roadmap

- Video demos for every project that has one
- Timeout handling around outbound Resend requests
- End-to-end browser tests for the room's main flows

---

## License

[MIT](LICENSE) © Marco Alejandro Díaz Castañeda

---

## Contact

**Marco Alejandro Díaz Castañeda** — Full Stack Software Engineer

[Portfolio](https://marcodiaz.me) · [GitHub](https://github.com/eldmark)
