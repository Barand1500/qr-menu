import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  ChefHat,
  Receipt,
  Armchair,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  EyeOff,
  KeyRound,
  LayoutGrid,
  Link2,
  Loader2,
  MoreHorizontal,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  SlidersHorizontal,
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

/* ───────────── Ortak küçük parçalar ───────────── */
function RunnerMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <path d="M20 35c-4.5 0-7.5-3.2-7.5-7.2 0-3.9 3.1-7 7-7 .9 0 1.7.1 2.5.4C23.6 17 27.4 14 32 14s8.4 3 10 7.2c.8-.3 1.6-.4 2.5-.4 3.9 0 7 3.1 7 7 0 4-3 7.2-7.5 7.2" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M21 41h22M21 41v6.5c0 1.4 1.1 2.5 2.5 2.5h17c1.4 0 2.5-1.1 2.5-2.5V41" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** iOS tarzı kayan seçim */
function Seg<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string }) {
  const i = Math.max(0, options.findIndex((o) => o.id === value));
  return (
    <div className="rn-seg" role="radiogroup" aria-label={label} style={{ ['--n' as string]: options.length, ['--i' as string]: i }}>
      <span className="rn-seg__thumb" aria-hidden />
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className="rn-switch" onClick={() => onChange(!on)}>
      <i />
    </button>
  );
}

/** Ayarlar listesinde tek satır: solda başlık + açıklama, sağda (ya da altta) denetim */
function Cell({ title, hint, children, below }: { title: string; hint?: ReactNode; children?: ReactNode; below?: boolean }) {
  return (
    <div className={`rn-cell${below ? ' is-below' : ''}`}>
      <div className="rn-cell__text">
        <b>{title}</b>
        {hint ? <small>{hint}</small> : null}
      </div>
      {children ? <div className="rn-cell__ctl">{children}</div> : null}
    </div>
  );
}

function Section({ title, foot, children }: { title?: string; foot?: ReactNode; children: ReactNode }) {
  return (
    <section className="rn-section">
      {title ? <h3>{title}</h3> : null}
      <div className="rn-list">{children}</div>
      {foot ? <p className="rn-section__foot">{foot}</p> : null}
    </section>
  );
}

function Thumb({ src, name }: { src: string | null; name: string }) {
  return src ? <img className="rn-thumb" src={imageUrl(src)} alt="" loading="lazy" /> : <span className="rn-thumb is-empty">{name.trim().charAt(0).toLocaleUpperCase('tr-TR') || '?'}</span>;
}

const Spin = ({ size = 16 }: { size?: number }) => <Loader2 size={size} className="rn-spin" aria-hidden />;

/* ───────────── Üst bölüm: canlı bağlantı şeridi ───────────── */
function useHeadline(h: SefimHook): { tone: 'ok' | 'warn' | 'off'; title: string; sub: string } {
  const s = h.state!;
  if (!s.linked) return { tone: 'off', title: "Şefim'i bağlayın", sub: 'Runner ile iki dakikada kurulur. Kurulunca menünüz Şefim ile kendiliğinden aynı kalır.' };
  if (!s.settings.enabled) return { tone: 'warn', title: 'Eşitleme duraklatıldı', sub: 'Menünüz olduğu gibi kalır. Sağdaki anahtarla yeniden açabilirsiniz.' };
  if (s.closed) return { tone: 'warn', title: 'Runner kapalı', sub: 'Kasa bilgisayarında masaüstündeki Runner simgesinden açın.' };
  if (s.online && s.bridgeNote) return { tone: 'warn', title: "Şefim okunamıyor", sub: `${s.bridgeNote}. Şefim açık mı bakın; Runner her dakika yeniden dener.` };
  if (s.online) return { tone: 'ok', title: 'Her şey yolunda', sub: `Menünüz Şefim ile eşit · son eşitleme ${ago(s.lastApplyAt || s.snapshotAt)}` };
  return { tone: 'warn', title: 'Runner çevrimdışı', sub: `Son görülme ${ago(s.lastSeenAt)}. Kasa bilgisayarı açık ve internete bağlı mı?` };
}

function Hero({ h }: { h: SefimHook }) {
  const s = h.state!;
  const head = useHeadline(h);
  const live = s.linked && s.online && s.settings.enabled && !s.bridgeNote;
  const runnerUp = s.linked && s.online;
  return (
    <header className={`rn-hero is-${head.tone}${live ? ' is-live' : ''}${h.justLinked ? ' is-party' : ''}`}>
      <div className="rn-flow" aria-hidden>
        <span className={`rn-node${runnerUp && !s.bridgeNote ? ' is-on' : ''}`}>
          <Receipt size={20} />
          <em>Şefim</em>
        </span>
        <span className={`rn-wire${runnerUp && !s.bridgeNote ? ' is-on' : ''}`}><i /></span>
        <span className={`rn-node is-core${runnerUp ? ' is-on' : ''}`}>
          <RunnerMark size={26} />
          <em>Runner</em>
        </span>
        <span className={`rn-wire${live ? ' is-on' : ''}`}><i /></span>
        <span className={`rn-node${live ? ' is-on' : ''}`}>
          <QrCode size={20} />
          <em>Menü</em>
        </span>
      </div>
      <div className="rn-hero__text" aria-live="polite">
        <h2>
          <span className="rn-dot" aria-hidden />
          {head.title}
        </h2>
        <p>{head.sub}</p>
      </div>
      {s.linked ? (
        <label className="rn-hero__switch">
          <span>Eşitleme</span>
          <Switch on={s.settings.enabled} disabled={h.busy === 'save'} onChange={(v) => void h.save({ enabled: v })} label="Eşitlemeyi aç/kapat" />
        </label>
      ) : null}
    </header>
  );
}

