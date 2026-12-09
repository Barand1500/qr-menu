import { useId, useState, type ReactNode } from 'react';
import './admin/page-heading.css';

interface Props {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: Props) {
  return (
    <div className={`admin-card ${className}`}>
      {children}
    </div>
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      'bg-[var(--admin-accent)] text-[var(--admin-btn-primary-text)] hover:opacity-90 shadow-sm',
    secondary:
      'bg-[var(--admin-card)] text-[var(--admin-text)] border border-[var(--admin-card-border)] hover:bg-[var(--admin-accent-soft)]',
    ghost: 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-accent-soft)]',
    danger: 'bg-red-500/10 text-red-500 hover:bg-red-500/20',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-base',
  };

  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-all disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export type InputVariant = 'admin' | 'glass' | 'public';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  variant?: InputVariant;
}

function useFloatedState(
  value: InputProps['value'],
  defaultValue: InputProps['defaultValue']
) {
  const [focused, setFocused] = useState(false);
  const hasValue =
    value !== undefined && value !== null
      ? String(value).length > 0
      : defaultValue !== undefined && defaultValue !== null && String(defaultValue).length > 0;
  return { setFocused, floated: focused || hasValue };
}

function FloatFieldShell({
  variant,
  floated,
  className,
  displayLabel,
  children,
}: {
  variant: InputVariant;
  floated: boolean;
  className: string;
  displayLabel: string;
  children: ReactNode;
}) {
  return (
    <fieldset
      className={`float-field float-field--${variant} ${floated ? 'is-floated' : ''} ${className}`}
    >
      {floated && displayLabel ? (
        <legend className="float-field__legend">{displayLabel}</legend>
      ) : null}
      {!floated && displayLabel ? (
        <span className="float-field__placeholder" aria-hidden="true">
          {displayLabel}
        </span>
      ) : null}
      {children}
    </fieldset>
  );
}

export function Input({
  label,
  variant = 'admin',
  className = '',
  placeholder,
  id: externalId,
  value,
  defaultValue,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const autoId = useId();
  const id = externalId ?? autoId;
  const displayLabel = label ?? placeholder ?? '';
  const { setFocused, floated } = useFloatedState(value, defaultValue);
  // Select ile aynı: label varsa çerçeve her zaman floated — boş alanlar boy kırmaz
  const effectiveFloated = floated || Boolean(label);

  return (
    <FloatFieldShell
      variant={variant}
      floated={effectiveFloated}
      className={className}
      displayLabel={displayLabel}
    >
      <input
        id={id}
        aria-label={displayLabel || undefined}
        className="float-field__input"
        value={value}
        defaultValue={defaultValue}
        placeholder={label ? placeholder : undefined}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...props}
      />
    </FloatFieldShell>
  );
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  variant?: InputVariant;
}

export function Textarea({
  label,
  variant = 'admin',
  className = '',
  placeholder,
  id: externalId,
  value,
  defaultValue,
  onFocus,
  onBlur,
  ...props
}: TextareaProps) {
  const autoId = useId();
  const id = externalId ?? autoId;
  const displayLabel = label ?? placeholder ?? '';
  const { setFocused, floated } = useFloatedState(value, defaultValue);

  return (
    <FloatFieldShell
      variant={variant}
      floated={floated}
      className={`float-field--textarea ${className}`}
      displayLabel={displayLabel}
    >
      <textarea
        id={id}
        aria-label={displayLabel || undefined}
        className="float-field__input"
        value={value}
        defaultValue={defaultValue}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...props}
      />
    </FloatFieldShell>
  );
}

export function Badge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
        active
          ? 'bg-[var(--admin-accent-soft)] text-[var(--admin-accent-text)]'
          : 'bg-[var(--admin-input-bg)] text-[var(--admin-text-subtle)]'
      }`}
    >
      {active ? 'Aktif' : 'Pasif'}
    </span>
  );
}

export function PageHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: ReactNode;
}) {
  return (
    <div className="admin-page-heading sr-only">
      <h1 className="admin-page-title">{title}</h1>
      {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  if (!actions) return <PageHeading title={title} subtitle={subtitle} />;
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
      <PageHeading title={title} subtitle={subtitle} />
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="py-16 text-center admin-text-muted text-sm">{message}</div>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-12">
      <div
        className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
        style={{ borderColor: 'var(--admin-accent)', borderTopColor: 'transparent' }}
      />
    </div>
  );
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  variant?: InputVariant;
  options: { value: string; label: string }[];
}

export function Select({
  label,
  variant = 'admin',
  className = '',
  options,
  id: externalId,
  value,
  defaultValue,
  onFocus,
  onBlur,
  ...props
}: SelectProps) {
  const autoId = useId();
  const id = externalId ?? autoId;
  const displayLabel = label ?? 'Seçiniz';
  const { setFocused, floated } = useFloatedState(value, defaultValue);
  const effectiveFloated = floated || Boolean(label);
  const isEmpty = value === '' || value === undefined || value === null;

  return (
    <FloatFieldShell
      variant={variant}
      floated={effectiveFloated}
      className={className}
      displayLabel={displayLabel}
    >
      <select
        id={id}
        aria-label={displayLabel}
        className={`float-field__input float-field__select${isEmpty && label ? ' float-field__select--empty' : ''}`}
        value={value}
        defaultValue={defaultValue}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...props}
      >
        <option value="" disabled hidden />
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FloatFieldShell>
  );
}
