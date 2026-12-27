/** Converte erros do Supabase/rede em mensagens legíveis em português */
export function getErrorMessage(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error);

  const msg = raw.toLowerCase();
  if (msg.includes('failed to fetch') || msg.includes('network')) return 'Sem conexão. Verifique sua internet e tente de novo.';
  if (msg.includes('rate limit') || msg.includes('only request this after')) return 'Muitas tentativas seguidas. Aguarde um pouco e tente novamente.';
  if (msg.includes('signups not allowed') || msg.includes('signup is disabled')) return 'Este e-mail não tem acesso a este app.';
  if (msg.includes('jwt') || msg.includes('not authenticated')) return 'Sua sessão expirou. Entre novamente.';
  if (msg.includes('violates check constraint')) return 'Algum campo está com valor inválido.';
  if (msg.includes('row-level security')) return 'Você não tem permissão para esta ação.';
  return raw || 'Algo deu errado. Tente novamente.';
}

/** Lança o erro do Supabase caso exista, senão devolve os dados */
export function unwrap<T>(result: { data: T | null; error: unknown }): T {
  if (result.error) throw result.error;
  return result.data as T;
}
