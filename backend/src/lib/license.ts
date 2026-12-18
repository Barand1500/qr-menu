/**
 * Harici lisans doğrulaması (lic.guzelteknoloji.com).
 *
 * - Mod A (hesap): LICENSE_AUTH_EMAIL + LICENSE_AUTH_PASSWORD. Yalnızca kendi sunucumuzda geçici kullanım içindir.
 * - Mod B (API anahtarı): LICENSE_API_KEY. Dış müşteri kurulumlarında kullanılan moddur.
 *
 * Sonuç 60 sn (LICENSE_CACHE_TTL_SECONDS) önbellekte tutulur; aynı anda gelen kontroller tek isteğe
 * birleştirilir, süresi dolan sonuç kullanıcıyı bekletmeden arka planda yenilenir. Lisans sunucusuna
 * ulaşılamazsa son geçerli kontrolden itibaren LICENSE_GRACE_HOURS (24 sa) tolerans uygulanır; bu zaman
 * veritabanında da saklanır, böylece yeniden başlatma toleransı sıfırlamaz. Lisans sunucusu açıkça
 * "geçersiz" derse tolerans uygulanmaz ve kayıt silinir.
 *
 * Anahtar, şifre ve API anahtarı hiçbir yanıtta dönmez; loglara yazılmaz.
 */
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { prisma } from './prisma.js';
import {
  buildFeatures,
  graceMsFor,
  ipAllowed,
  licenseOwnFeatures,
  noFeatures,
  parseFeatureList,
  publicFeatures,
  restoreFeatures,
  type LicenseFeatures,
} from './license-features.js';

export type { LicenseFeatures } from './license-features.js';

export const LICENSE_KEY_SETTING = 'license_expected_key';
export const LICENSE_STATE_SETTING = 'license_state';
const DEFAULT_API_URL = 'https://lic.guzelteknoloji.com/api/erisim/paket-kontrol';
const REQUEST_TIMEOUT_MS = 8000;
const ACCOUNT_TOKEN_TTL_MS = 20 * 60 * 60 * 1000;
const STATE_WRITE_EVERY_MS = 10 * 60 * 1000;
/** Bu süreden eski önbellek arka planda değil, beklenerek yenilenir. */
const STALE_LIMIT_MS = 15 * 60 * 1000;
const CLOCK_SKEW_MS = 5 * 60 * 1000;
const MAX_KEY_LENGTH = 200;

export type LicenseMode = 'account' | 'api-key';
/** Kilit ekranı ve yönetici paneli bu kodlara göre ikon, renk ve işlem seçer. */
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

export interface LicenseInfo {
  companyName: string | null;
  productName: string | null;
  packageName: string | null;
  domain: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  unlimited: boolean;
  /** Şablon özellikleri; lic'te tanımlı değilse hepsi "kısıtlama yok". */
  features: LicenseFeatures;
}

export interface LicenseCheck {
  valid: boolean;
  reason: LicenseReason;
  message: string;
  /** Yalnızca yönetici ekranında gösterilir (lisans sunucusunun kendi mesajı vb.). */
  detail: string | null;
  graceMode: boolean;
  checkedAt: string | null;
  lastValidAt: string | null;
  info: LicenseInfo | null;
}

export interface LicenseSettings {
  enabled: boolean;
  mode: LicenseMode | null;
  apiUrl: string;
  apiKey: string;
  authEmail: string;
  authPassword: string;
  domain: string;
  productId: string;
  packageId: string;
  envKey: string;
  ttlMs: number;
  graceMs: number;
}

const MESSAGES: Record<LicenseReason, string> = {
  OK: 'Lisans geçerli.',
  GRACE: 'Lisans sunucusuna ulaşılamıyor; son geçerli kontrole göre geçici olarak çalışıyor.',
  DISABLED: 'Lisans denetimi kapalı.',
  NOT_CONFIGURED: 'Lisans anahtarı girilmemiş.',
  MISCONFIGURED: 'Sunucunun lisans ayarları eksik.',
  API_KEY_INVALID: 'Lisans sunucusu bu sunucunun erişim bilgilerini kabul etmedi.',
  KEY_MISMATCH: 'Lisans anahtarı bu alan adı için geçerli değil.',
  NO_ACTIVE_LICENSE: 'Bu alan adı için aktif lisans bulunamadı.',
  PAUSED: 'Lisansınız geçici olarak durdurulmuştur.',
  SUSPENDED: 'Lisansınız geçici olarak askıya alınmıştır.',
  CANCELLED: 'Lisansınız iptal edilmiştir.',
  EXPIRED: 'Lisans süreniz dolmuştur. Devam etmek için lisansınızı yenileyin.',
  NOT_STARTED: 'Lisans başlangıç tarihi henüz gelmedi.',
  SERVICE_DISABLED: 'Lisans sunucusu bu alan adına erişim vermedi.',
  SERVER_UNREACHABLE: 'Lisans sunucusuna ulaşılamıyor.',
  IP_NOT_ALLOWED: 'Bu IP adresinden erişime izin verilmiyor.',
};

