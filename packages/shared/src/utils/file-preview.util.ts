import { IMAGE_TYPES, MAX_TEXT_PREVIEW_BYTES, TEXT_EXTENSIONS } from '../constants/file-types.js';
import { FilePreview } from '../enums/file-preview.enum.js';

export function fileExtension(name: string): string {
  return /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? '';
}

/** How to show a file, or undefined when it can only be downloaded. */
export function filePreview({
  name,
  size,
}: {
  name: string;
  size: number;
}): FilePreview | undefined {
  const extension = fileExtension(name);
  if (Object.hasOwn(IMAGE_TYPES, extension)) return FilePreview.Image;
  if (extension === 'pdf') return FilePreview.Pdf;
  if (TEXT_EXTENSIONS.includes(extension) && size <= MAX_TEXT_PREVIEW_BYTES)
    return FilePreview.Text;
  return undefined;
}
