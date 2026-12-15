'use client';

import { useEffect, useRef, useState } from 'react';
import type { Field, TrackerValue } from '@/lib/schema';
import { parseDecimalBR } from '@/lib/schema';
import {
  effectiveTrackerItems,
  useFormStore,
} from '@/lib/store/useFormStore';
import { ptBR } from '@/lib/i18n';
import { lookupCep } from '@/lib/utils/viacep';
import { maskCEP, maskCPF, maskPhoneBR } from '@/lib/utils/format';
import { ScaleControl } from '@/components/shared/ScaleControl';
import { MicButton } from '@/components/shared/MicButton';
import { Autocomplete } from '@/components/shared/Autocomplete';
import { searchUF, getMunicipios, filterMunicipios } from '@/lib/utils/ibge';

const t = ptBR.field;

export function FieldInput({ field }: { field: Field }) {
  const value = useFormStore((s) => s.answers[field.id]);
  const setAnswer = useFormStore((s) => s.setAnswer);
  const toggleChip = useFormStore((s) => s.toggleChip);

  // Dictation appends recognized speech to whatever is already typed.
  const appendText = (text: string) => {
    const current = ((value as string) ?? '').trim();
    setAnswer(field.id, current ? `${current} ${text}` : text);
  };

  switch (field.type) {
    case 'text':
    case 'email':
      return (
        <div>
          <input
            className="input"
            type={field.type === 'email' ? 'email' : 'text'}
            inputMode={field.type === 'email' ? 'email' : 'text'}
            value={(value as string) ?? ''}
            placeholder={field.placeholder ?? t.typeHere}
            aria-label={field.label}
            onChange={(e) => setAnswer(field.id, e.target.value)}
          />
          {field.mic && <MicButton onAppend={appendText} fieldLabel={field.label} />}
        </div>
      );

    case 'textarea':
      return (
        <div>
          <textarea
            className="input"
            rows={4}
            value={(value as string) ?? ''}
            placeholder={field.placeholder ?? t.typeHere}
            aria-label={field.label}
            style={{ resize: 'vertical' }}
            onChange={(e) => setAnswer(field.id, e.target.value)}
          />
          {field.mic && <MicButton onAppend={appendText} fieldLabel={field.label} />}
        </div>
      );

    case 'tel':
      return (
        <input
          className="input"
          type="tel"
          inputMode="tel"
          value={(value as string) ?? ''}
          placeholder={field.placeholder}
          aria-label={field.label}
          onChange={(e) => setAnswer(field.id, maskPhoneBR(e.target.value))}
        />
      );

    case 'cpf':
      return (
        <input
          className="input"
          type="text"
          inputMode="numeric"
          value={(value as string) ?? ''}
          placeholder={field.placeholder}
          aria-label={field.label}
          onChange={(e) => setAnswer(field.id, maskCPF(e.target.value))}
        />
      );

    case 'date':
      return (
        <input
          className="input"
          type="date"
          value={(value as string) ?? ''}
          aria-label={field.label}
          max={new Date().toISOString().slice(0, 10)}
          onChange={(e) => setAnswer(field.id, e.target.value)}
        />
      );

    case 'cep':
      return <CepInput field={field} />;

    case 'autocomplete':
      return <AutocompleteInput field={field} />;

    case 'decimal':
      return <DecimalInput field={field} />;

    case 'number':
      return (
        <input
          className="input"
          type="number"
          inputMode="numeric"
          value={value == null ? '' : String(value)}
          aria-label={field.label}
          onChange={(e) =>
            setAnswer(field.id, e.target.value === '' ? undefined : Number(e.target.value))
          }
        />
      );

    case 'stepper':
      return <Stepper field={field} />;

    case 'toggle':
      return (
        <div className="flex gap-2" role="group" aria-label={field.label}>
          {[
            { v: true, label: t.yes },
            { v: false, label: t.no },
          ].map(({ v, label }) => (
            <button
              key={label}
              type="button"
              className="chip flex-1 justify-center"
              aria-pressed={value === v}
              onClick={() => setAnswer(field.id, value === v ? undefined : v)}
            >
              {label}
            </button>
          ))}
        </div>
      );

    case 'select':
      return (
        <select
          className="input"
          value={(value as string) ?? ''}
          aria-label={field.label}
          onChange={(e) => setAnswer(field.id, e.target.value || undefined)}
        >
          <option value="">—</option>
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );

    case 'radio':
    case 'chips-single':
      return (
        <ChipsSingle field={field} value={value as string | undefined} onPick={(v) => setAnswer(field.id, v)} />
      );

    case 'chips-multi':
      return (
        <ChipsMulti
          field={field}
          value={(value as string[]) ?? []}
          onToggle={(v) => toggleChip(field.id, v)}
        />
      );

    case 'tracker':
      return <TrackerField field={field} value={value as TrackerValue | undefined} />;

    default:
      return null;
  }
}

