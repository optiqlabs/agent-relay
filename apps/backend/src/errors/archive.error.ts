/** A failure whose message is safe and useful to show to the owner. */
export class ArchiveError extends Error {
  override readonly name = 'ArchiveError';
}
