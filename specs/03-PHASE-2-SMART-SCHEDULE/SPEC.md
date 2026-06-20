# Spec: Phase 2 — Smart Schedule

## Objective

Deliver the second workshop phase: a signed-in student can upload a screenshot or PDF of their class schedule, have AI extract structured schedule blocks, review and edit the extracted data, persist it relationally to Supabase, and view a **weekly calendar** in the app.

**Who benefits:** workshop participants learning multimodal document extraction, relational modeling (`materias` + `horarios`), and calendar UI in a Next.js monorepo.

**What success looks like:** a student with a completed Phase 1 profile can upload a schedule document, confirm extracted courses and time blocks, and see their weekly timetable — all within the ~1.5-hour workshop scope defined in [README.md](../../README.md).

**Related specs:**

- [specs/00-INITIAL-SETUP/SPEC.md](../00-INITIAL-SETUP/SPEC.md) — monorepo scaffold, toolchain, AI/Supabase packages
- [specs/01-DESIGN-GUIDELINES/SPEC.md](../01-DESIGN-GUIDELINES/SPEC.md) — UPTx brand tokens and UI rules
- [specs/02-PHASE-1-DIGITAL-IDENTITY/SPEC.md](../02-PHASE-1-DIGITAL-IDENTITY/SPEC.md) — auth, `estudiantes`, review-before-save pattern

---

## Scope

### In scope

- Schedule document upload (image: JPEG/PNG/WebP; document: PDF)
- AI vision/document analysis to extract schedule blocks as strict JSON via `packages/ai`
- Mandatory **review-and-edit** screen before persistence
- Relational persistence into `materias` and `horarios` tables
- Teacher names (`docente`) as first-class extracted and persisted fields
- All academic schedule blocks, including non-course items (e.g. `TUTORIAS`, advising)
- Weekly calendar visualization of persisted schedule
- Full schedule **replacement** on each confirmed re-import
- Database migration, RLS policies, and ownership enforcement
- Zod validation at API and form boundaries
- Unit tests for extraction schemas and AI adapter; component/integration tests as needed

### Out of scope

- Phase 3 (flashcards)
- Supabase Storage for schedule documents (document is temporary input only)
- Manual schedule editing after initial save (no CRUD UI for individual blocks post-import)
- Conflict detection across multiple students sharing a classroom
- Room/location (`aula`) persistence unless trivially extracted and confirmed in review (optional field)
- Notifications, reminders, or calendar export (ICS)
- Multi-schedule versioning or merge-on-reimport
- Importing schedules for multiple groups simultaneously
- E2E tests (Playwright/Cypress)
- Production deployment configuration

---

## Assumptions

1. Phase 1 is complete: user is authenticated and has an `estudiantes` row.
2. Schedule import is available only to **signed-in** users.
3. Uploaded schedule files are used **only for extraction** and are **not persisted** (no Storage bucket, no document URL column).
4. Extracted schedule data must be **reviewed and editable** before save.
5. AI calls go through `packages/ai` (`analyzeImage` and/or `analyzeDocument`); feature code never imports `@google/genai` directly.
6. Supabase clients come from `packages/supabase` (browser + server factories).
7. UI uses semantic UPTx tokens from [01-DESIGN-GUIDELINES](../01-DESIGN-GUIDELINES/SPEC.md).
8. Documentation is in **English**; domain terms (`materias`, `horarios`, `docente`, `dia_semana`) stay in Spanish to match DB/UI naming.
9. Workshop timebox (~1.5 hours) prioritizes a working vertical slice over polish.
10. Schedule grids follow the **aSc Horarios** pattern common in Mexican institutions: days as columns (Lunes–Sábado), hourly rows, merged cells for multi-hour blocks, teacher name above subject name in each cell.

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

**Phase 2 additions (expected during implementation):**

```bash
# Supabase local or linked project
npx supabase db push    # Apply migrations (or supabase migration up)
npx supabase gen types typescript --local > packages/supabase/src/database.types.ts
```

---

## Project Structure (Phase 2 additions)

Phase 2 extends the existing layout without new top-level folders:

