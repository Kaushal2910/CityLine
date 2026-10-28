import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/app/auth';
import { ApiError } from '@/lib/api';
import { homeForRole } from '@/lib/nav';
import { Button, Field, Input } from '@/components/ui/primitives';
import { AuthLayout } from './AuthLayout';

const demoAccounts = [
  { role: 'Rider', email: 'rider@cityline.app', password: 'Rider@2026', note: 'Riya Kulkarni · student term' },
  { role: 'Clerk', email: 'clerk@cityline.app', password: 'Clerk@2026', note: 'Sameer Patil · verification desk' },
  { role: 'Admin', email: 'admin@cityline.app', password: 'Admin@2026', note: 'Meera Joshi · pass office' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      setError('Enter the email address registered with the pass office.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      navigate(homeForRole(user.role), { replace: true });
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        setError('That email and password do not match our records.');
      } else {
        setError(caught instanceof ApiError ? caught.message : 'Unable to sign in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-7">
        <div className="space-y-2">
          <p className="u-label">Welcome back</p>
          <h2 className="font-display text-[32px] leading-none tracking-[-0.03em] text-ink">Sign in</h2>
          <p className="text-[13px] leading-relaxed text-muted">
            Use the email registered with the pass office.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email address" htmlFor="email">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError(null);
              }}
              required
            />
          </Field>

          <Field label="Password" htmlFor="password">
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (error) setError(null);
                }}
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                className="absolute right-1 top-1 flex size-9 items-center justify-center rounded text-muted transition-colors hover:text-ink"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>

          {error && (
            <div className="rounded border border-clay/30 bg-clay/[0.06] px-3.5 py-2.5 text-[12px] leading-relaxed text-clay" role="alert">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" block loading={loading} iconRight={<ArrowRight className="size-4" />}>
            Sign in
          </Button>
        </form>

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Demo accounts</span>
            <span className="h-px flex-1 bg-line" />
          </div>
          <div className="space-y-1.5">
            {demoAccounts.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setEmail(account.email);
                  setPassword(account.password);
                  setError(null);
                }}
                className="group flex w-full items-center gap-3 rounded-md border border-line/80 bg-paper px-3 py-2.5 text-left transition-colors duration-200 hover:border-ink/20 hover:bg-paper-3/50"
              >
                <span className="w-11 shrink-0 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-brass">
                  {account.role}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-medium text-ink">{account.email}</span>
                  <span className="block truncate text-[10.5px] text-muted">{account.note}</span>
                </span>
                <ArrowRight className="size-3.5 -translate-x-1 text-muted opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
              </button>
            ))}
          </div>
        </div>

        <p className="text-[12px] text-muted">
          New to CityLine?{' '}
          <Link to="/register" className="font-medium text-forest underline decoration-brass/50 underline-offset-4 hover:decoration-brass">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
