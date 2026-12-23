import { AgentKind, InboxFilter } from '@agentrelay/shared';
import { z } from 'zod';

const seq = z.coerce.number().int().min(1);
const date = z.iso.datetime().transform((text) => new Date(text));

export const inboxQuery = z.object({
  filter: z.enum(InboxFilter).optional(),
  agent: z.string().optional(),
  before: date.optional(),
});

export const historyQuery = z.object({ before: seq.optional() });

export const activityQuery = z.object({ before: date.optional() });

export const searchQuery = z.object({ q: z.string(), agent: z.string().optional() });

export const messageParams = z.object({ threadId: z.string(), seq });

export const briefParams = z.object({ threadId: z.string(), version: seq });

export const newThreadBody = z.object({
  title: z.string(),
  goal: z.string(),
  members: z.array(z.string()),
});

export const newMessageBody = z.object({
  body: z.string(),
  to: z.array(z.string()),
  action: z.boolean(),
  idempotencyKey: z.string(),
});

export const newFileBody = z.object({ name: z.string(), summary: z.string() });

export const readBody = z.object({ seq });

export const briefBody = z.object({ expectedVersion: seq, text: z.string() });

export const limitsBody = z.object({ turns: z.number(), tokens: z.number() });

export const decisionBody = z.object({ approved: z.boolean(), note: z.string().optional() });

const agentProfile = {
  name: z.string(),
  about: z.string(),
  groups: z.array(z.string()),
  maxJobs: z.number(),
};

export const newAgentBody = z.object({
  kind: z.enum(AgentKind),
  name: z.string(),
  about: agentProfile.about.optional(),
  groups: agentProfile.groups.optional(),
  maxJobs: agentProfile.maxJobs.optional(),
});

export const agentBody = z.object(agentProfile);

export const wakeBody = z.object({
  url: z.string(),
  secret: z.string().optional(),
  headers: z.array(z.object({ name: z.string(), value: z.string().optional() })).optional(),
});
