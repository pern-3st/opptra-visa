# Visa Requirements — Notion Database Design

## Context

A single Notion database that HR maintains as the source of truth for business visit visa requirements. A separate employee-facing frontend reads from it via the Notion API and renders the content. Scope: tens of citizenship→country pairs, business visit visas only, one entry per pair.

---

## Database: Visa Requirements

One row per citizenship → destination country pair.

### Properties

| Field | Notion Type | Values / Notes |
|---|---|---|
| Name | Title | Auto-composed: "{Citizenship} → {Country}" |
| Citizenship | Select | Indian, British, UAE… |
| Destination Country | Select | Singapore, UAE, UK… |
| Visa Type | Text | e.g. "Business Visit Visa" |
| Entry Type | Select | Single / Multiple / Both |
| Validity | Text | e.g. "1–2 months (up to 2 years)" |
| Max Stay | Text | e.g. "30 days/visit" |
| Visa Fee | Text | e.g. "₹1,800–₹2,500" |
| Fee Notes | Text | Breakdown (govt fee, agent fee, refundable?) |
| Processing Time | Text | e.g. "3–5 Working Days" |
| Processing Notes | Text | e.g. "Add 2–3 days for agent processing" |
| Apply Via | Text | e.g. "Authorised Visa Agents ONLY" |
| Submit Physical Passport | Checkbox | |
| Consulate Visit Required | Checkbox | |
| Biometric Required | Checkbox | |
| Video Call Verification | Checkbox | |
| Status | Select | Draft / Active / Needs Review |
| Last Reviewed | Date | |

### Page Body (fixed template HR fills in)

Each visa entry page follows this exact section structure. The frontend parses the Notion block tree — headings become category labels, `to_do` blocks become document items.

```
## Employee Documents
☐ Original passport – min 6 months validity, 3 blank pages
☐ 2 recent passport-size photos – white background, within 3 months
☐ …

## Employer Documents
☐ Employment letter on company letterhead
☐ …

## Host Company Documents
☐ Letter of Introduction (LOI) / Form V39A
☐ …

## Key Notes
[Notion callout blocks — one per note]

## Letter Templates
[Toggle block] Business Covering Letter
[Toggle block] Invitation Letter
```

---

## Frontend Parsing Contract

The frontend (Notion API consumer) should:

1. **Query** the database filtering `Citizenship` + `Destination Country` to find the entry.
2. **Read properties** for all structured fields (fee, processing time, quick facts checkboxes, etc.).
3. **Fetch page blocks** and parse:
   - `heading_2` block text → document category name
   - `to_do` blocks beneath each heading → document items (text = label)
   - `callout` blocks under `## Key Notes` → individual watch-out items
   - Toggle blocks under `## Letter Templates` → letter name + body content

---

## Phase 2 Hook: Employee-Specific Document Marking

When phase 2 is ready (filtering documents per employee), HR adds inline tags to document lines:

```
☐ Original passport – min 6 months validity [all]
☐ Last 3 months salary slips [employed]
☐ Business registration proof [self-employed]
```

The parser strips the `[tag]` suffix and uses it as a filter. No structural change to the database needed — HR just types the tag.

---

## What This Is Not

- Not tracking individual employee visa applications (separate system)
- Not handling multiple visa types per pair (phase 2+)
- Not a multi-database relational model — one database, page body carries the rich content
