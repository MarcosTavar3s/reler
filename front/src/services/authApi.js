const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

/**
 * Helper para requisições JSON autenticadas ou públicas nas rotas de /auth.
 *
 * @param {string} path Caminho relativo da rota (ex.: '/auth/me')
 * @param {{ method?: string, token?: string, body?: unknown }} [options]
 */
export async function requestJson(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    const netError = new Error(
      'Não foi possível conectar ao servidor backend (verifique se a API está em execução).'
    );
    netError.code = 'NETWORK_ERROR';
    netError.networkUnavailable = true;
    netError.cause = err;
    throw netError;
  }

  if (response.status === 204) {
    return { success: true, statusCode: 204 };
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      data?.error?.message ||
      data?.message ||
      response.statusText ||
      'Falha ao processar a requisição no servidor.';
    const apiError = new Error(message);
    apiError.code = data?.error?.code || `HTTP_${response.status}`;
    apiError.status = response.status;
    apiError.statusCode = response.status;
    apiError.error = data?.error || { code: apiError.code, message };
    throw apiError;
  }

  if (data && typeof data === 'object') {
    const userObj = data.user && typeof data.user === 'object' ? data.user : null;
    return {
      ...(userObj || {}),
      ...data,
      success: true,
      ...(userObj ? { user: userObj } : {}),
      statusCode: response.status,
    };
  }

  return data;
}

/**
 * Consulta a rota /auth/me da API Fastify enviando o Firebase ID Token.
 * Esta rota valida o token, confirma verificação de e-mail e garante o perfil do usuário
 * no Firestore com seu saldo de créditos inicial.
 *
 * @param {string} idToken Firebase JWT ID Token
 * @returns {Promise<{ success: boolean, user?: object, error?: { code: string, message: string } }>}
 */
export async function fetchUserProfile(idToken) {
  if (!idToken) {
    return {
      success: false,
      error: { code: 'NO_TOKEN', message: 'Token de autenticação não fornecido.' },
    };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json().catch(() => null);

    if (response.ok && data?.user) {
      return { success: true, user: data.user };
    }

    return {
      success: false,
      error: data?.error || {
        code: `HTTP_${response.status}`,
        message: response.statusText || 'Falha ao autenticar no servidor.',
      },
      statusCode: response.status,
    };
  } catch (error) {
    console.warn('[authApi] Aviso ao consultar a API backend:', error.message);
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Não foi possível conectar ao servidor backend (verifique se a API está em execução).',
      },
      networkUnavailable: true,
    };
  }
}

/**
 * Envia alterações de perfil para a rota PATCH /auth/profile do backend Fastify.
 *
 * @param {string} idToken Firebase JWT ID Token
 * @param {object} profileData Dados atualizados do perfil
 * @returns {Promise<{ success: boolean, user?: object, error?: { code: string, message: string } }>}
 */
export async function updateUserProfile(idToken, profileData) {
  if (!idToken) {
    return {
      success: false,
      error: { code: 'NO_TOKEN', message: 'Token de autenticação não fornecido.' },
    };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/profile`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(profileData),
    });

    const data = await response.json().catch(() => null);

    if (response.ok && data?.user) {
      return { success: true, user: data.user };
    }

    return {
      success: false,
      error: data?.error || {
        code: `HTTP_${response.status}`,
        message: response.statusText || 'Falha ao atualizar dados no servidor.',
      },
      statusCode: response.status,
    };
  } catch (error) {
    console.warn('[authApi] Erro de conexão ao salvar perfil:', error.message);
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Servidor offline. Dados salvos localmente.',
      },
    };
  }
}

/**
 * Solicita a exclusão permanente da própria conta (direito ao esquecimento / LGPD).
 *
 * @param {string} idToken Firebase JWT ID Token
 */
export async function deleteMyAccount(idToken) {
  return requestJson('/auth/me', { method: 'DELETE', token: idToken });
}

/**
 * Consulta o perfil público de um leitor pelo seu UID.
 *
 * @param {string} uid Identificador do usuário
 */
export async function fetchPublicUserProfile(uid) {
  return requestJson(`/auth/users/${encodeURIComponent(uid)}/public`, { method: 'GET' });
}

/**
 * Checa a saúde da API backend.
 */
export async function checkApiHealth() {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    const data = await response.json();
    return response.ok && data.status === 'ok';
  } catch {
    return false;
  }
}
