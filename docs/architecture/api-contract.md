# API Contract — Ghost Project Team Introduction Website (Phase 1 MVP)

This document defines the locked HTTP API and data contracts between the Backend (`backend/`) and Frontend (`frontend/`).

---

## 1. Base URL & Proxy Configuration

- **Backend Base URL**: `http://localhost:4000` (configurable via `PORT` environment variable; defaults to `4000`).
- **Frontend Dev Proxy (Vite)**:
  - Frontend runs on `http://localhost:5173` by default.
  - Requests to `/api` are proxied to `http://127.0.0.1:${BACKEND_PORT || 4000}`.
  - Frontend clients may optionally override the API origin via `VITE_API_BASE_URL`.
- **Content-Type**: All API request/response bodies use `application/json; charset=utf-8`.

---

## 2. CORS Policy

- CORS is enabled on the backend (`Access-Control-Allow-Origin: *` by default, configurable via `CORS_ORIGIN`) supporting `GET` and `OPTIONS` preflight requests.
- Vite dev server origins (`http://localhost:5173`, `http://127.0.0.1:5173`) and Playwright E2E origins work seamlessly without additional credentials headers.

---

## 3. Data Schemas (`Member`)

### 3.1 TypeScript Definitions

```typescript
export type Role = "PM" | "BA" | "FE" | "BE";

export interface ExperienceItem {
  period: string;
  title: string;
  organization: string;
  summary: string;
}

export interface FeaturedProject {
  name: string;
  description: string;
  role: string;
  url?: string;
}

export interface MemberContacts {
  email?: string;       // raw address e.g. "name@domain.com"; FE builds mailto:<email>
  linkedinUrl?: string; // https://...
  githubUrl?: string;   // https://...
}

export interface Member {
  id: string;           // URL-safe slug e.g. "pm-minh-anh"
  fullName: string;
  role: Role;           // "PM" | "BA" | "FE" | "BE"
  avatarUrl: string;    // e.g. "/avatars/pm.svg" (served cleanly by FE/BE)
  shortBio: string;
  skills: string[];
  experience: ExperienceItem[];
  featuredProjects: FeaturedProject[];
  contacts: MemberContacts;
}
```

### 3.2 Field & Zod Validation Constraints

| Field | Required | Validation & Format Rules |
|---|---|---|
| `id` | Yes | URL-safe lowercase slug matching `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`. Unique across all seed records. |
| `fullName` | Yes | Non-empty string (`min(1)`). |
| `role` | Yes | Exact uppercase enum: `"PM" \| "BA" \| "FE" \| "BE"`. Seed store contains 4 members covering all 4 roles (1 each). |
| `avatarUrl` | Yes | Non-empty safe root-relative asset path (e.g. `"/avatars/pm.svg"`, no `..` traversal) **OR** a valid `http://` / `https://` URL. |
| `shortBio` | Yes | Non-empty string (`min(1)`). |
| `skills` | Yes | Non-empty array (`min(1)`) of non-empty strings (`min(1)`). |
| `experience` | Yes | Non-empty array (`min(1)`) of `ExperienceItem` objects (`period`, `title`, `organization`, `summary` all non-empty strings). |
| `featuredProjects` | Yes | Non-empty array (`min(1)`) of `FeaturedProject` objects (`name`, `description`, `role` required non-empty strings; `url` optional `http(s)://` URL). Omit `url` when absent; empty string `""` or `javascript:` is rejected. |
| `contacts` | Yes | Object (`{}` is valid by schema). `email` optional raw email (MUST NOT include `mailto:` prefix — frontend constructs `mailto:${email}`). `linkedinUrl` and `githubUrl` optional `https://` URLs. Missing optional fields are omitted by UI instead of rendering broken links. |

---

## 4. Endpoints

### 4.1 `GET /api/health`

Liveness/readiness endpoint for local dev proxies, Playwright `webServer`, and monitoring.

