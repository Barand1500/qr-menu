import { useEffect, useId, useRef, useState, type ComponentProps } from 'react';
import { TranslatableTextarea } from '@/components/TranslatableField';
import { api } from '@/lib/api';
import { nameKey, parseIngredientsList, type IngredientPool } from '@/lib/ingredientPool';

type Props = ComponentProps<typeof TranslatableTextarea> & { suggestionsEnabled: boolean };

export default function IngredientSuggestionsField({ suggestionsEnabled, value, onChange, onFocus, ...props }: Props) {
  const [pool, setPool] = useState<IngredientPool['items']>([]);
  const [caret, setCaret] = useState(0);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const textarea = useRef<HTMLTextAreaElement | null>(null);
  const listId = useId();

  useEffect(() => {
    if (!suggestionsEnabled) return;
    let active = true;
    api<IngredientPool>('/api/admin/settings/ingredient-pool')
      .then((data) => { if (active) setPool(data?.items ?? []); })
      .catch(() => { if (active) setPool([]); });
    return () => { active = false; };
  }, [suggestionsEnabled]);

  const start = value.slice(0, caret).lastIndexOf(',') + 1;
  const nextComma = value.indexOf(',', caret);
  const end = nextComma < 0 ? value.length : nextComma;
  const query = nameKey(value.slice(start, caret));
  const existing = new Set(parseIngredientsList(value.slice(0, start) + value.slice(end)).map(nameKey));
  const matches = open && suggestionsEnabled && query.length >= 2
    ? pool.filter(({ name }) => {
        const key = nameKey(name);
        return key !== query && !existing.has(key) && key.includes(query);
      }).sort((a, b) => Number(nameKey(b.name).startsWith(query)) - Number(nameKey(a.name).startsWith(query))).slice(0, 3)
    : [];
  const activeIndex = Math.min(selected, matches.length - 1);

  function accept(name: string) {
    const prefix = value.slice(0, start) + (start ? ' ' : '');
    const suffix = nextComma < 0 ? ', ' : value.slice(end);
    const position = prefix.length + name.length + (nextComma < 0 ? 2 : 0);
    onChange(prefix + name + suffix);
    setOpen(false);
    setCaret(position);
    requestAnimationFrame(() => {
      if (textarea.current === document.activeElement) textarea.current?.setSelectionRange(position, position);
    });
  }

  return (
    <div className="pe-ingredient-suggestions">
      <TranslatableTextarea
        {...props}
        value={value}
        onChange={(next) => {
          onChange(next);
          setCaret(textarea.current?.selectionStart ?? next.length);
          setSelected(0);
          setOpen(true);
        }}
        onFocus={(event) => {
          textarea.current = event.currentTarget;
          onFocus?.(event);
        }}
        onBlur={() => setOpen(false)}
        onSelect={(event) => {
          setCaret(event.currentTarget.selectionStart);
          setSelected(0);
        }}
        aria-autocomplete={suggestionsEnabled ? 'list' : undefined}
        aria-controls={matches.length ? listId : undefined}
        aria-activedescendant={activeIndex >= 0 ? listId + '-' + activeIndex : undefined}
        onKeyDown={(event) => {
          if (!matches.length || event.nativeEvent.isComposing) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          } else if (event.key === 'Tab' && !event.shiftKey) {
            event.preventDefault();
            accept(matches[activeIndex].name);
          } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            setSelected((activeIndex + step + matches.length) % matches.length);
          }
        }}
      />
      {matches.length > 0 && (
        <div className="pe-ingredient-suggestions__list" id={listId} role="listbox" aria-label="İçerik havuzu önerileri">
          {matches.map((item, index) => (
            <button
              key={item.id}
              id={listId + '-' + index}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              tabIndex={-1}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => accept(item.name)}
            >
              <span>{item.name}</span>
              {index === activeIndex && <kbd aria-hidden="true">Tab</kbd>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
