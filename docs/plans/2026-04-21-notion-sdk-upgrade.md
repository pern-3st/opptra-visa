# Notion SDK Upgrade Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Silence the `DEP0169 url.parse()` warning emitted on every dev-server startup by upgrading `@notionhq/client` from `2.3.0` to a version that no longer depends on `node-fetch@2`.

**Architecture:** The warning originates inside `node_modules/node-fetch/lib/index.js` (a transitive dep of `@notionhq/client@2.x`). From SDK v3 onward the client uses Node's built-in `fetch` (requires Node ≥ 18) and `node-fetch` is gone. The project's SDK surface is small — two files, a handful of methods — so the upgrade is low-risk if we pick the right major.

**Tech Stack:** `@notionhq/client`, Next.js 15 (App Router), Node 22, TypeScript, Vitest.

---

## Root-Cause Summary

- **Warning:** `DEP0169 url.parse() … Use the WHATWG URL API instead.`
- **Source:** [`node_modules/node-fetch/lib/index.js:9`](node_modules/node-fetch/lib/index.js:9) — `var Url = _interopDefault(require('url'));` and later `Url.parse(input)`.
- **Installed now:** `@notionhq/client@2.3.0` → pulls `node-fetch@2.7.0`.
- **Available fix:** `@notionhq/client@3.0.0` dropped `node-fetch` in favour of built-in `fetch`. Any SDK ≥ 3.0.0 silences the warning.

## Our Use of the SDK (what a migration must preserve)

Only two files import from `@notionhq/client`:

- [`lib/notion.ts`](lib/notion.ts) — the server-only client wrapper.
- [`lib/parse-blocks.ts`](lib/parse-blocks.ts) — type-only imports from `@notionhq/client/build/src/api-endpoints`.
- [`lib/parse-blocks.test.ts`](lib/parse-blocks.test.ts) — type-only imports, same path.

Concrete API surface in use:

| Symbol | Where | Purpose |
|---|---|---|
| `Client` | `lib/notion.ts:3` | Constructor with `{ auth }` |
| `isFullBlock` | `lib/notion.ts:3` | Narrow partial → full block |
| `isFullPage` | `lib/notion.ts:3` | Narrow partial → full page |
| `client.blocks.children.list` | `lib/notion.ts:138` | Block pagination |
| `client.databases.retrieve` | `lib/notion.ts:201` | Read select options from schema |
| `client.databases.query` | `lib/notion.ts:228` | One-row lookup by citizenship + destination |
| `BlockObjectResponse` | types | parse-blocks.ts + notion.ts |
| `PageObjectResponse` | types | notion.ts |
| `QueryDatabaseResponse` | types | notion.ts |
| `RichTextItemResponse` | types | notion.ts + parse-blocks.ts |

## Option Analysis

Two reasonable upgrade targets. Recommendation is **Option A** — it kills the warning with zero logic changes.

### Option A — Upgrade to `@notionhq/client@^4` (RECOMMENDED for this PR)

- **Warning fixed?** Yes — v3 removed `node-fetch`, v4 inherits that.
- **Breaking changes affecting us:**
  - Minimum Node bumps to 18 (we run on 22 — no impact).
  - Constructor still `new Client({ auth })`.
  - `databases.query` / `databases.retrieve` / `blocks.children.list` signatures unchanged.
  - `isFullBlock` / `isFullPage` still exported from root.
  - Type import path `@notionhq/client/build/src/api-endpoints` still works (internal path, not officially stable but unchanged across 3.x and 4.x).
- **Verdict:** One-line dep bump + `npm install` + regenerate lockfile + run the existing Vitest suite. Should be a ~5-minute change.

### Option B — Upgrade to `@notionhq/client@^5`

