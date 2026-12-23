/** Which GitHub account an owner's name belonged to when it first signed in. */
export interface OwnerRecord {
  /** The GitHub login in lower case. */
  _id: string;
  githubId: number;
}
