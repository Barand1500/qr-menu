import { useNavigate, useParams, Link } from 'react-router-dom';
import { api, getSessionId } from '@/lib/api';
import { useDemoData } from '@/contexts/DemoDataContext';
import { getDemoProductDetail } from '@/lib/demoData';
import { useMenuSlug } from '@/hooks/useMenuSlug';
import { usePublicImageFit } from '@/hooks/useImageFit';
import { usePublicRtl } from '@/hooks/usePublicRtl';
import { menuGroupPath, menuHomePath } from '@/lib/menuPaths';
import SiparisProductPage from '@/components/public/siparis/SiparisProductPage';
import SiparisCartSheet from '@/components/public/siparis/SiparisCartSheet';
import { SiparisCartProvider } from '@/hooks/useSiparisCart';
import MaintenanceGate from '@/components/public/MaintenanceGate';
import { usePresenceEntry } from '@/lib/tablePresence';
import TableSessionCodeGate from '@/components/public/TableSessionCodeGate';
import ServiceCallNotice from '@/components/public/ServiceCallNotice';
import { useEffect, useMemo, useState } from 'react';
import type { ProductOptionGroup } from '@/lib/productOptions';
import '@/components/public/sofra/sofra.css';
import '@/components/public/sofra/sofra-product.css';
import type { SofraConfig } from '@/lib/sofra';

interface ProductDetail {
  id: number;
  name: string;
  description: string;
  ingredients: string;
  allergens: string;
  price: number;
  currency?: { code?: string; symbol?: string } | null;
  imageUrl?: string | null;
  images?: string[];
  prepTimeMinutes?: number | null;
  calories?: number | null;
  isRecommended?: boolean;
  features: string[];
  theme?: string;
  sofra?: SofraConfig;
  menuFeatures?: {
    tableService?: boolean;
    plateView?: boolean;
  };
  optionGroups?: ProductOptionGroup[];
  group: { id: number; name: string };
  restaurant: { name: string; slug: string; logoUrl?: string | null };
}

export default function PublicProductPage() {
  const { slug } = useMenuSlug();
  return (
    <MaintenanceGate slug={slug}>
      <TableSessionCodeGate slug={slug}>
        <PublicProductPageInner />
        <ServiceCallNotice />
      </TableSessionCodeGate>
    </MaintenanceGate>
  );
}

function PublicProductPageInner() {
  const { productId } = useParams();
  const { slug } = useMenuSlug();
  const navigate = useNavigate();
  const { demoEnabled } = useDemoData();
  const [lang] = useState(() => localStorage.getItem('menu_lang') || 'tr');
  const [product, setProduct] = useState<ProductDetail | null>(null);
  usePresenceEntry('product', product?.name || '', Boolean(product));
  usePublicImageFit(
    slug ?? undefined,
    useMemo(
      () =>
        [...(product?.images ?? []), ...(product?.imageUrl ? [product.imageUrl] : [])].map((url) => ({
          url,
          kind: 'products' as const,
        })),
      [product],
    ),
  );
  const [productError, setProductError] = useState(false);
  const [retry, setRetry] = useState(0);
  const sessionId = getSessionId();
  const campaignSlug =
    (typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem('menu_kampanya')
      : null) || '';

  usePublicRtl(lang);

  // A product always opens from its top, whatever the scroll position of the list was.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [productId]);

  useEffect(() => {
    if (!slug || !productId) return;
    let cancelled = false;
    setProductError(false);
    setProduct(null);
    if (demoEnabled) {
      setProduct(getDemoProductDetail(Number(productId), lang));
      return;
    }
    const params = new URLSearchParams({ lang, sessionId });
    if (campaignSlug) params.set('kampanya', campaignSlug);
    api<ProductDetail>(`/api/menu/${slug}/products/${productId}?${params}`)
      .then(res=>{ if (!cancelled) setProduct(res); })
      .catch(()=>{ if (!cancelled) setProductError(true); });
    return ()=>{ cancelled = true; };
  }, [slug, productId, lang, sessionId, demoEnabled, campaignSlug, retry]);

  if (!product) {
    return (
      <div className="sofra min-h-screen flex flex-col gap-5 items-center justify-center p-6">
        {productError ? <><p>Ürün yüklenemedi. Tekrar deneyin.</p><button className="sofra-primary" onClick={()=>setRetry(n=>n+1)}>Tekrar dene</button><Link to={menuHomePath()}>Menüye dön</Link></> : <div className="w-9 h-9 border-2 border-[#c4a494] border-t-transparent rounded-full animate-spin" />}
      </div>
    );
  }

  const galleryImages =
    product.images && product.images.length > 0
      ? product.images
      : product.imageUrl
        ? [product.imageUrl]
        : [];

  const onBack = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('menu-return') || 'null');
      if (saved?.productId === product.id && /^\/menu\/(home|group\/\d+)(\?|$)/.test(saved.url)) {
        sessionStorage.setItem('menu-restore', '1');
        navigate(saved.url);
        return;
      }
    } catch {}
    navigate(menuGroupPath(product.group.id));
  };

  const sofraCart = product.sofra?.cartEnabled !== false;
  const sofraVariants = product.sofra?.variantsEnabled !== false;
    return (
      <SiparisCartProvider slug={slug} enabled={sofraCart}>
        <div className="sofra-public-shell public-product-page" data-theme-menu="sofra">
          <SiparisProductPage
            key={product.id}
            product={{
              ...product,
              restaurant: {
                ...product.restaurant,
                name: product.sofra?.brandName || product.restaurant.name,
              },
              menuFeatures: { ...product.menuFeatures, siparisCart: sofraCart, siparisVariants: sofraVariants },
            }}
            related={[]}
            galleryImages={galleryImages}
            colorMode="day"
            toggleColorMode={() => {}}
            hideColorToggle
            lang={lang}
            slug={slug}
            onBack={onBack}
          />
          <SiparisCartSheet lang={lang} />
        </div>
      </SiparisCartProvider>
    );
}
