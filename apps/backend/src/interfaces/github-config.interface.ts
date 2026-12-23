export interface GithubConfig {
  clientId: string;
  clientSecret: string;
  /** GitHub accounts that may sign in, in lowercase. */
  ownerLogins: string[];
}
