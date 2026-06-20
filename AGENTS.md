# AGENTS.md

Global minimum contract for any AI agent working in this repository. This file defines workflow, precedence, and guardrails — not product requirements. Keep it short and stable; put detailed truth in `specs/` as the project grows.

## Project Identity

**Student AI Copilot Workshop** — a web app that turns physical student IDs and class schedules into structured data and active study tools using AI and relational data modeling.

- **Vision and roadmap:** [README.md](./README.md)
- **Planned stack:** Next.js (App Router), React, Tailwind CSS, Supabase (PostgreSQL + Auth), Gemini via `packages/ai` adapter
- **Workshop phases:** (1) auth + digital ID scan, (2) AI schedule import, (3) on-demand flashcards (bonus)

## Repository Reality

Initial setup scaffold is implemented. Read the filesystem before assuming additional features exist.

| Path           | Status                                                                             |
| -------------- | ---------------------------------------------------------------------------------- |
| `apps/web/`    | Next.js App Router application (setup scaffold only)                               |
| `packages/`    | Shared `ai`, `supabase`, and `config` workspaces                                   |
| `specs/`       | Canonical domain and architecture truth (see [specs/README.md](./specs/README.md)) |
| `package.json` | Root npm workspace manifest — see [specs/00-INITIAL-SETUP/SPEC.md](./specs/00-INITIAL-SETUP/SPEC.md) for commands and versions |

When in doubt, read the filesystem before acting.

## Source-of-Truth Order

If documents conflict, follow this precedence:

1. **`specs/`** — feature specs, data models, flows, and boundaries (when they exist)
2. **Approved task / PRD docs** — e.g. `tasks/prd-<feature>.md` (when created and explicitly approved)
3. **[README.md](./README.md)** — product vision, workshop phases, planned stack
4. **[`.agents/skills/`](./.agents/skills/)** — process guidance only; skills are **not** product requirements

## Default Agent Workflow

1. **Read first** — locate the relevant source of truth before writing code or docs.
2. **Propose, then wait** — if context is missing or ambiguous, state assumptions explicitly and wait for confirmation before structural changes (new directories, schemas, dependencies, conventions).
3. **Spec before build** — for non-trivial work (>30 min or touching multiple modules), write or update the relevant `specs/` document before implementation.
4. **Stay AI-friendly** — narrow scope, explicit names, update `specs/` and this file only when conventions change; keep diffs small and traceable.

## Anti-Drift Rules

### Always

- Surface assumptions before acting on them.
- Align changes with the source-of-truth order above.
- Keep changes small and reviewable.
- Update `specs/` when behavior, schema, or architecture changes.

### Ask First

- Repository structure changes (new top-level folders, monorepo layout).
- New dependencies or toolchain choices.
- Database schema, migrations, RLS, or auth policy changes.
- New persistent conventions (naming, testing strategy, folder patterns).

### Never

- Invent architecture or files as if they already exist.
- Treat skill content as product requirements without verifying against `specs/` or README.
- Leave docs stale after changing intended behavior.
- Commit secrets or credentials.

## Language Policy

All project-facing documentation and future specs must be written in **English** to avoid mixed-language drift.

- **Code and technical identifiers:** English (framework conventions apply).
- **Domain terms from the workshop** (e.g. `estudiantes`, `materias`, `horarios`): keep as-is for DB/UI alignment; define them once in `specs/` and use consistently.
- **Skills** may be in English; their output for this repo should follow this policy.

## Skill Routing

Use local skills for process — do not duplicate their full content here.

| Trigger                                    | Skill                         | Path                                                                                                           |
| ------------------------------------------ | ----------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Ambiguous requirements, design stress-test | `grilling` (via `/grill-me`)  | [`.agents/skills/grilling/SKILL.md`](./.agents/skills/grilling/SKILL.md)                                       |
| Spec-first feature work                    | `spec-driven-development`     | [`.agents/skills/spec-driven-development/SKILL.md`](./.agents/skills/spec-driven-development/SKILL.md)         |
| Task breakdown and execution order         | `planning-and-task-breakdown` | [`.agents/skills/planning-and-task-breakdown/SKILL.md`](./.agents/skills/planning-and-task-breakdown/SKILL.md) |
| Supabase (DB, auth, RLS, migrations)       | `supabase`                    | [`.agents/skills/supabase/SKILL.md`](./.agents/skills/supabase/SKILL.md)                                       |
| React / Next.js performance                | `vercel-react-best-practices` | [`.agents/skills/vercel-react-best-practices/SKILL.md`](./.agents/skills/vercel-react-best-practices/SKILL.md) |
| Distinctive UI direction                   | `frontend-design`             | [`.agents/skills/frontend-design/SKILL.md`](./.agents/skills/frontend-design/SKILL.md)                         |
| PRD generation (optional)                  | `prd`                         | [`.agents/skills/prd/SKILL.md`](./.agents/skills/prd/SKILL.md)                                                 |

**Precedence when skills overlap:** clarify with `grilling` → specify in `specs/` → plan tasks → implement. PRDs in `tasks/` are planning artifacts; `specs/` remains canonical for domain truth.

## Planned Evolution

- **`AGENTS.md`** stays the stable top-level contract (workflow, precedence, guardrails).
- **`specs/`** absorbs detailed architecture, data models, feature behavior, and acceptance criteria as development begins.
- **`.cursor/rules/`** may be added later for file-specific rules; they must not contradict this file or `specs/`.

Update this file only when repo-wide conventions change — not for every feature.
