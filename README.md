# Programming Hero — Project Submission & Review Dashboard

A full-stack **project submission and review dashboard** built for the
*Associate Web Instructor* hiring assessment.

Students submit their projects (repo + live link + description); mentors
review, approve or reject them with feedback, and track aggregated stats —
wrapped in a **Programming Hero** themed UI (Electric Violet `#BB09F9` on
Haiti `#0C0518` ✨).

---

## ✨ Features

### Submission Portal (Student)

- 📝 Form to submit project name, repo URL, live link and description
- 🛡️ **Triple-layer duplicate prevention**
  1. shared Zod schema validation on client *and* server
  2. service-level lookup with a friendly 409 message
  3. database unique constraint `@@unique([studentId, repoUrl])` — the guarantee
  - repo URLs are normalized (casing, trailing slash, `.git`) before comparison
- 🚦 Rate limiting: **5 submissions / 15 min** per user (`express-rate-limit`)
- 👀 Personal submission list with status + mentor feedback

### Review Dashboard (Mentor)

- 📊 Aggregated stats: total / pending / approved / rejected (server-side
  `count()` queries with a 30s in-memory cache, invalidated on every write)
- 📋 Paginated data table (`skip`/`take` in PostgreSQL — never array slicing)
- 🎛️ Status filters implemented **server-side** via URL searchParams
  (`/mentor?status=APPROVED&page=2` — shareable, refresh-safe)
- ✅❌ Approve / reject actions with an optional feedback note
  (status change + feedback written in one nested Prisma mutation)
- 🔎 Details dialog: full description, repo/live links and review history
  before deciding; decided items can be flipped (same-status repeats → 409)

### Authentication & RBAC

- 🔐 **Dual tokens**: 10-minute access JWT + 7-day *rotating* refresh token, both in
  **httpOnly cookies** — never accessible to JS. Refresh tokens are opaque, stored
  only as SHA-256 hashes, single-use, and replay of a used token revokes the whole
  session family. The client silently refreshes on 401 (single-flight) and retries.
- 👨‍🎓 Students self-signup; 🧑‍ mentors/admins are **seeded directly in the
  database** (no API endpoint can ever create a privileged account)
