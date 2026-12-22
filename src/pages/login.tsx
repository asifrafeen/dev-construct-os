import type { CSSProperties } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Blocks,
  Check,
  Database,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { SsoProvider } from '@/features/auth/embedded';
import { Captcha } from '@/features/auth/captcha-widget';
import { ProviderButton } from '@/features/auth/provider-button';
import { HOSTED, mfaDestination, useSignIn } from '@/features/auth/use-sign-in';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/misc';
import { ThemeToggle } from '@/components/theme-toggle';
import { CURRENT_SITE_NAME } from '@/sites/current';

/**
 * The Construct OS sign-in page, also Hive's (in Hive's colours, via the brand-* tokens).
 * What it does — which methods show, the password and MFA steps, the social and hosted
 * hand-offs — lives in features/auth/use-sign-in.ts; this file is only how it is drawn.
 */

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'One sign-in for your workspace',
    body: 'Access your project tools and services from one place.',
  },
  {
    icon: Users,
    title: 'Users and roles',
    body: 'Invite, activate and manage your project members from one place.',
  },
  {
    icon: Database,
    title: 'Data and storage',
    body: 'Query your collections and browse uploaded files without leaving the console.',
  },
];

/** Decorative dot grid for the brand panel — pure CSS, no asset to load. */
const DOT_GRID: CSSProperties = {
  backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)',
  backgroundSize: '22px 22px',
};

/** A submit button's label: a spinner while busy, otherwise the text with an arrow. */
function SubmitLabel({ busy, busyText, idleText }: Readonly<{ busy: boolean; busyText: string; idleText: string }>) {
  return busy ? (
    <>
      <Loader2 className="h-4 w-4 animate-spin" />
      {busyText}
    </>
  ) : (
    <>
      {idleText}
      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
    </>
  );
}

/**
 * The social providers and the hosted login. Under the password form they sit below a
 * "more ways to sign in" divider; without the form they are the sign-in, so no divider.
 */
