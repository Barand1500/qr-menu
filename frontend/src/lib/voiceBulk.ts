/**
 * Sesli toplu fiyat: "sıcak içeceklere yüzde 10 zam yap", "tüm ürünlere 5 lira indirim",
 * "latte ve türk kahvesine yüzde 8 zam, tam liraya yuvarla".
 * Cümle çözülür, toplu fiyat penceresine ön ayar olarak verilir; pencere önizlemeye geçer.
 * Fiyatlar yalnız "onayla" ile (ya da dokunarak) değişir.
 */
import { matchProducts, normalizeSpeech, type VoiceProduct } from './voiceNav';
import { parsePrice } from './voiceForm';

export type BulkPreset = {
  scope: 'all' | 'category' | 'selected';
  groupId?: number;
  productIds?: number[];
  direction: 'up' | 'down';
  mode: 'percent' | 'fixed';
  value: string;
  rounding: 'off' | '0.1' | '0.5' | '1' | '5';
  optionsAction?: 'base_only' | 'base_and_options';
};
export type BulkSpeech = Omit<BulkPreset, 'scope' | 'groupId' | 'productIds'> & {
  /** "tüm ürünlere", "fiyatları" gibi genel söyleyiş */
  everything: boolean;
};

const UP = /^(zam|zamla|artir|arttir|yukselt|pahalilastir)/;
const DOWN = /^(indirim|indir|dusur|azalt|ucuzlat)/;
const NUMBER = /^(\d|sifir$|bir$|iki$|uc$|dort$|bes$|alti$|yedi$|sekiz$|dokuz$|on$|yirmi$|otuz$|kirk$|elli$|altmis$|yetmis$|seksen$|doksan$|yuz$|bin$|bucuk$)/;

/** Zam/indirim cümlesi değilse null. */
export function parseBulk(text: string): BulkSpeech | null {
  const words = text.split(/\s+/).filter(Boolean);
  const norm = words.map((w) => normalizeSpeech(w).replace(/\s+/g, ''));
  // "indirimli menü", "zamlı" gibi ürün adı sözcükleri komut sayılmaz
  const verb = (re: RegExp) => norm.some((w) => re.test(w) && !/(li|lu)$/.test(w));
  const up = verb(UP);
  const down = verb(DOWN);
  if (up === down) return null;

  // İlk sayı dizisi değerdir ("yüzde on beş", "%10", "5 lira"); "yuvarla"dan sonrakiler yuvarlamadır
  const roundAt = norm.findIndex((w) => w.startsWith('yuvarla'));
  const first = norm.findIndex((w, i) => (roundAt < 0 || i < roundAt - 2) && NUMBER.test(w));
  if (first < 0) return null;
  let last = first;
  while (last + 1 < norm.length && NUMBER.test(norm[last + 1])) last++;
  const raw = parsePrice(words.slice(first, last + 1));
  if (!raw) return null;

  const joined = ` ${norm.join(' ')} `;
  const fixed = / (lira|tl|\d+tl) /.test(joined) || text.includes('₺');
  const percent = / yuzde /.test(joined) || text.includes('%');
  let rounding: BulkPreset['rounding'] = 'off';
  if (roundAt >= 0) {
    const near = ` ${norm.slice(Math.max(0, roundAt - 3), roundAt).join(' ')} `;
    rounding = / (yarim|50|elli) /.test(near)
      ? '0.5'
      : / (10|on) kurus/.test(near)
        ? '0.1'
        : / (5|bes)/.test(near)
          ? '5'
          : '1';
  }
  const options = / secenek/.test(joined)
    ? / (haric|sadece|yalniz|olmadan)/.test(joined)
      ? 'base_only'
      : 'base_and_options'
    : undefined;

  return {
    direction: up ? 'up' : 'down',
    mode: fixed && !percent ? 'fixed' : 'percent',
    value: raw,
    rounding,
    optionsAction: options,
    everything: / (tum|butun|hepsi|hepsine|her|fiyatlar|fiyatlari|urunlere|menuye|menudeki) /.test(joined),
  };
}

type Group = { id: number; name: string };

/**
 * Hangi ürünler? Kategori adı (tam ya da "içeceklere" gibi kısmi), ürün adları ya da "tüm ürünler".
 * Bulunamazsa null; label paneldeki kapsam yazısıdır.
 */
export function resolveBulkScope(
  text: string,
  speech: BulkSpeech,
  groups: Group[],
  products: VoiceProduct[],
): { preset: BulkPreset; label: string } | null {
  const base = {
    direction: speech.direction,
    mode: speech.mode,
    value: speech.value,
    rounding: speech.rounding,
    optionsAction: speech.optionsAction,
  };
  const searchableGroups = groups.map((g) => ({ ...g, price: 0, currency: null, imageUrl: null, isActive: true, groupName: '' }));
  const groupHits = matchProducts([text], searchableGroups);
  const fullGroups = groupHits.filter((h) => h.full);
  const productHits = matchProducts([text], products).filter((h) => h.full);

  const inGroups = (ids: number[]) => products.filter((p) => p.groupId !== undefined && ids.includes(p.groupId));
  const byGroups = (hits: typeof groupHits) => {
    const ids = hits.map((h) => h.product.id);
    const names = hits.map((h) => h.product.name);
    if (ids.length === 1) return { preset: { ...base, scope: 'category' as const, groupId: ids[0] }, label: names[0] };
    return {
      preset: { ...base, scope: 'selected' as const, productIds: inGroups(ids).map((p) => p.id) },
      label: names.join(', '),
    };
  };

  if (fullGroups.length) return byGroups(fullGroups);
  if (productHits.length)
    return {
      preset: { ...base, scope: 'selected', productIds: productHits.map((h) => h.product.id) },
      label: productHits.length === 1 ? productHits[0].product.name : `${productHits.length} ürün`,
    };
  if (groupHits.length) return byGroups(groupHits);
  if (speech.everything) return { preset: { ...base, scope: 'all' }, label: 'Tüm ürünler' };
  return null;
}

/** Paneldeki kısa adı: "%10 zam", "5 ₺ indirim" */
export function bulkTitle(speech: Pick<BulkPreset, 'direction' | 'mode' | 'value'>): string {
  const amount = speech.mode === 'percent' ? `%${speech.value}` : `${speech.value} ₺`;
  return `${amount} ${speech.direction === 'up' ? 'zam' : 'indirim'}`;
}

/* Sesli komuttan toplu fiyat penceresine ön ayar aktarımı (adres çubuğuna ürün listesi yazmamak için) */
let request: BulkPreset | null = null;
export function setBulkRequest(next: BulkPreset) {
  request = next;
}
export function takeBulkRequest(): BulkPreset | null {
  const value = request;
  request = null;
  return value;
}
