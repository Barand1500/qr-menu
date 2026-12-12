/**
 * Sesli soru: menü hakkında kısa bilgi. Cevap panelde (ve ayar açıksa sesli) verilir, hiçbir şey değişmez.
 *   "kaç ürünüm var" · "kaç ürün gizli" · "gizli ürünleri göster" · "kaç kategori var"
 *   "sıcak içeceklerde kaç ürün var" · "lattenin fiyatı ne" · "latte kaç lira"
 *   "en pahalı ürün" · "kahvaltılarda en ucuz ürün" · "menüde latte var mı" · "lattenin kategorisi ne"
 */
import { matchProducts, normalizeSpeech, type VoiceProduct } from './voiceNav';

/** Cevaptaki satır; ürünse dokununca penceresi açılır */
export type AnswerItem = { key: string; name: string; meta: string; product?: VoiceProduct };
export type VoiceAnswer = {
  title: string;
  lines: string[];
  items: AnswerItem[];
  /** Sesli okunacak cümle */
  speech: string;
};
type Group = { id: number; name: string; isActive: boolean };

const QUESTION = /^(kac|kactir|hangi|hangisi|hangileri|nedir|neler|listele|say|sayisi)$/;

/** Cümle bir soru mu? ("kaç", "hangi", "ne kadar", "en pahalı", "… var mı", "gizli ürünleri göster") */
export function isQuestion(text: string): boolean {
  const norm = normalizeSpeech(text).split(/\s+/).filter(Boolean);
  const joined = ` ${norm.join(' ')} `;
  return (
    norm.some((w) => QUESTION.test(w)) ||
    / ne kadar /.test(joined) ||
    / en (pahali|ucuz)/.test(joined) ||
    / (var mi|varmi|mi var) /.test(joined) ||
    / (fiyati|kategorisi|grubu) ne /.test(joined) ||
    / ne$/.test(joined.trimEnd()) ||
    (/ gizli /.test(joined) && / (goster|listele|neler|hangi)/.test(joined))
  );
}

