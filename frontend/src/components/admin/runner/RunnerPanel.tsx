import { useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import {
  ArrowRight,
  Ban,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  EyeOff,
  History,
  Inbox,
  KeyRound,
  Link2,
  Loader2,
  Monitor,
  Plus,
  Receipt,
  Search,
  Settings2,
  TriangleAlert,
  Undo2,
  Unplug,
  X,
} from 'lucide-react';
import { api, imageUrl } from '@/lib/api';
import AdminOverlay from '../AdminOverlay';
import {
  DOWNLOAD_URL,
  ago,
  describe,
  norm,
  tidyPreview,
  tl,
  type LocalItem,
  type Mode,
  type OrderRow,
  type OrderSettings,
  type ReviewItem,
  type SefimHook,
  type SefimSettings,
  type Status,
} from '../SefimIntegration';
import './runner.css';

/* ═══════════════ Ortak küçük parçalar ═══════════════ */
const Spin = ({ size = 16 }: { size?: number }) => <Loader2 size={size} className="rx-spin" aria-hidden />;

function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className="rx-switch" onClick={() => onChange(!on)}>
      <i />
    </button>
  );
}

function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string }) {
  return (
    <div className="rx-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Ayar satırı: solda başlık + açıklama, sağda (ya da altta) denetim */
function Field({ title, hint, children, below }: { title: string; hint?: ReactNode; children?: ReactNode; below?: boolean }) {
  return (
    <div className={`rx-field${below ? ' is-below' : ''}`}>
      <div className="rx-field__text">
        <b>{title}</b>
        {hint ? <small>{hint}</small> : null}
      </div>
      {children ? <div className="rx-field__ctl">{children}</div> : null}
    </div>
  );
}

function Thumb({ src, name, size = 40 }: { src: string | null; name: string; size?: number }) {
  const style = { width: size, height: size };
  return src ? (
    <img className="rx-thumb" style={style} src={imageUrl(src)} alt="" loading="lazy" />
  ) : (
    <span className="rx-thumb is-empty" style={style}>
      {name.trim().charAt(0).toLocaleUpperCase('tr-TR') || '?'}
    </span>
  );
}

/** Telefonda liste ↔ ayrıntı geçişinde açılan bölümün başına kaydırır */
function useMobileJump(detail: boolean) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!window.matchMedia('(max-width: 760px)').matches) return;
    requestAnimationFrame(() => document.querySelector(detail ? '.rx-detail' : '.rx-list')?.scrollIntoView({ block: 'start' }));
  }, [detail]);
}

/** Telefonda ayrıntıdan listeye dönüş */
function Back({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" className="rx-back" onClick={onClick}>
      <ChevronLeft size={20} aria-hidden /> {label}
    </button>
  );
}

function Pager({ page, pages, total, per, onPage }: { page: number; pages: number; total: number; per: number; onPage: (n: number) => void }) {
  if (total === 0) return null;
  return (
    <footer className="rx-pager">
      <span>
        {page * per + 1}–{Math.min(total, (page + 1) * per)} / {total}
      </span>
      {pages > 1 ? (
        <span className="rx-pager__btns">
          <button type="button" disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Önceki sayfa">
            <ChevronLeft size={17} />
          </button>
          <em>
            {page + 1} / {pages}
          </em>
          <button type="button" disabled={page >= pages - 1} onClick={() => onPage(page + 1)} aria-label="Sonraki sayfa">
            <ChevronRight size={17} />
          </button>
        </span>
      ) : null}
    </footer>
  );
}

function Empty({ icon, title, text, children }: { icon: ReactNode; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="rx-empty">
      <span className="rx-empty__icon" aria-hidden>
        {icon}
      </span>
      <b>{title}</b>
      {text ? <p>{text}</p> : null}
      {children}
    </div>
  );
}

/* ═══════════════ Durum metinleri ═══════════════ */
const STATUS: Record<Status, { label: string; long: string }> = {
  new: { label: 'Yeni', long: 'Yeni ürün' },
  link: { label: 'Eşleşme', long: 'Eşleşme önerisi' },
  update: { label: 'Değişti', long: 'Şefim’de değişti' },
  gone: { label: 'Kalkan', long: 'Şefim’den kalktı' },
  same: { label: 'Güncel', long: 'Menüyle aynı' },
  skip: { label: 'Alınmıyor', long: 'Şefim’den alınmıyor' },
};
type Filter = 'pending' | Status | 'all';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'pending', label: 'Bekleyen' },
  { id: 'new', label: 'Yeni' },
  { id: 'update', label: 'Değişen' },
  { id: 'link', label: 'Eşleşme' },
  { id: 'gone', label: 'Kalkan' },
  { id: 'same', label: 'Güncel' },
  { id: 'skip', label: 'Alınmayan' },
  { id: 'all', label: 'Tümü' },
];
const isPending = (i: ReviewItem) => i.status === 'new' || i.status === 'link' || i.status === 'update' || i.status === 'gone';
const ORDER_STATUS: Record<OrderRow['status'], { label: string; tone: string }> = {
  held: { label: 'Garson onayı bekliyor', tone: 'warn' },
  pending: { label: 'Şefim’e gidiyor', tone: 'warn' },
  sent: { label: 'Şefim’e düştü', tone: 'ok' },
  failed: { label: 'Düşmedi', tone: 'bad' },
  cancelled: { label: 'Kapatıldı', tone: 'off' },
};

function useHeadline(h: SefimHook): { tone: 'ok' | 'warn' | 'off'; title: string; sub: string } {
  const s = h.state!;
  if (!s.linked) return { tone: 'off', title: 'Bağlı değil', sub: 'Runner ile iki dakikada kurulur' };
  if (!s.settings.enabled) return { tone: 'warn', title: 'Duraklatıldı', sub: 'Menünüz olduğu gibi kalır' };
  if (s.closed) return { tone: 'warn', title: 'Runner kapalı', sub: 'Kasa bilgisayarında Runner’ı açın' };
  if (s.online && s.bridgeNote) return { tone: 'warn', title: 'Şefim okunamıyor', sub: 'Şefim açık mı bakın' };
  if (s.online) return { tone: 'ok', title: 'Bağlı', sub: `${s.device || 'Kasa'} · ${ago(s.lastApplyAt || s.snapshotAt)} eşitlendi` };
  return { tone: 'warn', title: 'Çevrimdışı', sub: `Son görülme ${ago(s.lastSeenAt)}` };
}

/* ═══════════════ Sol sütun ═══════════════ */
type View = 'review' | 'orders' | 'history' | 'settings' | 'device';

