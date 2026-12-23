/** An S3-compatible storage bucket. */
export interface BucketConfig {
  endpoint: string;
  name: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Puts the bucket's name in the path instead of the host name. */
  pathStyle: boolean;
}
