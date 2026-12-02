import { useEffect, useId, useRef, useState, type MouseEvent } from 'react';
import {
  GripVertical,
  ImagePlus,
  MoreHorizontal,
} from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { imageUrl } from '@/lib/api';
import MenuMediaPlaceholder from '@/components/public/MenuMediaPlaceholder';
import type { AdminGroup } from './types';
import VisibilityToggle from '@/components/admin/VisibilityToggle';

export default function GroupListRow({
  group,
  onActions,
  onRename,
  onToggle,
  onProducts,
  onImage,
  busy,
  sortable,
}: {
  group: AdminGroup;
  onActions: (group: AdminGroup, event: MouseEvent<HTMLElement>) => void;
  onRename: (group: AdminGroup, name: string) => Promise<boolean>;
  onToggle: (group: AdminGroup) => void;
  onProducts: (group: AdminGroup) => void;
  onImage: (group: AdminGroup, file: File) => void;
  busy: boolean;
  sortable: boolean;
}) {
  const [renaming, setRenaming] = useState(false);
  const [value, setValue] = useState(group.name);
  const [broken, setBroken] = useState(false);
  const input = useRef<HTMLInputElement>(null),
    file = useRef<HTMLInputElement>(null);
  const submitBusy = useRef(false);
  const hintId = useId();
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id: group.id, disabled: !sortable || busy || renaming });
  useEffect(() => setBroken(false), [group.imageUrl]);
  useEffect(() => {
    if (renaming) {
      input.current?.focus();
      input.current?.select();
    }
  }, [renaming]);
  const cancel = () => {
    if (!submitBusy.current) {
      setValue(group.name);
      setRenaming(false);
    }
  };
  async function commit() {
    if (submitBusy.current) return;
    if (!value.trim()) {
      input.current?.focus();
      return;
    }
    if (value.trim() === group.name) {
      setRenaming(false);
      return;
    }
    submitBusy.current = true;
    try {
      if (await onRename(group, value.trim())) setRenaming(false);
    } finally {
      submitBusy.current = false;
    }
  }
  return (
    <div
      ref={setNodeRef}
      className={`ag-row${!group.isActive ? ' is-hidden' : ''}${isDragging ? ' is-dragging' : ''}${isOver && !isDragging ? ' is-over' : ''}${renaming ? ' is-renaming' : ''}`}
      data-group-id={group.id}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onContextMenu={(event) => {
        if (!(event.target as HTMLElement).closest('input'))
          onActions(group, event);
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
        {renaming ? (
          <form
            className="ag-rename"
            onSubmit={(e) => {
              e.preventDefault();
              void commit();
            }}
          >
            <input
              ref={input}
              aria-label={`${group.name} yeni adı`}
              value={value}
              maxLength={200}
              disabled={busy}
              enterKeyHint="done"
              aria-describedby={hintId}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  cancel();
                }
              }}
            />
            <small id={hintId} className="ag-rename__hint">
              {busy ? (
                'Kaydediliyor…'
              ) : (
                <>
                  Enter ile kaydet
                  <span className="ag-rename__escape"> · Esc ile vazgeç</span>
                </>
              )}
            </small>
          </form>
        ) : (
          <button
            type="button"
            className="ag-name"
            title="Adı düzenle"
            disabled={busy}
            onClick={() => {
              setValue(group.name);
              setRenaming(true);
            }}
          >
            {group.name}
          </button>
        )}
      </div>
      <button
        type="button"
        className="ag-products"
        disabled={busy}
        aria-label={`${group.name}: ${group.productCount} ürünü gör`}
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
        className="ag-icon ag-more"
        aria-label={`${group.name} işlemleri`}
        disabled={busy}
        onClick={(e) => onActions(group, e)}
      >
        <MoreHorizontal size={21} />
      </button>
    </div>
  );
}