- **Success (`200 OK`)**:
```json
{
  "status": "ok"
}
```

### 4.2 `GET /api/members`

Lists all team members or filters strictly by `role`.

- **Query Parameter**:
  - `role` (optional): Exact uppercase `"PM" | "BA" | "FE" | "BE"`.
  - When `role` is omitted (`GET /api/members` or unrelated params like `?foo=bar`), returns all 4 seeded members.
  - On the frontend, selecting the `"All"` filter sends `GET /api/members` **without** a `?role=` query parameter.

- **Success (`200 OK`)**:
  - JSON array `Member[]` (length `4` when unfiltered; matching subset when filtered by valid `role`).

- **Invalid Role (`400 Bad Request`)**:
  - Triggered whenever `?role` is present in the query string and is NOT an exact uppercase `"PM"`, `"BA"`, `"FE"`, or `"BE"`.
  - Examples returning `400`: `?role=` (empty string), `?role=pm`, `?role=Pm`, `?role=PM%20`, `?role=%20PM`, `?role=All`, `?role=QA`, `?role=PM&role=BE` (duplicate param array), `?role[a]=PM` (nested object).
  - Exact JSON body:
```json
{
  "error": {
    "code": "INVALID_ROLE",
    "message": "Invalid role parameter. Allowed values: PM, BA, FE, BE."
  }
}
```

### 4.3 `GET /api/members/:id`

Retrieves full profile details for a single member by exact slug `id`.

- **Success (`200 OK`)**:
  - JSON object `Member`.

- **Not Found (`404 Not Found`)**:
  - Triggered when `id` does not exactly match any seeded member (including wrong case or non-existent slugs).
  - Exact JSON body:
```json
{
  "error": {
    "code": "MEMBER_NOT_FOUND",
    "message": "Member not found."
  }
}
```

### 4.4 Unknown Routes, Malformed JSON & Internal Errors

- **Unknown Route (`404 Not Found`)**:
  - Any unmatched path/method (e.g., `GET /api/unknown` or `POST /api/members`) returns JSON `404` (never Express HTML):
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Route not found."
  }
}
```

- **Malformed JSON (`400 Bad Request`)**:
  - Any request containing an invalid JSON payload returns `400`:
```json
{
  "error": {
    "code": "INVALID_JSON",
    "message": "Malformed JSON request body."
  }
}
```

- **Unexpected Internal Error (`500 Internal Server Error`)**:
  - Handled by a 4-argument JSON error middleware; never exposes stack traces in the response body:
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Internal server error."
  }
}
```

---

## 5. Static Avatar Serving Convention

Seeded members reference root-relative avatar paths:
- `/avatars/pm.svg`
- `/avatars/ba.svg`
- `/avatars/fe.svg`
- `/avatars/be.svg`

Dual-serving convention:
1. **Backend (`backend/public/avatars/`)**: Express mounts `app.use('/avatars', express.static(...))` so `GET /avatars/<role>.svg` returns `200 OK` (`image/svg+xml`) directly against the API server during M1 and standalone API checks.
2. **Frontend (`frontend/public/avatars/`)**: Frontend mirrors the same lightweight SVG/WebP assets in `frontend/public/avatars/` (or proxies `/avatars` in Vite) so both Vite dev (`http://localhost:5173/avatars/pm.svg`) and static production builds resolve `member.avatarUrl` cleanly.

---

## 6. MVP Read-Only Scope Boundaries (Phase 1)

Per locked MVP decisions (Q1–Q4):
- **Read-only store**: `members.seed.json` is validated at startup and deep-frozen in memory.
- **Out of scope for Phase 1 MVP** (do not expose in API):
  - Write mutations (`POST`, `PUT`, `PATCH`, `DELETE` on `/api/members`).
  - Direct contact submission endpoint (`POST /api/contact`).
  - Team-level Featured Projects collection endpoint.
  - Admin CRUD or authentication endpoints.