import 'server-only';

import { Client, isFullBlock, isFullPage } from '@notionhq/client';
import type {
  BlockObjectResponse,
  PageObjectResponse,
  QueryDatabaseResponse,
  RichTextItemResponse,
} from '@notionhq/client/build/src/api-endpoints';
import { unstable_cache } from 'next/cache';
import { z } from 'zod';

import { parseBlockTree } from './parse-blocks';
import type { DatabaseOptions, SelectOption, VisaRow } from './types';
import { toSlug } from './slug';

// ---------- Env ----------

const NOTION_TOKEN = process.env.NOTION_TOKEN;
const NOTION_DATABASE_ID = process.env.NOTION_DATABASE_ID;

function requireEnv(): { token: string; databaseId: string } {
  if (!NOTION_TOKEN) throw new Error('NOTION_TOKEN is not set');
  if (!NOTION_DATABASE_ID) throw new Error('NOTION_DATABASE_ID is not set');
  return { token: NOTION_TOKEN, databaseId: NOTION_DATABASE_ID };
}

let _client: Client | null = null;
function client(): Client {
  if (!_client) {
    const { token } = requireEnv();
    _client = new Client({ auth: token });
  }
  return _client;
}

// ---------- Cache config ----------

export const VISA_CACHE_TAG = 'visa-db';
const REVALIDATE_SECONDS = 300;

// ---------- Rich-text helpers ----------

function plain(richText: RichTextItemResponse[] | undefined): string {
  if (!richText) return '';
  return richText.map((t) => t.plain_text).join('');
}

function optionalText(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed.length ? trimmed : null;
}

// ---------- Property readers (narrow Notion unions to primitives) ----------

function readProperty(page: PageObjectResponse, name: string) {
  return page.properties[name];
}

function readTitle(page: PageObjectResponse, name: string): string | null {
  const prop = readProperty(page, name);
  if (prop?.type !== 'title') return null;
  return optionalText(plain(prop.title));
}

function readRichText(page: PageObjectResponse, name: string): string | null {
  const prop = readProperty(page, name);
  if (prop?.type !== 'rich_text') return null;
  return optionalText(plain(prop.rich_text));
}

function readSelect(page: PageObjectResponse, name: string): string | null {
  const prop = readProperty(page, name);
  if (prop?.type !== 'select') return null;
  return optionalText(prop.select?.name ?? null);
}

function readCheckbox(page: PageObjectResponse, name: string): boolean {
  const prop = readProperty(page, name);
  return prop?.type === 'checkbox' ? prop.checkbox : false;
}

function readDate(page: PageObjectResponse, name: string): string | null {
  const prop = readProperty(page, name);
  if (prop?.type !== 'date') return null;
  return optionalText(prop.date?.start ?? null);
}

// ---------- Zod schemas (boundary validation) ----------
//
// We validate the *shaped* row, not the raw Notion payload. The Notion SDK
// already types responses as permissive unions; our job is to catch cases where
// an HR edit produced a row missing critical fields (e.g. no citizenship).

const visaRowSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  citizenship: z.string().min(1, 'Citizenship is required'),
  destination: z.string().min(1, 'Destination is required'),
  visaType: z.string().nullable(),
  entryType: z.string().nullable(),
  validity: z.string().nullable(),
  maxStay: z.string().nullable(),
  visaFee: z.string().nullable(),
  feeNotes: z.string().nullable(),
  processingTime: z.string().nullable(),
  processingNotes: z.string().nullable(),
  applyVia: z.string().nullable(),
  flags: z.object({
    submitPhysicalPassport: z.boolean(),
    consulateVisitRequired: z.boolean(),
    biometricRequired: z.boolean(),
    videoCallVerification: z.boolean(),
  }),
  status: z.string().nullable(),
  lastReviewed: z.string().nullable(),
  checklists: z.array(
    z.object({
      name: z.string(),
      items: z.array(z.object({ id: z.string(), label: z.string(), tag: z.string().optional() })),
    }),
  ),
  keyNotes: z.array(
    z.object({ id: z.string(), icon: z.string().optional(), body: z.string() }),
  ),
  letterTemplates: z.array(
    z.object({ id: z.string(), name: z.string(), body: z.string() }),
  ),
}) satisfies z.ZodType<VisaRow>;

// ---------- Block pagination ----------

