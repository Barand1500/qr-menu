import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  Check,
  ChefHat,
  ChevronDown,
  Copy,
  Download,
  EyeOff,
  History,
  Inbox,
  KeyRound,
  Link2,
  Loader2,
  Plus,
  QrCode,
  Search,
  Settings2,
  TriangleAlert,
  Undo2,
  Unplug,
  X,
} from 'lucide-react';
import { api, imageUrl } from '@/lib/api';
import AdminOverlay from './AdminOverlay';
import './integrations-settings.css';
import './sefim-integration.css';

/* ───────────── Sunucu ile aynı şekiller (backend/src/lib/sefim-sync.ts, sefim-link.ts) ───────────── */
type Mode = 'sync' | 'addOnly' | 'priceOnly';
export type SefimSettings = {
  enabled: boolean;
  mode: Mode;
  price: string;
  groups: string[] | null;
  fields: { name: boolean; price: boolean; group: boolean; options: boolean };
  removed: 'hide' | 'keep';
  matchByName: boolean;
  newVisible: boolean;
  tidyNames: boolean;
  autoApply: boolean;
  orders: OrderSettings;
  waiterCalls?: boolean;
  tableGroups: 'sefim' | 'keep';
};
type OrderSettings = {
  enabled: boolean;
  target: 'table' | 'separate';
  separateTable: string;
  when: 'approved' | 'instant';
  print: boolean;
  computerName: string;
  tables: Record<string, string>;
};
type OrderRow = { id: number; table: string; group: string | null; sefimTable: string; status: 'held' | 'pending' | 'sent' | 'failed' | 'cancelled'; error: string | null; at: string; lines: { name: string; qty: number }[] };
type Summary = { create: number; update: number; price: number; link: number; hide: number; show: number; groups: number; same: number; total: number };
type HistoryEntry = { at: string; ok: boolean; auto: boolean; summary?: Summary; error?: string; warnings?: string[] };
type SefimState = {
  linked: boolean;
  pairPending: boolean;
  device: string | null;
  bridgeNote: string | null;
  bridgeVersion: string | null;
  closed: boolean;
  online: boolean;
  lastSeenAt: string | null;
  snapshotAt: string | null;
  lastApplyAt: string | null;
  settings: SefimSettings;
  groups: { name: string; label?: string; count: number; system: boolean; on: boolean }[];
  templates: { id: number; name: string }[];
  waitingGroups: string[];
  preview: { summary: Summary; warnings: string[]; pending: boolean } | null;
  history: HistoryEntry[];
  /** Şefim masa grupları */
  tables: { slug: string; name: string; count: number; sefim: string }[];
  /** Menüdeki QR masa grupları */
  qrGroups: { slug: string; name: string; example: string }[];
  orders: OrderRow[];
};
type Status = 'new' | 'link' | 'update' | 'same' | 'skip' | 'gone';
export type ReviewItem = {
  sid: number;
  status: Status;
  manual: boolean;
  pending: boolean;
  sefim: { name: string; group: string; price: number; options: number } | null;
  local: { id: number; name: string; group: string; price: number; image: string | null; active: boolean } | null;
  changes?: { price?: [number, number]; name?: [string, string]; group?: [string, string]; options?: boolean };
};
type Review = { items: ReviewItem[]; counts: Partial<Record<Status, number>>; groups: string[] };
type LocalItem = { id: number; name: string; group: string; price: number; image: string | null; active: boolean; linkedTo: number | null };

const DOWNLOAD_URL = '/indir/Runner.exe?v=1.3.9';
const apiError = (e: unknown) => (e instanceof Error ? e.message : 'İşlem tamamlanamadı.');
const tl = (n: number | undefined) => (n == null ? '—' : `${n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} ₺`);
const norm = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function ago(iso: string | null, now = Date.now()): string {
  if (!iso) return 'hiç';
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 45) return 'az önce';
  if (s < 3600) return `${Math.round(s / 60)} dk önce`;
  if (s < 86400) return `${Math.round(s / 3600)} sa önce`;
  return new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** "3 yeni ürün · 2 fiyat güncellendi …" — geçmiş satırları ve bildirimler için */