/* ───────────── Kurulum ───────────── */
function Setup({ h }: { h: SefimHook }) {
  const [now, setNow] = useState(Date.now());
  const [copied, setCopied] = useState(false);
  const linked = Boolean(h.state?.linked);
  useEffect(() => {
    if (!h.pair) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [h.pair]);
  const left = h.pair ? Math.max(0, Math.round((new Date(h.pair.expiresAt).getTime() - now) / 1000)) : 0;
  const ratio = Math.min(1, left / 900);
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
  const codeStep = (
    <li className={`rn-step${h.pair ? ' is-active' : ''}`}>
      <span className="rn-step__n">{linked ? <KeyRound size={15} aria-hidden /> : 3}</span>
      <div className="rn-step__body">
        <strong>{linked ? 'Yeniden eşleştirin' : 'Kodu Runner’a yazın'}</strong>
        {h.pair ? (
          <div className="rn-code" aria-live="polite">
            <button type="button" className="rn-code__digits" onClick={() => void copy()} aria-label={`Kod ${h.pair.code}, kopyala`}>
              {h.pair.code.split('').map((c, i) => (
                <span key={i} style={{ ['--d' as string]: i }}>{c}</span>
              ))}
              <i>{copied ? <Check size={16} /> : <Copy size={16} />}</i>
            </button>
            <div className="rn-code__wait">
              <svg viewBox="0 0 36 36" aria-hidden>
                <circle cx="18" cy="18" r="15" />
                <circle cx="18" cy="18" r="15" style={{ strokeDashoffset: `${94.25 * (1 - ratio)}` }} />
              </svg>
              <span>
                Runner bekleniyor
                <small>
                  {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} kaldı
                </small>
              </span>
            </div>
          </div>
        ) : (
          <>
            <p>Tek kullanımlık, 15 dakika geçerli.</p>
            <button type="button" className="rn-btn is-primary" disabled={h.busy === 'code'} onClick={() => void h.newCode()}>
              {h.busy === 'code' ? <Spin /> : <KeyRound size={16} aria-hidden />} Kod al
            </button>
          </>
        )}
      </div>
    </li>
  );
  return (
    <ol className={`rn-setup${linked ? ' is-single' : ''}`}>
      {!linked ? (
        <>
          <li className="rn-step">
            <span className="rn-step__n">1</span>
            <div className="rn-step__body">
              <strong>Runner’ı indirin</strong>
              <p>Şefim’in kurulu olduğu kasa bilgisayarına. Windows uyarırsa “Ek bilgi → Yine de çalıştır”.</p>
              <a className="rn-btn" href={DOWNLOAD_URL} download="Runner.exe">
                <Download size={16} aria-hidden /> Runner.exe
              </a>
            </div>
          </li>
          <li className="rn-step">
            <span className="rn-step__n">2</span>
            <div className="rn-step__body">
              <strong>Şefim’i kendisi bulur</strong>
              <p>
                Bulamazsa <code>connectionstring.txt</code> dosyasını Runner penceresine sürükleyin.
              </p>
            </div>
          </li>
        </>
      ) : null}
      {codeStep}
    </ol>
  );
}

/* ───────────── Gelenler ───────────── */
const STATUS: Record<Status, string> = {
  new: 'Yeni',
  link: 'Eşleşme önerisi',
  update: 'Değişti',
  gone: "Şefim'de yok",
  same: 'Güncel',
  skip: 'Alınmıyor',
};
const ORDER: Status[] = ['new', 'link', 'update', 'gone', 'same', 'skip'];
type Filter = 'pending' | Status | 'all';
const FILTER_LABEL: Record<Filter, string> = { pending: 'Bekleyen', new: 'Yeni', link: 'Eşleşme', update: 'Değişen', gone: 'Kalkan', same: 'Güncel', skip: 'Alınmayan', all: 'Tümü' };
const PAGE = 12;
const isPending = (i: ReviewItem) => i.status === 'new' || i.status === 'link' || i.status === 'update' || i.status === 'gone';

function Change({ i }: { i: ReviewItem }) {
  const c = i.changes;
  if (!c || !i.local) return i.local ? <small>{`${i.local.group} · ${tl(i.local.price)}`}</small> : null;
  return (
    <small className="rn-change">
      {c.price ? (
        <span>
          <s>{tl(c.price[0])}</s> <b>{tl(c.price[1])}</b>
        </span>
      ) : null}
      {c.name ? <span>ad: {c.name[1]}</span> : null}
      {c.group ? <span>grup: {c.group[1]}</span> : null}
      {c.options ? <span>porsiyon/seçenek</span> : null}
    </small>
  );
}

function ReviewTab({ h, onPick }: { h: SefimHook; onPick: (i: ReviewItem) => void }) {
  const items = h.review?.items ?? null;
  const pendingCount = items ? items.filter(isPending).length : 0;
  const [filter, setFilter] = useState<Filter>('pending');
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [open, setOpen] = useState<number | null>(null);
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (items && filter === 'pending' && pendingCount === 0) setFilter('all');
  }, [items, filter, pendingCount]);
  useEffect(() => {
    if (!items) return;
    const alive = new Set(items.filter(isPending).map((i) => i.sid));
    setPicked((p) => new Set([...p].filter((x) => alive.has(x))));
  }, [items]);
  // Süzgeç/arama değişince ilk sayfaya dön
  useEffect(() => setPage(0), [filter, q, group]);

  if (!items) {
    return (
      <div className="rn-empty">
        <Spin size={20} />
        <p>Şefim’den gelenler hazırlanıyor…</p>
      </div>
    );
  }
  if (!items.length) {
    return (
      <div className="rn-empty">
        <span className="rn-empty__art" aria-hidden>
          <ChefHat size={26} />
        </span>
        <b>Henüz ürün gelmedi</b>
        <p>Runner bağlandıktan sonra bir dakika içinde Şefim’deki ürünler burada görünür.</p>
      </div>
    );
  }

  const countOf = (f: Filter) => (f === 'all' ? items.length : f === 'pending' ? pendingCount : items.filter((i) => i.status === f).length);
  const nq = norm(q);
  const shown = items.filter(
    (i) =>
      (filter === 'all' || (filter === 'pending' ? isPending(i) : i.status === filter)) &&
      (!group || i.sefim?.group === group || i.local?.group === group) &&
      (!nq || norm(`${i.sefim?.name || ''} ${i.local?.name || ''}`).includes(nq)),
  );
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const cur = Math.min(page, pages - 1);
  const pageItems = shown.slice(cur * PAGE, (cur + 1) * PAGE);
  const goPage = (n: number) => {
    setPage(n);
    document.querySelector(".rn-tools")?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const selectable = shown.filter(isPending);
  const allPicked = selectable.length > 0 && selectable.every((i) => picked.has(i.sid));
  const toggle = (sid: number) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(sid)) n.delete(sid);
      else n.add(sid);
      return n;
    });
  const filters: Filter[] = ['pending', ...ORDER.filter((s) => countOf(s) > 0), 'all'];

  return (
    <div className="rn-review">
      {h.state?.settings.autoApply ? (
        <p className="rn-note">
          <ArrowRight size={15} aria-hidden /> Değişiklikler kendiliğinden uygulanıyor. Yine de bir ürünü başka ürüne bağlayabilir ya da almamayı seçebilirsiniz.
        </p>
      ) : null}
      {h.state?.preview?.warnings.map((w) => (
        <p key={w} className="rn-note is-warn">
          <TriangleAlert size={15} aria-hidden /> {w}
        </p>
      ))}

      <div className="rn-filters" role="tablist" aria-label="Duruma göre süz">
        {filters.map((f) => (
          <button key={f} type="button" role="tab" aria-selected={filter === f} className={`is-${f}`} onClick={() => setFilter(f)}>
            <i aria-hidden />
            {FILTER_LABEL[f]}
            <small>{countOf(f)}</small>
          </button>
        ))}
      </div>

      <div className="rn-tools">
        <label className="rn-search">
          <Search size={16} aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ürün ara" aria-label="Ürün ara" />
          {q ? (
            <button type="button" onClick={() => setQ('')} aria-label="Aramayı temizle">
              <X size={14} />
            </button>
          ) : null}
        </label>
        <label className="rn-select">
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
        {selectable.length ? (
          <button type="button" className="rn-textbtn" onClick={() => setPicked(allPicked ? new Set() : new Set(selectable.map((i) => i.sid)))}>
            {allPicked ? 'Seçimi kaldır' : 'Hepsini seç'}
          </button>
        ) : null}
      </div>

      {picked.size || pendingCount ? (
        <div className="rn-dock is-inline" role="region" aria-label="Toplu işlem">
          {picked.size ? (
            <>
              <span>
                <b>{picked.size}</b> seçili
              </span>
              <button type="button" className="rn-textbtn" onClick={() => setPicked(new Set())}>
                Bırak
              </button>
              <button type="button" className="rn-btn is-primary" disabled={h.busy === 'apply'} onClick={() => void h.apply([...picked]).then((ok) => ok && setPicked(new Set()))}>
                {h.busy === 'apply' ? <Spin /> : <Check size={16} aria-hidden />} Seçilenleri uygula
              </button>
            </>
          ) : (
            <>
              <span>
                <b>{pendingCount}</b> bekleyen değişiklik
              </span>
              <button type="button" className="rn-btn is-primary" disabled={h.busy === 'apply'} onClick={() => void h.apply()}>
                {h.busy === 'apply' ? <Spin /> : <Check size={16} aria-hidden />} Hepsini uygula
              </button>
            </>
          )}
        </div>
      ) : null}

      <div className="rn-items" role="list">
        {shown.length === 0 ? <p className="rn-none">Bu süzgeçte ürün yok.</p> : null}
        {pageItems.map((i) => (
          <ReviewRow
            key={i.sid}
            i={i}
            h={h}
            picked={picked.has(i.sid)}
            open={open === i.sid}
            onOpen={() => setOpen(open === i.sid ? null : i.sid)}
            onToggle={() => toggle(i.sid)}
            onPick={() => onPick(i)}
          />
        ))}
      </div>
      {pages > 1 ? (
        <nav className="rn-pager" aria-label="Sayfalar">
          <button type="button" disabled={cur === 0} onClick={() => goPage(cur - 1)} aria-label="Önceki sayfa">
            <ChevronLeft size={18} />
          </button>
          {Array.from({ length: pages }, (_, n) => n)
            .filter((n) => pages <= 7 || n === 0 || n === pages - 1 || Math.abs(n - cur) <= 1)
            .map((n, k, arr) => (
              <span key={n} className="rn-pager__slot">
                {k > 0 && n - arr[k - 1] > 1 ? <em aria-hidden>…</em> : null}
                <button type="button" aria-current={n === cur ? "page" : undefined} onClick={() => goPage(n)}>
                  {n + 1}
                </button>
              </span>
            ))}
          <button type="button" disabled={cur >= pages - 1} onClick={() => goPage(cur + 1)} aria-label="Sonraki sayfa">
            <ChevronRight size={18} />
          </button>
          <small>
            {cur * PAGE + 1}–{Math.min(shown.length, (cur + 1) * PAGE)} / {shown.length}
          </small>
        </nav>
      ) : null}

    </div>
  );
}

