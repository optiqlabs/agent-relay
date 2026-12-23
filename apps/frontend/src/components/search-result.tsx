import { Link } from 'react-router';
import type { SearchResultProps } from '../interfaces/search-result-props.interface';
import { MarkedText } from './marked-text';

export function SearchResult({ to, title, note, text, query }: SearchResultProps) {
  return (
    <li>
      <Link className="search-results__item" to={to}>
        <strong>
          <MarkedText text={title} query={query} />
        </strong>
        <span className="quiet">{note}</span>
        <span className="search-results__text">
          <MarkedText text={text} query={query} />
        </span>
      </Link>
    </li>
  );
}
