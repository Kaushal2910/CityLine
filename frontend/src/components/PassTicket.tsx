import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import type { BusPass } from '@/lib/types';
import { cn } from '@/lib/cn';
import { dateShort } from '@/lib/format';

function useQrSvg(value: string, size = 132) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    QRCode.toString(value, {
      type: 'svg',
      margin: 0,
      width: size,
      errorCorrectionLevel: 'M',
      color: { dark: '#16352b', light: '#00000000' },
    })
      .then((markup) => {
        if (active) setSvg(markup);
      })
      .catch(() => {
        if (active) setSvg(null);
      });
    return () => {
      active = false;
    };
  }, [value, size]);
  return svg;
}

export function PassTicket({ pass, className }: { pass: BusPass; className?: string }) {
  const qr = useQrSvg(`cityline://pass/${pass.qrToken}`);
  const startsLater = new Date(pass.validFrom).getTime() > Date.now();

  return (
    <article
      className={cn(
        'relative min-w-0 overflow-hidden rounded-lg border border-forest-2/40 bg-forest text-paper shadow-[0_24px_60px_-40px_rgba(16,38,30,0.9)]',
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 opacity-[0.16]">
        <svg viewBox="0 0 600 320" className="size-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <defs>
            <pattern id="guilloche" width="34" height="34" patternUnits="userSpaceOnUse">
              <circle cx="17" cy="17" r="14" fill="none" stroke="#e7d8b3" strokeWidth="0.4" />
              <circle cx="17" cy="17" r="8" fill="none" stroke="#e7d8b3" strokeWidth="0.3" />
            </pattern>
          </defs>
          <rect width="600" height="320" fill="url(#guilloche)" />
        </svg>
      </div>

      <div className="relative grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_196px]">
        <div className="flex min-w-0 flex-col justify-between gap-8 p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[9.5px] font-semibold uppercase tracking-[0.24em] text-brass-2">CityLine · Season pass</p>
              <p className="mt-2 font-display text-[26px] leading-none tracking-[-0.02em] text-paper">{pass.holderName}</p>
            </div>
            <span className="rounded-sm border border-brass-2/40 px-2 py-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-brass-3">
              {pass.passType.code}
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2.5">
              <span className="u-code text-[10.5px] text-brass-2">{pass.route.code}</span>
              <span className="h-px w-6 bg-brass-2/40" />
              <span className="text-[10px] uppercase tracking-[0.16em] text-paper/45">Zone {pass.route.zone}</span>
            </div>

            <div className="mt-3 flex items-end gap-3">
              <div className="min-w-0">
                <p className="truncate text-[13px] text-paper/55">{pass.route.origin}</p>
                <p className="mt-0.5 truncate font-display text-[19px] leading-tight text-paper">{pass.route.destination}</p>
              </div>
              <ArrowRight className="mb-1 size-4 shrink-0 text-brass-2" strokeWidth={1.5} />
            </div>

            <div className="mt-4 flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-brass-2" />
              <span className="h-px flex-1 bg-paper/20" />
              <span className="size-1.5 rounded-full border border-paper/40" />
              <span className="size-1.5 rounded-full bg-brass-2" />
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-6">
            <dl className="flex flex-wrap gap-x-8 gap-y-3">
              <div>
                <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-paper/40">Valid from</dt>
                <dd className="mt-1 text-[13px] font-medium text-paper">{dateShort(pass.validFrom)}</dd>
              </div>
              <div>
                <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-paper/40">Valid until</dt>
                <dd className="mt-1 text-[13px] font-medium text-paper">{dateShort(pass.validTo)}</dd>
              </div>
              <div>
                <dt className="text-[9px] font-semibold uppercase tracking-[0.16em] text-paper/40">Concession</dt>
                <dd className="mt-1 text-[13px] font-medium text-paper">
                  {pass.passType.concessionPercent > 0
                    ? `${Math.round(pass.passType.concessionPercent * 100)}%`
                    : 'None'}
                </dd>
              </div>
            </dl>
            <p className="u-code text-[10px] tracking-[0.1em] text-paper/45">{pass.passNumber}</p>
          </div>
        </div>

        <div className="relative flex flex-col items-center justify-between gap-3 border-t border-dashed border-paper/20 bg-paper-2 px-5 py-6 text-ink sm:border-l sm:border-t-0">
          <span className="absolute -left-[7px] -top-[7px] hidden size-3.5 rounded-full bg-paper sm:block" />
          <span className="absolute -bottom-[7px] -left-[7px] hidden size-3.5 rounded-full bg-paper sm:block" />

          <div className="flex w-full items-center justify-between sm:justify-center">
            <span className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted sm:hidden">Scan at the door</span>
            <ShieldCheck className="hidden size-4 text-forest/40 sm:block" strokeWidth={1.4} />
          </div>

          <div className="relative size-[120px] rounded-sm bg-paper-2 p-1 ring-1 ring-line/70">
            {qr ? (
              <div className="size-full [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} />
            ) : (
              <div className="size-full animate-pulse rounded-sm bg-paper-3" />
            )}
          </div>

          <div className="text-center">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">Pass number</p>
            <p className="u-code mt-1 text-[10px] text-ink">{pass.passNumber}</p>
            {startsLater && (
              <p className="mt-2 text-[10px] font-medium text-brass">Starts {dateShort(pass.validFrom)}</p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export function ExpiryRing({
  days,
  total = 30,
  size = 132,
  label,
}: {
  days: number;
  total?: number;
  size?: number;
  label?: string;
}) {
  const radius = size / 2 - 9;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.min(1, Math.max(0, days / total));
  const critical = days <= 7;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-line)" strokeWidth="2" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={critical ? 'var(--color-clay)' : 'var(--color-forest)'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.22,1,0.36,1)' }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="font-display text-[30px] leading-none tracking-[-0.03em] text-ink">{days}</span>
        <span className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted">
          {label ?? (days === 1 ? 'day left' : 'days left')}
        </span>
      </div>
    </div>
  );
}
