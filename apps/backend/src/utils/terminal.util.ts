/** Removes control characters, so text written by an agent cannot steer the owner's terminal. */
export function printable(text: string): string {
  return text.replace(/[^\P{Cc}\n\t]/gu, '');
}
