import { selectionShortfall, type ProductOptionGroup, type SelectionMap } from '@/lib/productOptions';

/** Eksik seçim varsa ilgili gruba kaydırıp kısa bir vurgu yapar; sepete eklemeye izin vermez. */
export function revealShortfall(groups: ProductOptionGroup[], selections: SelectionMap) {
  const miss = selectionShortfall(groups, selections);
  if (!miss) return false;
  const el = document.querySelector<HTMLElement>(`[data-opt-group="${CSS.escape(miss.group.id)}"]`);
  if (el) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    el.classList.remove('is-missing');
    void el.offsetWidth;
    el.classList.add('is-missing');
    window.setTimeout(() => el.classList.remove('is-missing'), 1600);
  }
  return true;
}

export function shortfallText(groups: ProductOptionGroup[], selections: SelectionMap, en: boolean) {
  const miss = selectionShortfall(groups, selections);
  if (!miss) return '';
  return en ? `Choose ${miss.group.name}` : miss.min > 1 ? `${miss.group.name}: en az ${miss.min} seç` : `${miss.group.name} seç`;
}
