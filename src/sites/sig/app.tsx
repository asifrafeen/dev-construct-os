import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { RouterProvider } from 'react-router-dom';
import { createQueryClient } from '@/lib/query-client';
import { I18nProvider } from '@/features/localization/i18n';
import { sigRouter } from './routes';
import './sig.css';

const queryClient = createQueryClient();

/** The Sig UI: sig.* domains. Loaded by main.tsx instead of Construct OS's App. */
export default function SigApp() {
  return (
    <QueryClientProvider client={queryClient}>
      {/* The shared account screens are translated, so they need the provider here too. */}
      <I18nProvider>
        <RouterProvider router={sigRouter} />
      </I18nProvider>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
