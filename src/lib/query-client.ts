import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Bids change; keep pages briefly fresh so back-navigation is instant without going stale.
      staleTime: 60_000,
      retry: 1,
    },
  },
});
