import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api';

/** Runner (Şefim köprüsü) veri katmanı: tipler, yardımcılar, durum kancası. Görünüm: runner/RunnerPanel.tsx */

/* ───────────── Sunucu ile aynı şekiller (backend/src/lib/sefim-sync.ts, sefim-link.ts) ───────────── */
export type Mode = 'sync' | 'addOnly' | 'priceOnly';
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
export type OrderSettings = {
  enabled: boolean;
  target: 'table' | 'separate';
  separateTable: string;
  when: 'approved' | 'instant';
  print: boolean;
  computerName: string;
  tables: Record<string, string>;
};
export type OrderRow = { id: number; table: string; group: string | null; sefimTable: string; status: 'held' | 'pending' | 'sent' | 'failed' | 'cancelled'; error: string | null; at: string; lines: { name: string; qty: number }[] };
export type Summary = { create: number; update: number; price: number; link: number; hide: number; show: number; groups: number; same: number; total: number };
export type HistoryEntry = { at: string; ok: boolean; auto: boolean; summary?: Summary; error?: string; warnings?: string[] };
export type SefimState = {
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
export type Status = 'new' | 'link' | 'update' | 'same' | 'skip' | 'gone';
export type ReviewItem = {
  sid: number;
  status: Status;
  manual: boolean;
  pending: boolean;
  sefim: { name: string; group: string; price: number; options: number } | null;
  local: { id: number; name: string; group: string; price: number; image: string | null; active: boolean } | null;
  changes?: { price?: [number, number]; name?: [string, string]; group?: [string, string]; options?: boolean };
};
export type Review = { items: ReviewItem[]; counts: Partial<Record<Status, number>>; groups: string[] };
export type LocalItem = { id: number; name: string; group: string; price: number; image: string | null; active: boolean; linkedTo: number | null };

export const DOWNLOAD_URL = '/indir/Runner.exe?v=1.3.9';
const apiError = (e: unknown) => (e instanceof Error ? e.message : 'İşlem tamamlanamadı.');
export const tl = (n: number | undefined) => (n == null ? '—' : `${n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} ₺`);
export const norm = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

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

export const tidyPreview = (s: string) =>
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
