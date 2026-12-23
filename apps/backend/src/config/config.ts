import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import type { AppConfig } from '../interfaces/config.interface.js';

const DEFAULT_FRONTEND_DIR = fileURLToPath(new URL('../../../frontend/dist', import.meta.url));

const environmentSchema = z.object({
  MONGODB_URI: z.string().min(1),
  MONGODB_DATABASE: z.string().min(1).default('agentrelay'),
  MASTER_KEY: z.string().regex(/^[0-9a-f]{64}$/i, 'must be 64 hexadecimal characters (32 bytes)'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  FRONTEND_DIR: z.string().min(1).default(DEFAULT_FRONTEND_DIR),
});

/** Reads the settings. The error names each bad variable but never its value. */
export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const result = environmentSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid configuration. ${problems.join('; ')}`);
  }

  const { data } = result;
  return {
    mongoUri: data.MONGODB_URI,
    mongoDatabase: data.MONGODB_DATABASE,
    masterKey: Buffer.from(data.MASTER_KEY, 'hex'),
    port: data.PORT,
    frontendDir: data.FRONTEND_DIR,
  };
}
