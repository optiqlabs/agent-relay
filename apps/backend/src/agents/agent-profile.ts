import { ErrorCode } from '@agentrelay/shared';
import {
  DEFAULT_GROUP,
  DEFAULT_MAX_JOBS,
  MAX_ABOUT_LENGTH,
  MAX_AGENT_ID_LENGTH,
  MAX_AGENT_NAME_LENGTH,
  MAX_GROUP_LENGTH,
  MAX_GROUPS,
  MAX_MAX_JOBS,
} from '../constants/agents.js';
import { OWNER_ID } from '../constants/owner.js';
import { RelayError } from '../errors/relay.error.js';
import type { AgentProfile } from '../interfaces/agent-profile.interface.js';
import type { NewAgent } from '../interfaces/new-agent.interface.js';
import { requireText } from '../utils/validation.util.js';

/** Checks a profile and fills in what is missing. */
export function checkProfile(profile: AgentProfile | Omit<NewAgent, 'kind'>): AgentProfile {
  const { about = '', groups = [DEFAULT_GROUP], maxJobs = DEFAULT_MAX_JOBS } = profile;
  requireText('name', profile.name, MAX_AGENT_NAME_LENGTH);
  if (/\p{Cc}/u.test(profile.name + about)) refuse('name and about are one line of text each');
  if (about.length > MAX_ABOUT_LENGTH) {
    refuse(`about is longer than ${MAX_ABOUT_LENGTH} characters`);
  }
  if (!Number.isInteger(maxJobs) || maxJobs < 1 || maxJobs > MAX_MAX_JOBS) {
    refuse(`maxJobs must be a whole number from 1 to ${MAX_MAX_JOBS}`);
  }
  return {
    name: profile.name.trim(),
    about: about.trim(),
    groups: checkGroups(groups),
    maxJobs,
  };
}

/** "Claude, website" becomes "claude-website". */
export function agentIdFrom(name: string): string {
  const id = name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, MAX_AGENT_ID_LENGTH)
    .replace(/^-|-$/g, '');
  if (id === '' || id === OWNER_ID) {
    refuse('Choose a name with letters or digits from a to z, other than "owner"');
  }
  return id;
}

/** "claude" becomes "claude-2", within the length of an ID. */
export function numberedId(id: string, number: number): string {
  const suffix = `-${number}`;
  return id.slice(0, MAX_AGENT_ID_LENGTH - suffix.length) + suffix;
}

function checkGroups(groups: string[]): string[] {
  const names = [...new Set(groups.map((group) => group.trim().toLowerCase()).filter(Boolean))];
  if (names.length > MAX_GROUPS) refuse(`An agent is in at most ${MAX_GROUPS} groups`);
  if (names.some((name) => name.length > MAX_GROUP_LENGTH || /\p{Cc}/u.test(name))) {
    refuse(`A group name has at most ${MAX_GROUP_LENGTH} characters`);
  }
  return names;
}

function refuse(message: string): never {
  throw new RelayError(ErrorCode.Invalid, message);
}
