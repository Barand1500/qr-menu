import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import DeleteIconButton from '@/components/admin/DeleteIconButton';
import { Layers, Lock, LockKeyhole, Star, Trash2 } from 'lucide-react';
import ProductImageCell from '@/components/admin/ProductImageCell';
import { formatMoney } from '@/lib/api';
import type { Product } from './types';
import AnimatedPrice, { type PriceTransition } from './AnimatedPrice';
import VisibilityToggle from '@/components/admin/VisibilityToggle';
import { useSwipeReveal } from '@/components/admin/useSwipeReveal';
import '@/components/admin/swipe-actions.css';

export default function ProductRow({
  product: p,
  busy,
  imageBusy,
  onEdit,
  onQuickEdit,
  onToggle,
  onRecommend,
  onVariants,
  onDelete,
  onUpload,
  onImageOrder,
  onImageRemove,
  onImageReplace,
  priceTransition,
  mobile = false,
  peek = false,
}: {
  product: Product;
  busy: boolean;
  imageBusy: boolean;
  onEdit: (p: Product) => void;
  onQuickEdit: (p: Product, value: string) => Promise<boolean>;
  onToggle: (p: Product) => void;
  onRecommend: (p: Product) => void;
  onVariants: (p: Product) => void;
  onDelete: (p: Product) => void;
  onUpload: (files: File[]) => Promise<void>;
  onImageOrder: (urls: string[]) => Promise<boolean>;
  onImageRemove: (url: string) => Promise<boolean>;
  onImageReplace: (url: string, file: File) => Promise<boolean>;
  priceTransition?: PriceTransition;
  /** Mobil: sola kaydır = Öner + Seçenekler, sağa kaydır = Sil */
  mobile?: boolean;
  /** İlk ziyarette kaydırılabildiğini gösteren kısa ipucu */
  peek?: boolean;
}) {
  const editDisabled = busy || Boolean(p.sefimLocked);
  const [editingPrice, setEditingPrice] = useState(false),
    [value, setValue] = useState('');
  const input = useRef<HTMLInputElement>(null),
    lock = useRef(false);
  const hint = useId();
  const swipe = useSwipeReveal({
    enabled: mobile && !busy && !editingPrice,
    widthEnd: 168,
    allowStart: !p.sefimLocked,
    onFullStart: () => onDelete(p),
  });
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
      ref={swipe.ref}
      className={`ap-product${!p.isActive ? ' is-hidden' : ''}${!p.isValid ? ' is-check' : ''}${peek ? ' is-swipe-peek' : ''}`}
      data-product-row={p.id}
      data-swipe={swipe.side || undefined}
      data-stage={swipe.side ? swipe.stage : undefined}
      onDoubleClick={(e) => {
        if (busy || mobile || (e.target as Element).closest('button,input,form,a')) return;
        onEdit(p);
      }}
    >
      {mobile && (
        <div className="swipe-tray">
          <div className={`swipe-side swipe-side--start${p.sefimLocked ? ' is-locked' : ''}`}>
            <button
              type="button"
              className="swipe-act"
              disabled={busy || p.sefimLocked}
              aria-label={p.sefimLocked ? `${p.name}: Şefim'den geliyor, buradan silinemez` : `${p.name} ürününü sil`}
              onFocus={() => !p.sefimLocked && swipe.openSide('start')}
              onClick={() => {
                swipe.close();
                onDelete(p);
              }}
            >
              <span className="swipe-icon">{p.sefimLocked ? <Lock size={20} /> : <Trash2 size={21} />}</span>
              <span className="swipe-label">{p.sefimLocked ? 'Şefim’de' : 'Sil'}</span>
            </button>
          </div>
          <div className="swipe-side swipe-side--end swipe-side--gold" style={{ '--swipe-act': '84px' } as CSSProperties}>
            <button
              type="button"
              className="swipe-act swipe-act--gold"
              aria-pressed={Boolean(p.isRecommended)}
              aria-label={`${p.name} önerilen ürün`}
              disabled={busy}
              onFocus={() => swipe.openSide('end')}
              onClick={() => {
                onRecommend(p);
                // yıldızın dolduğu görülsün, sonra kapan
                window.setTimeout(swipe.close, 520);
              }}
            >
              <span className="swipe-icon"><Star size={21} /></span>
              <span className="swipe-label">{p.isRecommended ? 'Önerilen' : 'Öner'}</span>
            </button>
            <button
              type="button"
              className="swipe-act swipe-act--accent"
              aria-haspopup="dialog"
              aria-label={`${p.name} seçenekleri`}
              disabled={busy}
              onFocus={() => swipe.openSide('end')}
              onClick={() => {
                swipe.close();
                onVariants(p);
              }}
            >
              <span className="swipe-icon"><Layers size={20} /></span>
              <span className="swipe-label">Seçenekler</span>
            </button>
          </div>
        </div>
      )}
      <div
        className={`ap-product__front swipe-front${swipe.dragging ? ' is-swiping' : ''}`}
        style={mobile && swipe.offset ? { transform: `translate3d(${swipe.offset}px,0,0)` } : undefined}
        {...(mobile ? swipe.bind : {})}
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
            <span title="Grup, ad, fiyat ve seçenekler Şefim’den yönetilir">
              <LockKeyhole size={12} aria-hidden="true" />
              Şefim
            </span>
          )}
          {!p.isValid && <span className="is-warning">Kontrol gerekli</span>}
          {mobile && p.isRecommended && (
            <span className="ap-rec-badge">
              <Star size={11} aria-hidden="true" />
              Önerilen
            </span>
          )}
          {!mobile && (
            <button type="button" className="ap-variants" disabled={busy} aria-haspopup="dialog"
              aria-label={`${p.name} seçenekleri`} onClick={() => onVariants(p)}>
              Seçenekler
            </button>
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
          {!mobile && (
          <button
            type="button"
            className={`ap-star${p.isRecommended ? ' is-on' : ''}`}
            aria-pressed={Boolean(p.isRecommended)}
            aria-label={`${p.name} önerilen ürün`}
            title={p.isRecommended ? 'Önerilenlerden çıkar' : 'Önerilen yap'}
            disabled={busy}
            onClick={() => onRecommend(p)}
          >
            <Star size={20} aria-hidden="true" />
          </button>
          )}
          <VisibilityToggle
            checked={p.isActive}
            label={`${p.name} menüde görünür`}
            disabled={busy}
            knobIcon={mobile}
            showBothLabels={!mobile}
            onToggle={() => onToggle(p)}
          />
          {!mobile && (
            <DeleteIconButton
              label={`${p.name} ürününü sil`}
              locked={p.sefimLocked}
              disabled={busy}
              onClick={() => onDelete(p)}
            />
          )}
        </div>
      </div>
      </div>
    </article>
  );
}
