import type { To } from 'react-router';

export interface SearchResultProps {
  to: To;
  title: string;
  note: string;
  text: string;
  /** The searched words, which are marked in the title and the text. */
  query: string;
}
