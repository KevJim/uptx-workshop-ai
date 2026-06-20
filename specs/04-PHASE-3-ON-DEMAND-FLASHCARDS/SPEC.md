# Spec: Phase 3 — On-Demand Flashcards

## Objective

Deliver the third workshop phase (bonus): a signed-in student with a persisted schedule can select a registered course (`materia`), provide a study topic or unit, have AI generate a set of **5 review flashcards**, persist that set to Supabase, and study the cards with flip interactions in the browser.

**Who benefits:** workshop participants learning text-based AI generation (`completeText`), relational persistence linked to existing domain entities, and interactive study UI in a Next.js monorepo.

**What success looks like:** a student who completed Phases 1–2 can pick a course from their schedule, enter a topic (e.g. "Derivatives" for Cálculo Diferencial), generate and save a flashcard set, flip through all 5 cards, revisit saved sets later, and regenerate a new set for the same topic — all within the ~30-minute bonus workshop scope defined in [README.md](../../README.md).

**Related specs:**

- [specs/00-INITIAL-SETUP/SPEC.md](../00-INITIAL-SETUP/SPEC.md) — monorepo scaffold, toolchain, AI/Supabase packages
- [specs/01-DESIGN-GUIDELINES/SPEC.md](../01-DESIGN-GUIDELINES/SPEC.md) — UPTx brand tokens and UI rules
- [specs/02-PHASE-1-DIGITAL-IDENTITY/SPEC.md](../02-PHASE-1-DIGITAL-IDENTITY/SPEC.md) — auth, `estudiantes`, protected routes
- [specs/03-PHASE-2-SMART-SCHEDULE/SPEC.md](../03-PHASE-2-SMART-SCHEDULE/SPEC.md) — `materias`, `horarios`, weekly calendar

**Scope note vs. README:** The README placeholder describes flashcards with "no persistence initially." This spec **intentionally expands scope** to persist generated sets and cards in new tables linked to `materias`, per product decisions resolved during the grilling session. The workshop timebox still targets a minimal vertical slice (generate, save, study, regenerate).

---

## Scope

### In scope

- Hard dependency on Phase 2: user must have at least one `materias` row to access flashcard generation
- Course picker populated from the authenticated user's `materias` (all `tipo` values including `clase`, `tutorias`, `otro`)
- User-provided **topic/unit** text input (required) alongside selected `materia`
- AI text generation of exactly **5** flashcards via `packages/ai` `completeText`
- Strict JSON output validated with Zod before persistence
- Relational persistence in new tables: `conjuntos_tarjetas` (sets) and `tarjetas` (cards), linked to `materias`
- Each generation creates a **new saved set**; multiple sets may exist for the same `materia` + topic over time
- Saved-set history list (grouped or sorted by recency; simple list, no advanced filtering)
- Study deck UI with card-by-card navigation and **flip animation** (front = question/prompt, back = answer)
- Regenerate flow: same `materia` + topic produces a **new** set without mutating prior sets or cards
- Database migration, RLS policies, and ownership enforcement
- Zod validation at API and action boundaries
- Unit tests for generation schemas and AI adapter; component tests as needed
- Navigation entry from Phase 2 calendar or protected app shell

### Out of scope

- Manual editing of individual card text after save
- Per-card CRUD (create, update, delete single cards)
- Archiving or deleting saved sets (defer to future iteration)
- Spaced repetition, scoring, or progress tracking
- Sharing flashcard sets between users
- Generating flashcards without a registered `materia` (no manual course fallback, no seed/demo courses)
- Uploading study materials (PDFs, images, notes) as generation input
- Review-and-edit screen before save (AI output persists directly after validation; user may regenerate instead)
- E2E tests (Playwright/Cypress)
- Production deployment configuration
- Changes to Phase 2 `materias` / `horarios` schema

---

## Assumptions

