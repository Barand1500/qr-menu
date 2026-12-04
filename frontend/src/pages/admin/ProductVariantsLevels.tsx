import { useMemo, useState } from 'react';
import { Check, Hash, Plus, Trash2 } from 'lucide-react';
import { formatMoney } from '@/lib/api';
import {
  defaultSelections,
  emptyGroup,
  emptyOption,
  type ProductOption,
  type ProductOptionGroup,
} from '@/lib/productOptions';

type LevelKey = 'level1' | 'level2' | 'options';

type Props = {
  groups: ProductOptionGroup[];
  readOnly?: boolean;
  basePrice?: number;
  currency?: Parameters<typeof formatMoney>[1];
  onUpdateGroups: (next: ProductOptionGroup[]) => void;
};

const STEPS: {
  key: LevelKey;
  title: string;
  hint: string;
  mode: string;
}[] = [
  {
    key: 'level1',
    title: '1. Seviye',
    hint: 'Tek seçim — örn. açık / kapalı çay',
    mode: 'Tek seçim',
  },
  {
    key: 'level2',
    title: '2. Seviye',
    hint: 'Tek seçim — örn. şekerli / şekersiz',
    mode: 'Tek seçim',
  },
  {
    key: 'options',
    title: 'Seçenekler',
    hint: 'Çoklu seçim — ekstra ne istenirse',
    mode: 'Çoklu seçim',
  },
];


function partitionGroups(groups: ProductOptionGroup[]) {
  const singles = groups
    .filter((g) => g.type === 'single' && !g.parentOptionId)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const extras = groups
    .filter((g) => g.type !== 'single' && !g.parentOptionId)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);
  return {
    level1: singles[0] || null,
    level2: singles[1] || null,
    leftoverSingles: singles.slice(2),
    branches: groups.filter((g) => g.parentOptionId),
    extras,
  };
}

function rebuildGroups(
  level1: ProductOptionGroup | null,
  level2: ProductOptionGroup | null,
  extras: ProductOptionGroup[],
  leftoverSingles: ProductOptionGroup[] = []
) {
  return [level1, level2, ...leftoverSingles, ...extras]
    .filter((g): g is ProductOptionGroup => g != null)
    .map((g, i) => ({
      ...g,
      sortOrder: i,
    }));
}

function countNamed(opts: ProductOption[] | undefined) {
  return (opts || []).filter((o) => o.name.trim()).length;
}

/** Boş hayalet grubu state'e yazma — seçenek veya başlık yoksa at */
function keepGroup(
  g: ProductOptionGroup | null | undefined,
  existed: boolean
): ProductOptionGroup | null {
  if (!g) return null;
  if (existed) return g;
  if (g.options.length > 0 || g.name.trim()) return g;
  return null;
}

function formatPriceDifference(price: number, pricing: ProductOptionGroup['pricing'], basePrice: number, currency: Props['currency']) {
  // Older imported rows can contain a replacement total. Show its effect without changing stored prices.
  const difference = pricing === 'replace' ? Math.round((price - basePrice) * 100) / 100 : price;
  return (difference > 0 ? '+' : difference < 0 ? '−' : '') + formatMoney(Math.abs(difference), currency);
}

