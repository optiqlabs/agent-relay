import type { Reservation, Serialized } from '@agentrelay/shared';
import { request } from './http.client';

export const fetchReservations = () => request<Serialized<Reservation[]>>('GET', '/reservations');

export const endReservation = (id: string) =>
  request('DELETE', `/reservations/${encodeURIComponent(id)}`);