```
apps/web/
├── app/
│   └── (protected)/
│       ├── schedule/           # upload, review, calendar routes
│       └── ...
├── components/
│   └── schedule/               # ScheduleUpload, ScheduleReview, WeeklyCalendar
└── lib/
    └── actions/                # extractSchedule, saveSchedule

packages/
├── ai/
│   └── src/
│       ├── schemas/            # scheduleExtractionSchema (Zod)
│       └── providers/gemini.ts # analyzeImage + PDF handling
└── supabase/
    └── migrations/             # materias + horarios tables + RLS

supabase/
└── migrations/                 # if using Supabase CLI at repo root
```

Import boundaries from setup spec remain: `apps/web` → `packages/*`; packages do not import from `apps/*`.

---

## Glossary

| Term | Definition |
|------|------------|
| `materias` | PostgreSQL table storing distinct academic items in a student's current confirmed schedule |
| `horarios` | PostgreSQL table storing day/time blocks linked to a `materia` |
| Schedule block | One occupied cell or merged cell in the grid: subject + teacher + day + time range |
| `docente` | Instructor full name extracted from the schedule |
| `tipo` | Block classification: `clase` (formal course), `tutorias`, or `otro` |
| `grupo` | Student group identifier from schedule header (e.g. `3D`); optional metadata |
| Weekly calendar | UI grid rendering persisted `horarios` by day and time |
| Schedule import | End-to-end flow: upload → AI extract → review → save → calendar |
| Re-import | Uploading a new schedule document; confirmed save **replaces** all prior `materias`/`horarios` for the user |

---

## Reference Schedule Structure (from workshop samples)

The workshop reference images depict **aSc Horarios** weekly grids for group **3D**:

| Dimension | Pattern |
|-----------|---------|
| Days | `lunes`, `martes`, `miercoles`, `jueves`, `viernes`, `sabado` |
| Time slots | Hourly rows from `07:00` to `20:00` |
| Cell layout | Teacher name on first line, subject name on second line |
| Multi-hour blocks | Single merged cell spanning 2–3 consecutive hours (e.g. Cálculo Diferencial 11:00–13:00) |
| Repeated courses | Same subject appears on multiple days/times (e.g. Programación on Mon/Wed/Thu/Fri) |
| Non-course blocks | `TUTORIAS` with assigned instructor |
| Header metadata | Group label (`3D`) |
| Footer metadata | Generation date (informational only; not persisted in Phase 2) |

### Sample subjects (full schedule reference)

| Subject | Teacher | Example blocks |
|---------|---------|----------------|
| Programación | Ivette Hernández Davila | Mon 08:00–09:00, Mon 14:00–15:00, Wed 08:00–09:00, Thu 08:00–09:00, Fri 10:00–11:00, Fri 14:00–15:00 |
| Introducción a Redes | María Luisa Alcantara Muñoz | Mon 09:00–10:00, Tue 08:00–11:00, Wed 12:00–13:00, Thu 13:00–14:00 |
| Probabilidad y Estadística | Irán Bénavides Moran | Mon 10:00–11:00, Wed 09:00–11:00, Thu 09:00–11:00 |
| Cálculo Diferencial | Ana Lila Montiel de la Rosa | Mon 11:00–13:00, Wed 12:00–13:00 |
| Inglés III | Juan Alberto Flores Hernández | Mon 13:00–14:00, Tue 13:00–14:00, Wed 13:00–14:00, Fri 08:00–10:00 |
| Inteligencia Emocional | María Juanita Montiel Candaneda | Tue 11:00–13:00, Wed 11:00–12:00 |
| Mantenimiento a Equipo de Cómputo | Máxima Sánchez | Mon 15:00–16:00, Tue 15:00–16:00, Thu 14:00–15:00, Fri 11:00–13:00 |
| TUTORIAS | Paola Xochicale Beciez | Thu 16:00–17:00, Fri 13:00–14:00 |

The sparse schedule reference validates partial grids: only a subset of cells filled, same structural rules apply.

---

## User Flow

### Flow A — First schedule import (no existing `materias`)

```mermaid
flowchart TD
    start[Signed-in student] --> upload[Upload schedule image or PDF]
    upload --> extract[AI extracts schedule blocks as JSON]
    extract --> review[Review and edit blocks]
    review --> save[Save materias and horarios]
    save --> calendar[View weekly calendar]
```