function PriceDifferenceInput({ value, symbol, onChange }: { value: number; symbol: string; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const display = (value > 0 ? '+' : '') + String(value).replace('.', ',');
  return (
    <label className="pv-levels__price">
      <input
        type="text"
        inputMode="text"
        aria-label="Fiyat farkı"
        value={draft ?? display}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={() => setDraft(null)}
        onChange={(event) => {
          const next = event.target.value;
          if (!/^[+-]?\d*(?:[.,]\d{0,2})?$/.test(next)) return;
          setDraft(next);
          const amount = Number(next.replace(',', '.'));
          if (Number.isFinite(amount)) onChange(amount);
        }}
      />
      <em>{symbol}</em>
    </label>
  );
}

function OptionRows({
  options,
  namePlaceholder,
  pricing,
  readOnly,
  currency,
  basePrice,
  onPatch,
  onRemove,
  qtyToggle = false,
}: {
  qtyToggle?: boolean;
  options: ProductOption[];
  namePlaceholder: string;
  pricing: 'replace' | 'add';
  readOnly: boolean;
  currency: Props['currency'];
  basePrice: number;
  onPatch: (oi: number, patch: Partial<ProductOption>) => void;
  onRemove: (oi: number) => void;
}) {
  if (!options.length) {
    return (
      <div className="pv-levels__opt-empty">
        Henüz seçenek yok.{!readOnly && ' Aşağıdan ekleyebilirsin.'}
      </div>
    );
  }

  return (
    <div className="pv-levels__opts">
      <div className="pv-levels__opt-head" aria-hidden>
        <span>Ad</span>
        <span>Fiyat farkı</span>
        {!readOnly && <span />}
      </div>
      {options.map((o, oi) => (
        <div key={o.id} className="pv-levels__opt">
          <input
            aria-label="Seçenek adı"
            readOnly={readOnly}
            value={o.name}
            onChange={(e) => onPatch(oi, { name: e.target.value })}
            placeholder={namePlaceholder}
          />
          {readOnly ? (
            <span className="pv-levels__price pv-levels__price-difference">
              {formatPriceDifference(o.price, pricing, basePrice, currency)}
            </span>
          ) : (
            <PriceDifferenceInput value={o.price} symbol={currency?.symbol ?? '₺'} onChange={(price) => onPatch(oi, { price })} />
          )}
          {!readOnly ? (
            <div className="pv-levels__opt-actions">
              {qtyToggle && (
                <button
                  type="button"
                  className="pv-levels__default"
                  aria-label="Adetli (miktarlı) seçim"
                  aria-pressed={Boolean(o.quantitative)}
                  title="Adetli: müşteri birden fazla ekleyebilir"
                  onClick={() => onPatch(oi, { quantitative: !o.quantitative })}
                >
                  <Hash size={15} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="pv-levels__default"
                aria-label="Varsayılan seçim"
                aria-pressed={Boolean(o.isDefault)}
                title="Varsayılan seçim"
                onClick={() => onPatch(oi, { isDefault: !o.isDefault })}
              >
                <Check size={15} aria-hidden="true" />
              </button>
              <button type="button" className="pv-levels__opt-del" onClick={() => onRemove(oi)} aria-label="Sil">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : o.isDefault ? (
            <span className="pv-levels__default-mark" title="Varsayılan seçim">
              <Check size={15} aria-label="Varsayılan seçim" />
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export default function ProductVariantsLevels({ groups, readOnly = false, basePrice = 0, currency, onUpdateGroups }: Props) {
  const [branchId, setBranchId] = useState('');
  const [extraId, setExtraId] = useState('');
  const [active, setActive] = useState<LevelKey>('level1');

  const parts = useMemo(() => partitionGroups(groups), [groups]);

  const parentOptions = parts.level1?.options.filter((o) => o.name.trim()) ?? [];
  const readOnlySecondLevels = readOnly
    ? [parts.level2, ...parts.leftoverSingles, ...parts.branches].filter((group): group is ProductOptionGroup => group !== null)
    : [];
  const branchChoices = readOnly ? readOnlySecondLevels.map((group) => {
    const parent = parentOptions.find((option) => option.id === group.parentOptionId);
    return { id: group.id, name: parent ? parent.name + ' · ' + group.name : group.name };
  }) : [
    ...(parts.level2 ? [{ id: '', name: parts.level2.name || 'Bağımsız seçim' }] : []),
    ...parentOptions,
  ];
  const currentParent = branchChoices.find((o) => o.id === branchId) ?? branchChoices[0];
  const level2 = readOnly
    ? readOnlySecondLevels.find((group) => group.id === currentParent?.id) ?? null
    : currentParent?.id
    ? parts.branches.find((g) => g.parentOptionId === currentParent.id) ?? null
    : parts.level2;

  function ensureLevel1(): ProductOptionGroup {
    if (parts.level1) return parts.level1;
    return emptyGroup({
      type: 'single',
      name: '1. Seviye',
      pricing: 'add',
      required: true,
      options: [],
    });
  }

  function ensureLevel2(): ProductOptionGroup {
    if (level2) return level2;
    return emptyGroup({
      type: 'single',
      name: currentParent?.id ? currentParent.name : '2. Seviye',
      parentOptionId: currentParent?.id || undefined,
      pricing: 'add',
      required: Boolean(currentParent?.id),
      options: [],
    });
  }

  function ensurePrimaryExtra(): ProductOptionGroup {
    if (parts.extras[0]) return parts.extras[0];
    return emptyGroup({
      type: 'multi',
      name: 'Seçenekler',
      pricing: 'add',
      required: false,
      options: [],
    });
  }

  function commit(
    nextL1: ProductOptionGroup | null,
    nextL2: ProductOptionGroup | null,
    nextExtras: ProductOptionGroup[],
    nextBranches = parts.branches
  ) {
    if (readOnly) return;
    const mainGroups = [nextL1, nextL2, ...parts.leftoverSingles];
    const parentIds = new Set(mainGroups.flatMap((group) => group?.options.map((option) => option.id) ?? []));
    const linkedGroups = nextBranches.filter((group) => group.parentOptionId && parentIds.has(group.parentOptionId));
    onUpdateGroups(
      rebuildGroups(
        keepGroup(nextL1, !!parts.level1),
        keepGroup(nextL2, !!parts.level2),
        nextExtras
          .map((g, i) => keepGroup(g, !!parts.extras[i]))
          .filter((g): g is ProductOptionGroup => g != null),
        [...parts.leftoverSingles, ...linkedGroups]
      )
    );
  }

  function patchLevel1(patch: Partial<ProductOptionGroup>) {
    commit({ ...ensureLevel1(), ...patch }, parts.level2, parts.extras);
  }

  function patchLevel2(patch: Partial<ProductOptionGroup>) {
    const next = { ...ensureLevel2(), ...patch };
    if (!next.parentOptionId) {
      commit(parts.level1, next, parts.extras);
      return;
    }
    commit(parts.level1, parts.level2, parts.extras, [
      ...parts.branches.filter((g) => g.parentOptionId !== next.parentOptionId),
      next,
    ]);
  }

  function patchExtra(gi: number, patch: Partial<ProductOptionGroup>) {
    if (parts.extras.length) {
      commit(
        parts.level1,
        parts.level2,
        parts.extras.map((g, i) => (i === gi ? { ...g, ...patch } : g))
      );
      return;
    }
    if (gi !== 0) return;
    commit(parts.level1, parts.level2, [{ ...ensurePrimaryExtra(), ...patch }]);
  }

  function patchOption(
    which: 'level1' | 'level2' | 'extra',
    oi: number,
    patch: Partial<ProductOption>,
    extraGi = 0
  ) {
    const update = (group: ProductOptionGroup) => group.options.map((option, index) => {
      if (index === oi) return { ...option, ...patch };
      return group.type === 'single' && patch.isDefault && option.isDefault
        ? { ...option, isDefault: false }
        : option;
    });
    if (which === 'level1') {
      const g = ensureLevel1();
      patchLevel1({
        options: update(g),
      });
      return;
    }
    if (which === 'level2') {
      const g = ensureLevel2();
      patchLevel2({
        options: update(g),
      });
      return;
    }
    const base = parts.extras.length ? parts.extras : [ensurePrimaryExtra()];
    const g = base[extraGi];
    if (!g) return;
    const options = update(g);
    patchExtra(extraGi, {
      options,
      ...('quantitative' in patch && { type: options.some((o) => o.quantitative) ? 'multi' : 'choice' }),
    });
  }

  function addOption(which: 'level1' | 'level2' | 'extra', extraGi = 0) {
    if (which === 'level1') {
      const g = ensureLevel1();
      patchLevel1({ options: [...g.options, emptyOption({ name: '' })] });
      setActive('level1');
      return;
    }
    if (which === 'level2') {
      const g = ensureLevel2();
      patchLevel2({ options: [...g.options, emptyOption({ name: '' })] });
      setActive('level2');
      return;
    }
    const base = parts.extras.length ? parts.extras : [ensurePrimaryExtra()];
    const idx = base[extraGi] ? extraGi : 0;
    const g = base[idx];
    patchExtra(idx, { options: [...g.options, emptyOption({ name: '' })] });
    setActive('options');
  }

  function removeOption(which: 'level1' | 'level2' | 'extra', oi: number, extraGi = 0) {
    if (which === 'level1') {
      const nextOpts = ensureLevel1().options.filter((_, i) => i !== oi);
      if (!nextOpts.length && parts.level1) {
        // Son seçenek silindi — grubu state'ten kaldır (kayıt engeli olmasın)
        commit(null, parts.level2, parts.extras);
        return;
      }
      patchLevel1({ options: nextOpts });
      return;
    }
    if (which === 'level2') {
      const nextOpts = ensureLevel2().options.filter((_, i) => i !== oi);
      if (!nextOpts.length && level2) {
        commit(parts.level1, level2.parentOptionId ? parts.level2 : null, parts.extras,
          parts.branches.filter((g) => g.id !== level2.id));
        return;
      }
      patchLevel2({ options: nextOpts });
      return;
    }
    const base = parts.extras.length ? parts.extras : [];
    const g = base[extraGi];
    if (!g) return;
    const nextOpts = g.options.filter((_, i) => i !== oi);
    if (!nextOpts.length) {
      const extras = base.filter((_, i) => i !== extraGi);
      commit(parts.level1, parts.level2, extras);
      return;
    }
    patchExtra(extraGi, { options: nextOpts });
  }

  function addExtraGroup() {
    const group = emptyGroup({ type: 'choice', name: '', pricing: 'add', required: false, options: [emptyOption({ name: '' })] });
    commit(parts.level1, parts.level2, [...parts.extras, group]);
    setExtraId(group.id);
    setActive('options');
  }

  function removeExtraGroup(gi: number) {
    commit(parts.level1, parts.level2, parts.extras.filter((_, i) => i !== gi));
    setExtraId('');
  }

  const level1 = parts.level1;
  const extraIndex = Math.max(0, parts.extras.findIndex((g) => g.id === extraId));
  const primaryExtra = parts.extras[extraIndex] || null;

  const counts: Record<LevelKey, number> = {
    level1: countNamed(level1?.options),
    level2: readOnly
      ? readOnlySecondLevels.reduce((n, g) => n + countNamed(g.options), 0)
      : countNamed(parts.level2?.options) + parts.branches.reduce((n, g) => n + countNamed(g.options), 0),
    options: parts.extras.reduce((n, g) => n + countNamed(g.options), 0),
  };

  const stepMeta = STEPS.find((s) => s.key === active)!;
  const previewParent = active === 'level2' && !readOnly ? currentParent?.id : undefined;
  const previewSelections = defaultSelections(groups.map((group) => ({
    ...group,
    options: group.options
      .filter((option) => option.name.trim())
      .map((option) => (previewParent && group.id === level1?.id ? { ...option, isDefault: option.id === previewParent } : option)),
  })));

  return (
    <div className={`pv-levels__editor${readOnly ? ' is-readonly' : ''}`}>
        <nav className="pv-levels__tabs" aria-label="Seviyeler">
          {STEPS.map((s) => (
            <button
              key={s.key}
              type="button"
              className={`pv-levels__tab${active === s.key ? ' is-active' : ''}`}
              aria-pressed={active === s.key}
              onClick={() => setActive(s.key)}
            >
              <span className="pv-levels__tab-title">{s.title}</span>
              <em>{counts[s.key]}</em>
            </button>
          ))}
        </nav>

        <div className="pv-levels__workspace">
          <section className="pv-levels__board">
            <header className="pv-levels__board-head">
              <div>
                <h3>{stepMeta.title}</h3>
                <p>{stepMeta.hint}</p>
              </div>
              <span className="pv-levels__mode">{stepMeta.mode}</span>
            </header>

            {active === 'level1' ? (
              <>
                <label className="pv-levels__field">
                  <span>Başlık</span>
                  <input
                    readOnly={readOnly}
                    value={level1?.name ?? ''}
                    onChange={(e) => patchLevel1({ name: e.target.value })}
                    placeholder="1. Seviye"
                  />
                </label>
                <OptionRows
                  readOnly={readOnly}
                  currency={currency}
                  basePrice={basePrice}
                  options={level1?.options || []}
                  namePlaceholder="Örn. Açık çay"
                  pricing={level1?.pricing === 'add' ? 'add' : 'replace'}
                  onPatch={(oi, patch) => patchOption('level1', oi, patch)}
                  onRemove={(oi) => removeOption('level1', oi)}
                />
                {!readOnly && <button
                  type="button"
                  className="pv-levels__add"
                  onClick={() => addOption('level1')}
                >
                  <Plus className="w-4 h-4" />
                  Ekle
                </button>}
              </>
            ) : null}

            {active === 'level2' && !currentParent ? (
              <p className="pv-levels__opt-empty">{readOnly ? 'Henüz seçenek yok.' : 'Önce 1. seviyeye bir seçenek ekleyin.'}</p>
            ) : null}

            {active === 'level2' && currentParent ? (
              <>
                {branchChoices.length ? (
                  <label className="pv-levels__field">
                    <span>{readOnly ? 'Seçenek grubu' : '1. seviye seçeneği'}</span>
                    <select value={currentParent?.id ?? ''} onChange={(e) => setBranchId(e.target.value)}>
                      {branchChoices.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                  </label>
                ) : null}
                <label className="pv-levels__field">
                  <span>Başlık</span>
                  <input
                    readOnly={readOnly}
                    value={level2?.name ?? ''}
                    onChange={(e) => patchLevel2({ name: e.target.value })}
                    placeholder="2. Seviye"
                  />
                </label>
                <OptionRows
                  readOnly={readOnly}
                  currency={currency}
                  basePrice={basePrice}
                  options={level2?.options || []}
                  namePlaceholder="Örn. Şekerli"
                  pricing={level2?.pricing === 'add' ? 'add' : 'replace'}
                  onPatch={(oi, patch) => patchOption('level2', oi, patch)}
                  onRemove={(oi) => removeOption('level2', oi)}
                />
                {!readOnly && <button
                  type="button"
                  className="pv-levels__add"
                  onClick={() => addOption('level2')}
                >
                  <Plus className="w-4 h-4" />
                  Ekle
                </button>}
              </>
            ) : null}

            {active === 'options' ? (
              <>
                {(parts.extras.length > 1 || !readOnly) && (
                  <div className="pv-levels__groups" role="group" aria-label="Seçenek grupları">
                    {parts.extras.map((g, i) => (
                      <button key={g.id} type="button" aria-pressed={i === extraIndex} onClick={() => setExtraId(g.id)}>
                        {g.name.trim() || 'Adsız grup'}
                      </button>
                    ))}
                    {!readOnly && (
                      <button type="button" className="is-add" onClick={addExtraGroup}>
                        <Plus size={15} aria-hidden="true" /> Grup
                      </button>
                    )}
                  </div>
                )}
                <div className="pv-levels__group-fields">
                  <label className="pv-levels__field">
                    <span>Başlık</span>
                    <input
                      readOnly={readOnly}
                      value={primaryExtra?.name ?? ''}
                      onChange={(e) => patchExtra(extraIndex, { name: e.target.value })}
                      placeholder="Örn. Aroma, Kuruyemiş"
                    />
                  </label>
                  <label className="pv-levels__field pv-levels__max">
                    <span>En az</span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      inputMode="numeric"
                      readOnly={readOnly}
                      value={primaryExtra?.minTotalQty || ''}
                      placeholder="Yok"
                      onChange={(e) => {
                        const min = Math.max(0, Math.min(99, Math.floor(Number(e.target.value) || 0)));
                        patchExtra(extraIndex, { minTotalQty: min || undefined, required: min > 0 });
                      }}
                    />
                  </label>
                  <label className="pv-levels__field pv-levels__max">
                    <span>En fazla</span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      inputMode="numeric"
                      readOnly={readOnly}
                      value={primaryExtra?.maxTotalQty || ''}
                      placeholder="Sınırsız"
                      onChange={(e) => patchExtra(extraIndex, { maxTotalQty: Math.max(0, Math.min(99, Math.floor(Number(e.target.value) || 0))) })}
                    />
                  </label>
                  {!readOnly && primaryExtra && (
                    <button type="button" className="pv-levels__opt-del pv-levels__group-del" aria-label="Bu grubu sil" title="Bu grubu sil" onClick={() => removeExtraGroup(extraIndex)}>
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <OptionRows
                  readOnly={readOnly}
                  currency={currency}
                  basePrice={basePrice}
                  options={primaryExtra?.options || []}
                  namePlaceholder="Örn. Ekstra peynir"
                  pricing={primaryExtra?.pricing === 'replace' ? 'replace' : 'add'}
                  qtyToggle
                  onPatch={(oi, patch) => patchOption('extra', oi, patch, extraIndex)}
                  onRemove={(oi) => removeOption('extra', oi, extraIndex)}
                />
                {!readOnly && <button
                  type="button"
                  className="pv-levels__add"
                  onClick={() => addOption('extra', extraIndex)}
                >
                  <Plus className="w-4 h-4" />
                  Ekle
                </button>}
              </>
            ) : null}
          </section>

          <aside className="pv-levels__preview" aria-label="Önizleme">
            <div className="pv-levels__preview-card">
              <h3 className="pv-levels__preview-title">Seçenek önizlemesi</h3>

              {(
                [
                  { key: 'level1' as const, g: level1, fallback: '1. Seviye' },
                  { key: 'level2' as const, g: level2, fallback: '2. Seviye' },
                  ...(parts.extras.length ? parts.extras : [null]).map((g) => ({ key: 'options' as const, g, fallback: 'Seçenekler' })),
                ]
              ).map(({ key, g, fallback }) => {
                const named = (g?.options || []).filter((o) => o.name.trim());
                const selected = new Set(g ? previewSelections[g.id]?.map((pick) => pick.optionId) : []);
                return (
                  <div
                    key={g?.id ?? key}
                    className={`pv-levels__preview-block${
                      active === key && (key !== 'options' || !g || g === primaryExtra) ? ' is-focus' : ''
                    }`}
                  >
                    <span>{g?.name?.trim() || fallback}{key === 'options' && g?.minTotalQty ? ` · en az ${g.minTotalQty}` : ''}{key === 'options' && g?.maxTotalQty ? ` · en fazla ${g.maxTotalQty}` : ''}</span>
                    {named.length ? (
                      <div className="pv-levels__preview-chips">
                        {named.map((o) => (
                          <em
                            key={o.id}
                            className={selected.has(o.id) ? 'is-on' : undefined}
                          >
                            {selected.has(o.id) && <Check size={12} aria-label="Seçili" />}
                            {o.name}
                            {readOnly
                              ? ' · ' + formatPriceDifference(o.price, g?.pricing ?? 'add', basePrice, currency)
                              : o.price ? ' · ' + formatPriceDifference(o.price, 'add', basePrice, currency) : ''}
                            {o.quantitative ? ' · Adetli' : ''}
                            {readOnly && !o.isActive ? ' · Pasif' : ''}
                          </em>
                        ))}
                      </div>
                    ) : (
                      <p className="pv-levels__preview-empty">Henüz seçenek yok</p>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
    </div>
  );
}