function Rail({ h, view, filter, counts, onView, onFilter }: { h: SefimHook; view: View; filter: Filter; counts: (f: Filter) => number; onView: (v: View) => void; onFilter: (f: Filter) => void }) {
  const s = h.state!;
  const head = useHeadline(h);
  const openOrders = s.orders.filter((o) => o.status === 'failed' || o.status === 'held' || o.status === 'pending').length;
  const runnerNav: { id: View; label: string; icon: ReactNode; n?: number; alert?: boolean }[] = [
    ...(s.linked ? [{ id: 'orders' as View, label: 'Siparişler', icon: <Receipt size={16} />, n: openOrders || undefined, alert: s.orders.some((o) => o.status === 'failed') }, { id: 'history' as View, label: 'Geçmiş', icon: <History size={16} /> }] : []),
    { id: 'settings', label: 'Ayarlar', icon: <Settings2 size={16} /> },
    { id: 'device', label: s.linked ? 'Kasa bilgisayarı' : 'Kurulum', icon: <Monitor size={16} /> },
  ];
  return (
    <aside className="rx-rail">
      <div className={`rx-conn is-${head.tone}`}>
        <div className="rx-conn__row">
          <i aria-hidden />
          <span>
            <b>{head.title}</b>
            <small>{head.sub}</small>
          </span>
        </div>
        {s.linked ? (
          <label className="rx-conn__sync">
            Eşitleme
            <Switch on={s.settings.enabled} disabled={h.busy === 'save'} onChange={(v) => void h.save({ enabled: v })} label="Eşitlemeyi aç/kapat" />
          </label>
        ) : null}
      </div>

      <nav className="rx-nav" aria-label="Runner bölümleri">
        {s.linked ? (
          <div className="rx-nav__group">
            <p>Gelenler</p>
            {FILTERS.filter((f) => f.id === 'pending' || f.id === 'all' || counts(f.id) > 0).map((f) => (
              <button key={f.id} type="button" className={`is-${f.id}`} aria-current={view === 'review' && filter === f.id ? 'true' : undefined} onClick={() => onFilter(f.id)}>
                <i aria-hidden />
                <span>{f.label}</span>
                <em>{counts(f.id).toLocaleString('tr-TR')}</em>
              </button>
            ))}
          </div>
        ) : null}
        <div className="rx-nav__group">
          <p>Runner</p>
          {runnerNav.map((n) => (
            <button key={n.id} type="button" aria-current={view === n.id ? 'true' : undefined} onClick={() => onView(n.id)}>
              {n.icon}
              <span>{n.label}</span>
              {n.n ? <em className={n.alert ? 'is-alert' : ''}>{n.n}</em> : null}
            </button>
          ))}
        </div>
      </nav>
    </aside>
  );
}

/* ═══════════════ Gelenler ═══════════════ */
const PER = 20;

