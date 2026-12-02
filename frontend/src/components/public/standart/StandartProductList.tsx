import { useEffect } from 'react';
import StandartChatRow, {
  type StandartChatProduct,
} from '@/components/public/standart/StandartChatRow';
import StandartOptionsModal from '@/components/public/standart/StandartOptionsModal';
import { useSiparisCart } from '@/hooks/useSiparisCart';
import { useStandartSwipeAdd, useStandartSwipeHint } from '@/hooks/useStandartSwipe';

export type StandartListProduct = {
  id: number;
  name: string;
  description?: string;
  price: number;
  currency?: { code?: string; symbol?: string } | null;
  imageUrl?: string | null;
  calories?: number | null;
  soldOut?: boolean;
  hasOptions?: boolean;
};

export default function StandartProductList({
  products,
  groupName,
  lang = 'tr',
  campaignSlug,
}: {
  products: StandartListProduct[];
  groupName?: string;
  lang?: string;
  campaignSlug?: string;
}) {
  const { enabled: cartOn } = useSiparisCart();
  const { onSwipeAdd, modalOpen, modalLoading, modalProduct, closeModal } = useStandartSwipeAdd(
    lang,
    campaignSlug
  );
  const listKey = `list-${groupName || 'g'}-all`;
  const { hintId, maybeHint } = useStandartSwipeHint(listKey);

  const flat: StandartChatProduct[] = products.map((p) => ({
    productId: p.id,
    name: p.name,
    description: p.description,
    price: p.price,
    currency: p.currency,
    imageUrl: p.imageUrl,
    calories: p.calories ?? null,
    soldOut: Boolean(p.soldOut),
    hasOptions: Boolean(p.hasOptions),
  }));

  useEffect(() => {
    maybeHint(flat[0]?.productId ?? null);
  }, [listKey, flat[0]?.productId, maybeHint]);

  return (
    <section className="std-list" aria-label={groupName || 'Ürünler'}>
      <ul className="std-chat__list">
        {flat.map((p) => (
          <li key={p.productId}>
            <StandartChatRow
              product={p}
              swipeEnabled={cartOn}
              showSwipeHint={hintId === p.productId}
              onSwipeAdd={onSwipeAdd}
            />
          </li>
        ))}
      </ul>

      <StandartOptionsModal
        open={modalOpen}
        product={modalProduct}
        loading={modalLoading}
        onClose={closeModal}
      />
    </section>
  );
}
