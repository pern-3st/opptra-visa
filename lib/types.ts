// Shared types for visa row data consumed by the UI.
// Sourced from Notion and validated in lib/notion.ts.

export type ChecklistItem = {
  /** Notion block id — stable key used for localStorage persistence. */
  id: string;
  label: string;
  /** Optional phase-2 audience tag, e.g. "all" | "employed" | "self-employed". */
  tag?: string;
};

export type ChecklistCategory = {
  /** Display name from the heading_2 block, e.g. "Employee Documents". */
  name: string;
  items: ChecklistItem[];
};

export type KeyNote = {
  /** Notion block id. */
  id: string;
  /** Callout emoji (if any), e.g. "⚠️". */
  icon?: string;
  body: string;
};

export type LetterTemplate = {
  /** Notion block id. */
  id: string;
  /** Toggle title. */
  name: string;
  /** Plain-text body assembled from child blocks (paragraphs joined with \n\n). */
  body: string;
};

export type VisaRow = {
  /** Notion page id. */
  id: string;
  title: string;
  citizenship: string;
  destination: string;
  visaType: string | null;
  entryType: string | null;
  validity: string | null;
  maxStay: string | null;
  visaFee: string | null;
  feeNotes: string | null;
  processingTime: string | null;
  processingNotes: string | null;
  applyVia: string | null;
  flags: {
    submitPhysicalPassport: boolean;
    consulateVisitRequired: boolean;
    biometricRequired: boolean;
    videoCallVerification: boolean;
  };
  status: string | null;
  /** ISO date string (YYYY-MM-DD) or null. */
  lastReviewed: string | null;
  checklists: ChecklistCategory[];
  keyNotes: KeyNote[];
  letterTemplates: LetterTemplate[];
};

export type SelectOption = {
  /** Raw Notion select value, e.g. "Indian". */
  name: string;
  /** URL slug, e.g. "indian". */
  slug: string;
};

export type DatabaseOptions = {
  citizenships: SelectOption[];
  destinations: SelectOption[];
};