1. Phases 1 and 2 are complete: user is authenticated, has an `estudiantes` row, and has at least one `materias` row from schedule import.
2. Flashcard routes are available only to **signed-in** users with schedule data.
3. AI calls go through `packages/ai` (`completeText`); feature code never imports `@google/genai` directly.
4. Supabase clients come from `packages/supabase` (browser + server factories).
5. UI uses semantic UPTx tokens from [01-DESIGN-GUIDELINES](../01-DESIGN-GUIDELINES/SPEC.md).
6. Documentation is in **English**; domain terms (`materias`, `conjuntos_tarjetas`, `tarjetas`, `tema`) stay in Spanish where they match DB/UI naming.
7. Workshop timebox (~30 minutes bonus) prioritizes a working vertical slice over polish.
8. Generated card content is **immutable** after save in v1; regeneration creates a new set.
9. Card `frente` (front) and `reverso` (back) are short text suitable for mobile screens (see validation limits below).
10. When Phase 2 schedule is replaced (re-import), existing `conjuntos_tarjetas` linked to deleted `materias` are removed via `ON DELETE CASCADE` on `materia_id`.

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

**Phase 3 additions (expected during implementation):**

```bash
# Supabase local or linked project
npx supabase db push    # Apply migrations (or supabase migration up)
npx supabase gen types typescript --local > packages/supabase/src/database.types.ts
```

---

## Project Structure (Phase 3 additions)

Phase 3 extends the existing layout without new top-level folders:

```
apps/web/
├── app/
│   └── (protected)/
│       └── flashcards/           # generate, study, history routes
├── components/
│   └── flashcards/               # CoursePicker, TopicForm, FlashcardDeck, FlipCard, SetHistoryList
└── lib/
    └── actions/                  # generateFlashcards, listFlashcardSets, getFlashcardSet

packages/
├── ai/
│   └── src/
│       ├── schemas/              # flashcardGenerationSchema (Zod)
│       └── providers/gemini.ts   # completeText for structured JSON generation
└── supabase/
    └── migrations/             # conjuntos_tarjetas + tarjetas tables + RLS

supabase/
└── migrations/                 # if using Supabase CLI at repo root
```

Import boundaries from setup spec remain: `apps/web` → `packages/*`; packages do not import from `apps/*`.

---

## Glossary

| Term | Definition |
|------|------------|
| `materias` | Phase 2 table; source for course selection in Phase 3 |
| `conjuntos_tarjetas` | PostgreSQL table storing one saved flashcard set (metadata + link to `materia`) |
| `tarjetas` | PostgreSQL table storing individual cards within a set |
| `tema` | User-provided topic or unit string that scopes AI generation (e.g. "Integrales definidas") |
| `frente` | Front face of a flashcard (question, term, or prompt) |
| `reverso` | Back face of a flashcard (answer or explanation) |
| Flashcard set | One persisted `conjuntos_tarjetas` row with exactly 5 child `tarjetas` rows |
| Study deck | UI for navigating and flipping cards within one set |
| Regenerate | Trigger a new AI generation for the same `materia` + `tema`; creates a new set |

---

## User Flow

### Flow A — First flashcard generation (has `materias`, no saved sets yet)

```mermaid
flowchart TD
    start[Signed-in student with schedule] --> picker[Select materia from course list]
    picker --> topic[Enter tema topic or unit]
    topic --> generate[AI generates 5 cards]
    generate --> persist[Save conjunto and tarjetas]
    persist --> study[Study deck with flip UI]
```

1. Signed-in student navigates to **Flashcards** (from calendar nav or dedicated link).
2. App verifies at least one `materias` row exists; if not, show empty state with CTA to complete Phase 2 schedule import.
3. Student selects a `materia` from a dropdown or list (shows `nombre` and `docente`).
4. Student enters a required `tema` (topic/unit) in a text field.
5. Student submits **Generate flashcards**.
6. Server calls `packages/ai` `completeText` with a structured prompt including `materia.nombre`, `materia.docente`, and `tema`.
7. Server parses and validates AI JSON with `flashcardGenerationSchema`.
8. Server inserts one `conjuntos_tarjetas` row and five `tarjetas` rows in a single transaction.
9. Student is redirected to the **Study deck** for the new set.

### Flow B — Returning student (has saved sets)

1. Student logs in and navigates to **Flashcards**.
2. App shows **Saved sets** history (most recent first) with `materia` name, `tema`, and creation date.
3. Student taps a saved set to open the **Study deck**.
4. Student can flip cards and navigate prev/next.

### Flow C — Regenerate new set

```mermaid
flowchart TD
    existing[Existing saved set] --> sameInput[Same materia and tema selected]
    sameInput --> regenerate[Generate again]
    regenerate --> newSet[New conjuntos_tarjetas row]
    newSet --> studyNew[Study new deck]
    existing --> unchanged[Prior set unchanged]
```

