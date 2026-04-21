# Visa Requirements Webapp — Design

## Context

An internal employee-facing webapp that reads the `Visa Requirements` Notion database (see [2026-04-21-visa-notion-database-design.md](2026-04-21-visa-notion-database-design.md)) and lets employees look up what they need for a business visit visa between any supported citizenship → destination pair.

Audience: Opptra employees. Content: not confidential. Traffic: low, internal only.

Goals:
- Minimal and intuitive — two selections, then results
- Fun and interactive, but professional
- Live with HR's edits (~5 min freshness)
- Feels like a first-class Opptra tool

---

## Stack

- **Framework:** Next.js 15 (App Router) on Vercel
- **Styling:** Tailwind CSS with Opptra design tokens (colors, fonts) pulled from the `anthropic-skills:opptra-branding` skill
- **Animation:** Framer Motion
- **Data:** `@notionhq/client` (official SDK), server-side only
- **State:** React local state + `localStorage` for checklist progress
- **No:** database, auth provider, state management library, separate API service

One Next.js app, one Vercel project, two env vars: `NOTION_TOKEN`, `NOTION_DATABASE_ID`.

---

## Architecture

```
Notion SDK ──→ unstable_cache(fetcher, key, { revalidate: 300, tags: [...] })
                    │
                    ├── validates payload with zod (boundary guard)
                    ├── parses page blocks into typed objects
                    │
                    └──→ Server component props ──→ Client components
                                                    (pills, checklists,
                                                     accordions, copy btn)
```

**Cache:** The `@notionhq/client` SDK does not use the global `fetch`, so Next.js `fetch` revalidation options don't apply to SDK calls. Wrap fetchers with `unstable_cache` using `{ revalidate: 300, tags: ['visa-db'] }`. A server action calling `revalidateTag('visa-db')` powers the optional "Refresh from Notion" button.

**Server / client split:**
- Server: `app/page.tsx` (landing shell), `app/[citizenship]/[destination]/page.tsx` (results), `lib/notion.ts`, `lib/parse-blocks.ts`
- Client: `Pill` (combobox), `Checklist` (localStorage), `LetterAccordion` (copy button)
- `QuickFacts` is server unless it grows interactivity

**Data validation:** Notion API types are permissive unions and any HR edit can reshape the payload. `lib/notion.ts` validates responses with zod at the boundary. Parser failures surface as a typed "malformed entry" UI card rather than a crash.

**Env vars:** `NOTION_TOKEN` and `NOTION_DATABASE_ID` — no `NEXT_PUBLIC_` prefix. Referenced only from `lib/notion.ts`. Never imported into a file with `'use client'`.

**Error paths:** Notion outage, rate limit, or auth failure falls back to the last cached response (stale-while-revalidate) behind a subtle "data may be outdated" banner. A top-level error boundary catches parser failures.

**Access control:** None (unlisted URL). Can add SSO later if needed — design does not depend on its absence.

---

## User journey

### Landing

A single centered sentence that is itself the input:

> I'm a **[ Select nationality ▾ ]** traveling to **[ Select destination ▾ ]**

- Pills are custom comboboxes (not native `<select>`): flag emoji + country name, type-to-search
- Dropdown options come from the Notion **database schema's** select options (not distinct row values) — so newly-added options appear even before a row exists, and rows cannot introduce an "off-list" value
- Combobox accessibility: ARIA `combobox` + `listbox` pattern, `aria-activedescendant` for virtual focus, full keyboard support (↑/↓/Enter/Esc/Home/End, typeahead), focus returns to the pill trigger on close, and the selection is announced to screen readers
- Above: small Opptra wordmark + page title
- Below: faint helper text — *"Business visit visas · updated live from HR"*

### State machine

```
idle ─(pick nationality)→ partial ─(pick destination)→ loading ─→ results
                                                              └──→ not-found
```

### Transitions

- Both pills filled → sentence translates up ~40px and shrinks into the results header
- Results stagger-fade in below
- Changing a pill later triggers a soft swap, no layout jump

### URL

- `/` — empty selector
- `/indian/singapore` — pre-selected. Segments are the `Citizenship` and `Destination Country` Notion select values, lowercased with spaces replaced by hyphens (e.g. `united-kingdom`). Shareable and bookmarkable.
- Slugs are derived directly from Notion at request time — no separate mapping table to drift out of sync. Unknown slugs fall through to the not-found card.
- When the user changes a pill on the results page, the URL updates via `router.replace()` so Back and share-links stay consistent.

### Not-found state

Friendly card: *"We don't have requirements for 🇮🇳 → 🇯🇵 yet. Ping HR to add this route."* with a `mailto:` link. No dead ends.

---

## Results page layout

One scrolling column, max-width ~720px on desktop, full-bleed on mobile.

1. **Sticky-shrunk selector header** — the sentence, now compact: *"🇮🇳 Indian → 🇸🇬 Singapore"*. Each pill still clickable to change. Small "Last reviewed" date nearby, formatted with `Intl.DateTimeFormat` from the Notion `Last Reviewed` property (not a hardcoded string).

