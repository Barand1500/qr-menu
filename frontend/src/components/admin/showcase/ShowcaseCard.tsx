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
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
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
  onEdit,
  onToggle,
  onDelete,
  onMove,
}: {
  item: ShowcaseItem;
  index: number;
  busy: boolean;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
  /** Klavye: tutamaktayken ok tuşlarıyla bir sıra taşı */
  onMove: (direction: -1 | 1) => void;
}) {
  const title = item.translations?.find((t) => t.languageCode === 'tr');
  // Fare ve dokunmatikte aynı: numaralı tutamaktan tutup sürükle
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id, disabled: busy });
  return (
    <article
      ref={setNodeRef}
      data-showcase-id={item.id}
      className={`sc-card${item.isActive ? '' : ' is-hidden'}${isDragging ? ' is-dragging' : ''}`}
      style={{
        transform: [CSS.Translate.toString(transform), isDragging ? 'scale(1.035) rotate(-1.2deg)' : '']
          .filter(Boolean)
          .join(' ') || undefined,
        transition,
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
          <span className="sc-card__edit" aria-hidden="true">
            <Pencil size={14} /> Düzenle
          </span>
        </button>
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="sc-card__handle"
          disabled={busy}
          aria-label={`${index + 1}. sıradaki ${item.name}: sırasını değiştir`}
          title="Sürükleyerek sırala (klavyede ok tuşları)"
          {...attributes}
          {...listeners}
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
          <GripVertical size={14} aria-hidden="true" />
          <span>{String(index + 1).padStart(2, '0')}</span>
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
          <Trash2 size={15} strokeWidth={2.2} aria-hidden />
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
        </div>
      </div>
    </article>
  );
}
