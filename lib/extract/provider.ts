import type {
  ExtractFieldDescriptor,
  ExtractRequest,
  ExtractResponse,
  ExtractedValue,
} from './types';

// ---------------------------------------------------------------------------
// Answer extraction for conversation mode. A free reply can fill one or more
// fields. The provider returns candidate values; `coerceValue` validates each
// against its field type so a model guess can never write a malformed answer.
// ---------------------------------------------------------------------------

function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** Validate/coerce a raw candidate into a value appropriate for the field. */
export function coerceValue(
  field: ExtractFieldDescriptor,
  raw: ExtractedValue | null | undefined,
): ExtractedValue | undefined {
  if (raw === null || raw === undefined || raw === '') return undefined;

  switch (field.type) {
    case 'toggle':
      if (typeof raw === 'boolean') return raw;
      if (typeof raw === 'string') {
        const n = norm(raw);
        if (['sim', 'true', 'yes'].includes(n)) return true;
        if (['nao', 'false', 'no'].includes(n)) return false;
      }
      return undefined;

    case 'number':
    case 'stepper':
    case 'decimal':
    case 'slider': {
      const num = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(',', '.'));
      if (!Number.isFinite(num)) return undefined;
      if (field.min != null && num < field.min) return undefined;
      if (field.max != null && num > field.max) return undefined;
      return num;
    }

    case 'chips-multi': {
      const arr = Array.isArray(raw) ? raw : [String(raw)];
      const valid = new Set(field.options?.map((o) => o.value));
      const out = arr.filter((v) => valid.has(v));
      return out.length ? out : undefined;
    }

    case 'chips-single':
    case 'radio':
    case 'select': {
      const v = String(raw);
      if (field.options?.some((o) => o.value === v)) return v;
      return undefined;
    }

    case 'email': {
      const v = String(raw).trim();
      return /\S+@\S+\.\S+/.test(v) ? v : undefined;
    }

    default: // text, textarea, tel, cpf, cep, date
      return String(raw).trim() || undefined;
  }
}

// --- Mock provider (default, no keys) --------------------------------------
// Best-effort local parse so conversation mode is usable without a model:
// resolves the current field by type and fills any choice/toggle candidate
// whose options or keywords clearly appear in the reply.
const mockProvider = {
  name: 'mock',
  async extract(req: ExtractRequest): Promise<Omit<ExtractResponse, 'provider'>> {
    const reply = req.reply.trim();
    const nReply = norm(reply);
    const values: Record<string, ExtractedValue> = {};
    const [current, ...candidates] = req.fields;

    const fillChoice = (f: ExtractFieldDescriptor): ExtractedValue | undefined => {
      if (!f.options) return undefined;
      const matches = f.options.filter((o) => nReply.includes(norm(o.label)) || nReply.includes(norm(o.value)));
      if (!matches.length) return undefined;
      return f.type === 'chips-multi' ? matches.map((m) => m.value) : matches[0].value;
    };

    const fillToggle = (): boolean | undefined => {
      if (/\b(nao|nunca|jamais|negativo|nenhum)\b/.test(nReply)) return false;
      if (/\b(sim|claro|tenho|uso|bebo|fumo|faco|treino|pratico|positivo)\b/.test(nReply)) return true;
      return undefined;
    };

    // Current field.
    if (current) {
      let v: ExtractedValue | undefined;
      if (current.type === 'toggle') v = fillToggle();
      else if (['chips-single', 'chips-multi', 'select', 'radio'].includes(current.type)) v = fillChoice(current);
      else if (['number', 'stepper', 'decimal', 'slider'].includes(current.type)) {
        const m = nReply.match(/-?\d+(?:[.,]\d+)?/);
        if (m) v = m[0];
      } else v = reply; // free text
      const c = coerceValue(current, v);
      if (c !== undefined) values[current.id] = c;
    }

    // Candidates that one answer can also fill (safe: choices + a frequency).
    for (const f of candidates) {
      let v: ExtractedValue | undefined;
      if (['chips-single', 'chips-multi', 'select', 'radio'].includes(f.type)) v = fillChoice(f);
      else if (f.type === 'toggle') v = undefined; // too ambiguous to co-infer
      else if (/freq/i.test(f.id) || /frequ/i.test(norm(f.label))) {
        const m = nReply.match(/\d+\s*x(?:\s*(?:por|\/)?\s*semana)?/);
        if (m) v = m[0];
      }
      const c = v !== undefined ? coerceValue(f, v) : undefined;
      if (c !== undefined) values[f.id] = c;
    }

    const confidence = Object.keys(values).length > 0 ? 0.6 : 0.2;
    return { values, confidence };
  },
};

// --- Claude adapter (opt-in via env) ---------------------------------------
const claudeProvider = {
  name: 'claude',
  async extract(req: ExtractRequest): Promise<Omit<ExtractResponse, 'provider'>> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY not set');
    const model = process.env.EXTRACT_MODEL || 'claude-sonnet-5-5';

    const schemaSnippet = req.fields.map((f) => ({
      id: f.id,
      type: f.type,
      label: f.label,
      options: f.options?.map((o) => ({ value: o.value, label: o.label })),
      unit: f.unit,
      min: f.min,
      max: f.max,
    }));

    const system =
      'Você extrai respostas de uma anamnese nutricional em pt-BR. ' +
      'Receba a pergunta atual, um conjunto de campos candidatos (com seus tipos e opções) e a resposta livre do cliente. ' +
      'Responda APENAS com JSON válido no formato {"values": {campo_id: valor}, "confidence": 0..1, "followUp"?: string}. ' +
      'Para toggle use true/false. Para chips-single/select use o value da opção. Para chips-multi use um array de values. ' +
      'Para números use número. Só preencha um campo se a resposta deixar claro. Não invente.';

    const user = JSON.stringify({ fields: schemaSnippet, reply: req.reply });

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 1024,
        system,
        messages: [{ role: 'user', content: user }],
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Extract provider error ${res.status}: ${detail.slice(0, 200)}`);
    }
    const data = (await res.json()) as { content?: { text?: string }[] };
    const text = data.content?.map((c) => c.text ?? '').join('') ?? '{}';
    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    const parsed = JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as {
      values?: Record<string, ExtractedValue>;
      confidence?: number;
      followUp?: string;
    };

    // Coerce/validate every value against its field — never trust raw output.
    const values: Record<string, ExtractedValue> = {};
    const byId = new Map(req.fields.map((f) => [f.id, f]));
    for (const [id, raw] of Object.entries(parsed.values ?? {})) {
      const f = byId.get(id);
      if (!f) continue;
      const c = coerceValue(f, raw);
      if (c !== undefined) values[id] = c;
    }
    return { values, confidence: parsed.confidence ?? 0.5, followUp: parsed.followUp };
  },
};

const PROVIDERS = { mock: mockProvider, claude: claudeProvider } as const;

export function getExtractProvider() {
  const name = (process.env.EXTRACT_PROVIDER || 'mock').toLowerCase();
  return (PROVIDERS as Record<string, typeof mockProvider>)[name] ?? mockProvider;
}
