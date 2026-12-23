export interface ArchiveRecord {
  _id: 'archive';
  lastSuccessAt?: Date;
  nextRunAt: Date;
  error?: string;
}
