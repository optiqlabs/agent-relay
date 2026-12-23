/** Splits text into other text and matches, in turn, starting with other text. */
export function splitMatches(text: string, query: string): string[] {
  const words = query.match(/[\p{L}\p{N}]+/gu);
  if (!words) return [text];
  return text.split(new RegExp(`(?<![\\p{L}\\p{N}])(${words.join('|')})`, 'giu'));
}