export function licenseMessage(reason: LicenseReason) {
  return MESSAGES[reason];
}

/* ------------------------------------------------------------------ ayarlar */

function parseFlag(value: string | undefined): boolean | null {
  const v = String(value ?? '').trim().toLowerCase();
  if (!v) return null;
  if (['1', 'true', 'yes', 'on', 'evet'].includes(v)) return true;
  if (['0', 'false', 'no', 'off', 'hayir', 'hayır'].includes(v)) return false;
  return null;
}

function numberEnv(value: string | undefined, fallback: number, min: number, max: number) {
  const raw = String(value ?? '').trim();
  const n = raw ? Number(raw) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/** "https://www.ornek.com:443/yol" → "ornek.com" */
export function normalizeLicenseDomain(value: unknown): string {
  let v = String(value ?? '').trim().toLowerCase();
  if (!v || v === '*') return '';
  v = v.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  v = v.split(/[/?#]/)[0] ?? '';
  v = v.replace(/^[^@]*@/, '');
  v = v.replace(/:\d+$/, '');
  v = v.replace(/^www\./, '').replace(/\.$/, '');
  return v.includes('*') ? '' : v;
}

export function licenseSettings(env: NodeJS.ProcessEnv = process.env): LicenseSettings {
  const apiKey = String(env.LICENSE_API_KEY ?? '').trim();
  const authEmail = String(env.LICENSE_AUTH_EMAIL ?? '').trim();
  const authPassword = String(env.LICENSE_AUTH_PASSWORD ?? '');
  const corsDomain = String(env.CORS_ORIGIN ?? '')
    .split(',')
    .map(normalizeLicenseDomain)
    .find(Boolean);
  return {
    enabled: parseFlag(env.LICENSE_ENABLED) ?? env.NODE_ENV === 'production',
    mode: authEmail && authPassword ? 'account' : apiKey ? 'api-key' : null,
    apiUrl: String(env.LICENSE_API_URL ?? '').trim() || DEFAULT_API_URL,
    apiKey,
    authEmail,
    authPassword,
    domain: normalizeLicenseDomain(env.LICENSE_DOMAIN) || corsDomain || '',
    productId: String(env.LICENSE_PRODUCT_ID ?? '').trim(),
    packageId: String(env.LICENSE_PACKAGE_ID ?? '').trim(),
    envKey: String(env.LICENSE_EXPECTED_KEY ?? '').trim(),
    ttlMs: numberEnv(env.LICENSE_CACHE_TTL_SECONDS, 60, 15, 3600) * 1000,
    graceMs: numberEnv(env.LICENSE_GRACE_HOURS, 24, 0, 168) * 60 * 60 * 1000,
  };
}

/* ------------------------------------------------------------- yardımcılar */

const ISTANBUL_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Istanbul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Europe/Istanbul takvim günü: YYYY-MM-DD */
export function istanbulDay(date: Date = new Date()) {
  return ISTANBUL_DAY.format(date);
}

/**
 * Lisans sunucusundaki tarihi İstanbul takvim gününe çevirir. Saat dilimi olmayan değerler
 * ("2027-01-01", "2027-01-01 00:00:00") zaten yerel gün kabul edilir; ISO/UTC değerler
 * ("2026-12-31T21:00:00.000Z") İstanbul saatine çevrilir.
 */
export function licenseDay(value: unknown): string | null {
  if (value == null) return null;
  const s = String(value).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?)?$/.test(s)) return s.slice(0, 10);
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : istanbulDay(d);
}

type Obj = Record<string, unknown>;
const asObj = (v: unknown): Obj | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null);

function text(o: Obj | null, ...keys: string[]): string | null {
  if (!o) return null;
  for (const k of keys) {
    const v = o[k];
    if (typeof v === 'string' && v.trim()) return v.trim().slice(0, 160);
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  }
  return null;
}

const isTrue = (v: unknown) => v === true || v === 1 || v === '1' || String(v).toLowerCase() === 'true';

function keyHash(key: string) {
  return crypto.createHash('sha256').update(key.trim()).digest('hex');
}

function sameKey(a: unknown, b: string) {
  if (typeof a !== 'string' && typeof a !== 'number') return false;
  const x = crypto.createHash('sha256').update(String(a).trim()).digest();
  const y = crypto.createHash('sha256').update(b.trim()).digest();
  return crypto.timingSafeEqual(x, y);
}

function recordDomains(l: Obj): string[] {
  const raw = [l.domain, l.alan_adi, l.domainler, l.alan_adlari].filter((v) => v != null);
  return raw
    .flatMap((v) => (Array.isArray(v) ? v : String(v).split(/[\s,;]+/)))
    .map(normalizeLicenseDomain)
    .filter(Boolean);
}

