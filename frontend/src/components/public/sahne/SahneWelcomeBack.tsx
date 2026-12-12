import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { imageUrl } from '@/lib/api';
import {
  lastOrderNoteSeen,
  lastOrderNoteText,
  markLastOrderNoteSeen,
  readLastOrder,
  WELCOME_BACK_TEST_PARAM,
  type LastOrder,
} from '@/lib/tableWelcome';
import { prefersReducedMotion } from './shared';
import './sahne-welcome-back.css';

type DemoItem = { productId: number; name: string; imageUrl?: string | null };

const TEST_DONE_KEY = 'menu_wb_test_done';

/** Tema Ayarları › Test et ile açılan sekme: not bir kez, süre beklemeden gösterilir. */
function testRequested() {
  try {
    return (
      new URLSearchParams(window.location.search).get(WELCOME_BACK_TEST_PARAM) === '1' &&
      sessionStorage.getItem(TEST_DONE_KEY) !== '1'
    );
  } catch {
    return false;
  }
}

/**
 * Menüye girince bir kez çıkan "Sizi hatırladık" notu: aynı cihazda verilen son siparişi
 * garsonun not kâğıdı gibi hatırlatır. Sayfayı kilitlemez; seçimle ya da Escape ile kapanır.
 * Test modunda bu cihazda sipariş yoksa menüden örnek bir ürünle gösterilir.
 */
export default function SahneWelcomeBack({
  slug,
  lang,
  enabled = true,
  demo,
  onAgain,
}: {
  slug?: string;
  lang: string;
  enabled?: boolean;
  demo?: DemoItem | null;
  onAgain: (productId: number) => void;
}) {
  const [test] = useState(testRequested);
  const [order, setOrder] = useState<LastOrder | null>(() => {
    if (!slug) return null;
    if (test) return readLastOrder(slug, Date.now(), true);
    return enabled && !lastOrderNoteSeen(slug) ? readLastOrder(slug) : null;
  });
  const [phase, setPhase] = useState<'wait' | 'in' | 'out' | 'gone'>('wait');
  const [demoWaitOver, setDemoWaitOver] = useState(false);
  const text = order ? lastOrderNoteText(order, lang) : null;

  // Test: bu cihazda sipariş yoksa menüdeki ilk ürünle örnek not hazırla.
  useEffect(() => {
    if (!test || order) return;
    if (demo) {
      setOrder({ at: Date.now() - 864e5, items: [demo] });
      return;
    }
    const t = window.setTimeout(() => setDemoWaitOver(true), 3000);
    return () => window.clearTimeout(t);
  }, [test, order, demo]);
  useEffect(() => {
    if (test && !order && demoWaitOver)
      setOrder({ at: Date.now() - 864e5, items: [{ productId: 0, name: lang.startsWith('tr') ? 'Şefin önerisi' : "Chef's pick" }] });
  }, [test, order, demoWaitOver, lang]);

  useEffect(() => {
    if (!order || !text || !slug || phase !== 'wait') return;
    if (test) {
      try {
        sessionStorage.setItem(TEST_DONE_KEY, '1');
      } catch {
        /* depolama kapalı */
      }
    } else markLastOrderNoteSeen(slug);
    // Menü yerleşsin, sonra not gelsin.
    const t = window.setTimeout(() => setPhase('in'), prefersReducedMotion() ? 0 : 900);
    return () => window.clearTimeout(t);
    // Not yalnızca bir kez hazırlanır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);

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
            onClick={() => close(first.productId > 0 ? () => onAgain(first.productId) : undefined)}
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
