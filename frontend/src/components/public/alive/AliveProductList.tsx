import { useRef } from 'react';
import { Link } from 'react-router-dom';
import AliveProductCard, {
  type AliveProductCardItem,
} from '@/components/public/alive/AliveProductCard';
import { menuGroupPath } from '@/lib/menuPaths';
import { gsap, prefersReducedMotion, useGSAP } from '@/lib/gsapSetup';

export type AliveNavGroup = {
  id: number;
  name: string;
};

export default function AliveProductList({
  products,
  groupName: _groupName,
  groupId,
  navGroups,
}: {
  products: AliveProductCardItem[];
  groupName: string;
  groupId: number;
  navGroups: AliveNavGroup[];
}) {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.from('.alive-card, .alive-list__subhead', {
        opacity: 0,
        y: 14,
        duration: 0.4,
        stagger: 0.04,
        ease: 'power2.out',
        clearProps: 'transform',
      });
    },
    { scope: rootRef, dependencies: [groupId, products.length] }
  );

  return (
    <section className="alive-browse" ref={rootRef}>
      <aside className="alive-vrail" aria-label="Kategoriler">
        <div className="alive-vrail__stack">
          {navGroups.map((g) => {
            const active = g.id === groupId;
            return (
              <Link
                key={g.id}
                to={menuGroupPath(g.id)}
                className={`alive-vrail__item${active ? ' is-active' : ''}`}
              >
                <span className="alive-vrail__label">{g.name}</span>
                {active ? <span className="alive-vrail__dot" aria-hidden /> : null}
              </Link>
            );
          })}
        </div>
      </aside>

      <div className="alive-browse__main">
        <div className="alive-browse__list">
          {products.map((p) => <AliveProductCard key={p.id} product={p} />)}
        </div>
      </div>
    </section>
  );
}
