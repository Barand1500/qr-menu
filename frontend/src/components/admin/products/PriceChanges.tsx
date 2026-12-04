import { useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, Tags, Trash2 } from 'lucide-react';
import AdminToast, { type AdminToastNotice } from '@/components/admin/AdminToast';
import { Button } from '@/components/ui';
import { api, formatMoney } from '@/lib/api';
import { formatWhen } from '@/lib/priceHistory';
import type { PriceChange } from './types';

type Pending = { id: number; action: 'restore' | 'delete' };

async function loadChanges(signal?: AbortSignal) {
  const result = await api<{ changes: PriceChange[] }>('/api/admin/products/price-changes', { signal });
  return result.changes;
}

export default function PriceChanges() {
  const [changes, setChanges] = useState<PriceChange[] | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<AdminToastNotice | null>(null);
  const saving = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    loadChanges(controller.signal).then(setChanges).catch(() => {
      if (!controller.signal.aborted) setError('Fiyat geçmişi yüklenemedi.');
    });
    return () => controller.abort();
  }, []);

  async function apply(change: Pending) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const url = '/api/admin/products/price-changes/' + change.id;
      if (change.action === 'restore') {
        const result = await api<{ restored: number }>(url + '/restore', { method: 'POST' });
        setNotice({ error: false, text: result.restored + ' ürünün fiyatı geri alındı.' });
      } else {
        await api(url, { method: 'DELETE' });
        setChanges((current) => current?.filter((entry) => entry.id !== change.id) ?? null);
        setNotice({ error: false, text: 'Fiyat geçmişi kaydı silindi.' });
      }
      setPending(null);
      try {
        setChanges(await loadChanges());
      } catch {
        setError('Liste yenilenemedi. Güncel kayıtlar için sayfayı yenileyin.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İşlem tamamlanamadı.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function confirmText(change: PriceChange, index: number) {
    if (pending?.action === 'delete') {
      return 'Bu kayıt geçmişten silinir ve bu değişikliğe bir daha dönülemez. Ürünlerin şu anki fiyatları değişmez.';
    }
    if (change.kind === 'restore') {
      return `Bu geri alma iptal edilir: ${change.itemCount} ürün, geri almadan önceki fiyatına döner.`;
    }
    return index === 0
      ? `Son değişiklik geri alınır: ${change.itemCount} ürün eski fiyatına döner.`
      : `${change.itemCount} ürün, bu değişiklikten önceki fiyatına döner. Bu tarihten sonra yapılan fiyat değişiklikleri bu ürünlerde geçersiz olur.`;
  }

  return (
    <section aria-label="Fiyat değişiklikleri">
      <AdminToast notice={notice} onClose={() => setNotice(null)} />
      {error && <p className="phx-note" role="alert">{error}</p>}
      {changes === null ? (
        !error && <p className="phx-note" role="status">Yükleniyor…</p>
      ) : (
        !changes.length ? (
          <p className="phx-note">Henüz kayıtlı bir fiyat değişikliği yok.</p>
        ) : (
          <ol className="aph-list">
            {changes.map((change, index) => {
              const isPending = pending?.id === change.id;
              const more = change.itemCount - change.sample.length;
              return (
                <li key={change.id} className={`aph-card${change.kind === 'restore' ? ' is-restore' : ''}${isPending ? ' is-pending' : ''}`}>
                  <div className="aph-top">
                    <span className="aph-icon" aria-hidden="true">
                      {change.kind === 'restore' ? <RotateCcw size={18} /> : <Tags size={18} />}
                    </span>
                    <div className="aph-main">
                      <strong>{change.summary}</strong>
                      <small>
                        {change.itemCount} ürün · {change.userName} · {formatWhen(change.createdAt)}
                      </small>
                    </div>
                    {index === 0 && <span className="aph-badge">Son</span>}
                  </div>

                  {change.sample.length > 0 && (
                    <ul className="aph-sample">
                      {change.sample.map((s, i) => (
                        <li key={i}>
                          <span>{s.name}</span>
                          <b>
                            {formatMoney(s.oldPrice, { symbol: s.symbol })}
                            {s.newPrice != null && (
                              <>
                                <ArrowRight size={12} aria-hidden="true" />
                                {formatMoney(s.newPrice, { symbol: s.symbol })}
                              </>
                            )}
                          </b>
                        </li>
                      ))}
                      {more > 0 && <li className="aph-more">+{more} ürün daha</li>}
                    </ul>
                  )}

                  {isPending ? (
                    <div className="aph-confirm" role="group" aria-label="Onay">
                      <p>{confirmText(change, index)}</p>
                      <div>
                        <button type="button" disabled={busy} onClick={() => setPending(null)}>
                          Vazgeç
                        </button>
                        <Button
                          className={pending?.action === 'delete' ? 'aph-confirm-delete' : undefined}
                          disabled={busy}
                          onClick={() => pending && void apply(pending)}
                        >
                          {pending?.action === 'delete' ? 'Kaydı sil' : 'Geri al'}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="aph-actions">
                      <button
                        type="button"
                        className="aph-restore"
                        disabled={busy}
                        onClick={() => setPending({ id: change.id, action: 'restore' })}
                      >
                        <RotateCcw size={16} />
                        {change.kind === 'restore' ? 'Geri almayı iptal et' : 'Geri al'}
                      </button>
                      <button
                        type="button"
                        className="aph-delete"
                        disabled={busy}
                        aria-label={change.summary + ' kaydını sil'}
                        onClick={() => setPending({ id: change.id, action: 'delete' })}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )
      )}
    </section>
  );
}
