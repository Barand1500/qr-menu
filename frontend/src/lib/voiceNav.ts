/**
 * Sesli gezinme (1. aşama): söylenen cümleyi panel sayfalarından birine eşler.
 * Türkçe ekler için anahtar sözcükler kök hâlinde tutulur ve sözcük başından aranır:
 * "ürünleri aç" → "urun", "kategorilere git" → "kategori".
 */

export type VoicePage = { to: string; label: string };
export type VoiceMatch = { page: VoicePage; score: number };

/** Küçük harf, Türkçe harfler sadeleşir, noktalama atılır. */
export function normalizeSpeech(text: string): string {
  return text
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c] || c)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Yol anahtarı (yönetim kökü atılmış): '' = Özet, 'products', 'startup/theme'… */
function pathKey(to: string): string {
  return to.split('/').filter(Boolean).slice(1).join('/');
}

/** Sayfa adının dışında akla gelebilecek söyleyişler (kök hâlinde, sadeleşmiş). */
const SYNONYMS: Record<string, string[]> = {
  '': ['ozet', 'ana sayfa', 'anasayfa', 'panel', 'gosterge'],
  groups: ['kategori', 'grup', 'bolum'],
  products: ['urun', 'yemek', 'icecek'],
  showcase: ['vitrin', 'afis', 'hikaye', 'banner', 'gorsel'],
  barcode: ['barkod', 'karekod', 'qr', 'kare kod'],
  'startup/theme': ['tema', 'renk'],
  'contact-card': ['iletisim kart', 'kartvizit'],
  'startup/games': ['oyun'],
  stats: ['istatistik', 'rapor', 'analiz', 'satis'],
  'price-history': ['fiyat gecmis', 'fiyat degisim', 'eski fiyat', 'fiyat'],
  'iletisim-formlari/oneri': ['oneri', 'tavsiye', 'iletisim form'],
  'iletisim-formlari/sikayet': ['sikayet'],
  'iletisim-formlari/yonetici': ['yonetici', 'mudur'],
  customers: ['musteri'],
  users: ['kullanici', 'personel', 'calisan'],
  settings: ['ayar'],
  'menu-setup': ['menu kurulum', 'kurulum'],
  'bulk-translate': ['ceviri', 'tercume'],
  runner: ['runner', 'ranner', 'sefim', 'senkron'],
};

/** Sözcük sonundaki çoğul/hal eklerini atıp kökü bırakır (en az 3 harf kalır). */
function stem(word: string): string {
  const s = word.replace(/(lerin|larin|leri|lari|ler|lar)$/, '');
  return s.length >= 3 ? s : word;
}

function keywords(page: VoicePage): string[] {
  const label = normalizeSpeech(page.label);
  const stemmed = label.split(' ').map(stem).join(' ');
  return [...new Set([label, stemmed, ...(SYNONYMS[pathKey(page.to)] || [])])].filter(Boolean);
}

/** Kapatma/vazgeçme sözcükleri */
export function isCancel(text: string): boolean {
  return /\b(kapat|vazgec|iptal|bosver|dur)\b/.test(normalizeSpeech(text));
}

/**
 * En iyi eşleşen sayfa. Anahtar sözcük cümlede bir sözcüğün başında geçmeli
 * ("urunleri" içinde "urun" olur, "kurun" içinde olmaz). Uzun eşleşme kazanır.
 */
export function matchPage(alternatives: string[], pages: VoicePage[]): VoiceMatch | null {
  let best: VoiceMatch | null = null;
  for (const raw of alternatives) {
    const text = ` ${normalizeSpeech(raw)}`;
    if (!text.trim()) continue;
    for (const page of pages) {
      let score = 0;
      for (const kw of keywords(page)) if (text.includes(` ${kw}`)) score = Math.max(score, kw.length);
      if (score && (!best || score > best.score)) best = { page, score };
    }
  }
  return best;
}

/* ───────────── 2. aşama: ürünü sesle bulma ───────────── */

export type VoiceProduct = {
  id: number;
  name: string;
  price: number;
  currency: { code: string; symbol: string | null } | null;
  imageUrl: string | null;
  isActive: boolean;
  groupName: string;
};
export type ProductHit = { product: VoiceProduct; full: boolean; coverage: number; chars: number };

