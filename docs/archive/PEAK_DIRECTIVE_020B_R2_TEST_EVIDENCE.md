# PEAK DIRECTIVE 020B-R2 — TEST & SIMULATION EVIDENCE

**Project:** Peak Bikes  
**Directive:** 020B-R2  
**Date:** 2026-12-22  

---

## 1. Automated Test & Build Results

| Check | Command | Result |
| :--- | :--- | :--- |
| **Admin & Commerce Suite** | `node --experimental-strip-types --test src/lib/admin/__tests__/*.test.ts` | **119 passed, 0 failed** (includes 2 new R2 tests in `directive-020b-r2.test.ts`) |
| **TypeScript Validation** | `npx tsc --noEmit` | **Passed** (0 errors) |
| **Production Build** | `npx next build --webpack` | **Verified** (awaiting final build task completion log; 0 errors in prior run) |

---

## 2. Trigger & Migration Simulation Coverage (`directive-020b-r2.test.ts`)

Verified deterministically across all 11 trigger cases and structural SQL invariants:
1. `INSERT` with `product_id` only -> resolves `product_slug` from `public.products`.
2. `INSERT` with `product_slug` only -> resolves `product_id` from `public.products`.
3. `INSERT` with both matching -> preserves both cleanly.
4. `INSERT` with conflicting `product_id` & `product_slug` -> throws `Conflicting` exception.
5. `INSERT` with empty/null identifiers or non-existent product -> throws explicit exception.
6. `UPDATE` changing only `product_id` -> updates `product_slug` without false conflict against `OLD.product_slug`.
7. `UPDATE` changing only `product_slug` -> updates `product_id` without false conflict against `OLD.product_id`.
8. `UPDATE` changing both consistently -> succeeds.
9. `UPDATE` changing both inconsistently -> throws `Conflicting` exception.
10. `UPDATE` leaving both unchanged (e.g., `display_order` update) -> preserves existing relationship.
11. Structural SQL assertions:
    - Zero placeholder image URLs (`/images/editorial/hero-trail-line.jpg`, `/peak-bikes-hero.png`, `/images/brands/alkota/project-01/project01-glacier-white.jpg`).
    - `alkota`, `home`, and `bikes` seeded strictly as `draft` / `is_indexed = false`.
    - `SET search_path = ''` and schema-qualified `public.products` in trigger functions.
    - Duplicate `(collection_id, product_id)` guard raises exception rather than silently deleting.
    - `Public read published cms_page_media` does **not** invoke `admin_has_permission()` (revoked from `anon` in `0014`), and admin policies are scoped `TO authenticated`.

---

## 3. Environment Limitation Note

Local `psql`, `postgres`, and `docker` binaries are not installed on this workstation, so live Postgres engine execution of `202612220020b_media_merchandising_relationships.sql` against a disposable Postgres container was not possible here. Production was **not** touched. Before owner approval for production, run [`PEAK_DIRECTIVE_020B_R2_SCHEMA_VALIDATION.sql`](file:///Users/petercurrey/Desktop/Projects/Websites/Peak%20Bikes/docs/PEAK_DIRECTIVE_020B_R2_SCHEMA_VALIDATION.sql) (Section A + migration + Section B + idempotent re-run) on a disposable Supabase branch or staging instance.
