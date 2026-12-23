const formatter = new Intl.ListFormat('en', { type: 'conjunction' });

/** "claude", "claude and grok", "claude, grok, and helper". */
export function joinNames(names: string[]): string {
  return formatter.format(names);
}
