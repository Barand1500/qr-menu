import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, Plus, Trash2, X } from 'lucide-react';
import { api } from '@/lib/api';
import AdminOverlay from './AdminOverlay';

const endpoint = '/api/admin/menu-setup';
type ScanRow = { group: string; name: string; price: number | null };
type DraftRow = { id: number; group: string; name: string; price: string };
type SetupStatus = { finished: boolean; canScan: boolean };
export type MenuSetupOutlet = { openMenuSetup: () => void };

export function useMenuSetup(restaurantId: number | undefined) {
  const [guide, setGuide] = useState<{ restaurantId: number; status: SetupStatus; manual: boolean }>();
  useEffect(() => {
    if (restaurantId === undefined) return;
    const controller = new AbortController();
    let observer: MutationObserver | undefined;
    void api<SetupStatus>(endpoint, { signal: controller.signal }).then((status) => {
      if (status.finished || controller.signal.aborted) return;
      const root = document.getElementById('root');
      const open = () => setGuide((current) => current?.restaurantId === restaurantId
        ? current : { restaurantId, status, manual: false });
      if (!root?.inert) { open(); return; }
      observer = new MutationObserver(() => {
        if (root.inert) return;
        observer?.disconnect();
        open();
      });
      observer.observe(root, { attributes: true, attributeFilter: ['inert'] });
    }).catch(() => {});
    return () => { controller.abort(); observer?.disconnect(); };
  }, [restaurantId]);

  const active = guide?.restaurantId === restaurantId ? guide : undefined;
  return {
    active,
    open: async () => {
      if (restaurantId === undefined) return;
      const status = await api<SetupStatus>(endpoint);
      setGuide({ restaurantId, status, manual: true });
    },
    close: () => setGuide(undefined),
  };
}

