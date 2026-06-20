# Spec: Initial Application Setup

## Objective

Establish a predictable, low-drift **monorepo foundation** for the Student AI Copilot Workshop application. This spec defines the repository structure, toolchain, dependency policy, and development conventions required before any product feature (auth, credential scan, schedule import, flashcards) is implemented.

**Who benefits:** workshop participants, maintainers, and AI agents that need a stable, explicit baseline to scaffold and extend the project without inventing structure or drifting across sessions.

**What success looks like:** a developer on macOS or Windows can clone the repo, install dependencies, run dev/lint/test/typecheck/build commands, and see a minimal Next.js app with Tailwind, shadcn/ui primitives, Supabase client wiring stubs, and an AI provider adapter skeleton — with zero product features beyond a health-check page.

## Scope

### In scope

- `npm` workspaces monorepo layout
- Node.js 24+ runtime policy and `.nvmrc` / `engines` enforcement
- Next.js (App Router) + React + TypeScript application scaffold in `apps/web`
- Shared packages only where they reduce AI drift (`packages/config`, `packages/ai`, `packages/supabase`)
- Tailwind CSS v4 + shadcn/ui baseline
- Biome for linting and formatting (replacing ESLint + Prettier)
- Vitest for unit/integration tests
- Zod for runtime validation at boundaries
- Supabase client library setup (no schema, migrations, RLS, or auth flows yet)
- AI-agnostic provider adapter with Gemini as the default initial implementation
- Pinned dependency versions and vulnerability review policy
- Cross-platform (macOS + Windows) local development requirements
- Environment variable conventions (`.env.example`, no secrets in repo)

### Out of scope

- Workshop Phase 1–3 features (auth flows, credential scan, schedule import, flashcards)
- Database schema, Supabase migrations, RLS policies
- CI/CD pipelines (GitHub Actions, Vercel deploy hooks)
- E2E testing (Playwright/Cypress)
- Production deployment configuration
- `pnpm`, `yarn`, or Turborepo
- ESLint and Prettier (superseded by Biome)

## Spec Convention Note

This repository adopts a **nested folder convention** for structured specs:

```
specs/<NN>-<TOPIC>/SPEC.md
```

`00-INITIAL-SETUP/SPEC.md` is the first spec using this pattern. Flat files (e.g. `specs/00-overview.md`, `specs/database.md`) remain valid for simpler domain specs. See [specs/README.md](../README.md).

## Assumptions

1. The primary application is a **web app** (not native mobile).
2. **npm workspaces** is the package manager and monorepo orchestrator (no Turborepo at this stage).
3. **Biome** replaces ESLint + Prettier to reduce configuration surface and AI drift.
4. **Gemini** (`@google/genai`) is the default AI provider, but all AI calls go through an adapter interface so other providers can be swapped without touching feature code.
5. **Supabase** is the planned database and auth provider; this setup phase only installs client libraries and env stubs — no auth flows or schema.
6. **Vitest** is used for tests; Next.js continues to use its own build pipeline (not Vite as the app bundler). "Vite/Vitest" in the stack means Vitest leverages Vite internally for fast test execution.
7. Target browsers are **modern evergreen** (Chrome, Firefox, Safari, Edge — last two major versions). No IE11.
8. Local development targets **macOS and Windows** as first-class environments.
9. All project-facing documentation is written in **English** per [AGENTS.md](../../AGENTS.md).

→ Correct any assumption before implementation if it does not match intent.

## Tech Stack

