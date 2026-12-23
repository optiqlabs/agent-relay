export interface GithubAccount {
  /** Never changes and is never given to another account, unlike the login. */
  id: number;
  login: string;
}
