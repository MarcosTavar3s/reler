import 'dotenv/config';
import { z } from 'zod';

export const configSchema = z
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
    CLOUDINARY_CLOUD_NAME: z.string().regex(/^[a-zA-Z0-9_-]+$/).optional(),
    CLOUDINARY_API_KEY: z.string().min(1).optional(),
    CLOUDINARY_API_SECRET: z.string().min(1).optional(),
  })
  .superRefine((config, context) => {
    const authEmulatorConfigured = Boolean(config.FIREBASE_AUTH_EMULATOR_HOST);
    const firestoreEmulatorConfigured = Boolean(config.FIRESTORE_EMULATOR_HOST);
    const cloudinary = [config.CLOUDINARY_CLOUD_NAME, config.CLOUDINARY_API_KEY, config.CLOUDINARY_API_SECRET];
    if (cloudinary.some(Boolean) && !cloudinary.every(Boolean)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'Configure as três variáveis CLOUDINARY_* juntas.', path: ['CLOUDINARY_CLOUD_NAME'] });
    }

    if (config.NODE_ENV === 'production') {
      if (authEmulatorConfigured || firestoreEmulatorConfigured || config.FIREBASE_PROJECT_ID.startsWith('demo-')) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: 'Produção não pode usar projeto demo ou emuladores.', path: ['FIREBASE_PROJECT_ID'] });
      }
      const origin = URL.canParse(config.WEB_ORIGIN) ? new URL(config.WEB_ORIGIN) : null;
      if (!origin || origin.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname) || origin.origin !== config.WEB_ORIGIN) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: 'WEB_ORIGIN deve ser a origem HTTPS pública do frontend, sem caminho ou barra final.', path: ['WEB_ORIGIN'] });
      }
    }

    if (authEmulatorConfigured !== firestoreEmulatorConfigured) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Configure os emuladores de Auth e Firestore juntos.',
        path: ['FIREBASE_AUTH_EMULATOR_HOST'],
      });
    }
  });

export const config = configSchema.parse(process.env);