- **Warning fixed?** Yes.
- **Breaking changes that touch our code:**
  1. **Notion-Version pinning.** v5 is tailored for API version `2025-09-03`. The constructor needs `notionVersion: "2025-09-03"`.
  2. **`databases.query` removed.** Split into two calls:
     - `databases.retrieve({ database_id })` now returns `{ data_sources: [{ id, name }] }` (no `properties`).
     - `dataSources.query({ data_source_id, filter, page_size })` replaces the old query.
  3. **Schema moved.** To read Citizenship / Destination options we now call `dataSources.retrieve({ data_source_id })` and read `properties` off the data source, not the database.
  4. **`QueryDatabaseResponse` type is gone** — replaced by `QueryDataSourceResponse`.
  5. **Search filter enum** changed `"database"` → `"data_source"` (we don't use search, so moot).
- **Upside:** Future-proof, required once Notion deprecates the legacy `databases.query` endpoint. Enables multi-source databases later.
- **Downside:** Requires threading a cached `dataSourceId` through both public functions in `lib/notion.ts`, an extra round-trip on cold-cache reads, and doubling the number of `unstable_cache` keys.

### Recommended sequencing

1. **This PR** — Option A. Close the warning, no behaviour change, no Notion-API-version drift.
2. **Follow-up PR (separate)** — Option B whenever we have appetite for the data-source refactor, or when Notion announces a sunset date for the legacy `databases.query` endpoint. Tracked as a future task, not part of this plan.

---

## Tasks — Option A (the one we're executing)

### Task 1: Bump the dependency

**Files:**
- Modify: `package.json` (the `@notionhq/client` line)
- Modify: `package-lock.json` (regenerated)

**Step 1: Check the current latest 4.x version**

Run: `npm view @notionhq/client@"<5" version`
Expected: A version string like `4.0.2` (the last 4.x release before the v5 line).

**Step 2: Install it**

Run: `npm install @notionhq/client@^4`
Expected: `package.json` now shows `"@notionhq/client": "^4.x.y"`; `node_modules/node-fetch/` no longer exists; `npm ls node-fetch` prints `(empty)` or lists only dev chains unrelated to Notion.

**Step 3: Verify transitive `node-fetch` is gone**

Run: `npm ls node-fetch 2>&1 | head -20`
Expected: No path traces back to `@notionhq/client`. If any other dep still pulls it, that's unrelated to this plan.

---

### Task 2: Verify the warning is gone

**Files:** none (runtime check).

**Step 1: Boot the dev server**

Run: `npm run dev`
Expected: No `DEP0169` / `url.parse()` warning in the first 30 lines of output.

**Step 2: Hit a page that actually calls Notion**

Navigate to `http://localhost:3000/` (renders [`app/page.tsx`](app/page.tsx), which calls `getDatabaseOptions`).
Expected: Page renders without runtime error; no new deprecation warnings printed.

**Step 3: Hit a detail page**

Navigate to any `/<citizenship>/<destination>` pair that exists in the Notion DB (e.g. `/indian/singapore`). This exercises [`app/[citizenship]/[destination]/page.tsx`](app/[citizenship]/[destination]/page.tsx) → `getVisaRow` → `databases.query` + `blocks.children.list`.
Expected: Page renders; terminal stays clean.

**If the warning persists** — it's not from Notion; run `node --trace-deprecation node_modules/next/dist/bin/next dev` and follow the stack to the real culprit (likely `next` itself or another dep).

---

### Task 3: Run the existing test suite

**Files:** none.

**Step 1: Typecheck**

Run: `npm run typecheck`
Expected: `tsc --noEmit` passes with no errors. If the internal type path `@notionhq/client/build/src/api-endpoints` moved in 4.x we'll see it here — fix is in Task 4.

**Step 2: Unit tests**

Run: `npm test`
Expected: All Vitest tests in [`lib/parse-blocks.test.ts`](lib/parse-blocks.test.ts) pass (6 tests).

**Step 3: Lint**

Run: `npm run lint`
Expected: No new errors introduced.

---

### Task 4: Fix type-import path if (and only if) Task 3 failed

**Context:** `@notionhq/client/build/src/api-endpoints` is not part of the SDK's public `exports` map. It has worked historically because the package had no `exports` field. If v4 adds one, our imports break.

**Only run this task if `npm run typecheck` failed with "Cannot find module '@notionhq/client/build/src/api-endpoints'" or similar.**

**Files:**
- Modify: [`lib/notion.ts:4-9`](lib/notion.ts:4)
- Modify: [`lib/parse-blocks.ts:14-17`](lib/parse-blocks.ts:14)
- Modify: [`lib/parse-blocks.test.ts:2`](lib/parse-blocks.test.ts:2)

**Step 1: Discover the new canonical path**

Run: `node -e "const c = require('@notionhq/client'); console.log(Object.keys(c).filter(k => k.includes('Response')))"`
…or inspect `node_modules/@notionhq/client/package.json` for its `exports` / `types` entries. Candidates (in preference order):
1. Types re-exported from the root: change all three imports to `import type { BlockObjectResponse, … } from '@notionhq/client'`.
2. A documented `/types` subpath: `from '@notionhq/client/types'`.
3. Last resort — keep the deep path (`/build/src/api-endpoints`) and accept the lint warning.

**Step 2: Replace the imports**

In each of the three files, replace the `from '@notionhq/client/build/src/api-endpoints'` line with the working path from Step 1. Type names (`BlockObjectResponse`, `PageObjectResponse`, `QueryDatabaseResponse`, `RichTextItemResponse`) do not change.

**Step 3: Re-run Task 3**

Run: `npm run typecheck && npm test`
Expected: Both pass.

---

### Task 5: Sanity-check cache and revalidation still work

**Files:** none.

**Step 1: Confirm `unstable_cache` still wraps the functions**

Read `lib/notion.ts:198` and `lib/notion.ts:225` — the `unstable_cache(…, key, { revalidate, tags })` wrapping must be intact after any edits from Task 4. No code change expected.

**Step 2: Trigger a revalidation path if one exists**

Grep for `revalidateTag('visa-db')`:

Run: `grep -rn "VISA_CACHE_TAG\|revalidateTag" app lib`
Expected: Any usage still compiles. No behaviour change from this upgrade.

---

### Task 6: Commit

**Files:** `package.json`, `package-lock.json`, plus any type-import edits from Task 4.

**Step 1: Review the diff**

Run: `git diff --stat`
Expected: 2 files (if Task 4 wasn't needed) or 5 files (if it was).

**Step 2: Commit with a scoped message**

Suggested message:

```
chore(deps): upgrade @notionhq/client to v4

Removes the transitive node-fetch@2 dependency and with it the
DEP0169 url.parse() warning emitted on every dev-server boot.

No API surface changes — v4 preserves the v2 Client shape we use
(databases.query, databases.retrieve, blocks.children.list, and
the isFullPage / isFullBlock type guards). Notion API version
2025-09-03 migration (dataSources.*) is deferred to a follow-up.
```

---

## Out of Scope (explicitly deferred)

- **Notion API 2025-09-03 migration.** Dropping `databases.query` for `dataSources.query`, re-shaping `getDatabaseOptions` around `dataSources.retrieve`. Park until we either need multi-source databases or Notion announces a sunset.
- **Node-fetch elsewhere.** If `npm ls node-fetch` still shows other offenders (e.g. Next's own toolchain), they are separate tasks.
- **Switching to a fully typed root import.** Keep the existing deep type path unless v4's `exports` forces the change (Task 4).

## Rollback

One command: `git revert <commit>` and `npm install`. No data or schema migration is involved — this is pure JS dependency juggling.

## References

- Notion SDK v3 release — node-fetch → built-in fetch: [makenotion/notion-sdk-js issues/PRs around v3](https://github.com/makenotion/notion-sdk-js/releases)
- Notion API 2025-09-03 upgrade guide (for the deferred Option B): [developers.notion.com/docs/upgrade-guide-2025-09-03](https://developers.notion.com/docs/upgrade-guide-2025-09-03)
- Node.js DEP0169 (the warning itself): [nodejs.org/api/deprecations.html#DEP0169](https://nodejs.org/api/deprecations.html)
- Current offender: [`node_modules/node-fetch/lib/index.js:9`](node_modules/node-fetch/lib/index.js:9)
