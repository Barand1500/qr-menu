/**
 * Masaya özel karşılama ("Bahçe 3'e hoş geldiniz") ve menüdeki "geçen sefer" notu.
 * Son sipariş yalnızca bu telefonda tutulur; sunucuya ya da kişiye bağlanmaz.
 */

const ONES = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];
const LETTERS: Record<string, string> = {
  a: 'a', b: 'be', c: 'ce', ç: 'çe', d: 'de', e: 'e', f: 'fe', g: 'ge', ğ: 'ge', h: 'he',
  ı: 'ı', i: 'i', j: 'je', k: 'ke', l: 'le', m: 'me', n: 'ne', o: 'o', ö: 'ö', p: 'pe',
  q: 'kü', r: 're', s: 'se', ş: 'şe', t: 'te', u: 'u', ü: 'ü', v: 've', w: 've', x: 'iks',
  y: 'ye', z: 'ze',
};

/** Sayının sesli okunuşunun son kelimesi: 3 → üç, 20 → yirmi, 100 → yüz. */
function lastSpokenNumber(n: number) {
  if (n === 0) return ONES[0];
  if (n % 10) return ONES[n % 10];
  if (n % 100) return TENS[(n % 100) / 10];
  if (n % 1000) return 'yüz';
  if (n % 1_000_000) return 'bin';
  return 'milyon';
}

/** Son kelimeye göre yönelme eki: üç → 'e, iki → 'ye, dokuz → 'a, altı → 'ya. */
function dativeFor(word: string) {
  const vowels = word.match(/[aeıioöuü]/g);
  const last = vowels?.[vowels.length - 1] ?? 'e';
  const back = 'aıou'.includes(last);
  const endsVowel = /[aeıioöuü]$/.test(word);
  return "'" + (endsVowel ? 'y' : '') + (back ? 'a' : 'e');
}

/** "Bahçe 3" → "Bahçe 3'e", "Masa 6" → "Masa 6'ya", "Teras A" → "Teras A'ya". */
export function tableDative(label: string) {
  const text = label.trim();
  const digits = text.match(/(\d+)$/);
  if (digits) return text + dativeFor(lastSpokenNumber(Number(digits[1])));
  const tail = text.match(/([a-zçğıiöşü]+)$/i)?.[1] ?? '';
  // Tek harf harf adıyla okunur (A → a, B → be); uzun kod kelime gibi okunur (VIP → vip).
  const word =
    tail.length === 1
      ? LETTERS[tail.toLocaleLowerCase('tr')] ?? tail
      : tail.replace(/İ/g, 'i').toLowerCase();
  return text + dativeFor(word || 'e');
}

/** Yalnızca Türkçe ve İngilizce; diğer dillerde başlıktaki masa etiketi kalır. */
export function tableGreeting(label: string, lang: string): string | null {
  if (lang.startsWith('tr')) return `${tableDative(label)} hoş geldiniz`;
  if (lang.startsWith('en')) return `Welcome to ${label}`;
  return null;
}

export type LastOrder = {
  at: number;
  items: { productId: number; name: string; imageUrl?: string | null }[];
};

const lastKey = (slug: string) => `menu_last_order_${slug}`;
const shownKey = (slug: string) => `menu_last_order_shown_${slug}`;
/** Aynı ziyaret içinde "geçen sefer" demeyelim; çok eski siparişi de hatırlatmayalım. */
const MIN_AGE = 3 * 60 * 60 * 1000;
const MAX_AGE = 180 * 24 * 60 * 60 * 1000;

export function rememberLastOrder(
  slug: string,
  items: { productId: number; name: string; qty: number; imageUrl?: string | null }[],
) {
  const top = [...items]
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 2)
    .map(({ productId, name, imageUrl }) => ({ productId, name, imageUrl: imageUrl || null }));
  if (!top.length) return;
  try {
    localStorage.setItem(lastKey(slug), JSON.stringify({ at: Date.now(), items: top }));
  } catch {
    /* depolama kapalı */
  }
}

/** Tema Ayarları › Test et: menü `?wbtest=1` ile açılır, not süre beklemeden gösterilir. */
export const WELCOME_BACK_TEST_PARAM = 'wbtest';

export function readLastOrder(slug: string, now = Date.now(), ignoreAge = false): LastOrder | null {
  try {
    const raw = localStorage.getItem(lastKey(slug));
    if (!raw) return null;
    const data = JSON.parse(raw) as LastOrder;
    const age = now - Number(data?.at);
    if (!Array.isArray(data?.items) || !data.items.length) return null;
    if (!ignoreAge && !(age >= MIN_AGE && age <= MAX_AGE)) return null;
    const items = data.items.filter(
      (i) => i && typeof i.productId === 'number' && typeof i.name === 'string' && i.name.trim(),
    );
    return items.length ? { at: data.at, items } : null;
  } catch {
    return null;
  }
}

/** Menüde "sizi hatırladık" notu bu sekmede bir kez çıkar. */
export function lastOrderNoteSeen(slug: string) {
  try {
    return sessionStorage.getItem(shownKey(slug)) === '1';
  } catch {
    return true;
  }
}

export function markLastOrderNoteSeen(slug: string) {
  try {
    sessionStorage.setItem(shownKey(slug), '1');
  } catch {
    /* depolama kapalı */
  }
}

function whenText(at: number, now: number, en: boolean) {
  const day = 24 * 60 * 60 * 1000;
  const startOf = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((startOf(now) - startOf(at)) / day);
  if (days <= 0) return en ? 'Earlier today' : 'Bugün';
  if (days === 1) return en ? 'Yesterday' : 'Dün';
  if (days < 7) return en ? `${days} days ago` : `${days} gün önce`;
  if (days < 14) return en ? 'Last week' : 'Geçen hafta';
  if (days < 60) return en ? `${Math.round(days / 7)} weeks ago` : `${Math.round(days / 7)} hafta önce`;
  return en ? `${Math.round(days / 30)} months ago` : `${Math.round(days / 30)} ay önce`;
}

/** Menüdeki sıcak not için metinler; yalnızca Türkçe ve İngilizce. */
export function lastOrderNoteText(order: LastOrder, lang: string, now = Date.now()) {
  const tr = lang.startsWith('tr');
  if (!tr && !lang.startsWith('en')) return null;
  const names = order.items.map((i) => i.name.trim());
  return tr
    ? {
        kicker: 'Sizi hatırladık',
        when: whenText(order.at, now, false),
        lead: 'Geçen sefer',
        names: names.join(' ve '),
        tail: 'yemiştiniz.',
        sub: 'Damak tadınızı unutmadık. Bugün de aynısı mı olsun?',
        again: 'Yine aynısı',
        fresh: 'Yeni bir şey deneyeyim',
        close: 'Kapat',
      }
    : {
        kicker: 'We remember you',
        when: whenText(order.at, now, true),
        lead: 'Last time you had',
        names: names.join(' and '),
        tail: '',
        sub: 'Your favourite is still here. Same again today?',
        again: 'Same again',
        fresh: 'Try something new',
        close: 'Close',
      };
}