| Layer           | Choice                                                      | Notes                                                                        |
| --------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Runtime         | Node.js `>=24.13.1`                                         | Active LTS (Krypton). Minimum `24.13.1` per workshop decision; prefer latest 24.x patch locally. |
| Package manager | npm (workspaces)                                            | Root `package.json` with `"workspaces"` field.                               |
| Framework       | Next.js `16.2.9`                                            | App Router.                                                                  |
| UI library      | React `19.2.7`                                              | Matches Next.js 16 peer requirements.                                        |
| Language        | TypeScript `6.0.3`                                          | Strict mode enabled.                                                         |
| Styling         | Tailwind CSS `4.3.1`                                        | CSS-native `@theme` tokens (v4 model).                                       |
| Components      | shadcn/ui                                                   | Generated components, not a single npm package. Pin underlying deps.         |
| Validation      | Zod `4.4.3`                                                 | Runtime validation at API and form boundaries.                               |
| Database client | `@supabase/supabase-js` `2.108.2`, `@supabase/ssr` `0.12.0` | Client setup only in this phase.                                             |
| AI (default)    | `@google/genai` `2.9.0`                                     | Behind adapter interface in `packages/ai`.                                   |
| Testing         | Vitest `4.1.9` + `@vitest/coverage-v8` `4.1.9`              | Unit and integration tests.                                                  |
| Lint / format   | `@biomejs/biome` `2.5.0`                                    | Single tool for lint + format.                                               |

### Version Pinning Policy

- All dependencies in every `package.json` MUST use **exact versions** (e.g. `"16.2.9"`), never caret (`^`) or tilde (`~`) ranges.
- `package-lock.json` MUST be committed and kept in sync with `package.json`.
- Before scaffolding, verify the latest compatible stable versions via `npm view <package> version` and update the pinned values in this spec's [Target Dependency Versions](#target-dependency-versions) table.
- After pinning, run `npm audit` and resolve or document any high/critical advisories before merging the scaffold PR.

### Target Dependency Versions

Reference versions as of spec authoring (June 2026). Update during implementation if newer stable patches exist.

| Package                 | Pinned version |
| ----------------------- | -------------- |
| `next`                  | `16.2.9`       |
| `react`                 | `19.2.7`       |
| `react-dom`             | `19.2.7`       |
| `typescript`            | `6.0.3`        |
| `zod`                   | `4.4.3`        |
| `vitest`                | `4.1.9`        |
| `@vitest/coverage-v8`   | `4.1.9`        |
| `tailwindcss`           | `4.3.1`        |
| `@tailwindcss/postcss`  | `4.3.1`        |
| `@supabase/supabase-js` | `2.108.2`      |
| `@supabase/ssr`         | `0.12.0`       |
| `@google/genai`         | `2.9.0`        |
| `@biomejs/biome`        | `2.5.0`        |
| `@types/node`           | `26.0.0`       |
| `@types/react`          | `19.2.17`      |
| `@types/react-dom`      | `19.2.3`       |
| `@testing-library/react`| `16.3.2`       |
| `jsdom`                 | `29.1.1`       |
| `class-variance-authority` | `0.7.1`     |
| `clsx`                  | `2.1.1`        |
| `tailwind-merge`        | `3.6.0`        |
| `lucide-react`          | `1.21.0`       |
| `@radix-ui/react-slot`  | `1.3.0`        |

shadcn/ui underlying utilities (pin after `npx shadcn@latest init`):

| Package                    | Expected                              |
| -------------------------- | ------------------------------------- |
| `class-variance-authority` | Pin exact version at init time        |
| `clsx`                     | Pin exact version at init time        |
| `tailwind-merge`           | Pin exact version at init time        |
| `lucide-react`             | Pin exact version at init time        |
| `@radix-ui/*`              | Pin exact version per component added |

### Vulnerability Review Requirements

Before the scaffold PR is merged:

1. **Node.js:** enforce `>=24.13.1` via `.nvmrc`, `engines` in root `package.json`, and document in README. Prefer the latest Node 24.x patch available locally for security fixes.
2. **npm audit:** run `npm audit --audit-level=high` at the repo root after `npm install`. Zero high/critical unresolved advisories in direct dependencies.
3. **Transitive advisories:** if `npm audit` reports issues in transitive deps with no fix available, document them in the scaffold PR description with mitigation notes.
4. **Re-check on upgrade:** any dependency version change requires re-running `npm audit` before merge.

