import { useEffect, useId, useRef, useState } from 'react';
import { Layers3, LockKeyhole, Trash2, Sparkles } from 'lucide-react';
import ProductImageCell from '@/components/admin/ProductImageCell';
import { formatMoney } from '@/lib/api';
import type { Product } from './types';
import AnimatedPrice, { type PriceTransition } from './AnimatedPrice';
import VisibilityToggle from '@/components/admin/VisibilityToggle';

export default function ProductRow({
  product: p,
  busy,
  imageBusy,
  onEdit,
  onQuickEdit,
  onToggle,
  onVariants,
  onDelete,
  onUpload,
  onImageOrder,
  onImageRemove,
  onImageReplace,
  priceTransition,
}: {
  product: Product;
  busy: boolean;
  imageBusy: boolean;
  onEdit: (p: Product) => void;
  onQuickEdit: (p: Product, value: string) => Promise<boolean>;
  onToggle: (p: Product) => void;
  onVariants: (p: Product) => void;
  onDelete: (p: Product) => void;
  onUpload: (files: File[]) => Promise<void>;
  onImageOrder: (urls: string[]) => Promise<boolean>;
  onImageRemove: (url: string) => Promise<boolean>;
  onImageReplace: (url: string, file: File) => Promise<boolean>;
  priceTransition?: PriceTransition;
}) {
  const editDisabled = busy || Boolean(p.sefimLocked);
  const [editingPrice, setEditingPrice] = useState(false),
    [value, setValue] = useState('');
  const input = useRef<HTMLInputElement>(null),
    lock = useRef(false);
  const hint = useId();
  useEffect(() => {
    if (editingPrice) {
      input.current?.focus();
      input.current?.select();
    }
  }, [editingPrice]);
  function startPrice() {
    if (editDisabled) return;
    setEditingPrice(true);
    setValue(String(p.price).replace('.', ','));
  }
  async function commit() {
    if (!editingPrice || lock.current || editDisabled) return;
    lock.current = true;
    try {
      if (await onQuickEdit(p, value)) setEditingPrice(false);
    } finally {
      lock.current = false;
    }
  }
  const edit = (
    <form
      className="ap-inline"
      onSubmit={(e) => {
        e.preventDefault();
        void commit();
      }}
    >
      <input
        ref={input}
        value={value}
        aria-label={`${p.name} fiyatı`}
        aria-describedby={hint}
        inputMode="decimal"
        enterKeyHint="done"
        maxLength={16}
        disabled={editDisabled}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && !busy) {
            e.preventDefault();
            e.stopPropagation();
            setEditingPrice(false);
          }
        }}
      />
      <small id={hint}>{busy ? 'Kaydediliyor…' : 'Enter ile kaydet'}</small>
    </form>
  );
  return (
    <article
      className={`ap-product${!p.isActive ? ' is-hidden' : ''}`}
      data-product-row={p.id}
      onDoubleClick={(e) => {
        if (busy || (e.target as Element).closest('button,input,form,a')) return;
        onEdit(p);
      }}
    >
      <div className="ap-product__photo">
        <ProductImageCell
          name={p.name}
          cover={p.imageUrl}
          images={p.images}
          busy={imageBusy}
          disabled={busy}
          onUpload={onUpload}
          onOrder={onImageOrder}
          onRemove={onImageRemove}
          onReplace={onImageReplace}
        />
      </div>
      <div className="ap-product__identity">
        <p className="ap-product__group">{p.groupName}</p>
        <div className="ap-product__title">
          <button
            type="button"
            className="ap-product__name"
            disabled={busy}
            aria-haspopup="dialog"
            title="Ürün ayrıntıları"
            onClick={() => onEdit(p)}
          >
            {p.name}
          </button>
        </div>
        <div className="ap-product__notes">
          {p.sefimLocked && (
            <span title="Grup, ad, fiyat ve varyant Şefim’den yönetilir">
              <LockKeyhole size={12} aria-hidden="true" />
              Şefim
            </span>
          )}
          {!p.isValid && <span className="is-warning">Kontrol gerekli</span>}
          {p.isRecommended && (
            <span>
              <Sparkles size={12} />
              Önerilen
            </span>
          )}
        </div>
      </div>
      <div className="ap-product__price">
        {editingPrice ? (
          edit
        ) : (
          <button
            className={p.sefimLocked ? 'ap-price-readonly' : undefined}
            disabled={editDisabled}
            aria-label={`${p.name} fiyatını düzenle`}
            onClick={startPrice}
          >
            <strong>
              <AnimatedPrice
                value={p.price}
                currency={p.currency}
                transition={priceTransition}
              />
            </strong>
            {p.optionGroups?.length ? <small>başlangıç fiyatı</small> : null}
          </button>
        )}
        {p.previousPrice != null && (
          <small className="ap-previous">
            Önceki {formatMoney(p.previousPrice, p.currency)}
          </small>
        )}
      </div>
      <div className="ap-product__availability">
        <div className="ap-product__controls">
          <VisibilityToggle
            checked={p.isActive}
            label={`${p.name} menüde görünür`}
            disabled={busy}
            onToggle={() => onToggle(p)}
          />
        </div>
      </div>
      <div className="ap-product__actions">
        <button type="button" className={`ap-variants${p.optionGroups?.length ? ' has-options' : ''}`} disabled={busy} aria-haspopup="dialog" aria-label={`${p.name} seçenekleri`} title="Seçenekler" onClick={() => onVariants(p)}>
          <Layers3 size={17} aria-hidden />
        </button>
        {!p.sefimLocked && (
          <button
            type="button"
            className="ag-icon ag-delete-trigger"
            disabled={busy}
            aria-label={`${p.name} ürününü sil`}
            title="Ürünü sil"
            aria-haspopup="dialog"
            onClick={() => onDelete(p)}
          >
            <Trash2 size={18} aria-hidden />
          </button>
        )}
      </div>
    </article>
  );
}