1. From the generate page or study deck, student chooses **Generate again** (same or re-selected `materia` + `tema`).
2. Server runs AI generation and inserts a **new** `conjuntos_tarjetas` with 5 new `tarjetas`.
3. Prior sets remain unchanged and visible in history.
4. Student studies the newly created set.

### Flow D — No schedule (Phase 2 incomplete)

1. Signed-in student without `materias` rows visits **Flashcards**.
2. App shows empty state: "Import your schedule first" with CTA linking to Phase 2 schedule upload.
3. Generation actions are disabled; no fallback manual course entry.

### Flow E — Unauthenticated access

1. User visits a flashcard route without a session.
2. Middleware redirects to **Login** with a `redirectTo` query param.
3. After successful login, user returns to the intended route (still blocked if no `materias`).

### Error handling (minimum)

| Scenario | Expected behavior |
|----------|-------------------|
| No `materias` for user | Empty state with CTA to schedule import; no generation |
| Empty or whitespace `tema` | Client and server validation error before AI call |
| `tema` over max length | Validation error with clear message |
| AI generation fails or times out | User-friendly error; option to retry |
| AI returns unparseable JSON | User-friendly error; option to retry; no partial save |
| AI returns wrong card count (≠ 5) | Zod validation fails; retry UX; no save |
| Selected `materia_id` not owned by user | 403 or generic error; no generation |
| Save fails (network, RLS, transaction) | Error toast or inline message; no orphan rows |
| Unauthenticated API/action call | 401 or redirect to login |

---

## Data Model

### Design principles

1. **`conjuntos_tarjetas`** represents one AI-generated study set scoped to a `materia` and `tema`.
2. **`tarjetas`** represents individual cards within a set; always exactly 5 per set in Phase 3.
3. Sets are **append-only** in v1: regeneration creates new rows; no in-place card updates.
4. Ownership is enforced via `user_id` on `conjuntos_tarjetas` (denormalized from `materias` for simpler RLS) and via FK to owned `materias`.
5. Deleting a `materia` (Phase 2 schedule replacement) cascades to its flashcard sets and cards.

### Table: `conjuntos_tarjetas`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Surrogate key |
| `user_id` | `uuid` | NOT NULL, FK → `auth.users(id)` ON DELETE CASCADE | Owner (denormalized for RLS) |
| `materia_id` | `uuid` | NOT NULL, FK → `materias(id)` ON DELETE CASCADE | Source course |
| `tema` | `text` | NOT NULL | User-provided topic/unit |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Set creation time |

**Indexes:**

- Index on `user_id` for history list queries.
- Index on `materia_id` for course-scoped lookups.
- Composite index on `(user_id, created_at DESC)` for recency-sorted history.

**Constraints:**

- `char_length(trim(tema)) >= 2` (application-level or CHECK).
- `tema` max length: **200 characters** (validate in Zod and DB).

### Table: `tarjetas`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Surrogate key |
| `conjunto_id` | `uuid` | NOT NULL, FK → `conjuntos_tarjetas(id)` ON DELETE CASCADE | Parent set |
| `orden` | `smallint` | NOT NULL, CHECK 1–5 | Display order within set |
| `frente` | `text` | NOT NULL | Front text (question/prompt) |
| `reverso` | `text` | NOT NULL | Back text (answer) |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Set on insert |

**Indexes:**

- Index on `conjunto_id`.
- Unique constraint on `(conjunto_id, orden)`.

**Constraints:**

- `frente` and `reverso` max length: **500 characters** each (validate in Zod).
- Exactly 5 rows per `conjunto_id` enforced at application layer on insert.

### Entity relationship

```mermaid
erDiagram
    auth_users ||--o{ estudiantes : owns
    auth_users ||--o{ materias : owns
    auth_users ||--o{ conjuntos_tarjetas : owns
    materias ||--o{ horarios : has
    materias ||--o{ conjuntos_tarjetas : has
    conjuntos_tarjetas ||--|{ tarjetas : contains
    auth_users {
        uuid id PK
        text email
    }
    materias {
        uuid id PK
        uuid user_id FK
        text nombre
        text docente
        text tipo
    }
    conjuntos_tarjetas {
        uuid id PK
        uuid user_id FK
        uuid materia_id FK
        text tema
        timestamptz created_at
    }
    tarjetas {
        uuid id PK
        uuid conjunto_id FK
        smallint orden
        text frente
        text reverso
        timestamptz created_at
    }
```

