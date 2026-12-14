# Form Builder Plan

## Phase 1 — One builder

- [x] Move the V1 editor to `/old-playground` and the main editor to `/playground`.
- [x] Reuse the existing `/playground` field editor and generator for both exports.

## Phase 2 — Two export options

- [ ] Plain SvelteKit form with native inputs in `+page.svelte` and a `form()` handler in `form.remote.ts` and `schema.ts`.
- [ ] shadcn-svelte form with Superforms, using `+page.svelte`, `+page.server.ts`, and `schema.ts`.
- [ ] Include install instructions, field errors, and submit feedback in both exports.

## Phase 3 — Validators and cleanup

- [ ] Offer Zod 3, Zod 4, Valibot, and ArkType with consistent validation rules.
- [ ] Update the docs and navigation for `/playground`, and preserve existing saved forms and share links when retiring the old editor.
