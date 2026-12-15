// Shape of the /api/extract contract. Kept independent of the full schema so
// the client sends only the fields relevant to the current turn (never the
// whole profile — a privacy requirement).

export interface ExtractFieldDescriptor {
  id: string;
  type: string;
  label: string;
  conversationalPrompt?: string;
  options?: { value: string; label: string }[];
  unit?: string;
  min?: number;
  max?: number;
}

export interface ExtractRequest {
  locale: string;
  reply: string;
  /** Current field first, then candidate fields one answer might also fill. */
  fields: ExtractFieldDescriptor[];
}

export type ExtractedValue = string | number | boolean | string[];

export interface ExtractResponse {
  values: Record<string, ExtractedValue>;
  confidence: number; // 0..1
  followUp?: string;
  provider: string;
}
