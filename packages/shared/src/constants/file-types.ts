export const IMAGE_TYPES: Record<string, string> = {
  avif: 'image/avif',
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
  webp: 'image/webp',
};

export const TEXT_EXTENSIONS =
  'bash c cfg conf cpp cs css csv diff env go graphql h htm html ini java js json jsonl jsx kt log lua md mdx mjs patch php py rb rs scss sh sql svelte swift tf toml ts tsv tsx txt vue xml yaml yml'.split(
    ' ',
  );

/** Longer text is only offered as a download. */
export const MAX_TEXT_PREVIEW_BYTES = 1_000_000;
