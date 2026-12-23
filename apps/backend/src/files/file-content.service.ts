import type { FileInfo } from '@agentrelay/shared';
import { MAX_INLINE_FILE_LENGTH } from '../constants/limits.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import type { NewFile } from '../interfaces/new-file.interface.js';
import { countTokens } from '../threads/thread-limits.service.js';
import { actorId } from '../utils/actor.util.js';
import { decodeText } from '../utils/text.util.js';
import { requireText } from '../utils/validation.util.js';
import { requireFile, requireFileStore, requireNewFile, saveFile } from './files.service.js';

/** Saves short text that came inside a tool call. */
export async function saveText(
  deps: AppDependencies,
  actor: Actor,
  file: NewFile,
  text: string,
): Promise<FileInfo> {
  const store = requireFileStore(deps);
  requireText('content', text, MAX_INLINE_FILE_LENGTH);
  await requireNewFile(deps.db, actor, file);
  return saveFile(deps.db, store, actorId(actor), file, new TextEncoder().encode(text));
}

/** The content of a short text file, or null for anything that needs a link. */
export async function readText(
  deps: AppDependencies,
  actor: Actor,
  fileId: string,
): Promise<string | null> {
  const store = requireFileStore(deps);
  const file = await requireFile(deps.db, actor, fileId);
  if (file.size > MAX_INLINE_FILE_LENGTH) return null;

  const text = decodeText(await new Response(await store.get(fileId)).bytes());
  if (text !== null) await countTokens(deps.db, file.threadId, [text]);
  return text;
}
