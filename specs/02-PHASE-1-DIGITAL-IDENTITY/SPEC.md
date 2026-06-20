# Spec: Phase 1 — Digital Identity and Authentication

## Objective

Deliver the first workshop phase: a signed-in student can upload a photo of their physical student ID, have AI extract structured identity fields, review and confirm those fields, persist them to Supabase, and view a **Virtual Credential** in the app.

**Who benefits:** workshop participants learning to integrate Supabase Auth, multimodal AI extraction, and relational persistence in a Next.js monorepo.

**What success looks like:** a new user can register, log in, scan their ID once (or update an existing profile via re-scan), and see their virtual credential — all within the ~1-hour workshop scope defined in [README.md](../../README.md).

**Related specs:**

- [specs/00-INITIAL-SETUP/SPEC.md](../00-INITIAL-SETUP/SPEC.md) — monorepo scaffold, toolchain, AI/Supabase packages
- [specs/01-DESIGN-GUIDELINES/SPEC.md](../01-DESIGN-GUIDELINES/SPEC.md) — UPTx brand tokens and UI rules

---

## Scope

### In scope

- User registration and login via Supabase Auth (`email + password`)
- Session-aware routing (protected pages for authenticated users)
- Credential image upload (file picker; camera capture optional if trivial on mobile)
- AI vision extraction of `nombre`, `universidad`, `carrera` via `packages/ai`
- Review-and-edit screen before persistence
- Upsert into `estudiantes` (one record per authenticated user)
- Virtual Credential UI displaying persisted fields
- Database migration, RLS policies, and ownership enforcement
- Unit tests for extraction schemas and AI adapter; component/integration tests as needed
- Zod validation at API and form boundaries

### Out of scope

- Phase 2 (schedule import, `materias`, `horarios`, calendar)
- Phase 3 (flashcards)
- Supabase Storage for credential images (image is temporary input only)
- OAuth providers (Google, GitHub, etc.)
- Magic-link or passwordless auth
- Email verification enforcement (workshop may skip for speed)
- Password reset / forgot-password flow
- Profile editing outside the scan-review flow
- Admin dashboard or multi-user management
- Dark-mode theme toggle (tokens exist; toggle is not required)
- E2E tests (Playwright/Cypress)
- Production deployment configuration

---

## Assumptions

1. The scaffold from [00-INITIAL-SETUP](../00-INITIAL-SETUP/SPEC.md) is complete and runnable.
2. Auth method is **email + password** via Supabase Auth.
3. Each authenticated user has at most **one** `estudiantes` row; a new scan **updates** the existing row.
4. The uploaded credential image is used **only for extraction** and is **not persisted** (no Storage bucket, no image URL column).
5. Extracted fields must be **reviewed and editable** before save.
6. AI calls go through `packages/ai` (`analyzeImage`); feature code never imports `@google/genai` directly.
7. Supabase clients come from `packages/supabase` (browser + server factories).
8. UI uses semantic UPTx tokens from [01-DESIGN-GUIDELINES](../01-DESIGN-GUIDELINES/SPEC.md).
9. Documentation is in **English**; domain terms (`estudiantes`, `nombre`, `universidad`, `carrera`) stay in Spanish to match DB/UI naming.
10. Workshop timebox (~1 hour) prioritizes a working vertical slice over polish.

→ Correct any assumption before implementation if it does not match intent.

---

## Commands

Inherited from the root workspace (see [00-INITIAL-SETUP](../00-INITIAL-SETUP/SPEC.md)):

```bash
# Prerequisites
node --version          # >= 24.13.1
npm install             # From repo root

# Development
npm run dev             # http://localhost:3000

# Quality
npm run lint
npm run typecheck
npm test
npm run build
```

**Phase 1 additions (expected during implementation):**

```bash
# Supabase local or linked project
npx supabase init       # If not already initialized
npx supabase db push    # Apply migrations (or supabase migration up)
npx supabase gen types typescript --local > packages/supabase/src/database.types.ts
```

Exact Supabase CLI workflow depends on whether the project uses local Supabase or a hosted project. Document the chosen approach in the implementation PR.

---

## Project Structure (Phase 1 additions)

Phase 1 extends the existing layout without new top-level folders:

```
apps/web/
├── app/
│   ├── (auth)/              # login, register (unauthenticated layout)
│   ├── (protected)/         # scan, review, credential (authenticated layout)
│   ├── api/                 # optional: extraction endpoint if not using Server Actions
│   └── middleware.ts        # session refresh + route protection
├── components/
│   ├── auth/                # LoginForm, RegisterForm
│   ├── credential/          # VirtualCredential, ScanUpload, ReviewForm
│   └── ui/                  # shadcn primitives (extend as needed)
└── lib/
    └── actions/             # Server Actions for auth, scan, save

packages/
├── ai/
│   └── src/
│       ├── schemas/         # estudianteExtractionSchema (Zod)
│       └── providers/gemini.ts   # analyzeImage implementation
└── supabase/
    ├── migrations/          # estudiantes table + RLS
    └── src/database.types.ts  # generated types (optional but recommended)

supabase/
└── migrations/              # if using Supabase CLI at repo root
```

Import boundaries from setup spec remain: `apps/web` → `packages/*`; packages do not import from `apps/*`.

---

## Glossary

| Term | Definition |
|------|------------|
| `estudiantes` | PostgreSQL table storing one digital identity profile per authenticated user |
| `nombre` | Student full name extracted from the physical ID |
| `universidad` | University or institution name |
| `carrera` | Degree program or major |
| Virtual Credential | UI card rendering the persisted `estudiantes` fields in a branded layout |
| Credential scan | End-to-end flow: upload image → AI extract → review → save |

---

## User Flow

### Flow A — New user (no `estudiantes` row)

```mermaid
flowchart TD
    start[Landing or Register] --> register[Register with email and password]
    register --> login[Auto-login or redirect to Login]
    login --> scan[Upload credential image]
    scan --> extract[AI extracts nombre universidad carrera]
    extract --> review[Review and edit extracted fields]
    review --> save[Save to estudiantes]
    save --> credential[View Virtual Credential]
```

1. User visits the app and chooses **Register**.
2. User submits email and password; Supabase Auth creates the account.
3. User is signed in and redirected to the **Scan** page.
4. User uploads an image of their physical student ID (JPEG/PNG/WebP).
5. App sends the image to the server; server calls `analyzeImage` via `packages/ai`.
6. Server parses the AI response into `{ nombre, universidad, carrera }` and returns it to the client.
7. User sees a **Review** form with pre-filled, editable fields.
8. User confirms; app inserts a new `estudiantes` row linked to `auth.uid()`.
9. User is redirected to the **Virtual Credential** page.

### Flow B — Returning user (has `estudiantes` row)

1. User logs in with email and password.
2. App detects an existing `estudiantes` row and redirects to **Virtual Credential**.
3. User may navigate to **Scan** to upload a new image.
4. After review, app **updates** the existing row (same `user_id`); no duplicate rows.

### Flow C — Unauthenticated access

1. User visits a protected route without a session.
2. Middleware redirects to **Login** with a `redirectTo` query param.
3. After successful login, user returns to the intended route.

### Error handling (minimum)

| Scenario | Expected behavior |
|----------|-------------------|
| Invalid credentials on login | Inline error message; no redirect |
| Image too large or wrong format | Validation error before upload |
| AI extraction fails or returns unparseable JSON | User-friendly error; option to retry upload |
| AI returns partial fields | Review form shows empty fields for missing values; user must fill before save |
| Save fails (network, RLS) | Error toast or inline message; form data retained |
| Unauthenticated API/action call | 401 or redirect to login |

---

## Data Model

### Table: `estudiantes`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Surrogate key |
| `user_id` | `uuid` | NOT NULL, UNIQUE, FK → `auth.users(id)` ON DELETE CASCADE | One row per user |
| `nombre` | `text` | NOT NULL | Student full name |
| `universidad` | `text` | NOT NULL | Institution name |
| `carrera` | `text` | NOT NULL | Degree program |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Set on insert |
| `updated_at` | `timestamptz` | NOT NULL, default `now()` | Updated on every save |

**Indexes:**

- Unique index on `user_id` (enforced by UNIQUE constraint).

**Triggers (recommended):**

- `updated_at` auto-update on row modification.

**Explicitly excluded:**

- `foto_url` or any image storage column (image is not persisted in Phase 1).

### Entity relationship

```mermaid
erDiagram
    auth_users ||--o| estudiantes : owns
    auth_users {
        uuid id PK
        text email
    }
    estudiantes {
        uuid id PK
        uuid user_id FK UK
        text nombre
        text universidad
        text carrera
        timestamptz created_at
        timestamptz updated_at
    }
```

