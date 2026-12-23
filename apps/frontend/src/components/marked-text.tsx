import { splitMatches } from '../utils/match.util';

/** Text with the searched words marked. */
export function MarkedText({ text, query }: { text: string; query: string }) {
  return splitMatches(text, query).map((part, index) =>
    // Every second part is a match.
    index % 2 === 1 ? <mark key={index}>{part}</mark> : part,
  );
}