export function describe(s: Summary | undefined): string {
  if (!s) return '';
  const parts = [
    s.create && `${s.create} yeni ürün`,
    s.price && `${s.price} fiyat güncellendi`,
    s.update && `${s.update} güncelleme`,
    s.link && `${s.link} ürün eşleşti`,
    s.hide && `${s.hide} gizlendi`,
    s.show && `${s.show} geri açıldı`,
    s.groups && `${s.groups} yeni grup`,
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Değişiklik yok, menü Şefim ile aynı';
}

const tidyPreview = (s: string) =>
  /\p{Ll}/u.test(s) ? s : s.toLocaleLowerCase('tr-TR').replace(/(^|\s)(\p{L})/gu, (_m, a: string, b: string) => a + b.toLocaleUpperCase('tr-TR'));

/* ───────────── Durum kancası ───────────── */
export function useSefimState(onToast: (text: string, error?: boolean) => void) {
  const [state, setState] = useState<SefimState | null>(null);
  const [draft, setDraft] = useState<SefimSettings | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<'' | 'save' | 'apply' | 'code' | 'unlink'>('');
  const [pair, setPair] = useState<{ code: string; expiresAt: string } | null>(null);
  const [justLinked, setJustLinked] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const [rowBusy, setRowBusy] = useState<number | null>(null);
  const dirtyRef = useRef(false);
  const toastRef = useRef(onToast);
  toastRef.current = onToast;
  const toast = (text: string, error?: boolean) => toastRef.current(text, error);

  const hydrate = useCallback((s: SefimState, keepDraft = false) => {
    setState(s);
    if (!keepDraft) setDraft(s.settings);
  }, []);

  const load = useCallback(async () => {
    try {
      const s = await api<SefimState>('/api/admin/sefim');
      hydrate(s, dirtyRef.current);
      setFailed(false);
      return s;
    } catch {
      setFailed(true);
      return null;
    }
  }, [hydrate]);

  const loadReview = useCallback(async () => {
    try {
      setReview(await api<Review>('/api/admin/sefim/review'));
    } catch {
      /* liste sonra yeniden denenir */
    }
  }, []);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => document.visibilityState === 'visible' && void load(), 20_000);
    return () => window.clearInterval(id);
  }, [load]);

  // Şefim'den yeni görüntü geldiğinde ya da ayar/uygulama değiştiğinde liste tazelenir
  const reviewKey = state ? `${state.snapshotAt}|${state.lastApplyAt}|${JSON.stringify(state.settings)}` : '';
  useEffect(() => {
    if (state?.linked) void loadReview();
  }, [reviewKey, state?.linked, loadReview]);

  const dirty = useMemo(() => Boolean(state && draft && JSON.stringify(state.settings) !== JSON.stringify(draft)), [state, draft]);
  dirtyRef.current = dirty;

  useEffect(() => {
    if (!pair) return;
    const id = window.setInterval(async () => {
      const s = await load();
      if (new Date(pair.expiresAt).getTime() <= Date.now()) {
        setPair(null);
      } else if (s?.linked && s.pairPending === false) {
        setPair(null);
        setJustLinked(true);
        toastRef.current('Runner bağlandı! Şefim menünüz birazdan gelecek.');
        window.setTimeout(() => setJustLinked(false), 7000);
      }
    }, 4000);
    return () => window.clearInterval(id);
  }, [pair, load]);

  /** patch verilirse (ör. başlıktaki aç/kapa) yalnızca o değişiklik kaydedilir, taslaktaki diğer düzenlemeler korunur */
  async function save(patch?: Partial<SefimSettings>) {
    if (!draft || !state) return;
    setBusy('save');
    try {
      const body = patch ? { ...state.settings, ...patch } : draft;
      const next = await api<SefimState>('/api/admin/sefim/settings', { method: 'PUT', body: JSON.stringify(body) });
      hydrate(next, Boolean(patch) && dirtyRef.current);
      if (patch) setDraft((d) => (d ? { ...d, ...patch } : d));
      toast(patch && 'enabled' in patch ? (patch.enabled ? 'Eşitleme açıldı.' : 'Eşitleme duraklatıldı. Menünüz olduğu gibi kalır.') : 'Şefim ayarları kaydedildi.');
    } catch (e) {
      toast(apiError(e), true);
    } finally {
      setBusy('');
    }
  }
  /** Tümünü ya da yalnızca seçilenleri uygular */
  async function apply(sids?: number[]) {
    setBusy('apply');
    try {
      const r = await api<{ summary: Summary; state: SefimState; review: Review }>('/api/admin/sefim/apply', {
        method: 'POST',
        body: JSON.stringify(sids ? { sids: sids.map(String) } : {}),
      });
      hydrate(r.state, dirtyRef.current);
      setReview(r.review);
      toast(`Menü güncellendi: ${describe(r.summary)}`);
      return true;
    } catch (e) {
      toast(apiError(e), true);
      return false;
    } finally {
      setBusy('');
    }
  }
  /** Tek ürün kararı: link · new · skip · unskip · apply */
  async function orderAct(id: number, action: 'retry' | 'dismiss') {
    try {
      await api(`/api/admin/sefim/orders/${id}`, { method: 'POST', body: JSON.stringify({ action }) });
      toast(action === 'retry' ? "Sipariş yeniden Şefim'e gönderilecek." : 'Sipariş listeden kaldırıldı.');
      await load();
    } catch (e) {
      toast(apiError(e), true);
    }
  }

  async function act(sid: number, action: 'link' | 'new' | 'skip' | 'unskip' | 'apply', localId?: number) {
    setRowBusy(sid);
    try {
      const r = await api<{ result: { summary: Summary } | null; state: SefimState; review: Review }>(`/api/admin/sefim/items/${sid}`, {
        method: 'POST',
        body: JSON.stringify({ action, localId }),
      });
      hydrate(r.state, dirtyRef.current);
      setReview(r.review);
      toast(
        action === 'skip'
          ? 'Bu ürün artık Şefim\'den alınmayacak.'
          : action === 'unskip'
            ? 'Ürün yeniden listede.'
            : action === 'link'
              ? 'Bağlandı. Menüdeki adı korundu, fiyatı Şefim\'den geliyor.'
              : action === 'new'
                ? 'Menüye yeni ürün olarak eklendi.'
                : 'Menüye uygulandı.',
      );
      return true;
    } catch (e) {
      toast(apiError(e), true);
      return false;
    } finally {
      setRowBusy(null);
    }
  }
  async function newCode() {
    setBusy('code');
    try {
      setPair(await api<{ code: string; expiresAt: string }>('/api/admin/sefim/pair-code', { method: 'POST' }));
    } catch (e) {
      toast(apiError(e), true);
    } finally {
      setBusy('');
    }
  }
  async function unlinkNow() {
    setBusy('unlink');
    try {
      hydrate(await api<SefimState>('/api/admin/sefim', { method: 'DELETE' }), dirtyRef.current);
      toast('Runner bağlantısı kesildi. Menünüz olduğu gibi kaldı.');
    } catch (e) {
      toast(apiError(e), true);
    } finally {
      setBusy('');
    }
  }

  const status: { tone: 'ok' | 'idle' | 'off'; text: string } = !state
    ? { tone: 'off', text: 'Yükleniyor…' }
    : !state.linked
      ? { tone: 'off', text: 'Bağlı değil · Runner ile 2 dakikada kurulur' }
      : !state.settings.enabled
        ? { tone: 'idle', text: 'Bağlı · eşitleme duraklatıldı' }
        : state.closed
          ? { tone: 'idle', text: 'Runner kapatıldı · kasa bilgisayarında masaüstündeki Runner simgesinden açın' }
          : state.online && state.bridgeNote
            ? { tone: 'idle', text: "Runner çalışıyor ama Şefim'i okuyamıyor" }
            : state.online
              ? { tone: 'ok', text: `Bağlı · son eşitleme ${ago(state.lastApplyAt || state.snapshotAt)}` }
              : { tone: 'idle', text: `Runner çevrimdışı · son görülme ${ago(state.lastSeenAt)}` };

  return {
    state,
    draft,
    setDraft,
    dirty,
    failed,
    busy,
    pair,
    justLinked,
    status,
    review,
    rowBusy,
    load,
    loadReview,
    save,
    apply,
    act,
    orderAct,
    newCode,
    unlinkNow,
    reset: () => state && setDraft(state.settings),
  };
}
export type SefimHook = ReturnType<typeof useSefimState>;

/* ───────────── Küçük parçalar ───────────── */
function CirakMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="18" style={{ fill: 'var(--admin-accent, #E05D38)' }} />
      <path d="M20 35c-4.5 0-7.5-3.2-7.5-7.2 0-3.9 3.1-7 7-7 .9 0 1.7.1 2.5.4C23.6 17 27.4 14 32 14s8.4 3 10 7.2c.8-.3 1.6-.4 2.5-.4 3.9 0 7 3.1 7 7 0 4-3 7.2-7.5 7.2" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M21 41h22M21 41v6.5c0 1.4 1.1 2.5 2.5 2.5h17c1.4 0 2.5-1.1 2.5-2.5V41" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Tek satırlık seçim düğmeleri (segment) */
function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string }) {
  return (
    <div className="sf-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`ig-switch${on ? ' is-on' : ''}`} onClick={() => onChange(!on)}>
      <i />
    </button>
  );
}

