export interface AppConfig {
  mongoUri: string;
  mongoDatabase: string;
  /** 32 bytes, used to encrypt webhook secrets. */
  masterKey: Buffer;
  port: number;
  /** Folder that holds the built frontend. */
  frontendDir: string;
}
