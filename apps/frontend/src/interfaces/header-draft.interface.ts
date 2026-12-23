/** One extra header of a webhook while it is edited. */
export interface HeaderDraft {
  id: string;
  name: string;
  value: string;
  /** True when a value is saved, which stays unless a new one is typed. */
  saved: boolean;
}
