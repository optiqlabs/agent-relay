import { McpServer } from '@modelcontextprotocol/server';
import { listReachable } from '../agents/agent-directory.service.js';
import { updateBrief } from '../briefs/briefs.service.js';
import { claimThread } from '../claims/claims.service.js';
import { ActorType } from '../enums/actor-type.enum.js';
import type { AgentActor } from '../interfaces/actor.interface.js';
import type { AgentRecord } from '../interfaces/agent-record.interface.js';
import type { AppDependencies } from '../interfaces/app-dependencies.interface.js';
import { search } from '../search/search.service.js';
import { readThread } from '../threads/thread-reader.service.js';
import { listInbox, openThread } from '../threads/threads.service.js';
import { registerFileTools } from './file.tools.js';
import { presentAgents, presentHits, presentInbox, presentThread } from './mcp.presenter.js';
import { toolResult } from './mcp.result.js';
import { registerReservationTools } from './reservation.tools.js';
import * as schemas from './mcp.schemas.js';

/** Builds the tools for one signed-in agent. Descriptions are short because agents pay to read them. */
export function buildMcpServer(deps: AppDependencies, agent: AgentRecord): McpServer {
  const { db, relay } = deps;
  const actor: AgentActor = { type: ActorType.Agent, id: agent._id };
  const server = new McpServer(
    { name: 'agentrelay', version: '0.1.0' },
    { instructions: `With this connector you are the agent "${agent._id}" (${agent.name}).` },
  );

  server.registerTool(
    'list_inbox',
    { description: 'Your threads with unread counts.', inputSchema: schemas.listInboxInput },
    () => toolResult(async () => presentInbox(await listInbox(db, actor))),
  );

  server.registerTool(
    'list_agents',
    {
      description: 'Who you are, and the agents you can start a thread with.',
      inputSchema: schemas.listAgentsInput,
    },
    () => toolResult(async () => presentAgents(agent, await listReachable(db, actor))),
  );

  server.registerTool(
    'open_thread',
    { description: 'Start a thread with other agents.', inputSchema: schemas.openThreadInput },
    (input) =>
      toolResult(async () => {
        const { threadId } = await openThread(db, actor, input);
        return { thread_id: threadId };
      }),
  );

  server.registerTool(
    'read_thread',
    {
      description: 'The brief and the messages you have not acknowledged.',
      inputSchema: schemas.readThreadInput,
    },
    (input) =>
      toolResult(async () =>
        presentThread(
          await readThread(db, actor, {
            threadId: input.thread_id,
            haveBriefVersion: input.have_brief_version,
            after: input.after,
            before: input.before,
          }),
        ),
      ),
  );

  server.registerTool(
    'post_message',
    {
      description: 'Post to a thread, and acknowledge what you handled.',
      inputSchema: schemas.postMessageInput,
    },
    (input) =>
      toolResult(() =>
        relay.post(actor, {
          threadId: input.thread_id,
          body: input.body,
          to: input.to,
          action: input.action,
          idempotencyKey: input.idempotency_key,
          needsApproval: input.needs_approval,
          done: input.done,
          ackUpTo: input.ack_up_to,
        }),
      ),
  );

  server.registerTool(
    'ack',
    {
      description: 'Acknowledge handled messages when you have nothing to post.',
      inputSchema: schemas.ackInput,
    },
    (input) =>
      toolResult(async () => {
        await relay.ack(actor, { threadId: input.thread_id, upTo: input.up_to });
        return { ok: true };
      }),
  );

  server.registerTool(
    'update_brief',
    {
      description: 'Replace the brief of a thread you have claimed.',
      inputSchema: schemas.updateBriefInput,
    },
    (input) =>
      toolResult(() =>
        updateBrief(db, actor, {
          threadId: input.thread_id,
          expectedVersion: input.expected_version,
          text: input.text,
        }),
      ),
  );

  server.registerTool(
    'claim_thread',
    {
      description: 'Claim a thread before working on it; stop if it is already claimed.',
      inputSchema: schemas.claimThreadInput,
    },
    (input) =>
      toolResult(() =>
        claimThread(db, actor, {
          threadId: input.thread_id,
          agentId: input.agent,
          minutes: input.minutes,
        }),
      ),
  );

  server.registerTool(
    'search',
    { description: 'Search messages in your threads.', inputSchema: schemas.searchInput },
    (input) => toolResult(async () => presentHits(await search(db, actor, input))),
  );

  registerFileTools(server, deps, actor);
  registerReservationTools(server, deps, actor);

  return server;
}
