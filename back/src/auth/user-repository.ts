import { getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import { AppError } from '../errors.js';
import type {
  AuthenticatedUser,
  PublicReviewSummary,
  PublicUserProfileResponse,
  PublicUserSummary,
  UserProfile,
  UserProfileRepository,
} from './types.js';
import { computeReputation } from './user-summary.js';

const DEFAULT_LOCATION = 'UFRN - Biblioteca Central Zila Mamede (BCZM)';
const DEFAULT_ROLE = 'Comunidade Acadêmica • UFRN';

function readDocData(doc: unknown): Record<string, any> {
  if (!doc || typeof doc !== 'object') return {};
  const maybeDoc = doc as { data?: (() => Record<string, any> | undefined) | Record<string, any> };
  if (typeof maybeDoc.data === 'function') return maybeDoc.data() ?? {};
  if (maybeDoc.data && typeof maybeDoc.data === 'object') return maybeDoc.data;
  return {};
}

function readField(doc: unknown, field: string): any {
  if (doc && typeof (doc as { get?: (f: string) => any }).get === 'function') {
    const val = (doc as { get: (f: string) => any }).get(field);
    if (val !== undefined) return val;
  }
  const data = readDocData(doc);
  return field.split('.').reduce((acc, part) => acc?.[part], data);
}

async function updateDocument(
  firestore: Firestore,
  collectionName: string,
  docId: string,
  doc: unknown,
  patch: Record<string, unknown>,
): Promise<void> {
  const ref = (doc as { ref?: { update?: (p: Record<string, unknown>) => Promise<unknown> } })?.ref;
  if (ref && typeof ref.update === 'function') {
    await ref.update(patch);
    return;
  }
  const docRef = firestore.collection(collectionName).doc(docId) as unknown as {
    update?: (p: Record<string, unknown>) => Promise<unknown>;
    set?: (p: Record<string, unknown>, opts?: { merge: boolean }) => Promise<unknown>;
  };
  if (typeof docRef.update === 'function') {
    await docRef.update(patch);
  } else if (typeof docRef.set === 'function') {
    await docRef.set(patch, { merge: true });
  }
}

async function deleteDocument(
  firestore: Firestore,
  collectionName: string,
  docId: string,
  doc?: unknown,
): Promise<void> {
  const ref = (doc as { ref?: { delete?: () => Promise<unknown> } })?.ref;
  if (ref && typeof ref.delete === 'function') {
    await ref.delete();
    return;
  }
  const docRef = firestore.collection(collectionName).doc(docId) as unknown as {
    delete?: () => Promise<unknown>;
  };
  if (typeof docRef.delete === 'function') {
    await docRef.delete();
  }
}

async function queryUserSwaps(firestore: Firestore, uid: string): Promise<any[]> {
  const swapsCol = firestore.collection('swaps') as unknown as {
    where?: (field: string, op: string, value: unknown) => { get: () => Promise<{ docs: any[] }> };
  };
  if (typeof swapsCol?.where !== 'function') return [];
  const firstSnap = await swapsCol.where('participantIds', 'array-contains', uid).get();
  if (firstSnap.docs.length > 0) return firstSnap.docs;
  const secondSnap = await swapsCol.where('participants', 'array-contains', uid).get();
  return secondSnap.docs;
}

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

export function toPublicUserSummary(uid: string, data: FirebaseFirestore.DocumentData): PublicUserSummary {
  return {
    uid,
    displayName: data.displayName ?? null,
    photoURL: data.photoURL ?? null,
    reputation:
      typeof data.reputation === 'number'
        ? data.reputation
        : computeReputation(data.ratingSum, data.ratingCount),
    ratingCount: data.ratingCount ?? 0,
    completedSwaps: typeof data.completedSwaps === 'number' ? data.completedSwaps : 0,
    completedDonations: typeof data.completedDonations === 'number' ? data.completedDonations : 0,
    preferredLocation: data.preferredLocation ?? DEFAULT_LOCATION,
    role: data.role ?? DEFAULT_ROLE,
    bio: data.bio ?? '',
    favoriteGenres: data.favoriteGenres ?? [],
  };
}

export function createUserRepository(
  firestore: Firestore,
  auth?: { deleteUser(uid: string): Promise<unknown> },
) {
  const getById = async (uid: string): Promise<PublicUserSummary | null> => {
    const snapshot = await firestore.collection('users').doc(uid).get();
    if (!snapshot.exists) return null;
    const data = readDocData(snapshot);
    if (data.disabled === true || readField(snapshot, 'disabled') === true) return null;
    return toPublicUserSummary(uid, data);
  };

  const getPublicProfileWithReviews = async (uid: string): Promise<PublicUserProfileResponse | null> => {
    const snapshot = await firestore.collection('users').doc(uid).get();
    if (!snapshot.exists) return null;
    const data = readDocData(snapshot);
    if (data.disabled === true || readField(snapshot, 'disabled') === true) return null;

    const user = toPublicUserSummary(uid, data);
    const reviewsCol = firestore.collection('reviews') as unknown as {
      where?: (field: string, op: string, value: unknown) => { get: () => Promise<{ docs: any[] }> };
    };
    const reviewsSnap =
      typeof reviewsCol?.where === 'function'
        ? await reviewsCol.where('targetId', '==', uid).get()
        : { docs: [] };

    const reviews: PublicReviewSummary[] = reviewsSnap.docs
      .map((doc) => {
        const r = readDocData(doc);
        return {
          id: doc.id,
          swapId: String(r.swapId ?? readField(doc, 'swapId') ?? ''),
          reviewerId: String(r.reviewerId ?? r.authorId ?? readField(doc, 'reviewerId') ?? readField(doc, 'authorId') ?? ''),
          targetId: String(r.targetId ?? readField(doc, 'targetId') ?? uid),
          rating: Number(r.rating ?? readField(doc, 'rating') ?? 0),
          comment: String(r.comment ?? r.feedback ?? readField(doc, 'comment') ?? readField(doc, 'feedback') ?? ''),
          createdAt: String(r.createdAt ?? readField(doc, 'createdAt') ?? ''),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 20);

    return { user, reviews };
  };

  const deleteOwnAccount = async (uid: string): Promise<void> => {
    const swapDocs = await queryUserSwaps(firestore, uid);
    const hasActiveSwap = swapDocs.some((doc) => {
      const status = readField(doc, 'status');
      return status === 'aceita' || status === 'agendada';
    });

    if (hasActiveSwap) {
      throw new AppError(
        409,
        'ACTIVE_SWAPS_CONFLICT',
        'Não é possível excluir a conta enquanto houver trocas aceitas ou encontros agendados em andamento. Conclua ou cancele essas negociações primeiro.',
      );
    }

    const now = new Date().toISOString();
    for (const swapDoc of swapDocs) {
      const status = readField(swapDoc, 'status');
      if (status !== 'pendente') continue;

      await updateDocument(firestore, 'swaps', swapDoc.id, swapDoc, {
        status: 'cancelada',
        cancelledBy: uid,
        updatedAt: now,
      });

      const bookIds = [
        readField(swapDoc, 'bookId') ?? readField(swapDoc, 'requestedBook')?.id,
        readField(swapDoc, 'offeredBookId') ?? readField(swapDoc, 'offeredBook')?.id,
      ].filter((id): id is string => typeof id === 'string' && id.length > 0);

      for (const bookId of bookIds) {
        const bookDoc = await firestore.collection('books').doc(bookId).get();
        if (!bookDoc.exists) continue;
        const bookOwner = readField(bookDoc, 'ownerId');
        const bookStatus = readField(bookDoc, 'status');
        if (bookOwner !== uid && bookStatus === 'em_negociacao') {
          await updateDocument(firestore, 'books', bookId, bookDoc, {
            status: 'disponivel',
            updatedAt: now,
          });
        }
      }
    }

    const booksCol = firestore.collection('books') as unknown as {
      where?: (field: string, op: string, value: unknown) => { get: () => Promise<{ docs: any[] }> };
    };
    if (typeof booksCol?.where === 'function') {
      const booksSnap = await booksCol.where('ownerId', '==', uid).get();
      for (const bookDoc of booksSnap.docs) {
        const bookStatus = readField(bookDoc, 'status');
        if (bookStatus !== 'em_negociacao' && bookStatus !== 'trocado') {
          await deleteDocument(firestore, 'books', bookDoc.id, bookDoc);
        }
      }
    }

    await deleteDocument(firestore, 'users', uid);

    if (auth && typeof auth.deleteUser === 'function') {
      await auth.deleteUser(uid);
    } else if (getApps().length > 0) {
      try {
        await getAuth(getApps()[0]).deleteUser(uid);
      } catch {
        // Ignora caso o usuário não exista no Firebase Auth (ex.: emulador apenas de Firestore).
      }
    }
  };

  const ensureProfile = async (user: AuthenticatedUser): Promise<UserProfile> => {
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
  };

  Object.assign(ensureProfile, {
    getById,
    getPublicProfileWithReviews,
    deleteOwnAccount,
  });

  return {
    ensureProfile,
    getById,
    getPublicProfileWithReviews,
    deleteOwnAccount,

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

export class FirestoreUserProfileRepository implements UserProfileRepository {
  private readonly repo: ReturnType<typeof createUserRepository>;

  constructor(
    private readonly db: Firestore,
    private readonly auth?: { deleteUser(uid: string): Promise<unknown> },
  ) {
    this.repo = createUserRepository(db, auth);
  }

  ensureProfile(user: AuthenticatedUser): Promise<UserProfile> {
    return this.repo.ensureProfile(user);
  }

  updateProfile(uid: string, data: Partial<UserProfile>): Promise<UserProfile> {
    return this.repo.updateProfile(uid, data);
  }

  getById(uid: string): Promise<PublicUserSummary | null> {
    return this.repo.getById(uid);
  }

  getPublicProfileWithReviews(uid: string): Promise<PublicUserProfileResponse | null> {
    return this.repo.getPublicProfileWithReviews(uid);
  }

  deleteOwnAccount(uid: string): Promise<void> {
    return this.repo.deleteOwnAccount(uid);
  }
}
