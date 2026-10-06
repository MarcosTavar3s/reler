import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import type { AuthenticatedUser, UserProfile } from './types.js';

export function createUserRepository(firestore: Firestore) {
  return {
    async ensureProfile(user: AuthenticatedUser): Promise<UserProfile> {
      const userRef = firestore.collection('users').doc(user.uid);

      return firestore.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(userRef);
        const existing = snapshot.data();
        const credits = existing?.credits ?? 1;

        if (typeof credits !== 'number' || !Number.isInteger(credits) || credits < 0) {
          throw new Error(`Saldo de créditos inválido para users/${user.uid}.`);
        }

        const profile: UserProfile = {
          uid: user.uid,
          email: user.email,
          emailVerified: true,
          displayName: existing?.displayName ?? user.displayName,
          photoURL: existing?.photoURL ?? user.photoURL,
          credits,
        };

        transaction.set(
          userRef,
          {
            ...profile,
            updatedAt: FieldValue.serverTimestamp(),
            ...(snapshot.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
          },
          { merge: true },
        );

        return profile;
      });
    },
  };
}