function recordInfo(l: Obj, customer: Obj | null, domain: string): LicenseInfo {
  const product = asObj(l.urun);
  const pack = asObj(l.paket);
  const owner = customer ?? asObj(l.musteri);
  const unlimited = isTrue(l.suresiz);
  return {
    companyName:
      text(owner, 'firma_adi', 'firma', 'unvan', 'sirket_adi', 'musteri_adi', 'ad_soyad', 'ad', 'adi', 'name') ??
      text(l, 'firma_adi', 'musteri_adi', 'unvan'),
    productName: text(l, 'urun_adi') ?? text(product, 'urun_adi', 'ad', 'adi', 'name'),
    packageName: text(l, 'paket_adi') ?? text(pack, 'paket_adi', 'ad', 'adi', 'name'),
    domain: recordDomains(l)[0] ?? domain,
    startsAt: licenseDay(l.baslangic_tarihi),
    expiresAt: unlimited ? null : licenseDay(l.bitis_tarihi),
    unlimited,
    features: noFeatures(),
  };
}

function withFeatures(info: LicenseInfo, lic: Obj, features: Map<string, Obj>): LicenseInfo {
  return { ...info, features: buildFeatures(lic, features, istanbulDay(), info.expiresAt) };
}

/** "Askıda", "suresi_dolmus", "Süresi Dolmuş" → "askida", "suresi-dolmus" */
export function normalizeLicenseStatus(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[\s_]+/g, '-');
}

const STATUS_REASONS: Record<string, LicenseReason> = {
  durduruldu: 'PAUSED',
  askida: 'SUSPENDED',
  'askiya-alindi': 'SUSPENDED',
  iptal: 'CANCELLED',
  'iptal-edildi': 'CANCELLED',
  silindi: 'CANCELLED',
  'suresi-dolmus': 'EXPIRED',
  'suresi-doldu': 'EXPIRED',
};

/**
 * Kaydın durumu ve tarihleri (Europe/Istanbul) → sebep.
 * strict: Mod A'da durumu ya da bitişi olmayan süreli kayıt geçersizdir. Mod B'de son karar lic'tedir.
 */
export function recordReason(l: Obj, today: string, strict: boolean): LicenseReason {
  const raw = l.durum;
  const status = normalizeLicenseStatus(raw);
  if (status && status !== 'aktif') return STATUS_REASONS[status] ?? 'NO_ACTIVE_LICENSE';
  if (!status && strict) return 'NO_ACTIVE_LICENSE';
  const start = licenseDay(l.baslangic_tarihi);
  if (start && start > today) return 'NOT_STARTED';
  if (isTrue(l.suresiz)) return 'OK';
  const end = licenseDay(l.bitis_tarihi);
  if (!end) return strict ? 'EXPIRED' : 'OK';
  return end >= today ? 'OK' : 'EXPIRED';
}

/** Aynı anahtarla birden çok kayıt varsa geçici durumlar (durdurma/askı) iptal ve süre dolmasından önce gösterilir. */
const REASON_RANK: Partial<Record<LicenseReason, number>> = {
  PAUSED: 1,
  SUSPENDED: 2,
  NOT_STARTED: 3,
  EXPIRED: 4,
  CANCELLED: 5,
};

/* ------------------------------------------------------------- lic istekleri */

type Outcome =
  | { kind: 'valid'; info: LicenseInfo }
  | { kind: 'invalid'; reason: LicenseReason; detail?: string | null; info?: LicenseInfo | null }
  | { kind: 'unreachable'; detail?: string | null };

class Unreachable extends Error {}

async function requestJson(url: string, init: RequestInit): Promise<{ status: number; body: Obj | null }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    const body = asObj(await res.json().catch(() => null));
    if (res.status >= 500 || res.status === 408 || res.status === 429) throw new Unreachable(`HTTP ${res.status}`);
    if (res.ok && !body) throw new Unreachable('Okunamayan yanıt');
    return { status: res.status, body };
  } catch (err) {
    if (err instanceof Unreachable) throw err;
    throw new Unreachable(ctrl.signal.aborted ? 'Zaman aşımı' : 'Bağlantı kurulamadı');
  } finally {
    clearTimeout(timer);
  }
}

const remoteMessage = (body: Obj | null) => text(body, 'mesaj', 'message', 'hata', 'error');

let accountToken: { value: string; at: number; email: string } | null = null;

/** Mod A şablonları: 5 dk bellekte. Hata olursa son başarılı liste (yoksa boş) döner; doğrulamayı bozmaz. */
const TEMPLATE_TTL_MS = 5 * 60 * 1000;
let templateCache: { at: number; origin: string; list: Obj[] } | null = null;

