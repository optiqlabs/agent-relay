/** What the API's middleware hands to its routes. */
export interface AppEnvironment {
  Variables: {
    /** The signed-in GitHub account. */
    login: string;
  };
}
