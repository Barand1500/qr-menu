import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  GripVertical,
  ImagePlus,
  Lock,
  Trash2,
} from "lucide-react";
import DeleteIconButton from "@/components/admin/DeleteIconButton";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { imageUrl } from "@/lib/api";
import MenuMediaPlaceholder from "@/components/public/MenuMediaPlaceholder";
import type { AdminGroup } from "./types";
import VisibilityToggle from "@/components/admin/VisibilityToggle";
import { useSwipeReveal } from "@/components/admin/useSwipeReveal";
import ClocheAddIcon from "./ClocheAddIcon";
import "@/components/admin/swipe-actions.css";

/**
 * Kategori satırı.
 * Masaüstü: tutamak, görsel, ad, Göster/Gizle, ürünler, sil.
 * Mobil: satır sola kaydırılınca "Ürünler", sağa kaydırılınca "Sil" açılır.
 * Kaydırma tek yol değildir: ad altındaki "N ürün" bağlantısı ürünleri açar,
 * arkadaki düğmeler klavye/ekran okuyucu odağıyla da görünür.
 */
export default function GroupListRow({
  group,
  onEdit,
  onDelete,
  onToggle,
  onProducts,
  onImage,
  busy,
  sortable,
  mobile,
  peek,
}: {
  group: AdminGroup;
  onEdit: (group: AdminGroup) => void;
  onDelete: (group: AdminGroup) => void;
  onToggle: (group: AdminGroup) => void;
  onProducts: (group: AdminGroup) => void;
  onImage: (group: AdminGroup, file: File) => void;
  busy: boolean;
  sortable: boolean;
  mobile: boolean;
  /** İlk ziyarette kaydırılabildiğini gösteren kısa ipucu */
  peek?: boolean;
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
  const swipe = useSwipeReveal({
    enabled: mobile && !busy && !isDragging,
    allowStart: !group.sefimLocked,
    onFullEnd: () => onProducts(group),
    onFullStart: () => onDelete(group),
  });
  useEffect(() => setBroken(false), [group.imageUrl]);
  const count = group.productCount;
  return (
    <div
      ref={(node) => {
        setNodeRef(node);
        swipe.ref.current = node;
      }}
      className={`ag-row${!group.isActive ? " is-hidden" : ""}${isDragging ? " is-dragging" : ""}${isOver && !isDragging ? " is-over" : ""}${peek ? " is-swipe-peek" : ""}`}
      data-group-id={group.id}
      data-swipe={swipe.side || undefined}
      data-stage={swipe.side ? swipe.stage : undefined}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onDoubleClick={(event) => {
        if (
          !busy &&
          !mobile &&
          !(event.target as Element).closest("button,input,a")
        )
          onEdit(group);
      }}
    >
      {mobile && (
        <div className="swipe-tray">
          <div
            className={`swipe-side swipe-side--start${group.sefimLocked ? " is-locked" : ""}`}
          >
            <button
              type="button"
              className="swipe-act"
              disabled={busy || group.sefimLocked}
              aria-label={
                group.sefimLocked
                  ? `${group.name}: Şefim'den geliyor, buradan silinemez`
                  : `${group.name} kategorisini sil`
              }
              onFocus={() => !group.sefimLocked && swipe.openSide("start")}
              onClick={() => {
                swipe.close();
                onDelete(group);
              }}
            >
              <span className="swipe-icon">
                {group.sefimLocked ? <Lock size={20} /> : <Trash2 size={21} />}
              </span>
              <span className="swipe-label">
                {group.sefimLocked ? "Şefim’de" : "Sil"}
              </span>
            </button>
          </div>
          <div className="swipe-side swipe-side--end">
            <button
              type="button"
              className="swipe-act"
              disabled={busy}
              aria-label={`${group.name}: ${count} ürün. Ürünleri gör veya ürün ata`}
              onFocus={() => swipe.openSide("end")}
              onClick={() => {
                swipe.close();
                onProducts(group);
              }}
            >
              <span className="swipe-icon">
                <ClocheAddIcon size={26} />
                <b className="swipe-count">{count}</b>
              </span>
              <span className="swipe-label">Ürünler</span>
            </button>
          </div>
        </div>
      )}
      <div
        className={`ag-row__front swipe-front${swipe.dragging ? " is-swiping" : ""}`}
        style={
          mobile && swipe.offset
            ? { transform: `translate3d(${swipe.offset}px,0,0)` }
            : undefined
        }
        {...(mobile ? swipe.bind : {})}
      >
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="ag-drag"
          data-swipe-ignore
          aria-label={`${group.name} kategorisini sırala`}
          disabled={!sortable || busy}
          title={
            sortable
              ? "Sürükleyerek sırala; klavyede boşluk ve ok tuşları"
              : "Sıralamak için filtreleri temizleyin"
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
            e.target.value = "";
            if (picked) onImage(group, picked);
          }}
        />
        <div className="ag-row__identity">
          <button
            type="button"
            className="ag-name"
            title="Kategori ayrıntılarını düzenle"
            aria-haspopup="dialog"
            disabled={busy}
            onClick={() => onEdit(group)}
          >
            {group.name}
          </button>
          {mobile && (
            <button
              type="button"
              className={`ag-meta${count ? "" : " is-empty"}`}
              aria-haspopup="dialog"
              disabled={busy}
              onClick={() => onProducts(group)}
            >
              {count ? `${count} ürün` : "Ürün yok · ekle"}
              <ChevronRight size={13} strokeWidth={2.4} aria-hidden />
            </button>
          )}
        </div>
        {!mobile && (
          <button
            type="button"
            className="ag-products"
            title={`${count} ürün · Ürünleri Gör / Ürün Ata`}
            aria-haspopup="dialog"
            disabled={busy}
            aria-label={`${group.name}: ${count} ürün. Ürünleri gör veya ürün ata`}
            onClick={() => onProducts(group)}
          >
            <ClocheAddIcon size={26} />
          </button>
        )}
        <div className="ag-visibility">
          <VisibilityToggle
            checked={group.isActive}
            label={`${group.name} menüde görünür`}
            disabled={busy}
            knobIcon={mobile}
            showBothLabels={!mobile}
            onToggle={() => onToggle(group)}
          />
          {!mobile && (
            <DeleteIconButton
              label={`${group.name} kategorisini sil`}
              locked={group.sefimLocked}
              disabled={busy}
              onClick={() => onDelete(group)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
