import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import AdminToast, { type AdminToastNotice } from '@/components/admin/AdminToast';
import { PageHeading } from '@/components/ui';
import { api } from '@/lib/api';
import { adminPath } from '@/lib/adminPath';
import type { ProductOptionGroup } from '@/lib/productOptions';
import ProductVariantsLevels from '@/pages/admin/ProductVariantsLevels';
import '@/product-variants.css';

type ProductRow = {
  id: number;
  name: string;
  groupName: string;
  price: number;
  imageUrl?: string | null;
  optionGroups?: ProductOptionGroup[];
  optionSummary?: { groupCount: number; optionCount: number };
};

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

export default function ProductVariantsPage() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [groups, setGroups] = useState<ProductOptionGroup[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<AdminToastNotice>(null);

  const load = useCallback(async () => {
    try {
      const res = await api<{ data: ProductRow[] }>('/api/admin/products?limit=500');
      setProducts(res.data || []);
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : 'Ürünler yüklenemedi', error: true });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = products.find((p) => p.id === selectedId) || null;

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const key = (p.groupName || '').trim() || 'Diğer';
      map.set(key, (map.get(key) || 0) + 1);
    }
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const gName = (p.groupName || '').trim() || 'Diğer';
      if (category !== 'all' && gName !== category) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || gName.toLowerCase().includes(q);
    });
  }, [products, query, category]);

  function updateGroups(next: ProductOptionGroup[]) {
    setGroups(next);
    setDirty(true);
  }

  function openProduct(product: ProductRow) {
    if (saving || selectedId === product.id) return;
    if (dirty && !confirm('Kaydedilmemiş değişiklikler var. Yine de geçilsin mi?')) return;
    setSelectedId(product.id);
    setGroups(normalizeLoadedGroups(product.optionGroups));
    setDirty(false);
  }

  function clearSelectedProduct() {
    if (saving) return;
    if (dirty && !confirm('Kaydedilmemiş değişiklikler var. Ürün seçimine dönülsün mü?')) return;
    setSelectedId(null);
    setGroups([]);
    setDirty(false);
  }

  async function handleSave(): Promise<boolean> {
    if (!selected) return false;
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
      alert('Alt seçenekleri kaydetmek için bağlı olduğu ilk seviye seçeneğinin adını girin');
      return false;
    }

    for (const g of groups) {
      // Seçenek satırı var ama hiçbiri isimlenmemiş → kullanıcı yarıda bırakmış
      if (g.name.trim() && g.options.length > 0 && !g.options.some((o) => o.name.trim())) {
        alert(`"${g.name}" grubunda en az bir seçenek olmalı`);
        return false;
      }
    }

    setSaving(true);
    try {
      const updated = await api<ProductRow>(`/api/admin/products/${selected.id}/option-groups`, {
        method: 'PUT',
        body: JSON.stringify({ groups: cleaned }),
      });
      setProducts((prev) =>
        prev.map((p) =>
          p.id === selected.id
            ? {
                ...p,
                optionGroups: updated.optionGroups,
                optionSummary: updated.optionSummary,
              }
            : p
        )
      );
      setGroups(normalizeLoadedGroups(updated.optionGroups ?? cleaned));
      setDirty(false);
      setNotice({ text: 'Seçenekler kaydedildi', error: false });
      return true;
    } catch (err) {
      setNotice({ text: err instanceof Error ? err.message : 'Kaydedilemedi', error: true });
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pv-page">
      <header className="pv-top">
        <Link to={adminPath('products')} className="pv-back" aria-label="Ürünlere dön">
          <ArrowLeft className="w-4 h-4" />
          Geri
        </Link>
        <PageHeading title="Varyant & ekstra yönetimi" subtitle={selected ? undefined : 'Ürün seç'} />
      </header>
      <AdminToast notice={notice} onClose={() => setNotice(null)} />
      <ProductVariantsLevels
        filtered={filtered}
        loading={loading}
        query={query}
        category={category}
        categories={categories}
        onQuery={setQuery}
        onCategory={setCategory}
        selected={selected}
        selectedId={selectedId}
        onSelectProduct={openProduct}
        onClearProduct={clearSelectedProduct}
        groups={groups}
        onUpdateGroups={updateGroups}
        dirty={dirty}
        saving={saving}
        onSave={handleSave}
      />
    </div>
  );
}
