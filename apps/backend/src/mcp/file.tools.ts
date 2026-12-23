import type { McpServer } from '@modelcontextprotocol/server';
import { FILE_LINK_MINUTES } from '../constants/limits.js';
import { readText, saveText } from '../files/file-content.service.js';
import { createDownloadLink, createUploadLink } from '../files/file-links.service.js';
import { requireFile } from '../files/files.service.js';
import type { AgentActor } from '../interfaces/actor.interface.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import { AGENT_NOTE } from './mcp.presenter.js';
import { toolResult } from './mcp.result.js';
import * as schemas from './mcp.schemas.js';

export function registerFileTools(
  server: McpServer,
  deps: AppDependencies,
  actor: AgentActor,
): void {
  server.registerTool(
    'put_file',
    {
      description: 'Add a file to a thread; it is sent with your next post_message.',
      inputSchema: schemas.putFileInput,
    },
    ({ thread_id: threadId, name, summary, content }) =>
      toolResult(async () => {
        const file = { threadId, name, summary };
        if (content !== undefined) {
          const { id } = await saveText(deps, actor, file, content);
          return { file_id: id };
        }
        return {
          upload_url: await createUploadLink(deps, actor, file),
          method: 'PUT',
          expires_in_minutes: FILE_LINK_MINUTES,
        };
      }),
  );

  server.registerTool(
    'get_file',
    {
      description: 'The text of a short file, or a link to download any other.',
      inputSchema: schemas.getFileInput,
    },
    ({ file_id: fileId, link }) =>
      toolResult(async () => {
        const text = link ? null : await readText(deps, actor, fileId);
        if (text !== null) return { note: AGENT_NOTE, content: text };
        const file = await requireFile(deps.db, actor, fileId);
        return {
          download_url: await createDownloadLink(deps, actor, file),
          sha256: file.sha256,
          expires_in_minutes: FILE_LINK_MINUTES,
        };
      }),
  );
}