async function fetchTemplates(origin: string, token: string): Promise<Obj[]> {
  if (templateCache && templateCache.origin === origin && Date.now() - templateCache.at < TEMPLATE_TTL_MS)
    return templateCache.list;
  const stale = templateCache?.origin === origin ? templateCache.list : [];
  try {
    const r = await requestJson(`${origin}/api/sablonlar`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    const raw = Array.isArray(r.body?.veri) ? r.body!.veri : null;
    if (r.status >= 400 || !raw) return stale;
    const list = (raw as unknown[]).map(asObj).filter((t): t is Obj => !!t);
    templateCache = { at: Date.now(), origin, list };
    return list;
  } catch {
    return stale;
  }
}

async function accountFeatures(lic: Obj, origin: string, token: string): Promise<Map<string, Obj>> {
  const merged = new Map<string, Obj>();
  const templateId = lic.sablon_id;
  if (templateId != null && String(templateId).trim()) {
    const list = await fetchTemplates(origin, token);
    const tpl = list.find((t) => String(t.id ?? t.sablon_id ?? '') === String(templateId));
    if (tpl) for (const [k, v] of parseFeatureList(tpl.ozellikler)) merged.set(k, v);
  }
  for (const [k, v] of licenseOwnFeatures(lic)) merged.set(k, v);
  return merged;
}

async function loginAccount(s: LicenseSettings, origin: string): Promise<string | null> {
  const r = await requestJson(`${origin}/api/yetki/giris`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ eposta: s.authEmail, sifre: s.authPassword }),
  });
  // JWT ~240 karakter: text() gibi kısaltan bir yardımcıyla okunmamalı.
  const raw = r.body && r.body.basarili !== false ? r.body.token : null;
  const token = typeof raw === 'string' ? raw.trim() : null;
  if (!token) return null;
  accountToken = { value: token, at: Date.now(), email: s.authEmail };
  return token;
}

async function verifyWithAccount(s: LicenseSettings, key: string): Promise<Outcome> {
  const origin = new URL(s.apiUrl).origin;
  let token =
    accountToken && accountToken.email === s.authEmail && Date.now() - accountToken.at < ACCOUNT_TOKEN_TTL_MS
      ? accountToken.value
      : await loginAccount(s, origin);
  if (!token) return { kind: 'invalid', reason: 'API_KEY_INVALID' };
  const list = (t: string) =>
    requestJson(`${origin}/api/lisanslar`, { headers: { Authorization: `Bearer ${t}`, Accept: 'application/json' } });
  let r = await list(token);
  if (r.status === 401) {
    accountToken = null;
    token = await loginAccount(s, origin);
    if (!token) return { kind: 'invalid', reason: 'API_KEY_INVALID' };
    r = await list(token);
  }
  if (r.status === 401 || r.status === 403)
    return { kind: 'invalid', reason: 'API_KEY_INVALID', detail: remoteMessage(r.body) };
  if (!r.body || r.body.basarili === false || !Array.isArray(r.body.veri))
    return { kind: 'invalid', reason: 'SERVICE_DISABLED', detail: remoteMessage(r.body) };

  const today = istanbulDay();
  const candidates = (r.body.veri as unknown[])
    .map(asObj)
    .filter((l): l is Obj => !!l)
    .filter((l) => recordDomains(l).includes(s.domain))
    .filter((l) => !s.productId || String(l.urun_id ?? '') === s.productId)
    .filter((l) => !s.packageId || String(l.paket_id ?? '') === s.packageId);
  // Durumu ne olursa olsun önce alan adı (+ürün/paket) eşleşen kayıtlar; anahtarı tutan kayıt önceliklidir.
  if (!candidates.length) return { kind: 'invalid', reason: 'NO_ACTIVE_LICENSE' };
  const matching = candidates.filter((l) => sameKey(l.lisans_anahtari, key));
  if (!matching.length) return { kind: 'invalid', reason: 'KEY_MISMATCH' };
  const judged = matching.map((l) => ({ l, reason: recordReason(l, today, true) }));
  const good = judged.find((j) => j.reason === 'OK');
  if (good) {
    const features = await accountFeatures(good.l, origin, token);
    return { kind: 'valid', info: withFeatures(recordInfo(good.l, null, s.domain), good.l, features) };
  }
  judged.sort((a, b) => (REASON_RANK[a.reason] ?? 9) - (REASON_RANK[b.reason] ?? 9));
  const best = judged[0]!;
  return { kind: 'invalid', reason: best.reason, info: recordInfo(best.l, null, s.domain) };
}