- 🚧 Route guards on three layers:
  1. `client/src/proxy.ts` (Next.js 16 proxy) — session cookie + JWT role claim
     for redirect UX (unverified by design; Edge can't hold the secret)
  2. client `useMe()` guards — role-aware redirects inside the pages
  3. Express `checkAuth` + `requireRole("MENTOR")` middleware — the API
     itself never trusts the frontend

---

## ✅ Requirement Coverage

| Assessment requirement | Implementation |
| ---------------------- | -------------- |
| TypeScript end-to-end | strict TS across `shared/`, `server/`, `client/` |
| Next.js + Tailwind + shadcn | App Router, Tailwind v4 tokens, shadcn/base-ui components |
| Express + PostgreSQL + Prisma | `server/src/app.ts`, `server/prisma/schema/*.prisma` |
| JWT role-based auth | httpOnly JWT cookie + `checkAuth` / `requireRole` |
| Student submission form | `components/modules/student/submission-form.tsx` |
| Robust validation | shared Zod schemas + `validate` middleware (client reuses them) |
| Duplicate prevention | URL normalization → friendly 409 → DB `@@unique([studentId, repoUrl])` |
| Rate limiting | 5 submissions / 15 min per user, keyed by user id |
| Paginated mentor table | Prisma `skip`/`take` + `meta` pagination envelope |
| Approve / reject | `PATCH /submissions/:id/review` + `ReviewFeedback` model |
| Server-side status filters | `?status=` → Prisma `where`, never client-side slicing |
| Aggregated stats | four `count()` queries + 30s TTL cache, invalidated on writes |
| Login + student signup | `/login`, `/signup` (role never accepted from the client) |
| Seeded admin/mentor | `server/prisma/seed.ts` |
| One-click demo login | Student / Mentor buttons on `/login` |

---

## 🧱 Tech Stack

| Layer      | Tech                                                        |
| ---------- | ----------------------------------------------------------- |
| Frontend   | Next.js 16 (App Router) · TanStack Query · TailwindCSS v4 · shadcn/ui |
| Backend    | Express 5 · Zod · helmet · cors · express-rate-limit         |
| Database   | PostgreSQL 16 · Prisma ORM 6                                |
| Auth       | JWT (`jsonwebtoken`) · bcryptjs · httpOnly cookies          |
| Monorepo   | pnpm workspaces — `client/`, `server/`, `shared/`           |

The `shared/` package is the single source of truth for validation schemas,
types and constants — the form and the API can never disagree.

---

## 📂 Structure

```
├── client/                       # Next.js app
│   └── src/
│       ├── app/
│       │   ├── (public)/(authentication)/   # /login /signup
│       │   ├── (public)/(marketing)/        # /
│       │   └── (dashboard)/                 # /dashboard /mentor
│       ├── api/                  # typed API functions (auth.api.ts, submission.api.ts)
│       ├── hooks/                # TanStack Query hooks (auth.hook.ts, submission.hook.ts)
│       ├── components/
│       │   ├── layout/           # navbar, auth shell
│       │   ├── modules/          # auth / student / mentor feature components
│       │   └── ui/               # shadcn primitives
│       ├── providers/            # QueryClientProvider + Toaster
│       ├── types/                # shared type re-exports
│       ├── lib/                  # apiClient, roles, utils
│       └── proxy.ts              # route guard (Next 16 "middleware")
├── server/                       # Express API
│   ├── prisma/                   # schema/*.prisma (one file per model) + seed.ts
│   └── src/
│       ├── app/
│       │   ├── config/           # env validation + typed config
│       │   ├── lib/              # prisma, jwt, cookies
│       │   ├── middleware/       # checkAuth, validate, rateLimiter, errors
│       │   ├── module/
│       │   │   ├── auth/         # route · controller · service · validation · interface
│       │   │   └── submission/   # route · controller · service · validation · interface
│       │   └── utils/            # AppError, catchAsync, pagination, sendResponse
│       ├── app.ts                # express app + route mounting
│       └── server.ts             # listen + graceful shutdown
└── shared/                       # zod schemas + types used by BOTH apps
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20+ · pnpm 9+
- PostgreSQL 14+ running locally

### Setup

```bash
# 1. Install everything (pnpm workspaces)
pnpm install

# 2. Configure the server env
cp server/.env.example server/.env
#    → set DATABASE_URL + a JWT_SECRET (min 16 chars)

# 3. Create the database, run migrations, seed demo data
createdb ph_submissions          # or use any Postgres you like
pnpm db:migrate
pnpm db:seed

# 4. Run both apps (server :4000 + client :3000)
pnpm dev
```

Open **http://localhost:3000** 🚀

### Demo accounts (seeded)

| Role    | Email                            | Password     |
| ------- | -------------------------------- | ------------ |
| Student | `rafi@student.com`               | `Student123!`|
| Student | `nusrat@student.com` (+3 more)   | `Student123!`|
| Mentor  | `admin@programming-hero.com`     | `Mentor123!` |
| Mentor  | `mentor@programming-hero.com`    | `Mentor123!` |

---

## 🔌 API Overview

| Method | Endpoint                          | Access  | Notes                                |
| ------ | --------------------------------- | ------- | ------------------------------------ |
| POST   | `/api/v1/auth/signup`             | public  | students only, role forced server-side |
| POST   | `/api/v1/auth/login`              | public  | sets httpOnly JWT cookie             |
| POST   | `/api/v1/auth/refresh`            | cookie  | rotates refresh token, new access JWT |
| POST   | `/api/v1/auth/logout`             | public  | revokes refresh family, clears cookies |
| GET    | `/api/v1/auth/me`                 | any     | current user (fresh from DB)         |
| POST   | `/api/v1/submissions`             | student | rate-limited 5/15min, dup-checked    |
| GET    | `/api/v1/submissions/mine`        | student | own submissions + feedback           |
| GET    | `/api/v1/submissions`             | mentor  | `?status=&page=&limit=` server-side  |
| GET    | `/api/v1/submissions/stats`       | mentor  | aggregated counts (cached ~30s)      |
| PATCH  | `/api/v1/submissions/:id/review`  | mentor  | approve/reject + optional note       |

Every response uses one envelope: `{ success, message, data, meta }` on
success and `{ success, message, errors }` on failure (field-keyed errors feed
the forms directly).

In development the Next.js server proxies `/api/*` → `http://localhost:4000`,
so the browser only ever talks to one origin and cookies flow without CORS.

---

## 🧪 Design Decisions (the "intentional ambiguities")

- **One student, many submissions** — allowed, but never the *same repo twice*
  (`(studentId, repoUrl)` unique). Mentors can flip a decision (Approved ↔ Rejected); repeating the same one is rejected.
- **Feedback is a separate model** (1—N per submission) instead of a column,
  so notes accumulate with author + timestamp — and it gives the schema
  real relations to teach with.
- **`liveUrl` is optional** — not every course project is deployed.
- **Stats cache**: a tiny in-memory TTL cache (30s) + explicit invalidation
  on writes — the same shape a Redis layer would have, at dashboard scale.
- **Role freshness**: the role lives in the 10-minute access JWT, so authorization
  costs no DB read per request. Every refresh re-reads the role from the database,
  so a demoted/deleted user loses access within 10 minutes.
- **Duplicates are per student** — two students may submit the same repo.
- **Security**: helmet, credentialed CORS, 100kb body limit, no stack traces
  in production responses, bcrypt cost 10, no account-enumeration on login.

---

## 🧪 Tests

```bash
pnpm --filter @ph/shared build && pnpm --filter server test
```

## 🎥 Teaching Material

This project doubles as the demo project for the video lessons — the JWT/RBAC
middleware, the Prisma relations, the defensive form validation and the
mentor dashboard data flow map directly onto the lesson topics.

---

## ☁️ Live Demo & Deployment

| App           | URL                                              |
| ------------- | ------------------------------------------------ |
| **Dashboard** | https://ph-submissions-web.onrender.com          |
| **API**       | https://ph-submissions-api.onrender.com/api/v1   |
| **Health**    | https://ph-submissions-api.onrender.com/api/v1/health |

Both apps are deployed on **Render** (Singapore, free plan) and auto-deploy
from `main`. Free instances spin down when idle — the first request can take
up to ~60 seconds to cold-start.

The database is **Neon PostgreSQL 17** (project `polished-silence-98779098`,
pooled connection, `ph_submissions`), migrated with `prisma migrate deploy`
and seeded with the demo accounts above.

### Environment variables

**API — Render web service**

| Key              | Value                                                        |
| ---------------- | ------------------------------------------------------------ |
| `DATABASE_URL`   | Neon **pooled** connection string (`...-pooler...?sslmode=require`) |
| `JWT_SECRET`     | 32-byte random hex (`openssl rand -hex 32`)                  |
| `JWT_EXPIRES_IN` | `10m`                                                        |
| `JWT_REFRESH_EXPIRES_DAYS` | `7`                                                |
| `COOKIE_SECURE`  | `true` (HTTPS)                                               |
| `CLIENT_ORIGIN`  | comma-separated origins, e.g. `http://localhost:3000,https://ph-submissions-web.onrender.com` |
| `NODE_ENV`       | `production`                                                 |
| `NODE_VERSION`   | `22.14.0`                                                    |

**Client — Render web service**

| Key               | Value                                    |
| ----------------- | ---------------------------------------- |
| `API_PROXY_URL`   | `https://ph-submissions-api.onrender.com` |
| `NODE_ENV`        | `production`                             |
| `NODE_VERSION`    | `22.14.0`                                |

The Next.js rewrite proxies `/api/*` to `API_PROXY_URL` **server-side**, so the
browser only ever talks to one origin and the httpOnly cookie flows without
CORS.

### Deploy notes

```bash
# API build / start
corepack enable && pnpm install --frozen-lockfile --prod=false \
  && pnpm --filter @ph/shared build && pnpm --filter server build
node server/dist/server.js

# Client build / start
corepack enable && pnpm install --frozen-lockfile --prod=false \
  && pnpm --filter @ph/shared build && pnpm --filter client build
pnpm --filter client start
```

- Apply migrations in the release step with
  `pnpm --filter server db:deploy` (`prisma migrate deploy` — never
  `migrate dev`). The server build also runs `prisma generate`.
- Local production check: `pnpm build && pnpm start`, with
  `CLIENT_ORIGIN` and `API_PROXY_URL` pointed at the local ports.

## 📄 License

MIT — built as an assessment submission for Programming Hero.
