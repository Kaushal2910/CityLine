import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, Inbox, Search } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useClerkStats, useDecide, usePassTypes, useQueue, useQueueCounts } from '@/lib/hooks';
import { dateTime, money, relative, titleCase } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Input,
  KeyValue,
  Panel,
  Select,
  Skeleton,
  StatusPill,
} from '@/components/ui/primitives';
import { Sheet, Tabs, useToast } from '@/components/ui/overlays';
import { cn } from '@/lib/cn';
import type { RenewalStatus } from '@/lib/types';

type Tab = RenewalStatus | 'ALL';

export function ClerkQueuePage() {
  const [tab, setTab] = useState<Tab>('PENDING_REVIEW');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [passTypeId, setPassTypeId] = useState<number | undefined>();
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search), 320);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(0);
  }, [tab, debounced, passTypeId]);

  const queue = useQueue({ status: tab, passTypeId, q: debounced, page, size: 10 });
  const counts = useQueueCounts();
  const stats = useClerkStats();
  const passTypes = usePassTypes();

  const rows = queue.data?.content ?? [];

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Review queue"
        description="Verify concession documents, approve or decline. Oldest applications are shown first."
      />

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line/70 sm:grid-cols-4">
        <Stat label="Awaiting review" value={stats.data?.pendingReview ?? '—'} loading={stats.isLoading} />
        <Stat label="Approved today" value={stats.data?.approvedToday ?? '—'} loading={stats.isLoading} />
        <Stat label="Declined today" value={stats.data?.declinedToday ?? '—'} loading={stats.isLoading} />
        <Stat
          label="Average decision"
          value={stats.data ? `${stats.data.averageDecisionHours.toFixed(1)} h` : '—'}
          loading={stats.isLoading}
        />
      </div>

      <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          items={[
            { value: 'PENDING_REVIEW', label: 'In verification', count: counts.data?.PENDING_REVIEW },
            { value: 'APPROVED', label: 'Approved', count: counts.data?.APPROVED },
            { value: 'COMPLETED', label: 'Issued', count: counts.data?.COMPLETED },
            { value: 'REJECTED', label: 'Declined', count: counts.data?.REJECTED },
            { value: 'ALL', label: 'All', count: counts.data?.ALL },
          ]}
          value={tab}
          onChange={(value) => setTab(value as Tab)}
          className="min-w-0 flex-1"
        />

        <div className="flex items-center gap-2">
          <div className="relative w-full lg:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, email or reference"
              className="h-9 pl-8 text-[12.5px]"
              aria-label="Search applications"
            />
          </div>
          <Select
            value={passTypeId ?? ''}
            onChange={(event) => setPassTypeId(event.target.value ? Number(event.target.value) : undefined)}
            className="h-9 w-[132px] text-[12.5px]"
            aria-label="Filter by pass type"
          >
            <option value="">All types</option>
            {passTypes.data?.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-4">
        {queue.isLoading ? (
          <Panel className="space-y-3 p-5">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </Panel>
        ) : rows.length === 0 ? (
          <Panel>
            <EmptyState
              icon={<Inbox className="size-6" strokeWidth={1.4} />}
              title="Queue is clear"
              description="No applications match this view. New submissions appear here within seconds."
            />
          </Panel>
        ) : (
          <Panel className="overflow-hidden">
            <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_auto_auto_auto] gap-4 border-b border-line bg-paper/50 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted lg:grid">
              <span>Applicant</span>
              <span>Pass & route</span>
              <span>Submitted</span>
              <span className="text-right">Amount</span>
              <span />
            </div>
            <ul className="divide-y divide-line/70">
              {rows.map((row) => {
                const stale = Date.now() - new Date(row.createdAt).getTime() > 36 * 3600 * 1000;
                return (
                  <li key={row.id}>
                    <button
                      onClick={() => setSelectedId(row.id)}
                      className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-3.5 text-left transition-colors hover:bg-paper/50 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_auto_auto_auto]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar name={row.applicant.fullName} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium text-ink">{row.applicant.fullName}</p>
                          <p className="truncate text-[11px] text-muted">
                            <span className="u-code">{row.reference}</span>
                          </p>
                        </div>
                      </div>

                      <div className="hidden min-w-0 lg:block">
                        <p className="truncate text-[12px] text-ink-2">{row.passType.name}</p>
                        <p className="truncate text-[11px] text-muted">
                          {row.route.code} · {row.durationLabel}
                        </p>
                      </div>

                      <div className="hidden text-right lg:block">
                        <p className={cn('text-[11.5px]', stale && row.status === 'PENDING_REVIEW' ? 'text-clay' : 'text-ink-2')}>
                          {relative(row.createdAt)}
                        </p>
                        <p className="text-[10.5px] text-muted">{dateTime(row.createdAt).split(',')[1]}</p>
                      </div>

                      <p className="text-right text-[12.5px] tabular-nums text-ink">{money(row.totalAmount)}</p>

                      <div className="flex items-center justify-end gap-3">
                        <StatusPill status={row.status} className="hidden sm:inline-flex" />
                        <ArrowRight className="size-3.5 text-muted" />
                      </div>

                      <div className="col-span-2 flex items-center gap-2 lg:hidden">
                        <StatusPill status={row.status} />
                        <span className="text-[11px] text-muted">
                          {row.route.code} · {relative(row.createdAt)}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
      </div>

      {queue.data && queue.data.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-[11.5px] text-muted">
            Showing {queue.data.page * queue.data.size + 1}–
            {Math.min((queue.data.page + 1) * queue.data.size, queue.data.totalElements)} of {queue.data.totalElements}
          </p>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage((value) => value - 1)} iconLeft={<ArrowLeft className="size-3.5" />}>
              Previous
            </Button>
            <Button size="sm" variant="secondary" disabled={queue.data.last} onClick={() => setPage((value) => value + 1)} iconRight={<ArrowRight className="size-3.5" />}>
              Next
            </Button>
          </div>
        </div>
      )}

      <ReviewSheet id={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}

function Stat({ label, value, loading }: { label: string; value: number | string; loading?: boolean }) {
  return (
    <div className="bg-paper-2 px-5 py-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
      {loading ? <Skeleton className="mt-2 h-7 w-12" /> : <p className="mt-1.5 font-display text-[26px] leading-none tracking-[-0.03em] text-ink">{value}</p>}
    </div>
  );
}

function ReviewSheet({ id, onClose }: { id: number | null; onClose: () => void }) {
  const toast = useToast();
  const decide = useDecide();
  const [mode, setMode] = useState<'view' | 'decline'>('view');
  const [remark, setRemark] = useState('');

  const detail = useQuery({
    queryKey: ['queue', 'detail', id],
    queryFn: () => api.queueDetail(id as number),
    enabled: id !== null,
  });

  useEffect(() => {
    if (id === null) {
      setMode('view');
      setRemark('');
    }
  }, [id]);

  const submit = async (approve: boolean) => {
    if (!id) return;
    try {
      await decide.mutateAsync({ id, approve, remark: approve ? 'Documents verified against concession criteria.' : remark });
      toast.push({
        tone: approve ? 'success' : 'info',
        title: approve ? 'Application approved' : 'Application declined',
        description: approve ? 'The applicant can now pay and collect the pass.' : 'The applicant has been notified with your reason.',
      });
      onClose();
    } catch (caught) {
      toast.push({
        tone: 'error',
        title: 'Could not record the decision',
        description: caught instanceof ApiError ? caught.message : 'Please try again.',
      });
    }
  };

  const data = detail.data;
  const actionable = data?.status === 'PENDING_REVIEW';

  return (
    <Sheet
      open={id !== null}
      onClose={onClose}
      eyebrow={data ? data.reference : 'Application'}
      title={data ? data.applicant.fullName : 'Loading application'}
      width="max-w-[600px]"
      footer={
        actionable ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] text-muted">Decisions are logged against your account.</p>
            <div className="flex gap-2">
              <Button variant="danger" onClick={() => (mode === 'decline' ? submit(false) : setMode('decline'))} loading={mode === 'decline' && decide.isPending}>
                {mode === 'decline' ? 'Confirm decline' : 'Decline'}
              </Button>
              <Button onClick={() => submit(true)} loading={mode === 'view' && decide.isPending} iconLeft={<Check className="size-4" />}>
                Approve
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-[11.5px] text-muted">This application is {data?.statusLabel.toLowerCase()}. No further action is needed.</p>
        )
      }
    >
      {detail.isLoading || !data ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <Avatar name={data.applicant.fullName} size="lg" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-ink">{data.applicant.email}</p>
              <p className="text-[11.5px] text-muted">{data.contactPhone ?? data.applicant.phone ?? 'No phone on file'}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <Badge tone="neutral">{titleCase(data.applicant.role)}</Badge>
                <StatusPill status={data.status} />
              </div>
            </div>
          </div>

          <div className="rounded-md border border-line bg-paper px-4 py-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Declared document</p>
            <p className="mt-1 text-[12.5px] font-medium text-ink">{data.documentName ?? 'None required'}</p>
            {data.passengerNote && <p className="mt-2 text-[11.5px] leading-relaxed text-muted">“{data.passengerNote}”</p>}
          </div>

          <dl className="divide-y divide-line/60">
            <KeyValue label="Pass type" value={data.passType.name} />
            <KeyValue label="Route" value={`${data.route.code} · ${data.route.origin} → ${data.route.destination}`} />
            <KeyValue label="Term" value={data.durationLabel} />
            <KeyValue label="Existing pass" value={data.passNumber ?? 'First application'} />
            <KeyValue label="Submitted" value={dateTime(data.createdAt)} />
            <KeyValue label="Fare" value={money(data.totalAmount)} />
            {data.concessionAmount > 0 && <KeyValue label="Concession applied" value={`− ${money(data.concessionAmount)}`} />}
          </dl>

          {data.status === 'COMPLETED' && data.payment && (
            <div className="rounded-md border border-forest/20 bg-forest/[0.04] px-4 py-3">
              <p className="text-[11.5px] text-ink-2">
                Paid {money(data.payment.amount)} by {titleCase(data.payment.method)} · {dateTime(data.payment.paidAt)}
              </p>
            </div>
          )}

          {data.decisionRemark && data.status !== 'PENDING_REVIEW' && (
            <div className={cn('rounded-md border px-4 py-3', data.status === 'REJECTED' ? 'border-clay/25 bg-clay/[0.05]' : 'border-line bg-paper')}>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Decision note</p>
              <p className="mt-1 text-[12px] leading-relaxed text-ink-2">{data.decisionRemark}</p>
              {data.decidedBy && <p className="mt-1.5 text-[10.5px] text-muted">by {data.decidedBy}</p>}
            </div>
          )}

          {mode === 'decline' && actionable && (
            <div className="space-y-2">
              <label htmlFor="remark" className="text-[12px] font-medium text-ink-2">
                Reason for declining
              </label>
              <textarea
                id="remark"
                value={remark}
                onChange={(event) => setRemark(event.target.value)}
                rows={3}
                className="w-full rounded-md border border-clay/40 bg-paper-2 px-3.5 py-2.5 text-[12.5px] focus:border-clay focus:outline-none focus:ring-[3px] focus:ring-clay/10"
                placeholder="Explain what the applicant needs to correct."
              />
              <p className="text-[10.5px] text-muted">This note is sent to the applicant.</p>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