function ReviewView({ h, filter, onPick, onOpenSettings }: { h: SefimHook; filter: Filter; onPick: (i: ReviewItem) => void; onOpenSettings: () => void }) {
  const items = h.review?.items ?? null;
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [lastIdx, setLastIdx] = useState(0);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [detail, setDetail] = useState(false);
  useMobileJump(detail);
  const listRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<(() => void) | null>(null);

  const shown = useMemo(() => {
    if (!items) return [];
    const nq = norm(q);
    return items.filter(
      (i) =>
        (filter === 'all' || (filter === 'pending' ? isPending(i) : i.status === filter)) &&
        (!group || i.sefim?.group === group || i.local?.group === group) &&
        (!nq || norm(`${i.sefim?.name || ''} ${i.local?.name || ''}`).includes(nq)),
    );
  }, [items, filter, q, group]);

  useEffect(() => {
    setPage(0);
    setSel(null);
    setLastIdx(0);
    setDetail(false);
  }, [filter, q, group]);
  useEffect(() => {
    if (!items) return;
    const alive = new Set(items.filter(isPending).map((i) => i.sid));
    setPicked((p) => new Set([...p].filter((x) => alive.has(x))));
  }, [items]);

  const pages = Math.max(1, Math.ceil(shown.length / PER));
  // Seçili ürün listeden düştüyse (uygulandı), aynı sıradaki sonraki ürüne geç
  const current = shown.find((i) => i.sid === sel) ?? shown[Math.min(lastIdx, shown.length - 1)] ?? null;
  const currentIdx = current ? shown.indexOf(current) : -1;
  const cur = Math.min(page, pages - 1);
  const pageItems = shown.slice(cur * PER, (cur + 1) * PER);

  const choose = (i: ReviewItem, open = true) => {
    setSel(i.sid);
    const idx = shown.indexOf(i);
    setLastIdx(idx);
    setPage(Math.floor(idx / PER));
    if (open) setDetail(true);
  };

  // Klavye: ↑ ↓ gez, Enter ana işlem
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [role="dialog"]') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!shown.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = shown[Math.max(0, Math.min(shown.length - 1, currentIdx + (e.key === 'ArrowDown' ? 1 : -1)))];
        if (next) {
          choose(next, false);
          requestAnimationFrame(() => listRef.current?.querySelector('.rx-item.is-sel')?.scrollIntoView({ block: 'nearest' }));
        }
      } else if (e.key === 'Enter' && (t === document.body || t.classList.contains('rx-item')) && primaryRef.current) {
        e.preventDefault();
        primaryRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!items) {
    return (
      <div className="rx-span">
        <Empty icon={<Spin size={22} />} title="Şefim’den gelenler hazırlanıyor…" />
      </div>
    );
  }
  if (!items.length) {
    return (
      <div className="rx-span">
        <Empty icon={<Inbox size={24} />} title="Henüz ürün gelmedi" text="Runner bağlandıktan sonra bir dakika içinde Şefim’deki ürünler burada görünür." />
      </div>
    );
  }

  const pendingCount = items.filter(isPending).length;
  const selectable = pageItems.filter(isPending);
  const allPicked = selectable.length > 0 && selectable.every((i) => picked.has(i.sid));
  const toggle = (sid: number) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(sid)) n.delete(sid);
      else n.add(sid);
      return n;
    });
  const title = FILTERS.find((f) => f.id === filter)?.label || 'Gelenler';

  return (
    <>
      <section className={`rx-list${detail ? ' is-behind' : ''}`} aria-label={title}>
        <header className="rx-list__head">
          <div className="rx-list__title">
            <h2>{title}</h2>
            {picked.size ? (
              <button type="button" className="rx-link" disabled={h.busy === 'apply'} onClick={() => void h.apply([...picked]).then((ok) => ok && setPicked(new Set()))}>
                {h.busy === 'apply' ? <Spin size={14} /> : null} {picked.size} seçiliyi uygula
              </button>
            ) : pendingCount ? (
              <button type="button" className="rx-link" disabled={h.busy === 'apply'} onClick={() => void h.apply()}>
                {h.busy === 'apply' ? <Spin size={14} /> : null} Hepsini uygula
              </button>
            ) : null}
          </div>
          <label className="rx-search">
            <Search size={15} aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ürün ara" aria-label="Ürün ara" />
            {q ? (
              <button type="button" onClick={() => setQ('')} aria-label="Aramayı temizle">
                <X size={13} />
              </button>
            ) : null}
          </label>
          <div className="rx-list__tools">
            <label className="rx-select">
              <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Grup">
                <option value="">Tüm gruplar</option>
                {(h.review?.groups || []).map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} aria-hidden />
            </label>
            {selectable.length ? (
              <button type="button" className="rx-link is-quiet" onClick={() => setPicked(allPicked ? new Set() : new Set([...picked, ...selectable.map((i) => i.sid)]))}>
                {allPicked ? 'Seçimi kaldır' : 'Sayfayı seç'}
              </button>
            ) : null}
          </div>
          {h.state?.settings.autoApply ? (
            <p className="rx-note">
              Değişiklikler kendiliğinden uygulanıyor.{' '}
              <button type="button" className="rx-link is-inline" onClick={onOpenSettings}>
                Ayarlar
              </button>
            </p>
          ) : null}
          {h.state?.preview?.warnings.map((w) => (
            <p key={w} className="rx-note is-warn">
              <TriangleAlert size={14} aria-hidden /> {w}
            </p>
          ))}
        </header>

        <div className="rx-list__body" ref={listRef} role="listbox" aria-label="Ürünler">
          {pageItems.length === 0 ? <p className="rx-none">Bu süzgeçte ürün yok.</p> : null}
          {pageItems.map((i) => {
            const on = current?.sid === i.sid;
            const c = i.changes;
            const sub = c?.price
              ? `${tl(c.price[0])} → ${tl(c.price[1])}`
              : i.status === 'link' && i.local
                ? `→ ${i.local.name}`
                : i.status === 'gone'
                  ? 'Şefim’de artık yok'
                  : `${i.sefim?.group || i.local?.group || ''} · ${tl(i.sefim?.price ?? i.local?.price)}`;
            return (
              <div
                key={i.sid}
                role="option"
                tabIndex={-1}
                aria-selected={on}
                className={`rx-item is-${i.status}${on ? ' is-sel' : ''}${picked.has(i.sid) ? ' is-picked' : ''}`}
                onClick={() => choose(i)}
              >
                <span className="rx-item__check" onClick={(e) => e.stopPropagation()}>
                  {isPending(i) ? (
                    <label className="rx-check">
                      <input type="checkbox" checked={picked.has(i.sid)} onChange={() => toggle(i.sid)} aria-label={`${i.sefim?.name || i.local?.name} seç`} />
                      <i aria-hidden>
                        <Check size={11} strokeWidth={3.5} />
                      </i>
                    </label>
                  ) : null}
                </span>
                <span className="rx-item__text">
                  <b>{i.sefim?.name || i.local?.name}</b>
                  <small>{sub}</small>
                </span>
                <span className={`rx-tag is-${i.status}`}>{STATUS[i.status].label}</span>
              </div>
            );
          })}
        </div>
        <Pager
          page={cur}
          pages={pages}
          total={shown.length}
          per={PER}
          onPage={(n) => {
            setPage(n);
            const first = shown[n * PER];
            if (first) {
              setSel(first.sid);
              setLastIdx(n * PER);
            }
            listRef.current?.scrollTo({ top: 0 });
          }}
        />
      </section>

      <section className={`rx-detail${detail ? ' is-front' : ''}`} aria-label="Ürün ayrıntısı">
        <Back onClick={() => setDetail(false)} label={title} />
        {current ? (
          <ItemDetail key={current.sid} h={h} i={current} onPick={() => onPick(current)} primaryRef={primaryRef} />
        ) : (
          <Empty icon={<Inbox size={24} />} title="Bir ürün seçin" text="Listeden bir ürüne dokunun; ayrıntısı ve kararı burada görünür." />
        )}
      </section>
    </>
  );
}

