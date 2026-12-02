import { useRef, useState } from 'react';
import { Check, Layers3, Loader2, X } from 'lucide-react';
import AdminOverlay from '@/components/admin/AdminOverlay';
import { api, formatMoney } from '@/lib/api';
import type { ProductOptionGroup } from '@/lib/productOptions';
import ProductVariantsLevels from '@/pages/admin/ProductVariantsLevels';
import type { Product } from './types';
import '@/product-variants.css';

function normalizeLoadedGroups(raw: ProductOptionGroup[] | undefined): ProductOptionGroup[] {
  return (raw || []).map((g, i) => ({
    ...g,
    sortOrder: i,
    maxTotalQty: g.type !== 'single' ? Math.max(0, Number(g.maxTotalQty) || 0) : 0,
    options: (g.options || []).map((o, j) => ({
      ...o,
      sortOrder: j,
      excludesOptionIds: Array.isArray(o.excludesOptionIds) ? o.excludesOptionIds : [],
      limitsMultiMaxTotalQty: Math.max(0, Number(o.limitsMultiMaxTotalQty) || 0),
    })),
  }));
}

export default function ProductVariantsModal({
  product,
  onClose,
  onSaved,
}: {
  product: Product;
  onClose: () => void;
  onSaved: (groups: ProductOptionGroup[]) => void;
}) {
  const readOnly = Boolean(product.sefimLocked);
  const [groups, setGroups] = useState(() => normalizeLoadedGroups(product.optionGroups));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);

  function close() {
    if (submitting.current) return;
    if (dirty && !window.confirm('Kaydedilmemiş değişiklikler var. Pencere kapatılsın mı?')) return;
    onClose();
  }

  async function handleSave() {
    if (readOnly || !dirty || submitting.current) return;
    const cleaned = groups
      .map((g, gi) => ({
        ...g,
        name: g.name.trim(),
        sortOrder: gi,
        options: g.options
          .map((o, oi) => ({
            ...o,
            name: o.name.trim(),
            price: g.pricing === 'replace' ? Math.max(0, Number(o.price) || 0) : Number(o.price) || 0,
            sortOrder: oi,
          }))
          .filter((o) => o.name),
      }))
      .filter((g) => g.name && g.options.length > 0);

    const mainOptionIds = new Set(cleaned.filter((group) => group.type === 'single' && !group.parentOptionId)
      .flatMap((group) => group.options.map((option) => option.id)));
    if (cleaned.some((group) => group.parentOptionId && !mainOptionIds.has(group.parentOptionId))) {
      setError('Alt seçenekleri kaydetmek için bağlı olduğu ilk seviye seçeneğinin adını girin');
      return;
    }

    for (const g of groups) {
      // Seçenek satırı var ama hiçbiri isimlenmemiş → kullanıcı yarıda bırakmış
      if (g.name.trim() && g.options.length > 0 && !g.options.some((o) => o.name.trim())) {
        setError(`"${g.name}" grubunda en az bir seçenek olmalı`);
        return;
      }
    }

    submitting.current = true;
    setError('');
    setSaving(true);
    try {
      const updated = await api<Pick<Product, 'optionGroups'>>(`/api/admin/products/${product.id}/option-groups`, {
        method: 'PUT',
        body: JSON.stringify({ groups: cleaned }),
      });
      onSaved(updated.optionGroups ?? cleaned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kaydedilemedi');
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <AdminOverlay busy={saving} label={`${product.name} varyantları`} onClose={close} className="pv-modal-overlay">
      <section className="pv-modal" aria-busy={saving}>
        <header className="pv-modal__header">
          <span className="pv-modal__icon" aria-hidden="true"><Layers3 size={22} /></span>
          <div className="pv-modal__heading">
            <h2>Varyant ve ekstralar</h2>
            <p>{product.name}{readOnly ? ' · Şefim · Salt okunur' : ''}</p>
          </div>
          <button type="button" className="pv-modal__close" aria-label="Pencereyi kapat" disabled={saving} onClick={close}>
            <X size={21} aria-hidden="true" />
          </button>
        </header>
        <div className="pv-modal__body" inert={saving}>
          {readOnly ? (
            <div className="pv-readonly">
              <p className="pv-readonly__price">{formatMoney(product.price, product.currency)}</p>
              {groups.length === 0 && <p>Bu üründe varyant veya ekstra yok.</p>}
              {groups.map((group) => {
                const parent = group.parentOptionId && groups
                  .flatMap((item) => item.options)
                  .find((option) => option.id === group.parentOptionId);
                return (
                  <section key={group.id}>
                    <h3>{group.name}</h3>
                    {parent && <p>{parent.name} seçildiğinde</p>}
                    <ul>
                      {group.options.map((option) => (
                        <li key={option.id}>
                          <span>{option.name}{option.quantitative ? ' · Miktarlı' : ''}{!option.isActive ? ' · Pasif' : ''}</span>
                          <strong>
                            {group.pricing === 'add' && option.price > 0 ? '+' : ''}
                            {formatMoney(option.price, product.currency)}
                          </strong>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          ) : <ProductVariantsLevels groups={groups} onUpdateGroups={(next) => {
            setGroups(next);
            setDirty(true);
            setError('');
          }} />}
        </div>
        {!readOnly && <footer className="pv-modal__footer">
          {error ? <p className="pv-modal__error" role="alert">{error}</p> : null}
          <button type="button" className="pv-levels__save" disabled={!dirty || saving} onClick={() => void handleSave()}>
            {saving ? <Loader2 size={17} className="animate-spin" aria-hidden="true" /> : <Check size={17} aria-hidden="true" />}
            {saving ? 'Kaydediliyor…' : 'Kaydet'}
          </button>
        </footer>}
      </section>
    </AdminOverlay>
  );
}
