export interface BriefRecord {
  _id: string;
  threadId: string;
  version: number;
  text: string;
  authorId: string;
  createdAt: Date;
}