/** Yol anahtarı dışarıya da açık: ürünler sayfasını bulmak için. */
export const voicePathKey = pathKey;

const NAME_STOP = new Set(['ve', 'ile', 'de', 'da', 'the', 'of']);

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

/** Yabancı yazımları Türkçe söyleyişe yaklaştırır: "cappuccino" ≈ "kapucino", "frappe" ≈ "frape". */
function sound(word: string): string {
  return word
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/w/g, "v")
    .replace(/q/g, "k")
    .replace(/x/g, "ks")
    .replace(/c(?=[aou])/g, "k")
    .replace(/(.)\1+/g, "$1");
}

/**
 * Söylenen sözcük ürün adındaki sözcüğe uyuyor mu? Türkçe ek almış olabilir
 * ("lattenin" → "latte"), tanıma bir harf kaçırmış olabilir ("capucino" → "cappuccino").
 */
function wordFits(rawSpoken: string, rawToken: string): boolean {
  const spoken = sound(rawSpoken);
  const token = sound(rawToken);
  if (spoken === token) return true;
  if (spoken.startsWith(token) && spoken.length - token.length <= 4 && token.length >= 2) return true;
  if (token.length >= 5 && spoken.length >= 5 && token.startsWith(spoken)) return true;
  return token.length >= 5 && editDistance(spoken, token) <= 1;
}

/**
 * Cümlede geçen ürünler, en iyi eşleşen önde. "full": ürün adının bütün sözcükleri söylenmiş.
 * Kısa/tek sözcüklük adlarda da yanlış eşleşmeyi azaltmak için yalnız tam eşleşenler
 * ya da adın en az yarısı söylenenler döner.
 */
export function matchProducts(alternatives: string[], products: VoiceProduct[]): ProductHit[] {
  const best = new Map<number, ProductHit>();
  for (const raw of alternatives) {
    const words = normalizeSpeech(raw).split(' ').filter(Boolean);
    if (!words.length) continue;
    for (const product of products) {
      const tokens = normalizeSpeech(product.name).split(' ').filter((t) => t && !NAME_STOP.has(t));
      if (!tokens.length) continue;
      let matched = 0;
      let chars = 0;
      for (const token of tokens) {
        if (words.some((w) => wordFits(w, token))) {
          matched++;
          chars += token.length;
        }
      }
      if (!matched) continue;
      const coverage = matched / tokens.length;
      if (coverage < 0.5 || (chars < 3 && matched < tokens.length)) continue;
      const hit = { product, full: matched === tokens.length, coverage, chars };
      const old = best.get(product.id);
      if (!old || rankHit(hit) > rankHit(old)) best.set(product.id, hit);
    }
  }
  return [...best.values()].sort((a, b) => rankHit(b) - rankHit(a));
}

function rankHit(h: ProductHit): number {
  return (h.full ? 1000 : 0) + h.coverage * 100 + h.chars;
}

/** "ikinci", "2", "sonuncu" → liste sırası; anlaşılmazsa -1. */
export function parseOrdinal(text: string, count: number): number {
  for (const w of normalizeSpeech(text).split(' ')) {
    if (/^(1|bir|ilk)/.test(w)) return 0;
    if (/^(2|iki)/.test(w)) return 1;
    if (/^(3|uc)/.test(w)) return 2;
    if (/^(4|dor[td])/.test(w)) return 3;
    if (/^son/.test(w)) return count - 1;
  }
  return -1;
}

/** "yeni ürün ekle", "ürün ekle" */
export function isNewProduct(text: string): boolean {
  const t = ` ${normalizeSpeech(text)}`;
  return / urun/.test(t) && /( yeni| ekle| olustur)/.test(t);
}

/** Söylenen cümleyi sözcüklere böler, ürün adına uyan sözcükleri işaretler (vurgulamak için). */
export function markProductWords(text: string, name: string): { word: string; hit: boolean }[] {
  const tokens = normalizeSpeech(name).split(' ').filter((t) => t && !NAME_STOP.has(t));
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const parts = normalizeSpeech(word).split(' ').filter(Boolean);
      return { word, hit: parts.some((p) => tokens.some((t) => wordFits(p, t))) };
    });
}
