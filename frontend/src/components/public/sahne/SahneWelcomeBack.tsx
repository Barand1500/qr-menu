import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { imageUrl } from '@/lib/api';
import {
  lastOrderNoteSeen,
  lastOrderNoteText,
  markLastOrderNoteSeen,
  readLastOrder,
  type LastOrder,
} from '@/lib/tableWelcome';
import { prefersReducedMotion } from './shared';
import './sahne-welcome-back.css';

/**
 * Menüye girince bir kez çıkan "Sizi hatırladık" notu: aynı cihazda verilen son siparişi
 * garsonun not kâğıdı gibi hatırlatır. Sayfayı kilitlemez; seçimle ya da Escape ile kapanır.
 */
export default function SahneWelcomeBack({
  slug,
  lang,
  onAgain,
}: {
  slug?: string;
  lang: string;
  onAgain: (productId: number) => void;
}) {
  const [order] = useState<LastOrder | null>(() =>
    slug && !lastOrderNoteSeen(slug) ? readLastOrder(slug) : null,
  );
  const [phase, setPhase] = useState<'wait' | 'in' | 'out' | 'gone'>('wait');
  const text = order ? lastOrderNoteText(order, lang) : null;

  useEffect(() => {
    if (!order || !text || !slug) return;
    markLastOrderNoteSeen(slug);
    // Menü yerleşsin, sonra not gelsin.
    const t = window.setTimeout(() => setPhase('in'), prefersReducedMotion() ? 0 : 900);
    return () => window.clearTimeout(t);
    // Not yalnızca ilk açılışta hazırlanır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = (after?: () => void) => {
    setPhase('out');
    window.setTimeout(
      () => {
        setPhase('gone');
        after?.();
      },
      prefersReducedMotion() ? 0 : 320,
    );
  };

  useEffect(() => {
    if (phase !== 'in') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  if (!order || !text || phase === 'wait' || phase === 'gone') return null;
  const first = order.items[0];
  const photo = order.items.find((i) => i.imageUrl)?.imageUrl;
  const initials = first.name.trim().charAt(0).toLocaleUpperCase(lang.startsWith('tr') ? 'tr' : 'en');

  return (
    <aside
      className={`sh-wb${phase === 'out' ? ' is-out' : ''}`}
      role="dialog"
      aria-modal="false"
      aria-labelledby="sh-wb-title"
    >
      <div className="sh-wb__paper">
        <div className="sh-wb__photo">
          <span className="sh-wb__tape" aria-hidden="true" />
          {photo ? (
            <img src={imageUrl(photo)} alt="" loading="eager" />
          ) : (
            <span className="sh-wb__initial" aria-hidden="true">
              {initials}
            </span>
          )}
          <span className="sh-wb__when">{text.when}</span>
        </div>
        <div className="sh-wb__head">
          <p className="sh-wb__kicker">{text.kicker}</p>
          <h2 id="sh-wb-title" className="sh-wb__title">
            <span className="sh-wb__lead">{text.lead}</span>
            <span className="sh-wb__names">
              {text.names}
              <svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
                <path d="M3 8 C 40 3, 80 11, 120 6 S 180 4, 197 7" />
              </svg>
            </span>
            {text.tail ? <span className="sh-wb__lead"> {text.tail}</span> : null}
          </h2>
        </div>
        <p className="sh-wb__sub">{text.sub}</p>
        <div className="sh-wb__actions">
          <button
            type="button"
            className="sh-wb__again"
            onClick={() => close(() => onAgain(first.productId))}
          >
            <RotateCcw size={16} aria-hidden="true" />
            {text.again}
          </button>
          <button type="button" className="sh-wb__fresh" onClick={() => close()}>
            {text.fresh}
          </button>
        </div>
      </div>
    </aside>
  );
}
