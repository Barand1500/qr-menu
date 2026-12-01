/** Ürün seçenek grupları — tek seçim, miktarlı ekstra veya çoklu düz seçim (istekler) */

export type OptionGroupType = 'single' | 'multi' | 'choice';
export type OptionPricingMode = 'replace' | 'add';

export type ProductOption = {
  id: string;
  name: string;
  price: number;
  quantitative?: boolean;
  isActive: boolean;
  sortOrder: number;
  /** Bu seçenek seçilince gizlenecek / yasaklanacak diğer seçenek id’leri */
  excludesOptionIds: string[];
  /**
   * Tek seçim (boy/tür) için: seçilince çoklu ekstra gruplarına uygulanan maks adet.
   * 0 = bu tür özel sınır koymaz (grubun kendi maxTotalQty’si kullanılır).
   */
  limitsMultiMaxTotalQty: number;
  /** Varyant stoğu: null = sınırsız (S), 0 = tükendi, >0 = kalan adet */
  stockQty: number | null;
};

export type ProductOptionGroup = {
  id: string;
  name: string;
  type: OptionGroupType;
  /** single: genelde replace; multi/choice: genelde add */
  pricing: OptionPricingMode;
  required: boolean;
  parentOptionId?: string;
  minTotalQty?: number;
  sortOrder: number;
  /** multi: toplam ekstra adet üst sınırı (0 = sınırsız) */
  maxTotalQty: number;
  options: ProductOption[];
};

export type OptionSelectionInput = {
  groupId: string;
  optionId: string;
  qty?: number;
};

function asArray(raw: unknown): unknown[] {
  return Array.isArray(raw) ? raw : [];
}

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizeOptionGroups(raw: unknown): ProductOptionGroup[] {
  return asArray(raw)
    .map((row, gi) => {
      if (!row || typeof row !== 'object') return null;
      const r = row as Record<string, unknown>;
      const type: OptionGroupType =
        r.type === 'multi' ? 'multi' : r.type === 'choice' ? 'choice' : 'single';
      const pricing: OptionPricingMode =
        r.pricing === 'add' || r.pricing === 'replace'
          ? r.pricing
          : type === 'single'
            ? 'replace'
            : 'add';
      const options = asArray(r.options)
        .map((opt, oi) => {
          if (!opt || typeof opt !== 'object') return null;
          const o = opt as Record<string, unknown>;
          const name = String(o.name || '').trim().slice(0, 80);
          if (!name) return null;
          const excludesOptionIds = asArray(o.excludesOptionIds)
            .map((id) => String(id || '').trim())
            .filter(Boolean)
            .slice(0, 40);
          const limRaw = Number(o.limitsMultiMaxTotalQty);
          const limitsMultiMaxTotalQty =
            Number.isFinite(limRaw) && limRaw > 0 ? Math.min(99, Math.floor(limRaw)) : 0;
          const stockRaw = o.stockQty;
          const stockNum = Number(stockRaw);
          const stockQty =
            stockRaw == null || stockRaw === '' || !Number.isFinite(stockNum) || stockNum < 0
              ? null
              : Math.min(999_999, Math.floor(stockNum));
          const rawPrice = Number(o.price);
          const price = Number.isFinite(rawPrice) ? Math.round(rawPrice * 100) / 100 : 0;
          return {
            id: String(o.id || newId('opt')).slice(0, 64),
            name,
            price: pricing === 'add' ? price : Math.max(0, price),
            quantitative: typeof o.quantitative === 'boolean' ? o.quantitative : undefined,
            isActive: o.isActive !== false,
            sortOrder: Number.isFinite(Number(o.sortOrder)) ? Number(o.sortOrder) : oi,
            excludesOptionIds,
            limitsMultiMaxTotalQty,
            stockQty,
          } satisfies ProductOption;
        })
        .filter(Boolean) as ProductOption[];

      const name = String(r.name || '').trim().slice(0, 80);
      if (!name) return null;

      const maxRaw = Number(r.maxTotalQty);
      const maxTotalQty =
        type !== 'single' && Number.isFinite(maxRaw) && maxRaw > 0
          ? Math.min(99, Math.floor(maxRaw))
          : 0;

      return {
        id: String(r.id || newId('grp')).slice(0, 64),
        name,
        type,
        pricing,
        parentOptionId: typeof r.parentOptionId === 'string' ? r.parentOptionId.trim().slice(0, 64) || undefined : undefined,
        required: r.required === true || (type === 'single' && r.required !== false),
        sortOrder: Number.isFinite(Number(r.sortOrder)) ? Number(r.sortOrder) : gi,
        maxTotalQty,
        minTotalQty: Math.min(99, Math.max(0, Math.floor(Number(r.minTotalQty) || 0))) || undefined,
        options: options.sort((a, b) => a.sortOrder - b.sortOrder),
      } satisfies ProductOptionGroup;
    })
    .filter(Boolean)
    .sort((a, b) => a!.sortOrder - b!.sortOrder) as ProductOptionGroup[];
}