function ReviewRow({ i, h, picked, open, onOpen, onToggle, onPick }: { i: ReviewItem; h: SefimHook; picked: boolean; open: boolean; onOpen: () => void; onToggle: () => void; onPick: () => void }) {
  const busy = h.rowBusy === i.sid;
  const lock = busy || h.rowBusy !== null;
  const run = (a: 'new' | 'skip' | 'unskip' | 'apply') => () => void h.act(i.sid, a);
  // Tek ana işlem satırda; geri kalanlar "…" altında
  const main: { label: string; icon: ReactNode; on: () => void } | null =
    i.status === 'new'
      ? { label: 'Ekle', icon: <Plus size={15} aria-hidden />, on: run('new') }
      : i.status === 'link'
        ? { label: 'Onayla', icon: <Check size={15} aria-hidden />, on: run('apply') }
        : i.status === 'update'
          ? { label: 'Uygula', icon: <Check size={15} aria-hidden />, on: run('apply') }
          : i.status === 'gone'
            ? { label: 'Gizle', icon: <EyeOff size={15} aria-hidden />, on: run('apply') }
            : i.status === 'skip'
              ? { label: 'Geri al', icon: <Undo2 size={15} aria-hidden />, on: run('unskip') }
              : null;
  const extra: { label: string; icon?: ReactNode; on: () => void; quiet?: boolean }[] =
    i.status === 'gone'
      ? [{ label: 'Dokunma', on: run('skip'), quiet: true }]
      : i.status === 'skip'
        ? []
        : [
            { label: i.status === 'new' ? 'Menüdeki ürüne bağla' : 'Başka ürüne bağla', icon: <Link2 size={15} aria-hidden />, on: onPick },
            { label: "Şefim'den alma", on: run('skip'), quiet: true },
          ];
  const name = i.sefim?.name || i.local?.name || '';

  return (
    <div className={`rn-item is-${i.status}${picked ? ' is-picked' : ''}${busy ? ' is-busy' : ''}${open ? ' is-open' : ''}`} role="listitem">
      <span className="rn-item__pick">
        {isPending(i) ? (
          <label className="rn-check">
            <input type="checkbox" checked={picked} onChange={onToggle} aria-label={`${name} seç`} />
            <i aria-hidden>
              <Check size={12} strokeWidth={3.5} />
            </i>
          </label>
        ) : null}
      </span>
      <div className="rn-item__from">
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
            <b className="is-muted">Şefim’den kaldırılmış</b>
            <small>Seçili gruplarda artık yok</small>
          </>
        )}
      </div>
      <span className="rn-item__state">
        <em>{STATUS[i.status]}</em>
        <ArrowRight size={15} aria-hidden />
      </span>
      <div className="rn-item__to">
        {i.local ? (
          <>
            <Thumb src={i.local.image} name={i.local.name} />
            <span>
              <b>
                {i.local.name}
                {i.manual ? <em className="rn-tag">elle bağlı</em> : null}
                {!i.local.active ? <em className="rn-tag is-muted">gizli</em> : null}
              </b>
              <Change i={i} />
            </span>
          </>
        ) : (
          <span className="rn-item__none">
            <b>Menüde yok</b>
            <small>{i.status === 'skip' ? 'Şefim’den alınmıyor' : 'Eklerseniz yeni ürün olur'}</small>
          </span>
        )}
      </div>
      <div className="rn-item__act">
        {busy ? (
          <Spin size={18} />
        ) : (
          <>
            {main ? (
              <button type="button" className={`rn-btn is-sm${i.status === 'skip' ? '' : ' is-primary'}`} disabled={lock} onClick={main.on}>
                {main.icon}
                {main.label}
              </button>
            ) : null}
            {extra.length ? (
              <button type="button" className="rn-more" aria-expanded={open} aria-label={`${name} için diğer seçenekler`} disabled={lock} onClick={onOpen}>
                <MoreHorizontal size={18} />
              </button>
            ) : null}
          </>
        )}
      </div>
      {open && extra.length ? (
        <div className="rn-item__extra">
          {extra.map((x) => (
            <button key={x.label} type="button" className={x.quiet ? 'is-quiet' : ''} disabled={lock} onClick={x.on}>
              {x.icon}
              {x.label}
            </button>
          ))}
        </div>
      ) : null}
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
    <AdminOverlay label={`${name} için eşleşme seç`} className="rn-overlay" busy={busy} onClose={onClose}>
      <div className="rn-sheet">
        <header>
          <div>
            <small>Şefim’den gelen</small>
            <h3>{name}</h3>
            <p>
              {item.sefim?.group} · {tl(item.sefim?.price)}
            </p>
          </div>
          <button type="button" className="rn-x" onClick={onClose} disabled={busy} aria-label="Kapat">
            <X size={20} />
          </button>
        </header>
        <p className="rn-sheet__hint">Menünüzdeki adı, fotoğrafı ve açıklaması korunur; fiyat ve porsiyonlar Şefim’den gelir.</p>
        <label className="rn-search">
          <Search size={16} aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Menünüzde ara" aria-label="Menünüzde ara" />
        </label>
        <div className="rn-sheet__list">
          <button type="button" className="rn-pick is-new" disabled={busy} onClick={() => void choose(() => h.act(item.sid, 'new'))}>
            <span className="rn-thumb is-plus">
              <Plus size={18} />
            </span>
            <span>
              <b>Yeni ürün olarak ekle</b>
              <small>Bağlamadan, menüye ayrı ürün olarak</small>
            </span>
          </button>
          {list === null ? (
            <p className="rn-none">
              <Spin size={15} /> Menünüz yükleniyor…
            </p>
          ) : null}
          {shown.map((p) => {
            const current = item.local?.id === p.id;
            const taken = p.linkedTo !== null && p.linkedTo !== item.sid;
            return (
              <button key={p.id} type="button" className={`rn-pick${current ? ' is-current' : ''}`} disabled={busy || current} onClick={() => void choose(() => h.act(item.sid, 'link', p.id))}>
                <Thumb src={p.image} name={p.name} />
                <span>
                  <b>{p.name}</b>
                  <small>
                    {p.group} · {tl(p.price)}
                    {taken ? ' · başka bir Şefim ürününe bağlı' : ''}
                  </small>
                </span>
                {current ? <em className="rn-tag">şu an bağlı</em> : score(p) > 0 && !q ? <em className="rn-tag is-soft">benzer</em> : null}
              </button>
            );
          })}
          {list && !shown.length ? <p className="rn-none">“{q}” bulunamadı.</p> : null}
        </div>
        {busy ? (
          <p className="rn-sheet__busy">
            <Spin size={15} /> Bağlanıyor…
          </p>
        ) : null}
      </div>
    </AdminOverlay>
  );
}