### Upsert semantics

- **Insert:** when no `estudiantes` row exists for `auth.uid()`.
- **Update:** when a row exists; overwrite `nombre`, `universidad`, `carrera`, and `updated_at`.
- **Never** create a second row for the same `user_id`.

---

## Auth and Access Rules

### Authentication

- Provider: Supabase Auth with email + password.
- Session: cookie-based via `@supabase/ssr` (server and browser clients from `packages/supabase`).
- Middleware in `apps/web/middleware.ts` refreshes the session and protects routes under the authenticated layout.

### Route access

| Route / area | Auth required | Notes |
|--------------|---------------|-------|
| `/login`, `/register` | No | Redirect to credential if already signed in |
| `/scan`, `/review`, `/credential` (or equivalent) | Yes | Core Phase 1 surfaces |
| `/` (root) | Depends | Redirect: signed-in → credential or scan; signed-out → login |

Exact path names are an implementation detail; behavior above is the contract.

### Row-Level Security (RLS)

Enable RLS on `estudiantes`. Policies must enforce **ownership** — not merely `TO authenticated`.

| Operation | Policy intent |
|-----------|---------------|
| SELECT | User can read only their own row (`auth.uid() = user_id`) |
| INSERT | User can insert only with `user_id = auth.uid()` |
| UPDATE | User can update only their own row; `WITH CHECK` prevents `user_id` reassignment |
| DELETE | Not required in Phase 1 (optional: allow user to delete own row) |

**Security requirements:**

- Never use `user_metadata` in RLS policies.
- UPDATE policies need both `USING` and `WITH CHECK` with the same ownership predicate.
- Do not expose `service_role` key in client code.
- AI extraction runs **server-side only** (`GEMINI_API_KEY` is never `NEXT_PUBLIC_`).

### Server-side extraction

Credential images and Gemini API calls must execute on the server (Server Action or Route Handler). The client sends the image; the server validates, calls `packages/ai`, and returns structured fields.

---

## AI Extraction Contract

### Input

- Image: base64-encoded string or `File` converted server-side.
- Allowed formats: `image/jpeg`, `image/png`, `image/webp`.
- Max size: **5 MB** (configurable constant; validate before AI call).

### Output schema (Zod)

```typescript
// packages/ai/src/schemas/estudiante-extraction.ts (illustrative)
import { z } from "zod";

export const estudianteExtractionSchema = z.object({
  nombre: z.string().min(1),
  universidad: z.string().min(1),
  carrera: z.string().min(1),
});

export type EstudianteExtraction = z.infer<typeof estudianteExtractionSchema>;
```

### Provider behavior

- `analyzeImage` in `packages/ai` sends the image to Gemini (`gemini-2.5-flash` or vision-capable model).
- Prompt instructs the model to return **strict JSON** matching the schema fields.
- Server parses the response string with Zod; on failure, return a user-facing extraction error.

### Review form validation

Reuse `estudianteExtractionSchema` (or a form-specific variant) at the save boundary. All three fields are required before persistence.

---

## Virtual Credential UI

### Display requirements

- Card-style layout using `card`, `primary`, `secondary`, and `muted-foreground` tokens.
- Show: `nombre` (prominent), `universidad`, `carrera`.
- Include a CTA to **Scan again** (navigates to upload flow).
- No photo from the ID (image was not stored).

### Design alignment

- Follow [01-DESIGN-GUIDELINES](../01-DESIGN-GUIDELINES/SPEC.md): semantic Tailwind utilities, shadcn `Button`, no raw brand hex in components.
- Labels may use Spanish domain terms (`Nombre`, `Universidad`, `Carrera`) for workshop authenticity.

---

## Functional Requirements

- **FR-1:** The system shall allow users to register with email and password via Supabase Auth.
- **FR-2:** The system shall allow registered users to log in and log out.
- **FR-3:** The system shall protect authenticated routes and redirect unauthenticated users to login.
- **FR-4:** The system shall accept credential image uploads in JPEG, PNG, or WebP format up to 5 MB.
- **FR-5:** The system shall extract `nombre`, `universidad`, and `carrera` from the uploaded image using `packages/ai` `analyzeImage`.
- **FR-6:** The system shall present extracted fields in an editable review form before persistence.
- **FR-7:** The system shall persist reviewed fields to the `estudiantes` table linked to the authenticated user's `user_id`.
- **FR-8:** The system shall enforce one `estudiantes` row per user; re-scan updates the existing row.
- **FR-9:** The system shall render a Virtual Credential UI with the persisted fields.
- **FR-10:** The system shall enforce RLS so users can only read and write their own `estudiantes` row.
- **FR-11:** The system shall not persist the uploaded credential image after extraction completes.
- **FR-12:** The system shall validate all inputs with Zod at server boundaries.

