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
    if (data?.error?.code === 'ACCOUNT_DISABLED' && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('reler:account-disabled'));
    }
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
    adminOverview: async () => (await call('GET', '/admin/overview')).overview,
    adminUsers: (cursor) => call('GET', '/admin/users' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : '')),
    adminIncidents: (cursor) => call('GET', '/admin/incidents' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : '')),
    adminAdjustCredits: async (uid, data) => (await call('POST', '/admin/users/' + encodeURIComponent(uid) + '/credits', data)).user,
    adminSetAccountDisabled: async (uid, data) => (await call('POST', '/admin/users/' + encodeURIComponent(uid) + '/account', data)).user,
    adminUserHistory: (uid, cursor) => call('GET', '/admin/users/' + encodeURIComponent(uid) + '/history' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : '')),
    resolveIncident: (id, action, reason) => call('POST', '/swaps/' + encodeURIComponent(id) + '/incidents/resolve', { action, reason }),
    listBooks: async () => (await call('GET', '/books')).books,
    createBook: async (data) => (await call('POST', '/books', data)).book,
    updateBook: async (bookId, data) => (await call('PATCH', `/books/${bookId}`, data)).book,
    setBookStatus: async (bookId, status) =>
      (await call('PATCH', `/books/${bookId}/status`, { status })).book,
    deleteBook: (bookId) => call('DELETE', `/books/${bookId}`),


    getSwap: async (id) => (await call('GET', '/swaps/' + id)).swap,
    rejectSwap: async (id) => (await call('POST', '/swaps/' + id + '/reject', {})).swap,
    proposeMeeting: async (id, data) => (await call('POST', '/swaps/' + id + '/meeting', data)).swap,
    acceptMeeting: async (id, version) => (await call('POST', '/swaps/' + id + '/meeting/accept', { version })).swap,
    createDeliveryToken: (id) => call('POST', '/swaps/' + id + '/confirmation-token', {}),
    confirmReceipt: async (id, code) => (await call('POST', '/swaps/' + id + '/confirm-receipt', { code })).swap,
    reviewSwap: async (id, rating, feedback) => (await call('POST', '/swaps/' + id + '/reviews', { rating, feedback })).swap,
    reportIncident: async (id, reason, source = 'troca') => (await call('POST', '/swaps/' + id + '/incidents', { reason, source })).swap,
    listMessages: (id, cursor) => call('GET', '/swaps/' + id + '/messages' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : '')),
    markSwapRead: (id, timestamp) => call('POST', '/swaps/' + id + '/read', { timestamp }),
    listSwapPage: (cursor) => call('GET', '/swaps' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : '')),
    listSwaps: async () => (await call('GET', '/swaps')).swaps,
    proposeSwap: async (data) => (await call('POST', '/swaps', data)).swap,
    acceptSwap: async (swapId) => (await call('POST', `/swaps/${swapId}/accept`, {})).swap,
    cancelSwap: async (swapId) => (await call('POST', `/swaps/${swapId}/cancel`, {})).swap,
    sendSwapMessage: async (swapId, text, messageId) =>
      (await call('POST', `/swaps/${swapId}/messages`, { text, messageId })).message,
  };
}
