const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export class ApiError extends Error {
  constructor(message, { code = 'API_ERROR', statusCode } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Chamada autenticada à API. `getToken` devolve o Firebase ID token atual do usuário logado,
 * de modo que toda requisição é feita em nome dele (o backend nunca confia em ids vindos do corpo).
 */
async function request(getToken, method, path, body) {
  const token = await getToken();
  if (!token) {
    throw new ApiError('Sua sessão expirou. Entre novamente.', { code: 'NO_TOKEN', statusCode: 401 });
  }

  const headers = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique se a API está em execução.',
      { code: 'NETWORK_ERROR' },
    );
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.error?.message || 'Falha ao processar a requisição.', {
      code: data?.error?.code || `HTTP_${response.status}`,
      statusCode: response.status,
    });
  }

  return data;
}

export function createBackendApi(getToken) {
  const call = (method, path, body) => request(getToken, method, path, body);

  return {
    listBooks: async () => (await call('GET', '/books')).books,
    createBook: async (data) => (await call('POST', '/books', data)).book,
    updateBook: async (bookId, data) => (await call('PATCH', `/books/${bookId}`, data)).book,
    setBookStatus: async (bookId, status) =>
      (await call('PATCH', `/books/${bookId}/status`, { status })).book,
    deleteBook: (bookId) => call('DELETE', `/books/${bookId}`),

    listSwaps: async () => (await call('GET', '/swaps')).swaps,
    proposeSwap: async (data) => (await call('POST', '/swaps', data)).swap,
    acceptSwap: async (swapId) => (await call('POST', `/swaps/${swapId}/accept`, {})).swap,
    cancelSwap: async (swapId) => (await call('POST', `/swaps/${swapId}/cancel`, {})).swap,
    completeSwap: async (swapId, rating, feedback) =>
      (await call('POST', `/swaps/${swapId}/complete`, { rating, feedback })).swap,
    sendSwapMessage: async (swapId, text) =>
      (await call('POST', `/swaps/${swapId}/messages`, { text })).message,
  };
}
