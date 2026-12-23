/** What a message says about a file. The content is fetched only when someone asks for it. */
export interface FileInfo {
  id: string;
  name: string;
  /** In bytes. */
  size: number;
  /** One line that says what is in it. */
  summary: string;
}
