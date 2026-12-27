import { MutationCache, QueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '../lib/errors';
import { toast } from '../lib/toast';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
  // Qualquer falha ao salvar vira um aviso na tela
  mutationCache: new MutationCache({
    onError: (error) => toast(getErrorMessage(error), 'error'),
  }),
});
