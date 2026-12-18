/**
 * lic şablon özellikleri: kullanıcı sayısı, demo süresi, güvenlik.
 *
 * KURAL: Bir özellik yalnızca lic'teki şablonda/lisansta açıkça tanımlıysa etkilidir. Tanımlı değilse
 * varsayılanlar "kısıtlama yok"tur (sınırsız kullanıcı, demo değil, güvenlik kapalı) ve normal akış değişmez.
 * lic her lisansta `kullanici_sayisi: 1` döndürür; şablonda özellik yoksa bu değer sınır olarak KULLANILMAZ.
 */
import net from 'node:net';

type Obj = Record<string, unknown>;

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

export const NO_FEATURES: LicenseFeatures = Object.freeze({
  maxUsers: null,
  minUsers: null,
  demo: Object.freeze({ active: false, days: null, remainingDays: null }),
  security: Object.freeze({
    enabled: false,
    ipRestriction: false,
    allowedIps: [] as string[],
    onlineVerification: false,
    verificationPeriodDays: null,
    macCheck: false,
    maxDevices: null,
  }),
}) as LicenseFeatures;

export function noFeatures(): LicenseFeatures {
  return { ...NO_FEATURES, demo: { ...NO_FEATURES.demo }, security: { ...NO_FEATURES.security, allowedIps: [] } };
}

const asObj = (v: unknown): Obj | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null);
const isTrue = (v: unknown) => v === true || v === 1 || v === '1' || String(v).toLowerCase() === 'true';

