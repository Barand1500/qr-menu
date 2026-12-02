import { useEffect, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { api, imageUrl, formatMoney } from '@/lib/api';
import { useMenuSlug } from '@/hooks/useMenuSlug';
import MenuMediaPlaceholder from '@/components/public/MenuMediaPlaceholder';
import SiparisProductCard, {
  type SiparisProductCardItem,
} from '@/components/public/siparis/SiparisProductCard';
import SiparisBannerCarousel from '@/components/public/siparis/SiparisBannerCarousel';
import type { PopularProduct } from '@/components/public/PopularSearchProducts';
import { useSiparisCart } from '@/hooks/useSiparisCart';

type ShowcaseItem = {
  id: number;
  imageUrl?: string | null;
  title1: string;
  title2: string;
};

type MenuGroup = {
  id: number;
  name: string;
  imageUrl?: string | null;
  productCount?: number;
};

type MenuData = {
  restaurant: { name: string };
  groups: MenuGroup[];
  campaign?: { name: string } | null;
};

type GroupProduct = {
  id: number;
  name: string;
  description?: string;
  price: number;
  currency?: { code?: string; symbol?: string } | null;
  imageUrl?: string | null;
  calories?: number | null;
  soldOut?: boolean;
};

export default function SiparisHome({
  menu,
  displayShowcase,
  popularProducts,
  allergyBanner,
  lang,
  campaignSlug,
}: {
  menu: MenuData;
  displayShowcase?: ShowcaseItem[] | null;
  popularProducts: PopularProduct[];
  allergyBanner?: ReactNode;
  lang: string;
  campaignSlug?: string;
}) {
  const { slug } = useMenuSlug();
  const { items, totalPrice, count, setSheetOpen, enabled: cartOn } = useSiparisCart();
  const [activeGroupId, setActiveGroupId] = useState<number | null>(null);
  const [groupProducts, setGroupProducts] = useState<GroupProduct[] | null>(null);
  const [loadingGroup, setLoadingGroup] = useState(false);

  const banners = displayShowcase?.length ? displayShowcase : [];
  const en = (lang || 'tr').split('-')[0] === 'en';

  const activeGroup =
    activeGroupId == null ? null : menu.groups.find((g) => g.id === activeGroupId) || null;

  useEffect(() => {
    if (activeGroupId == null || !slug) {
      setGroupProducts(null);
      setLoadingGroup(false);
      return;
    }
    let cancelled = false;
    setLoadingGroup(true);
    const params = new URLSearchParams({ lang });
    if (campaignSlug) params.set('kampanya', campaignSlug);
    api<{ products: GroupProduct[] }>(
      `/api/menu/${slug}/groups/${activeGroupId}/products?${params}`
    )
      .then((data) => {
        if (!cancelled) setGroupProducts(data.products);
      })
      .catch(() => {
        if (!cancelled) setGroupProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingGroup(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeGroupId, slug, lang, campaignSlug]);

  function selectRoot(id: number | null) {
    setActiveGroupId(id);
    setGroupProducts(null);
  }

  const listItems: SiparisProductCardItem[] =
    activeGroupId == null
      ? popularProducts.map((p) => ({
          productId: p.id,
          name: p.name,
          price: p.price,
          currency: p.currency,
          imageUrl: p.imageUrl,
          calories: p.calories ?? null,
          soldOut: Boolean(p.soldOut),
        }))
      : (groupProducts || []).map((p) => ({
          productId: p.id,
          name: p.name,
          price: p.price,
          currency: p.currency,
          imageUrl: p.imageUrl,
          calories: p.calories ?? null,
          description: p.description,
          soldOut: Boolean(p.soldOut),
        }));

  const sectionTitle =
    activeGroupId == null
      ? en
        ? 'Recommended'
        : 'Önerilen ürünler'
      : activeGroup?.name || '';

  return (
    <div className="siparis-home">
      <div className="siparis-home__main">
        {allergyBanner}

        {banners.length > 0 ? (
          <SiparisBannerCarousel
            banners={banners}
            campaignName={menu.campaign?.name}
          />
        ) : null}

        <nav className="siparis-cats" aria-label={en ? 'Categories' : 'Kategoriler'}>
          <button
            type="button"
            className={`siparis-cats__item${activeGroupId == null ? ' is-active' : ''}`}
            onClick={() => selectRoot(null)}
          >
            <span className="siparis-cats__icon siparis-cats__icon--star" aria-hidden>
              ★
            </span>
            <span className="siparis-cats__label">{en ? 'Picks' : 'Önerilen'}</span>
          </button>
          {menu.groups.map((g) => (
            <button
              key={g.id}
              type="button"
              className={`siparis-cats__item${activeGroupId === g.id ? ' is-active' : ''}`}
              onClick={() => selectRoot(g.id)}
            >
              <span className="siparis-cats__icon">
                {g.imageUrl ? (
                  <img src={imageUrl(g.imageUrl)} alt="" />
                ) : (
                  <MenuMediaPlaceholder kind="group" size="sm" label={g.name} />
                )}
              </span>
              <span className="siparis-cats__label">{g.name}</span>
            </button>
          ))}
        </nav>

        <section className="siparis-section">
          <header className="siparis-section__head">
            <h3>{sectionTitle}</h3>
            {cartOn && activeGroupId == null && popularProducts.length > 0 ? (
              <span className="siparis-section__hint">
                {en ? 'Tap + to add' : '+ ile sepete ekle'}
              </span>
            ) : null}
          </header>

          {loadingGroup ? (
            <div className="siparis-section__loading" aria-hidden>
              <span className="siparis-spinner" />
            </div>
          ) : listItems.length === 0 ? (
            <p className="siparis-section__empty">
              {en ? 'No products here yet.' : 'Bu kategoride ürün yok.'}
            </p>
          ) : (
            <div className="siparis-grid">
              {listItems.map((p) => (
                <SiparisProductCard key={p.productId} product={p} />
              ))}
            </div>
          )}
        </section>
      </div>

      {cartOn ? (
        <aside className="siparis-rail" aria-label={en ? 'Order summary' : 'Sipariş özeti'}>
          <div className="siparis-rail__card">
            <h3>{en ? 'Your order' : 'Siparişin'}</h3>
            {items.length === 0 ? (
              <p className="siparis-rail__empty">
                {en ? 'Add items with +' : '+ ile ürün ekle'}
              </p>
            ) : (
              <ul className="siparis-rail__list">
                {items.map((i) => (
                  <li key={i.productId}>
                    <span>
                      {i.qty}× {i.name}
                    </span>
                    <strong>{formatMoney(i.price * i.qty, i.currency)}</strong>
                  </li>
                ))}
              </ul>
            )}
            <div className="siparis-rail__total">
              <span>{en ? 'Total' : 'Toplam'}</span>
              <strong>{formatMoney(totalPrice, items[0]?.currency)}</strong>
            </div>
            <button
              type="button"
              className="siparis-rail__open"
              onClick={() => setSheetOpen(true)}
            >
              {en ? 'Open cart' : 'Sepeti aç'}
              {count > 0 ? ` (${count})` : ''}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </aside>
      ) : null}
    </div>
  );
}
