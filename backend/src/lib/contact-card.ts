// İletişim kartı: restoranın kimlik kartı gibi görünen iletişim sayfası.
// Saf modül: yönetim paneli, herkese açık menü ve sunucu aynı doğrulamayı kullanır.

export const CONTACT_CARD_KEY = 'contact_card';

export const CONTACT_CARD_TONES = ['ember', 'night', 'forest', 'royal', 'ivory'] as const;
export type ContactCardTone = (typeof CONTACT_CARD_TONES)[number];

/** İmza çizimi bu koordinat kutusunda tutulur (genişlik × yükseklik). */
export const SIGNATURE_BOX = { width: 900, height: 460 } as const;
const MAX_STROKES = 12;
const MAX_STROKE_LENGTH = 4000;

export type ContactCardConfig = {
  enabled: boolean;
  tone: ContactCardTone;
  tagline: string;
  managerName: string;
  managerTitle: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  /** Google Maps vb. konum bağlantısı. Boşsa adresten arama bağlantısı üretilir. */
  mapUrl: string;
  /** Haritadan seçilen nokta (ikisi birlikte dolu ya da ikisi de boş) */
  lat: number | null;
  lng: number | null;
  /** Arama sonucundan gelen ayrıntılı adres (kartta adresin altında görünür) */
  placeLabel: string;
  /** Kartın sol alanındaki fotoğraf (yüklenmiş dosya yolu) */
  photoUrl: string;
  hours: string;
  /** Her çizgi ayrı SVG yoludur (M/L/Q komutları), sırayla çizilir. */
  signature: string[];
};

export const CONTACT_CARD_DEFAULTS: ContactCardConfig = {
  enabled: false,
  tone: 'ember',
  tagline: '',
  managerName: '',
  managerTitle: '',
  phone: '',
  whatsapp: '',
  email: '',
  website: '',
  address: '',
  mapUrl: '',
  lat: null,
  lng: null,
  placeLabel: '',
  photoUrl: '',
  hours: '',
  signature: [],
};

const text = (value: unknown, max: number) =>
  typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** Telefon: rakam, boşluk, +, parantez ve tire kalır. */
const phone = (value: unknown) => text(value, 30).replace(/[^\d+()\s-]/g, '').trim();

const email = (value: unknown) => {
  const v = text(value, 120);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : '';
};

/** Yalnızca http(s) bağlantısı kabul edilir; şemasız yazılanlara https eklenir. */
const link = (value: unknown, max: number) => {
  const v = text(value, max);
  if (!v) return '';
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  try {
    const url = new URL(withScheme);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString().slice(0, max) : '';
  } catch {
    return '';
  }
};

/** Yalnızca kendi yükleme klasörümüzdeki dosya yolu kabul edilir. */
const uploadPath = (value: unknown) =>
  typeof value === 'string' && /^\/uploads\/[\w.-]{1,120}$/.test(value.trim()) ? value.trim() : '';

/** Yol yalnızca çizim komutları ve sayı içerebilir; başka her şey atılır. */
const strokePath = (value: unknown) => {
  if (typeof value !== 'string') return '';
  const v = value.trim();
  if (!v || v.length > MAX_STROKE_LENGTH) return '';
  if (!/^[MLQ\d\s.,-]+$/.test(v) || !v.startsWith('M')) return '';
  return v;
};

/** Enlem/boylam: geçerli aralıkta iki sayı; aksi halde konum yok sayılır. */
function coordinates(lat: unknown, lng: unknown): { lat: number | null; lng: number | null } {
  const a = typeof lat === 'number' ? lat : NaN;
  const b = typeof lng === 'number' ? lng : NaN;
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 90 || Math.abs(b) > 180) return { lat: null, lng: null };
  return { lat: Math.round(a * 1e6) / 1e6, lng: Math.round(b * 1e6) / 1e6 };
}

export function normalizeContactCard(input: unknown): ContactCardConfig {
  const s = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const tone = CONTACT_CARD_TONES.includes(s.tone as ContactCardTone)
    ? (s.tone as ContactCardTone)
    : CONTACT_CARD_DEFAULTS.tone;
  const signature = Array.isArray(s.signature)
    ? s.signature.map(strokePath).filter(Boolean).slice(0, MAX_STROKES)
    : [];
  return {
    enabled: s.enabled === true,
    tone,
    tagline: text(s.tagline, 80),
    managerName: text(s.managerName, 60),
    managerTitle: text(s.managerTitle, 60),
    phone: phone(s.phone),
    whatsapp: phone(s.whatsapp),
    email: email(s.email),
    website: link(s.website, 200),
    address: text(s.address, 200),
    mapUrl: link(s.mapUrl, 500),
    ...coordinates(s.lat, s.lng),
    placeLabel: text(s.placeLabel, 160),
    photoUrl: uploadPath(s.photoUrl),
    hours: text(s.hours, 80),
    signature,
  };
}

