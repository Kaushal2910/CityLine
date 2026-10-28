import { useId, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/cn';
import { compactMoney, money } from '@/lib/format';

function smoothPath(points: [number, number][]) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0][0]} ${points[0][1]}`;
  let path = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    path += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`;
  }
  return path;
}

export function AreaChart({
  data,
  height = 200,
  className,
  valueFormatter = money,
}: {
  data: { label: string; value: number }[];
  height?: number;
  className?: string;
  valueFormatter?: (value: number) => string;
}) {
  const gradientId = useId();
  const [hover, setHover] = useState<number | null>(null);
  const width = 640;
  const padding = { top: 18, right: 8, bottom: 26, left: 8 };

  const { points, area, max } = useMemo(() => {
    const maxValue = Math.max(1, ...data.map((item) => item.value));
    const usableWidth = width - padding.left - padding.right;
    const usableHeight = height - padding.top - padding.bottom;
    const step = data.length > 1 ? usableWidth / (data.length - 1) : 0;
    const coords = data.map((item, index) => {
      const x = padding.left + step * index;
      const y = padding.top + usableHeight * (1 - item.value / maxValue);
      return [x, y] as [number, number];
    });
    const line = smoothPath(coords);
    const areaPath =
      coords.length > 0
        ? `${line} L ${coords[coords.length - 1][0]} ${height - padding.bottom} L ${coords[0][0]} ${height - padding.bottom} Z`
        : '';
    return { points: coords, area: areaPath, max: maxValue };
  }, [data, height, padding.bottom, padding.left, padding.right, padding.top]);

  const active = hover === null ? null : data[hover];
  const activePoint = hover === null ? null : points[hover];

  return (
    <div className={cn('relative', className)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        style={{ height }}
        role="img"
        aria-label={`Trend across ${data.length} periods`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const ratio = (event.clientX - rect.left) / rect.width;
          const index = Math.round(ratio * (data.length - 1));
          setHover(Math.min(data.length - 1, Math.max(0, index)));
        }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#16352b" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#16352b" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((fraction) => (
          <line
            key={fraction}
            x1={padding.left}
            x2={width - padding.right}
            y1={padding.top + (height - padding.top - padding.bottom) * fraction}
            y2={padding.top + (height - padding.top - padding.bottom) * fraction}
            stroke="var(--color-line)"
            strokeWidth="1"
            strokeDasharray={fraction === 1 ? undefined : '2 5'}
            opacity={fraction === 1 ? 0.9 : 0.55}
          />
        ))}

        {area && <motion.path d={area} fill={`url(#${gradientId})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} />}
        {area && (
          <motion.path
            d={smoothPath(points)}
            fill="none"
            stroke="var(--color-forest)"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          />
        )}

        {hover !== null && activePoint && (
          <>
            <line
              x1={activePoint[0]}
              x2={activePoint[0]}
              y1={padding.top - 6}
              y2={height - padding.bottom}
              stroke="var(--color-ink)"
              strokeOpacity="0.15"
              strokeWidth="1"
            />
            <circle cx={activePoint[0]} cy={activePoint[1]} r="4.5" fill="var(--color-paper-2)" stroke="var(--color-forest)" strokeWidth="2" />
          </>
        )}

        {data.map((item, index) => (
          <text
            key={item.label + index}
            x={points[index]?.[0] ?? 0}
            y={height - 6}
            textAnchor={index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'middle'}
            fontSize="10.5"
            fill="var(--color-muted)"
            fontWeight={hover === index ? 600 : 400}
          >
            {item.label}
          </text>
        ))}
      </svg>

      {active && activePoint && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded border border-line bg-paper-2 px-2.5 py-1.5 shadow-soft"
          style={{
            left: `${(activePoint[0] / width) * 100}%`,
            top: Math.max(0, (activePoint[1] / height) * height - 46),
          }}
        >
          <p className="text-[10px] uppercase tracking-[0.1em] text-muted">{active.label}</p>
          <p className="text-[12px] font-semibold text-ink">{valueFormatter(active.value)}</p>
        </div>
      )}
      <p className="sr-only">Peak value {valueFormatter(max)}</p>
    </div>
  );
}

export function Donut({
  slices,
  size = 148,
  thickness = 14,
  centerLabel,
  centerValue,
}: {
  slices: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex items-center gap-5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" role="img" aria-label="Distribution">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-paper-3)" strokeWidth={thickness} />
          {slices.map((slice) => {
            const length = (slice.value / total) * circumference;
            const dash = `${Math.max(length - 2, 0)} ${circumference}`;
            const element = (
              <motion.circle
                key={slice.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={thickness}
                strokeDasharray={dash}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6 }}
              />
            );
            offset += length;
            return element;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-xl leading-none text-ink">{centerValue}</span>
          <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">{centerLabel}</span>
        </div>
      </div>
      <ul className="space-y-2">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center gap-2 text-[11.5px]">
            <span className="size-2 rounded-full" style={{ background: slice.color }} />
            <span className="text-ink-2">{slice.label}</span>
            <span className="ml-auto pl-3 tabular-nums text-muted">{Math.round((slice.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const width = 120;
  const height = 32;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  const points = values.map((value, index) => [index * step, height - (value / max) * (height - 4) - 2] as [number, number]);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn('h-8 w-[120px]', className)} aria-hidden>
      <motion.path
        d={smoothPath(points)}
        fill="none"
        stroke="var(--color-brass)"
        strokeWidth="1.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1 }}
      />
    </svg>
  );
}

export function LoadBar({ value, max, accent = 'forest' }: { value: number; max: number; accent?: string }) {
  const ratio = Math.min(1, value / Math.max(1, max));
  const colors: Record<string, string> = {
    forest: 'bg-forest',
    brass: 'bg-brass',
    clay: 'bg-clay',
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-paper-3">
      <motion.div
        className={cn('h-full rounded-full', colors[accent] ?? colors.forest)}
        initial={{ width: 0 }}
        animate={{ width: `${ratio * 100}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

export const compactValue = compactMoney;
