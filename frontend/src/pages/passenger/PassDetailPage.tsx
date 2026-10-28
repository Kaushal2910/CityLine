import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Printer } from 'lucide-react';
import { usePass } from '@/lib/hooks';
import { dateFull, dateShort } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import { PassTicket } from '@/components/PassTicket';
import { Button, KeyValue, Panel, Skeleton, StatusPill } from '@/components/ui/primitives';

export function PassDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const passId = Number(id);
  const query = usePass(passId);

  if (query.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-[268px] w-full rounded-lg" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="py-16 text-center">
        <h1 className="font-display text-2xl">Pass not found</h1>
        <p className="mt-2 text-[13px] text-muted">It may belong to another account, or the link is out of date.</p>
        <Button className="mt-5" variant="secondary" onClick={() => navigate('/passes')}>
          Back to passes
        </Button>
      </div>
    );
  }

  const pass = query.data;

  return (
    <div className="space-y-8">
      <div className="no-print">
        <PageHeader
          eyebrow="Digital pass"
          title={pass.passNumber}
          description={`Issued ${dateFull(pass.issuedAt)} · valid until ${dateFull(pass.validTo)}`}
          actions={
            <>
              <Button variant="secondary" size="md" onClick={() => window.print()} iconLeft={<Printer className="size-4" />}>
                Print
              </Button>
              <Button onClick={() => navigate(`/renew?pass=${pass.id}`)} iconRight={<ArrowRight className="size-4" />}>
                Renew
              </Button>
            </>
          }
        />
      </div>

      <div className="max-w-3xl print-pass">
        <PassTicket pass={pass} />
      </div>

      <div className="grid max-w-3xl gap-6 sm:grid-cols-2">
        <Panel className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[17px]">Validity</h2>
            <StatusPill status={pass.status} />
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-paper-3">
            <div
              className="h-full rounded-full bg-forest transition-[width] duration-700"
              style={{ width: `${pass.progressPercent}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-muted">
            <span>{dateShort(pass.validFrom)}</span>
            <span>{dateShort(pass.validTo)}</span>
          </div>
          <p className="mt-4 text-[12.5px] text-ink-2">
            {pass.daysRemaining > 0 ? `${pass.daysRemaining} days remaining` : 'This term has ended'}
          </p>
        </Panel>

        <Panel className="p-5">
          <h2 className="font-display text-[17px]">Pass details</h2>
          <dl className="mt-2 divide-y divide-line/60">
            <KeyValue label="Holder" value={pass.holderName} />
            <KeyValue label="Pass type" value={pass.passType.name} />
            <KeyValue label="Route" value={`${pass.route.code} · zone ${pass.route.zone}`} />
            <KeyValue label="Distance" value={`${pass.route.distanceKm} km`} />
            <KeyValue label="Concession" value={pass.passType.concessionPercent > 0 ? `${Math.round(pass.passType.concessionPercent * 100)}%` : 'Standard'} />
            <KeyValue label="Pass number" value={pass.passNumber} mono />
          </dl>
        </Panel>
      </div>

      <div className="no-print max-w-3xl">
        <Button variant="ghost" onClick={() => navigate('/passes')} iconLeft={<ArrowLeft className="size-4" />}>
          All passes
        </Button>
      </div>
    </div>
  );
}
