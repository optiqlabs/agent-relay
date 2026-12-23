import type { SearchGroupProps } from '../interfaces/search-group-props.interface';

/** One kind of result. Shows nothing when there is none. */
export function SearchGroup({ title, count, children }: SearchGroupProps) {
  if (count === 0) return null;
  return (
    <section>
      <h2 className="pb-2 text-2xs font-medium uppercase tracking-wider text-muted-foreground">
        {title}
      </h2>
      <ul className="grid gap-2">{children}</ul>
    </section>
  );
}
