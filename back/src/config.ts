import 'dotenv/config';
import { z } from 'zod';

const configSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('0.0.0.0'),
    SWAP_PROPOSAL_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(72),
    SWAP_CONFIRMATION_TTL_SECONDS: z.coerce.number().int().min(30).max(900).default(300),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
    FIREBASE_PROJECT_ID: z.string().min(1),
    FIREBASE_STORAGE_BUCKET: z.string().min(1).optional(),
    FIREBASE_AUTH_EMULATOR_HOST: z.string().optional(),
    FIRESTORE_EMULATOR_HOST: z.string().optional(),
  })
  .superRefine((config, context) => {
    const authEmulatorConfigured = Boolean(config.FIREBASE_AUTH_EMULATOR_HOST);
    const firestoreEmulatorConfigured = Boolean(config.FIRESTORE_EMULATOR_HOST);

    if (authEmulatorConfigured !== firestoreEmulatorConfigured) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Configure os emuladores de Auth e Firestore juntos.',
        path: ['FIREBASE_AUTH_EMULATOR_HOST'],
      });
    }
  });

export const config = configSchema.parse(process.env);
