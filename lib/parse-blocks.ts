// Parse Notion page blocks into typed UI structures.
//
// Contract (see docs/plans/2026-04-21-visa-notion-database-design.md):
//   - heading_2 whose text matches one of the checklist categories → category
//   - to_do blocks under that heading → checklist items
//   - callouts under "Key Notes" → warning cards
//   - toggles under "Letter Templates" → accordion entries
//
// The parser is a pure function over an already-fetched block array.
// Toggle children must be pre-fetched and passed in via `toggleChildren`
// because the Notion API requires a separate call per toggle.

import type {
  BlockObjectResponse,
  RichTextItemResponse,
} from '@notionhq/client/build/src/api-endpoints';

import type {
  ChecklistCategory,
  ChecklistItem,
  KeyNote,
  LetterTemplate,
} from './types';

// ---------- Known section headings ----------
// Match case-insensitively, ignoring trailing colons or whitespace.

const CHECKLIST_HEADINGS = [
  'Employee Documents',
  'Employer Documents',
  'Host Company Documents',
];
const KEY_NOTES_HEADING = 'Key Notes';
const LETTER_TEMPLATES_HEADING = 'Letter Templates';

function normalise(s: string): string {
  return s.trim().replace(/:\s*$/, '').toLowerCase();
}

function matchesHeading(raw: string, candidates: string[]): string | null {
  const n = normalise(raw);
  for (const c of candidates) {
    if (normalise(c) === n) return c;
  }
  return null;
}

function plain(richText: RichTextItemResponse[] | undefined): string {
  if (!richText) return '';
  return richText.map((t) => t.plain_text).join('');
}

// Strip a trailing [tag] from a to_do label. Phase-2 hook.
const TAG_RE = /\s*\[([^\]]+)\]\s*$/;
function splitTag(label: string): { label: string; tag?: string } {
  const m = label.match(TAG_RE);
  if (!m) return { label: label.trim() };
  return { label: label.slice(0, m.index).trim(), tag: m[1].trim() };
}

// ---------- Section grouping ----------

type Section = {
  heading: string;
  blocks: BlockObjectResponse[];
};

/** Split a flat block list into sections keyed by heading_2 blocks.
 * Blocks before the first heading_2 are discarded. */
function splitIntoSections(blocks: BlockObjectResponse[]): Section[] {
  const sections: Section[] = [];
  let current: Section | null = null;
  for (const block of blocks) {
    if (block.type === 'heading_2') {
      current = { heading: plain(block.heading_2.rich_text), blocks: [] };
      sections.push(current);
    } else if (current) {
      current.blocks.push(block);
    }
  }
  return sections;
}

// ---------- Per-section parsers ----------

function parseChecklist(section: Section): ChecklistCategory {
  const items: ChecklistItem[] = [];
  for (const block of section.blocks) {
    if (block.type !== 'to_do') continue;
    const rawLabel = plain(block.to_do.rich_text);
    if (!rawLabel) continue;
    const { label, tag } = splitTag(rawLabel);
    items.push({ id: block.id, label, ...(tag ? { tag } : {}) });
  }
  return { name: section.heading.trim(), items };
}

function parseKeyNotes(section: Section): KeyNote[] {
  const notes: KeyNote[] = [];
  for (const block of section.blocks) {
    if (block.type !== 'callout') continue;
    const icon =
      block.callout.icon?.type === 'emoji' ? block.callout.icon.emoji : undefined;
    const body = plain(block.callout.rich_text);
    if (!body) continue;
    notes.push({ id: block.id, ...(icon ? { icon } : {}), body });
  }
  return notes;
}

function blockToText(block: BlockObjectResponse): string {
  switch (block.type) {
    case 'paragraph':
      return plain(block.paragraph.rich_text);
    case 'code':
      return plain(block.code.rich_text);
    case 'bulleted_list_item':
      return `• ${plain(block.bulleted_list_item.rich_text)}`;
    case 'numbered_list_item':
      return plain(block.numbered_list_item.rich_text);
    case 'heading_1':
      return plain(block.heading_1.rich_text);
    case 'heading_2':
      return plain(block.heading_2.rich_text);
    case 'heading_3':
      return plain(block.heading_3.rich_text);
    case 'quote':
      return plain(block.quote.rich_text);
    default:
      return '';
  }
}

function parseLetterTemplates(
  section: Section,
  toggleChildren: Map<string, BlockObjectResponse[]>,
): LetterTemplate[] {
  const templates: LetterTemplate[] = [];
  let pending: { id: string; name: string; parts: string[] } | null = null;

  const flush = () => {
    if (!pending) return;
    const body = pending.parts.filter(Boolean).join('\n\n');
    if (body) templates.push({ id: pending.id, name: pending.name, body });
    pending = null;
  };

  for (const block of section.blocks) {
    // Toggle format: self-contained template (name in toggle, body in children).
    if (block.type === 'toggle') {
      flush();
      const name = plain(block.toggle.rich_text).trim();
      if (!name) continue;
      const children = toggleChildren.get(block.id) ?? [];
      const body = children.map(blockToText).filter(Boolean).join('\n\n');
      templates.push({ id: block.id, name, body });
      continue;
    }

    // Heading-3 format: ### Template Name followed by code/paragraph blocks.
    if (block.type === 'heading_3') {
      flush();
      const name = plain(block.heading_3.rich_text).trim();
      if (name) pending = { id: block.id, name, parts: [] };
      continue;
    }

    if (pending) {
      const text = blockToText(block);
      if (text) pending.parts.push(text);
    }
  }

  flush();
  return templates;
}

// ---------- Top-level parser ----------

export type ParsedPage = {
  checklists: ChecklistCategory[];
  keyNotes: KeyNote[];
  letterTemplates: LetterTemplate[];
};

export function parseBlockTree(
  blocks: BlockObjectResponse[],
  toggleChildren: Map<string, BlockObjectResponse[]> = new Map(),
): ParsedPage {
  const sections = splitIntoSections(blocks);

  const checklists: ChecklistCategory[] = [];
  const keyNotes: KeyNote[] = [];
  const letterTemplates: LetterTemplate[] = [];

  // Preserve canonical checklist order regardless of how HR arranged them.
  const checklistByHeading = new Map<string, ChecklistCategory>();

  for (const section of sections) {
    const checklistMatch = matchesHeading(section.heading, CHECKLIST_HEADINGS);
    if (checklistMatch) {
      const parsed = parseChecklist(section);
      // Use the canonical heading name for stable UI labels.
      checklistByHeading.set(checklistMatch, { ...parsed, name: checklistMatch });
      continue;
    }
    if (matchesHeading(section.heading, [KEY_NOTES_HEADING])) {
      keyNotes.push(...parseKeyNotes(section));
      continue;
    }
    if (matchesHeading(section.heading, [LETTER_TEMPLATES_HEADING])) {
      letterTemplates.push(...parseLetterTemplates(section, toggleChildren));
      continue;
    }
    // Unknown headings: silently ignore. HR can experiment without breaking the app.
  }

  for (const heading of CHECKLIST_HEADINGS) {
    const c = checklistByHeading.get(heading);
    if (c) checklists.push(c);
  }

  return { checklists, keyNotes, letterTemplates };
}
