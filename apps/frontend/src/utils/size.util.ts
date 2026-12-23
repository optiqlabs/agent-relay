const UNITS = ['kilobyte', 'megabyte'] as const;

/** "1 kB" at least, because the exact size of a small file says little. */
export function fileSize(bytes: number): string {
  const isLarge = bytes >= 1_000_000;
  const amount = Math.max(1, bytes / (isLarge ? 1_000_000 : 1_000));
  return new Intl.NumberFormat(undefined, {
    style: 'unit',
    unit: UNITS[isLarge ? 1 : 0],
    maximumFractionDigits: isLarge ? 1 : 0,
  }).format(amount);
}