1. Signed-in student navigates to **Schedule Upload**.
2. Student uploads a schedule file (JPEG, PNG, WebP, or PDF; max 10 MB).
3. App sends the file to the server; server calls `packages/ai` for extraction.
4. Server parses AI response into an array of schedule blocks and returns it to the client.
5. Student sees a **Review** screen listing all extracted blocks with editable fields.
6. Student can add, edit, or remove blocks before confirming.
7. Student confirms; app inserts `materias` and `horarios` rows linked to `auth.uid()`.
8. Student is redirected to the **Weekly Calendar** view.

### Flow B — Returning student (has existing schedule)

1. Student logs in and is redirected to **Weekly Calendar** (or schedule home).
2. Student may navigate to **Schedule Upload** to import a new document.
3. After review and confirm, app **deletes** all existing `materias` (cascading `horarios`) for the user and inserts the new dataset.
4. Calendar reflects the replaced schedule.

### Flow C — Re-import replacement semantics

```mermaid
flowchart TD
    existing[Existing materias and horarios] --> uploadNew[Upload new schedule]
    uploadNew --> reviewNew[Review extracted blocks]
    reviewNew --> confirm{User confirms save?}
    confirm -->|Yes| deleteAll[Delete all user materias]
    deleteAll --> insertNew[Insert new materias and horarios]
    insertNew --> calendar[Updated calendar]
    confirm -->|No| cancel[Discard; keep existing schedule]
```

- Replacement is **atomic**: either the full new schedule persists or the prior schedule remains unchanged.
- No merge, no partial updates, no version history in Phase 2.

### Flow D — Unauthenticated access

1. User visits a schedule route without a session.
2. Middleware redirects to **Login** with a `redirectTo` query param.
3. After successful login, user returns to the intended route.

### Error handling (minimum)

| Scenario | Expected behavior |
|----------|-------------------|
| File too large or wrong format | Validation error before upload/extraction |
| PDF cannot be rendered for vision | User-friendly error; suggest image screenshot |
| AI extraction fails or returns unparseable JSON | User-friendly error; option to retry upload |
| AI returns partial or empty blocks | Review form shows what was extracted; user can add missing blocks manually |
| Overlapping time blocks on same day | Warning in review UI; user must resolve before save |
| Save fails (network, RLS, transaction) | Error toast or inline message; review data retained |
| Unauthenticated API/action call | 401 or redirect to login |

---

## Data Model

### Design principles

1. **`materias`** represents a distinct academic item (course, tutoring session type, etc.) within the student's current schedule.
2. **`horarios`** represents one or more time blocks for that item.
3. Blocks with the **same `nombre` + `docente` + `tipo`** in the review step are consolidated into **one `materia`** with multiple `horarios` rows.
4. Blocks with the **same `nombre` but different `docente`** remain separate `materias` rows (edge case; user can merge manually in review if needed).

### Table: `materias`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Surrogate key |
| `user_id` | `uuid` | NOT NULL, FK → `auth.users(id)` ON DELETE CASCADE | Owner |
| `nombre` | `text` | NOT NULL | Subject or block name (e.g. `Programación`, `TUTORIAS`) |
| `docente` | `text` | NOT NULL | Instructor full name |
| `tipo` | `text` | NOT NULL, CHECK in (`clase`, `tutorias`, `otro`) | Block classification |
| `grupo` | `text` | NULLABLE | Group label from header (e.g. `3D`) |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Set on insert |
| `updated_at` | `timestamptz` | NOT NULL, default `now()` | Updated on every save |

**Indexes:**

- Index on `user_id` for calendar queries.

**`tipo` assignment rules (extraction + review):**

| Condition | `tipo` value |
|-----------|--------------|
| Subject name contains `TUTORIA` (case-insensitive) | `tutorias` |
| Standard course subjects | `clase` |
| Anything else the user labels in review | `otro` |

### Table: `horarios`

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | `uuid` | PK, default `gen_random_uuid()` | Surrogate key |
| `materia_id` | `uuid` | NOT NULL, FK → `materias(id)` ON DELETE CASCADE | Parent course/block |
| `dia_semana` | `smallint` | NOT NULL, CHECK 1–6 | 1=Lunes … 6=Sábado |
| `hora_inicio` | `time` | NOT NULL | 24h format |
| `hora_fin` | `time` | NOT NULL | Must be after `hora_inicio` |
| `created_at` | `timestamptz` | NOT NULL, default `now()` | Set on insert |

**Indexes:**

- Index on `materia_id`.
- Composite index on `(materia_id, dia_semana, hora_inicio)` for lookup.

