import type { ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Loader2, RotateCcw, ShieldCheck } from 'lucide-react';
import { Captcha } from '@/features/auth/captcha-widget';
import { ProviderButton } from '@/features/auth/provider-button';
import { HOSTED, mfaDestination, useSignIn, type SignIn } from '@/features/auth/use-sign-in';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/misc';
import { ThemeToggle } from '@/components/theme-toggle';
import { Eyebrow, SIG_NAME, SigMark, SigWordmark } from './brand';

/**
 * Sig's landing page, which is also its sign-in page: signed-out visitors land here from
 * any route. The behaviour is the shared one in features/auth/use-sign-in.ts (the same
 * methods, MFA step and hand-offs as Construct OS); only the page is Sig's own.
 */

const POINTS = [
  { n: '01', title: 'One account', body: 'The same sign-in as the rest of your workspace.' },
  { n: '02', title: 'Your organisation', body: 'Land in the organisation you work in, with its roles.' },
  { n: '03', title: 'Secure by default', body: 'Two-step verification and session control built in.' },
];

const inputClass = 'h-11 rounded-md bg-background px-3.5';
const providerClass =
  'rounded-md border-border bg-card hover:bg-accent dark:border-border dark:bg-card dark:hover:bg-accent';

function Notice({ tone, children }: Readonly<{ tone: 'warn' | 'error' | 'ok'; children: ReactNode }>) {
  const tones = {
    warn: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
    error: 'border-destructive/40 bg-destructive/10 text-destructive',
    ok: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
  } as const;
  return <div className={`mt-5 rounded-md border-l-4 p-3 text-sm ${tones[tone]}`}>{children}</div>;
}

function Submit({ busy, busyText, idleText, disabled }: Readonly<{ busy: boolean; busyText: string; idleText: string; disabled: boolean }>) {
  return (
    <Button type="submit" className="group h-11 w-full rounded-md text-[15px] font-semibold" disabled={disabled}>
      {busy ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          {busyText}
        </>
      ) : (
        <>
          {idleText}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </>
      )}
    </Button>
  );
}

