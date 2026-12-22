import type { ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { useMe } from '@/features/users/hooks';
import { useLogout } from '@/features/auth/hooks';
import { formatDate, initials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/layout';
import { Eyebrow } from '../brand';

function Row({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="grid gap-1 border-b py-4 last:border-b-0 sm:grid-cols-[12rem_1fr] sm:gap-6">
      <dt className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-sm">{children}</dd>
    </div>
  );
}

const dash = <span className="text-muted-foreground">—</span>;

/** Sig's profile: the signed-in account as IAM reports it, and the way out. */
export function SigProfilePage() {
  const { data: me } = useMe();
  const logout = useLogout();
  const name = [me?.firstName, me?.lastName].filter(Boolean).join(' ');

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      <aside className="space-y-5">
        <Eyebrow>Profile</Eyebrow>
        <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-primary text-3xl font-black text-primary-foreground shadow-[6px_6px_0_0_hsl(var(--foreground)/0.9)]">
          {initials(me?.firstName, me?.lastName, me?.email?.[0]?.toUpperCase() ?? '?')}
        </div>
        <div>
          <h1 className="text-2xl font-black tracking-tight">{name || me?.email}</h1>
          {name && <p className="mt-1 text-sm text-muted-foreground">{me?.email}</p>}
        </div>
        <Button variant="outline" disabled={logout.isPending} onClick={() => logout.mutate()}>
          <LogOut className="h-4 w-4" />
          {logout.isPending ? 'Signing out…' : 'Sign out'}
        </Button>
      </aside>

      <section className="rounded-lg border bg-card px-6 py-2">
        <dl>
          <Row label="First name">{me?.firstName || dash}</Row>
          <Row label="Last name">{me?.lastName || dash}</Row>
          <Row label="Email">{me?.email || dash}</Row>
          <Row label="Phone">{me?.phoneNumber || dash}</Row>
          <Row label="Language">{me?.language || dash}</Row>
          <Row label="Two-step">
            {me?.mfaEnabled ? 'On' : 'Off'}
            {me?.mfaEnabled && me.isMfaVerified === false ? ' (not confirmed yet)' : ''}
          </Row>
          <Row label="Roles">{me?.roles?.length ? me.roles.join(', ') : dash}</Row>
          <Row label="Sign-ins">
            {me?.logInCount ?? 0}
            {me?.lastLoggedInTime ? ` · last ${formatDate(me.lastLoggedInTime)}` : ''}
          </Row>
          <Row label="User id">
            <span className="inline-flex items-center gap-2 font-mono text-xs">
              {me?.itemId}
              {me?.itemId && <CopyButton text={me.itemId} />}
            </span>
          </Row>
        </dl>
      </section>
    </div>
  );
}
