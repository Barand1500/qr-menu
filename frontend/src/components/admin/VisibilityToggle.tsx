import { Eye, EyeOff } from 'lucide-react';
import './visibility-toggle.css';

/**
 * Menü görünürlüğünü değiştiren ortak anahtar.
 * Varsayılan görünüm: "Gizle [anahtar] Göster".
 */
export default function VisibilityToggle({
  checked,
  onToggle,
  label,
  onText = 'Göster',
  offText = 'Gizle',
  disabled,
  className = '',
  showBothLabels = true,
  knobIcon = false,
}: {
  checked: boolean;
  onToggle: () => void;
  /** Ekran okuyucu adı, ör. "Ürün adı menüde görünür" */
  label: string;
  onText?: string;
  offText?: string;
  disabled?: boolean;
  className?: string;
  showBothLabels?: boolean;
  /** Topuzun içinde göz ikonu (mobil Kategoriler satırı) */
  knobIcon?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={checked ? 'Gizlemek için dokunun' : 'Göstermek için dokunun'}
      disabled={disabled}
      className={`vt${checked ? ' is-on' : ''}${showBothLabels ? ' vt--labeled' : ''}${knobIcon ? ' vt--knob' : ''} ${className}`.trim()}
      onClick={onToggle}
    >
      {showBothLabels && <span aria-hidden="true" className="vt__side vt__side--off">{offText}</span>}
      <span className="vt__track" aria-hidden="true">
        <span className="vt__knob">
          {knobIcon && (checked ? <Eye size={13} strokeWidth={2.4} /> : <EyeOff size={13} strokeWidth={2.4} />)}
        </span>
      </span>
      {showBothLabels
        ? <span aria-hidden="true" className="vt__side vt__side--on">{onText}</span>
        : <span className="vt__text">{checked ? onText : offText}</span>}
    </button>
  );
}
