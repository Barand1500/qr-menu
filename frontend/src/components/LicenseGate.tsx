import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Clock3, KeyRound, LoaderCircle, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  activateLicense,
  isLicenseLocked,
  refreshLicenseStatus,
  useLicenseStatus,
  type LicenseStatus,
} from '@/lib/license';
import './license-gate.css';

type Area = 'customer' | 'staff' | 'admin';

function areaOf(pathname: string): Area {
  if (pathname === '/menu' || pathname.startsWith('/menu/') || pathname.startsWith('/m/')) return 'customer';
  if (pathname === '/garson' || pathname.startsWith('/garson/')) return 'staff';
  return 'admin';
}

/**
 * Lisans geçersizken uygulamanın yerine geçer:
 * - Müşteri menüsü: yalnızca sade "Hizmet geçici olarak kullanılamıyor" yazısı (anahtar kutusu yok).
 * - Garson uygulaması: yöneticiye başvurun yazısı.
 * - Yönetim paneli / giriş: lisans anahtarı girişi.
 * Kilitliyken her dakika yeniden bakar; lisans düzelirse kendiliğinden açılır.
 */
export default function LicenseGate({ children }: { children: ReactNode }) {
  const status = useLicenseStatus();
  const locked = isLicenseLocked(status);
  const { pathname } = useLocation();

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

  if (!locked) return <>{children}</>;
  const area = areaOf(pathname);
  if (area === 'customer') return <UnavailableScreen />;
  if (area === 'staff') return <StaffLockedScreen />;
  return <ActivateScreen status={status!} />;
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
      <section className="lic-gate__card" aria-live="polite">
        <span className="lic-gate__icon is-warn" aria-hidden="true">
          <ShieldAlert size={26} strokeWidth={1.6} />
        </span>
        <h1>Lisans doğrulanamadı</h1>
        <p>Uygulama şu anda kullanılamıyor. Lütfen işletme yöneticinize başvurun.</p>
      </section>
    </main>
  );
}

function ActivateScreen({ status }: { status: LicenseStatus }) {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
  }, []);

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
    <main className="lic-gate">
      <form className="lic-gate__card" onSubmit={submit} noValidate>
        <span className="lic-gate__icon" aria-hidden="true">
          <KeyRound size={26} strokeWidth={1.6} />
        </span>
        <h1>Lisans doğrulaması gerekli</h1>
        <p>{status.message || 'Lisans doğrulanamadı.'}</p>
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
    </main>
  );
}