/* ───────────── Ayarlar ───────────── */
const ORDER_STATUS: Record<OrderRow['status'], string> = {
  held: 'Garson onayı bekliyor',
  pending: 'Şefim’e gidiyor',
  sent: 'Şefim’e düştü',
  failed: 'Düşmedi, elle girin',
  cancelled: 'Kapatıldı',
};

function Orders({ h }: { h: SefimHook }) {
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
      <Section>
        <Cell
          title="Masa grupları"
          hint={
            s.tables.length
              ? d.tableGroups === 'sefim'
                ? `Barkod Yazdır'daki gruplar Şefim ile aynı: ${tableSummary}`
                : `Şefim'de: ${tableSummary}`
              : 'Runner’ın yeni sürümü bağlanınca Şefim’deki masa grupları burada görünür.'
          }
          below
        >
          <Seg
            label="Masa grupları"
            value={d.tableGroups}
            onChange={(tableGroups) => h.setDraft({ ...d, tableGroups })}
            options={[
              { id: 'sefim', label: 'Şefim’den gelsin' },
              { id: 'keep', label: 'Mevcut dursun' },
            ]}
          />
        </Cell>
        <Cell title="Masa çağrıları Şefim’de görünsün" hint="Garson, nargile ve hesap çağrıları ilgili masada görünür.">
          <Switch on={d.waiterCalls === true} onChange={(waiterCalls) => h.setDraft({ ...d, waiterCalls })} label="Masa çağrılarını Şefim’e aktar" />
        </Cell>
        <Cell title="QR siparişleri Şefim’e düşsün" hint={o.enabled ? 'Şefim’de “QR MENÜ” adıyla görünür.' : 'Kapalıyken siparişler yalnızca garson ekranına gelir.'}>
          <Switch on={o.enabled} onChange={(enabled) => setO({ enabled })} label="QR siparişleri Şefim’e düşsün" />
        </Cell>
        {o.enabled ? (
          <>
            <Cell title="Nereye?" hint={o.target === 'table' ? 'Masada açık adisyon varsa ona eklenir, yoksa yenisi açılır.' : 'Bütün QR siparişleri Şefim’de tek masada toplanır.'} below>
              <Seg
                label="Siparişin düşeceği yer"
                value={o.target}
                onChange={(target) => setO({ target })}
                options={[
                  { id: 'table', label: 'Kendi masasına' },
                  { id: 'separate', label: 'Ayrı QR masasına' },
                ]}
              />
            </Cell>
            {o.target === 'separate' ? (
              <Cell title="Şefim’deki masa adı" hint="Bu adla bir masa açılır (ör. QR MENÜ)." below>
                <input className="rn-input" value={o.separateTable} maxLength={40} aria-label="Şefim'deki masa adı" onChange={(e) => setO({ separateTable: e.target.value })} />
              </Cell>
            ) : fromSefim ? null : (
              <Cell
                title="Masa eşleşmesi"
                hint={
                  unmapped.length
                    ? `${unmapped.length} grubun Şefim karşılığı yok; bu gruplardan gelen sipariş elle girilir. Masa gruplarını “Şefim’den gelsin” yaparsanız kendiliğinden eşleşir.`
                    : 'Örn. Salon için “S-” yazılırsa Salon 5, Şefim’de S-5 olur.'
                }
                below
              >
                <div className="rn-map">
                  {s.qrGroups.map((g) => (
                    <label key={g.slug}>
                      <span>{g.name}</span>
                      <input
                        className="rn-input"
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
              </Cell>
            )}
            <Cell title="Ne zaman?" hint={o.when === 'approved' ? 'Garson “Hallettim” deyince. Şaka siparişler Şefim’e gitmez.' : 'Müşteri gönderir göndermez.'} below>
              <Seg
                label="Gönderme anı"
                value={o.when}
                onChange={(when) => setO({ when })}
                options={[
                  { id: 'approved', label: 'Garson onaylayınca' },
                  { id: 'instant', label: 'Hemen' },
                ]}
              />
            </Cell>
            <Cell title="Mutfak fişi çıksın" hint="Şefim kendi siparişlerindeki gibi mutfak yazıcısına basar.">
              <Switch on={o.print} onChange={(print) => setO({ print })} label="Mutfak fişi çıksın" />
            </Cell>
          </>
        ) : null}
      </Section>
      {o.enabled && recent.length ? (
        <Section title="Son QR siparişleri">
          {recent.map((x) => (
            <div key={x.id} className={`rn-order is-${x.status}`}>
              <i aria-hidden />
              <div>
                <b>{x.sefimTable || x.table}</b>
                <small>
                  {x.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')} · {ago(x.at)}
                </small>
                {x.status === 'failed' && x.error ? <small className="rn-order__err">{x.error}</small> : null}
              </div>
              <span className="rn-order__st">{ORDER_STATUS[x.status]}</span>
              {x.status === 'failed' ? (
                <span className="rn-order__btns">
                  <button type="button" className="rn-btn is-sm" onClick={() => void h.orderAct(x.id, 'retry')}>
                    Tekrar dene
                  </button>
                  <button type="button" className="rn-btn is-sm is-quiet" onClick={() => void h.orderAct(x.id, 'dismiss')}>
                    Elle girdim
                  </button>
                </span>
              ) : null}
            </div>
          ))}
        </Section>
      ) : null}
    </>
  );
}

type Pane = 'sync' | 'groups' | 'orders' | 'advanced';
function SettingsTab({ h }: { h: SefimHook }) {
  const [pane, setPane] = useState<Pane | null>(null);
  const [showSystem, setShowSystem] = useState(false);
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
  const onCount = s.groups.filter(isOn).length;
  const modeLabel = { sync: 'Her şey', addOnly: 'Yalnız yeniler', priceOnly: 'Yalnız fiyat' }[d.mode];
  const modeHint = { sync: 'Yeni ürünleri ekler, değişenleri günceller.', addOnly: 'Yalnızca yeni ürünleri ekler; menüdekilere dokunmaz.', priceOnly: 'Yeni ürün eklemez; yalnızca fiyatları tazeler.' }[d.mode];
  const priceLabel = d.price === 'base' ? 'Masa fiyatı' : `${tidyPreview(s.templates.find((t) => `t:${t.id}` === d.price)?.name || 'Şablon')} fiyatı`;
  const panes: { id: Pane; title: string; icon: ReactNode; sum: string }[] = [
    { id: 'sync', title: 'Eşitleme', icon: <RefreshCw size={18} />, sum: `${modeLabel} · ${priceLabel} · ${d.autoApply ? 'kendiliğinden' : 'onaylı'}` },
    { id: 'groups', title: 'Gruplar', icon: <LayoutGrid size={18} />, sum: s.groups.length ? `${onCount} / ${s.groups.length} grup` : 'Runner bağlanınca gelir' },
    { id: 'orders', title: 'Masalar ve siparişler', icon: <Armchair size={18} />, sum: d.orders.enabled ? `QR siparişi Şefim’e ${d.orders.when === 'instant' ? 'hemen' : 'onayla'} düşer` : 'QR siparişi Şefim’e düşmez' },
    { id: 'advanced', title: 'Gelişmiş', icon: <SlidersHorizontal size={18} />, sum: 'Güncellenecek bilgiler, adlar' },
  ];
  // Masaüstünde hep bir bölüm açık; telefonda önce liste
  const active: Pane = pane ?? 'sync';
  const current = panes.find((p) => p.id === active)!;

  const body =
    active === 'sync' ? (
      <div className="rn-list">
        <Cell title="Şefim’den ne alınsın?" hint={modeHint} below>
          <Seg<Mode>
            label="Eşitleme türü"
            value={d.mode}
            onChange={(mode) => set({ mode })}
            options={[
              { id: 'sync', label: 'Her şey' },
              { id: 'addOnly', label: 'Yalnız yeniler' },
              { id: 'priceOnly', label: 'Yalnız fiyat' },
            ]}
          />
        </Cell>
        <Cell title="Menüde hangi fiyat?" hint={s.templates.length ? 'Şefim’deki fiyat şablonları da seçilebilir.' : 'Runner bağlanınca paket gibi diğer şablonlar da burada çıkar.'} below>
          <Seg
            label="Fiyat kaynağı"
            value={d.price}
            onChange={(price) => set({ price })}
            options={[{ id: 'base', label: 'Masa' }, ...s.templates.map((t) => ({ id: `t:${t.id}`, label: tidyPreview(t.name) }))]}
          />
        </Cell>
        <Cell title="Değişiklikler" hint={d.autoApply ? 'Şefim’de değişince bir dakika içinde menüde.' : '“Gelenler”de görür, kendiniz uygularsınız.'} below>
          <Seg
            label="Uygulama"
            value={d.autoApply ? 'auto' : 'manual'}
            onChange={(v) => set({ autoApply: v === 'auto' })}
            options={[
              { id: 'auto', label: 'Kendiliğinden' },
              { id: 'manual', label: 'Önce ben bakayım' },
            ]}
          />
        </Cell>
      </div>
    ) : active === 'groups' ? (
      <div className="rn-list">
        {s.groups.length ? (
          <div className="rn-groups">
            <p className="rn-groups__hint">Seçilmeyen grupların ürünlerine dokunulmaz.</p>
            <div className="rn-chips" role="group" aria-label="Şefim grupları">
              {normal.map((g) => (
                <button key={g.name} type="button" aria-pressed={isOn(g)} onClick={() => toggleGroup(g.name)}>
                  {g.label || g.name}
                  <small>{g.count.toLocaleString('tr-TR')}</small>
                </button>
              ))}
            </div>
            {system.length ? (
              <>
                <button type="button" className="rn-textbtn" onClick={() => setShowSystem(!showSystem)} aria-expanded={showSystem}>
                  Paket platformu kopyaları ({system.length}) {showSystem ? 'gizle' : 'göster'}
                </button>
                {showSystem ? (
                  <div className="rn-chips is-muted" role="group" aria-label="Sistem grupları">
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
          <Cell title="Henüz grup yok" hint="Runner bağlanınca Şefim’deki gruplar burada listelenir." />
        )}
      </div>
    ) : active === 'orders' ? (
      <Orders h={h} />
    ) : (
      <div className="rn-list">
        {d.mode !== 'addOnly' ? (
          <Cell title="Güncellenecek bilgiler" hint="Fotoğraf, açıklama ve çeviriler her zaman sizde kalır." below>
            <div className="rn-chips is-small" role="group" aria-label="Güncellenecek alanlar">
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
          </Cell>
        ) : null}
        <Cell title="Şefim’den silinen ürünü gizle" hint="Kapalıysa menüde olduğu gibi kalır. Hiçbir ürün silinmez.">
          <Switch on={d.removed === 'hide'} onChange={(v) => set({ removed: v ? 'hide' : 'keep' })} label="Silinen ürünü gizle" />
        </Cell>
        <Cell title="Aynı adlı ürünleri eşleştir" hint="Kopya açılmaz; menüdeki fotoğraf ve açıklama kalır.">
          <Switch on={d.matchByName} onChange={(v) => set({ matchByName: v })} label="Aynı adlı ürünleri eşleştir" />
        </Cell>
        <Cell title="Yeni ürünler gizli gelsin" hint="Fotoğraf ekleyip sonra kendiniz açarsınız.">
          <Switch on={!d.newVisible} onChange={(v) => set({ newVisible: !v })} label="Yeni ürünler gizli gelsin" />
        </Cell>
        <Cell
          title="İsimleri düzelt"
          hint={
            <>
              <s>KLASİK DÜRÜMLER</s> → Klasik Dürümler
            </>
          }
        >
          <Switch on={d.tidyNames} onChange={(v) => set({ tidyNames: v })} label="İsimleri düzelt" />
        </Cell>
      </div>
    );

  return (
    <div className={`rn-settings${pane ? ' is-open' : ''}`}>
      <nav className="rn-panes" aria-label="Ayar bölümleri">
        {panes.map((p) => (
          <button key={p.id} type="button" aria-current={active === p.id ? 'true' : undefined} onClick={() => setPane(p.id)}>
            <i aria-hidden>{p.icon}</i>
            <span>
              <b>{p.title}</b>
              <small>{p.sum}</small>
            </span>
            <ChevronRight size={18} aria-hidden className="rn-panes__chev" />
          </button>
        ))}
      </nav>
      <div className="rn-pane" key={active}>
        <header className="rn-pane__head">
          <button type="button" className="rn-back" onClick={() => setPane(null)} aria-label="Ayar bölümlerine dön">
            <ChevronLeft size={20} />
          </button>
          <h3>{current.title}</h3>
        </header>
        {body}
      </div>

      {h.dirty ? (
        <div className="rn-dock is-save" role="region" aria-label="Kaydedilmemiş değişiklikler">
          <span>Kaydedilmemiş değişiklik var</span>
          <button type="button" className="rn-textbtn" disabled={h.busy === 'save'} onClick={h.reset}>
            Vazgeç
          </button>
          <button type="button" className="rn-btn is-primary" disabled={h.busy === 'save'} onClick={() => void h.save()}>
            {h.busy === 'save' ? <Spin /> : <Check size={16} aria-hidden />} Kaydet
          </button>
        </div>
      ) : null}
    </div>
  );
}

/* ───────────── Geçmiş ───────────── */
function HistoryTab({ h }: { h: SefimHook }) {
  const [confirm, setConfirm] = useState(false);
  const s = h.state!;
  return (
    <div className="rn-history">
      <div className="rn-cols is-history">
      <div className="rn-col">
      {s.history.length ? (
        <ol className="rn-timeline">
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
        </ol>
      ) : (
        <div className="rn-empty">
          <b>Henüz işlem yok</b>
          <p>Şefim’den gelen her değişiklik burada sırayla görünür.</p>
        </div>
      )}

      </div>
      <div className="rn-col">
      <Section title="Kasa bilgisayarı">
        <div className="rn-device">
          <span className="rn-device__icon" aria-hidden>
            <RunnerMark size={24} />
          </span>
          <span className="rn-device__text">
            <b>{s.device || 'Kasa bilgisayarı'}</b>
            <small>
              Runner {s.bridgeVersion || ''} · son görülme {ago(s.lastSeenAt)}
            </small>
          </span>
          <a className="rn-textbtn" href={DOWNLOAD_URL} download="Runner.exe">
            <Download size={15} aria-hidden /> Son sürüm
          </a>
        </div>
        {!h.pair ? (
          <button type="button" className="rn-action" disabled={h.busy === 'code'} onClick={() => void h.newCode()}>
            <KeyRound size={17} aria-hidden /> Yeni eşleştirme kodu al
          </button>
        ) : null}
        {confirm ? (
          <div className="rn-confirm" role="alert">
            <p>Runner ile bağlantı kesilsin mi? Menünüz olduğu gibi kalır.</p>
            <span>
              <button type="button" className="rn-btn is-sm is-quiet" onClick={() => setConfirm(false)}>
                Vazgeç
              </button>
              <button type="button" className="rn-btn is-sm is-danger" disabled={h.busy === 'unlink'} onClick={() => void h.unlinkNow().then(() => setConfirm(false))}>
                {h.busy === 'unlink' ? <Spin size={14} /> : <Unplug size={15} aria-hidden />} Kes
              </button>
            </span>
          </div>
        ) : (
          <button type="button" className="rn-action is-danger" onClick={() => setConfirm(true)}>
            <Unplug size={17} aria-hidden /> Bağlantıyı kes
          </button>
        )}
      </Section>
      </div>
      </div>
    </div>
  );
}

/* ───────────── Sayfa ───────────── */
type Tab = 'review' | 'settings' | 'history';
export default function RunnerPanel({ h }: { h: SefimHook }) {
  const [tab, setTab] = useState<Tab>('review');
  const [picking, setPicking] = useState<ReviewItem | null>(null);
  if (h.failed && !h.state) return <p className="rn-page-note" role="alert">Runner bilgileri yüklenemedi. Sayfayı yenileyip tekrar deneyin.</p>;
  if (!h.state || !h.draft) {
    return (
      <p className="rn-page-note" role="status">
        <Spin /> Yükleniyor…
      </p>
    );
  }
  const s = h.state;
  const current: Tab = s.linked ? tab : 'settings';
  const pending = h.review ? h.review.items.filter(isPending).length : 0;
  const tabs: { id: Tab; label: string; n?: number }[] = [
    { id: 'review', label: 'Gelenler', n: pending },
    { id: 'settings', label: 'Ayarlar' },
    { id: 'history', label: 'Geçmiş' },
  ];
  const ti = tabs.findIndex((t) => t.id === current);

  return (
    <article className="rn">
      <Hero h={h} />
      {!s.linked || h.pair ? <Setup h={h} /> : null}

      {s.linked ? (
        <nav className="rn-tabs" role="tablist" aria-label="Runner bölümleri" style={{ ['--n' as string]: tabs.length, ['--i' as string]: ti }}>
          <span className="rn-tabs__thumb" aria-hidden />
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={current === t.id} onClick={() => setTab(t.id)}>
              {t.label}
              {t.n ? <small>{t.n}</small> : null}
            </button>
          ))}
        </nav>
      ) : (
        <p className="rn-lead">Bağlanınca nasıl çalışsın? Şimdiden ayarlayabilirsiniz.</p>
      )}

      <div className="rn-body" key={current}>
        {current === 'review' ? <ReviewTab h={h} onPick={setPicking} /> : null}
        {current === 'settings' ? <SettingsTab h={h} /> : null}
        {current === 'history' ? <HistoryTab h={h} /> : null}
      </div>

      {picking ? <LinkPicker h={h} item={picking} onClose={() => setPicking(null)} /> : null}
    </article>
  );
}