## Commands

All commands are **targets** for the future root and workspace `package.json` files. They do not exist until the scaffold is implemented.

```bash
# Prerequisites
node --version          # Must be >= 24.13.1
npm --version           # Bundled with Node 24

# Install (from repo root)
npm install

# Development
npm run dev             # Starts apps/web on http://localhost:3000

# Quality
npm run lint            # biome check .
npm run lint:fix        # biome check --write .
npm run format          # biome format --write .
npm run typecheck       # tsc --noEmit (root + workspaces)
npm test                # vitest run
npm run test:watch      # vitest
npm run test:coverage   # vitest run --coverage

# Build
npm run build           # next build in apps/web

# Workspace-specific (examples)
npm run dev -w apps/web
npm test -w packages/ai
```

## Project Structure

```
/
├── apps/
│   └── web/                    # Next.js App Router application
│       ├── app/                # Routes, layouts, pages
│       ├── components/         # App-specific components
│       │   └── ui/             # shadcn/ui generated components
│       ├── lib/                # App utilities (thin — delegate to packages)
│       ├── public/
│       ├── next.config.ts
│       ├── postcss.config.mjs
│       ├── tailwind.config.ts  # Only if Tailwind v4 needs explicit config
│       ├── tsconfig.json
│       ├── vitest.config.ts
│       └── package.json
├── packages/
│   ├── config/                 # Shared TS configs, Biome config re-exports
│   │   ├── tsconfig.base.json
│   │   └── package.json
│   ├── ai/                     # AI provider adapter (Gemini default)
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── types.ts        # Provider-agnostic interfaces
│   │   │   └── providers/
│   │   │       └── gemini.ts
│   │   ├── vitest.config.ts
│   │   └── package.json
│   └── supabase/               # Supabase client factory (browser + server)
│       ├── src/
│       │   ├── index.ts
│       │   ├── client.ts       # Browser client
│       │   └── server.ts       # Server client (cookies)
│       └── package.json
├── specs/                      # Canonical specs (this file)
├── tasks/                      # PRDs (planning artifacts)
├── .agents/                    # Agent skills (process, not product)
├── biome.json                  # Root Biome config
├── .nvmrc                      # 24.13.1
├── package.json                # Root workspace manifest
├── package-lock.json           # Committed lockfile
├── tsconfig.json               # Root TS project references
├── .env.example                # Documented env vars (no secrets)
├── .gitignore
├── AGENTS.md
└── README.md
```

### Monorepo Rules

- **One primary app:** `apps/web` is the only application workspace in this phase.
- **Shared packages are minimal:** add a `packages/*` workspace only when code is reused or needs isolation for testing. Do not pre-create packages for hypothetical future use.
- **Import boundaries:** `apps/web` imports from `packages/*`. Packages do not import from `apps/*`. Packages may depend on each other only if explicitly justified.
- **No Turborepo:** npm workspace scripts at the root orchestrate tasks. Add Turborepo only after a demonstrated need (ask first).

### AI Provider Architecture

```
apps/web  →  packages/ai  →  providers/gemini.ts  →  @google/genai
                ↑
           types.ts (AIProvider interface)
```

- `packages/ai` exports a provider-agnostic interface (`AIProvider`) with methods for text completion and vision analysis.
- `providers/gemini.ts` implements `AIProvider` using `@google/genai`.
- Feature code (future phases) imports from `packages/ai`, never directly from `@google/genai`.
- Adding OpenAI or Anthropic later means adding `providers/openai.ts` or `providers/anthropic.ts` without changing the interface.

### Environment Variables

Document in `.env.example` (no real values):

```bash
# Supabase (required for client setup; no schema in this phase)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=

# AI (required for adapter; no feature calls in this phase)
GEMINI_API_KEY=
```

- `.env.local` is gitignored.
- Never commit secrets or credentials.

## Code Style

### Biome Configuration

