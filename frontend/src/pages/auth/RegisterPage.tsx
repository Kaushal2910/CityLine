import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { ApiError } from '@/lib/api';
import { Button, Field, Input } from '@/components/ui/primitives';
import { AuthLayout } from './AuthLayout';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const update = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,
      });
      navigate('/', { replace: true });
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message);
        setFieldErrors(caught.fieldErrors ?? {});
      } else {
        setError('Unable to create the account right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-7">
        <div className="space-y-2">
          <p className="u-label">New account</p>
          <h2 className="font-display text-[32px] leading-none tracking-[-0.03em] text-ink">Create your pass file</h2>
          <p className="text-[13px] leading-relaxed text-muted">
            One account holds your passes, concessions and payment receipts.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Full name" htmlFor="fullName" error={fieldErrors.fullName}>
            <Input id="fullName" value={form.fullName} onChange={update('fullName')} placeholder="Riya Kulkarni" required />
          </Field>
          <Field label="Email address" htmlFor="email" error={fieldErrors.email}>
            <Input id="email" type="email" value={form.email} onChange={update('email')} placeholder="you@example.com" required />
          </Field>
          <Field label="Mobile number" hint="Optional" htmlFor="phone" error={fieldErrors.phone}>
            <Input id="phone" value={form.phone} onChange={update('phone')} placeholder="+91 98765 43210" inputMode="tel" />
          </Field>
          <Field label="Password" hint="8+ characters, one number" htmlFor="password" error={fieldErrors.password}>
            <Input
              id="password"
              type="password"
              value={form.password}
              onChange={update('password')}
              placeholder="••••••••"
              autoComplete="new-password"
              required
            />
          </Field>

          {error && (
            <div className="rounded border border-clay/30 bg-clay/[0.06] px-3.5 py-2.5 text-[12px] leading-relaxed text-clay" role="alert">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" block loading={loading} iconRight={<ArrowRight className="size-4" />}>
            Create account
          </Button>
        </form>

        <p className="text-[12px] text-muted">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-forest underline decoration-brass/50 underline-offset-4 hover:decoration-brass">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
