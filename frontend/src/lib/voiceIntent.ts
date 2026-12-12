/**
 * Sesli komut: tek cümlede "neyi" ve "ne yapılacağını" ayırır.
 *   "lattenin adını barna yap"                    → ürün "lattenin" · "adını barna yap"
 *   "baran adlı ürün aç fiyatını 20 tl yap"        → yeni/var olan ürün "Baran" · "fiyatını 20 tl yap"
 *   "yeni kategori ekle adını tatlılar yap"        → yeni kategori · "adını tatlılar yap"
 *   "kahvaltılar kategorisinin adını sabah yap"    → kategori "kahvaltılar" · "adını sabah yap"
 * Hangi kaydın kastedildiğine (adın gerçekten bir ürün/kategori olup olmadığına) çağıran karar verir.
 */
import { normalizeSpeech } from './voiceNav';
import { commandIndex, titleCase } from './voiceForm';

export type EntityKind = 'product' | 'group';
export type Intent = {
  /** "X adlı ürün/kategori" ya da "yeni ürün/kategori": yeni kayıt (adlıysa ve "aç" dendiyse önce var olan aranır) */
  create?: { kind: EntityKind; name: string; openExisting: boolean; rest: string };
  /** "X kategorisini/kategorisinin …": X bir kategoriyse o açılır */
  group?: { ref: string; rest: string };
  /** Ürün varsayımı: komutun başladığı sözcükten önceki kısım ürün adı, sonrası komut (ad boş olabilir) */
  product: { ref: string; rest: string };
};

const isProductWord = (w: string) => /^urun/.test(w);
const isGroupWord = (w: string) => /^kategori/.test(w);
const kindOf = (w: string): EntityKind | null => (isProductWord(w) ? 'product' : isGroupWord(w) ? 'group' : null);
const VERB = /^(ac|ekle|olustur|yarat|git|duzenle|getir|bul)/;
const NAMED = /^(adli|isimli|adinda|isminde)$/;

export function parseIntent(text: string): Intent {
  const words = text.split(/\s+/).filter(Boolean);
  const norm = words.map((w) => normalizeSpeech(w).replace(/\s+/g, ''));
  const join = (from: number, to = words.length) => words.slice(from, to).join(' ');
  const intent: Intent = { product: { ref: text, rest: '' } };

  // "baran adlı ürün aç …"
  const named = norm.findIndex((w, i) => i > 0 && NAMED.test(w) && kindOf(norm[i + 1] || ''));
  if (named > 0) {
    let from = 0;
    while (from < named && (norm[from] === 'yeni' || VERB.test(norm[from]))) from++;
    let after = named + 2;
    const verb = norm[after] || '';
    if (VERB.test(verb)) after++;
    const name = words.slice(from, named);
    if (name.length) {
      intent.create = {
        kind: kindOf(norm[named + 1])!,
        name: titleCase(name),
        openExisting: /^(ac|duzenle|getir|bul)/.test(verb),
        rest: join(after),
      };
      return intent;
    }
  }

  // "yeni ürün …" · "ürün ekle …" · "kategori oluştur …"
  for (let i = 0; i < norm.length; i++) {
    const kind = kindOf(norm[i]);
    if (!kind) continue;
    const fresh = norm[i - 1] === 'yeni';
    const adds = /^(ekle|olustur|yarat)/.test(norm[i + 1] || '');
    if (!fresh && !adds) continue;
    let after = i + 1;
    while (after < norm.length && VERB.test(norm[after])) after++;
    intent.create = { kind, name: '', openExisting: false, rest: join(after) };
    return intent;
  }

  // "kahvaltılar kategorisini aç" · "kahvaltılar kategorisinin adını …"
  const g = norm.findIndex((w, i) => i > 0 && /^kategori(si|sini|sinin|nin|yi|ye|ya)?$/.test(w));
  if (g > 0) intent.group = { ref: join(0, g), rest: join(g + 1) };

  // "latteyi gizle", "latteyi 25 lira yap" de komut sayılır (alan sözcüğü olmadan)
  const k = commandIndex(text);
  if (k >= 0) intent.product = { ref: join(0, k), rest: join(k) };
  return intent;
}