### Persistence semantics

On successful generation:

1. Begin transaction (or equivalent server-side atomic operation).
2. Verify `materia_id` belongs to `auth.uid()`.
3. Insert `conjuntos_tarjetas` with `user_id`, `materia_id`, `tema`.
4. Insert exactly 5 `tarjetas` rows with `orden` 1–5.
5. Commit; return set id for redirect to study deck.

**Never** insert partial sets (e.g. 3 cards). **Never** update `frente`/`reverso` after commit in v1.

### Cascade on schedule replacement

When Phase 2 replaces schedule data (`DELETE FROM materias WHERE user_id = ...`):

- `conjuntos_tarjetas` rows referencing deleted `materias` are removed via `ON DELETE CASCADE`.
- Associated `tarjetas` are removed via cascade from `conjuntos_tarjetas`.

This is intentional: flashcard sets are tied to the current schedule's courses.

---

## Auth and Access Rules

### Authentication

- Inherited from Phase 1: Supabase Auth with email + password, cookie-based session via `@supabase/ssr`.
- Flashcard routes live under the authenticated layout.

### Route access

| Route / area | Auth required | Phase 2 data required | Notes |
|--------------|---------------|----------------------|-------|
| `/flashcards` (or equivalent) | Yes | Yes (≥1 `materia`) | Generate + history hub |
| `/flashcards/generate` | Yes | Yes | Course picker + topic form |
| `/flashcards/sets/[id]` | Yes | No* | Study deck for one set |
| `/login`, `/register` | No | No | Phase 1 routes |

\* Set must belong to user; `materia` may have been deleted if schedule was replaced after set creation (handle 404 gracefully).

Exact path names are an implementation detail; behavior above is the contract.

### Row-Level Security (RLS)

Enable RLS on `conjuntos_tarjetas` and `tarjetas`.

**`conjuntos_tarjetas` policies:**

| Operation | Policy intent |
|-----------|---------------|
| SELECT | User can read only rows where `auth.uid() = user_id` |
| INSERT | User can insert only with `user_id = auth.uid()` and `materia_id` referencing their own `materias` |

**`tarjetas` policies:**

| Operation | Policy intent |
|-----------|---------------|
| SELECT | User can read `tarjetas` only for `conjuntos_tarjetas` they own (join or subquery on `conjunto_id`) |
| INSERT | User can insert only for `conjuntos_tarjetas` they own |

**No UPDATE or DELETE policies in Phase 3 v1** (immutable sets; cascade handles cleanup).

**Security requirements:**

- Never use `user_metadata` in RLS policies.
- `user_id` on `conjuntos_tarjetas` must be set server-side from `auth.uid()` — never from client input.
- `materia_id` must be validated server-side to belong to the authenticated user before insert.
- AI generation runs **server-side only** (`GEMINI_API_KEY` is never `NEXT_PUBLIC_`).

---

## AI Generation Contract

### Input

- **Selected `materia`:** `nombre`, `docente`, `tipo` (read from DB; not client-trusted beyond id lookup).
- **`tema`:** user-provided string, 2–200 characters after trim.
- **Card count:** fixed at **5** (enforced in prompt and schema).

### Output schema (Zod)

```typescript
// packages/ai/src/schemas/flashcard-generation.ts (illustrative)
import { z } from "zod";

export const flashcardItemSchema = z.object({
  frente: z.string().min(1).max(500),
  reverso: z.string().min(1).max(500),
});

export const flashcardGenerationSchema = z.object({
  tarjetas: z.array(flashcardItemSchema).length(5),
});

export type FlashcardItem = z.infer<typeof flashcardItemSchema>;
export type FlashcardGeneration = z.infer<typeof flashcardGenerationSchema>;
```

### Provider behavior

- `completeText` in `packages/ai` sends a structured prompt to Gemini (`gemini-2.5-flash`).
- Prompt instructs the model to:
  - Generate exactly **5** review flashcards for the given course and topic.
  - Use Mexican Spanish appropriate for university-level study unless the course context implies otherwise.
  - Return **strict JSON** matching `flashcardGenerationSchema` (no markdown fences).
  - Keep `frente` concise (question/term) and `reverso` as a clear answer or explanation.
  - Avoid duplicate or near-duplicate cards within the set.
- Server parses the response string with Zod; on failure, return a user-facing generation error.
- Optional: strip markdown code fences if model disobeys; prefer retry over fragile parsing.

