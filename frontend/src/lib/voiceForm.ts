/**
 * Sesli komut (3. aşama): açık ürün penceresindeki alanları sesle doldurma.
 * Pencere kendini hedef olarak kaydeder; sesli komut paneli söyleneni çözümleyip hedefe uygular.
 *   "adını latte max yap fiyatını 120 yap" → { name: 'Latte Max', price: '120' }
 *   "hazırlanma süresini 10 dakika yap" · "250 kalori" · "kaydet" · "menüde gizle"
 *   (vazgeçme sözleri yalnız paneli kapatır, pencereye dokunmaz)
 */
import { matchProducts, normalizeSpeech, type VoiceProduct } from './voiceNav';
import { ALLERGEN_CATALOG, DIET_CATALOG } from './dietAllergens';

export type FormField =
  | 'name'
  | 'price'
  | 'description'
  | 'group'
  | 'prep'
  | 'calories'
  | 'ingredients'
  | 'tags'
  | 'visible'
  | 'recommended';
/** Değeri alan sözcüğünden sonra (sayılarda önce de olabilir: "250 kalori") söylenenler */
type KeyedField = 'name' | 'price' | 'description' | 'group' | 'prep' | 'calories' | 'ingredients';
export type FormChange =
  | { field: 'name' | 'price' | 'description' | 'prep' | 'calories'; value: string }
  | { field: 'ingredients'; value: string; append?: boolean }
  | { field: 'tags'; value: string; ids: string[]; on: boolean }
  | { field: 'group'; value: string; id: number }
  | { field: 'visible' | 'recommended'; value: boolean };
/** Alerjen ve diyet/yaşam tarzı etiketleri (işletmenin kendi ekledikleri dahil) */
export type VoiceTag = { id: string; label: string; kind: 'allergen' | 'diet' };
export const DEFAULT_TAGS: VoiceTag[] = [
  ...ALLERGEN_CATALOG.map((t) => ({ id: t.id, label: t.label.tr, kind: 'allergen' as const })),
  ...DIET_CATALOG.map((t) => ({ id: t.id, label: t.label.tr, kind: 'diet' as const })),
];
export type FormCommand = { changes: FormChange[]; save: boolean };
/** Uygulanan (ya da kilitli olduğu için uygulanamayan) değişikliğin panelde görünen özeti */
export type AppliedChange = { field: FormField; label: string; value: string; locked?: boolean };

export type VoiceFormTarget = {
  /** Hangi pencere: sesli komut, açmak istediği pencere açılınca bekleyen değişiklikleri buna uygular */
  kind: 'product' | 'group' | 'bulk';
  /** Pencere tarayıcının üst katmanında (showModal) açılıyorsa panel onun içine çizilir */
  host?: () => HTMLElement | null;
  /** Panelde "… düzenleniyor" diye görünen ad */
  title: () => string;
  groups: () => { id: number; name: string }[];
  /** Alerjen/tercih etiketleri; verilmezse hazır liste kullanılır */
  tags?: () => VoiceTag[];
  apply: (changes: FormChange[]) => AppliedChange[];
  save: () => void;
  /** Kayıt sürüyor mu, pencerede hata var mı: "kaydet" sonrası panel sonucu buna bakarak söyler */
  status: () => { saving: boolean; error: string };
  /** Onay isteyen pencere (toplu fiyat): panelde gösterilecek özet; hazır değilse null */
  summary?: () => VoiceSummary | null;
  /** Onay isteyen pencerede söyleneni karşılar ("onayla", "seçenekler dahil"); anlaşılmazsa null */
  respond?: (alternatives: string[]) => { message: string; next: 'wait' | 'done' } | null;
};
export type VoiceSummary = {
  title: string;
  lines: string[];
  samples: { name: string; from: string; to: string }[];
  prompt: string;
  /** Dokunarak seçim: say, söylenmiş gibi respond'a verilir */
  choices: { label: string; say: string }[];
};

/* ───────────── Hedef kaydı ───────────── */

let target: VoiceFormTarget | null = null;
const watchers = new Set<() => void>();
export function setVoiceForm(next: VoiceFormTarget | null) {
  target = next;
  watchers.forEach((fn) => fn());
}
/** Pencere açılıp kapandığında haber verir (panel, kapanan pencerenin komutlarını bırakır). */
export function watchVoiceForm(fn: () => void): () => void {
  watchers.add(fn);
  return () => watchers.delete(fn);
}
export function getVoiceForm(): VoiceFormTarget | null {
  return target;
}

