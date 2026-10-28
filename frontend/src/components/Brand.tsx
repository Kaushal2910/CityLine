import { cn } from '@/lib/cn';

export function BrandMark({ className, tone = 'forest' }: { className?: string; tone?: 'forest' | 'paper' }) {
  const background = tone === 'forest' ? 'fill-[#16352b]' : 'fill-[#f5f1e8]';
  const line = tone === 'forest' ? 'stroke-[#e7d8b3]' : 'stroke-[#16352b]';
  const dot = tone === 'forest' ? 'fill-[#e7d8b3]' : 'fill-[#16352b]';
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7', className)} aria-hidden>
      <rect width="32" height="32" rx="7" className={background} />
      <path d="M9 22.5V14a5 5 0 0 1 5-5h4.5" className={cn('fill-none', line)} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M23 9.5V18a5 5 0 0 1-5 5h-4.5" className={cn('fill-none', line)} strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
      <circle cx="11" cy="23" r="1.9" className={dot} />
      <circle cx="21" cy="9" r="1.9" className={dot} />
    </svg>
  );
}
