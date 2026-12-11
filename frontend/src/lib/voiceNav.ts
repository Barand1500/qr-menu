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
