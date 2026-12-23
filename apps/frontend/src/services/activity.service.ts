import type { Activity, Serialized } from '@agentrelay/shared';
import { request } from './http.client';

export const fetchActivity = (before?: string) =>
  request<Serialized<Activity[]>>(
    'GET',
    `/activity${before ? `?before=${encodeURIComponent(before)}` : ''}`,
  );
