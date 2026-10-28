import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { api, ApiError } from '@/lib/api';
import { dateFull, titleCase } from '@/lib/format';
import { PageHeader } from '@/components/PageHeader';
import { Avatar, Button, Field, Input, KeyValue, Panel, Textarea } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/overlays';

export function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: user?.fullName ?? '',
    phone: user?.phone ?? '',
    address: user?.address ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
      });
      setUser(updated);
      toast.push({ tone: 'success', title: 'Profile updated' });
    } catch (caught) {
      const message = caught instanceof ApiError ? caught.message : 'Could not save the profile.';
      setError(message);
      toast.push({ tone: 'error', title: 'Save failed', description: message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Contact details used on your pass and for renewal reminders."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel className="p-6">
          <div className="flex items-center gap-4 border-b border-line pb-5">
            <Avatar name={user?.fullName ?? 'CityLine Rider'} size="lg" />
            <div>
              <p className="font-display text-[20px] leading-tight text-ink">{user?.fullName}</p>
              <p className="mt-0.5 text-[11.5px] uppercase tracking-[0.1em] text-muted">{titleCase(user?.role ?? '')}</p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="profile-name">
              <Input
                id="profile-name"
                value={form.fullName}
                onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))}
              />
            </Field>
            <Field label="Mobile number" htmlFor="profile-phone" hint="Used for reminders">
              <Input
                id="profile-phone"
                value={form.phone}
                onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                inputMode="tel"
              />
            </Field>
          </div>

          <Field label="Address" htmlFor="profile-address" className="mt-4">
            <Textarea
              id="profile-address"
              value={form.address}
              onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))}
              placeholder="Flat, street, area, city"
              className="min-h-20"
            />
          </Field>

          {error && <p className="mt-3 text-[11.5px] text-clay">{error}</p>}

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-line pt-5">
            <Button variant="ghost" onClick={() => setForm({ fullName: user?.fullName ?? '', phone: user?.phone ?? '', address: user?.address ?? '' })}>
              Reset
            </Button>
            <Button onClick={save} loading={saving}>
              Save changes
            </Button>
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel className="p-5">
            <h2 className="font-display text-[17px]">Account</h2>
            <dl className="mt-2 divide-y divide-line/60">
              <KeyValue label="Email" value={user?.email ?? '—'} />
              <KeyValue label="Role" value={titleCase(user?.role ?? '')} />
              <KeyValue label="Member since" value={user ? dateFull(user.createdAt) : '—'} />
              <KeyValue label="Account ID" value={`CL-${String(user?.id ?? 0).padStart(5, '0')}`} mono />
            </dl>
          </Panel>

          <Panel className="p-5">
            <h2 className="font-display text-[17px]">Session</h2>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
              Signing out clears the pass token from this browser. You will need to sign in again to renew.
            </p>
            <Button
              variant="danger"
              className="mt-4"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              iconLeft={<LogOut className="size-4" />}
            >
              Sign out
            </Button>
          </Panel>
        </div>
      </div>
    </div>
  );
}
