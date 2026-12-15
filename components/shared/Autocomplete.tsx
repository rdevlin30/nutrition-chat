'use client';

import { useEffect, useId, useRef, useState } from 'react';

export interface AutoItem {
  value: string;
  label: string;
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  onSelect?: (item: AutoItem) => void;
  getItems: (query: string) => AutoItem[] | Promise<AutoItem[]>;
  placeholder?: string;
  ariaLabel?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  disabledHint?: string;
  /** Re-run the query when the underlying data source changes (e.g. async load). */
  refreshKey?: string | number;
}

/** Accessible combobox (WAI-ARIA): arrow keys, Enter, Escape, activedescendant. */
export function Autocomplete({
  value,
  onChange,
  onSelect,
  getItems,
  placeholder,
  ariaLabel,
  inputMode,
  disabledHint,
  refreshKey,
}: Props) {
  const [items, setItems] = useState<AutoItem[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const reqRef = useRef(0);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = async (query: string) => {
    const token = ++reqRef.current;
    const result = await getItems(query);
    if (token === reqRef.current) {
      setItems(result);
      setActive(result.length ? 0 : -1);
    }
  };

  useEffect(
    () => () => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
    },
    [],
  );

  // Re-query when the async data source updates while the list is open.
  useEffect(() => {
    if (open) void load(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const choose = (item: AutoItem) => {
    if (onSelect) onSelect(item);
    else onChange(item.value);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        void load(value);
      } else setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      if (open && active >= 0 && items[active]) {
        e.preventDefault();
        choose(items[active]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }
  };

  return (
    <div className="relative">
      {/* eslint-disable-next-line jsx-a11y/role-has-required-aria-props */}
      <input
        className="input"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-label={ariaLabel}
        inputMode={inputMode}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          void load(e.target.value);
        }}
        onFocus={() => {
          setOpen(true);
          void load(value);
        }}
        onBlur={() => {
          // delay so an option click registers before closing
          blurTimer.current = setTimeout(() => setOpen(false), 120);
        }}
        onKeyDown={onKeyDown}
      />
      {open && (items.length > 0 || disabledHint) && (
        <ul
          id={listId}
          role="listbox"
          className="card absolute z-30 mt-1 max-h-60 w-full overflow-auto p-1"
          style={{ boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }}
        >
          {items.length === 0 && disabledHint ? (
            <li className="px-3 py-2 text-sm text-muted">{disabledHint}</li>
          ) : (
            items.map((item, i) => (
              <li
                key={item.value + i}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className="cursor-pointer rounded-lg px-3 py-2 text-sm"
                style={{
                  background: i === active ? 'var(--surface-2)' : 'transparent',
                }}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault(); // keep focus; prevents blur-close race
                  choose(item);
                }}
              >
                {item.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
