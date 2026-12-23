/** The webhook as the API expects it. What is left out keeps its saved value. */
export interface WakeDraft {
  url: string;
  secret?: string;
  headers: { name: string; value?: string }[];
}