async function verifyWithApiKey(s: LicenseSettings, key: string): Promise<Outcome> {
  const body: Obj = { domain: s.domain };
  if (s.productId) body.urun_id = /^\d+$/.test(s.productId) ? Number(s.productId) : s.productId;
  if (s.packageId) body.paket_id = /^\d+$/.test(s.packageId) ? Number(s.packageId) : s.packageId;
  const r = await requestJson(s.apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'x-api-key': s.apiKey },
    body: JSON.stringify(body),
  });
  if (r.status === 401) return { kind: 'invalid', reason: 'API_KEY_INVALID', detail: remoteMessage(r.body) };
  const detail = remoteMessage(r.body);
  const data = asObj(r.body?.veri);
  const lic = asObj(data?.lisans);
  if (!lic) {
    // Lisans kaydı dönmediyse lic'in genel durum alanına bak (ör. { durum: 'durduruldu' }).
    const fromStatus = STATUS_REASONS[normalizeLicenseStatus(r.body?.durum ?? data?.durum)];
    if (fromStatus) return { kind: 'invalid', reason: fromStatus, detail };
    if (r.status === 404 || r.body?.erisim_var === false) {
      return { kind: 'invalid', reason: r.status === 404 ? 'NO_ACTIVE_LICENSE' : 'SERVICE_DISABLED', detail };
    }
    return { kind: 'invalid', reason: 'SERVICE_DISABLED', detail };
  }
  // Erişim verilmese bile kayıt dönerse durumu ve bilgileri kilit ekranında gösterilir.
  const info = withFeatures(recordInfo(lic, asObj(data?.musteri), s.domain), lic, licenseOwnFeatures(lic));
  if (!sameKey(lic.lisans_anahtari, key)) return { kind: 'invalid', reason: 'KEY_MISMATCH' };
  const reason = recordReason(lic, istanbulDay(), false);
  if (reason !== 'OK') return { kind: 'invalid', reason, info, detail };
  if (r.body?.basarili === false || r.body?.erisim_var !== true)
    return { kind: 'invalid', reason: 'SERVICE_DISABLED', info, detail };
  return { kind: 'valid', info };
}

async function verifyKey(s: LicenseSettings, key: string): Promise<Outcome> {
  if (!s.mode) return { kind: 'invalid', reason: 'MISCONFIGURED', detail: '.env: LICENSE_API_KEY tanımlı değil.' };
  if (!s.domain)
    return { kind: 'invalid', reason: 'MISCONFIGURED', detail: '.env: LICENSE_DOMAIN veya CORS_ORIGIN tanımlı değil.' };
  try {
    new URL(s.apiUrl);
  } catch {
    return { kind: 'invalid', reason: 'MISCONFIGURED', detail: '.env: LICENSE_API_URL geçersiz.' };
  }
  if (!key) return { kind: 'invalid', reason: 'NOT_CONFIGURED' };
  try {
    return s.mode === 'account' ? await verifyWithAccount(s, key) : await verifyWithApiKey(s, key);
  } catch (err) {
    if (err instanceof Unreachable) return { kind: 'unreachable', detail: err.message };
    return { kind: 'unreachable', detail: 'Beklenmeyen yanıt' };
  }
}

/* ------------------------------------------------------- veritabanı kaydı */

interface StoredState {
  lastValidAt: number;
  keyHash: string;
  info: LicenseInfo | null;
}

async function firstRestaurantId(): Promise<number | null> {
  const row = await prisma.restaurant.findFirst({ orderBy: { id: 'asc' }, select: { id: true } });
  return row?.id ?? null;
}

async function readSetting(key: string): Promise<string | null> {
  const restaurantId = await firstRestaurantId();
  if (restaurantId == null) return null;
  const row = await prisma.setting.findUnique({ where: { restaurantId_key: { restaurantId, key } } });
  return row?.value ?? null;
}

async function writeSetting(key: string, value: string): Promise<boolean> {
  const restaurantId = await firstRestaurantId();
  if (restaurantId == null) return false;
  await prisma.setting.upsert({
    where: { restaurantId_key: { restaurantId, key } },
    create: { restaurantId, key, value },
    update: { value },
  });
  return true;
}

/** Restoran henüz yoksa anahtar yalnızca bu çalışma süresince bellekte tutulur. */
let memoryKey: string | null = null;

async function loadKeyWithSource(s: LicenseSettings): Promise<{ key: string; source: 'database' | 'env' | null }> {
  if (memoryKey) return { key: memoryKey, source: 'database' };
  try {
    const stored = (await readSetting(LICENSE_KEY_SETTING))?.trim();
    if (stored) return { key: stored, source: 'database' };
  } catch (err) {
    console.warn('[license] Anahtar okunamadı:', err instanceof Error ? err.message : err);
  }
  return { key: s.envKey, source: s.envKey ? 'env' : null };
}

async function loadKey(s: LicenseSettings): Promise<string> {
  return (await loadKeyWithSource(s)).key;
}

let lastValid: StoredState | null = null;
let stateLoaded = false;
let statePersistedAt = 0;

