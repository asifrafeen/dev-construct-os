import { useState, type SubmitEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getLoginOptions,
  loginWithPassword,
  mfaChallengeFromError,
  offersNoSignIn,
  signInPlan,
  startSocialLogin,
  submitMfaCode,
  type MfaChallenge,
  type SsoProvider,
} from '@/features/auth/embedded';
import { authErrorCode, authErrorMessage } from '@/features/auth/errors';
import { useCaptcha } from '@/features/auth/captcha-widget';
import { emailSignupAllowed, getSignupSettings, SIGNUP_SETTINGS_KEY } from '@/features/auth/api';
import { mfaErrorCode, mfaErrorMessage, resendMfaCode } from '@/features/auth/mfa';
import { useResendCooldown } from '@/features/auth/use-resend-cooldown';
import { startLogin } from '@/features/auth/sso';
import type { LoginRedirectState } from '@/features/auth/require-auth';
import { ME_KEY, useIsLoggedIn } from '@/features/users/hooks';
import { UnauthorizedError } from '@/lib/blocks-client';
import { BLOCKS, configIssues } from '@/lib/env';

/**
 * Everything a sign-in page does, with no markup: each UI draws its own page around it.
 *
 * The page offers all three routes into the same session:
 *
 *   password + social  embedded — handled in-app, see features/auth/embedded.ts
 *   Continue with Blocks  hosted — bounces through the Blocks login, see features/auth/sso.ts
 *
 * They are not alternatives: each one ends with IAM setting the same HttpOnly
 * session cookie, and they return on different routes (/callback vs
 * /login/callback). VITE_BLOCKS_HOSTED_LOGIN=false hides the hosted button.
 *
 * Which of them appear is the project's call (Blocks OS → Sign-in methods): IAM's
 * login options say what works on this page and on the hosted one for this app, and
 * the page shows only that — see signInPlan in features/auth/embedded.ts.
 */

/** pendingProvider marker for the hosted flow — never collides with a provider name. */
export const HOSTED = '__blocks_hosted__';

/**
 * Where an MFA code was sent, phrased for a sentence. IAM reports the channel as
 * "Email" (mfa_type 2); anything else it grows later is printed as-is rather than
 * guessed at.
 */
export function mfaDestination(challenge: MfaChallenge): string {
  const named = challenge.methods.trim();
  if (named) return named.toLowerCase() === 'email' ? 'your email' : named;
  return challenge.type === 2 ? 'your email' : 'your registered device';
}

/** Cache key of the login options; a refused sign-in drops it so the page re-asks IAM. */
const LOGIN_OPTIONS_KEY = ['auth', 'login-options'] as const;

/** IAM refuses a method the project has switched off since this page loaded. */
const METHOD_TURNED_OFF = 'login_method_not_allowed';

