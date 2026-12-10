import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, Plus } from 'lucide-react';

type Option = { id: number; name: string };
const norm = (s: string) => s.toLocaleLowerCase('tr').trim();

/**
 * Ürün penceresindeki kategori seçici: yazdıkça süzülen, içten kayan liste;
 * en altta sabit "Yeni kategori" satırı (pencereden çıkmadan ekler).
 */
export default function CategoryCombobox({
  value,
  options,
  disabled,
  onChange,
  onCreate,
}: {
  value: string;
  options: Option[];
  disabled?: boolean;
  onChange: (id: string) => void;
  onCreate?: (name: string) => Promise<number | null>;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [draft, setDraft] = useState('');
  const [creating, setCreating] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const selected = options.find((o) => String(o.id) === value);
  const q = norm(query);
  const visible = q ? options.filter((o) => norm(o.name).includes(q)) : options;

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const index = Math.max(0, visible.findIndex((o) => String(o.id) === value));
    setActive(index);
    list.current
      ?.querySelector<HTMLElement>(`[data-index="${index}"]`)
      ?.scrollIntoView({ block: 'nearest' });
    // yalnızca açılışta seçili satıra kaydır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    list.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  function close() {
    setOpen(false);
    setQuery('');
  }
  function pick(option: Option) {
    onChange(String(option.id));
    close();
    input.current?.blur();
  }
  async function create() {
    const name = draft.trim();
    if (!name || !onCreate || creating) return;
    setCreating(true);
    try {
      const newId = await onCreate(name);
      if (newId != null) {
        onChange(String(newId));
        setDraft('');
        close();
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div
      ref={root}
      onBlurCapture={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) close();
      }}
      className={`pe-combo${open ? ' is-open' : ''}${disabled ? ' is-disabled' : ''}`}>
      <label className="pe-combo__field" htmlFor={`${id}-input`}>
        <span className="pe-combo__label">Kategori</span>
        <input
          ref={input}
          id={`${id}-input`}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && visible[active] ? `${id}-opt-${visible[active].id}` : undefined}
          autoComplete="off"
          disabled={disabled}
          value={open ? query : selected?.name || ''}
          placeholder={open ? selected?.name || 'Kategori ara' : 'Kategori seçin'}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              if (!open) return setOpen(true);
              const step = e.key === 'ArrowDown' ? 1 : -1;
              setActive((i) => Math.min(visible.length - 1, Math.max(0, i + step)));
            } else if (e.key === 'Enter' && open) {
              e.preventDefault();
              if (visible[active]) pick(visible[active]);
            } else if (e.key === 'Escape' && open) {
              e.preventDefault();
              e.stopPropagation();
              close();
            }
          }}
        />
        <ChevronDown size={18} className="pe-combo__chevron" aria-hidden="true" />
      </label>
      {open && (
        <div className="pe-combo__pop">
          <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Kategoriler" className="pe-combo__list">
            {visible.map((o, i) => {
              const isSelected = String(o.id) === value;
              return (
                <li
                  key={o.id}
                  id={`${id}-opt-${o.id}`}
                  data-index={i}
                  role="option"
                  aria-selected={isSelected}
                  className={`pe-combo__opt${i === active ? ' is-active' : ''}${isSelected ? ' is-selected' : ''}`}
                  onPointerDown={(e) => e.preventDefault()}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => pick(o)}
                >
                  <span>{o.name}</span>
                  {isSelected && <Check size={16} aria-hidden="true" />}
                </li>
              );
            })}
            {!visible.length && <li className="pe-combo__empty">“{query}” bulunamadı</li>}
          </ul>
          {onCreate && (
            <div className="pe-combo__new">
              <input
                aria-label="Yeni kategori adı"
                placeholder="Yeni kategori adı…"
                maxLength={200}
                value={draft}
                disabled={creating}
                onFocus={() => {
                  if (!draft && q && !visible.length) setDraft(query);
                }}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void create();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    close();
                  }
                }}
              />
              <button
                type="button"
                aria-label="Kategoriyi ekle"
                title="Ekle"
                disabled={!draft.trim() || creating}
                onClick={() => void create()}
              >
                <Plus size={18} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
