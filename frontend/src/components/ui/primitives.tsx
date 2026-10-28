import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { initialsOf } from '@/lib/format';

/* ------------------------------------------------------------------ Button */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'brass';
type ButtonSize = 'sm' | 'md' | 'lg';

const buttonBase =
  'relative inline-flex select-none items-center justify-center gap-2 rounded-md font-medium tracking-[-0.01em] transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-[var(--ease-out-soft)] active:translate-y-[0.5px] disabled:pointer-events-none disabled:opacity-45';

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'bg-forest text-paper shadow-[0_1px_0_rgba(255,255,255,0.12)_inset,0_10px_24px_-14px_rgba(22,53,43,0.9)] hover:bg-forest-2',
  secondary:
    'border border-line bg-paper-2 text-ink hover:border-ink/25 hover:bg-paper-3/70',
  ghost: 'text-ink-2 hover:bg-paper-3/80 hover:text-ink',
  danger: 'border border-clay/35 bg-transparent text-clay hover:bg-clay/[0.06]',
  brass: 'bg-brass text-[#201703] hover:bg-brass-2',
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-4.5 text-[13.5px]',
  lg: 'h-12 px-6 text-sm',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', loading = false, iconLeft, iconRight, block, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(buttonBase, buttonVariants[variant], buttonSizes[size], block && 'w-full', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner className="size-3.5" /> : iconLeft}
      <span className={cn(loading && 'opacity-70')}>{children}</span>
      {!loading && iconRight}
    </button>
  );
});

export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string }>(
  function IconButton({ className, label, children, ...props }, ref) {
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex size-10 items-center justify-center rounded-md text-ink-2 transition-colors duration-200 hover:bg-paper-3/80 hover:text-ink disabled:opacity-40',
          className,
        )}
        aria-label={label}
        title={label}
        {...props}
      >
        {children}
      </button>
    );
  },
);

/* ----------------------------------------------------------------- Spinner */

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn('size-4 animate-spin', className)} viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M14.5 8a6.5 6.5 0 0 0-6.5-6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------- Field */

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="flex items-baseline justify-between gap-3">
        <span className="text-[12.5px] font-medium tracking-[0.01em] text-ink-2">{label}</span>
        {hint && <span className="text-[11px] text-muted">{hint}</span>}
      </label>
      {children}
      {error && (
        <p className="text-[11.5px] leading-snug text-clay" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const controlClass =
  'w-full rounded-md border border-line bg-paper-2 px-3.5 text-[13.5px] text-ink placeholder:text-muted/70 transition-[border-color,box-shadow,background-color] duration-200 hover:border-line/80 focus:border-forest focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-forest/[0.08] disabled:opacity-60';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn(controlClass, 'h-11', invalid && 'border-clay/60 focus:border-clay focus:ring-clay/10', className)}
        {...props}
      />
    );
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(controlClass, 'h-11 appearance-none pr-9', className)}
        {...props}
      >
        {children}
      </select>
      <svg
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden
      >
        <path d="m6 8 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(controlClass, 'min-h-24 resize-y py-2.5 leading-relaxed', className)} {...props} />;
  },
);

/* ------------------------------------------------------------------ Avatar */

const avatarTones = [
  'bg-forest text-paper-2',
  'bg-brass-3 text-[#3d2f0d]',
  'bg-clay/12 text-clay',
  'bg-forest/10 text-forest',
];

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const tone = avatarTones[name.charCodeAt(0) % avatarTones.length];
  const sizes = {
    xs: 'size-6 text-[9px]',
    sm: 'size-8 text-[10.5px]',
    md: 'size-10 text-xs',
    lg: 'size-14 text-base',
  };
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-[0.04em]',
        tone,
        sizes[size],
        className,
      )}
      aria-hidden
    >
      {initialsOf(name)}
    </span>
  );
}

/* -------------------------------------------------------------- StatusPill */

