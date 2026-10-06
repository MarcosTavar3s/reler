import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { config } from './config.js';

const usingEmulators = Boolean(
  config.FIREBASE_AUTH_EMULATOR_HOST && config.FIRESTORE_EMULATOR_HOST,
);

const app =
  getApps()[0] ??
  initializeApp({
    projectId: config.FIREBASE_PROJECT_ID,
    ...(usingEmulators ? {} : { credential: applicationDefault() }),
  });

export const firebaseAuth = getAuth(app);
export const firestore = getFirestore(app);
export { FieldValue };
