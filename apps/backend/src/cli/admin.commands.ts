import { parseArgs } from 'node:util';
import { AgentKind, DeliveryStatus, ErrorCode, isScheduled } from '@agentrelay/shared';
import {
  createAgent,
  deleteAgent,
  listAgents,
  revokeAgent,
  rotateKey,
} from '../agents/agents.service.js';
import { setWake } from '../agents/agent-wake.service.js';
import { forgetOwner } from '../auth/owners.service.js';
import { OWNER_ID } from '../constants/owner.js';
import { deliveries } from '../database/collections.js';
import { ActorType } from '../enums/actor-type.enum.js';
import { RelayError } from '../errors/relay.error.js';
import type { OwnerActor } from '../interfaces/actor.interface.js';
import type { CommandContext } from '../interfaces/command-context.interface.js';
import { readThread } from '../threads/thread-reader.service.js';
import { listInbox, openThread } from '../threads/threads.service.js';
import { newId } from '../utils/id.util.js';
import { printable } from '../utils/terminal.util.js';

type Command = (context: CommandContext, args: string[]) => Promise<string>;

const OWNER: OwnerActor = { type: ActorType.Owner };

const USAGE = `Commands:
  add-agent <name> --kind claude|grok|muse  Add an agent and print its key once
  set-wake <name> --url <https URL>       Set how to wake it; reads the secret from WAKE_SECRET or input
  rotate-key <name>                       Replace its key
  revoke <name>                           Refuse its key and stop waking it
  delete-agent <name>                     Remove it for good; its messages stay
  forget-owner <login>                    Let another GitHub account use this owner login
  list-agents
  new-thread <title> --goal <text> --member <name> [--member <name>]
  post <thread> <text> [--to <name>]      Send a message; wakes the agents it is for
  list-threads
  show <thread> [--before <number>]       Brief, latest messages and wake-ups
  continue <thread>                       Reopen a paused or finished thread`;

const COMMANDS: Record<string, Command> = {
  'add-agent': addAgent,
  'set-wake': setWakeTarget,
  'rotate-key': rotate,
  revoke,
  'delete-agent': removeAgent,
  'forget-owner': forget,
  'list-agents': showAgents,
  'new-thread': newThread,
  post,
  'list-threads': listThreads,
  show,
  continue: continueThread,
};

/** Runs one owner command and returns what to print. */
export async function runCommand(context: CommandContext, argv: string[]): Promise<string> {
  const [name = 'help', ...args] = argv;
  if (name === 'help' || name === '--help') return USAGE;
  if (!Object.hasOwn(COMMANDS, name)) throw invalid(`Unknown command "${name}".\n\n${USAGE}`);
  return (await COMMANDS[name]?.(context, args)) ?? USAGE;
}

async function addAgent({ db }: CommandContext, args: string[]): Promise<string> {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { kind: { type: 'string' } },
  });
  const kind = Object.values(AgentKind).find((known) => known === values.kind);
  if (!kind) throw invalid(`--kind must be one of: ${Object.values(AgentKind).join(', ')}`);
  const { agentId, key } = await createAgent(db, { name: required(positionals, 0, 'name'), kind });
  return `Added ${agentId}. Its key, shown only now:\n${key}`;
}

async function setWakeTarget(context: CommandContext, args: string[]): Promise<string> {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { url: { type: 'string' } },
  });
  const name = required(positionals, 0, 'name');
  if (!values.url) throw invalid('--url is missing');
  const secret = await context.readSecret();
  await setWake(context.db, context.masterKey, name, { url: values.url, secret });
  return `${name} can now be woken.`;
}

async function rotate({ db }: CommandContext, args: string[]): Promise<string> {
  const { key } = await rotateKey(db, required(args, 0, 'name'));
  return `The old key no longer works. The new key, shown only now:\n${key}`;
}

async function revoke({ db }: CommandContext, args: string[]): Promise<string> {
  const name = required(args, 0, 'name');
  await revokeAgent(db, name);
  return `Revoked ${name}.`;
}