const statusTone: Record<string, string> = {
  ACTIVE: 'border-forest/20 bg-forest/[0.06] text-forest',
  COMPLETED: 'border-forest/20 bg-forest/[0.06] text-forest',
  EXPIRING_SOON: 'border-brass/35 bg-brass/[0.10] text-[#6f5416]',
  APPROVED: 'border-brass/35 bg-brass/[0.10] text-[#6f5416]',
  PENDING_REVIEW: 'border-ink/15 bg-ink/[0.04] text-ink-2',
  REJECTED: 'border-clay/25 bg-clay/[0.07] text-clay',
  EXPIRED: 'border-line bg-paper-3/70 text-muted',
  CANCELLED: 'border-line bg-paper-3/70 text-muted',
  SUSPENDED: 'border-clay/25 bg-clay/[0.07] text-clay',
};

const statusLabel: Record<string, string> = {
  ACTIVE: 'Active',
  COMPLETED: 'Issued',
  EXPIRING_SOON: 'Expiring soon',
  APPROVED: 'Ready to pay',
  PENDING_REVIEW: 'In verification',
  REJECTED: 'Declined',
  EXPIRED: 'Expired',
  CANCELLED: 'Withdrawn',
  SUSPENDED: 'Suspended',
};

export function StatusPill({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-[3px] text-[10.5px] font-semibold uppercase tracking-[0.1em]',
        statusTone[status] ?? 'border-line bg-paper-3 text-muted',
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {statusLabel[status] ?? status}
    </span>
  );
}

/* ------------------------------------------------------------------ Badge */

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'forest' | 'brass' | 'clay';
  className?: string;
}) {
  const tones = {
    neutral: 'border-line bg-paper-2 text-ink-2',
    forest: 'border-forest/15 bg-forest/[0.05] text-forest',
    brass: 'border-brass/30 bg-brass/[0.08] text-[#6f5416]',
    clay: 'border-clay/25 bg-clay/[0.06] text-clay',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10.5px] font-medium uppercase tracking-[0.08em]',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* --------------------------------------------------------------- Segmented */

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; meta?: string }[];
  className?: string;
}) {
  return (
    <div className={cn('grid auto-cols-fr grid-flow-col gap-1 rounded-md border border-line bg-paper-2 p-1', className)}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={String(option.value)}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={cn(
              'relative flex flex-col items-center justify-center gap-0.5 rounded px-2 py-2 transition-colors duration-200',
              active ? 'bg-forest text-paper shadow-[0_1px_2px_rgba(22,21,15,0.14)]' : 'text-ink-2 hover:bg-paper-3/70',
            )}
          >
            <span className="text-[13px] font-medium leading-tight">{option.label}</span>
            {option.meta && (
              <span className={cn('text-[10.5px] leading-tight', active ? 'text-paper/70' : 'text-muted')}>
                {option.meta}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------------- EmptyState */

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-full border border-line bg-paper-2 text-forest">
        {icon ?? (
          <svg viewBox="0 0 24 24" className="size-6" fill="none" aria-hidden>
            <path d="M4 17V7a2 2 0 0 1 2-2h9l5 5v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" stroke="currentColor" strokeWidth="1.2" />
            <path d="M15 5v5h5" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        )}
      </div>
      <div className="max-w-sm space-y-1.5">
        <h3 className="font-display text-lg text-ink">{title}</h3>
        <p className="text-[13px] leading-relaxed text-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

/* ---------------------------------------------------------------- Skeleton */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded bg-paper-3/80', className)} aria-hidden />;
}

/* -------------------------------------------------------------- Data bits */

export function KeyValue({
  label,
  value,
  mono,
  className,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex items-baseline justify-between gap-4 py-2.5', className)}>
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className={cn('text-right text-[12.5px] font-medium text-ink', mono && 'u-code font-normal')}>{value}</dd>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-end justify-between gap-4', className)}>
      <div className="space-y-1">
        {eyebrow && <p className="u-label">{eyebrow}</p>}
        <h2 className="font-display text-[22px] leading-tight text-ink">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function useFieldId(prefix: string) {
  const id = useId();
  return `${prefix}-${id}`;
}

/* -------------------------------------------------------------------- Panel */

export function Panel({
  children,
  className,
  as: Tag = 'section',
}: {
  children: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'article' | 'aside';
}) {
  return (
    <Tag className={cn('rounded-lg border border-line bg-paper-2', className)}>
      {children}
    </Tag>
  );
}