---

## Acceptance Criteria

### Product

- [ ] A new user can register, log in, upload an ID image, review extracted fields, save, and see their Virtual Credential.
- [ ] A returning user can log in and see their existing Virtual Credential without re-scanning.
- [ ] A returning user can re-scan and update their profile; only one `estudiantes` row exists per user.
- [ ] Unauthenticated users cannot access scan, review, or credential pages.
- [ ] Extraction errors show a clear message and allow retry.
- [ ] UI uses UPTx semantic tokens (no raw `#9F2410` in feature components).

### Technical

- [ ] `estudiantes` migration applied with correct columns and `user_id` unique constraint.
- [ ] RLS enabled with SELECT, INSERT, and UPDATE policies enforcing `auth.uid() = user_id`.
- [ ] `packages/ai` `analyzeImage` implemented and covered by unit tests.
- [ ] `estudianteExtractionSchema` validated in tests.
- [ ] `npm run typecheck` passes.
- [ ] `npm run lint` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` succeeds.

---

## Boundaries

### Always

- Read this spec and related setup/design specs before implementing.
- Route all AI calls through `packages/ai`.
- Use `packages/supabase` client factories.
- Validate with Zod at server boundaries.
- Enable RLS on `estudiantes`.
- Run `npm test`, `npm run typecheck`, and `npm run lint` before merging.
- Update this spec if behavior, schema, or auth rules change.

### Ask first

- New npm dependencies beyond Supabase CLI tooling.
- Changes to the `AIProvider` interface in `packages/ai`.
- New environment variables (especially server-only secrets).
- OAuth or alternate auth methods.
- Persisting credential images (Storage bucket + policies).
- Schema changes affecting Phase 2 tables (`materias`, `horarios`).

### Never

- Commit secrets or `.env.local`.
- Import `@google/genai` from `apps/web`.
- Expose `GEMINI_API_KEY` or `service_role` key to the browser.
- Use `user_metadata` in RLS policies.
- Skip RLS on `estudiantes`.
- Create multiple `estudiantes` rows per user.

---

## PRD: Phase 1 Digital Identity

### Introduction

Phase 1 digitizes a student's physical ID into structured data and a Virtual Credential. It establishes authentication and the first persistent entity (`estudiantes`) that later phases will extend.

### Goals

- Enable email/password registration and login.
- Extract identity fields from a credential photo using AI vision.
- Let users correct AI output before saving.
- Persist one profile per user with proper ownership enforcement.
- Display a branded Virtual Credential.

### User Stories

#### US-001: Register with email and password

**Description:** As a new student, I want to create an account so I can save my digital identity.

**Acceptance Criteria:**

- [ ] Registration form collects email and password.
- [ ] Successful registration signs the user in or redirects to login.
- [ ] Duplicate email shows a clear error.
- [ ] Typecheck and lint pass.

#### US-002: Log in and log out

**Description:** As a returning student, I want to sign in and out so my profile stays private.

**Acceptance Criteria:**

- [ ] Login form authenticates via Supabase Auth.
- [ ] Invalid credentials show an inline error.
- [ ] Logout clears the session and redirects to login.
- [ ] Typecheck and lint pass.

#### US-003: Protect authenticated routes

**Description:** As the system, I want to block unauthenticated access to scan and credential pages.

**Acceptance Criteria:**

- [ ] Middleware refreshes session cookies.
- [ ] Unauthenticated visits to protected routes redirect to login.
- [ ] Post-login redirect returns the user to the intended page.
- [ ] Typecheck and lint pass.

#### US-004: Create estudiantes schema and RLS

**Description:** As a developer, I need a secure `estudiantes` table so each user owns exactly one profile.

**Acceptance Criteria:**

- [ ] Migration creates `estudiantes` with columns defined in this spec.
- [ ] `user_id` is unique and references `auth.users`.
- [ ] RLS policies enforce SELECT, INSERT, UPDATE ownership.
- [ ] Migration applies cleanly via Supabase CLI or dashboard.

#### US-005: Upload credential image

**Description:** As a signed-in student, I want to upload a photo of my ID so the app can read my information.

**Acceptance Criteria:**

- [ ] File picker accepts JPEG, PNG, WebP.
- [ ] Files over 5 MB are rejected with a clear message.
- [ ] Upload UI is accessible from the scan route.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

#### US-006: Extract fields with AI vision

**Description:** As a signed-in student, I want the app to read my ID automatically so I do not type everything manually.

**Acceptance Criteria:**

- [ ] Server-side action calls `packages/ai` `analyzeImage`.
- [ ] Response is parsed into `nombre`, `universidad`, `carrera`.
- [ ] Zod validation rejects malformed AI output.
- [ ] Extraction errors return a user-friendly message.
- [ ] Unit tests cover schema parsing and adapter behavior.
- [ ] `GEMINI_API_KEY` is server-only.

#### US-007: Review and edit before save

**Description:** As a student, I want to correct extracted data before saving so mistakes do not persist.

**Acceptance Criteria:**

- [ ] Review form pre-fills extracted values.
- [ ] All three fields are editable and required.
- [ ] Save is disabled until validation passes.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

#### US-008: Persist estudiante profile

**Description:** As a signed-in student, I want my confirmed data saved so I can view it later.

**Acceptance Criteria:**

- [ ] First save inserts a row with `user_id = auth.uid()`.
- [ ] Re-scan save updates the existing row.
- [ ] No duplicate rows for the same user.
- [ ] `updated_at` reflects the last save.

#### US-009: Display Virtual Credential

**Description:** As a student, I want to see my digital credential so I have a visual record of my profile.

**Acceptance Criteria:**

- [ ] Credential card shows `nombre`, `universidad`, `carrera`.
- [ ] Layout uses UPTx semantic tokens and shadcn components.
- [ ] "Scan again" navigates to the upload flow.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

### Non-Goals

- Schedule import, calendar, or flashcards (Phases 2–3).
- Storing or displaying the original ID photo.
- OAuth, magic links, or password reset.
- Email verification gate.
- Admin or multi-tenant features.

### Success Metrics

- New user completes register → scan → review → credential in under 5 minutes (workshop demo).
- Zero cross-user data leaks (RLS verified manually or via test).
- AI extraction succeeds on a clear, well-lit sample ID photo.
- All quality gates pass (`typecheck`, `lint`, `test`, `build`).

### Resolved Questions

| Question | Decision |
|----------|----------|
| Auth method | Email + password |
| Review before save? | Yes — required |
| Store credential image? | No — temporary only |
| Re-scan behavior | Update existing row (1:1 per user) |
| Spec deliverable | Single self-contained spec (this file) |

---

## Implementation Plan and Task Breakdown

Tasks are ordered by dependency. Each task should leave the system in a working or safely incremental state.

### Phase 1A: Foundation

#### Task 1: Supabase migration — `estudiantes` table and RLS

**Description:** Create the database schema and security policies for student profiles.

**Acceptance criteria:**

- [ ] `estudiantes` table matches the Data Model section.
- [ ] RLS enabled with ownership policies for SELECT, INSERT, UPDATE.
- [ ] Migration is version-controlled under `supabase/migrations/`.

**Verification:**

- [ ] Migration applies without errors.
- [ ] Manual test: authenticated user can CRUD own row; cannot read another user's row.

**Dependencies:** None

**Estimated scope:** Medium (3–5 files)

---

#### Task 2: Auth middleware and route shells

**Description:** Add session refresh middleware and route group layouts for auth and protected areas.

**Acceptance criteria:**

- [ ] `middleware.ts` refreshes Supabase session.
- [ ] Unauthenticated users redirected from protected routes.
- [ ] Login and register pages render (forms may be stubbed).

**Verification:**

- [ ] Manual: visiting `/credential` while logged out redirects to login.
- [ ] `npm run build` succeeds.

**Dependencies:** Task 1 (for post-login data checks; can start in parallel with stubs)

**Estimated scope:** Medium (3–5 files)

---

### Checkpoint: Foundation

- [ ] Migration applied; RLS verified.
- [ ] Protected routes enforce auth.
- [ ] Build succeeds.

---

### Phase 1B: Auth UI

#### Task 3: Register and login forms

**Description:** Implement Supabase Auth sign-up and sign-in with email/password.

**Acceptance criteria:**

- [ ] Register creates account and signs user in (or redirects to login).
- [ ] Login authenticates and redirects to scan or credential based on profile existence.
- [ ] Logout works from protected layout.
- [ ] Form errors displayed inline.

**Verification:**

- [ ] Manual: full register → login → logout cycle.
- [ ] `npm run typecheck` and `npm run lint` pass.

**Dependencies:** Task 2

**Estimated scope:** Medium (3–5 files)

---

### Phase 1C: AI extraction

#### Task 4: Implement `analyzeImage` and extraction schema

**Description:** Complete the Gemini vision path in `packages/ai` with Zod-validated output.

**Acceptance criteria:**

- [ ] `estudianteExtractionSchema` defined and exported.
- [ ] `analyzeImage` sends image + prompt, parses JSON response.
- [ ] Unit tests cover happy path and malformed response.

**Verification:**

- [ ] `npm test -w packages/ai` passes with ≥ 80% coverage on adapter code.

**Dependencies:** None (can parallelize with Tasks 1–3)

**Estimated scope:** Small (1–2 files)

---

#### Task 5: Server-side extraction action

**Description:** Wire upload → server action → `analyzeImage` → return structured fields to client.

**Acceptance criteria:**

- [ ] Image validated (type, size) server-side.
- [ ] Extraction runs server-only; API key not exposed.
- [ ] Errors return user-friendly messages.

**Verification:**

- [ ] Manual: upload sample ID image returns three fields (or clear error).
- [ ] Unit/integration test for validation logic.

**Dependencies:** Task 4

**Estimated scope:** Medium (3–5 files)

---

### Phase 1D: Scan and review UI

#### Task 6: Upload and review components

**Description:** Build scan upload UI and review form with editable fields.

**Acceptance criteria:**

- [ ] Scan page accepts image and triggers extraction.
- [ ] Review page pre-fills and validates fields.
- [ ] Loading and error states handled.

**Verification:**

- [ ] Verify in browser: upload → review flow.
- [ ] `npm run typecheck` and `npm run lint` pass.

**Dependencies:** Task 3, Task 5

**Estimated scope:** Medium (3–5 files)

---

#### Task 7: Persist estudiante (insert/update)

**Description:** Save reviewed fields to `estudiantes` with upsert semantics.

**Acceptance criteria:**

- [ ] Insert on first save; update on re-scan.
- [ ] `user_id` set from `auth.uid()` server-side (never from client input).
- [ ] Redirect to Virtual Credential on success.

**Verification:**

- [ ] Manual: save → reload → data persists.
- [ ] Manual: re-scan updates row; row count stays 1.

**Dependencies:** Task 1, Task 6

**Estimated scope:** Small (1–2 files)

---

### Phase 1E: Virtual Credential

#### Task 8: Virtual Credential page

**Description:** Render the branded credential card with persisted data.

**Acceptance criteria:**

- [ ] Displays `nombre`, `universidad`, `carrera`.
- [ ] Uses semantic UPTx tokens.
- [ ] "Scan again" link works.
- [ ] Signed-in user without a profile redirects to scan.

**Verification:**

- [ ] Verify in browser.
- [ ] `npm run build` succeeds.

**Dependencies:** Task 7

**Estimated scope:** Small (1–2 files)

---

### Checkpoint: Complete

- [ ] End-to-end flow: register → scan → review → credential works.
- [ ] Re-scan updates existing profile.
- [ ] RLS prevents cross-user access.
- [ ] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` all pass.
- [ ] Ready for workshop demo and code review.

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| AI returns invalid JSON | High | Zod validation + retry UX; clear error message |
| RLS misconfiguration leaks data | High | Ownership policies with `USING` + `WITH CHECK`; manual cross-user test |
| Workshop time overrun | Medium | Vertical slice order; defer polish (password reset, email verify) |
| Poor photo quality | Medium | User messaging; editable review form |
| `analyzeImage` latency | Low | Loading spinner; keep image size limit at 5 MB |

---

## Open Questions

None — all Phase 1 product decisions were resolved during the grilling session:

- Auth: email + password
- Review before save: yes
- Image storage: temporary only
- Re-scan: update existing record
- Deliverable: single self-contained spec

Future phases may introduce new questions (e.g., linking `materias` to `estudiantes`); those belong in Phase 2 specs.