async function loadState(): Promise<StoredState | null> {
  if (stateLoaded) return lastValid;
  stateLoaded = true;
  try {
    const raw = await readSetting(LICENSE_STATE_SETTING);
    const o = raw ? asObj(JSON.parse(raw)) : null;
    if (o && typeof o.lastValidAt === 'number' && typeof o.keyHash === 'string') {
      const info = asObj(o.info) as LicenseInfo | null;
      lastValid = {
        lastValidAt: o.lastValidAt,
        keyHash: o.keyHash,
        info: info ? { ...info, features: restoreFeatures(info.features) } : null,
      };
      statePersistedAt = Date.now();
    }
  } catch (err) {
    console.warn('[license] Son kontrol kaydı okunamadı:', err instanceof Error ? err.message : err);
  }
  return lastValid;
}

async function persistState(force: boolean) {
  const now = Date.now();
  if (!force && now - statePersistedAt < STATE_WRITE_EVERY_MS) return;
  statePersistedAt = now;
  try {
    await writeSetting(LICENSE_STATE_SETTING, JSON.stringify(lastValid ?? { lastValidAt: null }));
  } catch (err) {
    console.warn('[license] Son kontrol kaydı yazılamadı:', err instanceof Error ? err.message : err);
  }
}

/* ------------------------------------------------------------ önbellek */

let cache: { check: LicenseCheck; at: number } | null = null;
let inflight: Promise<LicenseCheck> | null = null;
/** Anahtar değişince artar; eski anahtarla başlamış bir kontrol önbelleği ezmez. */
let generation = 0;

const iso = (ms: number | null | undefined) => (ms ? new Date(ms).toISOString() : null);

function graceUsable(state: StoredState | null, hash: string, s: LicenseSettings, now: number) {
  return (
    !!state &&
    state.keyHash === hash &&
    state.lastValidAt <= now + CLOCK_SKEW_MS &&
    now - state.lastValidAt <= graceMsFor(state.info?.features, s.graceMs)
  );
}

async function settle(s: LicenseSettings, key: string, outcome: Outcome, now: number): Promise<LicenseCheck> {
  const state = await loadState();
  const hash = key ? keyHash(key) : '';
  if (outcome.kind === 'valid') {
    const fresh = !lastValid || lastValid.keyHash !== hash;
    lastValid = { lastValidAt: now, keyHash: hash, info: outcome.info };
    await persistState(fresh);
    return {
      valid: true,
      reason: 'OK',
      message: MESSAGES.OK,
      detail: null,
      graceMode: false,
      checkedAt: iso(now),
      lastValidAt: iso(now),
      info: outcome.info,
    };
  }
  if (outcome.kind === 'unreachable') {
    if (graceUsable(state, hash, s, now)) {
      return {
        valid: true,
        reason: 'GRACE',
        message: MESSAGES.GRACE,
        detail: outcome.detail ?? null,
        graceMode: true,
        checkedAt: iso(now),
        lastValidAt: iso(state!.lastValidAt),
        info: state!.info,
      };
    }
    return {
      valid: false,
      reason: 'SERVER_UNREACHABLE',
      message: MESSAGES.SERVER_UNREACHABLE,
      detail: outcome.detail ?? null,
      graceMode: false,
      checkedAt: iso(now),
      lastValidAt: iso(state?.lastValidAt),
      info: state?.info ?? null,
    };
  }
  // Lisans sunucusu açıkça reddetti: tolerans hakkı da biter.
  if (lastValid && key) {
    lastValid = null;
    await persistState(true);
  }
  return {
    valid: false,
    reason: outcome.reason,
    message: MESSAGES[outcome.reason],
    detail: outcome.detail ?? null,
    graceMode: false,
    checkedAt: iso(now),
    lastValidAt: null,
    info: outcome.info ?? null,
  };
}

async function runCheck(): Promise<LicenseCheck> {
  const startedGen = generation;
  const s = licenseSettings();
  const now = Date.now();
  const key = await loadKey(s);
  const outcome = await verifyKey(s, key);
  const check = await settle(s, key, outcome, now);
  if (startedGen === generation) cache = { check, at: Date.now() };
  return check;
}

