import { Trash2 } from 'lucide-react';
import './delete-icon-button.css';

/**
 * Gizle/Göster anahtarının yanındaki sade çöp kutusu (Gruplar ve Ürünler listeleri).
 * Şefim'den gelen kayıtlarda soluk ve tıklanamaz görünür; silme Şefim'den yapılır.
 */
export default function DeleteIconButton({
  label,
  disabled,
  locked,
  onClick,
}: {
  label: string;
  disabled?: boolean;
  locked?: boolean;
  onClick: () => void;
}) {
  const title = locked ? "Şefim'den geliyor, buradan silinemez" : 'Sil';
  return (
    <button
      type="button"
      className={`admin-delete-icon${locked ? ' admin-delete-icon--locked' : ''}`}
      aria-label={locked ? `${label} (${title})` : label}
      title={title}
      aria-haspopup={locked ? undefined : 'dialog'}
      disabled={disabled || locked}
      onClick={onClick}
    >
      <Trash2 size={18} strokeWidth={2} aria-hidden />
    </button>
  );
}
