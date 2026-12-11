/**
 * Sesli komut (3. aşama): açık ürün penceresindeki alanları sesle doldurma.
 * Pencere kendini hedef olarak kaydeder; sesli komut paneli söyleneni çözümleyip hedefe uygular.
 *   "adını latte max yap fiyatını 120 yap" → { name: 'Latte Max', price: '120' }
 *   "kaydet" · "menüde gizle" (vazgeçme sözleri yalnız paneli kapatır, pencereye dokunmaz)
 */
import { matchProducts, normalizeSpeech, type VoiceProduct } from './voiceNav';

export type FormField = 'name' | 'price' | 'description' | 'group' | 'visible';
export type FormChange =
  | { field: 'name' | 'price' | 'description'; value: string }
  | { field: 'group'; value: string; id: number }
  | { field: 'visible'; value: boolean };
export type FormCommand = { changes: FormChange[]; save: boolean };
/** Uygulanan (ya da kilitli olduğu için uygulanamayan) değişikliğin panelde görünen özeti */
export type AppliedChange = { field: FormField; label: string; value: string; locked?: boolean };

export type VoiceFormTarget = {
  /** Hangi pencere: sesli komut, açmak istediği pencere açılınca bekleyen değişiklikleri buna uygular */
  kind: 'product' | 'group';
  /** Pencere tarayıcının üst katmanında (showModal) açılıyorsa panel onun içine çizilir */
  host?: () => HTMLElement | null;
  /** Panelde "… düzenleniyor" diye görünen ad */
  title: () => string;
  groups: () => { id: number; name: string }[];
  apply: (changes: FormChange[]) => AppliedChange[];
  save: () => void;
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
export function fieldOf(word: string): Exclude<FormField, 'visible'> | null {
  if (/^(ad|adi|adini|adina|isim|ismi|ismini|isimi|isimini)$/.test(word)) return 'name';
  if (word.startsWith('fiyat')) return 'price';
  if (word.startsWith('aciklama')) return 'description';
  if ((word.startsWith('kategori') && !word.endsWith('nin')) || /^(grup|grubu|grubunu|grubuna)$/.test(word)) return 'group';
  return null;
}
const TAIL = new Set([
  'yap', 'yapin', 'yapar', 'yapalim', 'olsun', 'olarak', 'degistir', 'degistirin', 'et', 'koy', 'yaz',
  'ayarla', 'olacak', 'sec', 'al', 've', 'de', 'da', 'ile', 'lutfen',
]);
const LEAD = new Set(['de', 'da', 've', 'olarak', 'yeni']);
const PRICE_NOISE = new Set(['lira', 'tl', 'turk', 'kurus']);
const isSave = (w: string) => w.startsWith('kaydet');
const visibility = (w: string): boolean | null =>
  /^gizle/.test(w) ? false : /^(goster|yayinla|gorunur)/.test(w) ? true : null;

export function titleCase(words: string[]): string {
  return words
    .map((w) => w.toLocaleLowerCase('tr'))
    .map((w) => w.charAt(0).toLocaleUpperCase('tr') + w.slice(1))
    .join(' ');
}
function sentenceCase(words: string[]): string {
  const s = words.join(' ').trim();
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);
}

/**
 * Söylenen cümleyi alan değişikliklerine böler. Alan sözcüğünden sonraki sözcükler bir sonraki
 * alan sözcüğüne kadar değerdir; sondaki "yap/olsun/olarak" ve "kaydet" değerden atılır.
 */
export function parseFormCommand(text: string, groups: { id: number; name: string }[]): FormCommand {
  const words = text.split(/\s+/).filter(Boolean);
  const norm = words.map((w) => normalizeSpeech(w).replace(/\s+/g, ''));
  const starts: { at: number; field: Exclude<FormField, 'visible'> }[] = [];
  norm.forEach((w, at) => {
    const field = fieldOf(w);
    if (field) starts.push({ at, field });
  });

  const command: FormCommand = { changes: [], save: false };
  const used = new Set<number>();
  starts.forEach((s, k) => {
    used.add(s.at);
    const end = k + 1 < starts.length ? starts[k + 1].at : words.length;
    let from = s.at + 1;
    let to = end;
    // Değerin sonunda kalan komutlar ("… yap ve kaydet") değerden ayrılır
    while (to > from && (TAIL.has(norm[to - 1]) || isSave(norm[to - 1]) || (s.field === 'price' && PRICE_NOISE.has(norm[to - 1])))) to--;
    while (from < to && LEAD.has(norm[from])) from++;
    for (let i = from; i < to; i++) used.add(i);
    const value = words.slice(from, to);
    if (!value.length) return;
    if (s.field === 'name') command.changes.push({ field: 'name', value: titleCase(value) });
    else if (s.field === 'description') command.changes.push({ field: 'description', value: sentenceCase(value) });
    else if (s.field === 'price') {
      const price = parsePrice(value.filter((_, i) => !PRICE_NOISE.has(norm[from + i])));
      if (price) command.changes.push({ field: 'price', value: price });
    } else {
      const list = groups.map((g) => ({ id: g.id, name: g.name }) as VoiceProduct);
      const hit = matchProducts([value.join(' ')], list)[0];
      if (hit) command.changes.push({ field: 'group', value: hit.product.name, id: hit.product.id });
    }
  });

  norm.forEach((w, i) => {
    if (used.has(i)) return;
    if (isSave(w)) command.save = true;
    else {
      const visible = visibility(w);
      if (visible !== null && !command.changes.some((c) => c.field === 'visible'))
        command.changes.push({ field: 'visible', value: visible });
    }
  });
  return command;
}

const LABELS: Record<FormField, string> = {
  name: 'Ad',
  price: 'Fiyat',
  description: 'Açıklama',
  group: 'Kategori',
  visible: 'Menüde',
};
/** Henüz uygulanmamış değişikliklerin panelde "sırada" diye görünen özeti */
export function describeChanges(changes: FormChange[]): AppliedChange[] {
  return changes.map((c) => ({
    field: c.field,
    label: LABELS[c.field],
    value: c.field === 'visible' ? (c.value ? 'Gösteriliyor' : 'Gizli') : c.value,
  }));
}
export function fieldLabel(field: FormField): string {
  return LABELS[field];
}