// --- Decimal (pt-BR comma) -------------------------------------------------
function DecimalInput({ field }: { field: Field }) {
  const stored = useFormStore((s) => s.answers[field.id]) as number | undefined;
  const setAnswer = useFormStore((s) => s.setAnswer);
  const [draft, setDraft] = useState(stored == null ? '' : String(stored).replace('.', ','));

  useEffect(() => {
    // keep draft in sync when store changes elsewhere (e.g. extraction)
    if (stored == null) setDraft('');
    else if (parseDecimalBR(draft) !== stored) setDraft(String(stored).replace('.', ','));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stored]);

  return (
    <div className="flex items-center gap-2">
      <input
        className="input"
        type="text"
        inputMode="decimal"
        value={draft}
        placeholder="0,0"
        aria-label={field.label}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^0-9.,]/g, '');
          setDraft(raw);
          setAnswer(field.id, parseDecimalBR(raw) ?? undefined);
        }}
      />
      {field.unit && <span className="text-muted shrink-0">{field.unit}</span>}
    </div>
  );
}

// --- Stepper ---------------------------------------------------------------
function Stepper({ field }: { field: Field }) {
  const value = useFormStore((s) => s.answers[field.id]) as number | undefined;
  const setAnswer = useFormStore((s) => s.setAnswer);
  const min = field.min ?? 0;
  const max = field.max ?? 999;
  const step = field.step ?? 1;
  const current = value ?? null;

  const set = (n: number) => setAnswer(field.id, Math.max(min, Math.min(max, n)));

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        className="btn btn-ghost"
        style={{ minWidth: 48, fontSize: 22 }}
        aria-label="Diminuir"
        onClick={() => set((current ?? min) - step)}
      >
        −
      </button>
      <div
        className="flex-1 text-center text-xl font-semibold tabular-nums"
        aria-live="polite"
        aria-label={`${field.label}: ${current ?? 'não respondido'}${field.unit ? ' ' + field.unit : ''}`}
      >
        {current == null ? '—' : current}
        {field.unit && current != null && <span className="text-muted text-base"> {field.unit}</span>}
      </div>
      <button
        type="button"
        className="btn btn-ghost"
        style={{ minWidth: 48, fontSize: 22 }}
        aria-label="Aumentar"
        onClick={() => set((current ?? min - step) + step)}
      >
        +
      </button>
    </div>
  );
}

// --- Autocomplete (UF / município) ----------------------------------------
function AutocompleteInput({ field }: { field: Field }) {
  const value = (useFormStore((s) => s.answers[field.id]) as string | undefined) ?? '';
  const setAnswer = useFormStore((s) => s.setAnswer);
  const uf = useFormStore((s) => s.answers['uf']) as string | undefined;
  const [municipios, setMunicipios] = useState<string[]>([]);

  // Load the selected state's municipalities once (cached), for local filtering.
  useEffect(() => {
    if (field.source !== 'municipio') return;
    if (!uf || uf.length < 2) {
      setMunicipios([]);
      return;
    }
    let cancelled = false;
    getMunicipios(uf).then((list) => {
      if (!cancelled) setMunicipios(list);
    });
    return () => {
      cancelled = true;
    };
  }, [field.source, uf]);

  if (field.source === 'uf') {
    return (
      <Autocomplete
        value={value}
        ariaLabel={field.label}
        placeholder={field.placeholder}
        onChange={(v) => setAnswer(field.id, v.toUpperCase())}
        onSelect={(item) => setAnswer(field.id, item.value)}
        getItems={(q) => searchUF(q).map((u) => ({ value: u.sigla, label: `${u.nome} (${u.sigla})` }))}
      />
    );
  }

  // município
  return (
    <Autocomplete
      value={value}
      ariaLabel={field.label}
      placeholder={uf ? field.placeholder : 'Preencha a UF primeiro'}
      refreshKey={municipios.length}
      onChange={(v) => setAnswer(field.id, v)}
      getItems={(q) =>
        municipios.length ? filterMunicipios(municipios, q).map((n) => ({ value: n, label: n })) : []
      }
      disabledHint={
        !uf
          ? 'Escolha a UF (estado) para ver sugestões — ou digite livremente.'
          : municipios.length === 0
            ? 'Carregando municípios…'
            : undefined
      }
    />
  );
}

