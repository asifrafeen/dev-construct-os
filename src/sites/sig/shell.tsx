import { Link, NavLink, Outlet } from 'react-router-dom';
import { Building2, Home, LogOut, UserRound, type LucideIcon } from 'lucide-react';
import { cn, initials } from '@/lib/utils';
import { useMe } from '@/features/users/hooks';
import { useLogout } from '@/features/auth/hooks';
import { useMyOrgsWithActive } from '@/features/orgs/hooks';
import { useHeartbeatLoop } from '@/features/monitor/api';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';
import { SIG_NAME, SigWordmark } from './brand';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

/** Sig's pages. A new page gets a route in ./routes.tsx and an entry here. */
export const SIG_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/profile', label: 'Profile', icon: UserRound },
];

function NavLinks({ className }: Readonly<{ className?: string }>) {
  return (
    <nav className={cn('flex items-center gap-1', className)} aria-label={`${SIG_NAME} sections`}>
      {SIG_NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              'inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-foreground text-background'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )
          }
        >
          <Icon className="h-4 w-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

/** The organisation the session is in, when the user belongs to one. */
function OrgChip() {
  const { data: me } = useMe();
  const { orgs, activeOrgId } = useMyOrgsWithActive();
  // The session's own organisation is authoritative; the stored selection is the fallback.
  const sessionOrg = me?.organizationId ?? activeOrgId;
  const active = orgs.find((o) => o.itemId === sessionOrg) ?? orgs[0];
  if (!active?.name) return null;
  return (
    <span className="hidden max-w-[12rem] items-center gap-1.5 truncate rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground lg:inline-flex">
      <Building2 className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{active.name}</span>
    </span>
  );
}

/**
 * Sig's signed-in frame: a top bar instead of Construct OS's sidebar, and a centred
 * column for the page. RequireAuth (in ./routes.tsx) keeps signed-out visitors out.
 */
export function SigShell() {
  const { data: me } = useMe();
  const logout = useLogout();

  // The deployment's optional Monitor heartbeat runs on every UI.
  useHeartbeatLoop();

  return (
    <div className="relative min-h-screen bg-background">
      <div aria-hidden className="sig-grid pointer-events-none absolute inset-x-0 top-0 h-80" />

      <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
          <Link to="/" aria-label={`${SIG_NAME} home`}>
            <SigWordmark />
          </Link>
          <NavLinks className="hidden md:flex" />

          <div className="ml-auto flex items-center gap-2">
            <OrgChip />
            <ThemeToggle />
            <Link
              to="/profile"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground ring-2 ring-background transition-transform hover:scale-105"
              aria-label="Your profile"
              title={me?.email}
            >
              {initials(me?.firstName, me?.lastName, me?.email?.[0]?.toUpperCase() ?? '?')}
            </Link>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Sign out"
              title="Sign out"
              disabled={logout.isPending}
              onClick={() => logout.mutate()}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <NavLinks className="overflow-x-auto px-6 pb-3 md:hidden" />
      </header>

      <main className="relative mx-auto max-w-6xl px-6 py-10 duration-500 animate-in fade-in">
        <Outlet />
      </main>

      <footer className="mx-auto max-w-6xl px-6 pb-10 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        {SIG_NAME} · Powered by SELISE Blocks
      </footer>
    </div>
  );
}
