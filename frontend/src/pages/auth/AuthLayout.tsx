import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { BrandMark } from '@/components/Brand';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.08fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-paper px-12 py-10 lg:flex xl:px-16">
        <div className="u-grain pointer-events-none absolute inset-0" />

        <div className="relative flex items-center gap-2.5">
          <BrandMark />
          <div className="leading-none">
            <p className="font-display text-[17px] tracking-[-0.02em]">CityLine</p>
            <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-muted">Pass Office</p>
          </div>
        </div>

        <div className="relative max-w-[540px]">
          <p className="u-label">Season passes · Pune network</p>
          <h1 className="mt-5 font-display text-[52px] leading-[0.98] tracking-[-0.04em] text-ink xl:text-[60px]">
            Renew in three minutes.
            <br />
            Ride all <em className="font-light italic text-forest">month</em>.
          </h1>
          <p className="mt-6 max-w-[420px] text-[13.5px] leading-relaxed text-ink-2/80">
            Concessions stay on file, fares are calculated before you pay, and every pass is issued with a scannable
            digital ticket.
          </p>

          <RouteMap />
        </div>

        <div className="relative flex items-end justify-between gap-8 text-[11px] text-muted">
          <p>CityLine Transit Authority · Swargate Depot, Pune</p>
          <p className="text-right">Demonstration environment<br />No live payments are taken</p>
        </div>
      </section>

      <section className="relative flex min-h-dvh flex-col bg-paper-2">
        <div className="flex items-center gap-2.5 px-6 py-6 lg:hidden">
          <BrandMark />
          <p className="font-display text-[17px] tracking-[-0.02em]">CityLine</p>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 pb-16 pt-4 sm:px-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </div>
      </section>
    </div>
  );
}

function RouteMap() {
  const lines = [
    { d: 'M 24 286 C 120 286, 148 120, 252 118 S 402 84, 528 54', stroke: 'var(--color-forest)', delay: 0.2 },
    { d: 'M 16 92 C 132 92, 178 236, 292 238 S 420 210, 540 286', stroke: 'var(--color-brass)', delay: 0.4 },
    { d: 'M 66 200 C 190 200, 250 322, 372 300 S 470 268, 536 232', stroke: 'var(--color-clay)', delay: 0.6 },
  ];
  const stations = [
    { x: 24, y: 286, label: 'Swargate' },
    { x: 252, y: 118, label: 'Shivajinagar' },
    { x: 528, y: 54, label: 'Hinjawadi' },
    { x: 292, y: 238, label: 'Hadapsar' },
    { x: 540, y: 286, label: 'Viman Nagar' },
    { x: 66, y: 200, label: 'Deccan' },
  ];

  return (
    <div className="relative mt-10 -ml-2 h-[240px] w-full max-w-[540px]">
      <svg viewBox="0 0 560 340" className="size-full" aria-hidden>
        <defs>
          <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.8" fill="var(--color-ink)" opacity="0.11" />
          </pattern>
        </defs>
        <rect width="560" height="340" fill="url(#dots)" />

        {lines.map((line) => (
          <motion.path
            key={line.d}
            d={line.d}
            fill="none"
            stroke={line.stroke}
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.55"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.8, delay: line.delay, ease: [0.22, 1, 0.36, 1] }}
          />
        ))}

        {stations.map((station, index) => (
          <motion.g
            key={station.label}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.9 + index * 0.09, type: 'spring', stiffness: 320, damping: 24 }}
            style={{ transformOrigin: `${station.x}px ${station.y}px` }}
          >
            <circle cx={station.x} cy={station.y} r="4" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="1.2" />
            <circle cx={station.x} cy={station.y} r="1.4" fill="var(--color-ink)" />
            <text
              x={station.x + 9}
              y={station.y + 3.5}
              fontSize="8"
              fill="var(--color-ink-2)"
              opacity="0.6"
              letterSpacing="0.08em"
              style={{ textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}
            >
              {station.label}
            </text>
          </motion.g>
        ))}
      </svg>
    </div>
  );
}