### Generation prompt requirements (minimum)

The system prompt (or equivalent) must instruct the model to:

1. Output only valid JSON — no markdown fences or commentary.
2. Include exactly 5 objects in the `tarjetas` array.
3. Scope content to the provided `materia.nombre`, instructor context, and `tema`.
4. Use fields `frente` and `reverso` only (Spanish keys matching DB columns).
5. Produce pedagogically useful review content (definitions, concepts, short problems, or Q&A pairs).

### Example prompt context (illustrative)

```
Course: Programación
Instructor: Ivette Hernández Davila
Topic: Recursion and base cases

Generate exactly 5 flashcards as JSON...
```

### Server action boundary

- Validate `materiaId` (UUID) and `tema` (string) with Zod before AI call.
- Load `materia` server-side; reject if not found or not owned.
- Do not trust client-supplied `nombre` or `docente`.

---

## Study Deck UI

### Display requirements

- **Generate page:** course picker (`materia` list), `tema` text input, submit button, link to saved sets.
- **History list:** each row shows `materia.nombre`, `tema`, formatted `created_at`; tap opens study deck.
- **Study deck:** one card visible at a time; shows position indicator (e.g. "2 / 5").
- **Flip interaction:** click or tap toggles `frente` ↔ `reverso` with CSS 3D transform or equivalent (no new animation library required unless justified).
- **Navigation:** previous/next buttons; disable at bounds.
- **Regenerate CTA:** returns to generate flow with `materia` and `tema` pre-filled (creates new set on submit).
- Empty states: no schedule (CTA to Phase 2), no saved sets (CTA to generate).

### Design alignment

- Follow [01-DESIGN-GUIDELINES](../01-DESIGN-GUIDELINES/SPEC.md): semantic Tailwind utilities, shadcn components, no raw brand hex.
- Card faces use `card`, `card-foreground`, `border`, `primary` accents for active state.
- Labels may use Spanish (`Materia`, `Tema`, `Frente`, `Reverso`, `Generar tarjetas`).

### Responsive behavior (minimum)

- Desktop and mobile: single-card layout with readable text truncation or wrapping within max lengths.
- Flip animation must work on touch devices.

---

## Functional Requirements

- **FR-1:** The system shall require authentication for all flashcard routes.
- **FR-2:** The system shall block flashcard generation when the user has zero `materias` rows, with a CTA to schedule import.
- **FR-3:** The system shall allow selection of any `materia` owned by the authenticated user.
- **FR-4:** The system shall require a `tema` (2–200 characters) before generation.
- **FR-5:** The system shall generate exactly 5 flashcards using `packages/ai` `completeText`.
- **FR-6:** The system shall validate AI output with `flashcardGenerationSchema` before persistence.
- **FR-7:** The system shall persist each generation as one `conjuntos_tarjetas` row and five `tarjetas` rows atomically.
- **FR-8:** The system shall allow multiple saved sets per `materia` and `tema` over time.
- **FR-9:** The system shall display a history list of saved sets sorted by recency.
- **FR-10:** The system shall provide a study deck with flip animation and prev/next navigation.
- **FR-11:** The system shall support regeneration that creates a new set without modifying prior sets.
- **FR-12:** The system shall enforce RLS so users can only read and insert their own flashcard data.
- **FR-13:** The system shall validate all inputs with Zod at server boundaries.
- **FR-14:** The system shall cascade-delete flashcard sets when the parent `materia` is deleted (schedule replacement).

---

## Acceptance Criteria

### Product

- [ ] A signed-in student with schedule data can select a `materia`, enter a `tema`, generate 5 flashcards, and study them with flip interaction.
- [ ] A signed-in student without `materias` sees an empty state directing them to schedule import.
- [ ] Saved sets appear in history with course name, topic, and date.
- [ ] Opening a saved set loads the correct 5 cards in order.
- [ ] Regenerating for the same `materia` + `tema` creates a new set; prior sets remain accessible.
- [ ] Unauthenticated users cannot access flashcard routes.
- [ ] Generation errors show a clear message and allow retry.
- [ ] UI uses UPTx semantic tokens (no raw `#9F2410` in feature components).

### Technical

