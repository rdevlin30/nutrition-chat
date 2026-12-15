'use client';

import { useRef } from 'react';

interface Props {
  value: number | null;
  onChange: (v: number) => void;
  label: string; // accessible name
  disabled?: boolean;
}

/**
 * 0..10 segmented control implemented as an accessible radiogroup with
 * roving tabindex + arrow-key navigation. "Nothing selected" (value null)
 * is distinct from 0. Compact so eleven options fit at 320px.
 */
export function ScaleControl({ value, onChange, label, disabled }: Props) {
  const groupRef = useRef<HTMLDivElement>(null);
  const nums = Array.from({ length: 11 }, (_, i) => i);

  const focusIndex = (i: number) => {
    const clamped = Math.max(0, Math.min(10, i));
    const btn = groupRef.current?.querySelectorAll<HTMLButtonElement>('[role=radio]')[clamped];
    btn?.focus();
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (disabled) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = Math.min(10, i + 1);
      onChange(n);
      focusIndex(n);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const n = Math.max(0, i - 1);
      onChange(n);
      focusIndex(n);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(0);
      focusIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(10);
      focusIndex(10);
    }
  };

  // roving tabindex: focus lands on the selected value, else 0
  const tabTarget = value ?? 0;

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className="flex gap-[3px] py-1"
    >
      {nums.map((n) => {
        const selected = value === n;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${n}`}
            disabled={disabled}
            tabIndex={n === tabTarget ? 0 : -1}
            onClick={() => !disabled && onChange(n)}
            onKeyDown={(e) => onKey(e, n)}
            className="rounded-lg font-semibold transition-colors disabled:opacity-50"
            style={{
              // Equal columns that fill the row — all 11 stay visible at 320px,
              // capped so they don't balloon on wide screens.
              flex: '1 1 0',
              minWidth: 0,
              maxWidth: 40,
              height: 40,
              fontSize: 'clamp(12px, 3.3vw, 15px)',
              border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
              background: selected
                ? 'var(--primary)'
                : n === 0
                  ? 'var(--surface-2)'
                  : 'var(--surface)',
              color: selected ? 'var(--primary-fg)' : 'var(--foreground)',
            }}
          >
            {n}
          </button>
        );
      })}
    </div>
  );
}
