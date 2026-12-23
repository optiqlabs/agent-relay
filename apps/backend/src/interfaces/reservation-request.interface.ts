export interface ReservationRequest {
  project: string;
  paths: string[];
  minutes?: number | undefined;
}