export function useSignIn() {
  const { isLoggedIn, isChecking } = useIsLoggedIn();
  const navigate = useNavigate();
  const qc = useQueryClient();
  // Set when the app sent the user here because IAM would not renew their session.
  const sessionEnded = !!(useLocation().state as LoginRedirectState | null)?.sessionEnded;

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<string | null>(null);

  /**
   * Set once the password is accepted but IAM still wants a code. It swaps the form
   * for the code entry rather than routing anywhere: the challenge only lives in this
   * component, so a reload has to start the sign-in over — which is also the only way
   * to get a fresh code, since a new attempt is what mints one.
   */
  const [challenge, setChallenge] = useState<MfaChallenge | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  /** Confirmation that a new code went out — cleared by the next action. */
  const [notice, setNotice] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const resendCooldown = useResendCooldown();

  const issues = configIssues();

  /**
   * The challenge guards the password form only, and it is shown up front rather
   * than after a rejection: IAM will not tell us whether *this* account is close to
   * a lockout without being asked, so waiting for `captcha_enabled` would mean one
   * wasted round trip on every protected sign-in. The social and hosted buttons hand
   * off to a provider and never carry a code, so they stay unguarded.
   */
  const captcha = useCaptcha();

  // Which methods this project has switched on for this app. Nothing is drawn until it
  // answers, so a method that is off never flashes up first. A failure is not fatal —
  // the page then offers everything it is configured for and IAM refuses what is off.
  const { data: options, isPending: loadingOptions } = useQuery({
    queryKey: LOGIN_OPTIONS_KEY,
    queryFn: getLoginOptions,
    staleTime: 5 * 60_000,
    retry: false,
  });

  // Whether this project takes self-service registrations. Unauthenticated, so it
  // resolves on a cold load; a failure just leaves the link hidden rather than
  // offering a page that would only be refused.
  const { data: signupSettings } = useQuery({
    queryKey: SIGNUP_SETTINGS_KEY,
    queryFn: getSignupSettings,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const blocked = issues.length > 0;
  const canSignUp = emailSignupAllowed(signupSettings);
  const plan = signInPlan(options, BLOCKS.hostedLogin && !!BLOCKS.oidcClientId);
  const { providers, hostedLogin } = plan;
  const noSignIn = offersNoSignIn(plan);

  /** A method switched off since this page loaded: re-ask IAM so the page drops it. */
  function refreshOptionsIfTurnedOff(e: unknown) {
    if (authErrorCode(e) === METHOD_TURNED_OFF) {
      void qc.invalidateQueries({ queryKey: LOGIN_OPTIONS_KEY });
    }
  }

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await loginWithPassword(username, password, captcha.code || undefined);
      if (result.status === 'mfa-required') {
        // Credentials were fine — there is simply no cookie until the code lands.
        setChallenge(result.challenge);
        setMfaCode('');
        setNotice(null);
        // This attempt *is* the first send, so the resend button starts cold.
        resendCooldown.start();
        return;
      }
      // The cookie now exists; /iam/me is the source of truth for the session.
      await qc.invalidateQueries({ queryKey: ME_KEY });
      navigate('/', { replace: true });
    } catch (e) {
      setError(authErrorMessage(e));
      refreshOptionsIfTurnedOff(e);
      // A solved code is single-use, so a retry needs a fresh one whatever the
      // failure was. This also picks up the site key IAM names when it is the
      // rejection reason, which is how a project that switched CAPTCHA on since
      // this page loaded still gets a working challenge.
      captcha.handleError(e);
    } finally {
      setBusy(false);
    }
  }

  /** Second leg: the code goes back with the mfa_id, and that is what sets the cookie. */
  async function onVerifyMfa(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challenge) return;
    setBusy(true);
    setError(null);
    try {
      await submitMfaCode(challenge, mfaCode.trim());
      await qc.invalidateQueries({ queryKey: ME_KEY });
      navigate('/', { replace: true });
    } catch (e) {
      setError(authErrorMessage(e));
      setMfaCode('');
      // A timed-out challenge cannot be retried — the whole sign-in starts again.
      if (authErrorCode(e) === 'mfa_session_expired') {
        setChallenge(null);
        captcha.reset();
        return;
      }
      // The id survives a wrong code today, so the user simply retypes. This picks up
      // a replacement if IAM ever starts issuing one, instead of retrying a dead id.
      const next = mfaChallengeFromError(e);
      if (next) setChallenge(next);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Send another code, through IAM's own resend endpoint.
   *
   * `mfa/resend` takes only the mfaId: IAM looks the pending attempt up in its cache
   * and mails a new code for the same user, so no credential is re-sent and the
   * project's CAPTCHA is not involved. The challenge keeps the id it already has —
   * see resendMfaCode for what the response's replacement id would have bought.
   *
   * Caveat worth knowing: IAM decorates this endpoint with `[Authorize]`, and on this
   * screen there is no session yet (the cookie only arrives once a code is accepted).
   * Against dev IAM an anonymous call is refused with 401 / `www-authenticate: Bearer`,
   * which lands in the UnauthorizedError branch below. It does succeed for a returning
   * visitor whose refresh cookie is still good, since blocksFetch renews and replays
   * the request before giving up — so this is not dead code. Making it work for
   * everyone is a one-line server change — `[AllowAnonymous]` on
   * MfaController.ResendOtp, which is safe: the mfaId is the only thing it accepts and
   * it addresses nothing else.
   */
  async function onResendMfa() {
    if (!challenge || resendCooldown.remaining > 0) return;
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      await resendMfaCode(challenge.mfaId);
      setMfaCode('');
      setNotice('A new code is on its way.');
      resendCooldown.start();
    } catch (e) {
      // The pending attempt has aged out of IAM's cache, so there is nothing left to
      // resend against — only a fresh sign-in mints a new one.
      if (mfaErrorCode(e) === 'invalid_two_factor_id') {
        setError('This sign-in attempt has expired. Start over to get a new code.');
      } else if (e instanceof UnauthorizedError) {
        setError('A new code could not be sent from this screen. Start over to have one sent.');
      } else {
        setError(mfaErrorMessage(e));
      }
    } finally {
      setResending(false);
    }
  }

  /** Abandon the challenge. Re-submitting the form mints a new id and a new code. */
  function onCancelMfa() {
    setChallenge(null);
    setMfaCode('');
    setError(null);
    setNotice(null);
    resendCooldown.clear();
    // The solved challenge from the first leg is spent, so the retry needs a new one.
    captcha.reset();
  }

  function onProvider(provider: SsoProvider) {
    setPendingProvider(provider.provider);
    setError(null);
    // Redirects the browser on success, so nothing after this resolves.
    startSocialLogin(provider).catch((e) => {
      setError(authErrorMessage(e));
      setPendingProvider(null);
      refreshOptionsIfTurnedOff(e);
    });
  }

  /** Hand off to the Blocks-hosted login; it returns on /login/callback. */
  function onHostedLogin() {
    setPendingProvider(HOSTED);
    setError(null);
    startLogin().catch((e) => {
      setError(authErrorMessage(e));
      setPendingProvider(null);
    });
  }

  return {
    // Session
    isLoggedIn,
    isChecking,
    sessionEnded,
    // Password form
    username,
    setUsername,
    password,
    setPassword,
    captcha,
    // What the project offers
    issues,
    blocked,
    loadingOptions,
    plan,
    providers,
    hostedLogin,
    noSignIn,
    canSignUp,
    // Progress and feedback
    busy,
    error,
    pendingProvider,
    // Second step
    challenge,
    mfaCode,
    setMfaCode,
    notice,
    resending,
    resendCooldown,
    // Actions
    onSubmit,
    onVerifyMfa,
    onResendMfa,
    onCancelMfa,
    onProvider,
    onHostedLogin,
  };
}

export type SignIn = ReturnType<typeof useSignIn>;
