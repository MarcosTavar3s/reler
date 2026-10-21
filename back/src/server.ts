import { buildApp } from './app.js';
import { config } from './config.js';
import { firebaseAuth, firestore } from './firebase.js';
import { createUserRepository } from './auth/user-repository.js';
import { createBookRepository } from './books/repository.js';
import { createSwapRepository } from './swaps/repository.js';
import { createAdminRepository } from './admin/repository.js';
import { createFirebaseAccountAccess } from './admin/accounts.js';
import { createCloudinaryUploads } from './uploads/cloudinary.js';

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
  {
    imageUploads: config.CLOUDINARY_CLOUD_NAME && config.CLOUDINARY_API_KEY && config.CLOUDINARY_API_SECRET
      ? createCloudinaryUploads({ cloudName: config.CLOUDINARY_CLOUD_NAME, apiKey: config.CLOUDINARY_API_KEY, apiSecret: config.CLOUDINARY_API_SECRET })
      : undefined,
  },
);

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  app.log.info({ signal }, 'Encerrando a API.');
  const timeout = setTimeout(() => process.exit(1), 25_000).unref();
  try {
    await app.close();
    await firestore.terminate();
  } catch (error) {
    app.log.error(error, 'Falha ao encerrar a API.');
    process.exitCode = 1;
  } finally {
    clearTimeout(timeout);
  }
}
process.once('SIGTERM', () => void shutdown('SIGTERM'));
process.once('SIGINT', () => void shutdown('SIGINT'));

try {
  await app.listen({ host: config.HOST, port: config.PORT });
} catch (error) {
  app.log.error(error, 'Falha ao iniciar a API.');
  process.exitCode = 1;
}
