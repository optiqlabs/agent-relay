import type { SearchGroupProps } from '../interfaces/search-group-props.interface';

/** One kind of result. Shows nothing when there is none. */
export function SearchGroup({ title, count, children }: SearchGroupProps) {
  if (count === 0) return null;
  return (
    <section>
      <h2 className="search-results__title">{title}</h2>
      <ul>{children}</ul>
    </section>
  );
}