**Constraints:**

- `hora_fin > hora_inicio`.
- No overlapping blocks for the same `materia` on the same `dia_semana` (application-level validation in Phase 2; DB exclusion constraint optional).

### Entity relationship

```mermaid
erDiagram
    auth_users ||--o{ estudiantes : owns
    auth_users ||--o{ materias : owns
    materias ||--|{ horarios : has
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
    }
    materias {
        uuid id PK
        uuid user_id FK
        text nombre
        text docente
        text tipo
        text grupo
        timestamptz created_at
        timestamptz updated_at
    }
    horarios {
        uuid id PK
        uuid materia_id FK
        smallint dia_semana
        time hora_inicio
        time hora_fin
        timestamptz created_at
    }
```

### Replacement semantics

On confirmed save:

1. Begin transaction (or equivalent server-side atomic operation).
2. `DELETE FROM materias WHERE user_id = auth.uid()` (cascades `horarios`).
3. Insert new `materias` rows from reviewed consolidation.
4. Insert associated `horarios` rows.
5. Commit; redirect to calendar.

**Never** leave a mixed old/new schedule. **Never** create orphan `horarios`.

### Consolidation example

Review blocks before consolidation:

```json
[
  { "nombre": "Programación", "docente": "Ivette Hernández Davila", "tipo": "clase", "dia_semana": 1, "hora_inicio": "08:00", "hora_fin": "09:00" },
  { "nombre": "Programación", "docente": "Ivette Hernández Davila", "tipo": "clase", "dia_semana": 1, "hora_inicio": "14:00", "hora_fin": "15:00" },
  { "nombre": "Programación", "docente": "Ivette Hernández Davila", "tipo": "clase", "dia_semana": 3, "hora_inicio": "08:00", "hora_fin": "09:00" }
]
```

Persisted as:

- **1** `materias` row: `{ nombre: "Programación", docente: "Ivette Hernández Davila", tipo: "clase" }`
- **3** `horarios` rows linked to that `materia`

---

## Auth and Access Rules

### Authentication

- Inherited from Phase 1: Supabase Auth with email + password, cookie-based session via `@supabase/ssr`.
- Schedule routes live under the authenticated layout.

### Route access

| Route / area | Auth required | Notes |
|--------------|---------------|-------|
| `/schedule/upload` (or equivalent) | Yes | Upload new schedule document |
| `/schedule/review` | Yes | Review extracted blocks before save |
| `/schedule` or `/calendar` | Yes | Weekly calendar view |
| `/login`, `/register` | No | Phase 1 routes |

Exact path names are an implementation detail; behavior above is the contract.

### Row-Level Security (RLS)

Enable RLS on `materias` and `horarios`.

**`materias` policies:**

| Operation | Policy intent |
|-----------|---------------|
| SELECT | User can read only rows where `auth.uid() = user_id` |
| INSERT | User can insert only with `user_id = auth.uid()` |
| DELETE | User can delete only their own rows (required for replacement) |

**`horarios` policies:**

| Operation | Policy intent |
|-----------|---------------|
| SELECT | User can read `horarios` only for their own `materias` (join or subquery on `materia_id`) |
| INSERT | User can insert only for `materias` they own |
| DELETE | User can delete only `horarios` linked to their own `materias` |

**Security requirements:**

- Never use `user_metadata` in RLS policies.
- `user_id` on `materias` must be set server-side from `auth.uid()` — never from client input.
- AI extraction runs **server-side only** (`GEMINI_API_KEY` is never `NEXT_PUBLIC_`).
- Replacement delete+insert must run server-side in a single action.

---

## AI Extraction Contract

### Input

- **Images:** base64-encoded JPEG, PNG, or WebP.
- **PDFs:** converted server-side to image(s) for vision analysis (first page minimum; all pages if multi-page schedule). If conversion is not feasible in workshop scope, return a clear error asking for a screenshot.
- Max size: **10 MB** (configurable constant; validate before AI call).

### Output schema (Zod)