- [ ] `conjuntos_tarjetas` and `tarjetas` migrations applied with correct columns and FK relationships.
- [ ] RLS enabled with ownership policies on both tables.
- [ ] `packages/ai` flashcard generation schema validated in tests.
- [ ] `completeText` generation path covered by unit tests (mocked provider).
- [ ] Save is atomic (no partial sets).
- [ ] `npm run typecheck` passes.
- [ ] `npm run lint` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` succeeds.

---

## Boundaries

### Always

- Read this spec and related setup/design/Phase 1–2 specs before implementing.
- Route all AI calls through `packages/ai`.
- Use `packages/supabase` client factories.
- Validate with Zod at server boundaries.
- Enable RLS on `conjuntos_tarjetas` and `tarjetas`.
- Run `npm test`, `npm run typecheck`, and `npm run lint` before merging.
- Update this spec if behavior, schema, or auth rules change.

### Ask first

- New npm dependencies (e.g. animation libraries).
- Changes to the `AIProvider` interface in `packages/ai`.
- New environment variables (especially server-only secrets).
- Manual card editing, set deletion, or archive features.
- Schema changes affecting Phase 1–2 tables.
- Persisting generation prompts or raw AI responses.

### Never

- Commit secrets or `.env.local`.
- Import `@google/genai` from `apps/web`.
- Expose `GEMINI_API_KEY` or `service_role` key to the browser.
- Use `user_metadata` in RLS policies.
- Skip RLS on `conjuntos_tarjetas` or `tarjetas`.
- Allow generation without an owned `materia_id`.
- Save fewer or more than 5 cards per set.
- Update card text in place after save in v1.

---

## PRD: Phase 3 On-Demand Flashcards

### Introduction

Phase 3 turns registered courses into active study tools. Students pick a class from their imported schedule, specify what they want to review, and receive AI-generated flashcards they can flip through immediately and revisit later. Sets are persisted and linked to `materias`, extending the relational model built in Phase 2.

### Goals

- Enable course-scoped flashcard generation from persisted `materias`.
- Accept a user-provided topic to focus AI output.
- Generate exactly 5 cards per request via `completeText`.
- Persist sets and cards with proper ownership enforcement.
- Provide flip-based study UI and saved-set history.
- Support regeneration as new immutable sets.

### User Stories

#### US-001: Create conjuntos_tarjetas and tarjetas schema with RLS

**Description:** As a developer, I need secure flashcard tables so each user owns their generated study data.

**Acceptance Criteria:**

- [ ] Migration creates both tables per Data Model section.
- [ ] FK `tarjetas.conjunto_id` → `conjuntos_tarjetas.id` with ON DELETE CASCADE.
- [ ] FK `conjuntos_tarjetas.materia_id` → `materias.id` with ON DELETE CASCADE.
- [ ] RLS policies enforce ownership on both tables.
- [ ] Migration applies cleanly via Supabase CLI or dashboard.

#### US-002: Gate flashcards on schedule data

**Description:** As the system, I want to block generation when no courses exist so Phase 3 builds on Phase 2.

**Acceptance Criteria:**

- [ ] User with zero `materias` sees empty state with CTA to schedule import.
- [ ] Generate action is disabled or unavailable without schedule data.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

#### US-003: Select materia and enter tema

**Description:** As a student, I want to pick a class and specify a topic so flashcards match what I'm studying.

**Acceptance Criteria:**

- [ ] Course picker lists all user `materias` with `nombre` and `docente`.
- [ ] `tema` field is required (2–200 characters).
- [ ] Validation errors shown inline before submit.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

#### US-004: Generate flashcards with AI

**Description:** As a student, I want the app to create review cards automatically so I don't write them by hand.

**Acceptance Criteria:**

- [ ] Server-side action calls `packages/ai` `completeText`.
- [ ] Response parsed into `flashcardGenerationSchema` (exactly 5 cards).
- [ ] Zod validation rejects malformed AI output.
- [ ] Generation errors return a user-friendly message.
- [ ] Unit tests cover schema parsing and adapter behavior.
- [ ] `GEMINI_API_KEY` is server-only.

#### US-005: Persist flashcard set atomically

**Description:** As a student, I want my generated cards saved so I can study them again later.

**Acceptance Criteria:**

- [ ] One `conjuntos_tarjetas` row inserted with `user_id`, `materia_id`, `tema`.
- [ ] Five `tarjetas` rows inserted with `orden` 1–5.
- [ ] `user_id` and `materia_id` validated server-side.
- [ ] Redirect to study deck on success.
- [ ] No partial saves on validation or DB failure.

#### US-006: Study deck with flip animation

**Description:** As a student, I want to flip through cards so I can quiz myself interactively.

**Acceptance Criteria:**

- [ ] One card displayed at a time with position indicator.
- [ ] Tap/click flips between `frente` and `reverso`.
- [ ] Previous/next navigation works across all 5 cards.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

#### US-007: View saved set history

**Description:** As a student, I want to see my past generated sets so I can resume studying.

**Acceptance Criteria:**

- [ ] History list shows `materia` name, `tema`, and date.
- [ ] Lists sorted by most recent first.
- [ ] Selecting a row opens the study deck for that set.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

#### US-008: Regenerate new set

**Description:** As a student, I want to generate a fresh set for the same topic so I get different review material.

**Acceptance Criteria:**

- [ ] Regenerate creates a new `conjuntos_tarjetas` row.
- [ ] Prior sets and cards remain unchanged.
- [ ] New set appears in history and is openable in study deck.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

#### US-009: Navigation integration

**Description:** As a student, I want to reach flashcards from the app so the feature is discoverable after schedule import.

**Acceptance Criteria:**

- [ ] Protected routes enforce auth.
- [ ] Nav link from calendar or protected layout to flashcards hub.
- [ ] Post-generation redirect to study deck.
- [ ] `npm run build` succeeds.

### Non-Goals

- Manual card editing or per-card delete.
- Set archive/delete UI.
- Spaced repetition or quiz scoring.
- Study material uploads.
- Generation without Phase 2 schedule data.
- Review-and-edit screen before save.

### Success Metrics

- Student completes select course → enter topic → generate → study in under 5 minutes (workshop demo).
- Each saved set contains exactly 5 cards with non-empty `frente` and `reverso`.
- Zero cross-user flashcard data leaks (RLS verified manually or via test).
- All quality gates pass (`typecheck`, `lint`, `test`, `build`).

### Resolved Questions

| Question | Decision |
|----------|----------|
| Generation input | Selected `materia` + user-provided `tema` |
| Phase 2 dependency | Hard gate — no `materias`, no generation |
| Persistence | Yes — `conjuntos_tarjetas` + `tarjetas` tables |
| Set lifecycle | Each generation creates a new set; multiple sets per `materia`/`tema` allowed |
| Post-save editing | None in v1 — regenerate only |
| Card count | Exactly 5 per set |
| AI method | `completeText` with strict JSON schema |
| Spec deliverable | Single self-contained spec (this file) |

---

## Implementation Plan and Task Breakdown

Tasks are ordered by dependency. Each task should leave the system in a working or safely incremental state.

### Phase 3A: Foundation

#### Task 1: Supabase migration — `conjuntos_tarjetas`, `tarjetas`, and RLS

**Description:** Create the database schema and security policies for flashcard persistence.

**Acceptance criteria:**

- [ ] Tables match the Data Model section.
- [ ] RLS enabled with ownership policies.
- [ ] Migration version-controlled under `supabase/migrations/`.

**Verification:**

- [ ] Migration applies without errors.
- [ ] Manual test: authenticated user can read/insert own rows; cannot read another user's rows.

**Dependencies:** Phase 2 complete

**Estimated scope:** Medium (3–5 files)

---

#### Task 2: Flashcard generation schema and AI helper

**Description:** Define `flashcardGenerationSchema` and a `generateFlashcards` helper using `completeText` in `packages/ai`.

**Acceptance criteria:**

- [ ] Zod schemas exported from `packages/ai`.
- [ ] Prompt template includes `materia` context and `tema`.
- [ ] JSON parse + Zod validation with clear error on failure.
- [ ] Unit tests cover happy path, wrong count, and malformed JSON.

**Verification:**

- [ ] `npm test -w packages/ai` passes.

**Dependencies:** None (can parallelize with Task 1)

**Estimated scope:** Medium (3–5 files)

---

### Checkpoint: Foundation

- [ ] Migration applied; RLS verified.
- [ ] Generation schema and helper tested.
- [ ] Build succeeds.

---

### Phase 3B: Server actions

#### Task 3: Server-side generation and persist action

**Description:** Wire materia + tema → AI → validate → atomic insert of set and cards.

**Acceptance criteria:**

- [ ] Input validated with Zod (`materiaId`, `tema`).
- [ ] `materia` ownership verified server-side.
- [ ] Transaction inserts 1 set + 5 cards.
- [ ] Returns new set id for redirect.

**Verification:**

- [ ] Unit tests for validation and ownership checks.
- [ ] Manual: generate → DB contains 1 set and 5 cards.

**Dependencies:** Task 1, Task 2

**Estimated scope:** Medium (3–5 files)

---

#### Task 4: List and fetch actions for history and study deck

**Description:** Server actions or queries to list saved sets and load one set with cards.

**Acceptance criteria:**

- [ ] History returns sets for `auth.uid()` sorted by `created_at` desc.
- [ ] Fetch by id returns set + ordered cards; 404 if not owned.
- [ ] Joins or embeds `materia.nombre` for display.

**Verification:**

- [ ] Manual: history shows after generation; study deck loads correct cards.

**Dependencies:** Task 1

**Estimated scope:** Small (1–2 files)

---

### Phase 3C: UI

#### Task 5: Generate page (course picker + tema form)

**Description:** Build generation UI with validation and loading states.

**Acceptance criteria:**

- [ ] Course picker from user `materias`.
- [ ] Required `tema` field with length validation.
- [ ] Empty state when no `materias`.
- [ ] Loading and error states on submit.

**Verification:**

- [ ] Verify in browser: select course → enter topic → submit.

**Dependencies:** Task 3

**Estimated scope:** Medium (3–5 files)

---

#### Task 6: FlipCard and study deck components

**Description:** Build interactive study UI with flip animation and navigation.

**Acceptance criteria:**

- [ ] Displays `frente`/`reverso` with flip on interaction.
- [ ] Position indicator and prev/next controls.
- [ ] Regenerate CTA pre-fills materia and tema.

**Verification:**

- [ ] Verify in browser with a saved set.

**Dependencies:** Task 4

**Estimated scope:** Medium (3–5 files)

---

#### Task 7: Saved sets history list

**Description:** Render history of `conjuntos_tarjetas` with navigation to study deck.

**Acceptance criteria:**

- [ ] Lists sets with materia name, tema, date.
- [ ] Row click opens study deck route.
- [ ] Empty state when no sets.

**Verification:**

- [ ] Verify in browser after multiple generations.

**Dependencies:** Task 4, Task 6

**Estimated scope:** Small (1–2 files)

---

#### Task 8: Navigation integration

**Description:** Connect flashcard routes to Phase 1–2 auth shell; add nav link from calendar.

**Acceptance criteria:**

- [ ] Protected routes enforce auth.
- [ ] Nav link to flashcards hub from calendar or layout.
- [ ] Post-generation redirect to study deck.

**Verification:**

- [ ] Manual end-to-end flow.
- [ ] `npm run build` succeeds.

**Dependencies:** Task 5, Task 6, Task 7

**Estimated scope:** Small (1–2 files)

---

### Checkpoint: Complete

- [ ] End-to-end flow: select materia → enter tema → generate → study works.
- [ ] History shows multiple sets; regenerate creates new set without mutating old.
- [ ] No schedule → empty state with Phase 2 CTA.
- [ ] RLS prevents cross-user access.
- [ ] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` all pass.
- [ ] Ready for workshop demo and code review.

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| AI returns invalid JSON or wrong card count | High | Zod validation; retry UX; no partial save |
| AI content too generic without `tema` | Medium | Require `tema`; include course + topic in prompt |
| `completeText` ignores `maxTokens` today | Low | Monitor response size; tighten prompt; fix adapter if needed |
| Workshop time overrun | Medium | Vertical slice order; CSS-only flip; defer delete/archive |
| Orphan sets after schedule re-import | Low | Document cascade behavior; history updates automatically |
| RLS misconfiguration leaks data | High | Ownership policies; manual cross-user test |
| Flip animation poor on mobile | Low | Test touch; keep animation simple (CSS transform) |

---

## Open Questions

None — all Phase 3 product decisions were resolved during the grilling session:

- Generation input: `materia` + user `tema`
- Phase 2 dependency: hard gate
- Persistence: yes, relational tables linked to `materias`
- Set lifecycle: append-only; multiple sets per `materia`/`tema`
- Post-save editing: none; regenerate only
- Card count: exactly 5
- Deliverable: single self-contained spec

Future iterations may add set deletion, card editing, spaced repetition, or study analytics; those belong in a follow-up spec revision.
