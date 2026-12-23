import { Link } from 'react-router';
import type { SearchResultProps } from '../interfaces/search-result-props.interface';
import { MarkedText } from './marked-text';

export function SearchResult({ to, title, note, text, query }: SearchResultProps) {
  return (
    <li>
      <Link
        className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 rounded-xl border bg-card p-3.5 transition-colors [overflow-wrap:anywhere] hover:border-input hover:bg-muted/60"
        to={to}
      >
        <strong className="font-semibold">
          <MarkedText text={title} query={query} />
        </strong>
        <span className="quiet">{note}</span>
        <span className="col-span-full text-xs">
          <MarkedText text={text} query={query} />
        </span>
      </Link>
    </li>
  );
}
