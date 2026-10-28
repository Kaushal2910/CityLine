import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  Download,
  Search,
  ShieldCheck,
  Smartphone,
  Ticket,
  Wallet,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/app/auth';
import { useFareConfig, usePass, usePassTypes, useRoutes, queryKeys, usePayRenewal } from '@/lib/hooks';
import { cn } from '@/lib/cn';
import { dateShort, money } from '@/lib/format';
import type { PaymentMethod, Renewal, Receipt, RouteInfo } from '@/lib/types';
import { PageHeader } from '@/components/PageHeader';
import { Button, Field, Input, Panel, Select, Skeleton, Textarea } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/overlays';

type Phase = 'form' | 'payment' | 'submitted' | 'done';

const steps = ['Term', 'Details', 'Review'] as const;

const documentsByType: Record<string, string[]> = {
  STUDENT: ['College ID card (current academic year)', 'Bonafide certificate from institution', 'Fee receipt (current term)'],
  SENIOR: ['Senior citizen card', 'Age proof — Aadhaar', 'Age proof — Passport'],
  ACCESS: ['UDID certificate', 'Disability certificate (state issued)'],
};

export function RenewPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const passId = Number(searchParams.get('pass')) || null;
  const existingPass = usePass(passId ?? 0);

  const passTypes = usePassTypes();
  const routes = useRoutes();
  const fareConfig = useFareConfig();

  const [phase, setPhase] = useState<Phase>('form');
  const [step, setStep] = useState(0);
  const [passTypeId, setPassTypeId] = useState<number | null>(null);
  const [routeId, setRouteId] = useState<number | null>(null);
  const [months, setMonths] = useState(1);
  const [documentName, setDocumentName] = useState('');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [note, setNote] = useState('');
  const [routeQuery, setRouteQuery] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('UPI');
  const [application, setApplication] = useState<Renewal | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initialised = useRef(false);
  const formTop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (step === 0 && !initialised.current) return;
    formTop.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [step]);

  useEffect(() => {
    if (initialised.current) return;
    const pass = existingPass.data;
    if (!pass) return;
    initialised.current = true;
    setPassTypeId(pass.passType.id);
    setRouteId(pass.route.id);
    setPhone((current) => current || user?.phone || '');
  }, [existingPass.data, user?.phone]);

  const durations = fareConfig.data?.allowedDurations ?? [1, 3, 6, 12];

  const quoteQueries = useQueries({
    queries: durations.map((duration) => ({
      queryKey: queryKeys.quote(passTypeId ?? 0, routeId ?? 0, duration),
      queryFn: () => api.fareQuote(passTypeId as number, routeId as number, duration),
      enabled: Boolean(passTypeId && routeId),
      staleTime: 60_000,
    })),
  });

  const quote = quoteQueries[durations.indexOf(months)]?.data;
  const quoteLoading = quoteQueries.some((query) => query.isLoading);
  const selectedType = passTypes.data?.find((type) => type.id === passTypeId);
  const selectedRoute = routes.data?.find((route) => route.id === routeId);

  const filteredRoutes = useMemo(() => {
    const list = routes.data ?? [];
    const needle = routeQuery.trim().toLowerCase();
    if (!needle) return list;
    return list.filter((route) =>
      [route.code, route.name, route.origin, route.destination].some((value) => value.toLowerCase().includes(needle)),
    );
  }, [routes.data, routeQuery]);

  const validity = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentEnd = existingPass.data ? new Date(existingPass.data.validTo) : null;
    const start = currentEnd && currentEnd >= today ? new Date(currentEnd.getTime() + 86_400_000) : today;
    const end = new Date(start);
    end.setMonth(end.getMonth() + months);
    end.setDate(end.getDate() - 1);
    return { start, end };
  }, [existingPass.data, months]);

  const phoneValid = phone.replace(/\D/g, '').length >= 10;
  const needsDocument = Boolean(selectedType?.requiresVerification);

  const canContinue = (() => {
    if (step === 0) return Boolean(passTypeId && routeId && months);
    if (step === 1) return phoneValid && (!needsDocument || documentName.trim().length > 0);
    return true;
  })();

  const pay = usePayRenewal();

  const submit = async () => {
    setError(null);
    if (!passTypeId || !routeId) return;
    setSubmitting(true);
    try {
      const created = await api.createRenewal({
        passTypeId,
        routeId,
        durationMonths: months,
        busPassId: passId,
        documentName: documentName.trim() || null,
        contactPhone: phone.trim() || null,
        passengerNote: note.trim() || null,
      });
      setApplication(created);
      if (created.status === 'APPROVED') {
        setPhase('payment');
      } else {
        setPhase('submitted');
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.renewals });
      queryClient.invalidateQueries({ queryKey: queryKeys.summary });
    } catch (caught) {
      const message = caught instanceof ApiError ? caught.message : 'We could not submit the application.';
      setError(message);
      toast.push({ tone: 'error', title: 'Submission failed', description: message });
    } finally {
      setSubmitting(false);
    }
  };

  const payNow = async () => {
    if (!application) return;
    try {
      const result = await pay.mutateAsync({ id: application.id, method });
      setReceipt(result);
      setPhase('done');
      toast.push({ tone: 'success', title: 'Pass issued', description: `${result.passNumber} is active from today.` });
    } catch (caught) {
      const message = caught instanceof ApiError ? caught.message : 'Payment could not be completed.';
      toast.push({ tone: 'error', title: 'Payment failed', description: message });
    }
  };

  if (phase === 'done' && receipt) {
    return <SuccessView receipt={receipt} />;
  }

  if (phase === 'submitted' && application) {
    return <SubmittedView application={application} />;
  }

  return (
    <div>
      <PageHeader
        eyebrow={existingPass.data ? `Pass ${existingPass.data.passNumber}` : 'New pass'}
        title={phase === 'payment' ? 'Complete payment' : 'Renew your pass'}
        description={
          phase === 'payment'
            ? 'Your application is verified. Pay now and the pass is issued immediately.'
            : 'Choose your term, confirm the details, and review the fare before anything is charged.'
        }
        actions={
          phase === 'form' && (
            <Button variant="ghost" onClick={() => navigate(-1)} iconLeft={<ArrowLeft className="size-4" />}>
              Back
            </Button>
          )
        }
      />

      {phase === 'form' && <Stepper step={step} />}

      <div ref={formTop} className="mt-8 grid scroll-mt-24 grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_336px]">
        <div className="min-w-0">
          {phase === 'payment' && application ? (
            <>
              <PaymentStep application={application} method={method} onMethod={setMethod} />
              <div className="mt-6 flex items-center justify-between gap-3">
                <Button variant="ghost" onClick={() => navigate(`/applications/${application.id}`)}>
                  View application
                </Button>
                <Button onClick={payNow} loading={pay.isPending} iconRight={<ArrowRight className="size-4" />}>
                  Pay {money(application.totalAmount)}
                </Button>
              </div>
            </>
          ) : (
            <>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-6"
                >
                  {step === 0 && (
                    <>
                      <Panel className="p-5">
                        <div className="flex items-baseline justify-between">
                          <h2 className="font-display text-[19px]">Pass type</h2>
                          <span className="text-[11px] text-muted">Concession applied automatically</span>
                        </div>
                        <div className="mt-4 grid gap-2 sm:grid-cols-2">
                          {passTypes.isLoading && <Skeleton className="h-24 w-full" />}
                          {passTypes.data?.map((type) => {
                            const active = type.id === passTypeId;
                            return (
                              <button
                                key={type.id}
                                type="button"
                                onClick={() => {
                                  setPassTypeId(type.id);
                                  setDocumentName('');
                                }}
                                className={cn(
                                  'relative rounded-md border p-3.5 text-left transition-all duration-200',
                                  active
                                    ? 'border-forest/45 bg-forest/[0.045] shadow-[inset_0_0_0_1px_rgba(22,53,43,0.12)]'
                                    : 'border-line bg-paper hover:border-ink/20 hover:bg-paper-3/40',
                                )}
                                aria-pressed={active}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-[13px] font-semibold text-ink">{type.name}</p>
                                  {active ? (
                                    <span className="flex size-4 items-center justify-center rounded-full bg-forest text-paper">
                                      <Check className="size-2.5" strokeWidth={3} />
                                    </span>
                                  ) : (
                                    <span className="size-4 rounded-full border border-line" />
                                  )}
                                </div>
                                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{type.description}</p>
                                <div className="mt-2.5 flex items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.08em]">
                                  <span className="text-forest">
                                    {type.concessionPercent > 0
                                      ? `${Math.round(type.concessionPercent * 100)}% off`
                                      : 'Standard fare'}
                                  </span>
                                  {type.requiresVerification && <span className="text-brass">· needs verification</span>}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </Panel>

                      <Panel className="overflow-hidden">
                        <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                          <h2 className="font-display text-[19px]">Route</h2>
                          <div className="relative w-full sm:w-60">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
                            <Input
                              value={routeQuery}
                              onChange={(event) => setRouteQuery(event.target.value)}
                              placeholder="Search route or stop"
                              className="h-9 pl-8 text-[12.5px]"
                              aria-label="Search routes"
                            />
                          </div>
                        </div>
                        <div className="min-w-0">
                          {routes.isLoading && (
                            <div className="space-y-2 p-4">
                              <Skeleton className="h-12 w-full" />
                              <Skeleton className="h-12 w-full" />
                              <Skeleton className="h-12 w-full" />
                            </div>
                          )}
                          {filteredRoutes.map((route) => (
                            <RouteRow
                              key={route.id}
                              route={route}
                              selected={route.id === routeId}
                              onSelect={() => setRouteId(route.id)}
                            />
                          ))}
                          {!routes.isLoading && filteredRoutes.length === 0 && (
                            <p className="px-5 py-8 text-center text-[12.5px] text-muted">No routes match “{routeQuery}”.</p>
                          )}
                        </div>
                      </Panel>

                      <Panel className="p-5">
                        <div className="flex items-baseline justify-between">
                          <h2 className="font-display text-[19px]">Validity</h2>
                          <span className="text-[11px] text-muted">Longer terms cost less per month</span>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          {durations.map((duration, index) => {
                            const active = duration === months;
                            const value = quoteQueries[index]?.data;
                            return (
                              <button
                                key={duration}
                                type="button"
                                onClick={() => setMonths(duration)}
                                aria-pressed={active}
                                className={cn(
                                  'rounded-md border px-3 py-3 text-left transition-all duration-200',
                                  active
                                    ? 'border-forest bg-forest text-paper'
                                    : 'border-line bg-paper text-ink hover:border-ink/20',
                                )}
                              >
                                <p className="text-[12.5px] font-semibold">{duration} {duration === 1 ? 'month' : 'months'}</p>
                                <p className={cn('mt-0.5 text-[11px]', active ? 'text-paper/65' : 'text-muted')}>
                                  {value ? money(value.totalAmount) : routeId ? 'Calculating…' : 'Pick route'}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                        <p className="mt-3 text-[11.5px] text-muted">
                          Term runs {dateShort(validity.start.toISOString())} to {dateShort(validity.end.toISOString())}.
                        </p>
                      </Panel>
                    </>
                  )}

                  {step === 1 && (
                    <>
                      {needsDocument && (
                        <Panel className="p-5">
                          <h2 className="font-display text-[19px]">Supporting document</h2>
                          <p className="mt-1 text-[12px] leading-relaxed text-muted">
                            Declare the document you will present at the counter. A verification officer checks it before the
                            pass is issued.
                          </p>
                          <div className="mt-4 space-y-4">
                            <Field label="Document you will present" htmlFor="document">
                              <Select
                                id="document"
                                value={documentName}
                                onChange={(event) => setDocumentName(event.target.value)}
                              >
                                <option value="">Select a document</option>
                                {(documentsByType[selectedType?.code ?? ''] ?? ['Government photo ID']).map((doc) => (
                                  <option key={doc} value={doc}>
                                    {doc}
                                  </option>
                                ))}
                              </Select>
                            </Field>
                            <div className="flex items-start gap-2.5 rounded border border-brass/25 bg-brass/[0.06] px-3.5 py-3">
                              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brass" strokeWidth={1.6} />
                              <p className="text-[11.5px] leading-relaxed text-ink-2/85">
                                Bring the original to Swargate Depot, Desk 2, between 08:00 and 18:00. No uploads are needed.
                              </p>
                            </div>
                          </div>
                        </Panel>
                      )}

                      <Panel className="p-5">
                        <h2 className="font-display text-[19px]">Contact & notes</h2>
                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <Field
                            label="Mobile number"
                            hint="For renewal reminders"
                            htmlFor="phone"
                            error={phone.length > 0 && !phoneValid ? 'Enter at least 10 digits' : undefined}
                          >
                            <Input
                              id="phone"
                              value={phone}
                              onChange={(event) => setPhone(event.target.value)}
                              inputMode="tel"
                              placeholder="+91 98765 43210"
                            />
                          </Field>
                          <Field label="Applicant" hint="From your account" htmlFor="applicant">
                            <Input
                              id="applicant"
                              value={user?.fullName ?? ''}
                              readOnly
                              className="cursor-default border-line/60 bg-paper-3/25 text-ink-2"
                            />
                          </Field>
                        </div>
                        <Field label="Note for the reviewing officer" hint="Optional" htmlFor="note" className="mt-4">
                          <Textarea
                            id="note"
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            placeholder="Anything the desk should know about your concession?"
                            maxLength={400}
                          />
                        </Field>
                      </Panel>
                    </>
                  )}

                  {step === 2 && selectedType && selectedRoute && (
                    <Panel className="overflow-hidden">
                      <div className="border-b border-line px-5 py-4">
                        <h2 className="font-display text-[19px]">Check before you submit</h2>
                        <p className="mt-1 text-[12px] text-muted">
                          {selectedType.requiresVerification
                            ? 'A verification officer reviews concession documents before payment.'
                            : 'No verification needed — you can pay immediately.'}
                        </p>
                      </div>
                      <dl className="divide-y divide-line/70">
                        <ReviewRow label="Pass type" value={selectedType.name} />
                        <ReviewRow label="Route" value={`${selectedRoute.code} · ${selectedRoute.origin} → ${selectedRoute.destination}`} />
                        <ReviewRow label="Validity" value={`${dateShort(validity.start.toISOString())} – ${dateShort(validity.end.toISOString())}`} />
                        <ReviewRow label="Term" value={`${months} ${months === 1 ? 'month' : 'months'}`} />
                        <ReviewRow label="Document" value={documentName || 'Not required'} />
                        <ReviewRow label="Contact" value={phone || '—'} />
                      </dl>
                      {error && (
                        <div className="border-t border-clay/20 bg-clay/[0.05] px-5 py-3 text-[12px] text-clay" role="alert">
                          {error}
                        </div>
                      )}
                    </Panel>
                  )}
                </motion.div>
              </AnimatePresence>

              <div className="mt-6 flex items-center justify-between gap-3">
                <Button
                  variant="ghost"
                  onClick={() => setStep((current) => Math.max(0, current - 1))}
                  disabled={step === 0}
                  iconLeft={<ArrowLeft className="size-4" />}
                >
                  Back
                </Button>

                {step < 2 ? (
                  <Button
                    onClick={() => setStep((current) => current + 1)}
                    disabled={!canContinue}
                    iconRight={<ArrowRight className="size-4" />}
                  >
                    Continue
                  </Button>
                ) : (
                  <Button onClick={submit} loading={submitting} disabled={!canContinue || !quote} iconRight={<ArrowRight className="size-4" />}>
                    {needsDocument ? 'Submit for verification' : 'Submit and continue'}
                  </Button>
                )}
              </div>
            </>
          )}
        </div>

        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <Panel className="overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <p className="u-label">Fare summary</p>
              {selectedRoute ? (
                <div className="mt-2">
                  <p className="u-code text-[10.5px] text-brass">{selectedRoute.code}</p>
                  <p className="mt-0.5 font-display text-[16px] leading-snug text-ink">{selectedRoute.name}</p>
                </div>
              ) : (
                <p className="mt-2 text-[12px] text-muted">Choose a route to see the fare.</p>
              )}
            </div>

            <div className="px-5 py-4">
              {quoteLoading && passTypeId && routeId ? (
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3.5 w-3/4" />
                  <Skeleton className="h-6 w-1/2" />
                </div>
              ) : quote ? (
                <>
                  <dl className="space-y-2 text-[12px]">
                    <SummaryRow label={`Base fare · ${quote.durationLabel}`} value={money(quote.baseFare)} />
                    {quote.concessionAmount > 0 && (
                      <SummaryRow label={`Concession · ${Math.round(quote.concessionPercent * 100)}%`} value={`− ${money(quote.concessionAmount)}`} tone="forest" />
                    )}
                    <SummaryRow label="Processing fee" value={money(quote.processingFee)} />
                    <SummaryRow label="GST (5%)" value={money(quote.taxAmount)} />
                  </dl>
                  <div className="mt-4 flex items-end justify-between border-t border-line pt-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.12em] text-muted">Payable</p>
                      <p className="mt-1 font-display text-[27px] leading-none tracking-[-0.03em] text-ink">{money(quote.totalAmount)}</p>
                    </div>
                    <p className="text-right text-[10.5px] leading-relaxed text-muted">
                      {money(quote.effectiveMonthly)}
                      <br />
                      per month
                    </p>
                  </div>
                </>
              ) : (
                <p className="py-2 text-[12px] text-muted">Select a pass type and route.</p>
              )}
            </div>

            <div className="border-t border-line bg-paper/50 px-5 py-3.5">
              <p className="text-[10.5px] leading-relaxed text-muted">
                Fares are set by the transit authority. Concessions are applied only after verification.
              </p>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-3 border-y border-line py-3.5">
      {steps.map((label, index) => {
        const state = index === step ? 'current' : index < step ? 'done' : 'upcoming';
        return (
          <li key={label} className="flex flex-1 items-center gap-3 last:flex-none">
            <span
              className={cn(
                'u-code flex size-6 shrink-0 items-center justify-center rounded-full border text-[10px] transition-colors',
                state === 'current' && 'border-forest bg-forest text-paper',
                state === 'done' && 'border-forest/30 bg-forest/[0.06] text-forest',
                state === 'upcoming' && 'border-line text-muted',
              )}
            >
              {state === 'done' ? <Check className="size-3" strokeWidth={3} /> : index + 1}
            </span>
            <span
              className={cn(
                'whitespace-nowrap text-[12px]',
                state === 'current' ? 'font-medium text-ink' : 'text-muted',
              )}
            >
              {label}
            </span>
            {index < steps.length - 1 && <span className="h-px flex-1 bg-line" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}

function RouteRow({ route, selected, onSelect }: { route: RouteInfo; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'flex w-full min-w-0 items-center gap-4 border-b border-line/60 px-5 py-3.5 text-left transition-colors last:border-0',
        selected ? 'bg-forest/[0.045]' : 'hover:bg-paper/60',
      )}
    >
      <span
        className={cn(
          'u-code w-14 shrink-0 rounded border px-1.5 py-0.5 text-center text-[10px]',
          selected ? 'border-forest/30 bg-forest text-paper' : 'border-line bg-paper text-ink-2',
        )}
      >
        {route.code}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-medium text-ink">{route.name}</span>
        <span className="block truncate text-[11px] text-muted">
          {route.origin} → {route.destination} · {route.distanceKm} km · zone {route.zone}
        </span>
      </span>
      <span
        className={cn(
          'flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors',
          selected ? 'border-forest bg-forest text-paper' : 'border-line',
        )}
      >
        {selected && <Check className="size-2.5" strokeWidth={3} />}
      </span>
    </button>
  );
}

function SummaryRow({ label, value, tone }: { label: string; value: string; tone?: 'forest' }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={cn('text-muted', tone === 'forest' && 'text-forest/80')}>{label}</dt>
      <dd className={cn('tabular-nums text-ink', tone === 'forest' && 'text-forest')}>{value}</dd>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="text-[11.5px] text-muted">{label}</dt>
      <dd className="text-[12.5px] font-medium text-ink sm:text-right">{value}</dd>
    </div>
  );
}

function PaymentStep({
  application,
  method,
  onMethod,
}: {
  application: Renewal;
  method: PaymentMethod;
  onMethod: (method: PaymentMethod) => void;
}) {
  const methods: { id: PaymentMethod; label: string; note: string; icon: typeof Smartphone }[] = [
    { id: 'UPI', label: 'UPI', note: 'Google Pay, PhonePe, BHIM', icon: Smartphone },
    { id: 'CARD', label: 'Card', note: 'Visa, Mastercard, RuPay', icon: CreditCard },
    { id: 'NETBANKING', label: 'Net banking', note: 'All major banks', icon: Building2 },
    { id: 'WALLET', label: 'Wallet', note: 'Paytm, Amazon Pay', icon: Wallet },
  ];

  return (
    <div className="space-y-6">
      <Panel className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="u-label">Application</p>
            <p className="u-code mt-1 text-[12px] text-ink">{application.reference}</p>
          </div>
          <div className="text-right">
            <p className="u-label">Amount due</p>
            <p className="mt-1 font-display text-[24px] leading-none text-ink">{money(application.totalAmount)}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-2 border-t border-line pt-4 text-[12px] sm:grid-cols-2">
          <p className="text-muted">
            {application.passType.name} · {application.durationLabel}
          </p>
          <p className="text-muted sm:text-right">
            {application.route.code} · {application.route.origin} → {application.route.destination}
          </p>
        </div>
      </Panel>

      <Panel className="p-5">
        <h2 className="font-display text-[19px]">Payment method</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {methods.map((item) => {
            const Icon = item.icon;
            const active = item.id === method;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onMethod(item.id)}
                aria-pressed={active}
                className={cn(
                  'flex items-center gap-3 rounded-md border px-3.5 py-3 text-left transition-all duration-200',
                  active ? 'border-forest/45 bg-forest/[0.045]' : 'border-line bg-paper hover:border-ink/20',
                )}
              >
                <Icon className={cn('size-4', active ? 'text-forest' : 'text-muted')} strokeWidth={1.6} />
                <span className="flex-1">
                  <span className="block text-[12.5px] font-medium text-ink">{item.label}</span>
                  <span className="block text-[10.5px] text-muted">{item.note}</span>
                </span>
                <span className={cn('size-4 rounded-full border', active ? 'border-[5px] border-forest' : 'border-line')} />
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          This is a demonstration environment. No money is moved and no card details are collected.
        </p>
      </Panel>
    </div>
  );
}

function SuccessView({ receipt }: { receipt: Receipt }) {
  const navigate = useNavigate();
  return (
    <div className="mx-auto max-w-2xl py-6">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-lg border border-line bg-paper-2 p-8 text-center shadow-soft"
      >
        <motion.div
          initial={{ scale: 1.4, opacity: 0, rotate: -12 }}
          animate={{ scale: 1, opacity: 1, rotate: -6 }}
          transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.15 }}
          className="pointer-events-none absolute right-6 top-6 flex size-[86px] flex-col items-center justify-center rounded-full border-2 border-brass/50 text-brass"
        >
          <span className="text-[8px] font-semibold uppercase tracking-[0.16em]">CityLine</span>
          <span className="font-display text-[13px] leading-tight">Verified</span>
          <span className="text-[7.5px] uppercase tracking-[0.12em] opacity-70">Pass office</span>
        </motion.div>

        <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-forest text-paper">
          <Check className="size-5" strokeWidth={2.4} />
        </div>
        <h1 className="mt-5 font-display text-[30px] leading-tight tracking-[-0.03em]">Pass issued.</h1>
        <p className="mt-2 text-[13px] text-muted">Your new term is active. The digital pass is ready to show at the door.</p>

        <div className="mx-auto mt-6 max-w-sm rounded-md border border-line bg-paper px-5 py-4 text-left">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.12em] text-muted">Pass number</span>
            <span className="u-code text-[12px] text-ink">{receipt.passNumber}</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-line/70 pt-2.5">
            <span className="text-[11px] uppercase tracking-[0.12em] text-muted">Paid</span>
            <span className="text-[12.5px] font-medium text-ink">{money(receipt.payment.amount)}</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between border-t border-line/70 pt-2.5">
            <span className="text-[11px] uppercase tracking-[0.12em] text-muted">Receipt</span>
            <span className="u-code text-[11px] text-ink">{receipt.payment.reference}</span>
          </div>
        </div>

        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Button onClick={() => navigate('/')} iconRight={<ArrowRight className="size-4" />}>
            Back to overview
          </Button>
          <Button variant="secondary" onClick={() => navigate('/passes')} iconLeft={<Ticket className="size-4" />}>
            View my passes
          </Button>
          <Button variant="ghost" onClick={() => window.print()} iconLeft={<Download className="size-4" />}>
            Print receipt
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

function SubmittedView({ application }: { application: Renewal }) {
  const navigate = useNavigate();
  const timeline = [
    { label: 'Application submitted', detail: application.reference, state: 'done' as const },
    { label: 'Document verification', detail: 'Desk 2 · Swargate Depot', state: 'current' as const },
    { label: 'Payment', detail: 'Unlocks after approval', state: 'upcoming' as const },
    { label: 'Pass issued', detail: 'Instant on payment', state: 'upcoming' as const },
  ];

  return (
    <div className="mx-auto max-w-2xl py-6">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-lg border border-line bg-paper-2 p-8"
      >
        <div className="flex size-11 items-center justify-center rounded-full border border-brass/40 bg-brass/[0.08] text-brass">
          <ShieldCheck className="size-5" strokeWidth={1.8} />
        </div>
        <h1 className="mt-5 font-display text-[30px] leading-tight tracking-[-0.03em]">Application received.</h1>
        <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">
          A verification officer will check your document within one working day. You will be notified the moment it is
          approved, and payment unlocks then.
        </p>

        <ol className="mt-7 space-y-0">
          {timeline.map((item, index) => (
            <li key={item.label} className="flex gap-4">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    'mt-0.5 flex size-5 items-center justify-center rounded-full border text-[9px]',
                    item.state === 'done' && 'border-forest bg-forest text-paper',
                    item.state === 'current' && 'border-brass bg-brass/10 text-brass',
                    item.state === 'upcoming' && 'border-line bg-paper text-muted',
                  )}
                >
                  {item.state === 'done' ? <Check className="size-2.5" strokeWidth={3} /> : index + 1}
                </span>
                {index < timeline.length - 1 && <span className="my-1 w-px flex-1 bg-line" />}
              </div>
              <div className="pb-5">
                <p className={cn('text-[12.5px] font-medium', item.state === 'upcoming' ? 'text-muted' : 'text-ink')}>
                  {item.label}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">{item.detail}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <Button onClick={() => navigate(`/applications/${application.id}`)} iconRight={<ArrowRight className="size-4" />}>
            Track application
          </Button>
          <Button variant="secondary" onClick={() => navigate('/')}>
            Back to overview
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
