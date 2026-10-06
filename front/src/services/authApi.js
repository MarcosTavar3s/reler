const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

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
