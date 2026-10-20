import { buildApp } from './app.js';
import { config } from './config.js';
import { firebaseAuth, firestore } from './firebase.js';
import { createUserRepository } from './auth/user-repository.js';
import { createBookRepository } from './books/repository.js';
import { createSwapRepository } from './swaps/repository.js';
import { createAdminRepository } from './admin/repository.js';
import { createFirebaseAccountAccess } from './admin/accounts.js';

const userRepository = createUserRepository(firestore);
const app = buildApp(
  {
    verifyIdToken: async (idToken) => {
      const decodedToken = await firebaseAuth.verifyIdToken(idToken, true);
      const profile = await firestore.collection('users').doc(decodedToken.uid).get();

      return {
        disabled: profile.get('disabled') === true,
        admin: decodedToken.admin === true,
        moderator: decodedToken.moderator === true || decodedToken.admin === true,
        uid: decodedToken.uid,
        email: decodedToken.email ?? null,
        emailVerified: decodedToken.email_verified === true,
        displayName: decodedToken.name ?? null,
        photoURL: decodedToken.picture ?? null,
      };
    },
    ensureProfile: userRepository.ensureProfile,
    updateProfile: userRepository.updateProfile,
  },
  config.WEB_ORIGIN,
  config.FIREBASE_STORAGE_BUCKET ?? `${config.FIREBASE_PROJECT_ID}.appspot.com`,
  {
    admin: createAdminRepository(firestore, createFirebaseAccountAccess(firebaseAuth)),
    books: createBookRepository(firestore),
    swaps: createSwapRepository(firestore, { proposalTtlHours: config.SWAP_PROPOSAL_TTL_HOURS, tokenTtlSeconds: config.SWAP_CONFIRMATION_TTL_SECONDS }),
  },
);

try {
  await app.listen({ host: config.HOST, port: config.PORT });
} catch (error) {
  app.log.error(error, 'Falha ao iniciar a API.');
  process.exitCode = 1;
}