Single `biome.json` at the repo root. All workspaces inherit it.

```json
{
  "$schema": "https://biomejs.dev/schemas/2.5.0/schema.json",
  "formatter": {
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  },
  "javascript": {
    "quoteStyle": "double",
    "semicolons": "always"
  },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true
    }
  }
}
```

### Naming Conventions

| Context               | Convention         | Example           |
| --------------------- | ------------------ | ----------------- |
| Files (components)    | PascalCase         | `Button.tsx`      |
| Files (utilities)     | kebab-case         | `format-date.ts`  |
| React components      | PascalCase         | `StudentCard`     |
| Functions / variables | camelCase          | `getStudentById`  |
| Constants             | UPPER_SNAKE_CASE   | `MAX_UPLOAD_SIZE` |
| Types / interfaces    | PascalCase         | `AIProvider`      |
| DB tables (future)    | snake_case Spanish | `estudiantes`     |
| Env vars              | UPPER_SNAKE_CASE   | `GEMINI_API_KEY`  |

### TypeScript

- `strict: true` in all `tsconfig.json` files.
- Prefer `type` over `interface` unless extending is needed.
- No `any` — use `unknown` and narrow with Zod or type guards.
- Use path aliases defined in `packages/config/tsconfig.base.json`.

### Example: AI Provider Interface

```typescript
// packages/ai/src/types.ts
import { z } from "zod";

export const textCompletionInputSchema = z.object({
  prompt: z.string().min(1),
  maxTokens: z.number().int().positive().optional(),
});

export type TextCompletionInput = z.infer<typeof textCompletionInputSchema>;

export interface AIProvider {
  readonly name: string;
  completeText(input: TextCompletionInput): Promise<string>;
  analyzeImage(input: { imageBase64: string; prompt: string }): Promise<string>;
}
```

### Example: Zod at Boundaries

```typescript
// packages/ai/src/providers/gemini.ts
import { GoogleGenAI } from "@google/genai";
import { textCompletionInputSchema, type AIProvider } from "../types";

export function createGeminiProvider(apiKey: string): AIProvider {
  const client = new GoogleGenAI({ apiKey });

  return {
    name: "gemini",
    async completeText(input) {
      const parsed = textCompletionInputSchema.parse(input);
      const response = await client.models.generateContent({
        model: "gemini-2.5-flash",
        contents: parsed.prompt,
      });
      return response.text ?? "";
    },
    async analyzeImage(input) {
      // Vision implementation — details in future integration spec
      throw new Error("Not implemented in setup phase");
    },
  };
}
```

## Testing Strategy

| Level       | Tool   | Location                      | Scope                                             |
| ----------- | ------ | ----------------------------- | ------------------------------------------------- |
| Unit        | Vitest | `packages/*/src/**/*.test.ts` | Pure functions, adapters, Zod schemas             |
| Integration | Vitest | `apps/web/**/*.test.ts`       | Component rendering with `@testing-library/react` |
| E2E         | —      | Out of scope                  | Deferred to a future spec                         |

### Conventions

- Test files live next to source: `foo.ts` → `foo.test.ts`.
- Use `@testing-library/react` for component tests; `jsdom` environment in Vitest config.
- Coverage target for setup phase: **≥ 80%** on `packages/ai` and `packages/supabase` (adapter/factory code).
- No coverage requirement on `apps/web` in this phase (minimal scaffold page only).
- Run `npm test` before every commit.

### Vitest Config Pattern

```typescript
// packages/ai/vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
```

## Cross-Platform Requirements

### macOS

- Tested on macOS 14+ (Apple Silicon and Intel).
- Use Terminal, iTerm, or VS Code integrated terminal.
- `nvm` or `fnm` recommended for Node version management.

### Windows

- Tested on Windows 10/11.
- Use PowerShell or Windows Terminal.
- `nvm-windows` or `fnm` recommended for Node version management.
- All scripts in `package.json` MUST use cross-platform commands (no bash-only syntax in npm scripts).
- Line endings: `.gitattributes` with `* text=auto` to prevent CRLF/LF drift.

