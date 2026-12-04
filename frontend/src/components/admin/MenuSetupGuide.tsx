import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ImagePlus, LoaderCircle, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import AdminOverlay from './AdminOverlay';
import './menu-setup.css';

const endpoint = '/api/admin/menu-setup';
const MAX_FILES = 4;
const MAX_SIZE = 5 * 1024 * 1024;
type ScanRow = { group: string; name: string; price: number | null };
type DraftRow = { id: number; group: string; name: string; price: string };
type SetupStatus = { finished: boolean; canScan: boolean };
type Step = 'pick' | 'scan' | 'review' | 'confirm' | 'done';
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

const SCAN_STAGES = ['Fotoğraf gönderiliyor', 'Menü okunuyor', 'Ürünler ve fiyatlar ayıklanıyor', 'Neredeyse bitti'];
const STEPS: { id: Step; label: string }[] = [
  { id: 'pick', label: 'Fotoğraf' },
  { id: 'review', label: 'Kontrol' },
  { id: 'done', label: 'Hazır' },
];

function scanError(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 413) return 'Fotoğraf sunucu için çok büyük. Daha küçük bir fotoğraf (ör. ekran görüntüsü) deneyin.';
    if (err.status === 404) return 'Fotoğraf okuma servisi bulunamadı. Sunucunun güncel olduğundan emin olun.';
    if (err.status === 401) return 'Oturumunuz sona erdi. Yeniden giriş yapıp tekrar deneyin.';
    if ((err.status === 504 || err.status === 502) && !err.code) return 'Sunucu zamanında yanıt vermedi. Tek fotoğrafla tekrar deneyin.';
    return err.message;
  }
  return 'Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.';
}

