import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useActivity, useClerkStats, useQueueCounts } from '@/lib/hooks';
import { dateTime, money, relative } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import { Panel, Skeleton, StatusPill } from '@/components/ui/primitives';

export function ActivityPage() {
  const activity = useActivity();
  const stats = useClerkStats();
  const counts = useQueueCounts();

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Activity"
        description="A running record of applications moving through the pass office."
      />

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line/70 sm:grid-cols-4">
        <Tile label="Open queue" value={counts.data?.PENDING_REVIEW ?? '—'} />
        <Tile label="Approved today" value={stats.data?.approvedToday ?? '—'} />
        <Tile label="Issued today" value={stats.data?.completedToday ?? '—'} />
        <Tile label="Average decision" value={stats.data ? `${stats.data.averageDecisionHours.toFixed(1)} h` : '—'} />
      </div>

      <Panel className="mt-7 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-[18px]">Recent applications</h2>
          <Link to="/console" className="inline-flex items-center gap-1 text-[11.5px] font-medium text-forest hover:underline">
            Open queue
            <ArrowRight className="size-3" />
          </Link>
        </div>

        {activity.isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <ul className="divide-y divide-line/70">
            {(activity.data ?? []).map((item) => (
              <li key={item.reference} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12.5px] font-medium text-ink">{item.holder}</p>
                  <p className="truncate text-[11px] text-muted">
                    <span className="u-code">{item.reference}</span> · {item.passType}
                  </p>
                </div>
                <p className="hidden text-[11.5px] text-muted sm:block">{dateTime(item.at)}</p>
                <p className="hidden w-20 text-right text-[12px] tabular-nums text-ink-2 md:block">{money(item.amount)}</p>
                <StatusPill status={item.status} />
                <p className="text-[10.5px] text-muted sm:hidden">{relative(item.at)}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="bg-paper-2 px-5 py-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1.5 font-display text-[26px] leading-none tracking-[-0.03em] text-ink">{value}</p>
    </div>
  );
}
