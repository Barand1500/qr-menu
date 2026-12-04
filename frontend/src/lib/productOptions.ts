export type OptionGroupType = 'single' | 'multi' | 'choice';
export type OptionPricingMode = 'replace' | 'add';

export type ProductOption = {
  id: string;
  name: string;
  price: number;
  quantitative?: boolean;
  isDefault?: boolean;
  isActive: boolean;
  sortOrder: number;
  excludesOptionIds: string[];
  /** Tek seçim boy/tür: seçilince ekstra gruplarına uygulanan maks (0 = özel yok) */
  limitsMultiMaxTotalQty: number;
};

export type ProductOptionGroup = {
  id: string;
  name: string;
  type: OptionGroupType;
  pricing: OptionPricingMode;
  required: boolean;
  parentOptionId?: string;
  minTotalQty?: number;
  sortOrder: number;
  /** multi: 0 = sınırsız (tür limiti yoksa) */
  maxTotalQty: number;
  options: ProductOption[];
};

export type SelectionMap = Record<string, { optionId: string; qty: number }[]>;

export function newOptionId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function emptyGroup(partial?: Partial<ProductOptionGroup>): ProductOptionGroup {
  const type = partial?.type || 'multi';
  return {
    id: newOptionId('grp'),
    name: '',
    type,
    pricing: partial?.pricing || 'add',
    required: type === 'single',
    sortOrder: 0,
    maxTotalQty: 0,
    options: [],
    ...partial,
  };
}

export function emptyOption(partial?: Partial<ProductOption>): ProductOption {
  return {
    id: newOptionId('opt'),
    name: '',
    price: 0,
    isActive: true,
    sortOrder: 0,
    excludesOptionIds: [],
    limitsMultiMaxTotalQty: 0,
    ...partial,
  };
}

export function selectionsFlat(selections: SelectionMap) {
  return Object.entries(selections).flatMap(([groupId, picks]) =>
    picks.map((p) => ({ groupId, optionId: p.optionId, qty: p.qty }))
  );
}

export function visibleOptionGroups(groups: ProductOptionGroup[], selections: SelectionMap) {
  const parentIds = new Set(groups.filter((g) => !g.parentOptionId && g.type === 'single').flatMap((g) =>
    (selections[g.id] || []).filter((p) => g.options.some((o) => o.id === p.optionId && o.isActive !== false)).map((p) => p.optionId)
  ));
  return groups.filter((g) => !g.parentOptionId || parentIds.has(g.parentOptionId));
}

export function blockedOptionIds(groups: ProductOptionGroup[], selections: SelectionMap): Set<string> {
  const selected = new Set(
    Object.values(selections)
      .flat()
      .map((p) => p.optionId)
  );
  const blocked = new Set<string>();
  for (const g of groups) {
    for (const o of g.options) {
      if (!selected.has(o.id)) continue;
      for (const hid of o.excludesOptionIds || []) {
        if (hid && hid !== o.id) blocked.add(hid);
      }
    }
  }
  return blocked;
}

export function groupSelectedQty(selections: SelectionMap, groupId: string) {
  return (selections[groupId] || []).reduce((n, p) => n + Math.max(0, p.qty || 0), 0);
}

/** Seçili boy/türden gelen ekstra üst sınırı */
export function typeLimitedMultiMax(groups: ProductOptionGroup[], selections: SelectionMap): number {
  const limits: number[] = [];
  for (const g of groups) {
    if (g.type !== 'single') continue;
    for (const p of selections[g.id] || []) {
      const opt = g.options.find((o) => o.id === p.optionId);
      const lim = Math.max(0, Number(opt?.limitsMultiMaxTotalQty) || 0);
      if (lim > 0) limits.push(lim);
    }
  }
  if (!limits.length) return 0;
  return Math.min(...limits);
}

export function effectiveMultiMaxTotalQty(
  groups: ProductOptionGroup[],
  selections: SelectionMap,
  multiGroup: ProductOptionGroup
): number {
  const fromType = typeLimitedMultiMax(groups, selections);
  if (fromType > 0) return fromType;
  return Math.max(0, Number(multiGroup.maxTotalQty) || 0);
}

export function computePreviewUnitPrice(
  basePrice: number,
  groups: ProductOptionGroup[],
  selections: SelectionMap
) {
  groups = visibleOptionGroups(groups, selections);
  let unit = Math.max(0, basePrice);
  for (const g of groups) {
    const picks = selections[g.id] || [];
    if (g.pricing !== 'replace' || !picks.length) continue;
    const opt = g.options.find((o) => o.id === picks[0].optionId);
    if (opt) unit = Math.max(0, opt.price);
  }
  for (const g of groups) {
    if (g.pricing !== 'add') continue;
    for (const p of selections[g.id] || []) {
      const opt = g.options.find((o) => o.id === p.optionId);
      if (opt) unit += opt.price * Math.max(1, p.qty || 1);
    }
  }
  return Math.max(0, Math.round(unit * 100) / 100);
}

