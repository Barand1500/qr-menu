import { Link } from 'react-router-dom';
import { formatMoney, imageUrl } from '@/lib/api';
import { menuProductPath } from '@/lib/menuPaths';
import MenuMediaPlaceholder from '@/components/public/MenuMediaPlaceholder';

export type LuxuryListProduct = {
  id: number;
  name: string;
  description?: string;
  price: number;
  currency?: { code?: string; symbol?: string } | null;
  imageUrl?: string | null;
  soldOut?: boolean;
};

function ProductRows({ products }: { products: LuxuryListProduct[] }) {
  return (
    <>
      {products.map((p) => (
        <Link
          key={p.id}
          to={menuProductPath(p.id)}
          className="luxury-product-row"
          data-sold-out={p.soldOut ? 'true' : undefined}
        >
          <div className="luxury-product-row__media">
            {p.imageUrl ? (
              <img src={imageUrl(p.imageUrl)} alt="" />
            ) : (
              <MenuMediaPlaceholder kind="product" size="lg" label={p.name} />
            )}
          </div>
          <div className="luxury-product-row__body">
            <h3>
              {p.name}
              {p.soldOut ? (
                <span className="menu-soldout-tag ml-2">Bugün bitti</span>
              ) : null}
            </h3>
            {p.description ? <p>{p.description}</p> : null}
            <span className="luxury-product-row__price">
              {formatMoney(p.price, p.currency)}
            </span>
          </div>
        </Link>
      ))}
    </>
  );
}

export default function LuxuryProductList({
  products,
  groupName,
}: {
  products: LuxuryListProduct[];
  groupName: string;
}) {

  return (
    <div className="luxury-product-list">
      <header className="luxury-product-list__head">
        <p className="luxury-eyebrow">Menü</p>
        <h1>{groupName}</h1>
        <span className="luxury-rule" aria-hidden />
      </header>

      <ProductRows products={products} />
    </div>
  );
}
