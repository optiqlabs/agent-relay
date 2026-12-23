import type { SearchResults, Serialized } from '@agentrelay/shared';
import { request } from './http.client';

export function searchAll(query: string, agent: string): Promise<Serialized<SearchResults>> {
  const params = new URLSearchParams({ q: query });
  if (agent) params.set('agent', agent);
  return request('GET', `/search?${params}`);
}