function parseJson(v: unknown): unknown {
  if (typeof v !== 'string') return v;
  const s = v.trim();
  if (!s || !/^[[{]/.test(s)) return v;
  try {
    return JSON.parse(s);
  } catch {
    return v;
  }
}

/** 1, "3" → sayı; 0, negatif, boş, metin → null */
function posInt(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
}

function nonNegInt(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

/** "Kullanıcı Sayısı", "kullanici-sayisi" → "kullanici_sayisi" */
export function featureCode(v: unknown): string {
  return String(v ?? '')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[\s-]+/g, '_');
}

const CODE_FIELDS = ['kod', 'anahtar', 'key', 'ozellik_kodu', 'slug', 'tip', 'ad', 'name'];

function itemCode(item: Obj): string {
  const nested = asObj(item.ozellik);
  for (const src of [item, nested]) {
    if (!src) continue;
    for (const f of CODE_FIELDS) {
      const code = featureCode(src[f]);
      if (code) return code;
    }
  }
  return typeof item.ozellik === 'string' ? featureCode(item.ozellik) : '';
}

function itemValue(item: Obj): Obj {
  const raw = parseJson(item.deger ?? item.value ?? item.degerler ?? item.ayarlar);
  return asObj(raw) ?? {};
}

const disabled = (item: Obj) => item.aktif === false || item.etkin === false || item.aktif === 0 || item.etkin === 0;

/**
 * Şablonun `ozellikler` alanını { kod → değer } haritasına çevirir. Dizi ([{kod, deger}]), nesne
 * ({ kullanici_sayisi: {min,max} }) ve JSON metni biçimlerini kabul eder; okunamayanı yok sayar.
 */
export function parseFeatureList(raw: unknown): Map<string, Obj> {
  const out = new Map<string, Obj>();
  const value = parseJson(raw);
  if (Array.isArray(value)) {
    for (const entry of value) {
      const item = asObj(parseJson(entry));
      if (!item || disabled(item)) continue;
      const code = itemCode(item);
      if (code) out.set(code, itemValue(item));
    }
    return out;
  }
  const obj = asObj(value);
  if (!obj) return out;
  if ('ozellikler' in obj) return parseFeatureList(obj.ozellikler);
  for (const [k, v] of Object.entries(obj)) {
    const code = featureCode(k);
    if (!code || v === false || v == null) continue;
    const inner = asObj(parseJson(v));
    if (inner && disabled(inner)) continue;
    out.set(code, inner ? (asObj(parseJson(inner.deger)) ?? inner) : {});
  }
  return out;
}

/** Mod B: lisans.ozellikler, lisans.sablon.ozellikler veya lisans.moduller.sablon_verileri */
export function licenseOwnFeatures(lic: Obj): Map<string, Obj> {
  const merged = new Map<string, Obj>();
  const moduller = asObj(parseJson(lic.moduller));
  const sources = [asObj(lic.sablon)?.ozellikler, moduller?.sablon_verileri, lic.sablon_verileri, lic.ozellikler];
  for (const src of sources) for (const [k, v] of parseFeatureList(src)) merged.set(k, v);
  return merged;
}

export function normalizeIp(ip: unknown): string {
  let v = String(ip ?? '').trim();
  if (v.startsWith('::ffff:')) v = v.slice(7);
  return v;
}

export function parseIpList(raw: unknown): string[] {
  const list = Array.isArray(raw) ? raw : String(raw ?? '').split(/[\s,;]+/);
  return [...new Set(list.map(normalizeIp).filter((ip) => net.isIP(ip) !== 0))];
}

function daysBetween(from: string, to: string) {
  const d = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  return Math.round((d(to) - d(from)) / 86400000);
}

/**
 * @param lic eşleşen lisans kaydı
 * @param features şablon (+lisansın kendi) özellik haritası
 * @param today Europe/Istanbul günü (YYYY-MM-DD)
 * @param endDay lisansın İstanbul gününe çevrilmiş bitişi (yoksa null)
 */
export function buildFeatures(lic: Obj, features: Map<string, Obj>, today: string, endDay: string | null): LicenseFeatures {
  const out = noFeatures();

  const users = features.get('kullanici_sayisi');
  if (users) {
    const templateMax = posInt(users.max);
    const base = posInt(lic.kullanici_sayisi) ?? 1;
    const extra = posInt(lic.ek_kullanici) ?? 0;
    if (base > 1 || extra > 0) {
      const total = base + extra;
      out.maxUsers = templateMax != null ? Math.min(total, templateMax) : total;
    } else {
      out.maxUsers = templateMax;
    }
    out.minUsers = posInt(users.min);
  }

  const demo = features.get('demo_suresi');
  const type = `${lic.lisans_tipi ?? ''} ${lic.lisans_tipi_adi ?? ''}`;
  if ((demo && !isTrue(lic.suresiz)) || /demo/i.test(type)) {
    out.demo.active = true;
    out.demo.days = posInt(demo?.gun) ?? posInt(lic.kullanim_gunu);
    out.demo.remainingDays = endDay ? Math.max(0, daysBetween(today, endDay)) : null;
  }

  const sec = features.get('guvenlik');
  if (sec) {
    out.security.enabled = true;
    out.security.ipRestriction = isTrue(sec.ip_kisitlama);
    out.security.allowedIps = parseIpList(lic.ip_adresi);
    out.security.onlineVerification = isTrue(sec.online_dogrulama);
    out.security.verificationPeriodDays = nonNegInt(sec.dogrulama_periyot_gun);
    out.security.macCheck = isTrue(sec.mac_kontrolu);
    out.security.maxDevices = posInt(sec.max_cihaz);
  }
  return out;
}

/** Çevrimdışı tolerans: şablonda online doğrulama periyodu varsa o (gün × 24 sa), yoksa varsayılan. */
export function graceMsFor(features: LicenseFeatures | null | undefined, fallbackMs: number): number {
  const sec = features?.security;
  if (sec?.enabled && sec.onlineVerification && sec.verificationPeriodDays != null)
    return Math.min(sec.verificationPeriodDays, 365) * 24 * 60 * 60 * 1000;
  return fallbackMs;
}

const LOOPBACK = new Set(['127.0.0.1', '::1']);

/**
 * IP kısıtlaması: yalnızca şablonda açık VE lisansta IP listesi doluysa uygulanır (liste boşsa kimse
 * engellenmez). Sunucunun kendisi (127.0.0.1, ::1) her zaman serbest.
 */
export function ipAllowed(features: LicenseFeatures | null | undefined, ip: unknown): boolean {
  const sec = features?.security;
  if (!sec?.enabled || !sec.ipRestriction || !sec.allowedIps.length) return true;
  const v = normalizeIp(ip);
  if (!v || LOOPBACK.has(v)) return true;
  return sec.allowedIps.includes(v);
}

/** Herkese açık özette izinli IP listesi gösterilmez. */
export function publicFeatures(f: LicenseFeatures | null | undefined): LicenseFeatures {
  const base = f ?? noFeatures();
  return { ...base, demo: { ...base.demo }, security: { ...base.security, allowedIps: [] } };
}

/** Eski kayıtlarda (özellik alanı olmayan) güvenli varsayılan. */
export function restoreFeatures(v: unknown): LicenseFeatures {
  const o = asObj(v);
  if (!o) return noFeatures();
  const demo = asObj(o.demo) ?? {};
  const sec = asObj(o.security) ?? {};
  const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  return {
    maxUsers: num(o.maxUsers),
    minUsers: num(o.minUsers),
    demo: { active: demo.active === true, days: num(demo.days), remainingDays: num(demo.remainingDays) },
    security: {
      enabled: sec.enabled === true,
      ipRestriction: sec.ipRestriction === true,
      allowedIps: parseIpList(sec.allowedIps),
      onlineVerification: sec.onlineVerification === true,
      verificationPeriodDays: num(sec.verificationPeriodDays),
      macCheck: sec.macCheck === true,
      maxDevices: num(sec.maxDevices),
    },
  };
}
