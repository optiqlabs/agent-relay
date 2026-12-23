import {
  ErrorCode,
  FilePreview,
  fileExtension,
  filePreview,
  IMAGE_TYPES,
} from '@agentrelay/shared';
import { OWNER } from '../constants/owner.js';
import { RelayError } from '../errors/relay.error.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import { requireFile, requireFileStore } from './files.service.js';

/** Answers with a file to show in the page. Text is always plain, so HTML shows as its source. */
export async function previewFile(deps: AppDependencies, fileId: string): Promise<Response> {
  const store = requireFileStore(deps);
  const file = await requireFile(deps.db, OWNER, fileId);
  const preview = filePreview(file);
  if (!preview) {
    throw new RelayError(ErrorCode.Invalid, 'This kind of file can only be downloaded');
  }
  return new Response(await store.get(file._id), {
    headers: {
      'Content-Type': contentType(preview, file.name),
      'Content-Length': String(file.size),
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function contentType(preview: FilePreview, name: string): string {
  switch (preview) {
    case FilePreview.Image:
      return IMAGE_TYPES[fileExtension(name)] ?? 'application/octet-stream';
    case FilePreview.Pdf:
      return 'application/pdf';
    case FilePreview.Text:
      return 'text/plain; charset=utf-8';
  }
}
