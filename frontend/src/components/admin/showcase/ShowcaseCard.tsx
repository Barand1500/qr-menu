import { useEffect, useState } from 'react';
import {
  Pencil,
  GripVertical,
  ImageOff,
  Trash2,
} from 'lucide-react';
import { imageUrl } from '@/lib/api';
import { mediaReady, type ShowcaseItem } from './types';
import VisibilityToggle from '@/components/admin/VisibilityToggle';
export function ShowcaseImage({
  src,
  alt = '',
}: {
  src?: string | null;
  alt?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return src && !failed ? (
    <img
      src={src.startsWith('blob:') ? src : imageUrl(src)}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  ) : (
    <span className="sc-image-empty">
      <ImageOff size={30} aria-hidden="true" />
      <span>Görsel yok</span>
    </span>
  );
}
export default function ShowcaseCard({
  item,
  index,
  busy,
  dragging,
  dropTarget,
  onEdit,
  onToggle,
  onDelete,
  onDrag,
  onDrop,
  onMove,
}: {
  item: ShowcaseItem;
  index: number;
  busy: boolean;
  dragging: boolean;
  dropTarget: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
  onDrag: (id: number | null) => void;
  onDrop: (id: number, commit: boolean) => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const title = item.translations?.find((t) => t.languageCode === 'tr');
  return (
    <article
      data-showcase-id={item.id}
      className={`sc-card ${item.isActive ? '' : 'is-hidden'} ${dragging ? 'is-dragging' : ''} ${dropTarget ? 'is-drop-target' : ''}`}
      onDragOver={(event) => {
        if (!busy) {
          event.preventDefault();
          onDrop(item.id, false);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDrop(item.id, true);
      }}
      onDoubleClick={(event) => {
        if (!busy && !(event.target as Element).closest('button,input,a')) onEdit();
      }}
    >
      <div className="sc-card__stage">
        <button
          type="button"
          className="sc-card__visual"
          aria-label={`${item.name} düzenle`}
          onClick={onEdit}
          disabled={busy}
        >
          <ShowcaseImage src={item.imageUrl} />
          {item.displayType === 'banner' &&
            (title?.title1 || title?.title2) && (
              <span className="sc-card__caption">
                <strong>{title.title1}</strong>
                <span>{title.title2}</span>
              </span>
            )}
        </button>
        <span className="sc-card__number" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
        <button
          type="button"
          className="sc-card__grip"
          draggable={!busy}
          disabled={busy}
          aria-label={`${item.name} sırasını değiştir`}
          title="Sürükle veya ok tuşlarıyla taşı"
          onDragStart={(event) => {
            event.dataTransfer.setData('text/plain', String(item.id));
            event.dataTransfer.effectAllowed = 'move';
            onDrag(item.id);
          }}
          onDragEnd={() => onDrag(null)}
          onKeyDown={(event) => {
            if (
              ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(
                event.key,
              )
            ) {
              event.preventDefault();
              onMove(['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 1);
            }
          }}
        >
          <GripVertical size={18} />
        </button>
        <button
          type="button"
          className="sc-card__delete"
          aria-label={`${item.name} görselini sil`}
          disabled={busy}
          title="Görseli sil"
          aria-haspopup="dialog"
          onClick={onDelete}
        >
          <Trash2 size={17} aria-hidden />
        </button>
        {item.displayType === 'story' && (
          <span className="sc-card__duration">
            {item.durationSeconds ?? 5} sn
          </span>
        )}
      </div>
      <div className="sc-card__body">
        <button
          type="button"
          className="sc-card__name"
          onClick={onEdit}
          disabled={busy}
        >
          {item.name}
        </button>
        <p>
          {item.productName ||
            (item.displayType === 'banner'
              ? 'Bağlantı yok'
              : 'Ürün seçilmemiş')}
        </p>
        <div className="sc-card__tools">
          {mediaReady(item) ? (
            <VisibilityToggle
              checked={item.isActive}
              label={`${item.name} menüde göster`}
              disabled={busy}
              onToggle={onToggle}
            />
          ) : (
            <button
              type="button"
              className="sc-status"
              aria-label={`${item.name} eksik bilgilerini tamamla`}
              onClick={onEdit}
              disabled={busy}
            >
              Tamamla
            </button>
          )}
          <button
            type="button"
            className="sc-card__edit-btn"
            aria-label={`${item.name} düzenle`}
            disabled={busy}
            onClick={onEdit}
          >
            <Pencil size={14} aria-hidden />
            Düzenle
          </button>
        </div>
      </div>
    </article>
  );
}