export function parseContactCard(raw?: string | null): ContactCardConfig {
  if (!raw) return { ...CONTACT_CARD_DEFAULTS };
  try {
    return normalizeContactCard(JSON.parse(raw));
  } catch {
    return { ...CONTACT_CARD_DEFAULTS };
  }
}

export function serializeContactCard(config: ContactCardConfig): string {
  return JSON.stringify(normalizeContactCard(config));
}

/** Kartta gösterilecek bir şey var mı? (Tamamen boş kart müşteriye açılmaz.) */
export function contactCardHasContent(config: ContactCardConfig): boolean {
  return Boolean(
    config.managerName ||
      config.phone ||
      config.whatsapp ||
      config.email ||
      config.website ||
      config.address ||
      config.mapUrl ||
      config.lat !== null ||
      config.photoUrl ||
      config.hours,
  );
}

/** Konum bağlantısı: yazılmış bağlantı, yoksa haritadaki nokta, yoksa adresten Google Maps araması. */
export function contactCardMapUrl(
  config: Pick<ContactCardConfig, 'mapUrl' | 'address'> & { lat?: number | null; lng?: number | null },
): string {
  if (config.mapUrl) return config.mapUrl;
  if (typeof config.lat === 'number' && typeof config.lng === 'number') {
    return `https://www.google.com/maps/search/?api=1&query=${config.lat},${config.lng}`;
  }
  if (config.address) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(config.address)}`;
  }
  return '';
}

export function contactCardPhoneNumber(value: string): string {
  const input = value.trim();
  const digits = input.replace(/\D/g, '');
  if (!input.startsWith('+') && /^444\d{4}$/.test(digits)) return digits;
  let international = input.startsWith('+') ? digits : digits.startsWith('00') ? digits.slice(2) : '';
  if (!international && /^90[1-9]\d{9}$/.test(digits)) international = digits;
  if (!international && /^0?[1-9]\d{9}$/.test(digits)) international = `90${digits.replace(/^0/, '')}`;
  if (/^900[1-9]\d{9}$/.test(international)) international = `90${international.slice(3)}`;
  return /^[1-9]\d{6,14}$/.test(international) ? `+${international}` : '';
}

export function formatContactCardPhone(value: string): string {
  const number = contactCardPhoneNumber(value);
  if (!number) return value.trim();
  return number.replace(/^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/, '+90 $1 $2 $3 $4');
}

export function contactCardWhatsappUrl(value: string): string {
  const number = contactCardPhoneNumber(value);
  return number.startsWith('+') ? `https://wa.me/${number.slice(1)}` : '';
}

const vCardText = (value: string) => value
  .replace(/\\/g, '\\\\')
  .replace(/\r\n|[\r\n]/g, '\\n')
  .replace(/([,;])/g, '\\$1');
const vCardEncoder = new TextEncoder();

function foldVCardLine(line: string) {
  let width = 0;
  let folded = '';
  for (const character of line) {
    const size = vCardEncoder.encode(character).length;
    if (width + size > 75) {
      folded += '\r\n ';
      width = 1;
    }
    folded += character;
    width += size;
  }
  return folded;
}

export function contactCardVcf(card: ContactCardConfig, restaurantName: string): string | null {
  const phoneNumber = contactCardPhoneNumber(card.phone);
  const whatsapp = contactCardPhoneNumber(card.whatsapp);
  const address = card.address || card.placeLabel;
  if (!(phoneNumber || whatsapp || card.email || address || card.website)) return null;

  const name = vCardText(restaurantName.trim() || 'Restoran');
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${name}`,
    `N:${name};;;;`,
    `ORG:${name}`,
    phoneNumber && `TEL;TYPE=WORK,VOICE:${phoneNumber}`,
    whatsapp && whatsapp !== phoneNumber && `TEL;TYPE=WORK,CELL:${whatsapp}`,
    card.email && `EMAIL;TYPE=INTERNET,WORK:${vCardText(card.email)}`,
    address && `ADR;TYPE=WORK:;;${vCardText(address)};;;;`,
    card.website && `URL:${card.website}`,
    'END:VCARD',
  ].filter((line): line is string => typeof line === 'string' && line.length > 0)
    .map(foldVCardLine).join('\r\n') + '\r\n';
}
