import { describe, expect, it, vi } from 'vitest';
import type { Auth } from 'firebase-admin/auth';
import { createFirebaseAccountAccess } from '../src/admin/accounts.js';

describe('gestão de contas Firebase', () => {
  it('bloqueia o login e revoga as sessões existentes', async () => {
    const updateUser = vi.fn(), revokeRefreshTokens = vi.fn();
    const accounts = createFirebaseAccountAccess({ updateUser, revokeRefreshTokens } as unknown as Auth);
    await accounts.setDisabled('target', true);
    expect(updateUser).toHaveBeenCalledWith('target', { disabled: true });
    expect(revokeRefreshTokens).toHaveBeenCalledWith('target');
  });
  it('desbloqueia o login sem reativar sessões antigas', async () => {
    const updateUser = vi.fn(), revokeRefreshTokens = vi.fn();
    const accounts = createFirebaseAccountAccess({ updateUser, revokeRefreshTokens } as unknown as Auth);
    await accounts.setDisabled('target', false);
    expect(updateUser).toHaveBeenCalledWith('target', { disabled: false });
    expect(revokeRefreshTokens).not.toHaveBeenCalled();
  });
  it('informa quando o perfil não possui conta de autenticação', async () => {
    const getUser = vi.fn().mockRejectedValue({ code: 'auth/user-not-found' });
    await expect(createFirebaseAccountAccess({ getUser } as unknown as Auth).exists('seed-user')).rejects.toMatchObject({ code: 'AUTH_USER_NOT_FOUND', statusCode: 404 });
  });
});