function Row({ title, hint, children, stack, block }: { title: string; hint?: ReactNode; children: ReactNode; stack?: boolean; block?: boolean }) {
  return (
    <div className={`sf-row${stack ? ' is-stack' : ''}${block ? ' is-block' : ''}`}>
      <div className="sf-row__text">
        <b>{title}</b>
        {hint ? <small>{hint}</small> : null}
      </div>
      <div className="sf-row__ctl">{children}</div>
    </div>
  );
}

/* ───────────── Sipariş yönü ve masa grupları ───────────── */
const ORDER_STATUS: Record<OrderRow['status'], string> = {
  held: 'Garson onayı bekliyor',
  pending: "Şefim'e gidiyor",
  sent: "Şefim'e düştü",
  failed: 'Düşmedi, elle girin',
  cancelled: 'Kapatıldı',
};

function OrderSettingsRows({ h }: { h: SefimHook }) {
  const s = h.state!;
  const d = h.draft!;
  const o = d.orders;
  const setO = (patch: Partial<OrderSettings>) => h.setDraft({ ...d, orders: { ...o, ...patch } });
  const fromSefim = d.tableGroups === 'sefim' && s.tables.length > 0;
  const tableSummary = s.tables.map((t) => `${t.name} ${t.count}`).join(' · ');
  const unmapped = o.target === 'table' && !fromSefim ? s.qrGroups.filter((g) => !o.tables[g.slug]) : [];
  const recent = s.orders.filter((x) => x.status !== 'cancelled').slice(0, 5);
  return (
    <>
      <Row
        title="Masa grupları"
        hint={
          s.tables.length
            ? d.tableGroups === 'sefim'
              ? `Barkod Yazdır'daki gruplar Şefim ile aynı: ${tableSummary}`
              : `Şefim'de: ${tableSummary}`
            : "Runner'ın yeni sürümü bağlanınca Şefim'deki masa grupları burada görünür."
        }
        stack
      >
        <Seg
          label="Masa grupları"
          value={d.tableGroups}
          onChange={(tableGroups) => h.setDraft({ ...d, tableGroups })}
          options={[
            { id: 'sefim', label: "Şefim'den gelsin" },
            { id: 'keep', label: 'Mevcut dursun' },
          ]}
        />
      </Row>
      <Row title="QR siparişleri Şefim'e düşsün" hint={o.enabled ? 'Sipariş Şefim\'de "QR MENÜ" adıyla görünür.' : 'Kapalıyken siparişler yalnızca garson ekranına gelir.'}>
        <Toggle on={o.enabled} onChange={(enabled) => setO({ enabled })} label="QR siparişleri Şefim'e düşsün" />
      </Row>
      {o.enabled ? (
        <div className="sf-fine sf-orders">
          <Row
            title="Nereye düşsün?"
            hint={o.target === 'table' ? 'Masada açık adisyon varsa ona eklenir, yoksa yeni adisyon açılır.' : "Bütün QR siparişleri Şefim'de tek bir masada toplanır."}
            stack
          >
            <Seg
              label="Siparişin düşeceği yer"
              value={o.target}
              onChange={(target) => setO({ target })}
              options={[
                { id: 'table', label: 'Kendi masasına' },
                { id: 'separate', label: 'Ayrı QR masasına' },
              ]}
            />
          </Row>
          {o.target === 'separate' ? (
            <Row title="Şefim'deki masa adı" hint="Şefim'de bu adla bir masa açılır (ör. QR MENÜ)." stack>
              <input className="sf-input" value={o.separateTable} maxLength={40} aria-label="Şefim'deki masa adı" onChange={(e) => setO({ separateTable: e.target.value })} />
            </Row>
          ) : fromSefim ? null : (
            <Row
              title="Masa eşleşmesi"
              hint={
                unmapped.length
                  ? `${unmapped.length} grubun Şefim karşılığı yok; bu gruplardan gelen sipariş elle girilir. Masa gruplarını "Şefim'den gelsin" yaparsanız kendiliğinden eşleşir.`
                  : 'Örn. Salon için "S-" yazılırsa Salon 5, Şefim\'de S-5 olur.'
              }
              block
            >
              <div className="sf-map">
                {s.qrGroups.map((g) => (
                  <label key={g.slug}>
                    <span>{g.name}</span>
                    <input
                      className="sf-input"
                      value={o.tables[g.slug] || ''}
                      placeholder="Şefim öneki, ör. S-"
                      maxLength={40}
                      onChange={(e) => {
                        const tables = { ...o.tables };
                        if (e.target.value.trim()) tables[g.slug] = e.target.value;
                        else delete tables[g.slug];
                        setO({ tables });
                      }}
                    />
                  </label>
                ))}
              </div>
            </Row>
          )}
          <Row
            title="Ne zaman düşsün?"
            hint={o.when === 'approved' ? 'Garson "Hallettim" deyince. Şaka siparişler Şefim\'e gitmez.' : 'Müşteri gönderir göndermez.'}
            stack
          >
            <Seg
              label="Gönderme anı"
              value={o.when}
              onChange={(when) => setO({ when })}
              options={[
                { id: 'approved', label: 'Garson onaylayınca' },
                { id: 'instant', label: 'Hemen' },
              ]}
            />
          </Row>
          <Row title="Mutfak fişi çıksın" hint="Şefim, kendi siparişlerindeki gibi mutfak yazıcısına basar.">
            <Toggle on={o.print} onChange={(print) => setO({ print })} label="Mutfak fişi çıksın" />
          </Row>
          {recent.length ? (
            <div className="sf-orderlist" aria-label="Son QR siparişleri">
              {recent.map((x) => (
                <div key={x.id} className={`sf-order is-${x.status}`}>
                  <div>
                    <b>{x.sefimTable || x.table}</b>
                    <small>
                      {x.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')} · {ago(x.at)}
                    </small>
                    {x.status === 'failed' && x.error ? <small className="sf-order__err">{x.error}</small> : null}
                  </div>
                  <span className="sf-order__st">{ORDER_STATUS[x.status]}</span>
                  {x.status === 'failed' ? (
                    <span className="sf-order__btns">
                      <button type="button" className="ig-btn ig-btn--ghost" onClick={() => void h.orderAct(x.id, 'retry')}>
                        Tekrar dene
                      </button>
                      <button type="button" className="ig-btn ig-btn--ghost" onClick={() => void h.orderAct(x.id, 'dismiss')}>
                        Elle girdim
                      </button>
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function Thumb({ src, name }: { src: string | null; name: string }) {
  return src ? <img className="sf-thumb" src={imageUrl(src)} alt="" loading="lazy" /> : <span className="sf-thumb is-empty">{name.trim().charAt(0).toLocaleUpperCase('tr-TR') || '?'}</span>;
}

/* ───────────── Kurulum ───────────── */
function Setup({ h }: { h: SefimHook }) {
  const [now, setNow] = useState(Date.now());
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!h.pair) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [h.pair]);
  const left = h.pair ? Math.max(0, Math.round((new Date(h.pair.expiresAt).getTime() - now) / 1000)) : 0;
  async function copy() {
    if (!h.pair) return;
    try {
      await navigator.clipboard.writeText(h.pair.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* panoya yazılamadı */
    }
  }
  return (
    <ol className={h.state?.linked ? "sf-setup is-repair" : "sf-setup"}>
      {!h.state?.linked ? <>
      <li>
        <b>1</b>
        <div>
          <strong>Runner'ı indirin</strong>
          <p>Şefim'in kurulu olduğu kasa bilgisayarına. Windows uyarırsa "Ek bilgi → Yine de çalıştır".</p>
          <a className="sf-btn" href={DOWNLOAD_URL} download="Runner.exe">
            <Download size={16} aria-hidden /> İndir
          </a>
        </div>
      </li>
      <li>
        <b>2</b>
        <div>
          <strong>Şefim'i bulsun</strong>
          <p>
            Windows’ta Şefim’i arar. Bulamazsa <code>connectionstring.txt</code> dosyasını penceresine sürükleyin.
          </p>
        </div>
      </li>
      </> : null}
      <li>
        <b>{h.state?.linked ? <KeyRound size={16} aria-hidden /> : 3}</b>
        <div>
          <strong>Kodu yazın</strong>
          {h.pair ? (
            <div className="sf-code" aria-live="polite">
              <button type="button" onClick={() => void copy()} aria-label="Kodu kopyala">
                <span>{h.pair.code}</span>
                {copied ? <Check size={17} /> : <Copy size={17} />}
              </button>
              <p>
                <Loader2 size={13} className="sf-spin" aria-hidden /> Runner bekleniyor · {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
              </p>
            </div>
          ) : (
            <>
              <p>15 dakika geçerli, tek kullanımlık kod.</p>
              <button type="button" className="sf-btn is-primary" disabled={h.busy === 'code'} onClick={() => void h.newCode()}>
                {h.busy === 'code' ? <Loader2 size={16} className="sf-spin" aria-hidden /> : <KeyRound size={16} aria-hidden />} Kod al
              </button>
            </>
          )}
        </div>
      </li>
    </ol>
  );
}

/* ───────────── Gelenler: ürün ürün karar paneli ───────────── */
const STATUS: Record<Status, { label: string; tone: string }> = {
  new: { label: 'Yeni', tone: 'new' },
  link: { label: 'Eşleşme önerisi', tone: 'link' },
  update: { label: 'Değişti', tone: 'update' },
  same: { label: 'Güncel', tone: 'same' },
  skip: { label: 'Alınmıyor', tone: 'skip' },
  gone: { label: "Şefim'de yok", tone: 'gone' },
};
type Filter = 'pending' | Status | 'all';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'pending', label: 'Bekleyen' },
  { id: 'new', label: 'Yeni' },
  { id: 'link', label: 'Eşleşme önerisi' },
  { id: 'update', label: 'Değişen' },
  { id: 'gone', label: 'Kalkan' },
  { id: 'same', label: 'Güncel' },
  { id: 'skip', label: 'Alınmayan' },
  { id: 'all', label: 'Tümü' },
];
const isPending = (i: ReviewItem) => i.status === 'new' || i.status === 'link' || i.status === 'update' || i.status === 'gone';

function changeText(i: ReviewItem) {
  const c = i.changes;
  if (!c) return '';
  return [
    c.price ? `${tl(c.price[0])} → ${tl(c.price[1])}` : '',
    c.name ? `ad: ${c.name[1]}` : '',
    c.group ? `grup: ${c.group[1]}` : '',
    c.options ? 'porsiyon/seçenekler' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

function ReviewTab({ h, onPick }: { h: SefimHook; onPick: (i: ReviewItem) => void }) {
  const items = h.review?.items ?? null;
  const pendingCount = items ? items.filter(isPending).length : 0;
  const [filter, setFilter] = useState<Filter>('pending');
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const auto = h.state?.settings.autoApply;

  useEffect(() => {
    // Bekleyen kalmadıysa listeyi boş bırakma
    if (items && filter === 'pending' && pendingCount === 0) setFilter('all');
  }, [items, filter, pendingCount]);
  useEffect(() => {
    if (!items) return;
    const alive = new Set(items.filter(isPending).map((i) => i.sid));
    setPicked((p) => new Set([...p].filter((x) => alive.has(x))));
  }, [items]);

  if (!items) {
    return (
      <div className="sf-empty">
        <Loader2 size={18} className="sf-spin" aria-hidden />
        <p>Şefim'den gelenler hazırlanıyor…</p>
      </div>
    );
  }
  if (!items.length) {
    return (
      <div className="sf-empty">
        <Inbox size={22} aria-hidden />
        <p>Henüz Şefim'den ürün gelmedi. Runner bağlandıktan sonra bir dakika içinde burada görünür.</p>
      </div>
    );
  }

  const count = (f: Filter) => (f === 'all' ? items.length : f === 'pending' ? pendingCount : items.filter((i) => i.status === f).length);
  const nq = norm(q);
  const shown = items.filter(
    (i) =>
      (filter === 'all' || (filter === 'pending' ? isPending(i) : i.status === filter)) &&
      (!group || i.sefim?.group === group || i.local?.group === group) &&
      (!nq || norm(`${i.sefim?.name || ''} ${i.local?.name || ''}`).includes(nq)),
  );
  const selectable = shown.filter(isPending);
  const allPicked = selectable.length > 0 && selectable.every((i) => picked.has(i.sid));
  const toggle = (sid: number) => setPicked((p) => {
    const n = new Set(p);
    if (n.has(sid)) n.delete(sid);
    else n.add(sid);
    return n;
  });

  return (
    <div className="sf-review">
      {auto ? (
        <p className="sf-info">
          <ArrowRight size={15} aria-hidden /> Değişiklikler kendiliğinden uygulanıyor. Yine de burada bir ürünü başka bir ürüne bağlayabilir ya da almamayı seçebilirsiniz.
        </p>
      ) : null}
      {h.state?.preview?.warnings.map((w) => (
        <p key={w} className="sf-warn">
          <TriangleAlert size={15} aria-hidden /> {w}
        </p>
      ))}

      <div className="sf-filters" role="tablist" aria-label="Duruma göre süz">
        {FILTERS.filter((f) => f.id === 'all' || f.id === 'pending' || count(f.id) > 0).map((f) => (
          <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={`is-${f.id}`} onClick={() => setFilter(f.id)}>
            {f.label}
            <small>{count(f.id)}</small>
          </button>
        ))}
      </div>
      <div className="sf-tools">
        <label className="sf-search">
          <Search size={16} aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ürün ara" aria-label="Ürün ara" />
          {q ? (
            <button type="button" onClick={() => setQ('')} aria-label="Aramayı temizle">
              <X size={14} />
            </button>
          ) : null}
        </label>
        <label className="sf-select">
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Grup">
            <option value="">Tüm gruplar</option>
            {(h.review?.groups || []).map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <ChevronDown size={15} aria-hidden />
        </label>
      </div>

      <div className="sf-list" role="list">
        <div className="sf-list__head" aria-hidden>
          <span>
            {selectable.length ? (
              <input
                type="checkbox"
                checked={allPicked}
                onChange={() => setPicked(allPicked ? new Set() : new Set(selectable.map((i) => i.sid)))}
                aria-label="Görünenlerin hepsini seç"
              />
            ) : null}
          </span>
          <span>Şefim'den gelen</span>
          <span />
          <span>Menünüzde</span>
          <span />
        </div>
        {shown.length === 0 ? <p className="sf-none">Bu süzgeçte ürün yok.</p> : null}
        {shown.map((i) => (
          <ReviewRow key={i.sid} i={i} h={h} picked={picked.has(i.sid)} onToggle={() => toggle(i.sid)} onPick={() => onPick(i)} />
        ))}
      </div>

      <footer className={`sf-bar${picked.size || pendingCount ? ' is-show' : ''}`}>
        {picked.size ? (
          <>
            <span>
              <b>{picked.size}</b> ürün seçildi
            </span>
            <button type="button" className="sf-btn is-ghost" onClick={() => setPicked(new Set())}>
              Seçimi bırak
            </button>
            <button
              type="button"
              className="sf-btn is-primary"
              disabled={h.busy === 'apply'}
              onClick={() => void h.apply([...picked]).then((ok) => ok && setPicked(new Set()))}
            >
              {h.busy === 'apply' ? <Loader2 size={16} className="sf-spin" aria-hidden /> : <Check size={16} aria-hidden />} Seçilenleri uygula
            </button>
          </>
        ) : (
          <>
            <span>
              <b>{pendingCount}</b> bekleyen değişiklik
            </span>
            <button type="button" className="sf-btn is-primary" disabled={h.busy === 'apply' || !pendingCount} onClick={() => void h.apply()}>
              {h.busy === 'apply' ? <Loader2 size={16} className="sf-spin" aria-hidden /> : <Check size={16} aria-hidden />} Hepsini uygula
            </button>
          </>
        )}
      </footer>
    </div>
  );
}

function ReviewRow({ i, h, picked, onToggle, onPick }: { i: ReviewItem; h: SefimHook; picked: boolean; onToggle: () => void; onPick: () => void }) {
  const busy = h.rowBusy === i.sid;
  const st = STATUS[i.status];
  const btn = (label: string, onClick: () => void, cls = '', icon?: ReactNode) => (
    <button type="button" className={`sf-btn is-sm ${cls}`} disabled={busy || h.rowBusy !== null} onClick={onClick}>
      {icon}
      {label}
    </button>
  );
  const actions: ReactNode =
    i.status === 'new' ? (
      <>
        {btn('Ekle', () => void h.act(i.sid, 'new'), 'is-primary', <Plus size={14} aria-hidden />)}
        {btn('Bağla', onPick, '', <Link2 size={14} aria-hidden />)}
        {btn('Alma', () => void h.act(i.sid, 'skip'), 'is-ghost')}
      </>
    ) : i.status === 'link' ? (
      <>
        {btn('Onayla', () => void h.act(i.sid, 'apply'), 'is-primary', <Check size={14} aria-hidden />)}
        {btn('Değiştir', onPick, '', <Link2 size={14} aria-hidden />)}
        {btn('Alma', () => void h.act(i.sid, 'skip'), 'is-ghost')}
      </>
    ) : i.status === 'update' ? (
      <>
        {btn('Uygula', () => void h.act(i.sid, 'apply'), 'is-primary', <Check size={14} aria-hidden />)}
        {btn('Değiştir', onPick, '', <Link2 size={14} aria-hidden />)}
        {btn('Alma', () => void h.act(i.sid, 'skip'), 'is-ghost')}
      </>
    ) : i.status === 'gone' ? (
      <>
        {btn('Gizle', () => void h.act(i.sid, 'apply'), 'is-primary', <EyeOff size={14} aria-hidden />)}
        {btn('Dokunma', () => void h.act(i.sid, 'skip'), 'is-ghost')}
      </>
    ) : i.status === 'skip' ? (
      btn('Geri al', () => void h.act(i.sid, 'unskip'), '', <Undo2 size={14} aria-hidden />)
    ) : (
      <>
        {btn('Değiştir', onPick, '', <Link2 size={14} aria-hidden />)}
        {btn('Alma', () => void h.act(i.sid, 'skip'), 'is-ghost')}
      </>
    );

  return (
    <div className={`sf-item is-${st.tone}${picked ? ' is-picked' : ''}${busy ? ' is-busy' : ''}`} role="listitem">
      <span className="sf-item__check">
        {isPending(i) ? <input type="checkbox" checked={picked} onChange={onToggle} aria-label={`${i.sefim?.name || i.local?.name} seç`} /> : null}
      </span>
      <div className="sf-item__sefim">
        {i.sefim ? (
          <>
            <b>{i.sefim.name}</b>
            <small>
              {i.sefim.group} · {tl(i.sefim.price)}
              {i.sefim.options ? ` · ${i.sefim.options} seçenek` : ''}
            </small>
          </>
        ) : (
          <>
            <b className="is-muted">Şefim'den kaldırılmış</b>
            <small>Seçili gruplarda artık yok</small>
          </>
        )}
      </div>
      <div className="sf-item__mid">
        <span className={`sf-pill is-${st.tone}`}>{st.label}</span>
        <ArrowRight size={16} aria-hidden className="sf-item__arrow" />
      </div>
      <div className="sf-item__local">
        {i.local ? (
          <>
            <Thumb src={i.local.image} name={i.local.name} />
            <span>
              <b>
                {i.local.name}
                {i.manual ? <em className="sf-tag">elle bağlı</em> : null}
                {!i.local.active ? <em className="sf-tag is-muted">gizli</em> : null}
              </b>
              <small>{changeText(i) || `${i.local.group} · ${tl(i.local.price)}`}</small>
            </span>
          </>
        ) : (
          <span className="sf-item__none">
            <b>Menüde yok</b>
            <small>{i.status === 'skip' ? 'Şefim\'den alınmıyor' : 'Eklerseniz yeni ürün olur'}</small>
          </span>
        )}
      </div>
      <div className="sf-item__act">{busy ? <Loader2 size={18} className="sf-spin" aria-label="İşleniyor" /> : actions}</div>
    </div>
  );
}

/** Bağla penceresi: Şefim ürününü menüdeki herhangi bir ürüne bağlar (adlar farklı olabilir). */
function LinkPicker({ h, item, onClose }: { h: SefimHook; item: ReviewItem; onClose: () => void }) {
  const [list, setList] = useState<LocalItem[] | null>(null);
  const [q, setQ] = useState('');
  const busy = h.rowBusy === item.sid;
  useEffect(() => {
    let live = true;
    api<LocalItem[]>('/api/admin/sefim/local')
      .then((r) => live && setList(r))
      .catch(() => live && setList([]));
    return () => {
      live = false;
    };
  }, []);
  const name = item.sefim?.name || '';
  const words = new Set(norm(name).split(' ').filter((w) => w.length > 2));
  const score = (p: LocalItem) => norm(p.name).split(' ').filter((w) => words.has(w)).length;
  const nq = norm(q);
  const shown = (list || [])
    .filter((p) => !nq || norm(`${p.name} ${p.group}`).includes(nq))
    .sort((a, b) => score(b) - score(a) || a.group.localeCompare(b.group, 'tr') || a.name.localeCompare(b.name, 'tr'))
    .slice(0, 200);
  async function choose(fn: () => Promise<boolean>) {
    if (await fn()) onClose();
  }
  return (
    <AdminOverlay label={`${name} için eşleşme seç`} className="sf-overlay" busy={busy} onClose={onClose}>
      <div className="sf-picker">
        <header>
          <div>
            <small>Şefim'den gelen</small>
            <h3>{name}</h3>
            <p>
              {item.sefim?.group} · {tl(item.sefim?.price)}
            </p>
          </div>
          <button type="button" className="sf-x" onClick={onClose} disabled={busy} aria-label="Kapat">
            <X size={20} />
          </button>
        </header>
        <p className="sf-picker__hint">Menünüzdeki bir ürüne bağlayın. Adı, fotoğrafı ve açıklaması korunur; fiyat ve porsiyonlar Şefim'den gelir.</p>
        <label className="sf-search">
          <Search size={16} aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Menünüzde ara" aria-label="Menünüzde ara" />
        </label>
        <div className="sf-picker__list">
          <button type="button" className="sf-pick is-new" disabled={busy} onClick={() => void choose(() => h.act(item.sid, 'new'))}>
            <span className="sf-thumb is-plus">
              <Plus size={18} />
            </span>
            <span>
              <b>Yeni ürün olarak ekle</b>
              <small>Bağlamadan, menüye ayrı bir ürün olarak</small>
            </span>
          </button>
          {list === null ? (
            <p className="sf-none">
              <Loader2 size={15} className="sf-spin" aria-hidden /> Menünüz yükleniyor…
            </p>
          ) : null}
          {shown.map((p) => {
            const current = item.local?.id === p.id;
            const taken = p.linkedTo !== null && p.linkedTo !== item.sid;
            return (
              <button key={p.id} type="button" className={`sf-pick${current ? ' is-current' : ''}`} disabled={busy || current} onClick={() => void choose(() => h.act(item.sid, 'link', p.id))}>
                <Thumb src={p.image} name={p.name} />
                <span>
                  <b>{p.name}</b>
                  <small>
                    {p.group} · {tl(p.price)}
                    {taken ? ' · başka bir Şefim ürününe bağlı' : ''}
                  </small>
                </span>
                {current ? <em className="sf-tag">şu an bağlı</em> : score(p) > 0 && !q ? <em className="sf-tag is-soft">benzer</em> : null}
              </button>
            );
          })}
          {list && !shown.length ? <p className="sf-none">"{q}" bulunamadı.</p> : null}
        </div>
        {busy ? (
          <p className="sf-picker__busy">
            <Loader2 size={15} className="sf-spin" aria-hidden /> Bağlanıyor…
          </p>
        ) : null}
      </div>
    </AdminOverlay>
  );
}

/* ───────────── Ayarlar ───────────── */
function SettingsTab({ h }: { h: SefimHook }) {
  const [showSystem, setShowSystem] = useState(false);
  const [more, setMore] = useState(false);
  const s = h.state!;
  const d = h.draft!;
  const set = (patch: Partial<SefimSettings>) => h.setDraft({ ...d, ...patch });
  const isOn = (g: { name: string; system: boolean }) => (d.groups ? d.groups.includes(g.name) : !g.system);
  const toggleGroup = (name: string) => {
    const cur = s.groups.filter(isOn).map((g) => g.name);
    set({ groups: cur.includes(name) ? cur.filter((n) => n !== name) : [...cur, name] });
  };
  const normal = s.groups.filter((g) => !g.system);
  const system = s.groups.filter((g) => g.system);
  const modeHint = { sync: 'Yeni ürünleri ekler, değişenleri günceller.', addOnly: 'Yalnızca yeni ürünleri ekler; menüdekilere dokunmaz.', priceOnly: 'Yeni ürün eklemez; yalnızca fiyatları tazeler.' }[d.mode];
  return (
    <div className="sf-settings">
      <Row title="Şefim'den ne alınsın?" hint={modeHint} stack>
        <Seg<Mode>
          label="Eşitleme türü"
          value={d.mode}
          onChange={(mode) => set({ mode })}
          options={[
            { id: 'sync', label: 'Her şey' },
            { id: 'addOnly', label: 'Sadece yeniler' },
            { id: 'priceOnly', label: 'Sadece fiyatlar' },
          ]}
        />
      </Row>
      <Row title="Menüde hangi fiyat?" hint={s.templates.length ? 'Şefim\'deki fiyat şablonları da seçilebilir.' : 'Runner bağlanınca paket gibi diğer şablonlar da burada çıkar.'} stack>
        <Seg
          label="Fiyat kaynağı"
          value={d.price}
          onChange={(price) => set({ price })}
          options={[{ id: 'base', label: 'Masa fiyatı' }, ...s.templates.map((t) => ({ id: `t:${t.id}`, label: `${tidyPreview(t.name)} fiyatı` }))]}
        />
      </Row>
      <Row title="Değişiklikler" hint={d.autoApply ? 'Şefim\'de değişince 1 dakika içinde menüde.' : '"Gelenler" sekmesinde görür, kendiniz uygularsınız.'} stack>
        <Seg
          label="Uygulama"
          value={d.autoApply ? 'auto' : 'manual'}
          onChange={(v) => set({ autoApply: v === 'auto' })}
          options={[
            { id: 'auto', label: 'Kendiliğinden' },
            { id: 'manual', label: 'Önce ben bakayım' },
          ]}
        />
      </Row>
      <Row
        title="Hangi gruplar?"
        hint={s.groups.length ? `${s.groups.filter(isOn).length} grup seçili · seçilmeyenlerin ürünlerine dokunulmaz` : "Runner bağlanınca Şefim'deki gruplar burada listelenir."}
        block
      >
        {s.groups.length ? (
          <div className="sf-groups">
            <div className="sf-chips" role="group" aria-label="Şefim grupları">
              {normal.map((g) => (
                <button key={g.name} type="button" aria-pressed={isOn(g)} onClick={() => toggleGroup(g.name)}>
                  {isOn(g) ? <Check size={13} aria-hidden /> : null}
                  {g.label || g.name}
                  <small>{g.count}</small>
                </button>
              ))}
            </div>
            {system.length ? (
              <>
                <button type="button" className="sf-link" onClick={() => setShowSystem(!showSystem)} aria-expanded={showSystem}>
                  Paket platformu kopyaları ({system.length}) {showSystem ? 'gizle' : 'göster'}
                </button>
                {showSystem ? (
                  <div className="sf-chips is-muted" role="group" aria-label="Sistem grupları">
                    {system.map((g) => (
                      <button key={g.name} type="button" aria-pressed={isOn(g)} onClick={() => toggleGroup(g.name)}>
                        {isOn(g) ? <Check size={13} aria-hidden /> : null}
                        {g.name}
                        <small>{g.count.toLocaleString('tr-TR')}</small>
                      </button>
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}
      </Row>

      <Row title="Masa çağrılarını Şefim’de göster" hint="Garson, nargile ve hesap çağrıları ilgili masada görünür. Runner 1.3.8, Şefim’deki masa çağrı ayarlarını kullanır.">
        <Toggle on={d.waiterCalls === true} onChange={(waiterCalls) => set({ waiterCalls })} label="Masa çağrılarını Şefim’e aktar" />
      </Row>

      <OrderSettingsRows h={h} />

      <button type="button" className="sf-more" onClick={() => setMore(!more)} aria-expanded={more}>
        İnce ayarlar <ChevronDown size={16} className={more ? 'is-up' : ''} aria-hidden />
      </button>
      {more ? (
        <div className="sf-fine">
          {d.mode !== 'addOnly' ? (
            <Row title="Güncellenecek bilgiler" hint="Fotoğraf, açıklama ve çeviriler her zaman sizde kalır." stack>
              <div className="sf-chips is-small" role="group" aria-label="Güncellenecek alanlar">
                {(
                  [
                    ['name', 'Ad'],
                    ['price', 'Fiyat'],
                    ['group', 'Grup'],
                    ['options', 'Porsiyon'],
                  ] as const
                )
                  .filter(([k]) => d.mode === 'sync' || k === 'price' || k === 'options')
                  .map(([k, label]) => (
                    <button key={k} type="button" aria-pressed={d.fields[k]} onClick={() => set({ fields: { ...d.fields, [k]: !d.fields[k] } })}>
                      {d.fields[k] ? <Check size={13} aria-hidden /> : null}
                      {label}
                    </button>
                  ))}
              </div>
            </Row>
          ) : null}
          <Row title="Şefim'den silinen ürünü gizle" hint="Kapalıysa menüde olduğu gibi kalır. Hiçbir ürün silinmez.">
            <Toggle on={d.removed === 'hide'} onChange={(v) => set({ removed: v ? 'hide' : 'keep' })} label="Silinen ürünü gizle" />
          </Row>
          <Row title="Aynı adlı ürünleri kendiliğinden eşleştir" hint="Kopya açılmaz; menüdeki fotoğraf ve açıklama kalır.">
            <Toggle on={d.matchByName} onChange={(v) => set({ matchByName: v })} label="Aynı adlı ürünleri eşleştir" />
          </Row>
          <Row title="Yeni ürünler gizli gelsin" hint="Fotoğraf ekleyip sonra kendiniz açarsınız.">
            <Toggle on={!d.newVisible} onChange={(v) => set({ newVisible: !v })} label="Yeni ürünler gizli gelsin" />
          </Row>
          <Row
            title="İsimleri düzelt"
            hint={
              <>
                <s>KLASİK DÜRÜMLER</s> → Klasik Dürümler
              </>
            }
          >
            <Toggle on={d.tidyNames} onChange={(v) => set({ tidyNames: v })} label="İsimleri düzelt" />
          </Row>
        </div>
      ) : null}

      <footer className={`ig-save sf-save${h.dirty ? ' is-show' : ''}`}>
        <span>Kaydedilmemiş değişiklikler var</span>
        <button type="button" className="ig-btn ig-btn--ghost" disabled={h.busy === 'save'} onClick={h.reset}>
          Vazgeç
        </button>
        <button type="button" className="ig-btn sf-savebtn" disabled={h.busy === 'save'} onClick={() => void h.save()}>
          {h.busy === 'save' ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
      </footer>
    </div>
  );
}

/* ───────────── Geçmiş ───────────── */
function HistoryTab({ h }: { h: SefimHook }) {
  const [confirm, setConfirm] = useState(false);
  const s = h.state!;
  return (
    <div className="sf-history">
      {s.history.length ? (
        <ul>
          {s.history.map((e, i) => (
            <li key={`${e.at}-${i}`} className={e.ok ? '' : 'is-bad'}>
              <i aria-hidden />
              <span>
                <b>{(e.error || (e.summary ? describe(e.summary) : e.warnings?.[0] || 'İşlem')).replaceAll('Çırak', 'Runner')}</b>
                <small>
                  {ago(e.at)} · {e.auto ? 'kendiliğinden' : 'sizin onayınızla'}
                </small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sf-none">Henüz işlem yok.</p>
      )}
      <div className="sf-device">
        <span>
          <b>{s.device || 'Kasa bilgisayarı'}</b>
          <small>
            Runner {s.bridgeVersion || ''} · son görülme {ago(s.lastSeenAt)}
          </small>
        </span>
        {!confirm && !h.pair ? (
          <button type="button" className="sf-btn" disabled={h.busy === 'code'} onClick={() => void h.newCode()}>
            <KeyRound size={15} aria-hidden /> Yeni eşleştirme kodu
          </button>
        ) : null}
        {confirm ? (
          <>
            <button type="button" className="sf-btn is-ghost" onClick={() => setConfirm(false)}>
              Vazgeç
            </button>
            <button type="button" className="sf-btn is-danger" disabled={h.busy === 'unlink'} onClick={() => void h.unlinkNow().then(() => setConfirm(false))}>
              <Unplug size={15} aria-hidden /> Bağlantıyı kes
            </button>
          </>
        ) : (
          <button type="button" className="sf-btn" onClick={() => setConfirm(true)}>
            <Unplug size={15} aria-hidden /> Bağlantıyı kes
          </button>
        )}
      </div>
    </div>
  );
}

/* ───────────── Panel ───────────── */
type Tab = 'review' | 'settings' | 'history';
export function SefimPanel({ h }: { h: SefimHook }) {
  const [tab, setTab] = useState<Tab | null>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const detailTrigger = useRef<HTMLButtonElement | null>(null);
  const [picking, setPicking] = useState<ReviewItem | null>(null);
  useEffect(() => {
    if (tab) detailHeading.current?.focus();
  }, [tab]);
  if (h.failed && !h.state) return <p className="sf-page-note" role="alert">Şefim bilgileri yüklenemedi. Sayfayı yenileyip tekrar deneyin.</p>;
  if (!h.state || !h.draft) return <p className="sf-page-note" role="status">Yükleniyor…</p>;
  const s = h.state;
  const live = s.linked && s.online && !s.closed && !s.bridgeNote;
  const current = s.linked ? tab : 'settings';
  const pending = h.review?.items.filter(isPending) ?? [];
  const connection = !s.linked ? 'Bağlı değil' : !s.online || s.closed ? 'Çevrimdışı' : s.bridgeNote ? 'Kontrol gerekli' : 'Bağlı';
  const tabs: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: 'review', label: 'Gelenler', icon: <Inbox size={16} aria-hidden /> },
    { id: 'settings', label: 'Ayarlar', icon: <Settings2 size={16} aria-hidden /> },
    { id: 'history', label: 'Geçmiş', icon: <History size={16} aria-hidden /> },
  ];
  function openDetail(id: Tab, trigger: HTMLButtonElement) {
    detailTrigger.current = trigger;
    if (id === tab) detailHeading.current?.focus();
    else setTab(id);
  }

  return (
    <article className={`sf${h.justLinked ? ' is-party' : ''}`}>
      <header className="sf-connection-map">
        <div className="sf-map__head">
          <h2>Bağlantı akışı</h2>
          <p className={`sf-status is-${live ? 'ok' : h.status.tone}`}>
            <i aria-hidden /> {connection}
          </p>
        </div>
        <div className={`sf-map__flow${live ? ' is-live' : ''}${live && s.settings.enabled ? ' is-animated' : ''}`}>
          <div className="sf-map__node">
            <span className="sf-map__icon"><ChefHat size={24} aria-hidden /></span>
            <strong>Vega Şefim</strong>
            <small>Kasa sistemi</small>
          </div>
          <span className="sf-map__arrow" aria-hidden><ArrowRight size={16} /></span>
          <div className="sf-map__node">
            <span className="sf-map__icon is-runner"><CirakMark size={30} /></span>
            <strong>Runner</strong>
            <small>{s.device || 'Kasa bilgisayarı'}</small>
          </div>
          <span className="sf-map__arrow" aria-hidden><ArrowRightLeft size={16} /></span>
          <div className="sf-map__node">
            <span className="sf-map__icon"><QrCode size={24} aria-hidden /></span>
            <strong>QR Menü</strong>
            <small>Restoran paneli</small>
          </div>
        </div>
        <div className="sf-map__foot">
          <p>{h.status.text}</p>
          {s.linked && (
            <button type="button" className="sf-btn is-primary" aria-expanded={tab === 'review'} aria-controls="runner-details" onClick={(event) => openDetail('review', event.currentTarget)}>
              <Inbox size={16} aria-hidden /> Gelenler {pending.length > 0 && <span>{pending.length}</span>}
            </button>
          )}
        </div>
      </header>

      {s.linked && s.bridgeNote ? (
        <p className="sf-warn">
          <TriangleAlert size={15} aria-hidden /> {s.bridgeNote}. Şefim açık mı kontrol edin; Runner her dakika yeniden dener.
        </p>
      ) : null}

      {!s.linked || h.pair ? <Setup h={h} /> : null}

      {s.linked ? (
        <div className="sf-directions">
          <div>
            <h3 aria-label="Şefim’den QR Menü’ye">Şefim <ArrowRight size={14} aria-hidden /> QR Menü</h3>
            {pending.length > 0 ? (
              <ul className="sf-direction-list">
                {pending.slice(0, 3).map((item) => <li key={item.sid}>{item.sefim?.name || item.local?.name}</li>)}
                {pending.length > 3 && <li className="sf-direction-more">{pending.length - 3} değişiklik daha</li>}
              </ul>
            ) : (
              <p>{h.review ? 'Bekleyen ürün değişikliği yok.' : 'Gelen değişiklikler yükleniyor…'}</p>
            )}
          </div>
          <div>
            <h3 aria-label="QR Menü’den Şefim’e">QR Menü <ArrowRight size={14} aria-hidden /> Şefim</h3>
            <dl className="sf-direction-list">
              <div><dt>QR siparişleri</dt><dd>{s.settings.orders.enabled ? 'Açık' : 'Kapalı'}</dd></div>
              <div><dt>Masa çağrıları</dt><dd>{s.settings.waiterCalls ? 'Açık' : 'Kapalı'}</dd></div>
            </dl>
          </div>
        </div>
      ) : null}

      {s.linked && (
        <div className="sf-map__actions">
          {tabs.filter((item) => item.id !== 'review').map((item) => (
            <button key={item.id} type="button" className="sf-btn" aria-expanded={tab === item.id} aria-controls="runner-details" onClick={(event) => openDetail(item.id, event.currentTarget)}>
              {item.icon} {item.label}
            </button>
          ))}
          <a href={DOWNLOAD_URL} download="Runner.exe" className="sf-btn">
            <Download size={16} aria-hidden /> Runner’ı indir
          </a>
        </div>
      )}
      <div id="runner-details">
        {current && (
          <section className="sf-workspace" aria-labelledby="runner-details-title">
            <div className="sf-detail-head">
              <h3 id="runner-details-title" ref={detailHeading} tabIndex={-1}>{s.linked ? tabs.find((item) => item.id === current)?.label : 'Bağlantı sonrası ayarlar'}</h3>
              {s.linked && (
                <button type="button" className="sf-btn" onClick={() => { setTab(null); detailTrigger.current?.focus(); }}>
                  <X size={16} aria-hidden /> Kapat
                </button>
              )}
            </div>
            {current === 'review' && <ReviewTab h={h} onPick={setPicking} />}
            {current === 'settings' && (
              <>
                {s.linked && (
                  <div className="sf-map__switch">
                    <span>Menü eşitleme</span>
                    <Toggle on={s.settings.enabled} onChange={(v) => void h.save({ enabled: v })} label="Eşitlemeyi aç/kapat" />
                  </div>
                )}
                <SettingsTab h={h} />
              </>
            )}
            {current === 'history' && <HistoryTab h={h} />}
          </section>
        )}
      </div>

      {picking ? <LinkPicker h={h} item={picking} onClose={() => setPicking(null)} /> : null}
    </article>
  );
}