const LISTEN_EVENT = 'vnav:listen';
/** Penceredeki mikrofon düğmesi sesli komut panelini dinlemeye başlatır. */
export function requestVoiceListen() {
  window.dispatchEvent(new Event(LISTEN_EVENT));
}
export function onVoiceListenRequest(fn: () => void): () => void {
  window.addEventListener(LISTEN_EVENT, fn);
  return () => window.removeEventListener(LISTEN_EVENT, fn);
}
export function voiceSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

/* ───────────── Sayılar ───────────── */

const UNITS: Record<string, number> = {
  sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9,
};
const TENS: Record<string, number> = {
  on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90,
};

/** "120", "99,90", "1.250", "yüz yirmi", "kırk beş buçuk" → "120" / "99,90" / "1250" / "45,50"; anlaşılmazsa ''. */
export function parsePrice(words: string[]): string {
  const joined = words.join(' ');
  const digits = joined.match(/\d[\d.,]*/);
  if (digits) {
    let raw = digits[0].replace(/[.,]$/, '');
    if (/^\d{1,3}(\.\d{3})+$/.test(raw)) raw = raw.replace(/\./g, '');
    raw = raw.replace('.', ',');
    const [whole, frac] = raw.split(',');
    const rest = normalizeSpeech(joined.slice((digits.index || 0) + digits[0].length));
    if (!frac && / ?bucuk/.test(` ${rest}`)) return `${whole},50`;
    const cents = rest.match(/(\d{1,2}) kurus/);
    if (!frac && cents) return `${whole},${cents[1].padStart(2, '0')}`;
    return frac ? `${whole},${frac.padEnd(2, '0').slice(0, 2)}` : whole;
  }
  let total = 0;
  let current = 0;
  let half = false;
  let seen = false;
  for (const w of normalizeSpeech(joined).split(' ')) {
    if (w in UNITS) current += UNITS[w];
    else if (w in TENS) current += TENS[w];
    else if (w === 'yuz') current = (current || 1) * 100;
    else if (w === 'bin') {
      total += (current || 1) * 1000;
      current = 0;
    } else if (w === 'bucuk') half = true;
    else continue;
    seen = true;
  }
  if (!seen) return '';
  const value = total + current;
  return half ? `${value},50` : String(value);
}

/* ───────────── Komut çözümleme ───────────── */

/** Sözcük hangi alanı başlatıyor? ("adını", "fiyatı", "açıklamasını", "kategorisini") */
export function fieldOf(word: string): KeyedField | null {
  if (/^(ad|adi|adini|adina|isim|ismi|ismini|isimi|isimini)$/.test(word)) return 'name';
  if (word.startsWith('fiyat')) return 'price';
  if (word.startsWith('aciklama')) return 'description';
  if ((word.startsWith('kategori') && !word.endsWith('nin')) || /^(grup|grubu|grubunu|grubuna)$/.test(word)) return 'group';
  // "hazırlanma süresini 10 dakika yap", "hazırlık süresi", "süresi 10 dk", "10 dakika"
  if (/^(hazirlanma|hazirlik|pisme|sure|suresi|suresini|dakika|dakikada|dk)$/.test(word)) return 'prep';
  if (/^(kalori|kalorisi|kalorisini|kcal|kkal)$/.test(word)) return 'calories';
  // "içindekiler süt, kahve", "içindekilere tarçın ekle", "malzemeleri … yap"
  if (/^(icindekiler|icerik|icerig|malzeme)/.test(word)) return 'ingredients';
  return null;
}
/** Alerjen/tercih komutunu başlatan sözcük: "alerjenlerine süt ekle", "vegan yap", "glutensiz" */
const TAG_WORD = /^(alerjen|tercih|diyet|vegan|vejetaryen|glutensiz|diyabetik)/;
const TAG_OFF = /^(cikar|kaldir|sil|yok|degil|iceremez|icermez|icermiyor)/;
const TAIL = new Set([
  'ekle', 'ekleyin', 'yap', 'yapin', 'yapar', 'yapalim', 'olsun', 'olarak', 'degistir', 'degistirin', 'et', 'koy', 'yaz',
  'ayarla', 'olacak', 'sec', 'al', 've', 'de', 'da', 'ile', 'lutfen',
]);
const LEAD = new Set(['de', 'da', 've', 'olarak', 'yeni']);
/** Fiyat değerinin sonunda atılan para birimi sözcükleri ("kuruş" kalır: "25 lira 50 kuruş") */
const PRICE_TAIL = new Set(['lira', 'tl', 'turk']);
const isSave = (w: string) => w.startsWith('kaydet');
const isNumberWord = (w: string) => /\d/.test(w) || w in UNITS || w in TENS || /^(yuz|bin|bucuk|virgul)$/.test(w);
const MONEY = /^(lira|tl|\d+tl)$/;

