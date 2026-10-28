import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Pencil, Plus } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useFareConfig, usePassTypes, useRoutes, queryKeys } from '@/lib/hooks';
import { money } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import {
  Badge,
  Button,
  Field,
  Input,
  Panel,
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';
import { Modal, Tabs, useToast } from '@/components/ui/overlays';
import { cn } from '@/lib/cn';
import type { FareConfig, PassType, RouteInfo } from '@/lib/types';

type Tab = 'routes' | 'types' | 'fares';

export function AdminNetworkPage() {
  const [tab, setTab] = useState<Tab>('routes');

  return (
    <div>
      <PageHeader
        eyebrow="Configuration"
        title="Network"
        description="Routes, pass products and the fare engine that prices every renewal."
      />

      <Tabs
        items={[
          { value: 'routes', label: 'Routes' },
          { value: 'types', label: 'Pass types' },
          { value: 'fares', label: 'Fare rules' },
        ]}
        value={tab}
        onChange={(value) => setTab(value as Tab)}
      />

      <div className="mt-6">
        {tab === 'routes' && <RoutesTab />}
        {tab === 'types' && <PassTypesTab />}
        {tab === 'fares' && <FaresTab />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Routes */

const emptyRoute: Omit<RouteInfo, 'id'> = {
  code: '',
  name: '',
  origin: '',
  destination: '',
  distanceKm: 8,
  zone: 1,
  active: true,
  accent: 'forest',
};

function RoutesTab() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const routes = useRoutes(false);
  const [editing, setEditing] = useState<RouteInfo | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyRoute);

  const openCreate = () => {
    setForm(emptyRoute);
    setCreating(true);
  };

  const openEdit = (route: RouteInfo) => {
    setForm({
      code: route.code,
      name: route.name,
      origin: route.origin,
      destination: route.destination,
      distanceKm: route.distanceKm,
      zone: route.zone,
      active: route.active,
      accent: route.accent,
    });
    setEditing(route);
  };

  const save = useMutation({
    mutationFn: () => (editing ? api.updateRoute(editing.id, form) : api.createRoute(form)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog', 'routes'] });
      toast.push({ tone: 'success', title: editing ? 'Route updated' : 'Route added' });
      setEditing(null);
      setCreating(false);
    },
    onError: (error) =>
      toast.push({
        tone: 'error',
        title: 'Could not save route',
        description: error instanceof ApiError ? error.message : 'Check the fields and try again.',
      }),
  });

  const retire = useMutation({
    mutationFn: (id: number) => api.retireRoute(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog', 'routes'] });
      toast.push({ tone: 'info', title: 'Route retired', description: 'It will no longer appear in renewals.' });
      setEditing(null);
    },
  });

  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-muted">{routes.data?.length ?? 0} routes on the network</p>
        <Button size="sm" onClick={openCreate} iconLeft={<Plus className="size-3.5" />}>
          Add route
        </Button>
      </div>

      <Panel className="mt-3 overflow-hidden">
        {routes.isLoading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-line bg-paper/50 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                  <th className="px-5 py-2.5 font-semibold">Code</th>
                  <th className="px-3 py-2.5 font-semibold">Route</th>
                  <th className="px-3 py-2.5 font-semibold">Distance</th>
                  <th className="px-3 py-2.5 font-semibold">Zone</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {(routes.data ?? []).map((route) => (
                  <tr key={route.id} className="border-b border-line/60 last:border-0 hover:bg-paper/40">
                    <td className="px-5 py-3">
                      <span className="u-code text-[10.5px] text-ink">{route.code}</span>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-[12.5px] font-medium text-ink">{route.name}</p>
                      <p className="text-[11px] text-muted">
                        {route.origin} → {route.destination}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-[12px] tabular-nums text-ink-2">{route.distanceKm} km</td>
                    <td className="px-3 py-3 text-[12px] text-ink-2">{route.zone}</td>
                    <td className="px-3 py-3">
                      <Badge tone={route.active ? 'forest' : 'neutral'}>{route.active ? 'In service' : 'Retired'}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => openEdit(route)}
                        className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11.5px] font-medium text-ink-2 transition-colors hover:bg-paper-3 hover:text-ink"
                      >
                        <Pencil className="size-3" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal
        open={creating || editing !== null}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        title={editing ? `Edit ${editing.code}` : 'Add a route'}
        description="Route codes appear on the pass and in the app."
        width="max-w-xl"
        footer={
          <>
            {editing?.active && (
              <Button
                variant="danger"
                className="mr-auto"
                onClick={() => retire.mutate(editing.id)}
                loading={retire.isPending}
              >
                Retire route
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} loading={save.isPending} iconLeft={<Check className="size-4" />}>
              Save route
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Code" htmlFor="route-code">
            <Input id="route-code" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="R-240" />
          </Field>
          <Field label="Name" htmlFor="route-name">
            <Input id="route-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Baner – Shivajinagar" />
          </Field>
          <Field label="Origin" htmlFor="route-origin">
            <Input id="route-origin" value={form.origin} onChange={(event) => setForm({ ...form, origin: event.target.value })} />
          </Field>
          <Field label="Destination" htmlFor="route-destination">
            <Input id="route-destination" value={form.destination} onChange={(event) => setForm({ ...form, destination: event.target.value })} />
          </Field>
          <Field label="Distance (km)" htmlFor="route-distance">
            <Input
              id="route-distance"
              type="number"
              step="0.1"
              min="0.5"
              value={form.distanceKm}
              onChange={(event) => setForm({ ...form, distanceKm: Number(event.target.value) })}
            />
          </Field>
          <Field label="Zone" htmlFor="route-zone">
            <Input
              id="route-zone"
              type="number"
              min="1"
              max="5"
              value={form.zone}
              onChange={(event) => setForm({ ...form, zone: Number(event.target.value) })}
            />
          </Field>
          <Field label="Line colour" htmlFor="route-accent">
            <div className="flex gap-2">
              {['forest', 'brass', 'clay'].map((accent) => (
                <button
                  key={accent}
                  type="button"
                  onClick={() => setForm({ ...form, accent })}
                  className={cn(
                    'flex h-11 flex-1 items-center justify-center gap-1.5 rounded-md border text-[11px] capitalize transition-colors',
                    form.accent === accent ? 'border-ink/30 bg-paper-3' : 'border-line hover:border-ink/20',
                  )}
                >
                  <span
                    className={cn(
                      'size-2 rounded-full',
                      accent === 'forest' && 'bg-forest',
                      accent === 'brass' && 'bg-brass',
                      accent === 'clay' && 'bg-clay',
                    )}
                  />
                  {accent}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Status" htmlFor="route-status">
            <button
              type="button"
              id="route-status"
              onClick={() => setForm({ ...form, active: !form.active })}
              className="flex h-11 w-full items-center justify-between rounded-md border border-line bg-paper-2 px-3.5 text-[12.5px]"
            >
              {form.active ? 'In service' : 'Retired'}
              <span className={cn('relative h-5 w-9 rounded-full transition-colors', form.active ? 'bg-forest' : 'bg-line')}>
                <span
                  className={cn(
                    'absolute top-0.5 size-4 rounded-full bg-paper transition-transform',
                    form.active ? 'translate-x-[18px]' : 'translate-x-0.5',
                  )}
                />
              </span>
            </button>
          </Field>
        </div>
      </Modal>
    </>
  );
}

/* -------------------------------------------------------------- Pass types */

function PassTypesTab() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const types = usePassTypes(false);
  const [editing, setEditing] = useState<PassType | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    description: '',
    concession: 0,
    requiresVerification: false,
    active: true,
    displayOrder: 0,
  });

  const open = (type?: PassType) => {
    if (type) {
      setForm({
        code: type.code,
        name: type.name,
        description: type.description ?? '',
        concession: Math.round(type.concessionPercent * 100),
        requiresVerification: type.requiresVerification,
        active: type.active,
        displayOrder: type.displayOrder,
      });
      setEditing(type);
    } else {
      setForm({ code: '', name: '', description: '', concession: 0, requiresVerification: false, active: true, displayOrder: 0 });
      setCreating(true);
    }
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        code: form.code,
        name: form.name,
        description: form.description,
        concessionPercent: form.concession / 100,
        requiresVerification: form.requiresVerification,
        active: form.active,
        displayOrder: form.displayOrder,
      };
      return editing ? api.updatePassType(editing.id, payload) : api.createPassType(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalog', 'pass-types'] });
      toast.push({ tone: 'success', title: editing ? 'Pass type updated' : 'Pass type created' });
      setEditing(null);
      setCreating(false);
    },
    onError: (error) =>
      toast.push({
        tone: 'error',
        title: 'Could not save pass type',
        description: error instanceof ApiError ? error.message : 'Please try again.',
      }),
  });

  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-muted">{types.data?.length ?? 0} products configured</p>
        <Button size="sm" onClick={() => open()} iconLeft={<Plus className="size-3.5" />}>
          New pass type
        </Button>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {types.isLoading && <Skeleton className="h-40 w-full" />}
        {types.data?.map((type) => (
          <Panel key={type.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="u-code text-[10px] text-brass">{type.code}</p>
                <h3 className="mt-1 font-display text-[17px] leading-tight text-ink">{type.name}</h3>
              </div>
              <Badge tone={type.active ? 'forest' : 'neutral'}>{type.active ? 'Live' : 'Hidden'}</Badge>
            </div>
            <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{type.description}</p>
            <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-3">
              <div className="flex items-center gap-3 text-[11px]">
                <span className="font-medium text-forest">
                  {type.concessionPercent > 0 ? `${Math.round(type.concessionPercent * 100)}% concession` : 'Standard fare'}
                </span>
                {type.requiresVerification && <span className="text-brass">Verification</span>}
              </div>
              <button
                onClick={() => open(type)}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-2 hover:text-forest"
              >
                <Pencil className="size-3" />
                Edit
              </button>
            </div>
          </Panel>
        ))}
      </div>

      <Modal
        open={creating || editing !== null}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        title={editing ? `Edit ${editing.name}` : 'New pass type'}
        description="Concessions are applied to the base fare before tax."
        width="max-w-lg"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setCreating(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button onClick={() => save.mutate()} loading={save.isPending}>
              Save
            </Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Code" htmlFor="type-code">
            <Input id="type-code" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} />
          </Field>
          <Field label="Display order" htmlFor="type-order">
            <Input
              id="type-order"
              type="number"
              value={form.displayOrder}
              onChange={(event) => setForm({ ...form, displayOrder: Number(event.target.value) })}
            />
          </Field>
          <Field label="Name" htmlFor="type-name" className="sm:col-span-2">
            <Input id="type-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </Field>
          <Field label="Description" htmlFor="type-description" className="sm:col-span-2">
            <Textarea
              id="type-description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="min-h-16"
            />
          </Field>
          <Field label="Concession (%)" htmlFor="type-concession">
            <Input
              id="type-concession"
              type="number"
              min="0"
              max="95"
              value={form.concession}
              onChange={(event) => setForm({ ...form, concession: Number(event.target.value) })}
            />
          </Field>
          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="flex items-center gap-2 text-[12px] text-ink-2">
              <input
                type="checkbox"
                checked={form.requiresVerification}
                onChange={(event) => setForm({ ...form, requiresVerification: event.target.checked })}
                className="size-3.5 accent-[#16352b]"
              />
              Requires document verification
            </label>
            <label className="flex items-center gap-2 text-[12px] text-ink-2">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm({ ...form, active: event.target.checked })}
                className="size-3.5 accent-[#16352b]"
              />
              Available to passengers
            </label>
          </div>
        </div>
      </Modal>
    </>
  );
}

/* ------------------------------------------------------------------- Fares */

function FaresTab() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const config = useFareConfig();
  const [form, setForm] = useState<Omit<FareConfig, 'allowedDurations'> | null>(null);

  const values = form ?? {
    ratePerKm: config.data?.ratePerKm ?? 0,
    minimumMonthlyFare: config.data?.minimumMonthlyFare ?? 0,
    processingFee: config.data?.processingFee ?? 0,
    taxPercent: config.data?.taxPercent ?? 0,
  };

  const save = useMutation({
    mutationFn: () => api.updateFareConfig(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.fareConfig });
      queryClient.invalidateQueries({ queryKey: ['quote'] });
      toast.push({ tone: 'success', title: 'Fare rules updated', description: 'New quotes use these values immediately.' });
      setForm(null);
    },
    onError: (error) =>
      toast.push({
        tone: 'error',
        title: 'Could not update fares',
        description: error instanceof ApiError ? error.message : 'Please try again.',
      }),
  });

  const sampleDistance = 12;
  const monthlyBase = Math.max(Number(values.minimumMonthlyFare), Number(values.ratePerKm) * sampleDistance);
  const roundedBase = Math.ceil(monthlyBase / 5) * 5;
  const fee = Number(values.processingFee);
  const tax = (roundedBase + fee) * (Number(values.taxPercent) / 100);
  const total = roundedBase + fee + tax;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Panel className="p-6">
        <h2 className="font-display text-[19px]">Fare engine</h2>
        <p className="mt-1 text-[12px] leading-relaxed text-muted">
          The monthly base is the greater of the minimum fare and distance × rate, rounded up to the nearest ₹5.
        </p>

        {config.isLoading ? (
          <Skeleton className="mt-5 h-40 w-full" />
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Rate per km (₹)" htmlFor="fare-rate">
              <Input
                id="fare-rate"
                type="number"
                step="0.05"
                value={values.ratePerKm}
                onChange={(event) => setForm({ ...values, ratePerKm: Number(event.target.value) })}
              />
            </Field>
            <Field label="Minimum monthly fare (₹)" htmlFor="fare-min">
              <Input
                id="fare-min"
                type="number"
                value={values.minimumMonthlyFare}
                onChange={(event) => setForm({ ...values, minimumMonthlyFare: Number(event.target.value) })}
              />
            </Field>
            <Field label="Processing fee (₹)" htmlFor="fare-fee">
              <Input
                id="fare-fee"
                type="number"
                value={values.processingFee}
                onChange={(event) => setForm({ ...values, processingFee: Number(event.target.value) })}
              />
            </Field>
            <Field label="Tax (%)" htmlFor="fare-tax">
              <Input
                id="fare-tax"
                type="number"
                step="0.5"
                value={values.taxPercent}
                onChange={(event) => setForm({ ...values, taxPercent: Number(event.target.value) })}
              />
            </Field>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
          <p className="text-[11px] text-muted">
            Terms offered: {config.data?.allowedDurations.join(' · ') ?? '—'} months
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setForm(null)} disabled={!form}>
              Reset
            </Button>
            <Button size="sm" onClick={() => save.mutate()} loading={save.isPending} disabled={!form}>
              Save rules
            </Button>
          </div>
        </div>
      </Panel>

      <Panel className="p-6">
        <p className="u-label">Preview</p>
        <h2 className="mt-1 font-display text-[19px]">12 km · general · 1 month</h2>
        <dl className="mt-4 space-y-2 text-[12px]">
          <div className="flex justify-between">
            <dt className="text-muted">Base fare</dt>
            <dd className="tabular-nums">{money(roundedBase)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Processing fee</dt>
            <dd className="tabular-nums">{money(fee)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Tax</dt>
            <dd className="tabular-nums">{money(tax)}</dd>
          </div>
        </dl>
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
          <span className="text-[12px] text-ink">Total</span>
          <span className="font-display text-[24px] leading-none text-ink">{money(total)}</span>
        </div>
        <p className="mt-4 text-[10.5px] leading-relaxed text-muted">
          Indicative only — concession passes apply their own discount before tax.
        </p>
      </Panel>
    </div>
  );
}
