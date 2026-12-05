import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, ImagePlus, LoaderCircle, Plus, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { adminPath } from '@/lib/adminPath';
import { readMenuLocally } from '@/lib/menuOcr';
import { PageHeader } from '@/components/ui';
import './menu-setup-page.css';

/** İlk kurulum: menü fotoğrafından ürün ve grupları okuyup tek seferde ekler. Ayrı sayfa; pencere değil. */
const endpoint = '/api/admin/menu-setup';
const MAX_FILES = 4;
const MAX_SIZE = 15 * 1024 * 1024;
type Step = 'pick' | 'scan' | 'review' | 'done';
type ScanRow = { group: string; name: string; price: number | null };
type Row = { id: number; group: string; name: string; price: string };
type Result = { created: number; groupsCreated: number; skipped: number };
export const MENU_SETUP_SEEN = 'menu_setup_seen';

const STAGES = ['Fotoğraf gönderiliyor', 'Menü okunuyor', 'Ürünler ve fiyatlar ayıklanıyor', 'Neredeyse bitti'];
const STEPS = ['Fotoğraf', 'Kontrol', 'Hazır'];

// Telefon fotoğrafını göndermeden küçült: yükleme hızlanır, sunucu boyut sınırına takılmaz
async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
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

function scanError(err: unknown) {
  if (!(err instanceof ApiError)) return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.';
  if (err.status === 413) return 'Fotoğraf sunucu için çok büyük. Ekran görüntüsü gibi daha küçük bir fotoğraf dene.';
  if (err.status === 404) return 'Fotoğraf okuma servisi bulunamadı. Sunucunun güncel olduğundan emin ol.';
  if ((err.status === 502 || err.status === 504) && !err.code) return 'Sunucu zamanında yanıt vermedi. Tek fotoğrafla tekrar dene.';
  return err.message;
}

const parsePrice = (s: string) => (s.trim() ? Number(s.replace(/[^\d,.]/g, '').replace(',', '.')) : NaN);
const priceOk = (s: string) => { const n = parsePrice(s); return Number.isFinite(n) && n >= 0 && n <= 99999999.99; };

