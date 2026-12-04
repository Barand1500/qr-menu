import './visibility-toggle.css';

/**
 * "Menüde göster / gizle" anahtarı. Çerçeveli hap + kaydıraç: tıklanabilir olduğu açıkça belli olur.
 * Durum yalnızca renkle değil, metinle de söylenir. Her yerde aynı görünüm: "Gizle [anahtar] Göster".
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
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={checked ? 'Gizlemek için dokunun' : 'Göstermek için dokunun'}
      disabled={disabled}
      className={`vt${checked ? ' is-on' : ''}${showBothLabels ? ' vt--labeled' : ''} ${className}`.trim()}
      onClick={onToggle}
    >
      {showBothLabels && <span aria-hidden="true" className="vt__side vt__side--off">{offText}</span>}
      <span className="vt__track" aria-hidden="true">
        <span className="vt__knob" />
      </span>
      {showBothLabels
        ? <span aria-hidden="true" className="vt__side vt__side--on">{onText}</span>
        : <span className="vt__text">{checked ? onText : offText}</span>}
    </button>
  );
}