async function removeAgent({ db }: CommandContext, args: string[]): Promise<string> {
  const name = required(args, 0, 'name');
  await deleteAgent(db, name);
  return `Deleted ${name}.`;
}

async function forget({ db }: CommandContext, args: string[]): Promise<string> {
  const login = required(args, 0, 'login');
  const wasKnown = await forgetOwner(db, login);
  return wasKnown
    ? `The next GitHub account that signs in as ${login} becomes the owner.`
    : `${login} has not signed in yet.`;
}

async function showAgents({ db }: CommandContext): Promise<string> {
  const lines = (await listAgents(db))
    .filter(({ deleted }) => !deleted)
    .map(({ id, kind, revoked, wake }) => {
      const state = revoked
        ? 'revoked'
        : isScheduled(kind)
          ? 'on a schedule'
          : wake
            ? 'can be woken'
            : 'no wake URL';
      return `${id}  ${kind}  ${state}`;
    });
  return lines.join('\n') || 'No agents yet.';
}

async function newThread({ db }: CommandContext, args: string[]): Promise<string> {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { goal: { type: 'string' }, member: { type: 'string', multiple: true } },
  });
  const { threadId } = await openThread(db, OWNER, {
    title: required(positionals, 0, 'title'),
    goal: values.goal ?? '',
    members: values.member ?? [],
  });
  return `${threadId}\nNobody is woken yet. Send the first message with: post ${threadId} "<text>" --to <name>`;
}

async function post({ relay }: CommandContext, args: string[]): Promise<string> {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { to: { type: 'string', multiple: true } },
  });
  const { seq } = await relay.post(OWNER, {
    threadId: required(positionals, 0, 'thread'),
    body: required(positionals, 1, 'text'),
    to: values.to,
    action: true,
    idempotencyKey: newId('key'),
  });
  return `Sent as message ${seq}.`;
}

async function listThreads({ db }: CommandContext): Promise<string> {
  const flagged = await deliveries(db).distinct('threadId', { status: DeliveryStatus.Flagged });
  const lines = (await listInbox(db, OWNER)).map(({ threadId, status, title }) => {
    const warning = flagged.includes(threadId) ? '  (an agent did not answer)' : '';
    return `${threadId}  ${status}  ${title}${warning}`;
  });
  return printable(lines.join('\n')) || 'No threads yet.';
}

async function show({ db }: CommandContext, args: string[]): Promise<string> {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { before: { type: 'string' } },
  });
  const threadId = required(positionals, 0, 'thread');
  const before = values.before === undefined ? Number.MAX_SAFE_INTEGER : Number(values.before);
  if (!Number.isInteger(before)) throw invalid('--before must be a message number');

  const page = await readThread(db, OWNER, { threadId, before });
  const wakes = await deliveries(db).find({ threadId }).sort({ createdAt: 1 }).toArray();
  const oldest = page.messages[0]?.seq;

  const sections = [
    `${page.title} (${page.status})`,
    `Brief, version ${page.brief?.version}:\n${page.brief?.text}`,
    page.hasMore ? `Older messages: show ${threadId} --before ${oldest}` : '',
    ...page.messages.map(
      ({ seq, from, to, createdAt, body }) =>
        `#${seq} ${from} to ${to.join(', ') || OWNER_ID}, ${createdAt.toISOString()}\n${body}`,
    ),
    wakes.length > 0 ? 'Wake-ups:' : '',
    ...wakes.map(
      ({ agentId, seq, status, attempts, lastResult }) =>
        `${agentId} for #${seq}: ${status}, ${attempts} sent, last result: ${lastResult ?? 'none'}`,
    ),
  ];
  return printable(sections.filter(Boolean).join('\n\n'));
}

async function continueThread({ relay }: CommandContext, args: string[]): Promise<string> {
  const threadId = required(args, 0, 'thread');
  await relay.continueThread(threadId);
  return `${threadId} is open again.`;
}

function required(values: string[], index: number, name: string): string {
  const value = values[index];
  if (!value) throw invalid(`<${name}> is missing. Run "help" to see the commands.`);
  return value;
}

function invalid(message: string): RelayError {
  return new RelayError(ErrorCode.Invalid, message);
}
