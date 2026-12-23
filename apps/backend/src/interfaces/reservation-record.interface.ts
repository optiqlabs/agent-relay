export interface ReservationRecord {
  _id: string;
  project: string;
  path: string;
  agentId: string;
  until: Date;
}
