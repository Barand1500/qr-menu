import { useEffect, useRef, useState } from 'react';
import {
  GripVertical,
  ImagePlus,
  Trash2,
} from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { imageUrl } from '@/lib/api';
import MenuMediaPlaceholder from '@/components/public/MenuMediaPlaceholder';
import type { AdminGroup } from './types';
import VisibilityToggle from '@/components/admin/VisibilityToggle';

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
        <button type="button" className="ag-name" title="Grup ayrıntılarını düzenle" aria-haspopup="dialog" disabled={busy} onClick={() => onEdit(group)}>
          {group.name}
        </button>
      </div>
      <button
        type="button"
        className="ag-products" title="Ürünleri gör veya ata" aria-haspopup="dialog"
        disabled={busy}
        aria-label={`${group.name} ürünlerini gör veya ata`}
        onClick={() => onProducts(group)}
      >
        <b>{group.productCount}</b>
        <span>ürün</span>
      </button>
      <VisibilityToggle
        className="ag-visibility"
        checked={group.isActive}
        label={`${group.name} menüde görünür`}
        disabled={busy}
        onToggle={() => onToggle(group)}
      />
      <button
        type="button"
        className="ag-icon ag-delete-trigger"
        aria-label={`${group.name} grubunu sil`}
        disabled={busy}
        title="Grubu sil" aria-haspopup="dialog" onClick={() => onDelete(group)}
      >
        <Trash2 size={18} aria-hidden />
      </button>
    </div>
  );
}