// --- CEP with ViaCEP autofill ---------------------------------------------
function CepInput({ field }: { field: Field }) {
  const value = useFormStore((s) => s.answers[field.id]) as string | undefined;
  const setAnswer = useFormStore((s) => s.setAnswer);
  const [status, setStatus] = useState<'idle' | 'loading' | 'notfound'>('idle');

  const onChange = async (raw: string) => {
    const masked = maskCEP(raw);
    setAnswer(field.id, masked);
    const digits = masked.replace(/\D/g, '');
    if (digits.length === 8) {
      setStatus('loading');
      const res = await lookupCep(digits);
      if (res) {
        if (res.logradouro) setAnswer('endereco', res.logradouro);
        if (res.bairro) setAnswer('bairro', res.bairro);
        if (res.localidade) setAnswer('municipio', res.localidade);
        if (res.uf) setAnswer('uf', res.uf);
        setStatus('idle');
      } else {
        setStatus('notfound');
      }
    } else {
      setStatus('idle');
    }
  };

  return (
    <div>
      <input
        className="input"
        type="text"
        inputMode="numeric"
        value={value ?? ''}
        placeholder={field.placeholder}
        aria-label={field.label}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="mt-1 text-sm text-muted" aria-live="polite">
        {status === 'loading' && ptBR.cep.searching}
        {status === 'notfound' && ptBR.cep.notFound}
      </p>
    </div>
  );
}

// --- Chips -----------------------------------------------------------------
function ChipsSingle({
  field,
  value,
  onPick,
}: {
  field: Field;
  value: string | undefined;
  onPick: (v: string | undefined) => void;
}) {
  const otherValue = useFormStore((s) => s.answers[`${field.id}__other`]) as string | undefined;
  const setAnswer = useFormStore((s) => s.setAnswer);
  const isOther = value === '__other';

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={field.label}>
        {field.options?.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            className="chip"
            data-selected={value === o.value}
            onClick={() => onPick(value === o.value ? undefined : o.value)}
          >
            {o.label}
          </button>
        ))}
        {field.allowOther && (
          <button
            type="button"
            role="radio"
            aria-checked={isOther}
            className="chip"
            data-selected={isOther}
            onClick={() => onPick(isOther ? undefined : '__other')}
          >
            {ptBR.field.other}
          </button>
        )}
      </div>
      {field.allowOther && isOther && (
        <input
          className="input mt-2"
          placeholder={ptBR.field.otherPlaceholder}
          aria-label={ptBR.field.otherPlaceholder}
          value={otherValue ?? ''}
          onChange={(e) => setAnswer(`${field.id}__other`, e.target.value)}
        />
      )}
    </div>
  );
}

function ChipsMulti({
  field,
  value,
  onToggle,
}: {
  field: Field;
  value: string[];
  onToggle: (v: string) => void;
}) {
  const otherValue = useFormStore((s) => s.answers[`${field.id}__other`]) as string | undefined;
  const setAnswer = useFormStore((s) => s.setAnswer);
  const otherOn = value.includes('__other');

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label={field.label}>
        {field.options?.map((o) => (
          <button
            key={o.value}
            type="button"
            className="chip"
            aria-pressed={value.includes(o.value)}
            onClick={() => onToggle(o.value)}
          >
            {o.label}
          </button>
        ))}
        {field.allowOther && (
          <button
            type="button"
            className="chip"
            aria-pressed={otherOn}
            onClick={() => onToggle('__other')}
          >
            {ptBR.field.other}
          </button>
        )}
      </div>
      {field.allowOther && otherOn && (
        <input
          className="input mt-2"
          placeholder={ptBR.field.otherPlaceholder}
          aria-label={ptBR.field.otherPlaceholder}
          value={otherValue ?? ''}
          onChange={(e) => setAnswer(`${field.id}__other`, e.target.value)}
        />
      )}
    </div>
  );
}

// --- Tracker system card ---------------------------------------------------
function TrackerField({ field, value }: { field: Field; value: TrackerValue | undefined }) {
  const answers = useFormStore((s) => s.answers);
  const setTrackerItem = useFormStore((s) => s.setTrackerItem);
  const nadaDisso = useFormStore((s) => s.nadaDisso);

  const items = effectiveTrackerItems(field, answers);
  const total = items.reduce((sum, it) => {
    const v = it.locked ? 0 : value?.[it.id] ?? it.prefill ?? null;
    return sum + (typeof v === 'number' ? v : 0);
  }, 0);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <button type="button" className="btn btn-ghost text-sm" onClick={() => nadaDisso(field.id)}>
          {ptBR.tracker.nothingHere}
        </button>
        <div className="text-sm text-muted" aria-live="polite">
          {ptBR.tracker.total}: <span className="font-semibold text-foreground tabular-nums">{total}</span>
        </div>
      </div>
      <ul className="flex flex-col gap-3">
        {items.map((it) => {
          const v = it.locked ? 0 : value?.[it.id] ?? it.prefill ?? null;
          return (
            <li key={it.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">{it.label}</span>
                <span className="text-sm font-semibold tabular-nums text-muted" style={{ minWidth: 20, textAlign: 'right' }}>
                  {it.locked ? 0 : v ?? '—'}
                </span>
              </div>
              <ScaleControl
                label={it.label}
                value={v}
                disabled={it.locked}
                onChange={(n) => setTrackerItem(field.id, it.id, n)}
              />
              {it.locked && <span className="text-xs text-muted">{ptBR.tracker.locked}</span>}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-muted">{ptBR.tracker.scaleHint}</p>
    </div>
  );
}
