/** How the archive on GitHub is doing. */
export interface ArchiveStatus {
  /** Owner and name. Missing while no archive is set up. */
  repository?: string;
  lastSuccessAt?: Date;
  /** Why the last attempt failed. */
  error?: string;
}