export function answerQuestion(
  text: string,
  products: VoiceProduct[],
  groups: Group[],
  money: (p: VoiceProduct) => string,
): VoiceAnswer {
  const norm = normalizeSpeech(text).split(/\s+/).filter(Boolean);
  const joined = ` ${norm.join(' ')} `;
  const groupItems = groups.map((g) => ({ ...g, price: 0, currency: null, imageUrl: null, groupName: '' }));
  const groupHit = matchProducts([text], groupItems).filter((h) => h.full)[0];
  const group = groupHit ? groups.find((g) => g.id === groupHit.product.id) : undefined;
  const inScope = group ? products.filter((p) => p.groupId === group.id) : products;
  const productHits = matchProducts([text], products).filter((h) => h.full);
  const topProducts = productHits.filter((h) => h.chars === productHits[0]?.chars).map((h) => h.product);
  const item = (p: VoiceProduct, meta = money(p)): AnswerItem => ({
    key: `p${p.id}`,
    name: p.name,
    product: p,
    meta: p.isActive ? meta : `${meta} · gizli`,
  });
  const answer = (title: string, lines: string[] = [], items: AnswerItem[] = [], speech = title): VoiceAnswer => ({
    title,
    lines,
    items,
    speech,
  });
  const mentionsCategory = norm.some((w) => /^(kategori|grup|grub)/.test(w));
  const priceAsked = norm.some((w) => w.startsWith('fiyat')) || / (kac lira|kac tl|ne kadar) /.test(joined);

  // En pahalı / en ucuz
  const extreme = / en pahali/.test(joined) ? 'max' : / en ucuz/.test(joined) ? 'min' : null;
  if (extreme) {
    const sorted = [...inScope].filter((p) => p.price > 0).sort((a, b) => (extreme === 'max' ? b.price - a.price : a.price - b.price));
    if (!sorted.length) return answer('Fiyatı olan ürün yok');
    const top = sorted[0];
    const word = extreme === 'max' ? 'En pahalı' : 'En ucuz';
    return answer(
      `${word}: ${top.name}`,
      [group ? `${group.name} içinde · ${money(top)}` : money(top)],
      sorted.slice(0, 3).map((p) => item(p)),
      `${word} ürün ${top.name}, ${money(top)}.`,
    );
  }

  // Gizli ürünler / kategoriler
  if (/ gizli /.test(joined) || norm.some((w) => /^(gizlenen|kapali)/.test(w))) {
    if (mentionsCategory && !group) {
      const hidden = groups.filter((g) => !g.isActive);
      return answer(
        hidden.length ? `${hidden.length} kategori gizli` : 'Gizli kategori yok',
        hidden.slice(0, 6).map((g) => g.name),
      );
    }
    const hidden = inScope.filter((p) => !p.isActive);
    const where = group ? `${group.name} içinde ` : '';
    if (!hidden.length) return answer(`${where}gizli ürün yok`.replace(/^./, (c) => c.toLocaleUpperCase('tr')));
    return answer(
      `${where}${hidden.length} ürün gizli`.replace(/^./, (c) => c.toLocaleUpperCase('tr')),
      hidden.length > 6 ? [`İlk 6 tanesi; tamamı Ürünler sayfasında`] : [],
      hidden.slice(0, 6).map((p) => item(p, p.groupName)),
      `${where}${hidden.length} ürün gizli${hidden.length <= 3 ? ': ' + hidden.map((p) => p.name).join(', ') : ''}.`,
    );
  }

  // Ürünün fiyatı / kategorisi / menüde olup olmadığı
  if (topProducts.length && !(group && groupHit!.chars >= productHits[0].chars)) {
    const list = topProducts.slice(0, 4);
    const one = list[0];
    if (mentionsCategory && list.length === 1)
      return answer(`${one.name}: ${one.groupName}`, [], [item(one, one.groupName)], `${one.name}, ${one.groupName} kategorisinde.`);
    if (priceAsked || list.length > 1)
      return answer(
        list.length === 1 ? `${one.name}: ${money(one)}` : `${list.length} ürün buldum`,
        one.isActive || list.length > 1 ? [] : ['Menüde gizli'],
        list.map((p) => item(p)),
        list.length === 1 ? `${one.name} ${money(one)}.` : list.map((p) => `${p.name} ${money(p)}`).join(', '),
      );
    return answer(
      one.isActive ? `Evet, ${one.name} menüde` : `${one.name} var ama gizli`,
      [one.groupName],
      [item(one)],
      one.isActive ? `Evet, ${one.name} menüde, ${money(one)}.` : `${one.name} var ama menüde gizli.`,
    );
  }

  // Sayılar
  if (mentionsCategory && !group) {
    const hidden = groups.filter((g) => !g.isActive).length;
    return answer(`${groups.length} kategori var`, hidden ? [`${hidden} tanesi gizli`] : []);
  }
  if (group) {
    const hidden = inScope.filter((p) => !p.isActive).length;
    return answer(
      `${group.name}: ${inScope.length} ürün`,
      [hidden ? `${hidden} tanesi gizli` : '', group.isActive ? '' : 'Kategori menüde gizli'].filter(Boolean),
      [],
      `${group.name} kategorisinde ${inScope.length} ürün var${hidden ? `, ${hidden} tanesi gizli` : ''}.`,
    );
  }
  if (norm.some((w) => /^(urun|menu|kac)/.test(w)) && !priceAsked) {
    const hidden = products.filter((p) => !p.isActive).length;
    return answer(
      `${products.length} ürün var`,
      [hidden ? `${hidden} tanesi gizli` : 'Hepsi menüde görünüyor', `${groups.length} kategoride`],
      [],
      `Menünüzde ${products.length} ürün var${hidden ? `, ${hidden} tanesi gizli` : ''}.`,
    );
  }
  return answer(
    'Bunu cevaplayamadım',
    ['Örneğin: “kaç ürün gizli”, “lattenin fiyatı ne”, “en pahalı ürün”'],
    [],
    'Bunu cevaplayamadım.',
  );
}
