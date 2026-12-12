import { useEffect, useState, type CSSProperties } from 'react';
import { Gift, Sparkles } from 'lucide-react';
import { imageUrl } from '@/lib/api';
import {
  fetchStampCards,
  readSeenStamps,
  writeSeenStamps,
  type StampCard,
} from '@/lib/stampCards';
import './stamp-cards.css';

const COPY = {
  tr: {
    title: 'Damga kartların',
    rule: (goal: number, name: string) => `${goal} ${name} alana 1 bedava`,
    ruleGroup: (goal: number, name: string) => `${name}: ${goal} siparişe 1 hediye`,
    left: (n: number, name: string) => (n === 1 ? `Son 1 damga! Sonra 1 ${name} bizden.` : `${n} damga daha, sonra 1 ${name} bizden.`),
    readyTitle: 'Hediyen hazır!',
    readyText: (name: string) => `Garsona kodunu göster, 1 ${name} bizden.`,
    free: 'Bedava',
    stamps: (p: number, g: number) => `${p}/${g} damga`,
    how: 'Giriş yapıp sipariş verdiğinde, sipariş onaylanınca damgan basılır.',
  },
  en: {
    title: 'Your stamp cards',
    rule: (goal: number, name: string) => `Buy ${goal} ${name}, get 1 free`,
    ruleGroup: (goal: number, name: string) => `${name}: a gift every ${goal} orders`,
    left: (n: number, name: string) => (n === 1 ? `1 stamp to go! Then a ${name} is on us.` : `${n} more stamps, then a ${name} is on us.`),
    readyTitle: 'Your gift is ready!',
    readyText: (name: string) => `Show your code to the waiter: 1 ${name} on us.`,
    free: 'Free',
    stamps: (p: number, g: number) => `${p}/${g} stamps`,
    how: 'Signed in orders earn a stamp once the order is approved.',
  },
};

/** Her damga biraz farklı açıyla basılmış gibi dursun (kart ve sıra için sabit). */
function tilt(id: string, i: number) {
  let h = 0;
  for (const ch of id + i) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return (Math.abs(h) % 25) - 12;
}

/** Avantajlar sekmesi: giriş yapmış müşterinin bu restorandaki damga kartları. */
export default function StampCards({ restaurantId, lang = 'tr' }: { restaurantId?: number | null; lang?: string }) {
  const t = lang.startsWith('tr') ? COPY.tr : COPY.en;
  const [cards, setCards] = useState<StampCard[] | null>(null);
  // Son açılıştan bu yana yeni gelen damgalar: kart başına ilk yeni slot sırası
  const [fresh, setFresh] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!restaurantId) return;
    let alive = true;
    void fetchStampCards(restaurantId).then((list) => {
      if (!alive) return;
      const next: Record<string, number> = {};
      for (const card of list) {
        const seen = readSeenStamps(restaurantId, card.id);
        if (seen != null && card.total > seen && card.ready === 0) {
          next[card.id] = Math.max(0, card.progress - (card.total - seen));
        }
        writeSeenStamps(restaurantId, card.id, card.total);
      }
      setFresh(next);
      setCards(list);
    });
    return () => {
      alive = false;
    };
  }, [restaurantId]);

  if (!cards?.length) return null;
  return (
    <div className="stc">
      <p className="ca-legend">{t.title}</p>
      {cards.map((card) => {
        const name = card.targetName;
        // Grup kartında "1 Sıcak İçecekler bizden" olmasın: hediye denir.
        const gift = card.targetKind === 'product' ? name : lang.startsWith('tr') ? 'hediye' : 'treat';
        const done = card.ready > 0;
        const filled = done ? card.goal : card.progress;
        const firstNew = fresh[card.id];
        return (
          <article key={card.id} className={`stc-card${done ? ' is-ready' : ''}`}>
            <header className="stc-card__head">
              <span className="stc-card__thumb" aria-hidden="true">
                {card.imageUrl ? (
                  <img src={imageUrl(card.imageUrl)} alt="" />
                ) : (
                  <b>{name.trim().charAt(0).toLocaleUpperCase('tr')}</b>
                )}
              </span>
              <div className="stc-card__titles">
                <strong>{name}</strong>
                <small>
                  {card.targetKind === 'product' ? t.rule(card.goal, name) : t.ruleGroup(card.goal, name)}
                </small>
              </div>
              <span className="stc-card__count">{t.stamps(Math.min(filled, card.goal), card.goal)}</span>
            </header>

            <ol
              className="stc-card__grid"
              style={{ '--cols': card.goal <= 6 ? card.goal : card.goal <= 10 ? Math.ceil(card.goal / 2) : 5 } as CSSProperties}
              aria-label={t.stamps(Math.min(filled, card.goal), card.goal)}
            >
              {Array.from({ length: card.goal }, (_, i) => {
                const last = i === card.goal - 1;
                const on = i < filled;
                const isNew = firstNew != null && on && i >= firstNew;
                return (
                  <li
                    key={i}
                    className={`stc-slot${on ? ' is-on' : ''}${last ? ' is-gift' : ''}${isNew ? ' is-new' : ''}`}
                    style={{ '--tilt': `${tilt(card.id, i)}deg`, '--delay': `${isNew ? (i - firstNew!) * 180 + 350 : 0}ms` } as CSSProperties}
                  >
                    {last && !on ? (
                      <>
                        <Gift size={18} aria-hidden="true" />
                        <span>{t.free}</span>
                      </>
                    ) : on ? (
                      <span className="stc-ink" aria-hidden="true">
                        {last ? <Gift size={18} /> : <b>{name.trim().charAt(0).toLocaleUpperCase('tr')}</b>}
                      </span>
                    ) : (
                      <i aria-hidden="true">{i + 1}</i>
                    )}
                  </li>
                );
              })}
            </ol>

            {done ? (
              <p className="stc-card__ready" role="status">
                <Sparkles size={16} aria-hidden="true" />
                <span>
                  <strong>
                    {t.readyTitle}
                    {card.ready > 1 ? ` ×${card.ready}` : ''}
                  </strong>{' '}
                  {t.readyText(gift)}
                </span>
              </p>
            ) : (
              <p className="stc-card__left">{t.left(card.goal - card.progress, gift)}</p>
            )}
          </article>
        );
      })}
      <p className="stc-how">{t.how}</p>
    </div>
  );
}