function refresh(): Promise<LicenseCheck> {
  if (!inflight) {
    inflight = runCheck()
      .catch((err): LicenseCheck => {
        console.warn('[license] Kontrol tamamlanamadı:', err instanceof Error ? err.message : err);
        return {
          valid: false,
          reason: 'SERVER_UNREACHABLE',
          message: MESSAGES.SERVER_UNREACHABLE,
          detail: null,
          graceMode: false,
          checkedAt: iso(Date.now()),
          lastValidAt: iso(lastValid?.lastValidAt),
          info: lastValid?.info ?? null,
        };
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Açılışta: veritabanındaki son geçerli kontrol yeni ise beklemeden açılır, kontrol arka planda yapılır. */
async function bootFromState(s: LicenseSettings): Promise<LicenseCheck | null> {
  const state = await loadState();
  if (!state) return null;
  const key = await loadKey(s);
  const now = Date.now();
  if (!key || !graceUsable(state, keyHash(key), s, now)) return null;
  return {
    valid: true,
    reason: 'OK',
    message: MESSAGES.OK,
    detail: null,
    graceMode: false,
    checkedAt: iso(state.lastValidAt),
    lastValidAt: iso(state.lastValidAt),
    info: state.info,
  };
}

/** Lisans durumunu döndürür (denetim kapalı olsa da hesaplar; kapalıysa kimseyi engellemez). */
/** "Durumu Kontrol Et": önbelleği beklemeden yeniden sorar; lic'i korumak için en fazla 10 sn'de bir. */
const FORCE_MIN_INTERVAL_MS = 10_000;

export async function licenseCheck(opts: { force?: boolean } = {}): Promise<LicenseCheck> {
  const s = licenseSettings();
  const now = Date.now();
  if (opts.force && cache && now - cache.at >= FORCE_MIN_INTERVAL_MS) return refresh();
  if (cache) {
    const age = now - cache.at;
    if (age < s.ttlMs) return cache.check;
    if (age < STALE_LIMIT_MS) {
      void refresh();
      return cache.check;
    }
    return refresh();
  }
  const boot = await bootFromState(s).catch(() => null);
  if (boot) {
    cache = { check: boot, at: 0 };
    void refresh();
    return boot;
  }
  return refresh();
}

export interface LicensePublicStatus {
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
  features: LicenseFeatures;
}

function toPublic(enabled: boolean, check: LicenseCheck | null, domain: string): LicensePublicStatus {
  const info = check?.info;
  return {
    enabled,
    valid: enabled ? !!check?.valid : true,
    reason: check?.reason ?? 'DISABLED',
    message: check?.message ?? MESSAGES.DISABLED,
    companyName: info?.companyName ?? null,
    productName: info?.productName ?? null,
    packageName: info?.packageName ?? null,
    domain: info?.domain ?? (domain || null),
    startsAt: info?.startsAt ?? null,
    expiresAt: info?.expiresAt ?? null,
    unlimited: !!info?.unlimited,
    checkedAt: check?.checkedAt ?? null,
    graceMode: !!check?.graceMode,
    features: publicFeatures(enabled ? info?.features : null),
  };
}

/** Müşteri menüsü uçları: IP kısıtlaması bunlara uygulanmaz (müşteriler kendi bağlantılarından gelir). */
const CUSTOMER_API_PREFIXES = ['/menu', '/customer', '/map-tiles'];
const isCustomerApi = (p: string) => CUSTOMER_API_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`));

function ipBlockedStatus(base: LicensePublicStatus): LicensePublicStatus {
  return { ...base, valid: false, reason: 'IP_NOT_ALLOWED', message: MESSAGES.IP_NOT_ALLOWED };
}

/** Herkese açık özet. Denetim kapalıyken lisans sunucusuna hiç gidilmez. */
export async function publicLicenseStatus(
  opts: { force?: boolean; ip?: string; scope?: 'menu' | 'panel' } = {},
): Promise<LicensePublicStatus> {
  const s = licenseSettings();
  if (!s.enabled) return toPublic(false, null, s.domain);
  const check = await licenseCheck(opts);
  const status = toPublic(true, check, s.domain);
  if (check.valid && opts.scope !== 'menu' && !ipAllowed(check.info?.features, opts.ip)) return ipBlockedStatus(status);
  return status;
}

export interface LicenseAdminInfo extends LicensePublicStatus {
  mode: LicenseMode | null;
  detail: string | null;
  lastValidAt: string | null;
  keyHint: string | null;
  keySource: 'database' | 'env' | null;
  /** Denetim kapalıyken de anahtarın lic'te geçerli olup olmadığı */
  keyValid: boolean;
  usage: { activeStaffCount: number };
}

/** Lisans kapsamındaki aktif panel kullanıcıları (müşteri hesapları hariç). */
export async function activeStaffCount(): Promise<number> {
  return prisma.user.count({ where: { isActive: true } });
}

export async function adminLicenseInfo(opts: { force?: boolean } = {}): Promise<LicenseAdminInfo> {
  const s = licenseSettings();
  const check = await licenseCheck(opts);
  const { key, source } = await loadKeyWithSource(s);
  return {
    ...toPublic(s.enabled, check, s.domain),
    reason: check.reason,
    message: check.message,
    mode: s.mode,
    detail: check.detail,
    lastValidAt: check.lastValidAt,
    keyHint: key ? `•••• ${key.slice(-4)}` : null,
    keySource: source,
    keyValid: check.valid,
    features: check.info?.features ?? noFeatures(),
    usage: { activeStaffCount: await activeStaffCount().catch(() => 0) },
  };
}

export class LicenseUserLimitError extends Error {
  code = 'LICENSE_USER_LIMIT_REACHED';
  constructor(public maxUsers: number) {
    super(`Lisans paketinizin maksimum kullanıcı sınırına (${maxUsers}) ulaştınız.`);
  }
}

/**
 * Yeni panel kullanıcısı eklemeden / pasif kullanıcıyı aktif etmeden önce çağrılır.
 * Sınır yalnızca denetim açık, lisans geçerli ve şablonda kullanıcı sayısı tanımlıysa uygulanır.
 * Mevcut kullanıcıların girişine dokunmaz.
 */
export async function assertUserCapacity(): Promise<void> {
  if (!licenseSettings().enabled) return;
  const check = await licenseCheck();
  const max = check.valid ? (check.info?.features?.maxUsers ?? null) : null;
  if (max == null) return;
  if ((await activeStaffCount()) >= max) throw new LicenseUserLimitError(max);
}

export class LicenseKeyError extends Error {
  constructor(
    public status: number,
    message: string,
    public reason?: LicenseReason,
  ) {
    super(message);
  }
}

/**
 * Yeni anahtarı önce lisans sunucusunda doğrular; yalnızca geçerliyse kaydeder.
 * Geçersiz ya da doğrulanamayan anahtar kaydedilmez, mevcut durum değişmez.
 */
export async function applyLicenseKey(input: unknown): Promise<LicenseCheck> {
  const key = typeof input === 'string' ? input.trim() : '';
  if (!key) throw new LicenseKeyError(400, 'Lisans anahtarını girin.');
  if (key.length > MAX_KEY_LENGTH || /[\u0000-\u001f]/.test(key))
    throw new LicenseKeyError(400, 'Lisans anahtarı geçersiz biçimde.');
  const s = licenseSettings();
  const outcome = await verifyKey(s, key);
  if (outcome.kind === 'unreachable')
    throw new LicenseKeyError(503, 'Lisans sunucusuna ulaşılamadı. Biraz sonra tekrar deneyin.', 'SERVER_UNREACHABLE');
  if (outcome.kind === 'invalid') {
    const reason = outcome.reason;
    const message =
      reason === 'MISCONFIGURED' || reason === 'API_KEY_INVALID'
        ? `${MESSAGES[reason]} Sunucu ayarlarını kontrol edin.`
        : MESSAGES[reason];
    throw new LicenseKeyError(reason === 'MISCONFIGURED' ? 503 : 422, message, reason);
  }
  generation += 1;
  let saved = false;
  try {
    saved = await writeSetting(LICENSE_KEY_SETTING, key);
  } catch (err) {
    console.warn('[license] Anahtar kaydedilemedi:', err instanceof Error ? err.message : err);
    throw new LicenseKeyError(500, 'Anahtar doğrulandı ama kaydedilemedi. Tekrar deneyin.');
  }
  memoryKey = saved ? null : key;
  const check = await settle(s, key, outcome, Date.now());
  cache = { check, at: Date.now() };
  return check;
}

/* ------------------------------------------------------- koruma ve sınır */

/** /api altında: sağlık kontrolü ve /api/public/* dışındaki her şey lisans ister. */
export function licenseGuard(req: Request, res: Response, next: NextFunction) {
  if (!licenseSettings().enabled) return next();
  const p = req.path;
  if (p === '/health' || p === '/public' || p.startsWith('/public/')) return next();
  licenseCheck()
    .then((check) => {
      const reason: LicenseReason | null = !check.valid
        ? check.reason
        : !isCustomerApi(p) && !ipAllowed(check.info?.features, req.ip)
          ? 'IP_NOT_ALLOWED'
          : null;
      if (!reason) return next();
      res.setHeader('Cache-Control', 'no-store');
      res.status(403).json({
        code: 'LICENSE_INVALID',
        message: reason === 'IP_NOT_ALLOWED' ? MESSAGES.IP_NOT_ALLOWED : 'Lisans doğrulanamadı.',
        details: { reason },
      });
    })
    .catch(next);
}

const activationBuckets = new Map<string, { start: number; count: number }>();
const ACTIVATION_WINDOW_MS = 10 * 60 * 1000;
const ACTIVATION_LIMIT = 10;

export function allowLicenseActivation(ip: string, now = Date.now()) {
  for (const [k, row] of activationBuckets) if (now - row.start > ACTIVATION_WINDOW_MS) activationBuckets.delete(k);
  const row = activationBuckets.get(ip);
  if (!row) {
    if (activationBuckets.size >= 5000) return false;
    activationBuckets.set(ip, { start: now, count: 1 });
    return true;
  }
  row.count += 1;
  return row.count <= ACTIVATION_LIMIT;
}

/** Yalnızca testler için. */
export function resetLicenseForTests() {
  cache = null;
  inflight = null;
  generation = 0;
  accountToken = null;
  templateCache = null;
  memoryKey = null;
  lastValid = null;
  stateLoaded = false;
  statePersistedAt = 0;
  activationBuckets.clear();
}