2. **Quick Facts strip** — 4–5 compact stat cards in a row (2-col grid on mobile):
   - Visa type · Fee · Processing time · Max stay · Validity

3. **At-a-glance flags** — pill badges, only for `true` booleans:
   `📕 Passport submission` · `🏛️ Consulate visit` · `🖐️ Biometric` · `📹 Video verification`
   Muted "None required" if all false.

4. **Apply via** — one-line highlighted callout, e.g. *"Apply via: Authorised Visa Agents ONLY"*.

5. **Document checklists** — three collapsible sections: Employee / Employer / Host Company. Each has:
   - Progress indicator: `[ 3 / 7 ]`
   - Tickable items — state saved to `localStorage` keyed by **Notion block ID** (stable across HR wording edits) under a route-scoped namespace like `checklist:${citizenship}:${destination}`. A top-level `schemaVersion` key lets us invalidate all saved state if the storage shape ever changes.
   - SSR renders every item unchecked; client hydrates ticks from `localStorage` inside `useEffect` to avoid hydration mismatches (deliberate unchecked flash on first paint is acceptable).
   - Ticked: strikethrough + muted + spring animation

6. **Key Notes** — Notion callouts rendered as warning-style cards (amber border, icon).

7. **Letter templates** — accordions. Expanded body in a monospace-ish block with a **Copy** button (flashes "Copied ✓" for 1.5s).

8. **Footer** — *"Something wrong? Message HR."* with a Slack/mailto link.

---

## Animation & motion

Restrained. Every motion has a reason.

| Event | Motion |
|---|---|
| Dropdown open | 180ms fade + 4px translate-down, spring |
| Option hover | Flag scales 1.0 → 1.1 (80ms) |
| Pill selected | Brief accent flash (200ms) |
| Sentence → header | Translate up ~40px + shrink, 400ms |
| Results enter | Stagger-fade sections, 60ms apart, 250ms each |
| Route change | Old fade out 150ms, new fade in 250ms |
| Checkbox tick | Spring scale 1.0 → 1.2 → 1.0; strikethrough draws left-to-right 200ms |
| Progress counter | Cheap count-up when changed |
| Copy button | Morphs to "Copied ✓" with scale-in check (150ms), reverts after 1.5s |
| Loading | Shimmer skeleton matching final shape, no spinners |

**Reduced motion:** honors `prefers-reduced-motion` — animations collapse to instant opacity changes.

**Deliberately absent:** parallax, scroll-linked animation, mascots, page-wide reveals.

---

## Branding application

Using `anthropic-skills:opptra-branding` for tokens:

- **Headings & selector sentence:** Opptra display/heading font
- **Body & data:** Opptra body font
- **Primary Opptra color:** selected pills, Copy button, progress bar fill, ticked checkboxes
- **Neutrals:** backgrounds, borders, body text, unchecked state
- **Semantic:** amber for Key Notes, muted green tint for completed sections, soft red for not-found
- **Dark mode:** shipped from day one via Tailwind + CSS vars
- **Wordmark:** small, top-left, quiet

Branding stays quiet on the content itself — color only appears at interaction points.

---

## Data contract

The frontend consumes the existing DB per its design doc. For each resolved row:

**From properties** — Visa Type, Entry Type, Validity, Max Stay, Visa Fee, Fee Notes, Processing Time, Processing Notes, Apply Via, Submit Physical Passport, Consulate Visit Required, Biometric Required, Video Call Verification, Last Reviewed.

**From page blocks** — parsed per the existing contract:
- `heading_2` → category name
- `to_do` blocks under heading → checklist items (label text **+ block ID** — ID is the stable key for localStorage)
- Callouts under "Key Notes" → warning cards
- Toggles under "Letter Templates" → accordion name + body

**Validation:** every parsed row is validated with a zod schema before leaving `lib/notion.ts`. Validation failures are logged and surface as a "malformed entry — ping HR" card, never as a 500.

Phase 2 `[tag]` suffix support can be added later — design does not preclude it.

---

## Scope — what this is and isn't

**Is:**
- Single-route app
- Live from Notion (5-min cache)
- Interactive checklist with local persistence
- Copy-letter + shareable URLs
- Opptra-branded

**Isn't:**
- Not tracking individual employee applications
- Not multi-visa-type (one row per citizenship → destination)
- Not authenticated (can add later)
- Not a Notion editor — read-only
- Not a PDF generator (out of scope for MVP)

---

## Footprint estimate

~6–8 files of real application code:

- `app/page.tsx` — selector
- `app/[citizenship]/[destination]/page.tsx` — results (server component)
- `lib/notion.ts` — client + typed fetchers
- `lib/parse-blocks.ts` — page-block parser
- `components/Pill.tsx` — combobox
- `components/Checklist.tsx` — interactive list with localStorage
- `components/LetterAccordion.tsx` — accordion + copy
- `components/QuickFacts.tsx` — stat strip

Plus Tailwind config, Opptra tokens, and a small `types.ts`.

---

## Open questions (none blocking)

- Slack vs mailto for the "message HR" link — ask HR what they prefer
- Whether to show a tiny "Refresh from Notion" button for HR — if yes, implement as a server action calling `revalidateTag('visa-db')`
