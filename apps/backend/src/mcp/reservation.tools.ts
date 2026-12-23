import type { McpServer } from '@modelcontextprotocol/server';
import type { AgentActor } from '../interfaces/actor.interface.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import { releasePaths, reservePaths } from '../reservations/reservations.service.js';
import { toolResult } from './mcp.result.js';
import * as schemas from './mcp.schemas.js';

export function registerReservationTools(
  server: McpServer,
  { db }: AppDependencies,
  actor: AgentActor,
): void {
  server.registerTool(
    'reserve_files',
    {
      description: 'Tell other agents you are changing these paths; refused if one holds them.',
      inputSchema: schemas.reserveFilesInput,
    },
    (input) => toolResult(() => reservePaths(db, actor, input)),
  );

  server.registerTool(
    'release_files',
    {
      description: 'End your reservations.',
      inputSchema: schemas.releaseFilesInput,
    },
    ({ project, paths }) =>
      toolResult(async () => ({ released: await releasePaths(db, actor, project, paths) })),
  );
}
