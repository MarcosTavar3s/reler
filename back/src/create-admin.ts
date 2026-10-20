import { randomBytes } from 'node:crypto';
import { firebaseAuth, firestore } from './firebase.js';
import { config } from './config.js';
import { createUserRepository } from './auth/user-repository.js';

const local = Boolean(config.FIREBASE_AUTH_EMULATOR_HOST && config.FIRESTORE_EMULATOR_HOST);
const email = process.env.ADMIN_EMAIL?.trim() || (local ? 'admin@reler.local' : '');
if (!email) throw new Error('Informe ADMIN_EMAIL para criar ou promover o administrador.');

try {
  let generatedPassword: string | undefined;
  const user = await firebaseAuth.getUserByEmail(email).catch(async error => {
    if (error.code !== 'auth/user-not-found') throw error;
    generatedPassword = process.env.ADMIN_PASSWORD || randomBytes(18).toString('base64url') + '!aA1';
    return firebaseAuth.createUser({
      email, password: generatedPassword, displayName: 'Administrador REler', emailVerified: local,
    });
  });
  if (user.disabled) throw new Error('A conta está desativada. Reative-a antes de promover.');
  await firebaseAuth.setCustomUserClaims(user.uid, { ...user.customClaims, admin: true });
  if (user.emailVerified) {
    await createUserRepository(firestore).ensureProfile({
      uid: user.uid, email: user.email ?? null, emailVerified: true,
      displayName: user.displayName ?? null, photoURL: user.photoURL ?? null,
    });
  }
  console.log(`Administrador configurado no ${local ? 'emulador local' : 'Firebase'}: ${email}`);
  if (generatedPassword) console.log(`Senha inicial: ${generatedPassword}`);
  else console.log('A senha existente foi preservada. Saia e entre novamente para atualizar as permissões.');
  if (!user.emailVerified) console.log('Verifique o e-mail pelo fluxo de login antes de acessar o painel.');
} catch (error) {
  console.error('Não foi possível configurar o administrador:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await firestore.terminate();
}
