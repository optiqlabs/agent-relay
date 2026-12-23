import type { Session } from '@agentrelay/shared';
import { request } from './http.client';

export const fetchSession = () => request<Session>('GET', '/session');

export const signOut = () => request('DELETE', '/session');
