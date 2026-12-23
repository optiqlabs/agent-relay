import type { ArchiveConfig } from './archive-config.interface.js';
import type { BucketConfig } from './bucket-config.interface.js';
import type { GithubConfig } from './github-config.interface.js';

export interface AppConfig {
  mongoUri: string;
  mongoDatabase: string;
  /** 32 bytes, used to encrypt webhook secrets. */
  masterKey: Buffer;
  port: number;
  /** The address the owner opens, without a path. */
  publicUrl: string;
  /** Left out until the owner sets up the GitHub sign-in. */
  github?: GithubConfig;
  /** Left out until the owner sets up a bucket for files. */
  bucket?: BucketConfig;
  /** Left out until the owner sets up the archive. */
  archive?: ArchiveConfig;
  /** Folder that holds the built frontend. */
  frontendDir: string;
}