```typescript
// packages/ai/src/schemas/schedule-extraction.ts (illustrative)
import { z } from "zod";

export const diaSemanaSchema = z.union([
  z.literal(1), z.literal(2), z.literal(3),
  z.literal(4), z.literal(5), z.literal(6),
]);

export const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:MM 24h format");

export const scheduleBlockSchema = z.object({
  nombre: z.string().min(1),
  docente: z.string().min(1),
  tipo: z.enum(["clase", "tutorias", "otro"]).default("clase"),
  dia_semana: diaSemanaSchema,
  hora_inicio: timeStringSchema,
  hora_fin: timeStringSchema,
}).refine(
  (block) => block.hora_fin > block.hora_inicio,
  { message: "hora_fin must be after hora_inicio" },
);

export const scheduleExtractionSchema = z.object({
  grupo: z.string().optional(),
  bloques: z.array(scheduleBlockSchema).min(1),
});

export type ScheduleBlock = z.infer<typeof scheduleBlockSchema>;
export type ScheduleExtraction = z.infer<typeof scheduleExtractionSchema>;
```

### Day mapping (normalization)

| Spanish label | `dia_semana` value |
|---------------|-------------------|
| Lunes | 1 |
| Martes | 2 |
| Miércoles / Miercoles | 3 |
| Jueves | 4 |
| Viernes | 5 |
| Sábado / Sabado | 6 |

### Provider behavior

- `analyzeImage` in `packages/ai` sends the image to Gemini (`gemini-2.5-flash` or vision-capable model).
- Prompt instructs the model to:
  - Read the weekly grid (days as columns, hours as rows).
  - Detect **merged cells** and output the full time span (e.g. `11:00`–`13:00`, not two separate 1-hour blocks).
  - Extract teacher name and subject name per block.
  - Classify `TUTORIAS` blocks with `tipo: "tutorias"`.
  - Return **strict JSON** matching `scheduleExtractionSchema`.
- Server parses the response string with Zod; on failure, return a user-facing extraction error.
- For PDFs: render page(s) to image server-side, then call the same vision path.

### Extraction prompt requirements (minimum)

The system prompt (or equivalent) must instruct the model to:

1. Output only valid JSON — no markdown fences.
2. Use 24-hour `HH:MM` times aligned to grid row labels.
3. Treat each occupied or merged cell as one block.
4. Include all non-empty cells (including tutoring).
5. Set optional `grupo` from the schedule header when visible.

### Review form validation

- Reuse `scheduleBlockSchema` at the save boundary.
- All blocks require `nombre`, `docente`, `dia_semana`, `hora_inicio`, `hora_fin`.
- Review UI allows add/remove/edit rows before save.
- Warn (non-blocking or blocking — implementer choice, prefer **blocking**) on overlapping blocks for the same day.

---

## Weekly Calendar UI

### Display requirements

- Grid layout: columns = days (Lunes–Sábado), rows = time slots (07:00–20:00 or derived from data range).
- Each block shows `nombre` (prominent) and `docente` (secondary, `muted-foreground`).
- Multi-hour blocks span multiple rows visually (CSS grid `row-span` or equivalent).
- Distinct styling for `tipo: tutorias` (e.g. `secondary` accent) vs `clase` (`primary` accent) — use semantic tokens only.
- Empty state when no schedule exists: CTA to upload.
- CTA to **Import schedule** (or **Replace schedule**) from calendar view.

### Design alignment

- Follow [01-DESIGN-GUIDELINES](../01-DESIGN-GUIDELINES/SPEC.md): semantic Tailwind utilities, shadcn components, no raw brand hex.
- Day and time labels may use Spanish (`Lunes`, `08:00`).

### Responsive behavior (minimum)