function ItemDetail({ h, i, onPick, primaryRef }: { h: SefimHook; i: ReviewItem; onPick: () => void; primaryRef: MutableRefObject<(() => void) | null> }) {
  const busy = h.rowBusy === i.sid;
  const lock = h.rowBusy !== null;
  const run = (a: 'new' | 'skip' | 'unskip' | 'apply') => () => void h.act(i.sid, a);
  const c = i.changes || {};
  type Act = { label: string; icon: ReactNode; on: () => void; kind?: 'primary' | 'quiet' };
  const acts: Act[] =
    i.status === 'new'
      ? [
          { label: 'Menüye ekle', icon: <Plus size={16} />, on: run('new'), kind: 'primary' },
          { label: 'Menüdeki ürüne bağla', icon: <Link2 size={16} />, on: onPick },
          { label: 'Şefim’den alma', icon: <Ban size={16} />, on: run('skip'), kind: 'quiet' },
        ]
      : i.status === 'link'
        ? [
            { label: 'Eşleşmeyi onayla', icon: <Check size={16} />, on: run('apply'), kind: 'primary' },
            { label: 'Başka ürüne bağla', icon: <Link2 size={16} />, on: onPick },
            { label: 'Şefim’den alma', icon: <Ban size={16} />, on: run('skip'), kind: 'quiet' },
          ]
        : i.status === 'update'
          ? [
              { label: 'Uygula', icon: <Check size={16} />, on: run('apply'), kind: 'primary' },
              { label: 'Başka ürüne bağla', icon: <Link2 size={16} />, on: onPick },
              { label: 'Şefim’den alma', icon: <Ban size={16} />, on: run('skip'), kind: 'quiet' },
            ]
          : i.status === 'gone'
            ? [
                { label: 'Menüde gizle', icon: <EyeOff size={16} />, on: run('apply'), kind: 'primary' },
                { label: 'Dokunma', icon: <Ban size={16} />, on: run('skip'), kind: 'quiet' },
              ]
            : i.status === 'skip'
              ? [{ label: 'Geri al', icon: <Undo2 size={16} />, on: run('unskip'), kind: 'primary' }]
              : [
                  { label: 'Başka ürüne bağla', icon: <Link2 size={16} />, on: onPick },
                  { label: 'Şefim’den alma', icon: <Ban size={16} />, on: run('skip'), kind: 'quiet' },
                ];
  const primary = acts.find((a) => a.kind === 'primary');
  primaryRef.current = primary && !lock ? primary.on : null;

  const note =
    i.status === 'new'
      ? 'Bu ürün menünüzde yok. Ekleyebilir ya da menüdeki bir ürüne bağlayabilirsiniz.'
      : i.status === 'link'
        ? 'Adı benzeyen bir ürün bulundu. Onaylarsanız fiyat ve porsiyonlar bundan sonra Şefim’den gelir.'
        : i.status === 'update'
          ? 'Uygularsanız yalnızca değişen bilgiler güncellenir.'
          : i.status === 'gone'
            ? 'Bu ürün Şefim’de artık yok. Gizlerseniz menüden kalkar; silinmez.'
            : i.status === 'skip'
              ? 'Bu ürün Şefim’den alınmıyor; menünüze dokunulmaz.'
              : 'Menüdeki ürün Şefim ile aynı.';

  return (
    <div className="rx-sheet">
      <div className="rx-sheet__head">
        <span className={`rx-tag is-${i.status} is-lg`}>{STATUS[i.status].long}</span>
        <h1>{i.sefim?.name || i.local?.name}</h1>
        <p>{[i.sefim?.group || i.local?.group, i.sefim?.options ? `${i.sefim.options} porsiyon/seçenek` : '', i.manual ? 'elle bağlı' : ''].filter(Boolean).join(' · ')}</p>
      </div>

      <div className="rx-compare">
        <article className={`rx-box${i.local ? '' : ' is-void'}`}>
          <small>Menünüzde</small>
          {i.local ? (
            <>
              {i.local.image ? (
                <div className="rx-box__photo">
                  <img src={imageUrl(i.local.image)} alt="" />
                </div>
              ) : null}
              <b>
                {i.local.name}
                {!i.local.active ? <em className="rx-mini">gizli</em> : null}
              </b>
              <span className="rx-box__group">{c.group ? <s>{c.group[0]}</s> : i.local.group}</span>
              <strong className={c.price ? 'is-old' : ''}>{tl(c.price ? c.price[0] : i.local.price)}</strong>
            </>
          ) : (
            <div className="rx-box__void">
              <Plus size={20} aria-hidden />
              {i.status === 'skip' ? 'Menüye alınmıyor' : 'Menüde yok'}
            </div>
          )}
        </article>
        <span className="rx-compare__arrow" aria-hidden>
          <ArrowRight size={18} />
        </span>
        <article className={`rx-box is-sefim${i.sefim ? '' : ' is-void'}`}>
          <small>Şefim’de</small>
          {i.sefim ? (
            <>
              <b className={c.name ? 'is-new' : ''}>{i.sefim.name}</b>
              <span className={`rx-box__group${c.group ? ' is-new' : ''}`}>{i.sefim.group}</span>
              <strong className={c.price ? 'is-new' : ''}>{tl(i.sefim.price)}</strong>
              <ul className="rx-box__facts">
                {c.options ? <li className="is-new">Porsiyon/seçenekler değişti</li> : null}
                {i.sefim.options ? <li>{i.sefim.options} porsiyon/seçenek</li> : null}
                <li>Fotoğraf, açıklama ve çeviriler sizde kalır</li>
              </ul>
            </>
          ) : (
            <div className="rx-box__void">
              <Ban size={20} aria-hidden />
              Şefim’de artık yok
            </div>
          )}
        </article>
      </div>

      <p className="rx-sheet__note">{note}</p>

      <div className="rx-acts">
        {acts.map((a) => (
          <button key={a.label} type="button" className={`rx-btn${a.kind === 'primary' ? ' is-primary' : a.kind === 'quiet' ? ' is-quiet' : ''}`} disabled={lock} onClick={a.on}>
            {busy && a.kind === 'primary' ? <Spin /> : a.icon}
            {a.label}
          </button>
        ))}
      </div>
      <p className="rx-keys" aria-hidden>
        <kbd>↑</kbd> <kbd>↓</kbd> ürünler arasında gez · <kbd>Enter</kbd> {primary ? primary.label.toLocaleLowerCase('tr-TR') : 'ana işlem'}
      </p>
    </div>
  );
}

/** Şefim ürününü menüdeki herhangi bir ürüne bağlar (adlar farklı olabilir). */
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
    <AdminOverlay label={`${name} için eşleşme seç`} className="rx-overlay" busy={busy} onClose={onClose}>
      <div className="rx-modal">
        <header>
          <div>
            <small>Şefim’den gelen</small>
            <h3>{name}</h3>
            <p>
              {item.sefim?.group} · {tl(item.sefim?.price)}
            </p>
          </div>
          <button type="button" className="rx-x" onClick={onClose} disabled={busy} aria-label="Kapat">
            <X size={20} />
          </button>
        </header>
        <p className="rx-modal__hint">Menünüzdeki adı, fotoğrafı ve açıklaması korunur; fiyat ve porsiyonlar Şefim’den gelir.</p>
        <label className="rx-search">
          <Search size={15} aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Menünüzde ara" aria-label="Menünüzde ara" />
        </label>
        <div className="rx-modal__list">
          <button type="button" className="rx-pick is-new" disabled={busy} onClick={() => void choose(() => h.act(item.sid, 'new'))}>
            <span className="rx-thumb is-plus">
              <Plus size={18} />
            </span>
            <span>
              <b>Yeni ürün olarak ekle</b>
              <small>Bağlamadan, menüye ayrı ürün olarak</small>
            </span>
          </button>
          {list === null ? (
            <p className="rx-none">
              <Spin size={15} /> Menünüz yükleniyor…
            </p>
          ) : null}
          {shown.map((p) => {
            const isCurrent = item.local?.id === p.id;
            const taken = p.linkedTo !== null && p.linkedTo !== item.sid;
            return (
              <button key={p.id} type="button" className={`rx-pick${isCurrent ? ' is-current' : ''}`} disabled={busy || isCurrent} onClick={() => void choose(() => h.act(item.sid, 'link', p.id))}>
                <Thumb src={p.image} name={p.name} />
                <span>
                  <b>{p.name}</b>
                  <small>
                    {p.group} · {tl(p.price)}
                    {taken ? ' · başka bir Şefim ürününe bağlı' : ''}
                  </small>
                </span>
                {isCurrent ? <em className="rx-mini">şu an bağlı</em> : score(p) > 0 && !q ? <em className="rx-mini is-ok">benzer</em> : null}
              </button>
            );
          })}
          {list && !shown.length ? <p className="rx-none">“{q}” bulunamadı.</p> : null}
        </div>
        {busy ? (
          <p className="rx-modal__busy">
            <Spin size={15} /> Bağlanıyor…
          </p>
        ) : null}
      </div>
    </AdminOverlay>
  );
}

