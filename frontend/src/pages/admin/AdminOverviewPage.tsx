import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Route as RouteIcon, Users } from 'lucide-react';
import { useActivity, useOverview } from '@/lib/hooks';
import { compactMoney, dateTime, money } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import { AreaChart, Donut, LoadBar } from '@/components/ui/charts';
import { Panel, Skeleton, StatusPill } from '@/components/ui/primitives';

export function AdminOverviewPage() {
  const overview = useOverview();
  const activity = useActivity();
  const data = overview.data;

  const trend = data?.trend ?? [];
  const peakRevenue = Math.max(1, ...trend.map((point) => point.revenue));
  const maxRoute = Math.max(1, ...(data?.routeLoad.map((route) => route.passes) ?? [1]));

  return (
    <div>
      <PageHeader
        eyebrow="Pass office · operations"
        title="Network overview"
        description="Collections, pass mix and queue health across the CityLine network."
        actions={
          <Link
            to="/console"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-forest underline decoration-brass/40 underline-offset-4 hover:decoration-brass"
          >
            Review queue
            <ArrowUpRight className="size-3.5" />
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line/70 lg:grid-cols-4">
        <Kpi
          label="Revenue this month"
          value={data ? money(data.revenueThisMonth) : '—'}
          meta={data ? `${money(data.revenueLifetime)} lifetime` : undefined}
          loading={overview.isLoading}
        />
        <Kpi
          label="Active passes"
          value={data ? data.activePasses.toLocaleString('en-IN') : '—'}
          meta={data ? `${data.expiringSoon} expire within 7 days` : undefined}
          loading={overview.isLoading}
        />
        <Kpi
          label="Awaiting review"
          value={data ? data.pendingReview.toLocaleString('en-IN') : '—'}
          meta={data ? `${data.approvalRate}% approval rate` : undefined}
          loading={overview.isLoading}
        />
        <Kpi
          label="Registered passengers"
          value={data ? data.totalPassengers.toLocaleString('en-IN') : '—'}
          meta="Across all pass types"
          loading={overview.isLoading}
        />
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Panel className="p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="u-label">Collections</p>
              <h2 className="mt-1 font-display text-[20px] text-ink">Last six months</h2>
            </div>
            <div className="text-right">
              <p className="text-[10.5px] uppercase tracking-[0.12em] text-muted">Peak month</p>
              <p className="font-display text-[20px] leading-tight text-ink">{compactMoney(peakRevenue)}</p>
            </div>
          </div>
          {overview.isLoading ? (
            <Skeleton className="mt-6 h-[200px] w-full" />
          ) : (
            <div className="mt-4">
              <AreaChart data={trend.map((point) => ({ label: point.label, value: point.revenue }))} height={210} />
            </div>
          )}
          <div className="mt-4 grid grid-cols-3 gap-4 border-t border-line pt-4 sm:grid-cols-6">
            {trend.map((point) => (
              <div key={point.month}>
                <p className="text-[10px] uppercase tracking-[0.12em] text-muted">{point.label}</p>
                <p className="mt-0.5 text-[11.5px] tabular-nums text-ink">{point.renewals} passes</p>
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel className="p-6">
            <p className="u-label">Product mix</p>
            <h2 className="mt-1 font-display text-[20px] text-ink">Revenue by pass type</h2>
            {overview.isLoading || !data ? (
              <Skeleton className="mt-6 h-[150px] w-full" />
            ) : data.passTypeMix.length === 0 ? (
              <p className="mt-6 text-[12.5px] text-muted">No completed renewals yet.</p>
            ) : (
              <div className="mt-6">
                <Donut
                  slices={data.passTypeMix.map((slice, index) => ({
                    label: slice.name,
                    value: slice.count,
                    color: ['#16352b', '#a98537', '#97432f', '#7b7565'][index % 4],
                  }))}
                  centerValue={String(data.passTypeMix.reduce((sum, slice) => sum + slice.count, 0))}
                  centerLabel="passes"
                />
              </div>
            )}
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-forest" strokeWidth={1.6} />
              <h2 className="font-display text-[18px] text-ink">Queue snapshot</h2>
            </div>
            <div className="mt-3 space-y-2.5">
              <QueueRow label="Waiting for verification" value={data?.pendingReview ?? 0} tone="brass" />
              <QueueRow label="Expiring within 7 days" value={data?.expiringSoon ?? 0} tone="clay" />
              <QueueRow label="Passes in circulation" value={data?.activePasses ?? 0} tone="forest" />
            </div>
            <Link
              to="/console"
              className="mt-4 inline-flex items-center gap-1.5 border-t border-line pt-4 text-[11.5px] font-medium text-forest hover:underline"
            >
              Go to review queue
              <ArrowRight className="size-3" />
            </Link>
          </Panel>
        </div>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Panel className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="u-label">Demand</p>
              <h2 className="mt-1 font-display text-[20px] text-ink">Passes by route</h2>
            </div>
            <RouteIcon className="size-4 text-muted" strokeWidth={1.6} />
          </div>
          <ul className="mt-5 space-y-3.5">
            {(data?.routeLoad ?? []).slice(0, 6).map((route) => (
              <li key={route.code}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-[12px] text-ink-2">
                    <span className="u-code mr-2 text-[10.5px] text-brass">{route.code}</span>
                    {route.name}
                  </p>
                  <span className="text-[11.5px] tabular-nums text-muted">{route.passes}</span>
                </div>
                <div className="mt-1.5">
                  <LoadBar value={route.passes} max={maxRoute} accent={route.accent} />
                </div>
              </li>
            ))}
            {data && data.routeLoad.length === 0 && <p className="text-[12.5px] text-muted">No live passes yet.</p>}
          </ul>
        </Panel>

        <Panel className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="font-display text-[18px] text-ink">Latest applications</h2>
            <Link to="/console" className="text-[11.5px] font-medium text-forest hover:underline">
              View all
            </Link>
          </div>
          <ul className="divide-y divide-line/70">
            {(activity.data ?? []).slice(0, 6).map((item) => (
              <li key={item.reference} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-ink">{item.holder}</p>
                  <p className="truncate text-[10.5px] text-muted">{dateTime(item.at)}</p>
                </div>
                <StatusPill status={item.status} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function Kpi({
  label,
  value,
  meta,
  loading,
}: {
  label: string;
  value: string;
  meta?: string;
  loading?: boolean;
}) {
  return (
    <div className="bg-paper-2 px-5 py-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-24" />
      ) : (
        <p className="mt-2 font-display text-[27px] leading-none tracking-[-0.03em] text-ink">{value}</p>
      )}
      {meta && <p className="mt-1.5 text-[10.5px] text-muted">{meta}</p>}
    </div>
  );
}

function QueueRow({ label, value, tone }: { label: string; value: number; tone: 'brass' | 'clay' | 'forest' }) {
  const colors = { brass: 'bg-brass', clay: 'bg-clay', forest: 'bg-forest' };
  return (
    <div className="flex items-center gap-2.5">
      <span className={`size-1.5 rounded-full ${colors[tone]}`} />
      <p className="flex-1 text-[12px] text-ink-2">{label}</p>
      <p className="text-[12.5px] tabular-nums text-ink">{value}</p>
    </div>
  );
}
