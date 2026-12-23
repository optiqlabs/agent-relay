export interface SessionRecord {
  /** SHA-256 of the token in the owner's cookie. */
  _id: string;
  login: string;
  /** MongoDB deletes the record after this time. */
  expiresAt: Date;
}
