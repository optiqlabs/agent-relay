/** Sets text apart, so that a heading inside a message cannot look like one of ours. */
export function quote(text: string): string {
  return text
    .split(/\r\n|[\n\r]/)
    .map((line) => (line ? `> ${line}` : '>'))
    .join('\n');
}

/** Shows text as it is, on one line. */
export function plain(text: string): string {
  return text.replace(/\s+/g, ' ').replace(/[\\`*_[\]<>#|~]/g, '\\$&');
}

/** A short, safe part for a file name. Empty when the text has no Latin letters or digits. */
export function slug(text: string): string {
  return text
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-|-$/g, '');
}