// Telefondaki büyük fotoğrafı göndermeden küçült: yükleme hızlanır, sunucu boyut sınırına takılmaz
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) { bitmap.close(); return file; }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85));
    return blob && blob.size < file.size ? new File([blob], 'menu.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}

const parsePrice =(s: string) => (s.trim() ? Number(s.replace(/[^\d,.]/g, '').replace(',', '.')) : NaN);
const priceOk = (s: string) => { const n = parsePrice(s); return Number.isFinite(n) && n >= 0 && n <= 99999999.99; };

export function MenuSetupGuide({ canScan, manual, onClose, onImport }: {
  canScan: boolean;
  manual: boolean;
  onClose: () => void;
  onImport: (message: string) => void;
}) {
  const [step, setStep] = useState<Step>('pick');
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<DraftRow[]>([]);
  const [busy, setBusy] = useState<'scan' | 'save' | null>(null);
  const [error, setError] = useState('');
  const [stage, setStage] = useState(0);
  const [drag, setDrag] = useState(false);
  const [result, setResult] = useState<{ created: number; groupsCreated: number; skipped: number } | null>(null);
  const nextId = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const scanCtl = useRef<AbortController | null>(null);
  useEffect(() => () => scanCtl.current?.abort(), []);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  // Okuma sürerken aşama yazısı ilerlesin: kullanıcı bir şeyin olduğunu görsün
  useEffect(() => {
    if (step !== 'scan') return;
    setStage(0);
    const id = window.setInterval(() => setStage((s) => Math.min(s + 1, SCAN_STAGES.length - 1)), 3500);
    return () => window.clearInterval(id);
  }, [step]);

  const groups = useMemo(() => {
    const map = new Map<string, DraftRow[]>();
    for (const r of rows) map.set(r.group, [...(map.get(r.group) || []), r]);
    return [...map.entries()];
  }, [rows]);
  const invalid = rows.filter((r) => !r.group.trim() || !r.name.trim() || !priceOk(r.price));

  function skip() {
    // Okuma sürerken X: isteği iptal et, fotoğraf adımına dön
    if (busy === 'scan') { scanCtl.current?.abort(); return; }
    if (busy) return;
    if (step === 'done') { finish(); return; }
    // Kapatma ağa bağlı olmasın; "geçildi" bilgisi arkada kaydedilir
    if (!manual) void api(endpoint + '/skip', { method: 'POST' }).catch(() => {});
    onClose();
  }

  function choose(list: File[]) {
    setError('');
    if (!list.length) return;
    const images = list.filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type));
    if (images.length !== list.length) { setError('Yalnızca JPG, PNG veya WebP fotoğraf seçin.'); return; }
    if (images.length > MAX_FILES) { setError(`En fazla ${MAX_FILES} fotoğraf seçebilirsiniz.`); return; }
    if (images.some((f) => f.size > MAX_SIZE)) { setError('Her fotoğraf en fazla 5 MB olabilir.'); return; }
    setFiles(images);
    void scan(images);
  }

  async function scan(selected: File[]) {
    if (!selected.length || busy) return;
    setBusy('scan');
    setStep('scan');
    setError('');
    const ctl = new AbortController();
    scanCtl.current = ctl;
    let timedOut = false;
    const timer = window.setTimeout(() => { timedOut = true; ctl.abort(); }, 75_000);
    try {
      const body = new FormData();
      for (const file of await Promise.all(selected.map(shrink))) body.append('photos', file);
      const r = await api<{ rows: ScanRow[] }>(endpoint + '/scan', { method: 'POST', body, signal: ctl.signal });
      setRows(r.rows.map((row) => ({ id: nextId.current++, group: row.group, name: row.name, price: row.price === null ? '' : String(row.price).replace('.', ',') })));
      setStep('review');
    } catch (err) {
      if (ctl.signal.aborted) setError(timedOut ? 'Okuma çok uzun sürdü. Tek ve daha net bir fotoğrafla tekrar deneyin.' : '');
      else setError(scanError(err));
      setStep('pick');
    } finally {
      window.clearTimeout(timer);
      scanCtl.current = null;
      setBusy(null);
    }
  }

  async function save() {
    if (!rows.length || busy || invalid.length) return;
    setBusy('save');
    setError('');
    try {
      const r = await api<{ created: number; groupsCreated: number; skipped: number }>(endpoint + '/import', {
        method: 'POST', body: JSON.stringify({ rows: rows.map((r) => ({ group: r.group.trim(), name: r.name.trim(), price: parsePrice(r.price) })) }),
      });
      setResult(r);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Menü kaydedilemedi.');
      setStep('review');
    } finally { setBusy(null); }
  }

  function finish() {
    if (!result) { onClose(); return; }
    onImport(`${result.groupsCreated} grup ve ${result.created} ürün eklendi.${result.skipped ? ` ${result.skipped} mevcut veya tekrarlanan ürün atlandı.` : ''}`);
  }

  const edit = (id: number, field: 'group' | 'name' | 'price', value: string) =>
    setRows((cur) => cur.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  const renameGroup = (from: string, to: string) => setRows((cur) => cur.map((r) => (r.group === from ? { ...r, group: to } : r)));
  const stepIndex = step === 'pick' || step === 'scan' ? 0 : step === 'done' ? 2 : 1;

  return (
    <AdminOverlay label="İlk kurulum rehberi" className="ms-overlay" busy={busy === 'save'} onClose={skip}>
      <div className="ms">
        <header className="ms-head">
          <span className="ms-icon"><Sparkles size={20} aria-hidden /></span>
          <div className="ms-title">
            <h2>Menünü fotoğraftan kur</h2>
            <ol className="ms-steps" aria-label="Adımlar">
              {STEPS.map((s, i) => (
                <li key={s.id} className={i < stepIndex ? 'is-done' : i === stepIndex ? 'is-now' : ''} aria-current={i === stepIndex ? 'step' : undefined}>
                  <i>{i < stepIndex ? <Check size={12} aria-hidden /> : i + 1}</i>
                  {s.label}
                </li>
              ))}
            </ol>
          </div>
          <button type="button" aria-label={busy === 'scan' ? 'Okumayı iptal et' : 'Kapat'} disabled={busy === 'save'} onClick={skip} className="ms-x"><X size={19} /></button>
        </header>

        <div className="ms-body" key={step}>
          {step === 'pick' && (
            <div className="ms-pane">
              <p className="ms-lead">Elindeki basılı menünün ya da tabelanın fotoğrafını yükle. Ürün adlarını, gruplarını ve fiyatlarını biz okuyalım; eklemeden önce hepsini kontrol edersin.</p>
              {canScan ? (
                <button
                  type="button"
                  className={`ms-drop${drag ? ' is-drag' : ''}`}
                  onClick={() => input.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => { e.preventDefault(); setDrag(false); choose(Array.from(e.dataTransfer.files)); }}
                >
                  <span className="ms-drop__art" aria-hidden><ImagePlus size={30} /></span>
                  <strong>Fotoğraf seç</strong>
                  <span>ya da buraya sürükle · en fazla 4 fotoğraf, her biri 5 MB</span>
                </button>
              ) : (
                <p className="ms-note">Fotoğraf okuma için önce <strong>Ayarlar → Bağlantılar</strong> bölümünde OpenAI anahtarını kaydedin.</p>
              )}
              <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => { const l = Array.from(e.target.files ?? []); e.target.value = ''; choose(l); }} />
              <p className="ms-fine">Fotoğraflar yalnızca okunmak için OpenAI’ye gönderilir, saklanmaz.</p>
            </div>
          )}

          {step === 'scan' && (
            <div className="ms-pane ms-scan" role="status" aria-live="polite">
              <div className="ms-photos">
                {previews.map((src, i) => (
                  <div key={src} className="ms-photo" style={{ '--i': i } as React.CSSProperties}>
                    <img src={src} alt="" />
                    <span className="ms-beam" aria-hidden />
                  </div>
                ))}
              </div>
              <p className="ms-stage"><LoaderCircle size={17} className="ms-spin" aria-hidden /> {SCAN_STAGES[stage]}…</p>
              <p className="ms-fine">Genellikle 10–30 saniye sürer.</p>
            </div>
          )}

          {(step === 'review' || step === 'confirm') && (
            <div className="ms-pane">
              {rows.length ? (
                <p className="ms-lead"><strong>{rows.length} ürün</strong> bulduk. Adı ya da fiyatı yanlış olanı üstüne dokunup düzelt, istemediğini sil.</p>
              ) : (
                <p className="ms-lead">Hiç ürün kalmadı. Elle ekleyebilir ya da başka fotoğraf deneyebilirsin.</p>
              )}
              <fieldset disabled={Boolean(busy) || step === 'confirm'} className="ms-groups">
                {groups.map(([group, list]) => (
                  <section key={list[0].id} className="ms-group">
                    <input className="ms-group__name" aria-label="Grup adı" value={group} maxLength={120} onChange={(e) => renameGroup(group, e.target.value)} />
                    {list.map((row, i) => (
                      <div key={row.id} className={`ms-row${!row.name.trim() || !priceOk(row.price) ? ' is-bad' : ''}`} style={{ '--i': i } as React.CSSProperties}>
                        <input className="ms-row__name" aria-label="Ürün adı" placeholder="Ürün adı" value={row.name} maxLength={180} onChange={(e) => edit(row.id, 'name', e.target.value)} />
                        <label className="ms-row__price">
                          <input aria-label={`${row.name || 'Ürün'} fiyatı`} placeholder="Fiyat" inputMode="decimal" value={row.price} onChange={(e) => edit(row.id, 'price', e.target.value)} />
                          <span>₺</span>
                        </label>
                        <button type="button" className="ms-del" aria-label={`${row.name || 'Ürünü'} sil`} onClick={() => setRows(rows.filter((r) => r.id !== row.id))}><Trash2 size={16} /></button>
                      </div>
                    ))}
                  </section>
                ))}
                {rows.length < 150 && (
                  <button type="button" className="ms-add" onClick={() => setRows([...rows, { id: nextId.current++, group: rows.at(-1)?.group ?? 'Diğer', name: '', price: '' }])}><Plus size={16} /> Ürün ekle</button>
                )}
              </fieldset>
            </div>
          )}

          {step === 'done' && result && (
            <div className="ms-pane ms-done">
              <span className="ms-check" aria-hidden><Check size={38} /></span>
              <h3>Menün hazır!</h3>
              <p><strong>{result.created} ürün</strong> ve <strong>{result.groupsCreated} grup</strong> eklendi.{result.skipped ? ` ${result.skipped} ürün zaten vardı, atlandı.` : ''}</p>
              <p className="ms-fine">Fotoğraf ve açıklamaları Ürünler sayfasından ekleyebilirsin.</p>
            </div>
          )}
          {error && <p role="alert" className="ms-error">{error}</p>}
        </div>

        {step === 'confirm' && (
          <div className="ms-confirm" role="alertdialog" aria-label="Emin misiniz?">
            <strong>Emin misin?</strong>
            <span>{groups.length} grup, {rows.length} ürün menüye eklenecek. Menüde aynı adla olan ürünler atlanır.</span>
          </div>
        )}

        <footer className="ms-foot">
          {step === 'pick' && <button type="button" disabled={Boolean(busy)} className="ms-btn" onClick={skip}>Şimdilik geç</button>}
          {step === 'scan' && <button type="button" className="ms-btn" onClick={skip}>Vazgeç</button>}
          {step === 'review' && (
            <>
              <button type="button" className="ms-btn" onClick={() => { setStep('pick'); setRows([]); setFiles([]); setError(''); }}><ArrowLeft size={16} /> Başka fotoğraf</button>
              <button type="button" className="ms-btn is-primary" disabled={!rows.length || invalid.length > 0} onClick={() => setStep('confirm')}>
                {invalid.length ? `${invalid.length} satırı tamamla` : `${rows.length} ürünü ekle`}
              </button>
            </>
          )}
          {step === 'confirm' && (
            <>
              <button type="button" className="ms-btn" disabled={Boolean(busy)} onClick={() => setStep('review')}><ArrowLeft size={16} /> Geri dön</button>
              <button type="button" className="ms-btn is-primary" disabled={Boolean(busy)} onClick={() => void save()}>
                {busy === 'save' ? <LoaderCircle size={17} className="ms-spin" aria-hidden /> : <Check size={17} aria-hidden />} Evet, ekle
              </button>
            </>
          )}
          {step === 'done' && <button type="button" className="ms-btn is-primary" onClick={finish}>Tamam</button>}
        </footer>
      </div>
    </AdminOverlay>
  );
}