/* ═══════════════ Siparişler ═══════════════ */
function OrdersView({ h, onOpenSettings }: { h: SefimHook; onOpenSettings: () => void }) {
  const s = h.state!;
  const list = s.orders;
  const [sel, setSel] = useState<number | null>(null);
  const [detail, setDetail] = useState(false);
  useMobileJump(detail);
  const current = list.find((o) => o.id === sel) ?? list[0] ?? null;
  const enabled = s.settings.orders.enabled;

  return (
    <>
      <section className={`rx-list${detail ? ' is-behind' : ''}`} aria-label="QR siparişleri">
        <header className="rx-list__head">
          <div className="rx-list__title">
            <h2>Siparişler</h2>
            <button type="button" className="rx-link" onClick={onOpenSettings}>
              Ayarlar
            </button>
          </div>
          <p className={`rx-note${enabled ? '' : ' is-warn'}`}>
            {enabled ? `QR siparişleri Şefim’e ${s.settings.orders.when === 'instant' ? 'hemen' : 'garson onaylayınca'} düşüyor.` : 'QR siparişleri Şefim’e düşmüyor; yalnızca garson ekranına geliyor.'}
          </p>
        </header>
        <div className="rx-list__body" role="listbox" aria-label="Siparişler">
          {list.length === 0 ? <p className="rx-none">Henüz QR siparişi yok.</p> : null}
          {list.map((o) => {
            const st = ORDER_STATUS[o.status];
            const on = current?.id === o.id;
            return (
              <div
                key={o.id}
                role="option"
                aria-selected={on}
                className={`rx-item is-order${on ? ' is-sel' : ''}`}
                onClick={() => {
                  setSel(o.id);
                  setDetail(true);
                }}
              >
                <span className={`rx-dot is-${st.tone}`} aria-hidden />
                <span className="rx-item__text">
                  <b>{o.sefimTable || o.table}</b>
                  <small>{o.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')}</small>
                </span>
                <span className="rx-time">{ago(o.at)}</span>
              </div>
            );
          })}
        </div>
      </section>
      <section className={`rx-detail${detail ? ' is-front' : ''}`} aria-label="Sipariş ayrıntısı">
        <Back onClick={() => setDetail(false)} label="Siparişler" />
        {current ? (
          <div className="rx-sheet">
            <div className="rx-sheet__head">
              <span className={`rx-tag is-order-${ORDER_STATUS[current.status].tone} is-lg`}>{ORDER_STATUS[current.status].label}</span>
              <h1>{current.sefimTable || current.table}</h1>
              <p>
                {current.sefimTable && current.sefimTable !== current.table ? `Menüde ${current.table} · ` : ''}
                {ago(current.at)}
              </p>
            </div>
            <div className="rx-card">
              <ul className="rx-lines">
                {current.lines.map((l, k) => (
                  <li key={k}>
                    <em>{l.qty}×</em>
                    {l.name}
                  </li>
                ))}
              </ul>
            </div>
            {current.status === 'failed' ? (
              <>
                <p className="rx-note is-bad">
                  <TriangleAlert size={15} aria-hidden /> {(current.error || 'Sipariş Şefim’e düşmedi').replace(/\.?$/, '.')} Kasada elle girin ya da tekrar deneyin.
                </p>
                <div className="rx-acts">
                  <button type="button" className="rx-btn is-primary" onClick={() => void h.orderAct(current.id, 'retry')}>
                    <Undo2 size={16} /> Tekrar dene
                  </button>
                  <button type="button" className="rx-btn" onClick={() => void h.orderAct(current.id, 'dismiss')}>
                    <Check size={16} /> Elle girdim
                  </button>
                </div>
              </>
            ) : (
              <p className="rx-sheet__note">
                {current.status === 'sent'
                  ? 'Sipariş Şefim’de ilgili masaya düştü.'
                  : current.status === 'held'
                    ? 'Garson “Hallettim” deyince Şefim’e gönderilecek.'
                    : current.status === 'pending'
                      ? 'Runner bir sonraki turda Şefim’e yazacak.'
                      : 'Bu sipariş kapatıldı.'}
              </p>
            )}
          </div>
        ) : (
          <Empty icon={<Receipt size={24} />} title="Sipariş yok" text="QR menüden gelen siparişler burada listelenir." />
        )}
      </section>
    </>
  );
}

/* ═══════════════ Ayarlar ═══════════════ */
type Pane = 'sync' | 'groups' | 'orders' | 'advanced';

function OrdersForm({ h }: { h: SefimHook }) {
  const s = h.state!;
  const d = h.draft!;
  const o = d.orders;
  const setO = (patch: Partial<OrderSettings>) => h.setDraft({ ...d, orders: { ...o, ...patch } });
  const fromSefim = d.tableGroups === 'sefim' && s.tables.length > 0;
  const tableSummary = s.tables.map((t) => `${t.name} ${t.count}`).join(' · ');
  const unmapped = o.target === 'table' && !fromSefim ? s.qrGroups.filter((g) => !o.tables[g.slug]) : [];
  return (
    <div className="rx-card">
      <Field
        title="Masa grupları"
        hint={
          s.tables.length
            ? d.tableGroups === 'sefim'
              ? `Barkod Yazdır’daki gruplar Şefim ile aynı: ${tableSummary}`
              : `Şefim’de: ${tableSummary}`
            : 'Runner’ın yeni sürümü bağlanınca Şefim’deki masa grupları burada görünür.'
        }
        below
      >
        <Seg label="Masa grupları" value={d.tableGroups} onChange={(tableGroups) => h.setDraft({ ...d, tableGroups })} options={[{ id: 'sefim', label: 'Şefim’den gelsin' }, { id: 'keep', label: 'Mevcut dursun' }]} />
      </Field>
      <Field title="Masa çağrıları Şefim’de görünsün" hint="Garson, nargile ve hesap çağrıları ilgili masada görünür.">
        <Switch on={d.waiterCalls === true} onChange={(waiterCalls) => h.setDraft({ ...d, waiterCalls })} label="Masa çağrılarını Şefim’e aktar" />
      </Field>
      <Field title="QR siparişleri Şefim’e düşsün" hint={o.enabled ? 'Şefim’de “QR MENÜ” adıyla görünür.' : 'Kapalıyken siparişler yalnızca garson ekranına gelir.'}>
        <Switch on={o.enabled} onChange={(enabled) => setO({ enabled })} label="QR siparişleri Şefim’e düşsün" />
      </Field>
      {o.enabled ? (
        <>
          <Field title="Nereye?" hint={o.target === 'table' ? 'Masada açık adisyon varsa ona eklenir, yoksa yenisi açılır.' : 'Bütün QR siparişleri Şefim’de tek masada toplanır.'} below>
            <Seg label="Siparişin düşeceği yer" value={o.target} onChange={(target) => setO({ target })} options={[{ id: 'table', label: 'Kendi masasına' }, { id: 'separate', label: 'Ayrı QR masasına' }]} />
          </Field>
          {o.target === 'separate' ? (
            <Field title="Şefim’deki masa adı" hint="Bu adla bir masa açılır (ör. QR MENÜ)." below>
              <input className="rx-input" value={o.separateTable} maxLength={40} aria-label="Şefim'deki masa adı" onChange={(e) => setO({ separateTable: e.target.value })} />
            </Field>
          ) : fromSefim ? null : (
            <Field
              title="Masa eşleşmesi"
              hint={
                unmapped.length
                  ? `${unmapped.length} grubun Şefim karşılığı yok; bu gruplardan gelen sipariş elle girilir. Masa gruplarını “Şefim’den gelsin” yaparsanız kendiliğinden eşleşir.`
                  : 'Örn. Salon için “S-” yazılırsa Salon 5, Şefim’de S-5 olur.'
              }
              below
            >
              <div className="rx-map">
                {s.qrGroups.map((g) => (
                  <label key={g.slug}>
                    <span>{g.name}</span>
                    <input
                      className="rx-input"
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
            </Field>
          )}
          <Field title="Ne zaman?" hint={o.when === 'approved' ? 'Garson “Hallettim” deyince. Şaka siparişler Şefim’e gitmez.' : 'Müşteri gönderir göndermez.'} below>
            <Seg label="Gönderme anı" value={o.when} onChange={(when) => setO({ when })} options={[{ id: 'approved', label: 'Garson onaylayınca' }, { id: 'instant', label: 'Hemen' }]} />
          </Field>
          <Field title="Mutfak fişi çıksın" hint="Şefim kendi siparişlerindeki gibi mutfak yazıcısına basar.">
            <Switch on={o.print} onChange={(print) => setO({ print })} label="Mutfak fişi çıksın" />
          </Field>
        </>
      ) : null}
    </div>
  );
}

function SettingsView({ h, initial }: { h: SefimHook; initial: Pane }) {
  const [pane, setPane] = useState<Pane>(initial);
  const [detail, setDetail] = useState(false);
  useMobileJump(detail);
  const [showSystem, setShowSystem] = useState(false);
  useEffect(() => setPane(initial), [initial]);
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
  const modeLabel = { sync: 'Her şey', addOnly: 'Yalnız yeniler', priceOnly: 'Yalnız fiyat' }[d.mode];
  const modeHint = { sync: 'Yeni ürünleri ekler, değişenleri günceller.', addOnly: 'Yalnızca yeni ürünleri ekler; menüdekilere dokunmaz.', priceOnly: 'Yeni ürün eklemez; yalnızca fiyatları tazeler.' }[d.mode];
  const priceLabel = d.price === 'base' ? 'masa fiyatı' : `${tidyPreview(s.templates.find((t) => `t:${t.id}` === d.price)?.name || 'şablon')} fiyatı`;
  const panes: { id: Pane; title: string; sum: string }[] = [
    { id: 'sync', title: 'Eşitleme', sum: `${modeLabel} · ${priceLabel} · ${d.autoApply ? 'kendiliğinden' : 'onaylı'}` },
    { id: 'groups', title: 'Gruplar', sum: s.groups.length ? `${s.groups.filter(isOn).length} / ${s.groups.length} grup alınıyor` : 'Runner bağlanınca gelir' },
    { id: 'orders', title: 'Masalar ve siparişler', sum: d.orders.enabled ? `QR siparişi Şefim’e ${d.orders.when === 'instant' ? 'hemen' : 'onayla'} düşer` : 'QR siparişi Şefim’e düşmez' },
    { id: 'advanced', title: 'Gelişmiş', sum: 'Güncellenecek bilgiler, adlar, gizleme' },
  ];
  const current = panes.find((p) => p.id === pane)!;

  const body =
    pane === 'sync' ? (
      <div className="rx-card">
        <Field title="Şefim’den ne alınsın?" hint={modeHint} below>
          <Seg<Mode> label="Eşitleme türü" value={d.mode} onChange={(mode) => set({ mode })} options={[{ id: 'sync', label: 'Her şey' }, { id: 'addOnly', label: 'Yalnız yeniler' }, { id: 'priceOnly', label: 'Yalnız fiyat' }]} />
        </Field>
        <Field title="Menüde hangi fiyat?" hint={s.templates.length ? 'Şefim’deki fiyat şablonları da seçilebilir.' : 'Runner bağlanınca paket gibi diğer şablonlar da burada çıkar.'} below>
          <Seg label="Fiyat kaynağı" value={d.price} onChange={(price) => set({ price })} options={[{ id: 'base', label: 'Masa' }, ...s.templates.map((t) => ({ id: `t:${t.id}`, label: tidyPreview(t.name) }))]} />
        </Field>
        <Field title="Değişiklikler" hint={d.autoApply ? 'Şefim’de değişince bir dakika içinde menüde.' : '“Gelenler”de görür, kendiniz uygularsınız.'} below>
          <Seg label="Uygulama" value={d.autoApply ? 'auto' : 'manual'} onChange={(v) => set({ autoApply: v === 'auto' })} options={[{ id: 'auto', label: 'Kendiliğinden' }, { id: 'manual', label: 'Önce ben bakayım' }]} />
        </Field>
      </div>
    ) : pane === 'groups' ? (
      <div className="rx-card">
        {s.groups.length ? (
          <div className="rx-groups">
            <p>Seçilen grupların ürünleri menüye gelir; seçilmeyenlerin ürünlerine dokunulmaz.</p>
            <div className="rx-chips" role="group" aria-label="Şefim grupları">
              {normal.map((g) => (
                <button key={g.name} type="button" aria-pressed={isOn(g)} onClick={() => toggleGroup(g.name)}>
                  {g.label || g.name}
                  <small>{g.count.toLocaleString('tr-TR')}</small>
                </button>
              ))}
            </div>
            {system.length ? (
              <>
                <button type="button" className="rx-link" onClick={() => setShowSystem(!showSystem)} aria-expanded={showSystem}>
                  Paket platformu kopyaları ({system.length}) {showSystem ? 'gizle' : 'göster'}
                </button>
                {showSystem ? (
                  <div className="rx-chips is-muted" role="group" aria-label="Sistem grupları">
                    {system.map((g) => (
                      <button key={g.name} type="button" aria-pressed={isOn(g)} onClick={() => toggleGroup(g.name)}>
                        {g.name}
                        <small>{g.count.toLocaleString('tr-TR')}</small>
                      </button>
                    ))}
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        ) : (
          <Field title="Henüz grup yok" hint="Runner bağlanınca Şefim’deki gruplar burada listelenir." />
        )}
      </div>
    ) : pane === 'orders' ? (
      <OrdersForm h={h} />
    ) : (
      <div className="rx-card">
        {d.mode !== 'addOnly' ? (
          <Field title="Güncellenecek bilgiler" hint="Fotoğraf, açıklama ve çeviriler her zaman sizde kalır." below>
            <div className="rx-chips is-small" role="group" aria-label="Güncellenecek alanlar">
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
                    {label}
                  </button>
                ))}
            </div>
          </Field>
        ) : null}
        <Field title="Şefim’den silinen ürünü gizle" hint="Kapalıysa menüde olduğu gibi kalır. Hiçbir ürün silinmez.">
          <Switch on={d.removed === 'hide'} onChange={(v) => set({ removed: v ? 'hide' : 'keep' })} label="Silinen ürünü gizle" />
        </Field>
        <Field title="Aynı adlı ürünleri eşleştir" hint="Kopya açılmaz; menüdeki fotoğraf ve açıklama kalır.">
          <Switch on={d.matchByName} onChange={(v) => set({ matchByName: v })} label="Aynı adlı ürünleri eşleştir" />
        </Field>
        <Field title="Yeni ürünler gizli gelsin" hint="Fotoğraf ekleyip sonra kendiniz açarsınız.">
          <Switch on={!d.newVisible} onChange={(v) => set({ newVisible: !v })} label="Yeni ürünler gizli gelsin" />
        </Field>
        <Field
          title="İsimleri düzelt"
          hint={
            <>
              <s>KLASİK DÜRÜMLER</s> → Klasik Dürümler
            </>
          }
        >
          <Switch on={d.tidyNames} onChange={(v) => set({ tidyNames: v })} label="İsimleri düzelt" />
        </Field>
      </div>
    );

  return (
    <>
      <section className={`rx-list${detail ? ' is-behind' : ''}`} aria-label="Ayar bölümleri">
        <header className="rx-list__head">
          <div className="rx-list__title">
            <h2>Ayarlar</h2>
          </div>
          {!s.linked ? <p className="rx-note">Bağlanınca nasıl çalışsın? Şimdiden ayarlayabilirsiniz.</p> : null}
        </header>
        <div className="rx-list__body" role="listbox" aria-label="Ayar bölümleri">
          {panes.map((p) => (
            <div
              key={p.id}
              role="option"
              aria-selected={pane === p.id}
              className={`rx-item is-pane${pane === p.id ? ' is-sel' : ''}`}
              onClick={() => {
                setPane(p.id);
                setDetail(true);
              }}
            >
              <span className="rx-item__text">
                <b>{p.title}</b>
                <small>{p.sum}</small>
              </span>
              <ChevronRight size={17} className="rx-item__chev" aria-hidden />
            </div>
          ))}
        </div>
      </section>
      <section className={`rx-detail${detail ? ' is-front' : ''}`} aria-label={current.title}>
        <Back onClick={() => setDetail(false)} label="Ayarlar" />
        <div className="rx-sheet" key={pane}>
          <div className="rx-sheet__head">
            <h1>{current.title}</h1>
          </div>
          {body}
        </div>
        {h.dirty ? (
          <div className="rx-savebar" role="region" aria-label="Kaydedilmemiş değişiklikler">
            <span>Kaydedilmemiş değişiklik var</span>
            <button type="button" className="rx-btn is-quiet" disabled={h.busy === 'save'} onClick={h.reset}>
              Vazgeç
            </button>
            <button type="button" className="rx-btn is-primary" disabled={h.busy === 'save'} onClick={() => void h.save()}>
              {h.busy === 'save' ? <Spin /> : <Check size={16} />} Kaydet
            </button>
          </div>
        ) : null}
      </section>
    </>
  );
}

/* ═══════════════ Geçmiş ═══════════════ */
function HistoryView({ h }: { h: SefimHook }) {
  const s = h.state!;
  return (
    <section className="rx-span" aria-label="Geçmiş">
      <div className="rx-sheet is-wide">
        <div className="rx-sheet__head">
          <h1>Geçmiş</h1>
          <p>Şefim’den menünüze yapılan her eşitleme.</p>
        </div>
        {s.history.length ? (
          <ol className="rx-timeline">
            {s.history.map((e, k) => (
              <li key={`${e.at}-${k}`} className={e.ok ? '' : 'is-bad'}>
                <i aria-hidden />
                <span>
                  <b>{(e.error || (e.summary ? describe(e.summary) : e.warnings?.[0] || 'İşlem')).replaceAll('Çırak', 'Runner')}</b>
                  <small>
                    {ago(e.at)} · {e.auto ? 'kendiliğinden' : 'sizin onayınızla'}
                  </small>
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <Empty icon={<History size={24} />} title="Henüz işlem yok" text="Şefim’den gelen her değişiklik burada sırayla görünür." />
        )}
      </div>
    </section>
  );
}

/* ═══════════════ Kasa bilgisayarı / Kurulum ═══════════════ */
function DeviceView({ h }: { h: SefimHook }) {
  const s = h.state!;
  const [now, setNow] = useState(Date.now());
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState(false);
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
    <section className="rx-span" aria-label={s.linked ? 'Kasa bilgisayarı' : 'Kurulum'}>
      <div className="rx-sheet is-wide">
        <div className="rx-sheet__head">
          <h1>{s.linked ? 'Kasa bilgisayarı' : 'Kurulum'}</h1>
          <p>{s.linked ? 'Runner, Şefim’in kurulu olduğu bilgisayarda çalışır ve menünüzü Şefim ile eşit tutar.' : 'Üç adımda Şefim’i menünüze bağlayın.'}</p>
        </div>

        {s.linked ? (
          <div className="rx-card rx-device">
            <span className="rx-device__icon" aria-hidden>
              <Monitor size={22} />
            </span>
            <span className="rx-device__text">
              <b>{s.device || 'Kasa bilgisayarı'}</b>
              <small>
                Runner {s.bridgeVersion || '—'} · son görülme {ago(s.lastSeenAt)}
              </small>
            </span>
            <span className={`rx-tag ${s.online ? 'is-same' : 'is-gone'}`}>{s.online ? 'Çevrimiçi' : 'Çevrimdışı'}</span>
          </div>
        ) : null}
        {s.linked && s.bridgeNote ? (
          <p className="rx-note is-warn">
            <TriangleAlert size={15} aria-hidden /> {s.bridgeNote}. Şefim açık mı kontrol edin; Runner her dakika yeniden dener.
          </p>
        ) : null}

        <ol className="rx-steps">
          <li>
            <span className="rx-steps__n">1</span>
            <div>
              <b>{s.linked ? 'Son sürümü indirin' : 'Runner’ı indirin'}</b>
              <p>Şefim’in kurulu olduğu kasa bilgisayarına. Windows uyarırsa “Ek bilgi → Yine de çalıştır”.</p>
            </div>
            <a className="rx-btn is-primary" href={DOWNLOAD_URL} download="Runner.exe">
              <Download size={16} /> Runner.exe
            </a>
          </li>
          {!s.linked ? (
            <li>
              <span className="rx-steps__n">2</span>
              <div>
                <b>Şefim’i kendisi bulur</b>
                <p>
                  Bulamazsa <code>connectionstring.txt</code> dosyasını Runner penceresine sürükleyin.
                </p>
              </div>
            </li>
          ) : null}
          <li className={h.pair ? 'is-active' : ''}>
            <span className="rx-steps__n">{s.linked ? 2 : 3}</span>
            <div>
              <b>{s.linked ? 'Yeniden eşleştirin' : 'Kodu Runner’a yazın'}</b>
              <p>{s.linked ? 'Bilgisayar değiştiyse ya da Runner yeniden kurulduysa yeni kod alın.' : 'Tek kullanımlık, 15 dakika geçerli.'}</p>
              {h.pair ? (
                <div className="rx-code" aria-live="polite">
                  <button type="button" className="rx-code__digits" onClick={() => void copy()} aria-label={`Kod ${h.pair.code}, kopyala`}>
                    {h.pair.code.split('').map((ch, k) => (
                      <span key={k}>{ch}</span>
                    ))}
                    <i>{copied ? <Check size={16} /> : <Copy size={16} />}</i>
                  </button>
                  <p>
                    <Spin size={14} /> Runner bekleniyor · {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
                  </p>
                </div>
              ) : null}
            </div>
            {!h.pair ? (
              <button type="button" className={`rx-btn${s.linked ? '' : ' is-primary'}`} disabled={h.busy === 'code'} onClick={() => void h.newCode()}>
                {h.busy === 'code' ? <Spin /> : <KeyRound size={16} />} Kod al
              </button>
            ) : null}
          </li>
        </ol>

        {s.linked ? (
          <div className="rx-danger">
            {confirm ? (
              <>
                <p>Runner ile bağlantı kesilsin mi? Menünüz olduğu gibi kalır.</p>
                <span>
                  <button type="button" className="rx-btn is-quiet" onClick={() => setConfirm(false)}>
                    Vazgeç
                  </button>
                  <button type="button" className="rx-btn is-danger" disabled={h.busy === 'unlink'} onClick={() => void h.unlinkNow().then(() => setConfirm(false))}>
                    {h.busy === 'unlink' ? <Spin /> : <Unplug size={16} />} Bağlantıyı kes
                  </button>
                </span>
              </>
            ) : (
              <>
                <p>Bağlantıyı keserseniz menünüz olduğu gibi kalır; eşitleme durur.</p>
                <button type="button" className="rx-btn is-danger-quiet" onClick={() => setConfirm(true)}>
                  <Unplug size={16} /> Bağlantıyı kes
                </button>
              </>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}

/* ═══════════════ Sayfa ═══════════════ */
export default function RunnerPanel({ h }: { h: SefimHook }) {
  const [view, setView] = useState<View>('review');
  const [filter, setFilter] = useState<Filter>('pending');
  const [settingsPane, setSettingsPane] = useState<Pane>('sync');
  const [picking, setPicking] = useState<ReviewItem | null>(null);
  const items = h.review?.items;
  const pendingCount = items ? items.filter(isPending).length : 0;

  // Bekleyen kalmadıysa "Tümü"ne geç; kod alınınca kurulum ekranını aç
  useEffect(() => {
    if (items && filter === 'pending' && pendingCount === 0) setFilter('all');
  }, [items, filter, pendingCount]);
  useEffect(() => {
    if (h.pair) setView('device');
  }, [h.pair]);

  if (h.failed && !h.state) {
    return (
      <p className="rx-page-note" role="alert">
        Runner bilgileri yüklenemedi. Sayfayı yenileyip tekrar deneyin.
      </p>
    );
  }
  if (!h.state || !h.draft) {
    return (
      <p className="rx-page-note" role="status">
        <Spin /> Yükleniyor…
      </p>
    );
  }
  const s = h.state;
  // Bağlı değilken Gelenler/Siparişler/Geçmiş yok: kurulum ve ayarlar
  const current: View = !s.linked && (view === 'review' || view === 'orders' || view === 'history') ? 'device' : view;
  const counts = (f: Filter) => (!items ? 0 : f === 'all' ? items.length : f === 'pending' ? pendingCount : items.filter((i) => i.status === f).length);
  const openSettings = (p: Pane) => {
    setSettingsPane(p);
    setView('settings');
  };

  return (
    <article className={`rx is-${current}`}>
      <Rail
        h={h}
        view={current}
        filter={filter}
        counts={counts}
        onView={setView}
        onFilter={(f) => {
          setFilter(f);
          setView('review');
        }}
      />
      {current === 'review' ? <ReviewView h={h} filter={filter} onPick={setPicking} onOpenSettings={() => openSettings('sync')} /> : null}
      {current === 'orders' ? <OrdersView h={h} onOpenSettings={() => openSettings('orders')} /> : null}
      {current === 'settings' ? <SettingsView h={h} initial={settingsPane} /> : null}
      {current === 'history' ? <HistoryView h={h} /> : null}
      {current === 'device' ? <DeviceView h={h} /> : null}
      {picking ? <LinkPicker h={h} item={picking} onClose={() => setPicking(null)} /> : null}
    </article>
  );
}
