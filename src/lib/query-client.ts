import { QueryClient } from '@tanstack/react-query';
import { UnauthorizedError } from '@/lib/blocks-client';

/** The query defaults every UI shares; each UI's root makes one client at load. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // A surviving 401 means the session is gone — retrying won't bring it back.
        retry: (failureCount, error) => !(error instanceof UnauthorizedError) && failureCount < 2,
      },
    },
  });
}
