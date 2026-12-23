import type { Agent, AgentKey, AgentKind, Serialized, WakeResult } from '@agentrelay/shared';
import type { WakeDraft } from '../interfaces/wake-draft.interface';
import { request } from './http.client';

type Profile = Pick<Agent, 'name' | 'about' | 'groups' | 'maxJobs'>;

const path = (agentId: string) => `/agents/${encodeURIComponent(agentId)}`;

export const fetchAgents = () => request<Serialized<Agent[]>>('GET', '/agents');

export const addAgent = (kind: AgentKind, profile: Profile) =>
  request<AgentKey>('POST', '/agents', { kind, ...profile });

export const changeAgent = (agentId: string, profile: Profile) =>
  request('PUT', path(agentId), profile);

export const replaceKey = (agentId: string) => request<AgentKey>('POST', `${path(agentId)}/key`);

export const saveWake = (agentId: string, wake: WakeDraft) =>
  request('PUT', `${path(agentId)}/wake`, wake);

export const removeWake = (agentId: string) => request('DELETE', `${path(agentId)}/wake`);

export const testWake = (agentId: string) =>
  request<Serialized<WakeResult>>('POST', `${path(agentId)}/wake/test`);

export const revokeAgent = (agentId: string) => request('POST', `${path(agentId)}/revoke`);

export const deleteAgent = (agentId: string) => request('DELETE', path(agentId));
