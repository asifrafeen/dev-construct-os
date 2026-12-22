import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BadgeCheck, Building2, KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useMe } from '@/features/users/hooks';
import { useMyOrgsWithActive } from '@/features/orgs/hooks';
import { formatRelative } from '@/lib/utils';
import { Eyebrow } from '../brand';

function greeting(hour: number): string {
  if (hour < 5) return 'Good evening';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function Tile({
  label,
  icon,
  value,
  children,
}: Readonly<{ label: string; icon: ReactNode; value: ReactNode; children?: ReactNode }>) {
  return (
    <div className="group rounded-lg border bg-card p-5 transition-shadow hover:shadow-[4px_4px_0_0_hsl(var(--primary))]">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">{label}</p>
        <span className="text-primary">{icon}</span>
      </div>
      <div className="mt-4 text-2xl font-bold tracking-tight">{value}</div>
      {children && <div className="mt-2 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

/** Sig's home: who you are signed in as and what your account can do. */
export function SigHomePage() {
  const { data: me } = useMe();
  const { orgs, isPending: orgsPending } = useMyOrgsWithActive();
  const firstName = me?.firstName?.trim();
  const sessionOrg = orgs.find((o) => o.itemId === me?.organizationId);

  return (
    <div className="space-y-10">
      <section>
        <Eyebrow>Home</Eyebrow>
        <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
          {greeting(new Date().getHours())}
          {firstName ? `, ${firstName}` : ''}.
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Signed in as <span className="font-medium text-foreground">{me?.email}</span>
          {me?.lastLoggedInTime ? <> · last sign-in {formatRelative(me.lastLoggedInTime)}</> : null}
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile
          label="Account"
          icon={<BadgeCheck className="h-4 w-4" />}
          value={me?.isVerified ? 'Verified' : 'Not verified'}
        >
          {me?.active === false ? 'This account is inactive.' : 'Active and in good standing.'}
        </Tile>

        <Tile
          label="Two-step"
          icon={me?.mfaEnabled ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
          value={me?.mfaEnabled ? 'On' : 'Off'}
        >
          {me?.mfaEnabled ? 'A code is asked for at sign-in.' : 'Only your password protects this account.'}
        </Tile>

        <Tile
          label="Organisations"
          icon={<Building2 className="h-4 w-4" />}
          value={orgsPending ? '…' : orgs.length}
        >
          {sessionOrg?.name ? `Working in ${sessionOrg.name}.` : 'Organisations you belong to.'}
        </Tile>

        <Tile label="Access" icon={<KeyRound className="h-4 w-4" />} value={me?.roles?.length ?? 0}>
          {me?.roles?.length === 1 ? 'role' : 'roles'} · {me?.permissions?.length ?? 0} permissions
        </Tile>
      </section>

      <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="rounded-lg border bg-card p-6">
          <Eyebrow className="text-muted-foreground">Your roles</Eyebrow>
          {me?.roles?.length ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {me.roles.map((role) => (
                <li key={role} className="rounded-full border bg-secondary px-3 py-1 font-mono text-xs text-secondary-foreground">
                  {role}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">No roles in this organisation yet.</p>
          )}
        </div>

        <Link
          to="/profile"
          className="group flex flex-col justify-between rounded-lg bg-foreground p-6 text-background transition-transform hover:-translate-y-0.5"
        >
          <Eyebrow className="text-background/70">Profile</Eyebrow>
          <span className="mt-6 flex items-end justify-between gap-4 text-xl font-bold leading-tight">
            See your account details
            <ArrowUpRight className="h-6 w-6 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </Link>
      </section>
    </div>
  );
}
