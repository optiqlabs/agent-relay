import type { ArchiveStatus, Serialized } from '@agentrelay/shared';
import { request } from './http.client';

export const fetchArchive = () => request<Serialized<ArchiveStatus>>('GET', '/archive');

export const runArchive = () => request('POST', '/archive');
