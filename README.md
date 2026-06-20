# Student AI Copilot Workshop

## Overview

A web application designed to act as a personal academic assistant. This project transforms the chaos of physical schedules and student IDs into structured data and active study tools using Artificial Intelligence and relational data modeling.

The primary goal of this repository is to serve as the foundation for a hands-on workshop, demonstrating how to accelerate software development by integrating AI for multimodal data extraction and efficient persistence.

---

## Project Structure

This monorepo is designed to optimize AI-assisted code generation:

- **`apps/web`**: Next.js App Router application (UI, routes, app-specific components).
- **`packages/ai`**: Provider-agnostic AI adapter (Gemini default via `@google/genai`).
- **`packages/supabase`**: Supabase client factories (browser + server).
- **`packages/config`**: Shared TypeScript base configuration.
- **`specs/`**: Canonical source of truth for domain requirements, data models, and feature behavior.
- **`tasks/`**: PRDs and planning artifacts.

See [specs/00-INITIAL-SETUP/SPEC.md](specs/00-INITIAL-SETUP/SPEC.md) for the full setup scaffold contract.

---

## Prerequisites

- Node.js `>=24.13.1` (see `.nvmrc`)
- npm (bundled with Node 24)

```bash
node --version   # Must be >= 24.13.1
npm install      # From repo root
npm run dev      # Starts apps/web at http://localhost:3000
```

---

## Workshop Phases (Roadmap)

### Phase 1: Digital Identity and Authentication (1 Hour)

**Goal:** Configure user session and digitize the physical student ID.

- **Auth:** Login/registration using Supabase Auth.
- **Credential Scan:**
  - Upload image of physical student ID.
  - Use AI (Vision) to extract `nombre`, `universidad`, and `carrera`.
  - Insert data into the `estudiantes` table.
  - Render the Virtual Credential in the UI.

### Phase 2: Smart Schedule (1.5 Hours)

**Goal:** Avoid manual data entry by reading complex schedules with AI.

- **Document Upload:** Interface to upload a screenshot or PDF of the class schedule.
- **AI Processing:** Call the language model to analyze the image and structure information into strict JSON.
- **Relational Persistence:** Automatically insert extracted data into `materias` and `horarios` tables in Supabase.
- **Visualization:** Render the student's weekly calendar.

### Phase 3: On-Demand Flashcards (Bonus - 30 Minutes)

**Goal:** Generate active study tools based on registered courses.

- **Course Selection:** User picks a class from their schedule.
- **AI Generation:** Direct prompt to the model to create 5 dynamic review cards for the selected course.
- **Interaction:** Render flashcards with flip animations (no persistence initially).

---

## Tech Stack

| Layer | Choice |
| ----- | ------ |
| Framework | Next.js 16 (App Router) + React 19 |
| Styling & UI | Tailwind CSS v4 + shadcn/ui |
| Database & Auth | Supabase (PostgreSQL) |
| AI | Gemini via `packages/ai` adapter (`@google/genai`) |
| Validation | Zod |
| Testing | Vitest |
| Lint / Format | Biome |

---

## Development Commands

```bash
npm install           # Install all workspace dependencies
npm run dev           # Start development server
npm run build         # Production build
npm run lint          # Biome check
npm run typecheck     # TypeScript strict check
npm test              # Run Vitest
```

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in values (never commit secrets):

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
```
