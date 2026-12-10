import { useEffect, useRef, useState } from 'react';
import {
  GripVertical,
  ImagePlus,
} from 'lucide-react';
import DeleteIconButton from '@/components/admin/DeleteIconButton';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { imageUrl } from '@/lib/api';
import MenuMediaPlaceholder from '@/components/public/MenuMediaPlaceholder';
import type { AdminGroup } from './types';
import VisibilityToggle from '@/components/admin/VisibilityToggle';
import ClocheAddIcon from './ClocheAddIcon';

export default function GroupListRow({
  group,
  onEdit,
  onDelete,
  onToggle,
  onProducts,
  onImage,
  busy,
  sortable,
}: {
  group: AdminGroup;
  onEdit: (group: AdminGroup) => void;
  onDelete: (group: AdminGroup) => void;
  onToggle: (group: AdminGroup) => void;
  onProducts: (group: AdminGroup) => void;
  onImage: (group: AdminGroup, file: File) => void;
  busy: boolean;
  sortable: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id: group.id, disabled: !sortable || busy });
  useEffect(() => setBroken(false), [group.imageUrl]);
  return (
    <div
      ref={setNodeRef}
      className={`ag-row${!group.isActive ? ' is-hidden' : ''}${isDragging ? ' is-dragging' : ''}${isOver && !isDragging ? ' is-over' : ''}`}
      data-group-id={group.id}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onDoubleClick={(event) => {
        if (!busy && !(event.target as Element).closest('button,input,a')) onEdit(group);
      }}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="ag-drag"
        aria-label={`${group.name} grubunu sırala`}
        disabled={!sortable || busy}
        title={
          sortable
            ? 'Sürükleyerek sırala; klavyede boşluk ve ok tuşları'
            : 'Sıralamak için filtreleri temizleyin'
        }
        {...attributes}
        {...listeners}
      >
        <GripVertical size={18} />
      </button>
      <button
        type="button"
        className="ag-photo"
        disabled={busy}
        aria-label={`${group.name} görselini değiştir`}
        onClick={() => file.current?.click()}
      >
        {group.imageUrl && !broken ? (
          <img
            src={imageUrl(group.imageUrl)}
            alt=""
            onError={() => setBroken(true)}
          />
        ) : (
          <MenuMediaPlaceholder kind="group" size="sm" label={group.name} />
        )}
        <span className="ag-photo__edit">
          <ImagePlus size={16} />
        </span>
      </button>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        aria-label={`${group.name} için görsel seç`}
        onChange={(e) => {
          const picked = e.target.files?.[0];
          e.target.value = '';
          if (picked) onImage(group, picked);
        }}
      />
      <div className="ag-row__identity">
        <button type="button" className="ag-name" title="Kategori ayrıntılarını düzenle" aria-haspopup="dialog" disabled={busy} onClick={() => onEdit(group)}>
          {group.name}
        </button>
      </div>
      <button
        type="button"
        className="ag-products"
        title={`${group.productCount} ürün · Ürünleri Gör / Ürün Ata`}
        aria-haspopup="dialog"
        disabled={busy}
        aria-label={`${group.name}: ${group.productCount} ürün. Ürünleri gör veya ürün ata`}
        onClick={() => onProducts(group)}
      >
        <ClocheAddIcon size={26} />
      </button>
      <div className="ag-visibility">
        <VisibilityToggle
          checked={group.isActive}
          label={`${group.name} menüde görünür`}
          disabled={busy}
          onToggle={() => onToggle(group)}
        />
        <DeleteIconButton
          label={`${group.name} grubunu sil`}
          locked={group.sefimLocked}
          disabled={busy}
          onClick={() => onDelete(group)}
        />
      </div>
    </div>
  );
}
