import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from '@/app/auth';
import { ToastProvider } from '@/components/ui/overlays';
import { AppShell } from '@/components/AppShell';
import { BrandMark } from '@/components/Brand';
import { homeForRole } from '@/lib/nav';
import type { Role } from '@/lib/types';

import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { PassengerHome } from '@/pages/passenger/PassengerHome';
import { PassesPage } from '@/pages/passenger/PassesPage';
import { PassDetailPage } from '@/pages/passenger/PassDetailPage';
import { RenewPage } from '@/pages/passenger/RenewPage';
import { ApplicationsPage } from '@/pages/passenger/ApplicationsPage';
import { ApplicationDetailPage } from '@/pages/passenger/ApplicationDetailPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { ClerkQueuePage } from '@/pages/staff/ClerkQueuePage';
import { ActivityPage } from '@/pages/staff/ActivityPage';
import { AdminOverviewPage } from '@/pages/admin/AdminOverviewPage';
import { AdminNetworkPage } from '@/pages/admin/AdminNetworkPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 15_000,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <MotionConfig reducedMotion="user">
              <Routes>
                <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
                <Route path="/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />
                <Route element={<Protected><AppShell /></Protected>}>
                  <Route index element={<RoleHome />} />
                  <Route path="passes" element={<PassesPage />} />
                  <Route path="passes/:id" element={<PassDetailPage />} />
                  <Route path="renew" element={<RenewPage />} />
                  <Route path="applications" element={<ApplicationsPage />} />
                  <Route path="applications/:id" element={<ApplicationDetailPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route
                    path="console"
                    element={<RequireRole roles={['CLERK', 'ADMIN']}><ClerkQueuePage /></RequireRole>}
                  />
                  <Route path="activity" element={<RequireRole roles={['CLERK', 'ADMIN']}><ActivityPage /></RequireRole>} />
                  <Route path="admin" element={<RequireRole roles={['ADMIN']}><AdminOverviewPage /></RequireRole>} />
                  <Route path="admin/network" element={<RequireRole roles={['ADMIN']}><AdminNetworkPage /></RequireRole>} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </MotionConfig>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

function Protected({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <BootScreen />;
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

function PublicOnly({ children }: { children: React.ReactNode }) {
  const { status, user } = useAuth();
  if (status === 'loading') return <BootScreen />;
  if (status === 'authenticated' && user) return <Navigate to={homeForRole(user.role)} replace />;
  return <>{children}</>;
}

function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) return <Navigate to={homeForRole(user?.role)} replace />;
  return <>{children}</>;
}

function RoleHome() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role === 'ADMIN') return <Navigate to="/admin" replace />;
  if (user.role === 'CLERK') return <Navigate to="/console" replace />;
  return <PassengerHome />;
}

function BootScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-paper">
      <BrandMark className="size-9" />
      <div className="h-px w-24 overflow-hidden bg-line">
        <div className="h-px w-1/2 animate-[shimmer-line_1.4s_ease-in-out_infinite] bg-forest" />
      </div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">Opening pass office</p>
    </div>
  );
}