### Shared

- Node `>=24.13.1` enforced via `.nvmrc` and `engines` field.
- `npm install` from repo root must succeed on both platforms without platform-specific postinstall failures.
- File paths in code use forward slashes or `path.join` / `import.meta.url` — never hardcode backslashes.

## Boundaries

### Always

- Read relevant `specs/` before implementing or changing behavior.
- Pin exact dependency versions in all `package.json` files.
- Run `npm run lint`, `npm run typecheck`, and `npm test` before committing.
- Keep setup changes small and reviewable.
- Update this spec when setup conventions change.
- Use English for all project-facing documentation.
- Validate external input with Zod at API and form boundaries.
- Route all AI calls through `packages/ai` adapter.

### Ask first

- Adding new top-level directories or workspace packages.
- Adding new dependencies not listed in this spec.
- Changing Node.js major version or package manager.
- Introducing Turborepo, pnpm, or yarn.
- Database schema, Supabase migrations, or RLS policies.
- CI/CD pipeline setup.
- Changing the spec folder convention.

### Never

- Commit secrets, API keys, or `.env.local`.
- Use caret (`^`) or tilde (`~`) version ranges in `package.json`.
- Import `@google/genai` directly from feature code (use `packages/ai`).
- Implement workshop Phase 1–3 features during setup.
- Invent files or architecture as if they already exist.
- Leave docs stale after changing intended behavior.

## Success Criteria

Setup is complete when all of the following are true:

- [ ] Repo root has `package.json` with npm workspaces pointing to `apps/web` and `packages/*`.
- [ ] `npm install` succeeds on macOS and Windows without errors.
- [ ] `npm run dev` starts `apps/web` and serves a health-check page at `http://localhost:3000`.
- [ ] `npm run build` completes without errors.
- [ ] `npm run lint` passes (Biome, zero warnings/errors).
- [ ] `npm run typecheck` passes (strict TypeScript, zero errors).
- [ ] `npm test` passes with ≥ 80% coverage on `packages/ai` and `packages/supabase`.
- [ ] All dependency versions are pinned (no `^` or `~` in any `package.json`).
- [ ] `npm audit --audit-level=high` reports zero unresolved high/critical advisories.
- [ ] Node version is `>=24.13.1` (verified via `.nvmrc` and `engines`).
- [ ] `.env.example` documents all required env vars; `.env.local` is gitignored.
- [ ] `packages/ai` exports `AIProvider` interface and a Gemini implementation stub.
- [ ] `packages/supabase` exports browser and server client factories.
- [ ] shadcn/ui is initialized with at least one component (e.g. `Button`) in `apps/web/components/ui/`.
- [ ] Tailwind CSS v4 is configured and styles render on the health-check page.
- [ ] `package-lock.json` is committed and in sync with `package.json`.
- [ ] This spec's [Target Dependency Versions](#target-dependency-versions) table matches actual pinned versions.

## Open Questions

| #   | Question                                                                                       | Default if unresolved                                                     |
| --- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | Should `packages/config` also hold shared Biome/TS configs, or keep Biome config only at root? | Biome at root; `packages/config` holds only `tsconfig.base.json`.         |
| 2   | Which shadcn/ui components to pre-install beyond `Button`?                                     | Only `Button` in setup; add others per feature spec.                      |
| 3   | Should the health-check page call the Gemini adapter to verify connectivity?                   | No — adapter stub only; connectivity test belongs in an integration spec. |
| 4   | When to add `specs/00-overview.md` (glossary, phase map)?                                      | Immediately after setup scaffold is merged.                               |

## Related Documents

- [AGENTS.md](../../AGENTS.md) — agent workflow and guardrails
- [README.md](../../README.md) — product vision and workshop phases
- [specs/README.md](../README.md) — spec conventions and precedence
