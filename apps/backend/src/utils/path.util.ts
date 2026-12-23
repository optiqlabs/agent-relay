export const WHOLE_PROJECT = '.';

/** One spelling per path, or null when it is not a plain file or folder inside the project. */
export function normalisePath(path: string): string | null {
  const parts = path
    .trim()
    .replaceAll('\\', '/')
    .replace(/(^|\/)\*{1,2}$/, '')
    .split('/')
    .filter((part) => part !== '' && part !== '.');
  if (parts.some((part) => part === '..' || /[*?]/.test(part))) return null;
  return parts.join('/') || WHOLE_PROJECT;
}

/** True when the paths are the same, or one is a folder that holds the other. */
export function pathsOverlap(a: string, b: string): boolean {
  if (a === WHOLE_PROJECT || b === WHOLE_PROJECT || a === b) return true;
  return a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
}