function OtherSignInOptions({
  providers,
  hostedLogin,
  afterForm,
  pendingProvider,
  disabled,
  onProvider,
  onHostedLogin,
}: Readonly<{
  providers: SsoProvider[];
  hostedLogin: boolean;
  afterForm: boolean;
  pendingProvider: string | null;
  disabled: boolean;
  onProvider: (provider: SsoProvider) => void;
  onHostedLogin: () => void;
}>) {
  return (
    <div className={afterForm ? undefined : 'mt-4'}>
      {afterForm && (
        <div className="mt-8 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
            more ways to sign in
          </span>
          <span className="h-px flex-1 bg-border" />
        </div>
      )}

      {providers.length > 0 && (
        <div
          className={`mt-4 grid gap-2 ${providers.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}
        >
          {providers.map((p) => (
            <ProviderButton
              key={p.provider}
              provider={p}
              busy={pendingProvider === p.provider}
              disabled={disabled}
              compact={providers.length > 2}
              onSelect={onProvider}
            />
          ))}
        </div>
      )}

      {hostedLogin && (
        <Button
          type="button"
          variant="outline"
          className={`h-11 w-full rounded-xl border-brand-line bg-white/70 hover:bg-white dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 ${providers.length > 0 ? 'mt-2' : 'mt-4'}`}
          disabled={disabled}
          onClick={onHostedLogin}
        >
          <Blocks className="h-4 w-4 text-primary" />
          <span>
            {pendingProvider === HOSTED
              ? 'Redirecting to SELISE Blocks…'
              : 'SELISE Blocks'}
          </span>
        </Button>
      )}
    </div>
  );
}

/** Placeholder for the sign-in methods until IAM says which ones this project has on. */
function SignInOptionsSkeleton() {
  return (
    <div role="status" aria-busy="true" className="mt-8 space-y-4">
      <span className="sr-only">Loading sign-in options…</span>
      <div aria-hidden className="space-y-4">
        <div className="h-12 w-full rounded-xl bg-muted motion-safe:animate-pulse" />
        <div className="h-12 w-full rounded-xl bg-muted motion-safe:animate-pulse" />
        <div className="h-12 w-full rounded-xl bg-muted motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

/** IAM answered, and this project offers no way in from this app. */
function NoSignInAvailable() {
  return (
    <p className="mt-8 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-700 dark:text-amber-400">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      Sign-in isn&apos;t available for this project right now. Contact your administrator.
    </p>
  );
}

export function LoginPage() {
  const {
    isLoggedIn,
    isChecking,
    sessionEnded,
    username,
    setUsername,
    password,
    setPassword,
    captcha,
    issues,
    blocked,
    loadingOptions,
    plan,
    providers,
    hostedLogin,
    noSignIn,
    canSignUp,
    busy,
    error,
    pendingProvider,
    challenge,
    mfaCode,
    setMfaCode,
    notice,
    resending,
    resendCooldown,
    onSubmit,
    onVerifyMfa,
    onResendMfa,
    onCancelMfa,
    onProvider,
    onHostedLogin,
  } = useSignIn();

  if (isChecking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <Blocks className="h-6 w-6 text-primary" />
        </span>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Checking your session…
        </p>
      </div>
    );
  }

  if (isLoggedIn) return <Navigate to="/" replace />;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* ── Brand panel (large screens only) ───────────────────────────── */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-deep via-brand to-brand-soft p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute inset-0 opacity-[0.12]" style={DOT_GRID} />
        <div
          aria-hidden
          className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-white/20 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-black/20 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
            <Blocks className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">{CURRENT_SITE_NAME}</span>
        </div>

        <div className="relative max-w-md space-y-10">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
              Your project, connected
            </p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight">
              <span className="block">Build together.</span>
              <span className="block text-white/80">Run with clarity.</span>
            </h1>
            <p className="max-w-sm text-base leading-relaxed text-white/75">
              One workspace for your people, data, and services on SELISE Blocks.
            </p>
          </div>

          <ul className="divide-y divide-white/15 border-t border-white/15">
            {HIGHLIGHTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4 py-5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="space-y-1">
                  <p className="font-medium leading-none">{title}</p>
                  <p className="text-sm leading-relaxed text-white/70">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">
          © {new Date().getFullYear()} SELISE · Powered by Blocks
        </p>
      </aside>

      {/* ── Sign-in panel ──────────────────────────────────────────────── */}
      <main className="relative flex flex-col justify-center overflow-hidden bg-gradient-to-br from-brand-canvas-a via-brand-canvas-b to-brand-canvas-c px-5 py-16 dark:from-brand-night-a dark:via-brand-night-b dark:to-brand-night-c sm:px-10">
        <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-glow-a/35 blur-3xl dark:bg-brand/20" />
        <div aria-hidden className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-brand-glow-b/35 blur-3xl dark:bg-brand-soft/15" />
        <div className="absolute right-5 top-5 rounded-full border border-white/70 bg-white/75 shadow-sm dark:border-white/10 dark:bg-white/5">
          <ThemeToggle />
        </div>

        <div className="relative mx-auto w-full max-w-md rounded-[2rem] border border-white/80 bg-white/90 p-7 shadow-[0_30px_80px_-40px_rgb(var(--brand-deep)/0.38)] backdrop-blur-sm duration-500 animate-in fade-in slide-in-from-bottom-2 dark:border-white/10 dark:bg-brand-night-card/90 sm:p-10">
          {/* The brand panel is hidden below lg, so the mark repeats here. */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Blocks className="h-5 w-5 text-primary" />
            </span>
            <span className="text-lg font-semibold tracking-tight">{CURRENT_SITE_NAME}</span>
          </div>

          {challenge ? (
            <>
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Almost there</p>
                <h2 className="text-3xl font-semibold tracking-tight">Two-step verification</h2>
                <p className="text-sm text-muted-foreground">
                  We sent a verification code to {mfaDestination(challenge)}. Enter it below to
                  finish signing in
                  {username ? (
                    <>
                      {' '}
                      as <span className="font-medium text-foreground">{username}</span>
                    </>
                  ) : null}
                  .
                </p>
              </div>

              <form className="mt-6 space-y-4" onSubmit={onVerifyMfa}>
                <div className="space-y-2">
                  <label htmlFor="mfa-code" className="text-sm font-medium">
                    Verification code
                  </label>
                  <Input
                    id="mfa-code"
                    // A code is digits today, but IAM decides its shape — `text` with a
                    // numeric keypad hint keeps a future alphanumeric one typable.
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    // Lets the browser and password managers fill it the moment it lands.
                    autoFocus
                    required
                    placeholder="123456"
                    className="h-12 rounded-xl border-brand-line bg-brand-field text-center text-lg tracking-[0.4em] dark:border-white/10 dark:bg-white/5"
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value.replaceAll(/\s/g, ''))}
                    disabled={busy || resending}
                  />
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="group h-12 w-full rounded-xl bg-brand text-white shadow-lg shadow-brand/20 hover:bg-brand-strong"
                  disabled={busy || resending || mfaCode.trim().length === 0}
                >
                  <SubmitLabel busy={busy} busyText="Verifying…" idleText="Verify and sign in" />
                </Button>
              </form>

              {error != null && (
                <p className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                  {error}
                </p>
              )}

              {notice != null && (
                <p className="mt-4 flex items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-400">
                  <Check className="h-4 w-4 shrink-0" />
                  {notice}
                </p>
              )}

              <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <span>No code yet?</span>
                <button
                  type="button"
                  onClick={onResendMfa}
                  disabled={busy || resending || resendCooldown.remaining > 0}
                  className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline disabled:pointer-events-none disabled:font-normal disabled:text-muted-foreground"
                >
                  {resending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5" />
                  )}
                  {resending ? 'Sending…' : 'Send a new code'}
                  {resendCooldown.label && ` (${resendCooldown.label})`}
                </button>
              </div>

              <button
                type="button"
                onClick={onCancelMfa}
                disabled={busy || resending}
                className="mt-4 flex w-full items-center justify-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to sign in
              </button>
            </>
          ) : (
            <>
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                {CURRENT_SITE_NAME} / Sign in
              </p>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight">
                Welcome back.
                <span className="block font-serif font-normal italic text-brand dark:text-brand-tint">
                  Let&apos;s get to work.
                </span>
              </h2>
              <p className="text-sm text-muted-foreground">Sign in to pick up where you left off.</p>
            </div>

            {sessionEnded && (
              <p className="mt-6 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Your session has ended. Sign in again to continue.
              </p>
            )}

            {blocked && (
              <div className="mt-6 space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm">
                <p className="flex items-center gap-2 font-medium text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Configuration needed
                </p>
                <ul className="list-inside list-disc space-y-1 text-muted-foreground">
                  {issues.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            )}

            {loadingOptions ? (
              <SignInOptionsSkeleton />
            ) : (
            <>
            {plan.passwordForm && (
            <form className="mt-8 space-y-5" onSubmit={onSubmit}>
              <div className="space-y-2">
                <label htmlFor="username" className="text-sm font-medium">
                  Email
                </label>
                <Input
                  id="username"
                  type="email"
                  autoComplete="username"
                  required
                  placeholder="you@company.com"
                  className="h-12 rounded-xl border-brand-line bg-brand-field px-4 dark:border-white/10 dark:bg-white/5"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={busy || blocked}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="password" className="text-sm font-medium">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs text-muted-foreground transition-colors hover:text-primary"
                  >
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  className="h-12 rounded-xl border-brand-line bg-brand-field px-4 dark:border-white/10 dark:bg-white/5"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={busy || blocked}
                />
              </div>

              {captcha.enabled && <Captcha {...captcha.props} className="flex justify-center" />}

              <Button
                type="submit"
                size="lg"
                className="group h-12 w-full rounded-xl bg-brand text-white shadow-lg shadow-brand/20 hover:bg-brand-strong"
                disabled={busy || blocked || !!pendingProvider || captcha.blocking}
              >
                <SubmitLabel busy={busy} busyText="Signing in…" idleText="Sign in" />
              </Button>
            </form>
            )}

            {(error ?? (plan.passwordForm ? captcha.loadError : null)) != null && (
              <p className="mt-4 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {error ?? captcha.loadError}
              </p>
            )}

            {(providers.length > 0 || hostedLogin) && (
              <OtherSignInOptions
                providers={providers}
                hostedLogin={hostedLogin}
                afterForm={plan.passwordForm}
                pendingProvider={pendingProvider}
                disabled={busy || blocked || !!pendingProvider}
                onProvider={onProvider}
                onHostedLogin={onHostedLogin}
              />
            )}

            {noSignIn && <NoSignInAvailable />}
            </>
            )}

            {canSignUp && (
              <p className="mt-8 text-center text-sm text-muted-foreground">
                New here?{' '}
                <Link
                  to="/signup"
                  className="font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  Create an account
                </Link>
              </p>
            )}
            </>
          )}

          <p className="mt-8 flex items-center justify-center gap-1.5 border-t border-border/70 pt-6 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5" />
            Secured by SELISE Blocks
          </p>
        </div>
      </main>
    </div>
  );
}