async function fetchAllBlocks(blockId: string): Promise<BlockObjectResponse[]> {
  const c = client();
  const all: BlockObjectResponse[] = [];
  let cursor: string | undefined;
  do {
    const res = await c.blocks.children.list({ block_id: blockId, start_cursor: cursor });
    for (const block of res.results) {
      if (isFullBlock(block)) all.push(block);
    }
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined;
  } while (cursor);
  return all;
}

// ---------- Row shaping ----------

async function shapeRow(page: PageObjectResponse): Promise<VisaRow> {
  const rootBlocks = await fetchAllBlocks(page.id);
  // Parser needs child blocks for toggles (letter templates). Hydrate them in
  // parallel for every top-level toggle.
  const toggleChildren = new Map<string, BlockObjectResponse[]>();
  await Promise.all(
    rootBlocks
      .filter((b) => b.type === 'toggle' && b.has_children)
      .map(async (b) => {
        toggleChildren.set(b.id, await fetchAllBlocks(b.id));
      }),
  );

  const parsed = parseBlockTree(rootBlocks, toggleChildren);

  const row: VisaRow = {
    id: page.id,
    title: readTitle(page, 'Name') ?? '',
    citizenship: readSelect(page, 'Citizenship') ?? '',
    destination: readSelect(page, 'Destination Country') ?? '',
    visaType: readRichText(page, 'Visa Type'),
    entryType: readSelect(page, 'Entry Type'),
    validity: readRichText(page, 'Validity'),
    maxStay: readRichText(page, 'Max Stay'),
    visaFee: readRichText(page, 'Visa Fee'),
    feeNotes: readRichText(page, 'Fee Notes'),
    processingTime: readRichText(page, 'Processing Time'),
    processingNotes: readRichText(page, 'Processing Notes'),
    applyVia: readRichText(page, 'Apply Via'),
    flags: {
      submitPhysicalPassport: readCheckbox(page, 'Submit Physical Passport'),
      consulateVisitRequired: readCheckbox(page, 'Consulate Visit Required'),
      biometricRequired: readCheckbox(page, 'Biometric Required'),
      videoCallVerification: readCheckbox(page, 'Video Call Verification'),
    },
    status: readSelect(page, 'Status'),
    lastReviewed: readDate(page, 'Last Reviewed'),
    checklists: parsed.checklists,
    keyNotes: parsed.keyNotes,
    letterTemplates: parsed.letterTemplates,
  };

  return visaRowSchema.parse(row);
}

// ---------- Public API (cached) ----------

/** Fetch the set of Citizenship + Destination Country select options from the
 * database schema. */
export const getDatabaseOptions = unstable_cache(
  async (): Promise<DatabaseOptions> => {
    const { databaseId } = requireEnv();
    const db = await client().databases.retrieve({ database_id: databaseId });
    const props = db.properties;

    const extract = (propName: string): SelectOption[] => {
      const prop = props[propName];
      if (!prop || prop.type !== 'select') return [];
      return prop.select.options
        .map((opt) => ({ name: opt.name, slug: toSlug(opt.name) }))
        .filter((o) => o.slug.length > 0)
        .sort((a, b) => a.name.localeCompare(b.name));
    };

    return {
      citizenships: extract('Citizenship'),
      destinations: extract('Destination Country'),
    };
  },
  ['visa-db-options'],
  { revalidate: REVALIDATE_SECONDS, tags: [VISA_CACHE_TAG] },
);

/** Query the database for one row matching the citizenship + destination pair.
 * Returns null if no row exists. Throws on malformed rows (caller surfaces as
 * a "malformed entry" card via the error boundary). */
export const getVisaRow = unstable_cache(
  async (citizenship: string, destination: string): Promise<VisaRow | null> => {
    const { databaseId } = requireEnv();
    const res: QueryDatabaseResponse = await client().databases.query({
      database_id: databaseId,
      filter: {
        and: [
          { property: 'Citizenship', select: { equals: citizenship } },
          { property: 'Destination Country', select: { equals: destination } },
        ],
      },
      page_size: 1,
    });
    const page = res.results[0];
    if (!page || !isFullPage(page)) return null;
    return shapeRow(page);
  },
  ['visa-row'],
  { revalidate: REVALIDATE_SECONDS, tags: [VISA_CACHE_TAG] },
);
