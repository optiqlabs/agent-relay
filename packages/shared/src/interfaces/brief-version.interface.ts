import type { Brief } from './brief.interface.js';

export interface BriefVersion extends Omit<Brief, 'fromAgent'> {
  author: string;
  createdAt: Date;
}
