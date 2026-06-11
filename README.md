# X Frameza

**Capture. Share. Inspire.**

X Frameza is a curated, invite-only media-sharing platform for photography and film — inspired by Flickr, Unsplash, and 500px. Members upload photos and videos, build collections and portfolios, and interact through likes, favorites, comments, and follows. Administrators manage the entire platform from a dedicated dashboard.

> **Public registration is disabled by design.** Only administrators can create accounts. The "Sign up" button is intentionally informational — it explains the invite-only model and performs no account creation.

---

## Table of contents

- [Tech stack](#tech-stack)
- [Quick start (Docker)](#quick-start-docker)
- [Demo credentials](#demo-credentials)
- [Local development](#local-development)
- [Project structure](#project-structure)
- [User roles](#user-roles)
- [API reference](#api-reference)
- [Database schema](#database-schema)
- [Storage](#storage)
- [Security](#security)
- [SEO & performance](#seo--performance)
- [Preview / design mockups](#preview--design-mockups)
- [Environment variables](#environment-variables)

---

## Tech stack

| Layer        | Technology |
|--------------|-----------|
| Framework    | Next.js 15 (App Router, Server Components) |
| Language     | TypeScript |
| Styling      | Tailwind CSS + shadcn-style UI primitives (Radix) |
| Animation    | Framer Motion |
| Backend      | Next.js API Routes (Node runtime) |
| Database     | PostgreSQL |
| ORM          | Prisma |
| Auth         | NextAuth (Credentials provider, JWT sessions) + RBAC |
| Storage      | Pluggable abstraction — local filesystem (default) or S3 / MinIO |
| Images       | sharp (thumbnail generation, metadata) |
| Deployment   | Docker + Docker Compose |

---

## Quick start (Docker)

The only requirement is Docker with Compose. From the project root:

```bash
docker compose up --build
```

That single command will:

1. Start PostgreSQL.
2. Wait for the database, apply the schema, and **seed demo data** (20 users, 200 photos, 50 videos, 500 comments, collections, follows, likes).
3. Build and start the Next.js app.

When it finishes, open **http://localhost:3000**.

No additional manual setup is required. To run with MinIO object storage instead of local files:

```bash
STORAGE_DRIVER=s3 S3_ENDPOINT=http://minio:9000 S3_ACCESS_KEY=minioadmin S3_SECRET_KEY=minioadmin \
  docker compose --profile s3 up --build
```

To reset everything (including the database volume):

```bash
docker compose down -v
```

---

## Demo credentials

Seeded on first start:

| Role  | Email                       | Password    |
|-------|-----------------------------|-------------|
| Admin | `admin@xframeza.com`        | `Admin@123` |
| User  | `avabennett@xframeza.com`   | `User@123`  |

All 20 seeded users share the password `User@123` (e.g. `noahcastro@xframeza.com`, `miaokafor@xframeza.com`, …). The login page has one-click buttons to fill the demo admin/user credentials.

---

## Local development

Requires Node.js 20+ and a running PostgreSQL instance.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env        # adjust DATABASE_URL if needed

# 3. Apply the schema and generate the client
npm run prisma:generate
npm run prisma:push          # or: npm run prisma:migrate

# 4. Seed demo data
npm run db:seed

# 5. Start the dev server
npm run dev
```

App runs at http://localhost:3000.

---

## Project structure

```
x-frameza/
├── prisma/
│   ├── schema.prisma            # Full data model (16 tables)
│   ├── seed.ts                  # Demo data generator
│   └── migrations/              # Baseline SQL migration
├── scripts/
│   └── docker-entrypoint.mjs    # Wait-for-db → migrate → seed → start
├── src/
│   ├── app/
│   │   ├── (public pages)       # /, /explore, /media/[slug], /u/[username],
│   │   │                        # /collections, /search, /login, /upload,
│   │   │                        # /settings, /notifications
│   │   ├── admin/               # Admin dashboard (RBAC-protected)
│   │   ├── api/                 # REST API route handlers
│   │   ├── sitemap.ts, robots.ts, manifest.ts
│   │   └── layout.tsx, globals.css
│   ├── components/
│   │   ├── ui/                  # shadcn-style primitives
│   │   ├── layout/              # navbar, footer
│   │   ├── media/               # cards, grid, viewer, comments
│   │   ├── admin/               # dashboard widgets & tables
│   │   ├── auth/                # registration-restricted modal
│   │   └── ...
│   ├── lib/                     # prisma, auth, rbac, storage, data, utils,
│   │                            # validators, rate-limit, audit, queries
│   ├── types/                   # NextAuth type augmentation
│   └── middleware.ts            # Edge route protection
├── design/preview/              # Static HTML design mockups
├── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## User roles

### Guest (unauthenticated)
Can browse public photos/videos, search, view profiles, comments, and collections. Sees Login and Sign Up buttons. **Cannot** upload, comment, like, favorite, or follow. Clicking "Sign up" shows the *Registration Restricted* modal — there is no signup API, no account creation, no email verification.

### User
Login/logout, edit profile, upload photos & videos, create collections, like, favorite, comment (and delete own comments), follow users, and manage their own uploads. **Cannot** access the admin panel or manage other users.

### Admin
Everything a user can do, plus: create/edit/delete/suspend users, reset passwords, promote users, moderate media and comments, manage homepage/categories/tags, configure site settings, and view analytics & the audit log. Admin area lives at **`/admin`** and is protected by middleware + per-request RBAC checks.

---

## API reference

All routes live under `/api`. Mutating routes require a valid session; admin routes require the `ADMIN` role.

### Auth
- `POST /api/auth/[...nextauth]` — NextAuth credentials flow

### Media
- `GET  /api/media` — list (filters: `type`, `category`, `tag`, `author`, `q`, `sort`, cursor pagination)
- `POST /api/media` — create (user)
- `GET  /api/media/:id` — fetch by id or slug (increments views)
- `PATCH /api/media/:id` — update (owner/admin)
- `DELETE /api/media/:id` — delete (owner/admin)
- `POST /api/media/:id/like` — toggle like
- `POST /api/media/:id/favorite` — toggle favorite
- `GET/POST /api/media/:id/comments` — list / create comment
- `DELETE /api/comments/:id` — delete comment (author/admin)

### Social & content
- `POST /api/users/:username/follow` — toggle follow
- `PATCH /api/profile` — update own profile
- `POST /api/upload` — multipart upload (validation, thumbnail generation)
- `GET/POST /api/collections`, `GET/POST/DELETE /api/collections/:id`
- `GET /api/categories`, `GET /api/tags`
- `GET/POST /api/notifications`
- `GET /api/settings` — public site settings

### Admin (`ADMIN` only)
- `GET /api/admin/stats` — dashboard metrics + activity
- `GET/POST /api/admin/users`, `PATCH/DELETE /api/admin/users/:id` (incl. password reset)
- `GET /api/admin/media`, `PATCH/DELETE /api/admin/media/:id` (feature/hide/remove)
- `GET /api/admin/comments`, `DELETE /api/admin/comments/:id`
- `POST /api/admin/categories`, `PATCH/DELETE /api/admin/categories/:id`
- `POST /api/admin/tags`, `DELETE /api/admin/tags/:id`
- `GET/PUT /api/admin/settings`
- `GET /api/admin/audit` — audit log

---

## Database schema

PostgreSQL via Prisma. Tables: **User, Category, Tag, Media, MediaTag, Comment (nested), Like, Favorite, Follow, Collection, CollectionItem, Notification, SiteSetting, AuditLog**. Roles and statuses are PostgreSQL enums. See [`prisma/schema.prisma`](prisma/schema.prisma) for the authoritative definition.

---

## Storage

`src/lib/storage.ts` exposes a single `storage` interface with two drivers selected via `STORAGE_DRIVER`:

- **`local`** (default) — writes to `public/uploads`, served by Next at `/uploads/*`.
- **`s3`** — S3-compatible (AWS S3 or MinIO). Set `S3_ENDPOINT` (for MinIO), `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`. The `@aws-sdk/client-s3` dependency is loaded lazily and only required when this driver is active.

This keeps the architecture CDN-ready: point `S3_PUBLIC_URL` at your CDN domain.

---

## Security

- **JWT authentication** with NextAuth; sessions stored as signed JWTs.
- **Secure cookies** — NextAuth sets `httpOnly`, `sameSite`, and `secure` (in production) cookies.
- **Password hashing** with bcrypt (cost 10).
- **Role-based access control** — `requireUser` / `requireActiveUser` / `requireAdmin` guards on every protected route, plus edge `middleware.ts`. Stale-token defense: suspended/deleted accounts are re-checked against the DB.
- **Rate limiting** on uploads, comments, and media creation (`src/lib/rate-limit.ts`).
- **Input validation** with Zod on all write endpoints.
- **SQL injection protection** via Prisma's parameterized queries.
- **XSS protection** — React escapes all rendered content; no `dangerouslySetInnerHTML` for user data (only for trusted JSON-LD).
- **CSRF** — NextAuth's built-in CSRF tokens protect the auth flow; same-site cookies guard mutations.
- **Audit logging** — administrative and content actions are recorded in `AuditLog`.

---

## SEO & performance

- Per-page metadata, Open Graph, and Twitter cards (`generateMetadata`).
- `sitemap.xml` (dynamic, includes media & profiles), `robots.txt`, and a web manifest.
- JSON-LD structured data (`ImageObject` / `VideoObject`) on media pages.
- Lazy-loaded images, cursor-based pagination, infinite scroll, masonry layout.
- Next.js `standalone` output for small production images.

---

## Preview / design mockups

Static HTML design references are in [`design/preview/`](design/preview/) (homepage, media detail, profile, search, album, admin, upload, video player). The live, functional preview is the running app itself — every page listed below is fully interactive:

| Page              | Route |
|-------------------|-------|
| Homepage          | `/` |
| Explore           | `/explore` |
| Photo detail      | `/media/<slug>` |
| Video detail      | `/media/<slug>` (video) |
| Profile           | `/u/<username>` |
| Collections       | `/collections` |
| Search            | `/search?q=` |
| Upload            | `/upload` |
| Admin dashboard   | `/admin` |
| Notifications     | `/notifications` |

Dark mode is the default; toggle it from the navbar. The layout is fully responsive (mobile / tablet / desktop).

---

## Environment variables

See [`.env.example`](.env.example) for the full list. Key variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | — |
| `NEXTAUTH_SECRET` | JWT signing secret (use `openssl rand -base64 32`) | — |
| `NEXTAUTH_URL` | Canonical app URL | `http://localhost:3000` |
| `STORAGE_DRIVER` | `local` or `s3` | `local` |
| `MAX_UPLOAD_MB` | Max upload size | `50` |
| `SEED_ON_START` | Seed demo data on first container start | `true` |

---

## License

Provided as a demonstration project. Use freely.
