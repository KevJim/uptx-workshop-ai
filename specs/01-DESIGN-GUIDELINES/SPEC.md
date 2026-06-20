# Spec: Design Guidelines (UPTx Brand Palette)

## Objective

Define the **official color system** for the Student AI Copilot Workshop app. All UI work must use these semantic tokens (via Tailwind utilities and shadcn/ui components) so the product reflects UPTx institutional branding consistently across light and dark modes.

**Implementation source:** [`apps/web/app/globals.css`](../../apps/web/app/globals.css)

## Brand Colors

| Role | Name | Hex | Token | Usage |
|------|------|-----|-------|-------|
| Primary | UPTx Red | `#9F2410` | `primary` | Primary actions, focus rings, key CTAs |
| Secondary | UPTx Gold | `#C59B5F` | `secondary` | Secondary actions, highlights, accents |
| Neutral | Institutional Gray | `#808285` | `muted-foreground` | Secondary text, captions, metadata |
| Surface | White | `#FFFFFF` | `background`, `card` | Page and card backgrounds (light mode) |
| Text | Near Black | `#18181B` | `foreground` | Primary body text (light mode) |

`destructive` uses a standard error red (`#EF4444` range) — intentionally **distinct** from brand primary so errors are not confused with branded actions.

## Semantic Tokens

Tokens follow the [shadcn/ui CSS variable convention](https://ui.shadcn.com/docs/theming) mapped to Tailwind v4 via `@theme inline`.

| Token | Light intent | Dark intent |
|-------|--------------|-------------|
| `background` / `foreground` | Page surface and main text | Inverted surface and text |
| `card` / `card-foreground` | Elevated panels | Same role, dark surface |
| `popover` / `popover-foreground` | Dropdowns, tooltips, dialogs | Same role, dark surface |
| `primary` / `primary-foreground` | Brand red fills; white label text | Slightly brighter red for contrast |
| `secondary` / `secondary-foreground` | Brand gold fills; white label text | Darker gold for contrast |
| `muted` / `muted-foreground` | Subtle section backgrounds; gray secondary text | Dark muted surfaces; lighter gray text |
| `accent` / `accent-foreground` | Light gold hover/highlight; red label | Dark accent surface; light text |
| `destructive` / `destructive-foreground` | Error states | Dark-mode error fills |
| `border` / `input` | Dividers and form field borders | Dark borders |
| `ring` | Focus outline (brand red) | Brighter brand red |

### Border radius

- Base: `--radius: 0.5rem` (`rounded-lg` in shadcn scale)
- Derived: `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl` via `@theme inline`

## Usage Rules

### Always

- Use Tailwind semantic utilities: `bg-primary`, `text-muted-foreground`, `border-border`, etc.
- Use shadcn/ui component variants (`Button` default → `primary`, outline → `border` + `background`).
- Prefer tokens over raw hex in components.

### Never

- Hard-code `#9F2410`, `#C59B5F`, or `#808285` in feature components unless documenting the brand reference in this spec.
- Use `primary` for validation errors — use `destructive` instead.
- Add one-off colors without updating this spec and `globals.css`.

### Ask first

- New semantic tokens (e.g. `success`, `warning`, chart palettes).
- Changes to brand hex values or dark-mode contrast adjustments.

## Dark Mode

Dark palette is defined on the `.dark` class (same pattern as shadcn/ui).

To enable dark mode on a page or subtree, add `class="dark"` to `<html>` or a wrapper element. A theme toggle component is **out of scope** until a feature spec requires it.

## Tailwind v4 Integration

This project uses Tailwind CSS v4 with CSS-native configuration:

1. **`:root` / `.dark`** — store HSL values wrapped in `hsl()` (required for `@theme inline` reactivity).
2. **`@theme inline`** — maps `--color-*` tokens to CSS variables so utilities and dark mode overrides work correctly.
3. **`@layer base`** — applies `bg-background`, `text-foreground`, and default border color globally.

Do not move tokens back to `tailwind.config.ts`; v4 theme lives in CSS.

## Acceptance Criteria

- [x] `globals.css` defines light and dark UPTx palettes.
- [x] All shadcn semantic tokens used by existing components (`Button`, cards on the health-check page) resolve to brand colors.
- [ ] New UI components use semantic tokens only (enforced by review, not CI).

## Boundaries

- Typography, spacing scale, and illustration style are **not** defined here — add a follow-up spec if needed.
- Logo assets and marketing copy are out of scope.
