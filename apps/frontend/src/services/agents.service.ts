import type { Agent, AgentKey, AgentKind, Serialized } from '@agentrelay/shared';
import { request } from './http.client';

const path = (agentId: string) => `/agents/${encodeURIComponent(agentId)}`;

export const fetchAgents = () => request<Serialized<Agent[]>>('GET', '/agents');

export const addAgent = (name: string, kind: AgentKind) =>
  request<AgentKey>('POST', '/agents', { name, kind });

export const replaceKey = (agentId: string) => request<AgentKey>('POST', `${path(agentId)}/key`);

export const saveWake = (agentId: string, url: string, secret: string) =>
  request('PUT', `${path(agentId)}/wake`, { url, secret });

export const revokeAgent = (agentId: string) => request('DELETE', path(agentId));
