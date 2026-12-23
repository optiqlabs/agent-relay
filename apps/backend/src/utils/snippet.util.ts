const LENGTH = 160;
const LEAD = 40;

/** Cuts the text around the first searched word it contains. */
export function snippetAround(text: string, query: string): string {
  const lowerText = text.toLowerCase();
  const positions = (query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .map((word) => lowerText.indexOf(word))
    .filter((position) => position >= 0);
  const start = Math.max(0, Math.min(...positions, text.length) - LEAD);
  const from = positions.length > 0 ? start : 0;
  const cut = text
    .slice(from, from + LENGTH)
    .replace(/\s+/g, ' ')
    .trim();
  return `${from > 0 ? '…' : ''}${cut}${from + LENGTH < text.length ? '…' : ''}`;
}
