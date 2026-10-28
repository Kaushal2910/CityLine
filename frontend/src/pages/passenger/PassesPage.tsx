import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Ticket } from 'lucide-react';
import { useCurrentPass, usePasses } from '@/lib/hooks';
import { dateShort } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import { PassTicket } from '@/components/PassTicket';
import { Button, EmptyState, Panel, Skeleton, StatusPill } from '@/components/ui/primitives';
import { cn } from '@/lib/cn';

export function PassesPage() {
  const navigate = useNavigate();
  const current = useCurrentPass();
  const passes = usePasses();

  const history = (passes.data ?? []).filter((pass) => pass.id !== current.data?.id);

  return (
    <div>
      <PageHeader
        eyebrow="Travel documents"
        title="My passes"
        description="Every pass issued to your account, with the current term at the top. Show the QR at the door."
        actions={
          <Button onClick={() => navigate(current.data ? `/renew?pass=${current.data.id}` : '/renew')} iconRight={<ArrowRight className="size-4" />}>
            {current.data ? 'Renew current pass' : 'Apply for a pass'}
          </Button>
        }
      />

      {current.isLoading ? (
        <Skeleton className="h-[268px] w-full rounded-lg" />
      ) : current.data ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="u-label">Current term</p>
            <Link
              to={`/passes/${current.data.id}`}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-forest hover:underline"
            >
              Open pass
              <ArrowUpRight className="size-3" />
            </Link>
          </div>
          <PassTicket pass={current.data} />
        </section>
      ) : (
        <Panel>
          <EmptyState
            icon={<Ticket className="size-6" strokeWidth={1.4} />}
            title="No pass on file"
            description="Apply for a season pass and it will appear here the moment it is issued."
            action={<Button onClick={() => navigate('/renew')}>Apply for a pass</Button>}
          />
        </Panel>
      )}

      <section className="mt-10">
        <div className="flex items-end justify-between pb-3">
          <h2 className="font-display text-[20px] text-ink">Pass history</h2>
          <p className="text-[11.5px] text-muted">{history.length} previous {history.length === 1 ? 'term' : 'terms'}</p>
        </div>

        <Panel className="overflow-hidden">
          {passes.isLoading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : history.length === 0 ? (
            <p className="px-5 py-10 text-center text-[12.5px] text-muted">Past terms will be archived here.</p>
          ) : (
            <ul className="divide-y divide-line/70">
              {history.map((pass) => (
                <li key={pass.id}>
                  <Link to={`/passes/${pass.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-paper/50">
                    <span className={cn('h-9 w-[3px] shrink-0 rounded-full', accentClass(pass.route.accent))} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-ink">
                        {pass.passType.name}
                        <span className="ml-2 font-normal text-muted">{pass.route.code}</span>
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-muted">
                        {pass.route.origin} → {pass.route.destination}
                      </p>
                    </div>
                    <div className="hidden text-right sm:block">
                      <p className="text-[11px] text-muted">Valid</p>
                      <p className="text-[11.5px] text-ink-2">
                        {dateShort(pass.validFrom)} – {dateShort(pass.validTo)}
                      </p>
                    </div>
                    <StatusPill status={pass.status} />
                    <ArrowRight className="size-3.5 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </section>
    </div>
  );
}

function accentClass(accent: string) {
  if (accent === 'brass') return 'bg-brass';
  if (accent === 'clay') return 'bg-clay';
  return 'bg-forest';
}
