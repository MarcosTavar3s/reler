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
          photoURL: existing?.photoURL ?? null,
          credits,
          preferredLocation: existing?.preferredLocation ?? 'UFRN - Biblioteca Central Zila Mamede (BCZM)',
          role: existing?.role ?? 'Comunidade Acadêmica • UFRN',
          bio: existing?.bio ?? '',
          phone: existing?.phone ?? '',
          favoriteGenres: existing?.favoriteGenres ?? [],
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

    async updateProfile(uid: string, data: Partial<UserProfile>): Promise<UserProfile> {
      const userRef = firestore.collection('users').doc(uid);

      return firestore.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(userRef);
        if (!snapshot.exists) {
          throw new Error(`Perfil users/${uid} não encontrado.`);
        }
        const existing = snapshot.data() as UserProfile;

        const updatedProfile: UserProfile = {
          ...existing,
          displayName: data.displayName !== undefined ? data.displayName : existing.displayName,
          photoURL: data.photoURL !== undefined ? data.photoURL : existing.photoURL,
          preferredLocation: data.preferredLocation !== undefined ? data.preferredLocation : existing.preferredLocation,
          role: data.role !== undefined ? data.role : existing.role,
          bio: data.bio !== undefined ? data.bio : existing.bio,
          phone: data.phone !== undefined ? data.phone : existing.phone,
          favoriteGenres: data.favoriteGenres !== undefined ? data.favoriteGenres : existing.favoriteGenres,
        };

        transaction.set(
          userRef,
          {
            ...updatedProfile,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true },
        );

        return updatedProfile;
      });
    },
  };
}
