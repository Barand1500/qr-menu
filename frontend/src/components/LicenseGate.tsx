import { useEffect, useId, useRef, useState, type ComponentType, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Ban,
  X,
  CalendarClock,
  CalendarX,
  CirclePause,
  Clock,
  Clock3,
  KeyRound,
  LoaderCircle,
  RefreshCw,
  ShieldAlert,
  ShieldX,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  activateLicense,
  formatLicenseDay,
  isLicenseLocked,
  licenseArea,
  refreshLicenseStatus,
  useLicenseStatus,
  type LicenseReason,
  type LicenseStatus,
} from '@/lib/license';
import './license-gate.css';


/**
 * Lisans geçersizken uygulamanın yerine geçer:
 * - Müşteri menüsü: yalnızca sade "Hizmet geçici olarak kullanılamıyor" yazısı (anahtar kutusu yok).
 * - Garson uygulaması: yöneticiye başvurun yazısı.
 * - Yönetim paneli / giriş: lisansın durumuna göre bilgi kartı, "Durumu Kontrol Et" ya da anahtar girişi.
 * Kilitliyken her dakika yeniden bakar; lisans düzelirse kendiliğinden açılır.
 */
export default function LicenseGate({ children }: { children: ReactNode }) {
  const status = useLicenseStatus();
  const locked = isLicenseLocked(status);
  const { pathname } = useLocation();
  const area = licenseArea(pathname);
  const firstArea = useRef(area);

  // Ekran türü değişince (menü ↔ panel) durum yeniden sorulur: IP kısıtlaması yalnızca panelde geçerli.
  useEffect(() => {
    if (firstArea.current === area) return;
    firstArea.current = area;
    void refreshLicenseStatus();
  }, [area]);

  useEffect(() => {
    if (!locked) return;
    const timer = window.setInterval(() => void refreshLicenseStatus(), 60_000);
    const onFocus = () => void refreshLicenseStatus();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [locked]);

  if (!locked)
    return (
      <>
        {area === 'admin' && status?.features?.demo?.active === true && (
          <DemoBanner remainingDays={status.features.demo.remainingDays} />
        )}
        {children}
      </>
    );
  if (area === 'customer') return <UnavailableScreen />;
  if (area === 'staff') return <StaffLockedScreen />;
  return <AdminLockScreen status={status!} />;
}

function UnavailableScreen() {
  return (
    <main className="lic-gate lic-gate--quiet">
      <section className="lic-gate__card" aria-live="polite">
        <span className="lic-gate__icon" aria-hidden="true">
          <Clock3 size={26} strokeWidth={1.6} />
        </span>
        <h1>Hizmet geçici olarak kullanılamıyor</h1>
        <p>Lütfen biraz sonra tekrar deneyin.</p>
        <p className="lic-gate__alt" lang="en">
          Service temporarily unavailable. Please try again later.
        </p>
      </section>
    </main>
  );
}

function StaffLockedScreen() {
  return (
    <main className="lic-gate">
      <section className="lic-gate__card" data-tone="amber" aria-live="polite">
        <span className="lic-gate__icon" aria-hidden="true">
          <ShieldAlert size={26} strokeWidth={1.6} />
        </span>
        <h1>Lisans doğrulanamadı</h1>
        <p>Uygulama şu anda kullanılamıyor. Lütfen işletme yöneticinize başvurun.</p>
      </section>
    </main>
  );
}

/* ------------------------------------------------------- yönetici kilidi */

type Tone = 'teal' | 'amber' | 'orange' | 'blue' | 'red' | 'rose' | 'slate';
/** key: anahtar kutusu açık · check: yalnızca "Durumu Kontrol Et" · check-alt: + "Farklı bir anahtar gir" */
type Action = 'key' | 'check' | 'check-alt';

interface LockView {
  tone: Tone;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  badge: string;
  title: string;
  action: Action;
  hint?: string;
  focus?: 'start' | 'end';
}

const VIEWS: Record<LicenseReason, LockView> = {
  PAUSED: { tone: 'amber', icon: CirclePause, badge: 'Durduruldu', title: 'Lisans Durduruldu', action: 'check-alt' },
  SUSPENDED: { tone: 'orange', icon: Clock, badge: 'Askıya alındı', title: 'Lisans Askıya Alındı', action: 'check-alt' },
  NOT_STARTED: {
    tone: 'blue',
    icon: CalendarClock,
    badge: 'Henüz başlamadı',
    title: 'Lisans Henüz Başlamadı',
    action: 'check',
    focus: 'start',
  },
  SERVER_UNREACHABLE: {
    tone: 'slate',
    icon: WifiOff,
    badge: 'Bağlantı yok',
    title: 'Lisans Sunucusuna Ulaşılamıyor',
    action: 'check',
    hint: 'Bağlantı düzelince sistem kendiliğinden açılır.',
  },
  SERVICE_DISABLED: { tone: 'rose', icon: ShieldAlert, badge: 'Erişim kapalı', title: 'Lisans Hizmeti Kapalı', action: 'check' },
  API_KEY_INVALID: {
    tone: 'rose',
    icon: ShieldAlert,
    badge: 'Sunucu erişimi',
    title: 'Sunucu Erişimi Reddedildi',
    action: 'check',
    hint: 'Sunucudaki lisans ayarlarını kontrol edin.',
  },
  IP_NOT_ALLOWED: {
    tone: 'rose',
    icon: ShieldAlert,
    badge: 'IP kısıtlaması',
    title: 'IP Erişim Kısıtlaması',
    action: 'check',
    hint: 'Yönetim paneline yalnızca lisansta izin verilen ağlardan erişilebilir.',
  },
  MISCONFIGURED: {
    tone: 'rose',
    icon: ShieldAlert,
    badge: 'Ayar eksik',
    title: 'Lisans Ayarları Eksik',
    action: 'check',
    hint: 'Sunucudaki lisans ayarlarını kontrol edin.',
  },
  EXPIRED: { tone: 'red', icon: CalendarX, badge: 'Süresi doldu', title: 'Lisans Süresi Doldu', action: 'key', focus: 'end' },
  CANCELLED: { tone: 'red', icon: Ban, badge: 'İptal edildi', title: 'Lisans İptal Edildi', action: 'key' },
  KEY_MISMATCH: { tone: 'teal', icon: KeyRound, badge: 'Anahtar uyuşmuyor', title: 'Lisans Anahtarı Geçersiz', action: 'key' },
  NOT_CONFIGURED: { tone: 'teal', icon: KeyRound, badge: 'Anahtar gerekli', title: 'Lisans Doğrulaması Gerekli', action: 'key' },
  NO_ACTIVE_LICENSE: { tone: 'teal', icon: ShieldX, badge: 'Lisans yok', title: 'Aktif Lisans Bulunamadı', action: 'key' },
  // Kilit gerektirmeyen durumlar; yalnızca beklenmedik bir yanıtta yedek görünüm.
  OK: { tone: 'teal', icon: KeyRound, badge: 'Doğrulanıyor', title: 'Lisans Doğrulaması Gerekli', action: 'key' },
  GRACE: { tone: 'teal', icon: KeyRound, badge: 'Doğrulanıyor', title: 'Lisans Doğrulaması Gerekli', action: 'key' },
  DISABLED: { tone: 'teal', icon: KeyRound, badge: 'Doğrulanıyor', title: 'Lisans Doğrulaması Gerekli', action: 'key' },
};

function AdminLockScreen({ status }: { status: LicenseStatus }) {
  const view = VIEWS[status.reason] ?? VIEWS.NOT_CONFIGURED;
  const [showKey, setShowKey] = useState(view.action === 'key');
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState('');
  const reasonRef = useRef(status.reason);
  reasonRef.current = status.reason;

  useEffect(() => {
    setShowKey(view.action === 'key');
    setNote('');
  }, [view.action, status.reason]);

  async function check() {
    if (checking) return;
    setChecking(true);
    setNote('');
    const before = status.reason;
    await Promise.all([refreshLicenseStatus(true), new Promise((r) => setTimeout(r, 450))]);
    setChecking(false);
    // Lisans açıldıysa bu ekran kapanır; durum değiştiyse yeni görünüm gelir; aynıysa kısa bilgi.
    if (reasonRef.current === before) setNote('Durum değişmedi. Biraz sonra tekrar deneyin.');
  }

  const Icon = view.icon;
  return (
    <main className="lic-gate">
      <section className="lic-gate__card" data-tone={view.tone} aria-labelledby="lic-gate-title">
        <div className="lic-gate__top">
          <span className="lic-gate__icon" aria-hidden="true">
            <Icon size={26} strokeWidth={1.6} />
          </span>
          <span className="lic-gate__badge">{view.badge}</span>
        </div>
        <h1 id="lic-gate-title">{view.title}</h1>
        <p>{status.message || 'Lisans doğrulanamadı.'}</p>
        {view.hint && <p className="lic-gate__hint">{view.hint}</p>}

        <InfoCard status={status} focus={view.focus} />

        {view.action !== 'key' && (
          <div className="lic-gate__actions">
            <button
              type="button"
              className={`lic-gate__submit${showKey ? ' is-secondary' : ''}`}
              onClick={() => void check()}
              disabled={checking}
            >
              {checking ? (
                <LoaderCircle size={18} className="lic-gate__spin" aria-hidden="true" />
              ) : (
                <RefreshCw size={17} aria-hidden="true" />
              )}
              {checking ? 'Kontrol ediliyor…' : 'Durumu Kontrol Et'}
            </button>
            <p className="lic-gate__note" role="status">
              {note}
            </p>
            {view.action === 'check-alt' && !showKey && (
              <button type="button" className="lic-gate__link" onClick={() => setShowKey(true)}>
                Farklı bir lisans anahtarı gir
              </button>
            )}
          </div>
        )}

        {showKey && <KeyForm autoFocus={view.action === 'key' ? true : 'reveal'} />}
      </section>
    </main>
  );
}

const DEMO_HIDDEN_KEY = 'license_demo_banner_hidden';

/** Yalnızca lic'te demo lisans tanımlıysa: üstte ince, kapatılabilir bant (bu oturum için gizlenir). */
function DemoBanner({ remainingDays }: { remainingDays: number | null }) {
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem(DEMO_HIDDEN_KEY) === '1';
    } catch {
      return false;
    }
  });
  if (hidden) return null;
  const text =
    remainingDays == null
      ? 'Demo Lisans'
      : remainingDays === 0
        ? 'Demo Lisans — bugün bitiyor'
        : `Demo Lisans — ${remainingDays} gün kaldı`;
  return (
    <div className={`lic-demo${remainingDays != null && remainingDays <= 3 ? ' is-urgent' : ''}`} role="status">
      <span>{text}</span>
      <button
        type="button"
        aria-label="Demo uyarısını kapat"
        onClick={() => {
          setHidden(true);
          try {
            sessionStorage.setItem(DEMO_HIDDEN_KEY, '1');
          } catch {
            /* yok say */
          }
        }}
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

function InfoCard({ status, focus }: { status: LicenseStatus; focus?: 'start' | 'end' }) {
  const product = [status.productName, status.packageName].filter(Boolean).join(' / ');
  const start = formatLicenseDay(status.startsAt);
  const end = status.unlimited ? 'Süresiz' : formatLicenseDay(status.expiresAt);
  if (!status.companyName && !product && !start && !end) return null;
  const rows: { label: string; value: string; key?: boolean }[] = [
    { label: 'Firma', value: status.companyName || '' },
    { label: 'Ürün / Paket', value: product },
    { label: 'Alan Adı', value: status.domain || '' },
    { label: 'Başlangıç', value: start, key: focus === 'start' },
    { label: 'Bitiş', value: end, key: focus === 'end' },
  ].filter((r) => r.value);
  return (
    <dl className="lic-gate__info">
      {rows.map((r) => (
        <div key={r.label} className={r.key ? 'is-key' : undefined}>
          <dt>{r.label}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function KeyForm({ autoFocus }: { autoFocus: true | 'reveal' }) {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: autoFocus === true });
    if (autoFocus === 'reveal') inputRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [autoFocus]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const value = key.trim();
    if (!value) {
      setError('Lisans anahtarını girin.');
      inputRef.current?.focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      await activateLicense(value);
      // Açık oturum varsa giriş ekranı doğrudan panele yönlendirir.
      await refreshUser().catch(() => undefined);
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lisans doğrulanamadı.');
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  return (
    <form className="lic-gate__form" onSubmit={submit} noValidate>
      <label className="lic-gate__label" htmlFor={inputId}>
        Lisans Anahtarı <span aria-hidden="true">*</span>
      </label>
      <input
        ref={inputRef}
        id={inputId}
        className="lic-gate__input"
        value={key}
        onChange={(e) => {
          setKey(e.target.value);
          if (error) setError('');
        }}
        required
        aria-required="true"
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        maxLength={200}
        disabled={busy}
      />
      {error && (
        <p id={errorId} className="lic-gate__error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="lic-gate__submit" disabled={busy}>
        {busy && <LoaderCircle size={18} className="lic-gate__spin" aria-hidden="true" />}
        {busy ? 'Doğrulanıyor…' : 'Doğrula ve Aktif Et'}
      </button>
    </form>
  );
}
