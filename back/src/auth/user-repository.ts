import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import type { AuthenticatedUser, UserProfile } from './types.js';
import { computeReputation } from './user-summary.js';

const DEFAULT_LOCATION = 'UFRN - Biblioteca Central Zila Mamede (BCZM)';
const DEFAULT_ROLE = 'Comunidade Acadêmica • UFRN';

function toProfile(uid: string, data: FirebaseFirestore.DocumentData): UserProfile {
  return {
    uid,
    email: data.email ?? null,
    emailVerified: true,
    displayName: data.displayName ?? null,
    photoURL: data.photoURL ?? null,
    credits: data.credits,
    heldCredits: data.heldCredits ?? 0,
    completedDonations: data.completedDonations ?? 0,
    ratingCount: data.ratingCount ?? 0,
    reputation: computeReputation(data.ratingSum, data.ratingCount),
    completedSwaps: typeof data.completedSwaps === 'number' ? data.completedSwaps : 0,
    preferredLocation: data.preferredLocation ?? DEFAULT_LOCATION,
    role: data.role ?? DEFAULT_ROLE,
    bio: data.bio ?? '',
    phone: data.phone ?? '',
    favoriteGenres: data.favoriteGenres ?? [],
  };
}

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

        const held = existing?.heldCredits ?? 0;
        if (!Number.isInteger(held) || held < 0 || held > credits) throw new Error('Reserva de créditos inválida.');
        const stored = {
          uid: user.uid,
          email: user.email,
          emailVerified: true,
          displayName: existing?.displayName ?? user.displayName,
          photoURL: existing?.photoURL ?? null,
          credits,
          heldCredits: existing?.heldCredits ?? 0,
          completedDonations: existing?.completedDonations ?? 0,
          preferredLocation: existing?.preferredLocation ?? DEFAULT_LOCATION,
          role: existing?.role ?? DEFAULT_ROLE,
          bio: existing?.bio ?? '',
          phone: existing?.phone ?? '',
          favoriteGenres: existing?.favoriteGenres ?? [],
          ratingSum: existing?.ratingSum ?? 0,
          ratingCount: existing?.ratingCount ?? 0,
          completedSwaps: existing?.completedSwaps ?? 0,
        };

        // Evita uma escrita a cada consulta: só grava na criação ou quando faltam campos.
        const complete =
          snapshot.exists &&
          Object.keys(stored).every((key) => existing?.[key] !== undefined);

        if (!complete) {
          transaction.set(
            userRef,
            {
              ...stored,
              updatedAt: FieldValue.serverTimestamp(),
              ...(snapshot.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
            },
            { merge: true },
          );
        }

        return toProfile(user.uid, stored);
      });
    },

    async updateProfile(uid: string, data: Partial<UserProfile>): Promise<UserProfile> {
      const userRef = firestore.collection('users').doc(uid);

      return firestore.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(userRef);
        if (!snapshot.exists) {
          throw new Error(`Perfil users/${uid} não encontrado.`);
        }
        const existing = snapshot.data() ?? {};

        const changes = {
          displayName: data.displayName !== undefined ? data.displayName : existing.displayName,
          photoURL: data.photoURL !== undefined ? data.photoURL : existing.photoURL,
          preferredLocation:
            data.preferredLocation !== undefined ? data.preferredLocation : existing.preferredLocation,
          role: data.role !== undefined ? data.role : existing.role,
          bio: data.bio !== undefined ? data.bio : existing.bio,
          phone: data.phone !== undefined ? data.phone : existing.phone,
          favoriteGenres:
            data.favoriteGenres !== undefined ? data.favoriteGenres : existing.favoriteGenres,
        };

        transaction.set(
          userRef,
          {
            ...changes,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true },
        );

        return toProfile(uid, { ...existing, ...changes });
      });
    },
  };
}