- Desktop: full weekly grid.
- Mobile: acceptable fallback = day tabs or stacked list (implementer's choice; document in PR).

---

## Functional Requirements

- **FR-1:** The system shall allow signed-in users to upload schedule files in JPEG, PNG, WebP, or PDF format up to 10 MB.
- **FR-2:** The system shall extract schedule blocks (subject, teacher, day, time range, type) using `packages/ai`.
- **FR-3:** The system shall present extracted blocks in an editable review screen before persistence.
- **FR-4:** The system shall allow users to add, edit, and remove blocks during review.
- **FR-5:** The system shall persist reviewed data to `materias` and `horarios` linked to the authenticated user's `user_id`.
- **FR-6:** The system shall consolidate blocks with the same `nombre`, `docente`, and `tipo` into one `materia` with multiple `horarios` rows.
- **FR-7:** The system shall treat teacher names (`docente`) as required persisted fields.
- **FR-8:** The system shall persist all academic blocks including tutoring (`tipo: tutorias`).
- **FR-9:** The system shall replace the entire schedule dataset on each confirmed re-import.
- **FR-10:** The system shall render a weekly calendar from persisted `materias` and `horarios`.
- **FR-11:** The system shall enforce RLS so users can only read and write their own schedule data.
- **FR-12:** The system shall not persist uploaded schedule documents after extraction completes.
- **FR-13:** The system shall validate all inputs with Zod at server boundaries.
- **FR-14:** The system shall handle merged multi-hour grid cells as single blocks with correct `hora_inicio`/`hora_fin`.

---

## Acceptance Criteria

### Product

- [ ] A signed-in student can upload a schedule image, review extracted blocks, save, and see the weekly calendar.
- [ ] A signed-in student can upload a PDF schedule and complete the same flow.
- [ ] Extracted data includes teacher names visible in the calendar.
- [ ] Tutoring blocks (e.g. `TUTORIAS`) appear in the calendar with distinct styling.
- [ ] Multi-hour merged cells (e.g. 11:00–13:00) appear as one block spanning the correct duration.
- [ ] Re-import replaces the prior schedule entirely after confirmation.
- [ ] Unauthenticated users cannot access schedule routes.
- [ ] Extraction errors show a clear message and allow retry.
- [ ] UI uses UPTx semantic tokens (no raw `#9F2410` in feature components).

### Technical

- [ ] `materias` and `horarios` migrations applied with correct columns and FK relationships.
- [ ] RLS enabled with ownership policies on both tables.
- [ ] `packages/ai` schedule extraction schema validated in tests.
- [ ] `analyzeImage` (and PDF path if implemented) covered by unit tests.
- [ ] Replacement save is atomic (no partial old/new mix).
- [ ] `npm run typecheck` passes.
- [ ] `npm run lint` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` succeeds.

---

## Boundaries

### Always

- Read this spec and related setup/design/Phase 1 specs before implementing.
- Route all AI calls through `packages/ai`.
- Use `packages/supabase` client factories.
- Validate with Zod at server boundaries.
- Enable RLS on `materias` and `horarios`.
- Require review before save.
- Run `npm test`, `npm run typecheck`, and `npm run lint` before merging.
- Update this spec if behavior, schema, or auth rules change.

### Ask first

- New npm dependencies (e.g. PDF-to-image library).
- Changes to the `AIProvider` interface in `packages/ai`.
- New environment variables (especially server-only secrets).
- Persisting schedule documents (Storage bucket + policies).
- Post-import manual editing of individual blocks.
- Schema changes affecting Phase 3 tables.

### Never

- Commit secrets or `.env.local`.
- Import `@google/genai` from `apps/web`.
- Expose `GEMINI_API_KEY` or `service_role` key to the browser.
- Use `user_metadata` in RLS policies.
- Skip RLS on `materias` or `horarios`.
- Merge schedules on re-import (replacement only).
- Auto-save without user review.

---

## PRD: Phase 2 Smart Schedule

### Introduction

Phase 2 eliminates manual schedule entry by reading complex class timetables with AI and persisting them relationally. It extends the authenticated student experience with `materias` and `horarios`, enabling a weekly calendar view and laying groundwork for Phase 3 flashcards.

### Goals

- Accept schedule uploads as images and PDFs.
- Extract structured blocks (course, teacher, day, time, type) via AI vision.
- Let users correct AI output before saving.
- Persist relational schedule data with proper ownership enforcement.
- Display a branded weekly calendar.
- Support full schedule replacement on re-import.

### User Stories

#### US-001: Create materias and horarios schema with RLS

**Description:** As a developer, I need secure `materias` and `horarios` tables so each user owns their schedule data.

**Acceptance Criteria:**

- [ ] Migration creates both tables per Data Model section.
- [ ] FK `horarios.materia_id` → `materias.id` with ON DELETE CASCADE.
- [ ] RLS policies enforce ownership on both tables.
- [ ] Migration applies cleanly via Supabase CLI or dashboard.

#### US-002: Upload schedule document

**Description:** As a signed-in student, I want to upload my schedule image or PDF so the app can read it.

**Acceptance Criteria:**

- [ ] File picker accepts JPEG, PNG, WebP, and PDF.
- [ ] Files over 10 MB are rejected with a clear message.
- [ ] Upload UI is accessible from the schedule route.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

#### US-003: Extract schedule blocks with AI

**Description:** As a signed-in student, I want the app to read my schedule automatically so I do not enter every class manually.

**Acceptance Criteria:**

- [ ] Server-side action calls `packages/ai` for image/PDF extraction.
- [ ] Response is parsed into `scheduleExtractionSchema`.
- [ ] Merged multi-hour cells produce single blocks with correct time spans.
- [ ] `TUTORIAS` blocks extracted with `tipo: tutorias`.
- [ ] Zod validation rejects malformed AI output.
- [ ] Extraction errors return a user-friendly message.
- [ ] Unit tests cover schema parsing and adapter behavior.
- [ ] `GEMINI_API_KEY` is server-only.

#### US-004: Review and edit before save

**Description:** As a student, I want to correct extracted schedule data before saving so mistakes do not persist.

**Acceptance Criteria:**

- [ ] Review UI lists all extracted blocks with editable fields.
- [ ] User can add, edit, and remove blocks.
- [ ] Validation prevents save until all required fields are valid.
- [ ] Overlapping same-day blocks show a warning or block save.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

#### US-005: Persist schedule (insert with consolidation)

**Description:** As a signed-in student, I want my confirmed schedule saved so I can view it later.

**Acceptance Criteria:**

- [ ] Blocks consolidated by `nombre` + `docente` + `tipo` into `materias`.
- [ ] Each block's time slot creates a `horarios` row.
- [ ] `user_id` set from `auth.uid()` server-side.
- [ ] Redirect to weekly calendar on success.

#### US-006: Replace schedule on re-import

**Description:** As a student, I want a new import to replace my old schedule so I always see my current timetable.

**Acceptance Criteria:**

- [ ] Confirmed save deletes all existing `materias` for the user.
- [ ] New dataset inserted atomically.
- [ ] No orphan `horarios` remain.
- [ ] Calendar reflects only the new schedule.

#### US-007: Display weekly calendar

**Description:** As a student, I want to see my weekly timetable so I know when each class occurs.

**Acceptance Criteria:**

- [ ] Calendar grid shows days Lunes–Sábado and time rows.
- [ ] Each block displays `nombre` and `docente`.
- [ ] Multi-hour blocks span correct row height.
- [ ] Tutoring blocks visually distinct from regular classes.
- [ ] Empty state with upload CTA when no schedule exists.
- [ ] Typecheck and lint pass.
- [ ] Verify in browser.

### Non-Goals

- Flashcards (Phase 3).
- Storing or displaying the original schedule document.
- Manual per-block editing after initial save.
- Schedule merge or version history.
- Calendar export or notifications.

### Success Metrics

- Student completes upload → review → calendar in under 10 minutes (workshop demo).
- Full reference schedule (group 3D sample) extracts ≥ 80% of blocks correctly on first pass; remainder fixable in review.
- Zero cross-user schedule data leaks (RLS verified manually or via test).
- All quality gates pass (`typecheck`, `lint`, `test`, `build`).

### Resolved Questions

| Question | Decision |
|----------|----------|
| Review before save? | Yes — required |
| Upload formats | Images (JPEG/PNG/WebP) + PDF |
| Which blocks to persist? | All academic blocks including tutoring |
| Teacher names? | Required, extracted, persisted, displayed |
| Re-import behavior | Full replacement of schedule dataset |
| Spec deliverable | Single self-contained spec (this file) |

---

## Implementation Plan and Task Breakdown

Tasks are ordered by dependency. Each task should leave the system in a working or safely incremental state.

### Phase 2A: Foundation

#### Task 1: Supabase migration — `materias`, `horarios`, and RLS

**Description:** Create the database schema and security policies for schedule data.

**Acceptance criteria:**

- [ ] Tables match the Data Model section.
- [ ] RLS enabled with ownership policies.
- [ ] Migration version-controlled under `supabase/migrations/`.

**Verification:**

- [ ] Migration applies without errors.
- [ ] Manual test: authenticated user can CRUD own rows; cannot read another user's rows.

**Dependencies:** Phase 1 complete

**Estimated scope:** Medium (3–5 files)

---

#### Task 2: Schedule extraction schema and AI adapter

**Description:** Define `scheduleExtractionSchema` and implement vision extraction in `packages/ai`.

**Acceptance criteria:**

- [ ] Zod schemas exported from `packages/ai`.
- [ ] `analyzeImage` implemented for schedule extraction.
- [ ] PDF-to-image path implemented or documented fallback error.
- [ ] Unit tests cover happy path, merged cells, and malformed response.

**Verification:**

- [ ] `npm test -w packages/ai` passes.

**Dependencies:** None (can parallelize with Task 1)

**Estimated scope:** Medium (3–5 files)

---

### Checkpoint: Foundation

- [ ] Migration applied; RLS verified.
- [ ] Extraction schema and adapter tested.
- [ ] Build succeeds.

---

### Phase 2B: Server actions

#### Task 3: Server-side extraction action

**Description:** Wire upload → server action → AI → return structured blocks to client.

**Acceptance criteria:**

- [ ] File validated (type, size) server-side.
- [ ] Extraction runs server-only.
- [ ] Errors return user-friendly messages.

**Verification:**

- [ ] Manual: upload sample schedule returns blocks (or clear error).

**Dependencies:** Task 2

**Estimated scope:** Medium (3–5 files)

---

#### Task 4: Server-side save action (consolidate + replace)

**Description:** Implement atomic replace: delete existing `materias`, insert consolidated `materias` + `horarios`.

**Acceptance criteria:**

- [ ] Consolidation logic matches spec.
- [ ] `user_id` from `auth.uid()` only.
- [ ] Transactional or equivalent atomic behavior.

**Verification:**

- [ ] Unit tests for consolidation logic.
- [ ] Manual: save → reload → data persists; re-import replaces all.

**Dependencies:** Task 1

**Estimated scope:** Medium (3–5 files)

---

### Phase 2C: UI

#### Task 5: Upload and review components

**Description:** Build schedule upload UI and block review form.

**Acceptance criteria:**

- [ ] Upload page accepts image and PDF.
- [ ] Review page lists editable blocks with add/remove.
- [ ] Loading and error states handled.

**Verification:**

- [ ] Verify in browser: upload → review flow.

**Dependencies:** Task 3

**Estimated scope:** Medium (3–5 files)

---

#### Task 6: Weekly calendar component

**Description:** Render persisted schedule as a weekly grid.

**Acceptance criteria:**

- [ ] Grid shows all blocks with `nombre` and `docente`.
- [ ] Multi-hour blocks span correctly.
- [ ] Tutoring blocks styled distinctly.
- [ ] Empty state and import CTA.

**Verification:**

- [ ] Verify in browser with sample data.

**Dependencies:** Task 4, Task 5

**Estimated scope:** Medium (3–5 files)

---

#### Task 7: Navigation integration

**Description:** Connect schedule routes to Phase 1 auth shell; add nav links from credential/calendar.

**Acceptance criteria:**

- [ ] Protected routes enforce auth.
- [ ] Signed-in user can reach upload, review, and calendar.
- [ ] Post-save redirect to calendar.

**Verification:**

- [ ] Manual end-to-end flow.
- [ ] `npm run build` succeeds.

**Dependencies:** Task 5, Task 6

**Estimated scope:** Small (1–2 files)

---

### Checkpoint: Complete

- [ ] End-to-end flow: upload → review → save → calendar works.
- [ ] Re-import replaces existing schedule.
- [ ] RLS prevents cross-user access.
- [ ] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` all pass.
- [ ] Ready for workshop demo and code review.

---

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| AI misreads merged cells or sparse grids | High | Review step; manual add/edit; prompt tuning for multi-hour blocks |
| PDF rendering unavailable or flaky | Medium | Clear error with screenshot fallback; test one PDF library early |
| AI returns invalid JSON | High | Zod validation + retry UX |
| RLS misconfiguration leaks data | High | Ownership policies; manual cross-user test |
| Replacement save fails mid-transaction | High | Atomic server action; no partial commits |
| Workshop time overrun | Medium | Vertical slice order; defer mobile polish and optional `aula` |
| Overlapping blocks from extraction | Medium | Validation warning in review UI |

---

## Open Questions

None — all Phase 2 product decisions were resolved during the grilling session:

- Review before save: yes
- Upload formats: images + PDF
- Block scope: all academic blocks including tutoring
- Teacher names: required and persisted
- Re-import: full schedule replacement
- Deliverable: single self-contained spec

Future phases may introduce new questions (e.g. linking flashcards to `materias`); those belong in Phase 3 specs.