export function activeOptionGroups(raw: unknown): ProductOptionGroup[] {
  return normalizeOptionGroups(raw)
    .map((g) => ({
      ...g,
      options: g.options.filter((o) => o.isActive),
    }))
    .filter((g) => g.options.length > 0);
}

/** Seçili boy/tür seçeneklerinden gelen ekstra üst sınırı (varsa en kısıtlayıcı) */
export function typeLimitedMultiMax(
  groups: ProductOptionGroup[],
  selections: OptionSelectionInput[]
): number {
  const byGroup = new Map<string, OptionSelectionInput[]>();
  for (const s of selections || []) {
    const gid = String(s.groupId || '');
    if (!gid) continue;
    const list = byGroup.get(gid) || [];
    list.push(s);
    byGroup.set(gid, list);
  }
  const limits: number[] = [];
  for (const g of groups) {
    if (g.type !== 'single') continue;
    const chosen = byGroup.get(g.id) || [];
    for (const c of chosen) {
      const opt = g.options.find((o) => o.id === String(c.optionId));
      const lim = Math.max(0, Number(opt?.limitsMultiMaxTotalQty) || 0);
      if (lim > 0) limits.push(lim);
    }
  }
  if (!limits.length) return 0;
  return Math.min(...limits);
}

/** Çoklu grup için geçerli maks: tür limiti varsa o, yoksa grubun maxTotalQty’si */
export function effectiveMultiMaxTotalQty(
  groups: ProductOptionGroup[],
  selections: OptionSelectionInput[],
  multiGroup: ProductOptionGroup
): number {
  const fromType = typeLimitedMultiMax(groups, selections);
  if (fromType > 0) return fromType;
  return Math.max(0, Number(multiGroup.maxTotalQty) || 0);
}

/** Seçili seçeneklerin exclude listesinden yasaklı option id’leri */
export function blockedOptionIds(
  groups: ProductOptionGroup[],
  selections: OptionSelectionInput[]
): Set<string> {
  const selectedIds = new Set(
    (selections || []).map((s) => String(s.optionId || '')).filter(Boolean)
  );
  const blocked = new Set<string>();
  for (const g of groups) {
    for (const o of g.options) {
      if (!selectedIds.has(o.id)) continue;
      for (const hid of o.excludesOptionIds || []) {
        if (hid && hid !== o.id) blocked.add(hid);
      }
    }
  }
  return blocked;
}

