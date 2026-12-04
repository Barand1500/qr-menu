import { useEffect, useMemo, useState } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { formatMoney } from '@/lib/api';
import {
  blockedOptionIds,
  computePreviewUnitPrice,
  defaultSelections,
  effectiveMultiMaxTotalQty,
  groupSelectedQty,
  minSelectionQty,
  sanitizeSelections,
  visibleOptionGroups,
  type ProductOptionGroup,
  type SelectionMap,
} from '@/lib/productOptions';

function optionPriceLabel(
  group: ProductOptionGroup,
  price: number,
  currency?: { code?: string; symbol?: string } | null,
) {
  if (group.pricing === 'replace') return formatMoney(price, currency);
  if (price < 0) return `−${formatMoney(-price, currency)}`;
  if (price > 0) return `+${formatMoney(price, currency)}`;
  return null;
}

/** Ürün seçenekleri: tüm gruplar alt alta, seçim yapıldıkça fiyat üstteki sayfaya iletilir. */
export default function SiparisProductOptions({
  groups,
  basePrice,
  currency,
  onChange,
}: {
  groups: ProductOptionGroup[];
  basePrice: number;
  currency?: { code?: string; symbol?: string } | null;
  onChange?: (next: { unitPrice: number; selections: SelectionMap; label: string }) => void;
}) {
  const activeGroups = useMemo(
    () =>
      groups
        .map((g) => ({
          ...g,
          options: g.options.filter((o) => o.isActive !== false),
        }))
        .filter((g) => g.options.length > 0)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)),
    [groups],
  );

  const [selections, setSelections] = useState<SelectionMap>(() => defaultSelections(activeGroups));

  useEffect(() => {
    setSelections(defaultSelections(activeGroups));
  }, [activeGroups]);

  const unitPrice = computePreviewUnitPrice(basePrice, activeGroups, selections);

  const selectionLabel = useMemo(() => {
    const parts: string[] = [];
    for (const g of activeGroups) {
      for (const p of selections[g.id] || []) {
        const opt = g.options.find((o) => o.id === p.optionId);
        if (!opt) continue;
        parts.push(p.qty > 1 ? `${opt.name} ×${p.qty}` : opt.name);
      }
    }
    return parts.join(', ');
  }, [activeGroups, selections]);

  useEffect(() => {
    onChange?.({ unitPrice, selections, label: selectionLabel });
  }, [unitPrice, selections, selectionLabel, onChange]);

  if (!activeGroups.length) return null;

  function patch(next: SelectionMap) {
    setSelections(sanitizeSelections(activeGroups, next));
  }

  return (
    <section className="pd-opts" aria-label="Ürün seçenekleri">
      {visibleOptionGroups(activeGroups, selections).map((g, groupIndex) => {
        const picks = selections[g.id] || [];
        const blocked = blockedOptionIds(activeGroups, selections);
        const label = (
          <div className="pd-opts__label">
            <span className="pd-opts__step" aria-hidden>
              {groupIndex + 1}
            </span>
            <h3>{g.name}</h3>
            {g.required ? <small>Zorunlu</small> : null}
          </div>
        );
        const minQty = g.type === 'single' ? 0 : minSelectionQty(g);
        const limitHint = (maxQty: number, chosen: number) =>
          minQty > 0 || maxQty > 0 ? (
            <p className="pd-opts__hint">
              {[minQty > 0 && `En az ${minQty}`, maxQty > 0 && `En fazla ${maxQty}`, chosen > 0 && `seçilen ${chosen}`].filter(Boolean).join(' · ')}
            </p>
          ) : null;

        if (g.type === 'single' || g.type === 'choice') {
          const single = g.type === 'single';
          const visible = g.options.filter((o) =>
            single ? !blocked.has(o.id) || picks[0]?.optionId === o.id : !blocked.has(o.id),
          );
          return (
            <div key={g.id} className="pd-opts__group" data-opt-group={g.id}>
              {label}
              {single ? null : limitHint(g.maxTotalQty, new Set(picks.map((x) => x.optionId)).size)}
              <div
                className="pd-opts__chips"
                role={single ? 'radiogroup' : 'group'}
                aria-label={g.name}
              >
                {single && !g.required ? (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!picks.length}
                    className={`pd-opts__chip${!picks.length ? ' is-on' : ''}`}
                    onClick={() => {
                      const next = { ...selections };
                      delete next[g.id];
                      patch(next);
                    }}
                  >
                    <span>Seçilmedi</span>
                  </button>
                ) : null}
                {visible.map((o) => {
                  const on = single
                    ? picks[0]?.optionId === o.id
                    : picks.some((x) => x.optionId === o.id);
                  const priceText = optionPriceLabel(g, o.price, currency);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      role={single ? 'radio' : undefined}
                      aria-checked={single ? on : undefined}
                      aria-pressed={single ? undefined : on}
                      className={`pd-opts__chip${on ? ' is-on' : ''}`}

                      onClick={() => {
                        if (single) {
                          patch({ ...selections, [g.id]: [{ optionId: o.id, qty: 1 }] });
                          return;
                        }
                        const nextPicks = on
                          ? picks.filter((x) => x.optionId !== o.id)
                          : [...picks, { optionId: o.id, qty: 1 }];
                        const next = { ...selections };
                        if (nextPicks.length) next[g.id] = nextPicks;
                        else delete next[g.id];
                        patch(next);
                      }}
                    >
                      <span>
                        {o.name}
                      </span>
                      {priceText ? <small>{priceText}</small> : null}
                      {on ? (
                        <i aria-hidden>
                          <Check size={12} strokeWidth={3} />
                        </i>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        }

        const groupQty = groupSelectedQty(selections, g.id);
        const maxQty = effectiveMultiMaxTotalQty(activeGroups, selections, g);
        const visible = g.options.filter((o) => !blocked.has(o.id));
        // Grupta adetli (#) işaretli seçenek varsa yalnızca onlar sayaçlı; diğerleri tek dokunuşla seçilir
        const anyQuantitative = g.options.some((o) => o.quantitative === true);

        return (
          <div key={g.id} className="pd-opts__group" data-opt-group={g.id}>
            {label}
            {limitHint(maxQty, groupQty)}
            <ul className="pd-opts__multi">
              {visible.map((o) => {
                const cur = picks.find((x) => x.optionId === o.id);
                const q = cur?.qty || 0;
                const priceText = optionPriceLabel(g, o.price, currency);
                return (
                  <li
                    key={o.id}
                    className={`pd-opts__row${q > 0 ? ' is-on' : ''}`}

                  >
                    <div className="pd-opts__row-copy">
                      <strong>
                        {o.name}
                      </strong>
                      {priceText ? <span>{priceText}</span> : null}
                    </div>
                    {!(anyQuantitative ? o.quantitative === true : o.quantitative !== false) ? (
                      <button
                        type="button"
                        className={`pd-opts__tick${q > 0 ? ' is-on' : ''}`}
                        aria-pressed={q > 0}
                        aria-label={o.name}
                        disabled={q === 0 && maxQty > 0 && groupQty >= maxQty}
                        onClick={() => {
                          const next = { ...selections };
                          if (q > 0) {
                            const rest = picks.filter((x) => x.optionId !== o.id);
                            if (rest.length) next[g.id] = rest;
                            else delete next[g.id];
                          } else next[g.id] = [...picks, { optionId: o.id, qty: 1 }];
                          patch(next);
                        }}
                      >
                        <Check size={16} strokeWidth={3} />
                      </button>
                    ) : (
                    <div className="pd-opts__stepper">
                      <button
                        type="button"
                        aria-label={`${o.name} azalt`}
                        disabled={q <= 0}
                        onClick={() => {
                          const next = { ...selections };
                          if (q <= 1) {
                            const rest = picks.filter((x) => x.optionId !== o.id);
                            if (rest.length) next[g.id] = rest;
                            else delete next[g.id];
                          } else {
                            next[g.id] = picks.map((x) =>
                              x.optionId === o.id ? { ...x, qty: q - 1 } : x,
                            );
                          }
                          patch(next);
                        }}
                      >
                        <Minus size={16} />
                      </button>
                      <em>{q}</em>
                      <button
                        type="button"
                        aria-label={`${o.name} artır`}
                        disabled={q >= 99 || (o.quantitative === false && q > 0) || (maxQty > 0 && groupQty >= maxQty)}
                        onClick={() => {
                          if (maxQty > 0 && groupQty >= maxQty) return;
                          const next = { ...selections };
                          if (q === 0) next[g.id] = [...picks, { optionId: o.id, qty: 1 }];
                          else {
                            next[g.id] = picks.map((x) =>
                              x.optionId === o.id ? { ...x, qty: q + 1 } : x,
                            );
                          }
                          patch(next);
                        }}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
