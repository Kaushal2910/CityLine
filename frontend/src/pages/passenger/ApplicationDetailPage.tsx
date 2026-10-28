import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Clock3, Download, X, XCircle } from 'lucide-react';
import { useCancelRenewal, usePayRenewal, useRenewal } from '@/lib/hooks';
import { dateFull, dateTime, money, relative, titleCase } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import { Button, KeyValue, Panel, Skeleton, StatusPill } from '@/components/ui/primitives';
import { Modal, Sheet, useToast } from '@/components/ui/overlays';
import { cn } from '@/lib/cn';
import type { Renewal } from '@/lib/types';
import { ApiError } from '@/lib/api';

type Node = { label: string; detail: string; state: 'done' | 'current' | 'upcoming' | 'failed'; time?: string };

function timeline(renewal: Renewal): Node[] {
  const nodes: Node[] = [
    {
      label: 'Application submitted',
      detail: `${renewal.passType.name} · ${renewal.durationLabel}`,
      state: 'done',
      time: dateTime(renewal.createdAt),
    },
  ];

  if (renewal.status === 'CANCELLED') {
    nodes.push({ label: 'Withdrawn', detail: 'You withdrew this application.', state: 'failed', time: dateTime(renewal.decidedAt) });
    return nodes;
  }

  if (renewal.passType.requiresVerification) {
    nodes.push({
      label: 'Document verification',
      detail:
        renewal.status === 'PENDING_REVIEW'
          ? 'With the verification desk'
          : renewal.status === 'REJECTED'
            ? 'Document could not be accepted'
            : `${renewal.documentName ?? 'Document'} accepted`,
      state:
        renewal.status === 'PENDING_REVIEW' ? 'current' : renewal.status === 'REJECTED' ? 'failed' : 'done',
      time: renewal.decidedAt ? dateTime(renewal.decidedAt) : undefined,
    });
  } else {
    nodes.push({
      label: 'Automatic approval',
      detail: 'No concession documents required',
      state: 'done',
      time: dateTime(renewal.createdAt),
    });
  }

  if (renewal.status === 'REJECTED') {
    nodes.push({ label: 'Application declined', detail: renewal.decisionRemark ?? 'Contact the pass office.', state: 'failed', time: dateTime(renewal.decidedAt) });
    return nodes;
  }

  nodes.push({
    label: 'Payment',
    detail:
      renewal.status === 'COMPLETED'
        ? `${money(renewal.totalAmount)} paid by ${titleCase(renewal.payment?.method ?? 'upi')}`
        : renewal.status === 'APPROVED'
          ? 'Waiting for payment'
          : 'Unlocks after verification',
    state: renewal.status === 'COMPLETED' ? 'done' : renewal.status === 'APPROVED' ? 'current' : 'upcoming',
    time: renewal.paidAt ? dateTime(renewal.paidAt) : undefined,
  });

  nodes.push({
    label: renewal.status === 'COMPLETED' ? 'Pass issued' : 'Pass issuance',
    detail:
      renewal.status === 'COMPLETED'
        ? `Active from ${dateFull(renewal.paidAt)}`
        : 'Instant once payment clears',
    state: renewal.status === 'COMPLETED' ? 'done' : 'upcoming',
  });

  return nodes;
}

