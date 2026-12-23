import Link from "next/link";
import type { ReactNode } from "react";

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

export function Field({
  label,
  htmlFor,
  hint,
  count,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  count?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("s-field", className)}>
      <div className="s-label-row">
        <label className="s-label" htmlFor={htmlFor}>
          {label}
        </label>
        {count && <span className="s-count">{count}</span>}
      </div>
      {children}
      {hint && <p className="s-help">{hint}</p>}
    </div>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="s-seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={cx("s-seg-btn", value === option.id && "is-active")}
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
  labelledBy,
}: {
  title?: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  labelledBy?: string;
}) {
  return (
    <div
      className="s-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={cx("s-modal", wide && "s-modal--wide")} role="dialog" aria-modal="true" aria-label={title} aria-labelledby={labelledBy}>
        {(title || subtitle) && (
          <div className="s-modal-head">
            <div>
              {title && (
                <h2 id={labelledBy} className="s-modal-title">
                  {title}
                </h2>
              )}
              {subtitle && <p className="s-modal-sub">{subtitle}</p>}
            </div>
            <button type="button" className="s-iconbtn" onClick={onClose} aria-label="Close dialog">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export { Link };
