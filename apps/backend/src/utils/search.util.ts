export function searchWords(query: string): string[] {
  return query.match(/[\p{L}\p{N}]+/gu) ?? [];
}

/** Matches text that holds every word, also as the start of a longer word. */
export function wordConditions(field: string, query: string) {
  return searchWords(query).map((word) => ({
    [field]: { $regex: `(?<![\\p{L}\\p{N}])${word}`, $options: 'iu' },
  }));
}