export function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const query = useRenewal(Number(id));
  const pay = usePayRenewal();
  const cancel = useCancelRenewal();
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [method, setMethod] = useState('UPI');

  if (query.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="py-16 text-center">
        <h1 className="font-display text-2xl">Application not found</h1>
        <Button className="mt-5" variant="secondary" onClick={() => navigate('/applications')}>
          Back to applications
        </Button>
      </div>
    );
  }

  const renewal = query.data;
  const nodes = timeline(renewal);

  const doPay = async () => {
    try {
      const result = await pay.mutateAsync({ id: renewal.id, method });
      setPayOpen(false);
      toast.push({ tone: 'success', title: 'Payment complete', description: `${result.passNumber} is now active.` });
      navigate('/passes');
    } catch (caught) {
      toast.push({
        tone: 'error',
        title: 'Payment did not go through',
        description: caught instanceof ApiError ? caught.message : 'Please try again.',
      });
    }
  };

  const doCancel = async () => {
    try {
      await cancel.mutateAsync(renewal.id);
      setCancelOpen(false);
      toast.push({ tone: 'info', title: 'Application withdrawn' });
    } catch (caught) {
      toast.push({
        tone: 'error',
        title: 'Could not withdraw',
        description: caught instanceof ApiError ? caught.message : 'Please try again.',
      });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Application"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {renewal.reference}
            <StatusPill status={renewal.status} />
          </span>
        }
        description={`Submitted ${relative(renewal.createdAt)} · ${renewal.passType.name} · ${renewal.durationLabel}`}
        actions={
          <Button variant="ghost" onClick={() => navigate('/applications')} iconLeft={<ArrowLeft className="size-4" />}>
            All applications
          </Button>
        }
      />

      {renewal.status === 'REJECTED' && (
        <div className="rounded-md border border-clay/25 bg-clay/[0.05] px-5 py-4">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-clay">Declined</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{renewal.decisionRemark}</p>
          <Button className="mt-3" size="sm" variant="secondary" onClick={() => navigate('/renew')}>
            Start a new application
          </Button>
        </div>
      )}

      {renewal.status === 'APPROVED' && (
        <div className="flex flex-col gap-3 rounded-md border border-brass/30 bg-brass/[0.07] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[12.5px] font-semibold text-ink">Verified — complete payment to activate</p>
            <p className="mt-0.5 text-[11.5px] text-muted">
              {money(renewal.totalAmount)} due. The pass is issued the moment payment clears.
            </p>
          </div>
          <Button size="sm" onClick={() => setPayOpen(true)} iconRight={<ArrowRight className="size-3.5" />}>
            Pay now
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel className="p-6">
            <h2 className="font-display text-[19px]">Progress</h2>
            <ol className="mt-5">
              {nodes.map((node, index) => (
                <li key={node.label} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
                        node.state === 'done' && 'border-forest bg-forest text-paper',
                        node.state === 'current' && 'border-brass bg-brass/10 text-brass',
                        node.state === 'upcoming' && 'border-line bg-paper text-muted',
                        node.state === 'failed' && 'border-clay bg-clay/10 text-clay',
                      )}
                    >
                      {node.state === 'done' && <Check className="size-2.5" strokeWidth={3} />}
                      {node.state === 'current' && <Clock3 className="size-2.5" strokeWidth={2.2} />}
                      {node.state === 'failed' && <X className="size-2.5" strokeWidth={2.6} />}
                      {node.state === 'upcoming' && <span className="text-[8px]">{index + 1}</span>}
                    </span>
                    {index < nodes.length - 1 && <span className="my-1 w-px flex-1 bg-line" />}
                  </div>
                  <div className={cn('pb-6', index === nodes.length - 1 && 'pb-0')}>
                    <p className={cn('text-[12.5px] font-medium', node.state === 'upcoming' ? 'text-muted' : 'text-ink')}>
                      {node.label}
                    </p>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{node.detail}</p>
                    {node.time && <p className="mt-1 text-[10.5px] text-muted/80">{node.time}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel className="p-6">
            <h2 className="font-display text-[19px]">Fare breakdown</h2>
            <dl className="mt-3 divide-y divide-line/60">
              <KeyValue label={`Base fare · ${renewal.durationLabel}`} value={money(renewal.baseFare)} />
              {renewal.concessionAmount > 0 && (
                <KeyValue label="Concession" value={`− ${money(renewal.concessionAmount)}`} />
              )}
              <KeyValue label="Processing fee" value={money(renewal.processingFee)} />
              <KeyValue label="GST" value={money(renewal.taxAmount)} />
            </dl>
            <div className="mt-3 flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-[12px] font-medium text-ink">Total</span>
              <span className="font-display text-[22px] leading-none text-ink">{money(renewal.totalAmount)}</span>
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel className="p-5">
            <h2 className="font-display text-[17px]">Details</h2>
            <dl className="mt-2 divide-y divide-line/60">
              <KeyValue label="Applicant" value={renewal.applicant.fullName} />
              <KeyValue label="Pass type" value={renewal.passType.name} />
              <KeyValue label="Route" value={`${renewal.route.code} · ${renewal.route.origin} → ${renewal.route.destination}`} />
              <KeyValue label="Term" value={renewal.durationLabel} />
              <KeyValue label="Document" value={renewal.documentName ?? 'Not required'} />
              <KeyValue label="Contact" value={renewal.contactPhone ?? '—'} />
              {renewal.passNumber && <KeyValue label="Pass" value={renewal.passNumber} mono />}
            </dl>
            {renewal.passengerNote && (
              <div className="mt-3 rounded border border-line bg-paper px-3.5 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">Your note</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">{renewal.passengerNote}</p>
              </div>
            )}
          </Panel>

          {renewal.payment && (
            <Panel className="p-5">
              <h2 className="font-display text-[17px]">Receipt</h2>
              <dl className="mt-2 divide-y divide-line/60">
                <KeyValue label="Payment reference" value={renewal.payment.reference} mono />
                <KeyValue label="Method" value={titleCase(renewal.payment.method)} />
                <KeyValue label="Paid" value={dateTime(renewal.payment.paidAt)} />
                <KeyValue label="Amount" value={money(renewal.payment.amount)} />
              </dl>
              <Button variant="secondary" block className="mt-4" onClick={() => window.print()} iconLeft={<Download className="size-4" />}>
                Print receipt
              </Button>
            </Panel>
          )}

          {renewal.canCancel && (
            <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-paper-2 px-4 py-3">
              <p className="text-[11.5px] leading-relaxed text-muted">
                Changed your mind? Withdrawing frees the term immediately.
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCancelOpen(true)}
                className="shrink-0 text-clay hover:bg-clay/[0.08] hover:text-clay"
                iconLeft={<XCircle className="size-3.5" />}
              >
                Withdraw
              </Button>
            </div>
          )}
        </div>
      </div>

      <Sheet
        open={payOpen}
        onClose={() => setPayOpen(false)}
        eyebrow={renewal.reference}
        title="Pay for your renewal"
        footer={
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10.5px] uppercase tracking-[0.12em] text-muted">Payable</p>
              <p className="font-display text-[20px] leading-none text-ink">{money(renewal.totalAmount)}</p>
            </div>
            <Button onClick={doPay} loading={pay.isPending} iconRight={<ArrowRight className="size-4" />}>
              Pay now
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          <p className="text-[12.5px] leading-relaxed text-muted">
            Choose how you would like to pay. This demonstration environment does not move real money.
          </p>
          <div className="space-y-2">
            {[
              { id: 'UPI', label: 'UPI', note: 'Google Pay, PhonePe, BHIM' },
              { id: 'CARD', label: 'Card', note: 'Visa, Mastercard, RuPay' },
              { id: 'NETBANKING', label: 'Net banking', note: 'All major banks' },
              { id: 'WALLET', label: 'Wallet', note: 'Paytm, Amazon Pay' },
            ].map((option) => (
              <button
                key={option.id}
                onClick={() => setMethod(option.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-md border px-4 py-3 text-left transition-colors',
                  method === option.id ? 'border-forest/45 bg-forest/[0.045]' : 'border-line hover:border-ink/20',
                )}
              >
                <span className="flex-1">
                  <span className="block text-[12.5px] font-medium text-ink">{option.label}</span>
                  <span className="block text-[10.5px] text-muted">{option.note}</span>
                </span>
                <span className={cn('size-4 rounded-full border', method === option.id ? 'border-[5px] border-forest' : 'border-line')} />
              </button>
            ))}
          </div>
        </div>
      </Sheet>

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Withdraw this application?"
        description="The application will be closed. You can start a new renewal at any time."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCancelOpen(false)}>
              Keep it
            </Button>
            <Button variant="danger" onClick={doCancel} loading={cancel.isPending}>
              Withdraw
            </Button>
          </>
        }
      />
    </div>
  );
}
