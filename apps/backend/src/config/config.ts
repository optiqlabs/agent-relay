import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import type { ArchiveConfig } from '../interfaces/archive-config.interface.js';
import type { BucketConfig } from '../interfaces/bucket-config.interface.js';
import type { AppConfig } from '../interfaces/config.interface.js';
import type { GithubConfig } from '../interfaces/github-config.interface.js';

const DEFAULT_FRONTEND_DIR = fileURLToPath(new URL('../../../frontend/dist', import.meta.url));

const optionalText = z
  .string()
  .optional()
  .transform((text) => (text?.trim() ? text.trim() : undefined));

const environmentSchema = z.object({
  MONGODB_URI: z.string().min(1),
  MONGODB_DATABASE: z.string().min(1).default('agentrelay'),
  MASTER_KEY: z.string().regex(/^[0-9a-f]{64}$/i, 'must be 64 hexadecimal characters (32 bytes)'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  PUBLIC_URL: optionalText.pipe(z.url({ protocol: /^https?$/ }).optional()),
  RAILWAY_PUBLIC_DOMAIN: optionalText,
  GITHUB_CLIENT_ID: optionalText,
  GITHUB_CLIENT_SECRET: optionalText,
  OWNER_GITHUB_LOGIN: optionalText,
  S3_ENDPOINT: optionalText.pipe(z.url({ protocol: /^https?$/ }).optional()),
  S3_BUCKET: optionalText,
  S3_REGION: z.string().min(1).default('auto'),
  S3_ACCESS_KEY_ID: optionalText,
  S3_SECRET_ACCESS_KEY: optionalText,
  S3_PATH_STYLE: z.stringbool().default(false),
  ARCHIVE_GITHUB_REPOSITORY: optionalText.pipe(
    z
      .string()
      .regex(/^[\w.-]+\/[\w.-]+$/, 'must be owner/name')
      .optional(),
  ),
  ARCHIVE_GITHUB_TOKEN: optionalText,
  FRONTEND_DIR: z.string().min(1).default(DEFAULT_FRONTEND_DIR),
});

type Environment = z.output<typeof environmentSchema>;

/** Reads the settings. The error names each bad variable but never its value. */
export function loadConfig(env: NodeJS.ProcessEnv): AppConfig {
  const result = environmentSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Invalid configuration. ${problems.join('; ')}`);
  }

  const { data } = result;
  const github = readGithub(data);
  const bucket = readBucket(data);
  const archive = readArchive(data);
  return {
    mongoUri: data.MONGODB_URI,
    mongoDatabase: data.MONGODB_DATABASE,
    masterKey: Buffer.from(data.MASTER_KEY, 'hex'),
    port: data.PORT,
    publicUrl: readPublicUrl(data),
    ...(github && { github }),
    ...(bucket && { bucket }),
    ...(archive && { archive }),
    frontendDir: data.FRONTEND_DIR,
  };
}

/** The origin only, so that it can be compared with the address the browser sends. */
function readPublicUrl({ PUBLIC_URL, RAILWAY_PUBLIC_DOMAIN, PORT }: Environment): string {
  const fallback = RAILWAY_PUBLIC_DOMAIN
    ? `https://${RAILWAY_PUBLIC_DOMAIN}`
    : `http://localhost:${PORT}`;
  return new URL(PUBLIC_URL ?? fallback).origin;
}

function readGithub(data: Environment): GithubConfig | undefined {
  const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, OWNER_GITHUB_LOGIN } = data;
  if (!GITHUB_CLIENT_ID && !GITHUB_CLIENT_SECRET && !OWNER_GITHUB_LOGIN) return undefined;
  if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET || !OWNER_GITHUB_LOGIN) {
    throw new Error(
      'Invalid configuration. Set GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and OWNER_GITHUB_LOGIN together',
    );
  }
  return {
    clientId: GITHUB_CLIENT_ID,
    clientSecret: GITHUB_CLIENT_SECRET,
    ownerLogins: OWNER_GITHUB_LOGIN.split(',').map((login) => login.trim().toLowerCase()),
  };
}

function readBucket(data: Environment): BucketConfig | undefined {
  const { S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = data;
  if (!S3_ENDPOINT && !S3_BUCKET && !S3_ACCESS_KEY_ID && !S3_SECRET_ACCESS_KEY) return undefined;
  if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) {
    throw new Error(
      'Invalid configuration. Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY together',
    );
  }
  return {
    endpoint: S3_ENDPOINT,
    name: S3_BUCKET,
    region: data.S3_REGION,
    accessKeyId: S3_ACCESS_KEY_ID,
    secretAccessKey: S3_SECRET_ACCESS_KEY,
    pathStyle: data.S3_PATH_STYLE,
  };
}

function readArchive(data: Environment): ArchiveConfig | undefined {
  const { ARCHIVE_GITHUB_REPOSITORY: repository, ARCHIVE_GITHUB_TOKEN: token } = data;
  if (!repository && !token) return undefined;
  if (!repository || !token) {
    throw new Error(
      'Invalid configuration. Set ARCHIVE_GITHUB_REPOSITORY and ARCHIVE_GITHUB_TOKEN together',
    );
  }
  return { repository, token };
}