export function validateSelections(
  groups: ProductOptionGroup[],
  selections: OptionSelectionInput[]
): { ok: true; picks: { group: ProductOptionGroup; option: ProductOption; qty: number }[] } | { ok: false; message: string } {
  const picks: { group: ProductOptionGroup; option: ProductOption; qty: number }[] = [];
  const byGroup = new Map<string, OptionSelectionInput[]>();

  for (const s of selections || []) {
    if (!s || typeof s !== 'object') return { ok: false, message: 'Geçersiz seçim' };
    const gid = String(s.groupId || '');
    if (!gid) return { ok: false, message: 'Geçersiz seçim' };
    const list = byGroup.get(gid) || [];
    list.push(s);
    byGroup.set(gid, list);
  }

  const parentIds = new Set(groups.flatMap((group) => {
    if (group.parentOptionId || group.type !== 'single') return [];
    const optionId = byGroup.get(group.id)?.[0]?.optionId;
    return optionId && group.options.some((option) => option.id === optionId && option.isActive) ? [optionId] : [];
  }));
  const visible = groups.filter((group) => !group.parentOptionId || parentIds.has(group.parentOptionId));
  const visibleIds = new Set(visible.map((g) => g.id));
  for (const gid of byGroup.keys()) {
    if (!visibleIds.has(gid)) return { ok: false, message: 'Ürün seçenekleri değişti. Lütfen yeniden seçin.' };
  }

  for (const group of visible) {
    const chosen = byGroup.get(group.id) || [];
    if (group.type === 'single') {
      if (group.required && chosen.length === 0) {
        return { ok: false, message: `"${group.name}" seçimi zorunlu` };
      }
      if (chosen.length > 1) {
        return { ok: false, message: `"${group.name}" için tek seçim yapın` };
      }
      if (chosen.length === 1) {
        const opt = group.options.find((o) => o.id === String(chosen[0].optionId));
        if (!opt) return { ok: false, message: `"${group.name}" geçersiz seçenek` };
        picks.push({ group, option: opt, qty: 1 });
      }
      continue;
    }

    const minQty = Math.max(group.required ? 1 : 0, group.minTotalQty ?? 0);
    const quantityError = () => ({ ok: false as const, message: `"${group.name}" için en az ${minQty} seçim yapın` });
    // choice: çoklu düz seçim (adet yok, her madde 0/1)
    if (group.type === 'choice') {
      const seen = new Set<string>();
      for (const c of chosen) {
        const oid = String(c.optionId);
        if (seen.has(oid)) continue;
        seen.add(oid);
        const opt = group.options.find((o) => o.id === oid);
        if (!opt) return { ok: false, message: `"${group.name}" geçersiz seçenek` };
        picks.push({ group, option: opt, qty: 1 });
      }
      if (seen.size < minQty) return quantityError();
      if (group.maxTotalQty > 0 && seen.size > group.maxTotalQty) {
        return { ok: false, message: `"${group.name}" en fazla ${group.maxTotalQty} adet olabilir` };
      }
      continue;
    }

    // multi: miktarlı ekstra
    let totalQty = 0;
    const seen = new Set<string>();
    for (const c of chosen) {
      const opt = group.options.find((o) => o.id === String(c.optionId));
      if (!opt) return { ok: false, message: `"${group.name}" geçersiz seçenek` };
      if (seen.has(opt.id)) return { ok: false, message: 'Aynı seçenek birden fazla gönderildi' };
      seen.add(opt.id);
      const qty = opt.quantitative === false ? 1 : Math.min(99, Math.max(1, Math.trunc(Number(c.qty)) || 1));
      totalQty += qty;
      picks.push({ group, option: opt, qty });
    }
    if (totalQty < minQty) return quantityError();
    const maxQty = effectiveMultiMaxTotalQty(groups, selections || [], group);
    if (maxQty > 0 && totalQty > maxQty) {
      return {
        ok: false,
        message: `"${group.name}" en fazla ${maxQty} adet olabilir`,
      };
    }
  }

  const blocked = blockedOptionIds(groups, selections || []);
  for (const p of picks) {
    if (blocked.has(p.option.id)) {
      return {
        ok: false,
        message: `"${p.option.name}" şu anki seçimlerle birlikte kullanılamaz`,
      };
    }
    if (p.option.stockQty === 0) {
      return { ok: false, message: `"${p.option.name}" bugün tükendi` };
    }
  }

  return { ok: true, picks };
}

/** Birim fiyat: replace grupları tabanı değiştirir, add grupları ekler */
export function computeUnitPrice(
  basePrice: number,
  picks: { group: ProductOptionGroup; option: ProductOption; qty: number }[]
) {
  let unit = Math.max(0, Number(basePrice) || 0);
  for (const p of picks) {
    if (p.group.pricing === 'replace') {
      unit = Math.max(0, Number(p.option.price) || 0);
    }
  }
  for (const p of picks) {
    if (p.group.pricing === 'add') {
      unit += (Number(p.option.price) || 0) * Math.max(1, p.qty);
    }
  }
  return Math.max(0, Math.round(unit * 100) / 100);
}

export function formatSelectionsNote(
  picks: { group: ProductOptionGroup; option: ProductOption; qty: number }[]
) {
  return picks
    .map((p) => (p.qty > 1 ? `${p.option.name} ×${p.qty}` : p.option.name))
    .join(' · ')
    .slice(0, 240);
}

export function optionGroupsSummary(raw: unknown) {
  const groups = normalizeOptionGroups(raw);
  const optionCount = groups.reduce((n, g) => n + g.options.length, 0);
  return { groupCount: groups.length, optionCount };
}
