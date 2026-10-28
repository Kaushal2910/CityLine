import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Bell,
  ChevronRight,
  FileText,
  Inbox,
  LayoutDashboard,
  LogOut,
  Network,
  RotateCw,
  Ticket,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { relative, dateFull } from '@/lib/format';
import { useAuth } from '@/app/auth';
import { useNotifications } from '@/lib/hooks';
import { api } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';
import { Avatar, Button, IconButton } from './ui/primitives';
import { BrandMark } from './Brand';

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean };

const passengerNav: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/renew', label: 'Renew pass', icon: RotateCw },
  { to: '/passes', label: 'My passes', icon: Ticket },
  { to: '/applications', label: 'Applications', icon: FileText },
];

const clerkNav: NavItem[] = [
  { to: '/console', label: 'Review queue', icon: Inbox },
  { to: '/activity', label: 'Activity', icon: Activity },
];

const adminNav: NavItem[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/console', label: 'Review queue', icon: Inbox },
  { to: '/admin/network', label: 'Network', icon: Network },
];

const profileNav: NavItem = { to: '/profile', label: 'Profile', icon: UserRound };

function navFor(role: string | undefined) {
  if (role === 'ADMIN') return { group: 'Operations', items: adminNav };
  if (role === 'CLERK') return { group: 'Operations', items: clerkNav };
  return { group: 'Travel', items: passengerNav };
}

export function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { group, items } = navFor(user?.role);
  const current = [...items, profileNav].find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  return (
    <div className="min-h-dvh bg-paper">
      <Sidebar group={group} items={items} user={user} onSignOut={() => { logout(); navigate('/login'); }} />

      <div className="lg:pl-[252px]">
        <Topbar section={current?.label ?? 'Not found'} />
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[1240px] px-5 pb-28 pt-6 sm:px-8 sm:pt-8 lg:pb-16 lg:pt-10"
        >
          <Outlet />
        </motion.main>
      </div>

      <MobileNav items={items} />
    </div>
  );
}

/* ------------------------------------------------------------------ Sidebar */

function Sidebar({
  group,
  items,
  user,
  onSignOut,
}: {
  group: string;
  items: NavItem[];
  user: ReturnType<typeof useAuth>['user'];
  onSignOut: () => void;
}) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-line bg-paper-3/35 lg:flex">
      <div className="flex h-[76px] items-center gap-2.5 px-6">
        <BrandMark />
        <div className="leading-none">
          <p className="font-display text-[17px] tracking-[-0.02em] text-ink">CityLine</p>
          <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-muted">Pass Office</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        <p className="px-3 pb-2 pt-4 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted/80">{group}</p>
        <div className="space-y-0.5">
          {items.map((item) => (
            <SidebarLink key={item.to} item={item} />
          ))}
        </div>

        <p className="px-3 pb-2 pt-7 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted/80">Account</p>
        <SidebarLink item={profileNav} />
      </nav>

      <div className="mx-3 mb-4 rounded-md border border-line/80 bg-paper-2/70 p-3">
        <div className="flex items-center gap-2.5">
          <Avatar name={user?.fullName ?? 'CityLine Rider'} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-medium text-ink">{user?.fullName}</p>
            <p className="truncate text-[10.5px] uppercase tracking-[0.08em] text-muted">{user?.role.toLowerCase()}</p>
          </div>
          <IconButton label="Sign out" onClick={onSignOut} className="size-8">
            <LogOut className="size-3.5" />
          </IconButton>
        </div>
      </div>
    </aside>
  );
}

function SidebarLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-md px-3 py-[9px] text-[13px] transition-colors duration-200',
          isActive ? 'bg-paper-2 text-ink shadow-[0_1px_2px_rgba(22,21,15,0.05)]' : 'text-ink-2/85 hover:bg-paper-2/60 hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              'absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full transition-all duration-300',
              isActive ? 'bg-brass opacity-100' : 'opacity-0',
            )}
          />
          <Icon className={cn('size-[17px] transition-colors', isActive ? 'text-forest' : 'text-muted group-hover:text-ink-2')} strokeWidth={1.6} />
          <span className={cn('font-medium', isActive ? 'text-ink' : 'text-ink-2/85')}>{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

/* ------------------------------------------------------------------- Topbar */

function Topbar({ section }: { section: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] w-full max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="lg:hidden">
            <BrandMark className="size-8" />
          </div>
          <div className="hidden items-center gap-2 text-[12px] text-muted lg:flex">
            <span className="font-medium uppercase tracking-[0.14em] text-[10px]">Pass office</span>
            <ChevronRight className="size-3 opacity-50" />
            <span className="text-ink-2">{section}</span>
          </div>
          <p className="text-[13px] font-medium text-ink lg:hidden">{section}</p>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <p className="mr-2 hidden text-[11.5px] text-muted xl:block">{dateFull(new Date().toISOString())}</p>
          {user?.role === 'PASSENGER' && (
            <Button size="sm" variant="secondary" className="mr-1 hidden sm:inline-flex" onClick={() => navigate('/renew')}>
              Renew pass
            </Button>
          )}
          <NotificationBell />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { data } = useNotifications();
  const queryClient = useQueryClient();

  const markAll = async () => {
    await api.markAllRead();
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  return (
    <div className="relative">
      <IconButton label="Notifications" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <span className="relative">
          <Bell className="size-[18px]" strokeWidth={1.6} />
          {Boolean(data?.unread) && (
            <span className="absolute -right-0.5 -top-0.5 size-[6px] rounded-full bg-clay ring-2 ring-paper" />
          )}
        </span>
      </IconButton>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.995 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 top-12 z-50 w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-line bg-paper-2 shadow-lifted"
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <p className="text-[12.5px] font-semibold text-ink">Notifications</p>
                {Boolean(data?.unread) && (
                  <button onClick={markAll} className="text-[11px] font-medium text-forest underline-offset-2 hover:underline">
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-[380px] overflow-y-auto">
                {data?.items.length ? (
                  data.items.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        'flex gap-3 border-b border-line/60 px-4 py-3.5 last:border-0',
                        item.read ? 'opacity-70' : 'bg-paper/40',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-1.5 size-1.5 shrink-0 rounded-full',
                          item.type === 'SUCCESS' && 'bg-forest',
                          item.type === 'WARNING' && 'bg-clay',
                          item.type === 'INFO' && 'bg-brass',
                        )}
                      />
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-[12.5px] font-medium leading-snug text-ink">{item.title}</p>
                        <p className="line-clamp-2 text-[11.5px] leading-relaxed text-muted">{item.message}</p>
                        <p className="text-[10.5px] text-muted/80">{relative(item.createdAt)}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="px-4 py-10 text-center text-[12.5px] text-muted">You are all caught up.</p>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((value) => !value)}
        className="ml-1 flex items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-paper-3/70"
        aria-label="Account menu"
        aria-expanded={open}
      >
        <Avatar name={user?.fullName ?? 'CityLine Rider'} size="sm" />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="absolute right-0 top-11 z-50 w-60 overflow-hidden rounded-lg border border-line bg-paper-2 shadow-lifted"
            >
              <div className="border-b border-line px-4 py-3">
                <p className="truncate text-[13px] font-medium text-ink">{user?.fullName}</p>
                <p className="truncate text-[11px] text-muted">{user?.email}</p>
              </div>
              <div className="p-1.5">
                <button
                  className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-[12.5px] text-ink-2 transition-colors hover:bg-paper-3/70"
                  onClick={() => {
                    setOpen(false);
                    navigate('/profile');
                  }}
                >
                  <UserRound className="size-4 text-muted" strokeWidth={1.6} />
                  Profile
                </button>
                <button
                  className="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-[12.5px] text-clay transition-colors hover:bg-clay/[0.06]"
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                >
                  <LogOut className="size-4" strokeWidth={1.6} />
                  Sign out
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* --------------------------------------------------------------- Mobile nav */

function MobileNav({ items }: { items: NavItem[] }) {
  const visible = [...items.slice(0, 3), profileNav];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper-2/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-md items-stretch">
        {visible.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors',
                  isActive ? 'text-forest' : 'text-muted',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className="size-[19px]" strokeWidth={isActive ? 1.9 : 1.5} />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
