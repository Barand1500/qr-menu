import { useSyncExternalStore } from 'react';
import { api } from '@/lib/api';

const API_BASE = import.meta.env.VITE_API_URL || '';

export type LicenseReason =
  | 'OK'
  | 'GRACE'
  | 'DISABLED'
  | 'NOT_CONFIGURED'
  | 'MISCONFIGURED'
  | 'API_KEY_INVALID'
  | 'KEY_MISMATCH'
  | 'NO_ACTIVE_LICENSE'
  | 'PAUSED'
  | 'SUSPENDED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'NOT_STARTED'
  | 'SERVICE_DISABLED'
  | 'SERVER_UNREACHABLE'
  | 'IP_NOT_ALLOWED';

/** lic şablon özellikleri; tanımlı değilse hepsi "kısıtlama yok" (null / false). */
export interface LicenseFeatures {
  maxUsers: number | null;
  minUsers: number | null;
  demo: { active: boolean; days: number | null; remainingDays: number | null };
  security: {
    enabled: boolean;
    ipRestriction: boolean;
    allowedIps: string[];
    onlineVerification: boolean;
    verificationPeriodDays: number | null;
    macCheck: boolean;
    maxDevices: number | null;
  };
}

export type LicenseArea = 'customer' | 'staff' | 'admin';

export function licenseArea(pathname: string): LicenseArea {
  if (pathname === '/menu' || pathname.startsWith('/menu/') || pathname.startsWith('/m/')) return 'customer';
  if (pathname === '/garson' || pathname.startsWith('/garson/')) return 'staff';
  return 'admin';
}

export interface LicenseStatus {
  enabled: boolean;
  valid: boolean;
  reason: LicenseReason;
  message: string;
  companyName: string | null;
  productName: string | null;
  packageName: string | null;
  domain: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  unlimited: boolean;
  checkedAt: string | null;
  graceMode: boolean;
  features?: LicenseFeatures;
}

export interface LicenseAdminInfo extends LicenseStatus {
  mode: 'account' | 'api-key' | null;
  detail: string | null;
  lastValidAt: string | null;
  keyHint: string | null;
  keySource: 'database' | 'env' | null;
  keyValid: boolean;
  usage?: { activeStaffCount: number };
}

/* --------------------------------------------- paylaşılan durum (kilit ekranı) */

let current: LicenseStatus | null = null;
const listeners = new Set<() => void>();

function setStatus(next: LicenseStatus | null) {
  current = next;
  listeners.forEach((fn) => fn());
}

export function useLicenseStatus() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => current,
  );
}

export const isLicenseLocked = (s: LicenseStatus | null) => !!s && s.enabled && !s.valid;

/** API 403 LICENSE_INVALID hatası mı? Bu durumda oturumlar silinmez; kilit kalkınca kaldığı yerden devam eder. */
export const isLicenseError = (err: unknown) =>
  !!err && typeof err === 'object' && (err as { code?: unknown }).code === 'LICENSE_INVALID';

let pending: Promise<void> | null = null;

/**
 * Herkese açık lisans durumunu yeniler. Ağ hatasında mevcut durum korunur (siteyi kilitlemez).
 * force: sunucu önbelleğini beklemeden lic'e yeniden sordurur ("Durumu Kontrol Et").
 */
export function refreshLicenseStatus(force = false): Promise<void> {
  if (!pending) {
    // Müşteri menüsü IP kısıtlamasından muaftır; sunucu buna göre değerlendirir.
    const scope = typeof window !== 'undefined' && licenseArea(window.location.pathname) === 'customer' ? 'menu' : 'panel';
    const query = `?scope=${scope}${force ? '&refresh=1' : ''}`;
    pending = fetch(`${API_BASE}/api/public/license${query}`, { cache: 'no-store' })
      .then((res) => (res.ok ? (res.json() as Promise<LicenseStatus>) : null))
      .then((s) => {
        if (s && typeof s.valid === 'boolean') setStatus(s);
      })
      .catch(() => undefined)
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

let watching = false;

/**
 * Uygulamadaki tüm fetch çağrılarını izler: herhangi bir API 403 LICENSE_INVALID dönerse
 * kilit ekranı anında açılır. Yanıtın kendisine dokunulmaz.
 */
export function watchLicenseResponses() {
  if (watching || typeof window === 'undefined') return;
  watching = true;
  const original = window.fetch.bind(window);
  window.fetch = async (...args: Parameters<typeof fetch>) => {
    const res = await original(...args);
    if (res.status === 403) {
      void res
        .clone()
        .json()
        .then((body: { code?: string; details?: { reason?: LicenseReason } }) => {
          if (body?.code !== 'LICENSE_INVALID') return;
          if (!isLicenseLocked(current))
            setStatus({
              ...(current ?? EMPTY_STATUS),
              enabled: true,
              valid: false,
              reason: body.details?.reason ?? 'SERVER_UNREACHABLE',
            });
          void refreshLicenseStatus();
        })
        .catch(() => undefined);
    }
    return res;
  };
}

const EMPTY_STATUS: LicenseStatus = {
  enabled: true,
  valid: false,
  reason: 'SERVER_UNREACHABLE',
  message: '',
  companyName: null,
  productName: null,
  packageName: null,
  domain: null,
  startsAt: null,
  expiresAt: null,
  unlimited: false,
  checkedAt: null,
  graceMode: false,
};

/** Açılışta çağrılır; en fazla `timeoutMs` bekler, sonra uygulama açılmaya devam eder. */
export function primeLicenseStatus(timeoutMs = 3000): Promise<void> {
  watchLicenseResponses();
  return Promise.race([refreshLicenseStatus(), new Promise<void>((r) => setTimeout(r, timeoutMs))]);
}

export async function activateLicense(expectedKey: string): Promise<LicenseStatus> {
  const res = await fetch(`${API_BASE}/api/public/license/activate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ expectedKey }),
  });
  const body = (await res.json().catch(() => ({}))) as Partial<LicenseStatus> & { message?: string };
  if (!res.ok) throw new Error(body.message || 'Lisans doğrulanamadı.');
  setStatus(body as LicenseStatus);
  return body as LicenseStatus;
}

/* ------------------------------------------------------- yönetici paneli */

export function fetchAdminLicense() {
  return api<LicenseAdminInfo>('/api/admin/license/info');
}

export async function saveAdminLicenseKey(expectedKey: string) {
  const info = await api<LicenseAdminInfo>('/api/admin/license/info', {
    method: 'PUT',
    body: JSON.stringify({ expectedKey }),
  });
  void refreshLicenseStatus();
  return info;
}

/* --------------------------------------------------------------- biçim */

const ISTANBUL_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Bitişe kalan gün (İstanbul takvimine göre). Bitiş günü dahil sayılır: bugün biterse 0. */
export function licenseDaysLeft(expiresAt: string | null): number | null {
  if (!expiresAt || !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt)) return null;
  const today = ISTANBUL_DAY.format(new Date());
  const a = Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10));
  const b = Date.UTC(+expiresAt.slice(0, 4), +expiresAt.slice(5, 7) - 1, +expiresAt.slice(8, 10));
  return Math.round((b - a) / 86400000);
}

/** "2027-01-12" → "12 Ocak 2027" */
export function formatLicenseDay(day: string | null): string {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return '';
  const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10), 12));
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function formatLicenseCheckTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  if (diff >= 0 && diff < 60_000) return 'Az önce';
  if (diff >= 0 && diff < 3600_000) return `${Math.floor(diff / 60_000)} dk önce`;
  return d.toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  });
}
