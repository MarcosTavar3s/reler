import type { Auth } from 'firebase-admin/auth';
import type { AdminAccountAccess } from './types.js';
import { AppError } from '../errors.js';

export function createFirebaseAccountAccess(auth: Auth): AdminAccountAccess {
  return {
    async exists(uid) {
      try { await auth.getUser(uid); }
      catch (error) {
        if ((error as { code?: string }).code === 'auth/user-not-found') {
          throw new AppError(404, 'AUTH_USER_NOT_FOUND', 'Este perfil não possui uma conta de login no Firebase.');
        }
        throw error;
      }
    },
    async setDisabled(uid, disabled) {
      await auth.updateUser(uid, { disabled });
      if (disabled) await auth.revokeRefreshTokens(uid);
    },
  };
}