export function MenuSetupGuide({ canScan, manual, onClose, onImport }: {
  canScan: boolean;
  manual: boolean;
  onClose: () => void;
  onImport: (message: string) => void;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<DraftRow[] | null>(null);
  const [busy, setBusy] = useState<'scan' | 'save' | 'skip' | null>(null);
  const [error, setError] = useState('');
  const nextId = useRef(0);
  const rowField = 'min-h-11 min-w-0 w-full rounded-xl border border-[var(--admin-card-border)] bg-[var(--admin-bg)] px-3 text-sm';
  const secondary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-[var(--admin-accent-soft)] disabled:opacity-50';
  const primary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-accent)] px-4 text-sm font-semibold text-white disabled:opacity-50';

  async function skip() {
    if (busy) return;
    if (manual) { onClose(); return; }
    setBusy('skip');
    setError('');
    try {
      await api(endpoint + '/skip', { method: 'POST' });
      onClose();
    } catch {
      setError('Kurulum durumu kaydedilemedi. Tekrar deneyin.');
      setBusy(null);
    }
  }

  async function scan() {
    if (!files.length || busy) return;
    const body = new FormData();
    for (const file of files) body.append('photos', file);
    setBusy('scan');
    setError('');
    try {
      const result = await api<{ rows: ScanRow[] }>(endpoint + '/scan', { method: 'POST', body });
      setRows(result.rows.map((row) => ({ ...row, id: nextId.current++, price: row.price === null ? '' : String(row.price).replace('.', ',') })));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fotoğraf okunamadı.');
    } finally { setBusy(null); }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!rows?.length || busy) return;
    const approved = rows.map(({ group, name, price }) => ({ group: group.trim(), name: name.trim(), price: price.trim() ? Number(price.replace(',', '.')) : NaN }));
    if (approved.some(({ group, name, price }) => !group || !name || !Number.isFinite(price) || price < 0 || price > 99999999.99)) {
      setError('Her satırda grup, ürün adı ve geçerli bir fiyat olmalı.');
      return;
    }
    setBusy('save');
    setError('');
    try {
      const result = await api<{ created: number; groupsCreated: number; skipped: number }>(endpoint + '/import', {
        method: 'POST', body: JSON.stringify({ rows: approved }),
      });
      onImport(`${result.groupsCreated} grup ve ${result.created} ürün eklendi.${result.skipped ? ` ${result.skipped} mevcut veya tekrarlanan ürün atlandı.` : ''}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Menü kaydedilemedi.');
      setBusy(null);
    }
  }

  function edit(id: number, field: 'group' | 'name' | 'price', value: string) {
    setRows((current) => current?.map((row) => row.id === id ? { ...row, [field]: value } : row) ?? null);
  }

  return (
    <AdminOverlay label="İlk kurulum rehberi" busy={Boolean(busy)} onClose={() => void skip()}>
      <form onSubmit={save} className="relative flex max-h-[calc(100dvh-16px)] w-full max-w-[740px] flex-col overflow-hidden rounded-3xl border border-[var(--admin-card-border)] bg-[var(--admin-card)] text-[var(--admin-text)] shadow-xl">
        <header className="flex shrink-0 items-start gap-3 border-b border-[var(--admin-card-border)] px-4 py-4 sm:px-6">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]"><ImagePlus size={21} aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold">İlk kurulum rehberi</h2>
            <p className="text-sm text-[var(--admin-text-muted)]">{rows ? 'Ürünleri kontrol edin' : 'Menü fotoğrafından ürün ekleyin'}</p>
          </div>
          <button type="button" aria-label="Kapat" disabled={Boolean(busy)} onClick={() => void skip()} className={secondary}><X size={19} /></button>
        </header>

        <div className="min-h-0 overflow-y-auto px-4 py-5 sm:px-6">
          {rows ? (
            <>
              <p className="mb-4 text-sm text-[var(--admin-text-muted)]">Okunan bilgileri düzenleyin. Fiyatlar TL olarak eklenir. Aynı gruptaki mevcut ürünler korunur.</p>
              <fieldset disabled={Boolean(busy)} className="grid gap-2">
                {rows.map((row, index) => (
                  <div key={row.id} className="grid grid-cols-[1fr_auto] items-end gap-2 rounded-xl border border-[var(--admin-card-border)] p-2 sm:grid-cols-[1fr_1.4fr_100px_auto]">
                    <label className="col-span-2 grid gap-1 text-xs font-medium sm:col-span-1">Grup<input className={rowField} value={row.group} maxLength={120} onChange={(event) => edit(row.id, 'group', event.target.value)} /></label>
                    <label className="col-span-2 grid gap-1 text-xs font-medium sm:col-span-1">Ürün<input className={rowField} value={row.name} maxLength={180} onChange={(event) => edit(row.id, 'name', event.target.value)} /></label>
                    <label className="grid gap-1 text-xs font-medium">Fiyat (TL)<input className={rowField} inputMode="decimal" value={row.price} onChange={(event) => edit(row.id, 'price', event.target.value)} /></label>
                    <button type="button" aria-label={`${index + 1}. ürünü kaldır`} className={secondary} onClick={() => setRows(rows.filter((item) => item.id !== row.id))}><Trash2 size={17} /></button>
                  </div>
                ))}
                {rows.length < 150 && <button type="button" className={`${secondary} justify-self-start text-[var(--admin-accent)]`} onClick={() => setRows([...rows, { id: nextId.current++, group: rows.at(-1)?.group ?? '', name: '', price: '' }])}><Plus size={16} /> Ürün ekle</button>}
              </fieldset>
            </>
          ) : (
            <div className="grid gap-3">
              <p className="text-sm text-[var(--admin-text-muted)]">Mevcut menünüzün fotoğraflarını yükleyin. Okunan grup, ürün ve fiyatları kaydetmeden önce kontrol edebilirsiniz.</p>
              {canScan ? (
                <label className="grid cursor-pointer gap-2 rounded-2xl border border-dashed border-[var(--admin-card-border)] bg-[var(--admin-bg)] p-4 text-sm">
                  <strong>Menü fotoğrafları</strong>
                  <span className="text-[var(--admin-text-muted)]">En fazla 4 JPG, PNG veya WebP. Her biri en fazla 5 MB. Fotoğraflar okunması için OpenAI’ye gönderilir.</span>
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={Boolean(busy)} className="w-full min-w-0 text-sm" onChange={(event) => {
                    const selected = Array.from(event.target.files ?? []);
                    const valid = selected.length <= 4 && selected.every((file) => file.size <= 5 * 1024 * 1024);
                    setFiles(valid ? selected : []);
                    setError(valid ? '' : 'En fazla 4 adet, 5 MB veya daha küçük fotoğraf seçin.');
                    if (!valid) event.target.value = '';
                  }} />
                </label>
              ) : <p className="rounded-xl bg-[var(--admin-bg)] p-3 text-sm">Fotoğraf okuma için <strong>Ayarlar → Bağlantılar</strong> bölümünde OpenAI anahtarını kaydedin.</p>}
            </div>
          )}
          {error && <p role="alert" className="mt-3 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--admin-card-border)] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
          {rows ? (
            <button type="button" disabled={Boolean(busy)} className={secondary} onClick={() => { setRows(null); setFiles([]); setError(''); }}><ArrowLeft size={16} /> Fotoğraflara dön</button>
          ) : <button type="button" disabled={Boolean(busy)} className={secondary} onClick={() => void skip()}>Şimdilik geç</button>}
          {rows ? (
            <button type="submit" disabled={!rows.length || Boolean(busy)} className={primary}>{busy === 'save' ? <LoaderCircle size={17} className="motion-safe:animate-spin" /> : null} Onayla ve ekle</button>
          ) : canScan && <button type="button" disabled={!files.length || Boolean(busy)} className={primary} onClick={() => void scan()}>{busy === 'scan' ? <LoaderCircle size={17} className="motion-safe:animate-spin" /> : <ArrowRight size={17} />} {busy === 'scan' ? 'Okunuyor' : 'Fotoğrafları oku'}</button>}
        </footer>
      </form>
    </AdminOverlay>
  );
}