/**
 * Alan sözcüğü olmadan söylenen kısa komut: "gizle", "menüden kaldır", "öne çıkar", "kaydet".
 * size: komutun kaç sözcük olduğu.
 */
function controlAt(norm: string[], i: number): { change?: FormChange; save?: boolean; size: number } | null {
  const w = norm[i];
  const next = norm[i + 1] || '';
  if (isSave(w)) return { save: true, size: 1 };
  if (/^gizle/.test(w)) return { change: { field: 'visible', value: false }, size: 1 };
  if (/^(goster|yayinla|gorunur)/.test(w)) return { change: { field: 'visible', value: true }, size: 1 };
  if (w.startsWith('menuden') && /^(kaldir|cikar)/.test(next)) return { change: { field: 'visible', value: false }, size: 2 };
  if ((w.startsWith('menuye') || w.startsWith('yayina')) && /^(ekle|al|koy)/.test(next))
    return { change: { field: 'visible', value: true }, size: 2 };
  if (/^(onerilenden|oneriden)/.test(w)) return { change: { field: 'recommended', value: false }, size: /^(kaldir|cikar)/.test(next) ? 2 : 1 };
  if (/^(oner|onerilen|onerili)$/.test(w)) return { change: { field: 'recommended', value: true }, size: 1 };
  if (w === 'one' && /^cikar/.test(next)) return { change: { field: 'recommended', value: true }, size: 2 };
  return null;
}

/** "25 lira", "yirmi beş tl", "₺30", "30 yap": alan sözcüğü olmadan söylenen fiyat (sözcük aralığı). */
function moneySpan(words: string[], norm: string[]): { from: number; to: number } | null {
  for (let i = 0; i < norm.length; i++) {
    const unit = MONEY.test(norm[i]) || words[i].includes('₺');
    if (!unit && !/^(yap|olsun)$/.test(norm[i])) continue;
    let from = i;
    while (from > 0 && isNumberWord(norm[from - 1])) from--;
    // "25tl" / "₺25" tek sözcükte; yoksa önünde sayı olmalı
    const ownNumber = unit && /\d/.test(words[i]);
    if (from === i && !ownNumber) continue;
    let to = unit ? i + 1 : i;
    // "25 lira 50 kuruş"
    if (unit && /\d/.test(norm[to] || '') && /^kurus/.test(norm[to + 1] || '')) to += 2;
    return { from, to };
  }
  return null;
}

/** Cümlede komutun başladığı sözcük (öncesi kayıt adıdır): alan sözcüğü, fiyat ya da kısa komut. -1: yok */
export function commandIndex(text: string): number {
  const words = text.split(/\s+/).filter(Boolean);
  const norm = words.map((w) => normalizeSpeech(w).replace(/\s+/g, ''));
  const money = moneySpan(words, norm);
  for (let i = 0; i < norm.length; i++) {
    const field = fieldOf(norm[i]);
    if (field === 'prep' || field === 'calories') {
      // "latte 250 kalori": sayı da komuta aittir
      let back = i;
      while (back > 0 && isNumberWord(norm[back - 1])) back--;
      return back;
    }
    if (field || controlAt(norm, i) || money?.from === i || TAG_WORD.test(norm[i])) return i;
  }
  return -1;
}

/** "10", "on beş", "250" → tam sayı metni; anlaşılmazsa '' */
function wholeNumber(words: string[]): string {
  const value = parsePrice(words);
  return value ? value.split(',')[0] : '';
}

