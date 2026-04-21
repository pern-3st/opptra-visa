import { describe, expect, it } from 'vitest';
import type { BlockObjectResponse } from '@notionhq/client/build/src/api-endpoints';

import { parseBlockTree } from './parse-blocks';

// ---------- Fixture helpers ----------
//
// We fabricate just enough of a Notion BlockObjectResponse to satisfy the
// parser's narrow reads. Casting to `unknown` first lets us skip the 40-odd
// unused fields on the real type.

type Block = BlockObjectResponse;

function rt(text: string) {
  return [{ plain_text: text }] as BlockObjectResponse extends {
    paragraph: { rich_text: infer R };
  }
    ? R
    : never;
}

function heading2(id: string, text: string): Block {
  return {
    object: 'block',
    id,
    type: 'heading_2',
    has_children: false,
    heading_2: { rich_text: rt(text), color: 'default', is_toggleable: false },
  } as unknown as Block;
}

function todo(id: string, text: string, checked = false): Block {
  return {
    object: 'block',
    id,
    type: 'to_do',
    has_children: false,
    to_do: { rich_text: rt(text), checked, color: 'default' },
  } as unknown as Block;
}

function callout(id: string, text: string, emoji?: string): Block {
  return {
    object: 'block',
    id,
    type: 'callout',
    has_children: false,
    callout: {
      rich_text: rt(text),
      icon: emoji ? { type: 'emoji', emoji } : null,
      color: 'default',
    },
  } as unknown as Block;
}

function toggle(id: string, title: string, hasChildren = true): Block {
  return {
    object: 'block',
    id,
    type: 'toggle',
    has_children: hasChildren,
    toggle: { rich_text: rt(title), color: 'default' },
  } as unknown as Block;
}

function paragraph(id: string, text: string): Block {
  return {
    object: 'block',
    id,
    type: 'paragraph',
    has_children: false,
    paragraph: { rich_text: rt(text), color: 'default' },
  } as unknown as Block;
}

// ---------- Tests ----------

describe('parseBlockTree', () => {
  it('groups to_dos under their heading and preserves canonical checklist order', () => {
    const blocks: Block[] = [
      heading2('h-emp', 'Employer Documents'),
      todo('t-emp-1', 'Employment letter on letterhead'),
      heading2('h-employee', 'Employee Documents'),
      todo('t-1', 'Original passport – min 6 months validity'),
      todo('t-2', '2 recent passport-size photos'),
      heading2('h-host', 'Host Company Documents'),
      todo('t-host-1', 'Letter of Introduction (LOI)'),
    ];

    const parsed = parseBlockTree(blocks);

    expect(parsed.checklists.map((c) => c.name)).toEqual([
      'Employee Documents',
      'Employer Documents',
      'Host Company Documents',
    ]);
    expect(parsed.checklists[0].items).toEqual([
      { id: 't-1', label: 'Original passport – min 6 months validity' },
      { id: 't-2', label: '2 recent passport-size photos' },
    ]);
    expect(parsed.checklists[1].items[0]).toMatchObject({
      id: 't-emp-1',
      label: 'Employment letter on letterhead',
    });
  });

  it('strips phase-2 [tag] suffix from checklist items', () => {
    const blocks: Block[] = [
      heading2('h-e', 'Employee Documents'),
      todo('t-all', 'Original passport [all]'),
      todo('t-emp', 'Last 3 months salary slips [employed]'),
      todo('t-plain', 'Plain item with no tag'),
    ];

    const parsed = parseBlockTree(blocks);
    const items = parsed.checklists[0].items;

    expect(items).toEqual([
      { id: 't-all', label: 'Original passport', tag: 'all' },
      { id: 't-emp', label: 'Last 3 months salary slips', tag: 'employed' },
      { id: 't-plain', label: 'Plain item with no tag' },
    ]);
  });

  it('parses callouts under Key Notes including emoji icon', () => {
    const blocks: Block[] = [
      heading2('h-kn', 'Key Notes'),
      callout('c-1', 'Passport must have 2 blank pages.', '⚠️'),
      callout('c-2', 'Fees are non-refundable.'),
    ];

    const parsed = parseBlockTree(blocks);

    expect(parsed.keyNotes).toEqual([
      { id: 'c-1', icon: '⚠️', body: 'Passport must have 2 blank pages.' },
      { id: 'c-2', body: 'Fees are non-refundable.' },
    ]);
  });

  it('parses Letter Templates by joining toggle children with blank lines', () => {
    const blocks: Block[] = [
      heading2('h-lt', 'Letter Templates'),
      toggle('tog-1', 'Business Covering Letter'),
    ];
    const children = new Map<string, Block[]>();
    children.set('tog-1', [
      paragraph('p-1', 'Dear Sir/Madam,'),
      paragraph('p-2', 'We are writing to request a business visa for...'),
    ]);

    const parsed = parseBlockTree(blocks, children);

    expect(parsed.letterTemplates).toEqual([
      {
        id: 'tog-1',
        name: 'Business Covering Letter',
        body: 'Dear Sir/Madam,\n\nWe are writing to request a business visa for...',
      },
    ]);
  });

  it('ignores unknown headings and discards blocks before the first heading_2', () => {
    const blocks: Block[] = [
      paragraph('orphan', 'This paragraph is before any heading.'),
      heading2('h-mystery', 'Something Unrelated'),
      todo('t-mystery', 'This should not appear anywhere'),
      heading2('h-e', 'Employee Documents'),
      todo('t-real', 'A real item'),
    ];

    const parsed = parseBlockTree(blocks);

    expect(parsed.checklists).toHaveLength(1);
    expect(parsed.checklists[0].items).toEqual([{ id: 't-real', label: 'A real item' }]);
    expect(parsed.keyNotes).toEqual([]);
    expect(parsed.letterTemplates).toEqual([]);
  });

  it('normalises heading case and trailing colons when matching', () => {
    const blocks: Block[] = [
      heading2('h-e', 'employee documents:'),
      todo('t-1', 'Passport'),
    ];

    const parsed = parseBlockTree(blocks);

    // Canonical name is preserved even if HR wrote it lowercase with a colon.
    expect(parsed.checklists[0].name).toBe('Employee Documents');
    expect(parsed.checklists[0].items[0].label).toBe('Passport');
  });
});
