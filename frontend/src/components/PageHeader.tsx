import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('flex flex-col gap-5 pb-7 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="max-w-2xl space-y-2.5">
        {eyebrow && <p className="u-label">{eyebrow}</p>}
        <h1 className="font-display text-[30px] leading-[1.08] tracking-[-0.03em] text-ink sm:text-[36px]">{title}</h1>
        {description && <p className="max-w-xl text-[13.5px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2.5">{actions}</div>}
    </header>
  );
}
