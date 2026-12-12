/**
 * Pencere açmadan yapılan sesli işlemlerin cümle çözümü (uygulama VoiceNav'da, onaylı):
 *   Toplu gizle/göster: "tatlıları menüde gizle", "kahvaltılar kategorisindeki ürünleri göster",
 *                       "latte ve türk kahvesini gizle", "tüm ürünleri göster"
 *   Taşıma:             "latteyi soğuk içeceklere taşı", "tatlılardaki ürünleri kahvaltılara taşı"
 *   Kampanya:           "iftar kampanyasını aç", "yeni kampanya ekle adı ramazan menüsü",
 *                       "iftar kampanyasının adını ramazan yap"
 */
import { matchProducts, normalizeSpeech, type ProductHit, type VoiceProduct } from './voiceNav';
import { titleCase } from './voiceForm';

export type VoiceGroupRef = { id: number; name: string; isActive: boolean; productCount?: number };

/* Sesle yapılan değişiklikten sonra açık sayfa listesini yeniler */
export type VoiceChange = 'products' | 'groups' | 'campaigns';
const CHANGE_EVENT = 'vnav:changed';
export function notifyVoiceChange(kind: VoiceChange) {
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: kind }));
}
export function onVoiceChange(kind: VoiceChange, fn: () => void): () => void {
  const handler = (e: Event) => (e as CustomEvent<VoiceChange>).detail === kind && fn();
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

const split = (text: string) => text.split(/\s+/).filter(Boolean);
const normOf = (words: string[]) => words.map((w) => normalizeSpeech(w).replace(/\s+/g, ''));
const asItem = (g: { id: number; name: string; isActive?: boolean }): VoiceProduct => ({
  id: g.id,
  name: g.name,
  price: 0,
  currency: null,
  imageUrl: null,
  isActive: g.isActive ?? true,
  groupName: '',
});
const hasProductWord = (norm: string[]) => norm.some((w) => /^urun/.test(w));
const hasEverything = (norm: string[]) => norm.some((w) => /^(tum|butun|hepsi|hepsini)$/.test(w));
const hasSeparator = (text: string, norm: string[]) => text.includes(',') || norm.some((w) => w === 've' || w === 'ile');

/** Tam eşleşen kayıtlar; adı başka bir eşleşmenin içinde kalanlar atılır ("buzlu latte" derken "Latte"). */
function fullHits(text: string, list: VoiceProduct[]): ProductHit[] {
  const hits = matchProducts([text], list).filter((h) => h.full);
  const words = (name: string) => normalizeSpeech(name).split(/\s+/).filter(Boolean);
  return hits.filter(
    (h) =>
      !hits.some(
        (o) =>
          o !== h &&
          o.product.name.length > h.product.name.length &&
          words(h.product.name).every((w) => words(o.product.name).includes(w)),
      ),
  );
}
/** En uzun (en özel) tam eşleşme ve onunla aynı uzunluktakiler */
const best = (hits: ProductHit[]) => (hits[0] ? hits.filter((h) => h.chars === hits[0].chars) : []);

/* ───────────── Gizle / göster ───────────── */

/** true: göster · false: gizle · null: gizle/göster sözü yok */
export function visibilityOf(text: string): boolean | null {
  const norm = normOf(split(text));
  for (let i = 0; i < norm.length; i++) {
    const w = norm[i];
    const next = norm[i + 1] || '';
    if (/^gizle/.test(w)) return false;
    if (/^(goster|yayinla|gorunur)/.test(w)) return true;
    if ((w.startsWith('menuden') || w.startsWith('yayindan')) && /^(kaldir|cikar)/.test(next)) return false;
    if ((w.startsWith('menuye') || w.startsWith('yayina')) && /^(ekle|al|koy)/.test(next)) return true;
  }
  return null;
}

export type VisibilityPlan =
  | { kind: 'groups'; show: boolean; groups: VoiceGroupRef[]; label: string }
  | { kind: 'products'; show: boolean; products: VoiceProduct[]; label: string };

/**
 * Birden çok kayıt ya da kategori için gizle/göster. Tek ürün için null döner (ürün penceresi
 * açılıp "gizli" yapılır, mevcut akış).
 */
export function parseVisibility(
  text: string,
  groups: VoiceGroupRef[],
  products: VoiceProduct[],
): VisibilityPlan | null {
  const show = visibilityOf(text);
  if (show === null) return null;
  const norm = normOf(split(text));
  const productWord = hasProductWord(norm);
  const everything = hasEverything(norm);
  const groupHits = best(fullHits(text, groups.map(asItem)));
  const productHits = fullHits(text, products);
  const groupsOf = (hits: ProductHit[]) => hits.map((h) => groups.find((g) => g.id === h.product.id)!).filter(Boolean);

  if (groupHits.length && (productWord || everything)) {
    const chosen = groupsOf(groupHits);
    const ids = chosen.map((g) => g.id);
    return {
      kind: 'products',
      show,
      products: products.filter((p) => p.groupId !== undefined && ids.includes(p.groupId)),
      label: `${chosen.map((g) => g.name).join(', ')} ürünleri`,
    };
  }
  if (!groupHits.length && everything && productWord)
    return { kind: 'products', show, products, label: 'Tüm ürünler' };
  // Kategori adı ürün adından daha özelse ya da ürün yoksa kategori gizlenir/gösterilir
  if (groupHits.length && (!productHits.length || groupHits[0].chars >= productHits[0].chars)) {
    const chosen = groupsOf(groupHits);
    return { kind: 'groups', show, groups: chosen, label: chosen.map((g) => g.name).join(', ') };
  }
  if (productHits.length >= 2 && hasSeparator(text, norm)) {
    const chosen = productHits.map((h) => h.product);
    return { kind: 'products', show, products: chosen, label: chosen.map((p) => p.name).join(', ') };
  }
  return null;
}

/* ───────────── Kategoriye taşıma ───────────── */

export type MovePlan =
  | { ok: true; group: VoiceGroupRef; products: VoiceProduct[]; label: string }
  | { ok: false; reason: 'group' | 'products' };

/** Taşıma cümlesi değilse null. Hedef kategori fiilden hemen önce söylenir. */
export function parseMove(text: string, groups: VoiceGroupRef[], products: VoiceProduct[]): MovePlan | null {
  const words = split(text);
  const norm = normOf(words);
  const verb = norm.findIndex((w) => /^(tasi|aktar|gonder)/.test(w));
  if (verb < 0) return null;
  const items = groups.map(asItem);
  // Fiilden geriye doğru en uzun (en özel) kategori adı aranır; önündeki sözcükler ürünlerdir
  let target: { at: number; hit: ProductHit } | null = null;
  for (let at = verb - 1; at >= 1; at--) {
    const hit = fullHits(words.slice(at, verb).join(' '), items)[0];
    if (hit && (!target || hit.chars > target.hit.chars)) target = { at, hit };
  }
  if (!target) return { ok: false, reason: 'group' };
  const group = groups.find((g) => g.id === target!.hit.product.id)!;
  const head = words.slice(0, target.at).join(' ');
  const headNorm = norm.slice(0, target.at);

  // "tatlılardaki ürünleri …": kaynak kategori
  const source = best(fullHits(head, items))[0];
  if (source && hasProductWord(headNorm)) {
    const moving = products.filter((p) => p.groupId === source.product.id && p.groupId !== group.id);
    return moving.length
      ? { ok: true, group, products: moving, label: `${source.product.name} ürünleri` }
      : { ok: false, reason: 'products' };
  }
  let chosen = fullHits(head, products).map((h) => h.product);
  if (!chosen.length) {
    const loose = matchProducts([head], products);
    if (loose.length === 1) chosen = [loose[0].product];
  }
  // Tek ürün birden çok adla eşleşirse ("latte" → Latte) ayrımı kullanıcı yapmalı; en özel olanlar kalır
  if (chosen.length > 1 && !hasSeparator(head, headNorm)) {
    const top = best(fullHits(head, products)).map((h) => h.product);
    chosen = top.length === 1 ? top : [];
  }
  if (!chosen.length) return { ok: false, reason: 'products' };
  return {
    ok: true,
    group,
    products: chosen,
    label: chosen.length === 1 ? chosen[0].name : `${chosen.length} ürün`,
  };
}

/* ───────────── Kampanyalar ───────────── */

export type CampaignIntent =
  | { kind: 'list' }
  | { kind: 'open'; ref: string }
  | { kind: 'create'; name: string }
  | { kind: 'rename'; ref: string; name: string };

const NAME_WORD = /^(ad|adi|adini|isim|ismi|ismini)$/;
const NAMED = /^(adli|adinda|isimli|isminde)$/;
const VERB_TAIL = /^(ekle|ekleyin|olustur|ac|yap|olsun|koy|yarat|kur)$/;

/** Kampanya cümlesi değilse null. */
export function parseCampaign(text: string): CampaignIntent | null {
  const words = split(text);
  const norm = normOf(words);
  const at = norm.findIndex((w) => /^kampanya/.test(w));
  if (at < 0) return null;
  const create = norm.some((w) => w === 'yeni') || norm.some((w, i) => i > at && /^(ekle|olustur|yarat)/.test(w));
  const named = norm.findIndex((w) => NAMED.test(w));
  const nameAt = norm.findIndex((w, i) => i > at && NAME_WORD.test(w));
  const clean = (from: number, to: number) => {
    while (to > from && VERB_TAIL.test(norm[to - 1])) to--;
    while (from < to && (/^(de|da|ve|olarak)$/.test(norm[from]) || VERB_TAIL.test(norm[from]))) from++;
    return titleCase(words.slice(from, to));
  };

  if (create) {
    // "ramazan menüsü adlı kampanya ekle" · "yeni kampanya ekle adı ramazan menüsü" · "yeni kampanya ramazan"
    let name = '';
    if (named >= 0 && named < at) name = clean(norm[0] === 'yeni' ? 1 : 0, named);
    else if (nameAt >= 0) name = clean(nameAt + 1, words.length);
    else name = clean(at + 1, words.length);
    return { kind: 'create', name };
  }
  const ref = words
    .slice(0, at)
    .filter((_, i) => !/^(yeni|bir)$/.test(norm[i]))
    .join(' ');
  if (nameAt >= 0) {
    const name = clean(nameAt + 1, words.length);
    if (ref && name) return { kind: 'rename', ref, name };
  }
  return ref ? { kind: 'open', ref } : { kind: 'list' };
}
