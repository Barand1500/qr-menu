import { Trash2 } from 'lucide-react';
import './delete-ribbon.css';

/** Satırın sağ üst köşesine iliştirilen, ucu kıvrık "Sil" şeridi (Gruplar ve Ürünler listeleri). */
export default function DeleteRibbon({
  label,
  title,
  disabled,
  onClick,
}: {
  label: string;
  title: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="admin-ribbon-delete"
      aria-label={label}
      title={title}
      aria-haspopup="dialog"
      disabled={disabled}
      onClick={onClick}
    >
      <Trash2 size={13} strokeWidth={2.4} aria-hidden />
      <span>Sil</span>
    </button>
  );
}
