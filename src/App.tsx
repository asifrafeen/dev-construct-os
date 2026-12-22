import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { RouterProvider } from 'react-router-dom';
import { router } from '@/routes';
import { createQueryClient } from '@/lib/query-client';
import { I18nProvider } from '@/features/localization/i18n';

const queryClient = createQueryClient();

/** The Construct OS UI: the default domain and local development, and (recoloured) Hive. */
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Inside the query client (it fetches), outside the router (login is translated too). */}
      <I18nProvider>
        <RouterProvider router={router} />
      </I18nProvider>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
