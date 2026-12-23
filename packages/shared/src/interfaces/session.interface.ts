export interface Session {
  /** The owner's GitHub account, or null when signed out. */
  login: string | null;
  /** False until the GitHub sign-in is configured. */
  canSignIn: boolean;
}
