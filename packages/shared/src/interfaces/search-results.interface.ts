import type { SearchHit } from './search-hit.interface.js';
import type { SharedFile } from './shared-file.interface.js';
import type { ThreadHit } from './thread-hit.interface.js';

/** Everything the owner's search found, by kind. */
export interface SearchResults {
  threads: ThreadHit[];
  messages: SearchHit[];
  files: SharedFile[];
}
