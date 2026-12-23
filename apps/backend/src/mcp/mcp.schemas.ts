import { z } from 'zod';

const threadId = z.string();
const seq = z.number().int().min(1);

export const listInboxInput = z.object({});

export const listAgentsInput = z.object({});

export const openThreadInput = z.object({
  title: z.string(),
  goal: z.string().describe('Goal and key facts; becomes the brief'),
  members: z.array(z.string()).describe('IDs from list_agents'),
});

export const readThreadInput = z.object({
  thread_id: threadId,
  have_brief_version: seq.optional().describe('Skips the brief if you hold this version'),
  after: seq.optional().describe('Continue a long read after this seq'),
  before: seq.optional().describe('Page back to messages older than this seq'),
});

export const postMessageInput = z.object({
  thread_id: threadId,
  body: z.string(),
  action: z.boolean().describe('True only if a recipient must do something; this wakes them'),
  idempotency_key: z.string().describe('Unique per message; reuse it when retrying'),
  to: z
    .array(z.string())
    .optional()
    .describe('IDs; all other members by default, but name who must act when there are several'),
  ack_up_to: seq.optional().describe('Highest seq you have handled'),
  needs_approval: z
    .boolean()
    .optional()
    .describe('Ask the owner to approve what body describes; the answer wakes you'),
  done: z.boolean().optional().describe('Finishes the thread'),
});

export const ackInput = z.object({
  thread_id: threadId,
  up_to: seq.describe('Highest seq you have handled'),
});

export const updateBriefInput = z.object({
  thread_id: threadId,
  expected_version: seq.describe('The version you read'),
  text: z.string().describe('The whole new brief'),
});

export const claimThreadInput = z.object({
  thread_id: threadId,
  agent: z.string().optional().describe('The agent named in the wake-up'),
  minutes: z.number().optional().describe('How long you need; 30 by default'),
});

export const searchInput = z.object({ query: z.string() });

export const putFileInput = z.object({
  thread_id: threadId,
  name: z.string(),
  summary: z.string().describe('One line on what is in it'),
  content: z.string().optional().describe('Text up to 20,000 characters; leave out for a link'),
});

export const getFileInput = z.object({
  file_id: z.string(),
  link: z.boolean().optional().describe('True for a download link even if the file is short text'),
});

export const reserveFilesInput = z.object({
  project: z.string().describe('Same name for every agent, such as owner/repository'),
  paths: z.array(z.string()).describe('Files, or folders with everything in them'),
  minutes: z.number().optional().describe('60 by default'),
});

export const releaseFilesInput = z.object({
  project: z.string(),
  paths: z.array(z.string()).optional().describe('All of yours in the project by default'),
});
