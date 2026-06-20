# specs/

Canonical source of truth for domain requirements, data models, flows, and feature behavior. AI agents must read relevant specs before implementing or changing behavior.

## Purpose

`specs/` holds **what** the product does and **how** data and flows are structured. [AGENTS.md](../AGENTS.md) holds **how agents work** in this repo. [README.md](../README.md) holds the high-level workshop vision and roadmap.

## Precedence

When documents conflict:

1. `specs/` (this directory)
2. Approved `tasks/prd-<feature>.md` documents (planning only until merged into specs)
3. [README.md](../README.md)
4. Agent skills (process, not product)

## Document Types

| Type | Naming | Contents |
|------|--------|----------|
| Overview | `00-overview.md` | Product scope, glossary, workshop phase mapping |
| Database | `database.md` | Tables, columns, relationships, RLS notes |
| Feature | `<feature>.md` | User flows, acceptance criteria, API/UI boundaries |
| Integration | `integrations/<name>.md` | External services (Supabase, OpenAI, etc.) |

Create files as needed; do not pre-populate empty placeholders beyond this README.

## Spec Template

Each feature or domain spec should include:

```markdown
# <Title>

## Objective
One paragraph: what this delivers and why.

## Scope
- In scope: ...
- Out of scope: ...

## User Flow
Step-by-step behavior.

## Data Model
Tables, fields, and relationships (link to database.md if shared).

## Acceptance Criteria
- [ ] Verifiable criterion 1
- [ ] Verifiable criterion 2

## Boundaries
- Always: ...
- Ask first: ...
- Never: ...

## Assumptions
List open assumptions; resolve before implementation.
```

## Language

All specs must be written in **English** per [AGENTS.md](../AGENTS.md). Domain terms (`estudiantes`, `materias`, `horarios`) may stay in Spanish when they match DB/UI naming; define them in `00-overview.md` once.

## When to Update

- Before implementing a feature that lacks a spec.
- After any change to schema, auth rules, or user-visible behavior.
- When workshop phases add new entities or flows (see README phases 1–3).

## Suggested First Specs (when development starts)

1. `00-overview.md` — glossary and phase-to-feature map
2. `database.md` — `estudiantes`, `materias`, `horarios` schema and RLS
3. `phase-1-digital-identity.md` — auth + credential scan flow
4. `phase-2-smart-schedule.md` — schedule upload, AI extraction, calendar view
5. `phase-3-flashcards.md` — on-demand flashcard generation (no persistence initially)
