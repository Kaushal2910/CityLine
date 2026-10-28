import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/primitives';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="u-label">Error 404</p>
      <h1 className="mt-3 font-display text-[42px] leading-none tracking-[-0.04em]">This stop is not on the network.</h1>
      <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-muted">
        The page you asked for has moved or never existed. Head back to the pass office.
      </p>
      <Button className="mt-6" onClick={() => navigate('/')}>
        Back to overview
      </Button>
    </div>
  );
}
