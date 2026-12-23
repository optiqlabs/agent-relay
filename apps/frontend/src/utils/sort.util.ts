import type { SortOrder } from '../interfaces/sort-order.interface';

/** The next state of a column when its heading is pressed: up, down, then not sorted. */
export function nextOrder(order: SortOrder | undefined, field: string): SortOrder | undefined {
  if (order?.field !== field) return { field, descending: false };
  return order.descending ? undefined : { field, descending: true };
}

/** A sorted copy. Entries without a value come last, in both directions. */
export function sortRows<T extends object>(rows: T[], order: SortOrder | undefined): T[] {
  if (!order) return rows;
  const { field, descending } = order;
  const valueOf = (row: T) => (row as Record<string, string | number | null | undefined>)[field];
  return rows.toSorted((a, b) => {
    const [first, second] = [valueOf(a), valueOf(b)];
    if (first == null || second == null) return Number(first == null) - Number(second == null);
    const result =
      typeof first === 'number' && typeof second === 'number'
        ? first - second
        : String(first).localeCompare(String(second));
    return descending ? -result : result;
  });
}