/** Yasaklı seçimleri temizle (koşul değişince) */
export function pruneBlockedSelections(groups: ProductOptionGroup[], selections: SelectionMap) {
  let next = { ...selections };
  for (let i = 0; i < 5; i++) {
    const blocked = blockedOptionIds(groups, next);
    let changed = false;
    const cleaned: SelectionMap = {};
    for (const [gid, picks] of Object.entries(next)) {
      const kept = picks.filter((p) => !blocked.has(p.optionId));
      if (kept.length !== picks.length) changed = true;
      if (kept.length) cleaned[gid] = kept;
    }
    next = cleaned;
    if (!changed) break;
  }
  return next;
}

/** Tür limiti düşerse fazla ekstraları sondan kırp */
export function clampMultiSelectionsToMax(groups: ProductOptionGroup[], selections: SelectionMap) {
  let next: SelectionMap = { ...selections };
  for (const g of groups) {
    if (g.type === 'single') continue;
    const maxQty = g.type === 'choice' ? g.maxTotalQty : effectiveMultiMaxTotalQty(groups, next, g);
    if (maxQty <= 0) continue;
    const picks = [...(next[g.id] || [])];
    let total = picks.reduce((n, p) => n + Math.max(0, p.qty || 0), 0);
    if (total <= maxQty) continue;
    const trimmed = picks.map((p) => ({ ...p }));
    for (let i = trimmed.length - 1; i >= 0 && total > maxQty; i--) {
      const over = total - maxQty;
      const cut = Math.min(trimmed[i].qty, over);
      trimmed[i] = { ...trimmed[i], qty: trimmed[i].qty - cut };
      total -= cut;
      if (trimmed[i].qty <= 0) trimmed.splice(i, 1);
    }
    if (trimmed.length) next[g.id] = trimmed;
    else {
      const copy = { ...next };
      delete copy[g.id];
      next = copy;
    }
  }
  return next;
}

/** Start with configured defaults, while keeping the existing required-single fallback. */
export function defaultSelections(groups: ProductOptionGroup[], preferFirstSingle = false): SelectionMap {
  const picks: SelectionMap = {};
  const seed = (group: ProductOptionGroup) => {
    const active = group.options.filter((option) => option.isActive !== false);
    const marked = active.filter((option) => option.isDefault);
    const defaults = group.type === 'single'
      ? [marked[0] ?? ((group.required || group.pricing === 'replace' || (preferFirstSingle && !group.parentOptionId)) ? active[0] : undefined)]
      : marked;
    const selections = defaults
      .filter((option): option is ProductOption => option !== undefined)
      .map((option) => ({ optionId: option.id, qty: 1 }));
    if (selections.length) picks[group.id] = selections;
  };

  groups.filter((group) => !group.parentOptionId).forEach(seed);
  visibleOptionGroups(groups, picks).filter((group) => group.parentOptionId).forEach(seed);
  return sanitizeSelections(groups, picks);
}

export function sanitizeSelections(groups: ProductOptionGroup[], selections: SelectionMap) {
  const visible = visibleOptionGroups(groups, selections);
  const current = Object.fromEntries(visible.filter((g) => selections[g.id]).map((g) => [g.id, selections[g.id]]));
  const unblocked = pruneBlockedSelections(visible, current);
  const remaining = visibleOptionGroups(groups, unblocked);
  const next = Object.fromEntries(remaining.filter((g) => unblocked[g.id]).map((g) => [g.id, unblocked[g.id]]));
  for (const group of remaining) {
    if (!group.parentOptionId || group.type !== 'single' || !group.required || next[group.id]?.length) continue;
    const blocked = blockedOptionIds(remaining, next);
    const available = group.options.filter((o) => o.isActive && !blocked.has(o.id));
    const first = available.find((o) => o.isDefault) ?? available[0];
    if (first) next[group.id] = [{ optionId: first.id, qty: 1 }];
  }
  const cleaned = pruneBlockedSelections(remaining, next);
  const finalGroups = visibleOptionGroups(groups, cleaned);
  const finalSelections = Object.fromEntries(finalGroups.filter((g) => cleaned[g.id]).map((g) => [g.id, cleaned[g.id]]));
  return clampMultiSelectionsToMax(finalGroups, finalSelections);
}

/** Grubun istediği en az seçim (zorunlu = en az 1; Şefim'den gelen min) */
export function minSelectionQty(group: ProductOptionGroup) {
  return Math.max(group.required ? 1 : 0, Math.floor(Number(group.minTotalQty) || 0));
}

/** Sepete eklemeden önce: en az sınırına ulaşmamış ilk görünür grup (sunucudaki kontrolle aynı kural) */
export function selectionShortfall(groups: ProductOptionGroup[], selections: SelectionMap) {
  for (const group of visibleOptionGroups(groups, selections)) {
    const min = minSelectionQty(group);
    if (!min) continue;
    const picks = selections[group.id] || [];
    const have = group.type === 'multi'
      ? picks.reduce((n, p) => n + Math.max(0, p.qty || 0), 0)
      : new Set(picks.map((p) => p.optionId)).size;
    if (have < min) return { group, min: group.type === 'single' ? 1 : min, have };
  }
  return null;
}
