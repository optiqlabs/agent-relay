export interface AuthorizeOptions {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}
