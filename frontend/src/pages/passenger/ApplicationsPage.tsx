import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, FileText } from 'lucide-react';
import { useRenewals } from '@/lib/hooks';
import { dateShort, money, relative } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import { Button, EmptyState, Panel, Skeleton, StatusPill } from '@/components/ui/primitives';
import { Tabs } from '@/components/ui/overlays';

type Filter = 'ALL' | 'PENDING_REVIEW' | 'APPROVED' | 'COMPLETED' | 'CLOSED';

export function ApplicationsPage() {
  const navigate = useNavigate();
  const query = useRenewals();
  const [filter, setFilter] = useState<Filter>('ALL');

  const renewals = query.data ?? [];

  const counts = useMemo(() => {
    const closed = renewals.filter((item) => ['REJECTED', 'CANCELLED', 'EXPIRED'].includes(item.status)).length;
    return {
      ALL: renewals.length,
      PENDING_REVIEW: renewals.filter((item) => item.status === 'PENDING_REVIEW').length,
      APPROVED: renewals.filter((item) => item.status === 'APPROVED').length,
      COMPLETED: renewals.filter((item) => item.status === 'COMPLETED').length,
      CLOSED: closed,
    } as Record<Filter, number>;
  }, [renewals]);

  const visible = renewals.filter((item) => {
    if (filter === 'ALL') return true;
    if (filter === 'CLOSED') return ['REJECTED', 'CANCELLED', 'EXPIRED'].includes(item.status);
    return item.status === filter;
  });

  return (
    <div>
      <PageHeader
        eyebrow="Records"
        title="Applications"
        description="Every renewal you have started, with the fare that was quoted at the time."
        actions={
          <Button onClick={() => navigate('/renew')} iconRight={<ArrowRight className="size-4" />}>
            New renewal
          </Button>
        }
      />

      <Tabs
        items={[
          { value: 'ALL', label: 'All', count: counts.ALL },
          { value: 'PENDING_REVIEW', label: 'In verification', count: counts.PENDING_REVIEW },
          { value: 'APPROVED', label: 'Ready to pay', count: counts.APPROVED },
          { value: 'COMPLETED', label: 'Issued', count: counts.COMPLETED },
          { value: 'CLOSED', label: 'Closed', count: counts.CLOSED },
        ]}
        value={filter}
        onChange={setFilter}
      />

      <div className="mt-5">
        {query.isLoading ? (
          <Panel className="space-y-3 p-5">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </Panel>
        ) : visible.length === 0 ? (
          <Panel>
            <EmptyState
              icon={<FileText className="size-6" strokeWidth={1.4} />}
              title={renewals.length === 0 ? 'No applications yet' : 'Nothing in this view'}
              description={
                renewals.length === 0
                  ? 'Start a renewal and it will be tracked here from submission to pass issuance.'
                  : 'Try a different filter to see the rest of your records.'
              }
              action={
                renewals.length === 0 ? (
                  <Button onClick={() => navigate('/renew')}>Start a renewal</Button>
                ) : (
                  <Button variant="secondary" onClick={() => setFilter('ALL')}>
                    Show all
                  </Button>
                )
              }
            />
          </Panel>
        ) : (
          <Panel className="overflow-hidden">
            <ul className="divide-y divide-line/70">
              {visible.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/applications/${item.id}`}
                    className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-paper/50 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto_auto]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-medium text-ink">{item.passType.name}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted">
                        <span className="u-code">{item.reference}</span> · {item.durationLabel}
                      </p>
                    </div>
                    <div className="hidden min-w-0 sm:block">
                      <p className="truncate text-[12px] text-ink-2">{item.route.code}</p>
                      <p className="truncate text-[11px] text-muted">{item.route.origin} → {item.route.destination}</p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-[12.5px] tabular-nums text-ink">{money(item.totalAmount)}</p>
                      <p className="text-[11px] text-muted">{dateShort(item.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusPill status={item.status} />
                      <ArrowRight className="size-3.5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                    <p className="col-span-2 text-[11px] text-muted sm:hidden">
                      {relative(item.createdAt)} · {money(item.totalAmount)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
}
