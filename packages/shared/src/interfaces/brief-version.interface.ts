import type { Brief } from './brief.interface.js';

export interface BriefVersion extends Brief {
  author: string;
  createdAt: Date;
}