/** Second step: IAM accepted the password and wants a code. */
function CodeStep({ s }: Readonly<{ s: SignIn }>) {
  if (!s.challenge) return null;
  return (
    <>
      <Eyebrow>Step 2 of 2</Eyebrow>
      <h2 className="mt-3 text-2xl font-bold tracking-tight">Check {mfaDestination(s.challenge)}</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Enter the code we sent to finish signing in
        {s.username ? (
          <>
            {' '}
            as <span className="font-medium text-foreground">{s.username}</span>
          </>
        ) : null}
        .
      </p>

      <form className="mt-6 space-y-4" onSubmit={s.onVerifyMfa}>
        <label htmlFor="sig-mfa-code" className="sr-only">
          Verification code
        </label>
        <Input
          id="sig-mfa-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          placeholder="••••••"
          className="h-14 rounded-md bg-background text-center font-mono text-2xl tracking-[0.5em]"
          value={s.mfaCode}
          onChange={(e) => s.setMfaCode(e.target.value.replaceAll(/\s/g, ''))}
          disabled={s.busy || s.resending}
        />
        <Submit
          busy={s.busy}
          busyText="Verifying…"
          idleText="Verify"
          disabled={s.busy || s.resending || s.mfaCode.trim().length === 0}
        />
      </form>

      {s.error != null && <Notice tone="error">{s.error}</Notice>}
      {s.notice != null && (
        <Notice tone="ok">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            {s.notice}
          </span>
        </Notice>
      )}

      <div className="mt-6 flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={s.onCancelMfa}
          disabled={s.busy || s.resending}
          className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Start over
        </button>
        <button
          type="button"
          onClick={s.onResendMfa}
          disabled={s.busy || s.resending || s.resendCooldown.remaining > 0}
          className="inline-flex items-center gap-1.5 font-medium text-primary transition-colors hover:underline disabled:pointer-events-none disabled:font-normal disabled:text-muted-foreground"
        >
          {s.resending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
          {s.resending ? 'Sending…' : 'Resend code'}
          {s.resendCooldown.label && ` (${s.resendCooldown.label})`}
        </button>
      </div>
    </>
  );
}

/** Social providers and the hosted Blocks login, under the form or in its place. */
function OtherWays({ s }: Readonly<{ s: SignIn }>) {
  if (s.providers.length === 0 && !s.hostedLogin) return null;
  const disabled = s.busy || s.blocked || !!s.pendingProvider;
  return (
    <div className="mt-6 space-y-2">
      {s.plan.passwordForm && (
        <p className="pb-2 text-center font-mono text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
          or continue with
        </p>
      )}
      {s.providers.length > 0 && (
        <div className={`grid gap-2 ${s.providers.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {s.providers.map((p) => (
            <ProviderButton
              key={p.provider}
              provider={p}
              busy={s.pendingProvider === p.provider}
              disabled={disabled}
              compact={s.providers.length > 2}
              onSelect={s.onProvider}
              className={providerClass}
            />
          ))}
        </div>
      )}
      {s.hostedLogin && (
        <Button
          type="button"
          variant="outline"
          className={`h-11 w-full ${providerClass}`}
          disabled={disabled}
          onClick={s.onHostedLogin}
        >
          <ShieldCheck className="h-4 w-4 text-primary" />
          {s.pendingProvider === HOSTED ? 'Redirecting to SELISE Blocks…' : 'SELISE Blocks'}
        </Button>
      )}
    </div>
  );
}

/** First step: whichever methods the project has switched on. */
function SignInStep({ s }: Readonly<{ s: SignIn }>) {
  const formError = s.error ?? (s.plan.passwordForm ? s.captcha.loadError : null);
  return (
    <>
      <Eyebrow>Sign in</Eyebrow>
      <h2 className="mt-3 text-2xl font-bold tracking-tight">Welcome to {SIG_NAME}</h2>
      <p className="mt-2 text-sm text-muted-foreground">Use your workspace account to continue.</p>

      {s.sessionEnded && (
        <Notice tone="warn">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Your session has ended. Sign in again to continue.
          </span>
        </Notice>
      )}

      {s.blocked && (
        <Notice tone="warn">
          <p className="font-medium">Configuration needed</p>
          <ul className="mt-1 list-inside list-disc space-y-1 text-muted-foreground">
            {s.issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </Notice>
      )}

      {s.loadingOptions ? (
        <div role="status" aria-busy="true" className="mt-6 space-y-3">
          <span className="sr-only">Loading sign-in options…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} aria-hidden className="h-11 w-full rounded-md bg-muted motion-safe:animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {s.plan.passwordForm && (
            <form className="mt-6 space-y-4" onSubmit={s.onSubmit}>
              <div className="space-y-1.5">
                <label htmlFor="sig-username" className="text-sm font-medium">
                  Email
                </label>
                <Input
                  id="sig-username"
                  type="email"
                  autoComplete="username"
                  required
                  placeholder="name@company.com"
                  className={inputClass}
                  value={s.username}
                  onChange={(e) => s.setUsername(e.target.value)}
                  disabled={s.busy || s.blocked}
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <label htmlFor="sig-password" className="text-sm font-medium">
                    Password
                  </label>
                  <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                    Forgot it?
                  </Link>
                </div>
                <Input
                  id="sig-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className={inputClass}
                  value={s.password}
                  onChange={(e) => s.setPassword(e.target.value)}
                  disabled={s.busy || s.blocked}
                />
              </div>
              {s.captcha.enabled && <Captcha {...s.captcha.props} className="flex justify-center" />}
              <Submit
                busy={s.busy}
                busyText="Signing in…"
                idleText="Continue"
                disabled={s.busy || s.blocked || !!s.pendingProvider || s.captcha.blocking}
              />
            </form>
          )}

          {formError != null && <Notice tone="error">{formError}</Notice>}

          <OtherWays s={s} />

          {s.noSignIn && (
            <Notice tone="warn">
              Sign-in isn&apos;t available for this project right now. Contact your administrator.
            </Notice>
          )}
        </>
      )}

      {s.canSignUp && (
        <p className="mt-6 text-sm text-muted-foreground">
          No account yet?{' '}
          <Link to="/signup" className="font-semibold text-primary hover:underline">
            Create one
          </Link>
        </p>
      )}
    </>
  );
}

export function SigLandingPage() {
  const s = useSignIn();

  if (s.isChecking) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <SigMark className="h-12 w-12 motion-safe:animate-pulse" />
        <p className="font-mono text-xs uppercase tracking-[0.24em] text-muted-foreground">Checking your session</p>
      </div>
    );
  }

  if (s.isLoggedIn) return <Navigate to="/" replace />;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div aria-hidden className="sig-grid absolute inset-0" />
      <div
        aria-hidden
        className="absolute -top-40 left-1/2 h-[28rem] w-[56rem] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl"
      />
      <div aria-hidden className="absolute -bottom-40 -right-20 h-96 w-96 rounded-full bg-amber-400/20 blur-3xl" />

      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <SigWordmark />
        <ThemeToggle />
      </header>

      <main className="relative mx-auto grid w-full max-w-6xl flex-1 gap-12 px-6 pb-20 pt-4 lg:grid-cols-[1fr_26rem] lg:content-center lg:items-center lg:gap-20 lg:pb-24">
        <section className="duration-700 animate-in fade-in slide-in-from-left-4">
          <Eyebrow>{SIG_NAME} · workspace</Eyebrow>
          <h1 className="mt-5 text-5xl font-black leading-[1.02] tracking-tight sm:text-6xl">
            Sign in once.
            <span className="block bg-gradient-to-r from-primary via-fuchsia-500 to-amber-500 bg-clip-text text-transparent">
              Carry on anywhere.
            </span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
            {SIG_NAME} runs on SELISE Blocks, so your account, organisation and roles come with you.
          </p>

          <ol className="mt-10 grid gap-6 sm:grid-cols-3">
            {POINTS.map((p) => (
              <li key={p.n} className="border-t-2 border-foreground/80 pt-4">
                <span className="font-mono text-xs text-primary">{p.n}</span>
                <p className="mt-1 font-semibold">{p.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="relative rounded-lg border bg-card/95 p-7 shadow-[8px_8px_0_0_hsl(var(--foreground)/0.9)] backdrop-blur duration-700 animate-in fade-in slide-in-from-bottom-4 sm:p-8">
          {s.challenge ? <CodeStep s={s} /> : <SignInStep s={s} />}
        </section>
      </main>

      <footer className="relative mx-auto w-full max-w-6xl px-6 pb-8 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
        © {new Date().getFullYear()} {SIG_NAME} · Secured by SELISE Blocks
      </footer>
    </div>
  );
}
