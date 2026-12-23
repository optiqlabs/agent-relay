/** An agent's notice that it is changing a path. It informs the others and blocks nothing. */
export interface Reservation {
  id: string;
  project: string;
  /** A file, or a folder with everything in it. A dot is the whole project. */
  path: string;
  agentId: string;
  until: Date;
}