export default function MenuSetupPage() {
  const navigate = useNavigate();
  const [canScan, setCanScan] = useState<boolean | null>(null);
  const [step, setStep] = useState<Step>('pick');
  const [previews, setPreviews] = useState<string[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [stage, setStage] = useState(0);
  const [drag, setDrag] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const nextId = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const scanCtl = useRef<AbortController | null>(null);

  useEffect(() => {
    sessionStorage.setItem(MENU_SETUP_SEEN, '1');
    api<{ canScan: boolean }>(endpoint).then((s) => setCanScan(s.canScan)).catch(() => setCanScan(false));
    return () => scanCtl.current?.abort();
  }, []);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  useEffect(() => {
    if (step !== 'scan') return;
    setStage(0);
    const id = window.setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 3500);
    return () => window.clearInterval(id);
  }, [step]);

  const groups = useMemo(() => {
    const map = new Map<string, Row[]>();
    for (const r of rows) map.set(r.group, [...(map.get(r.group) ?? []), r]);
    return [...map.entries()];
  }, [rows]);
  const invalid = rows.filter((r) => !r.group.trim() || !r.name.trim() || !priceOk(r.price)).length;

  async function choose(list: File[]) {
    setError('');
    if (!list.length || busy) return;
    if (list.some((f) => !/^image\/(jpeg|png|webp)$/.test(f.type))) return setError('Yalnızca JPG, PNG veya WebP fotoğraf seç.');
    if (list.length > MAX_FILES) return setError(`En fazla ${MAX_FILES} fotoğraf seçebilirsin.`);
    if (list.some((f) => f.size > MAX_SIZE)) return setError('Fotoğraflardan biri çok büyük (en fazla 15 MB).');

    setPreviews(list.map((f) => URL.createObjectURL(f)));
    setBusy(true);
    setStep('scan');
    const ctl = new AbortController();
    scanCtl.current = ctl;
    let timedOut = false;
    const timer = window.setTimeout(() => { timedOut = true; ctl.abort(); }, 75_000);
    try {
      let found: ScanRow[];
      if (canScan) {
        const small = await Promise.all(list.map(shrink));
        const body = new FormData();
        for (const f of small) body.append('photos', f);
        found = (await api<{ rows: ScanRow[] }>(endpoint + '/scan', { method: 'POST', body, signal: ctl.signal })).rows;
      } else {
        // Anahtar yok: tarayıcıda yazı tanıma ile oku (daha az isabetli, kontrol adımında düzeltilir)
        window.clearTimeout(timer);
        found = await Promise.race([
          readMenuLocally(list, (r) => setStage(Math.min(STAGES.length - 1, 1 + Math.floor(r * 2)))),
          new Promise<never>((_, no) => ctl.signal.addEventListener('abort', () => no(new DOMException('', 'AbortError')))),
        ]);
        if (!found.length) throw new ApiError('Fotoğrafta fiyatlı ürün satırı bulunamadı. Daha net, düz çekilmiş bir fotoğraf dene ya da ürünleri elle ekle.', 422);
      }
      setRows(found.map((x) => ({ id: nextId.current++, group: x.group, name: x.name, price: x.price === null ? '' : String(x.price).replace('.', ',') })));
      setStep('review');
    } catch (err) {
      setError(ctl.signal.aborted ? (timedOut ? 'Okuma çok uzun sürdü. Tek ve daha net bir fotoğrafla tekrar dene.' : '') : !canScan && !(err instanceof ApiError) ? 'Yazı tanıma çalıştırılamadı. İnternet bağlantını kontrol edip tekrar dene.' : scanError(err));
      setStep('pick');
    } finally {
      window.clearTimeout(timer);
      scanCtl.current = null;
      setBusy(false);
    }
  }

  async function save() {
    if (busy || !rows.length || invalid) return;
    setBusy(true);
    setError('');
    try {
      const r = await api<Result>(endpoint + '/import', {
        method: 'POST',
        body: JSON.stringify({ rows: rows.map((x) => ({ group: x.group.trim(), name: x.name.trim(), price: parsePrice(x.price) })) }),
      });
      setResult(r);
      setConfirm(false);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Menü kaydedilemedi.');
    } finally { setBusy(false); }
  }

  function leave() {
    scanCtl.current?.abort();
    void api(endpoint + '/skip', { method: 'POST' }).catch(() => {});
    navigate(adminPath('products'));
  }

  function restart() {
    setStep('pick'); setRows([]); setPreviews([]); setConfirm(false); setError('');
  }

  const edit = (id: number, field: 'name' | 'price', value: string) =>
    setRows((cur) => cur.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  const renameGroup = (from: string, to: string) => setRows((cur) => cur.map((r) => (r.group === from ? { ...r, group: to } : r)));
  const stepIndex = step === 'pick' || step === 'scan' ? 0 : step === 'review' ? 1 : 2;

  return (
    <div className="msp">
      <PageHeader title="Menü kurulumu" subtitle="Menü fotoğrafını yükle, ürünleri kontrol et, tek dokunuşla ekle." />

      <ol className="msp-steps" aria-label="Adımlar">
        {STEPS.map((label, i) => (
          <li key={label} className={i < stepIndex ? 'is-done' : i === stepIndex ? 'is-now' : ''} aria-current={i === stepIndex ? 'step' : undefined}>
            <i>{i < stepIndex ? <Check size={14} aria-hidden /> : i + 1}</i>
            <span>{label}</span>
          </li>
        ))}
      </ol>

      <section className="msp-card" key={step}>
        {step === 'pick' && (
          canScan === null ? (
            <p className="msp-center"><LoaderCircle className="msp-spin" aria-hidden /></p>
          ) : (
            <>
              <button
                type="button"
                className={`msp-drop${drag ? ' is-drag' : ''}`}
                onClick={() => input.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => { e.preventDefault(); setDrag(false); void choose(Array.from(e.dataTransfer.files)); }}
              >
                <span className="msp-drop__art" aria-hidden><ImagePlus size={34} /></span>
                <strong>Menü fotoğrafı seç</strong>
                <span>ya da buraya sürükle · en fazla 4 fotoğraf</span>
              </button>
              <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png,image/webp"
                onChange={(e) => { const l = Array.from(e.target.files ?? []); e.target.value = ''; void choose(l); }} />
              <p className="msp-fine">
                {canScan
                  ? 'Fotoğraflar yalnızca okunmak için OpenAI’ye gönderilir, saklanmaz.'
                  : 'Fotoğraf bu cihazda okunur, hiçbir yere gönderilmez. Daha isabetli okuma için Ayarlar → Bağlantılar’dan OpenAI anahtarı ekleyebilirsin.'}
              </p>
              <button type="button" className="msp-add" onClick={() => { setRows([{ id: nextId.current++, group: 'Menü', name: '', price: '' }]); setStep('review'); }}>
                <Plus size={17} /> Fotoğrafsız, elle gir
              </button>
            </>
          )
        )}

        {step === 'scan' && (
          <div className="msp-scan" role="status" aria-live="polite">
            <div className="msp-photos">
              {previews.map((src, i) => (
                <div key={src} className="msp-photo" style={{ '--i': i } as React.CSSProperties}>
                  <img src={src} alt="" />
                  <span className="msp-beam" aria-hidden />
                </div>
              ))}
            </div>
            <p className="msp-stage"><LoaderCircle size={18} className="msp-spin" aria-hidden /> {STAGES[stage]}…</p>
            <p className="msp-fine">Genellikle 10–30 saniye sürer.</p>
            <button type="button" className="msp-btn" onClick={() => scanCtl.current?.abort()}>Vazgeç</button>
          </div>
        )}

        {step === 'review' && (
          <>
            <p className="msp-lead">
              {rows.length ? <><strong>{rows.length} ürün</strong> bulundu. Yanlış olanı üstüne dokunup düzelt, istemediğini sil.</> : 'Liste boş. Elle ürün ekleyebilir ya da başka fotoğraf deneyebilirsin.'}
            </p>
            <fieldset disabled={busy || confirm} className="msp-groups">
              {groups.map(([group, list]) => (
                <div key={list[0].id} className="msp-group">
                  <input className="msp-group__name" aria-label="Grup adı" value={group} maxLength={120} onChange={(e) => renameGroup(group, e.target.value)} />
                  {list.map((row, i) => (
                    <div key={row.id} className={`msp-row${!row.name.trim() || !priceOk(row.price) ? ' is-bad' : ''}`} style={{ '--i': i } as React.CSSProperties}>
                      <input aria-label="Ürün adı" placeholder="Ürün adı" value={row.name} maxLength={180} onChange={(e) => edit(row.id, 'name', e.target.value)} />
                      <label className="msp-row__price">
                        <input aria-label={`${row.name || 'Ürün'} fiyatı`} placeholder="Fiyat" inputMode="decimal" value={row.price} onChange={(e) => edit(row.id, 'price', e.target.value)} />
                        <span>₺</span>
                      </label>
                      <button type="button" className="msp-del" aria-label={`${row.name || 'Ürünü'} sil`} onClick={() => setRows((cur) => cur.filter((r) => r.id !== row.id))}><Trash2 size={17} /></button>
                    </div>
                  ))}
                </div>
              ))}
              {rows.length < 150 && (
                <button type="button" className="msp-add" onClick={() => setRows((cur) => [...cur, { id: nextId.current++, group: cur.at(-1)?.group ?? 'Diğer', name: '', price: '' }])}>
                  <Plus size={17} /> Ürün ekle
                </button>
              )}
            </fieldset>
          </>
        )}

        {step === 'done' && result && (
          <div className="msp-done">
            <span className="msp-check" aria-hidden><Check size={40} /></span>
            <h2>Menün hazır!</h2>
            <p><strong>{result.created} ürün</strong> ve <strong>{result.groupsCreated} grup</strong> eklendi.{result.skipped ? ` ${result.skipped} ürün zaten vardı, atlandı.` : ''}</p>
            <p className="msp-fine">Fotoğraf ve açıklamaları Ürünler sayfasından ekleyebilirsin.</p>
          </div>
        )}

        {error && <p role="alert" className="msp-error">{error}</p>}
      </section>

      {confirm && (
        <div className="msp-confirm" role="alert">
          <strong>Emin misin?</strong>
          <span>{groups.length} grup, {rows.length} ürün menüye eklenecek. Aynı adla olan ürünler atlanır.</span>
        </div>
      )}

      <footer className="msp-foot">
        {step === 'pick' && <button type="button" className="msp-btn" onClick={leave}>Şimdilik geç</button>}
        {step === 'review' && !confirm && (
          <>
            <button type="button" className="msp-btn" onClick={restart}><ArrowLeft size={17} /> Başka fotoğraf</button>
            <button type="button" className="msp-btn is-primary" disabled={!rows.length || invalid > 0} onClick={() => setConfirm(true)}>
              {invalid ? `${invalid} satırı tamamla` : `${rows.length} ürünü ekle`}
            </button>
          </>
        )}
        {step === 'review' && confirm && (
          <>
            <button type="button" className="msp-btn" disabled={busy} onClick={() => setConfirm(false)}><ArrowLeft size={17} /> Geri dön</button>
            <button type="button" className="msp-btn is-primary" disabled={busy} onClick={() => void save()}>
              {busy ? <LoaderCircle size={17} className="msp-spin" aria-hidden /> : <Check size={17} aria-hidden />} Evet, ekle
            </button>
          </>
        )}
        {step === 'done' && <button type="button" className="msp-btn is-primary" onClick={() => navigate(adminPath('products'))}>Ürünlere git</button>}
      </footer>
    </div>
  );
}