const MINOR = new Set(['ve', 'ile', 'de', 'da']);
export function titleCase(words: string[]): string {
  return words
    .map((w) => w.toLocaleLowerCase('tr'))
    .map((w, i) => (i > 0 && MINOR.has(w) ? w : w.charAt(0).toLocaleUpperCase('tr') + w.slice(1)))
    .join(' ');
}
function sentenceCase(words: string[]): string {
  const s = words.join(' ').trim();
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
}
/** "süt kahve ve şeker" / "süt, kahve, şeker" → "Süt kahve, şeker" / "Süt, kahve, şeker" */
function listText(words: string[]): string {
  const s = words
    .join(' ')
    .replace(/\s+ve\s+/gi, ', ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/^[,\s]+|[,\s]+$/g, '');
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
}

/**
 * Alerjen/tercih etiketleri: "alerjenlerine süt ve gluten ekle", "vegan yap", "alerjenlerden glüteni çıkar".
 * Önce diyetler eşlenir ("glutensiz" Gluten alerjeni sayılmasın). Kullanılan sözcükler atlanır.
 */
function tagChange(norm: string[], used: Set<number>, tags: VoiceTag[]): FormChange | null {
  if (!norm.some((w, i) => !used.has(i) && TAG_WORD.test(w))) return null;
  const taken = new Set(used);
  const hits: VoiceTag[] = [];
  const ordered = [...tags.filter((t) => t.kind === 'diet'), ...tags.filter((t) => t.kind === 'allergen')];
  for (const tag of ordered) {
    // "Süt / Laktoz": iki söyleyişten biri yeter; çok sözcüklüde ("Yer fıstığı") hepsi aranır
    const parts = tag.label.split('/').map((part) => normalizeSpeech(part).split(/\s+/).filter((w) => w.length >= 3));
    for (const tokens of parts) {
      if (!tokens.length) continue;
      const at = tokens.map((token) => norm.findIndex((w, i) => !taken.has(i) && w.startsWith(token)));
      if (at.some((i) => i < 0)) continue;
      at.forEach((i) => taken.add(i));
      hits.push(tag);
      break;
    }
  }
  if (!hits.length) return null;
  const on = !norm.some((w, i) => !used.has(i) && TAG_OFF.test(w));
  return { field: 'tags', value: hits.map((t) => t.label).join(', '), ids: hits.map((t) => t.id), on };
}

/**
 * Söylenen cümleyi alan değişikliklerine böler. Alan sözcüğünden sonraki sözcükler bir sonraki
 * alan sözcüğüne kadar değerdir; sondaki "yap/olsun/olarak" ve "kaydet" değerden atılır.
 */
export function parseFormCommand(
  text: string,
  groups: { id: number; name: string }[],
  tags: VoiceTag[] = DEFAULT_TAGS,
): FormCommand {
  const words = text.split(/\s+/).filter(Boolean);
  const norm = words.map((w) => normalizeSpeech(w).replace(/\s+/g, ''));
  const starts: { at: number; field: KeyedField }[] = [];
  norm.forEach((w, at) => {
    const field = fieldOf(w);
    if (field) starts.push({ at, field });
  });

  // Sayı alanında değer önce söylenmiş olabilir ("250 kalori", "10 dakika"): o sayılar alanın
  // kendisine ayrılır, önceki alanın değerine karışmaz.
  const lead = starts.map((s, k) => {
    if (s.field !== 'prep' && s.field !== 'calories') return s.at;
    // Hemen önünde sayı varsa birim gibi kullanılmıştır ("10 dakika"); yoksa değer sonra gelir
    if (s.at === 0 || !isNumberWord(norm[s.at - 1])) return s.at;
    const floor = k > 0 ? starts[k - 1].at + 1 : 0;
    let back = s.at;
    while (back > floor && isNumberWord(norm[back - 1])) back--;
    return back;
  });

  const command: FormCommand = { changes: [], save: false };
  const used = new Set<number>();
  starts.forEach((s, k) => {
    used.add(s.at);
    const end = k + 1 < starts.length ? lead[k + 1] : words.length;
    let from = s.at + 1;
    let to = end;
    if (lead[k] < s.at) {
      from = lead[k];
      to = s.at;
    } else {
      // Değerin sonunda kalan komutlar ("… yap ve kaydet") değerden ayrılır
      while (to > from && (TAIL.has(norm[to - 1]) || isSave(norm[to - 1]) || (s.field === 'price' && PRICE_TAIL.has(norm[to - 1])))) to--;
      while (from < to && LEAD.has(norm[from])) from++;
    }
    const value = words.slice(from, to);
    // "içindekilere tarçın ekle": var olan içeriğe eklenir
    const append = s.field === 'ingredients' && (/(lere|ine|ye)$/.test(norm[s.at]) || norm.slice(s.at + 1, end).some((w) => /^ekle/.test(w)));
    if (command.changes.some((c) => c.field === s.field)) return;
    for (let i = from; i < to; i++) used.add(i);
    if (!value.length) return;
    if (s.field === 'name') command.changes.push({ field: 'name', value: titleCase(value) });
    else if (s.field === 'description') command.changes.push({ field: 'description', value: sentenceCase(value) });
    else if (s.field === 'ingredients') command.changes.push({ field: 'ingredients', value: listText(value), append });
    else if (s.field === 'price') {
      const price = parsePrice(value);
      if (price) command.changes.push({ field: 'price', value: price });
    } else if (s.field === 'prep' || s.field === 'calories') {
      const number = wholeNumber(value);
      if (number) command.changes.push({ field: s.field, value: number });
    } else {
      const list = groups.map((g) => ({ id: g.id, name: g.name }) as VoiceProduct);
      const hit = matchProducts([value.join(' ')], list)[0];
      if (hit) command.changes.push({ field: 'group', value: hit.product.name, id: hit.product.id });
    }
  });

  // Alan sözcüğü olmadan fiyat: "latteyi 25 lira yap", pencerede "30 yap"
  if (!starts.some((s) => s.field === 'price')) {
    const money = moneySpan(words, norm);
    if (money && ![...Array(money.to - money.from).keys()].some((k) => used.has(money.from + k))) {
      const price = parsePrice(words.slice(money.from, money.to));
      if (price) {
        command.changes.push({ field: 'price', value: price });
        for (let k = money.from; k < money.to; k++) used.add(k);
      }
    }
  }

  for (let i = 0; i < norm.length; i++) {
    if (used.has(i)) continue;
    const control = controlAt(norm, i);
    if (!control) continue;
    if (control.save) command.save = true;
    const change = control.change;
    if (change && !command.changes.some((c) => c.field === change.field)) command.changes.push(change);
    for (let k = 0; k < control.size; k++) used.add(i + k);
    i += control.size - 1;
  }
  const tagged = tagChange(norm, used, tags);
  if (tagged) command.changes.push(tagged);
  return command;
}

const LABELS: Record<FormField, string> = {
  name: 'Ad',
  price: 'Fiyat',
  description: 'Açıklama',
  group: 'Kategori',
  prep: 'Hazırlanma',
  calories: 'Kalori',
  ingredients: 'İçindekiler',
  tags: 'Alerjen / tercih',
  visible: 'Menüde',
  recommended: 'Önerilen',
};
/** Açık/kapalı değişikliklerin panelde okunan değeri */
export function switchText(field: 'visible' | 'recommended', on: boolean): string {
  if (field === 'visible') return on ? 'Gösteriliyor' : 'Gizli';
  return on ? 'Öne çıkarıldı' : 'Öne çıkarılmadı';
}
/** Değişikliğin panelde okunan değeri: "10 dk", "250 kcal", "Gizli" … */
export function changeText(c: FormChange): string {
  const value = c.value;
  if (typeof value === 'boolean') return switchText(c.field === 'visible' ? 'visible' : 'recommended', value);
  if (c.field === 'prep') return `${value} dk`;
  if (c.field === 'calories') return `${value} kcal`;
  if (c.field === 'ingredients' && c.append) return `+ ${value}`;
  if (c.field === 'tags' && !c.on) return `${value} çıkarıldı`;
  return value;
}
/** Henüz uygulanmamış değişikliklerin panelde "sırada" diye görünen özeti */
export function describeChanges(changes: FormChange[]): AppliedChange[] {
  return changes.map((c) => ({
    field: c.field,
    label: LABELS[c.field],
    value: changeText(c),
  }));
}
