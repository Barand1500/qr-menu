import { useEffect, useState, type FormEvent } from 'react';
import { CircleAlert, CircleCheck, CircleDashed, Clock3, LoaderCircle } from 'lucide-react';
import {
  fetchAdminLicense,
  formatLicenseCheckTime,
  formatLicenseDay,
  licenseDaysLeft,
  saveAdminLicenseKey,
  type LicenseAdminInfo,
} from '@/lib/license';

type Tone = 'ok' | 'warn' | 'bad' | 'off';

function badgeOf(info: LicenseAdminInfo): { tone: Tone; label: string; note: string } {
  if (!info.enabled)
    return {
      tone: 'off',
      label: 'Kapalı',
      note: info.keyValid
        ? 'Lisans denetimi kapalı. Anahtar lisans sunucusunda doğrulandı.'
        : `Lisans denetimi kapalı. ${info.message}`,
    };
  if (info.graceMode) return { tone: 'warn', label: 'Geçici çalışıyor', note: info.message };
  if (info.valid) return { tone: 'ok', label: 'Çalışıyor', note: info.message };
  return { tone: 'bad', label: 'Geçersiz', note: info.message };
}

function remaining(info: LicenseAdminInfo) {
  if (info.unlimited) return 'Süresiz';
  const days = licenseDaysLeft(info.expiresAt);
  const date = formatLicenseDay(info.expiresAt);
  if (days === null) return '—';
  if (days < 0) return `Süresi doldu · ${date}`;
  if (days === 0) return `Bugün bitiyor · ${date}`;
  return `${days} gün · ${date}`;
}

/** Yalnızca lic'te tanımlı özellikler için ek satırlar; tanımlı değilse hiçbir satır eklenmez. */
function featureRows(info: LicenseAdminInfo): [string, string][] {
  const f = info.features;
  if (!f) return [];
  const rows: [string, string][] = [];
  if (f.maxUsers != null) {
    const used = info.usage?.activeStaffCount ?? 0;
    rows.push(['Kullanıcı Limiti', `${used} / ${f.maxUsers}${used >= f.maxUsers ? ' · dolu' : ''}`]);
  }
  if (f.demo.active) {
    const left = f.demo.remainingDays;
    rows.push([
      'Lisans Türü',
      left == null ? 'Demo' : left === 0 ? 'Demo · bugün bitiyor' : `Demo · ${left} gün kaldı`,
    ]);
  }
  if (f.security.enabled) {
    const s = f.security;
    const parts: string[] = [];
    if (s.ipRestriction)
      parts.push(s.allowedIps.length ? `IP kısıtlaması: ${s.allowedIps.join(', ')}` : 'IP kısıtlaması (IP listesi boş, uygulanmıyor)');
    if (s.onlineVerification && s.verificationPeriodDays != null)
      parts.push(`Çevrimiçi doğrulama: lisans sunucusuna ulaşılamazsa ${s.verificationPeriodDays} gün tolerans`);
    if (s.macCheck) parts.push('MAC kontrolü');
    if (s.maxDevices != null) parts.push(`En fazla ${s.maxDevices} cihaz`);
    rows.push(['Güvenlik Politikası', parts.join(' · ') || 'Tanımlı']);
  }
  return rows;
}

const TONE_ICON = { ok: CircleCheck, warn: Clock3, bad: CircleAlert, off: CircleDashed } as const;

/** Ayarlar > Bağlantılar > Lisans ve Destek: yalnızca yöneticiye görünür. */
export default function LicensePanel({ toast }: { toast: (text: string, error?: boolean) => void }) {
  const [info, setInfo] = useState<LicenseAdminInfo | null>(null);
  const [loadError, setLoadError] = useState('');
  const [key, setKey] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchAdminLicense()
      .then((next) => alive && setInfo(next))
      .catch((err) => alive && setLoadError(err instanceof Error ? err.message : 'Lisans bilgisi alınamadı.'));
    return () => {
      alive = false;
    };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    const value = key.trim();
    if (!value) {
      toast('Lisans anahtarını girin.', true);
      return;
    }
    setSaving(true);
    try {
      setInfo(await saveAdminLicenseKey(value));
      setKey('');
      toast('Lisans anahtarı doğrulandı ve kaydedildi.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Lisans doğrulanamadı.', true);
    } finally {
      setSaving(false);
    }
  }

  if (!info)
    return (
      <div className="ast-lic ast-lic--loading" aria-busy={!loadError}>
        {loadError ? <p className="ast-hint">{loadError}</p> : <LoaderCircle size={20} className="ast-lic-spin" />}
      </div>
    );

  const badge = badgeOf(info);
  const Icon = TONE_ICON[badge.tone];
  const product = [info.productName, info.packageName].filter(Boolean).join(' / ');
  const rows: [string, string][] = [
    ['Firma', info.companyName || '—'],
    ['Ürün / Paket', product || '—'],
    ['Lisanslı Alan Adı', info.domain || '—'],
    ['Başlangıç', formatLicenseDay(info.startsAt) || '—'],
    ['Kalan Süre / Bitiş', remaining(info)],
    ...featureRows(info),
    ['Son Kontrol', formatLicenseCheckTime(info.checkedAt) || '—'],
    ['Kayıtlı Anahtar', info.keyHint || 'Girilmemiş'],
  ];

  return (
    <div className="ast-lic">
      <div className="ast-lic-head">
        <span className={`ast-lic-badge is-${badge.tone}`}>
          <Icon size={15} strokeWidth={2} aria-hidden="true" />
          {badge.label}
        </span>
        <p>{badge.note}</p>
        {info.detail && badge.tone !== 'ok' && <p className="ast-lic-detail">{info.detail}</p>}
      </div>
      <dl className="ast-lic-grid">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <form className="ast-lic-form" onSubmit={submit} noValidate>
        <label className="ast-key-label">
          Lisans Anahtarı
          <input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={info.keyHint ? 'Yeni anahtar' : 'Lisans anahtarınızı girin'}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            maxLength={200}
            disabled={saving}
          />
        </label>
        <button type="submit" className="ast-button is-primary" disabled={saving}>
          {saving && <LoaderCircle size={16} className="ast-lic-spin" aria-hidden="true" />}
          {saving ? 'Doğrulanıyor…' : 'Kaydet ve Doğrula'}
        </button>
      </form>
      <p className="ast-hint">Anahtar önce lisans sunucusunda doğrulanır; geçersizse kaydedilmez ve mevcut lisans değişmez.</p>
    </div>
  );
}
