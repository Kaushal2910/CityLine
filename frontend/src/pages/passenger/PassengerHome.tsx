import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, CalendarClock, Clock3, Ticket } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { useCurrentPass, useRenewals, useSummary } from '@/lib/hooks';
import { dateFull, dateShort, money, relative } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import { ExpiryRing, PassTicket } from '@/components/PassTicket';
import { Button, EmptyState, Panel, Skeleton, StatusPill } from '@/components/ui/primitives';

export function PassengerHome() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const passQuery = useCurrentPass();
  const summaryQuery = useSummary();
  const renewalsQuery = useRenewals();

  const pass = passQuery.data ?? null;
  const summary = summaryQuery.data;
  const renewals = renewalsQuery.data ?? [];
  const pending = renewals.find((item) => item.status === 'PENDING_REVIEW' || item.status === 'APPROVED');
  const loading = passQuery.isLoading || summaryQuery.isLoading;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.fullName.split(' ')[0] ?? 'rider';

  const termDays = pass
    ? Math.max(1, Math.round((new Date(pass.validTo).getTime() - new Date(pass.validFrom).getTime()) / 86_400_000))
    : 30;

  const description = (() => {
    if (pending) return `Application ${pending.reference} is ${pending.status === 'APPROVED' ? 'approved and waiting for payment' : 'with our verification desk'}.`;
    if (pass && pass.daysRemaining <= 7)
      return `Your ${pass.passType.name.toLowerCase()} ends ${dateShort(pass.validTo)} — ${pass.daysRemaining} ${pass.daysRemaining === 1 ? 'day' : 'days'} from today.`;
    if (pass) return `Your ${pass.passType.name.toLowerCase()} is valid until ${dateFull(pass.validTo)}.`;
    return 'You do not have an active pass yet. Applying takes about three minutes.';
  })();

  return (
    <div>
      <PageHeader
        eyebrow={dateFull(new Date().toISOString())}
        title={`${greeting}, ${firstName}.`}
        description={description}
        actions={
          <Button
            onClick={() => navigate(pass ? `/renew?pass=${pass.id}` : '/renew')}
            iconRight={<ArrowRight className="size-4" />}
          >
            {pass ? 'Renew pass' : 'Apply for a pass'}
          </Button>
        }
      />

      {pending && (
        <Link
          to={`/applications/${pending.id}`}
          className="group mb-6 flex items-center gap-3 rounded-md border border-brass/30 bg-brass/[0.07] px-4 py-3 transition-colors hover:bg-brass/[0.1]"
        >
          <Clock3 className="size-4 shrink-0 text-brass" strokeWidth={1.7} />
          <p className="min-w-0 flex-1 text-[12.5px] text-ink-2">
            <span className="font-medium text-ink">{pending.status === 'APPROVED' ? 'Approved — finish payment' : 'In verification'}</span>
            <span className="mx-2 text-muted">·</span>
            {pending.passType.name} for {pending.durationLabel.toLowerCase()}
            <span className="mx-2 text-muted">·</span>
            <span className="text-muted">submitted {relative(pending.createdAt)}</span>
          </p>
          <ArrowUpRight className="size-4 shrink-0 text-brass transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </Link>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          {loading ? (
            <Skeleton className="h-[268px] w-full rounded-lg" />
          ) : pass ? (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <PassTicket pass={pass} />
            </motion.div>
          ) : (
            <Panel>
              <EmptyState
                icon={<Ticket className="size-6" strokeWidth={1.4} />}
                title="No active pass on file"
                description="Choose a route, a term and a concession. We will calculate the fare before you pay."
                action={<Button onClick={() => navigate('/renew')}>Apply for your first pass</Button>}
              />
            </Panel>
          )}

          <Panel>
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-display text-[17px] text-ink">Recent activity</h2>
              <Link to="/applications" className="text-[11.5px] font-medium text-forest underline decoration-brass/40 underline-offset-4 hover:decoration-brass">
                All applications
              </Link>
            </div>

            {renewalsQuery.isLoading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-4/5" />
              </div>
            ) : renewals.length === 0 ? (
              <p className="px-5 py-8 text-center text-[12.5px] text-muted">No applications yet. Your renewal history will appear here.</p>
            ) : (
              <ul className="divide-y divide-line/70">
                {renewals.slice(0, 3).map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/applications/${item.id}`}
                      className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-paper/50"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-medium text-ink">
                          {item.passType.name} <span className="font-normal text-muted">· {item.durationLabel}</span>
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-muted">
                          {item.reference} · {relative(item.createdAt)}
                        </p>
                      </div>
                      <span className="hidden w-[68px] shrink-0 text-right tabular-nums text-[12.5px] text-ink-2 sm:block">
                        {money(item.totalAmount)}
                      </span>
                      <span className="flex w-[86px] shrink-0 justify-end sm:w-[104px]">
                        <StatusPill status={item.status} />
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="min-w-0 space-y-6">
          <Panel className="p-5">
            <p className="u-label">Current term</p>
            {loading ? (
              <div className="mt-4 flex items-center gap-4">
                <Skeleton className="size-[120px] rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            ) : pass ? (
              <>
                <div className="mt-4 flex items-center gap-5">
                  <ExpiryRing days={pass.daysRemaining} total={termDays} size={116} />
                  <div className="space-y-1">
                    <p className="font-display text-[17px] leading-tight text-ink">Expires {dateShort(pass.validTo)}</p>
                    <p className="text-[11.5px] leading-relaxed text-muted">
                      {pass.daysRemaining <= 7
                        ? 'Renew now to keep your concession rate locked in.'
                        : 'Renew any time; your new term begins the day after this one.'}
                    </p>
                  </div>
                </div>
                <Button
                  block
                  className="mt-5"
                  onClick={() => navigate(`/renew?pass=${pass.id}`)}
                  iconRight={<ArrowRight className="size-4" />}
                >
                  Renew this pass
                </Button>
                <Link
                  to={`/passes/${pass.id}`}
                  className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] font-medium text-ink-2 hover:text-forest"
                >
                  View digital pass
                  <ArrowUpRight className="size-3" />
                </Link>
              </>
            ) : (
              <div className="mt-4 space-y-4">
                <p className="text-[12.5px] leading-relaxed text-muted">
                  No active term. Apply once and your pass is issued instantly for general fares.
                </p>
                <Button block onClick={() => navigate('/renew')}>
                  Apply for a pass
                </Button>
              </div>
            )}
          </Panel>

          <Panel>
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-display text-[17px] text-ink">At a glance</h2>
            </div>
            <dl className="divide-y divide-line/70">
              <Row label="Active passes" value={summary?.activePasses ?? '—'} />
              <Row label="In verification" value={summary?.pendingApplications ?? '—'} />
              <Row label="Renewals completed" value={summary?.completedRenewals ?? '—'} />
              <Row label="Spent this year" value={summary ? money(summary.spentThisYear) : '—'} />
            </dl>
          </Panel>

          <div className="rounded-lg border border-forest/15 bg-forest/[0.04] px-5 py-4">
            <div className="flex items-start gap-3">
              <CalendarClock className="mt-0.5 size-4 shrink-0 text-forest" strokeWidth={1.6} />
              <p className="text-[11.5px] leading-relaxed text-ink-2/85">
                Renewing early never costs you days. If your current term runs to {pass ? dateShort(pass.validTo) : 'the 3rd'}, the
                next one starts the following morning.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-5 py-3">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="text-[13px] font-medium tabular-nums text-ink">{value}</dd>
    </div>
  );
}
