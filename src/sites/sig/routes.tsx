import { createBrowserRouter } from 'react-router-dom';
import { RequireAuth } from '@/features/auth/require-auth';
import { LoginCallbackPage } from '@/pages/login-callback';
import { SocialCallbackPage } from '@/pages/social-callback';
import { ActivatePage } from '@/pages/activate';
import { SignupPage } from '@/pages/signup';
import { InvitationPage } from '@/pages/invitation';
import { ForgotPasswordPage } from '@/pages/forgot-password';
import { ResetPasswordPage } from '@/pages/reset-password';
import { SigLandingPage } from './landing';
import { SigShell } from './shell';
import { SigHomePage } from './pages/home';
import { SigProfilePage } from './pages/profile';
import { SigNotFoundPage } from './pages/not-found';

/**
 * Sig's routes. The account routes keep the paths Construct OS uses, because IAM and the
 * identity providers send people to them (redirect URIs, activation and recovery links,
 * invitation links); those screens are shared and take Sig's theme from sig.css.
 * Everything behind sign-in is Sig's own.
 */
export const sigRouter = createBrowserRouter([
  { path: '/login', element: <SigLandingPage /> },
  { path: '/login/callback', element: <LoginCallbackPage /> },
  { path: '/callback', element: <SocialCallbackPage /> },
  { path: '/signup', element: <SignupPage /> },
  { path: '/invitation', element: <InvitationPage /> },
  { path: '/activate', element: <ActivatePage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { path: '/oidc/recover/:tenantId', element: <ResetPasswordPage /> },
  {
    path: '/',
    element: (
      <RequireAuth>
        <SigShell />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <SigHomePage /> },
      { path: 'profile', element: <SigProfilePage /> },
      { path: '*', element: <SigNotFoundPage /> },
    ],
  },
]);
